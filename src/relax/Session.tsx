// セッション画面（見本 09・10）：暗い放射グラデーション、輪と眠そうな生き物が段階に合わせてふくらむ。
// 下に大きな言葉・補助（右/左、残り秒）・残り時間。右上に ✕。選んだ音楽を流す。
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass, success, tap } from '../components';
import { ACTS } from '../content/acts';
import { Sound, VOLUME, type BedKind } from '../audio/sound';
import { buildPhases, fmtLeft, progressAt, RING, sessionResult } from '../logic/session';
import { hm } from '../logic/day';
import { Buf } from '../pixel/buf';
import { FACE_BIG, front } from '../pixel/tank';
import PixelView from '../pixel/PixelView';
import { C } from '../theme';
import type { ActKey, MusicKey, RelaxLog } from '../model';

export type SessionRun = { k: ActKey; mins: number; music: MusicKey };
export type SessionEnd = { log: RelaxLog | null; toast: string | null };

export function Session({ run, onEnd }: { run: SessionRun | null; onEnd: (r: SessionEnd) => void }) {
  return (
    <Modal visible={!!run} animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      {run ? <Body key={`${run.k}-${run.mins}`} run={run} onEnd={onEnd} /> : null}
    </Modal>
  );
}

function Body({ run, onEnd }: { run: SessionRun; onEnd: (r: SessionEnd) => void }) {
  const a = ACTS[run.k];
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const ph = useMemo(() => buildPhases(a, run.mins), [a, run.mins]);
  const [startHM] = useState(() => hm(new Date()));
  const [ui, setUi] = useState(() => {
    const p = progressAt(ph, 0);
    return { word: p.word, sub: p.sub, left: p.left };
  });
  const t = useSharedValue(0);
  const e = useSharedValue(0);
  const key = useSharedValue('');
  const stopped = useSharedValue(false);
  const ended = useRef(false);

  // 音楽（水の中の音は小さくなる）
  useEffect(() => {
    const bed = run.music !== 'none' && run.music !== 'fire' && run.music !== 'bugs' ? Sound.startBed(run.music as BedKind, VOLUME.music) : null;
    return () => bed?.stop();
  }, [run.music]);

  const finish = (done: boolean, at: number) => {
    if (ended.current) return;
    ended.current = true;
    stopped.value = true;
    const r = sessionResult(done, ph.total, at);
    if (done) success();
    onEnd({ log: r.record ? { act: run.k, music: run.music, from: startHM, to: hm(new Date()), min: r.min } : null, toast: r.toast });
  };
  const show = (word: string, sub: string, left: number) => setUi({ word, sub, left });

  useFrameCallback((info) => {
    'worklet';
    if (stopped.value) return;
    const dt = Math.min(0.05, (info.timeSincePreviousFrame ?? 16) / 1000);
    t.value += dt;
    const p = progressAt(ph, t.value);
    e.value = p.e;
    const k = `${p.i}|${p.sub}|${p.left}`;
    if (k !== key.value) {
      key.value = k;
      scheduleOnRN(show, p.word, p.sub, p.left);
    }
    if (p.done) {
      stopped.value = true;
      scheduleOnRN(finish, true, t.value);
    }
  }, true);

  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: RING.scale(e.value) }] }));
  const critStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: RING.critX(e.value) }, { scaleY: RING.critY(e.value) }] }));
  const bw = Math.min(width, 420) * 0.6;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#070b10', backgroundImage: 'radial-gradient(90% 70% at 50% 45%, #16283a, #070b10)' }]}>
      <Text style={{ position: 'absolute', top: Math.max(ins.top, 14) + 18, left: 0, right: 0, textAlign: 'center', fontSize: 15, fontWeight: '600', color: C.sub }}>{a.name}</Text>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
        <Animated.View
          style={[
            { position: 'absolute', width: RING.size, height: RING.size, borderRadius: RING.size / 2, borderWidth: 1.5, borderColor: 'rgba(169,189,230,0.5)', boxShadow: '0 0 60px rgba(120,150,210,0.15)' },
            ringStyle,
          ]}
        />
        <Animated.View style={critStyle} accessibilityLabel={`${a.sleep ? '眠そうな' : ''}生き物が、呼吸に合わせてふくらみます`}>
          <PixelView make={() => sessionFace(a.sleep)} width={bw} height={(bw * 34) / 64} cacheKey={`session-${a.sleep}`} />
        </Animated.View>
      </View>
      <Text accessibilityLiveRegion="polite" style={{ position: 'absolute', bottom: '23%', left: 16, right: 16, textAlign: 'center', fontSize: 27, fontWeight: '300', letterSpacing: 2.2, color: C.ink }}>
        {ui.word}
      </Text>
      <Text style={{ position: 'absolute', bottom: '19.5%', left: 0, right: 0, textAlign: 'center', fontSize: 16, color: C.text4, fontVariant: ['tabular-nums'] }}>{ui.sub}</Text>
      <Text style={{ position: 'absolute', bottom: '13%', left: 0, right: 0, textAlign: 'center', fontSize: 14, color: C.sub, fontVariant: ['tabular-nums'] }}>{fmtLeft(ui.left)}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="閉じる"
        onPress={() => {
          tap();
          finish(false, t.value);
        }}
        style={{ position: 'absolute', top: Math.max(ins.top, 14) + 8, right: 16 }}
      >
        <Glass radius={22} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 20, color: C.ink }}>✕</Text>
        </Glass>
      </Pressable>
    </View>
  );
}

// セッションの生き物：見本どおり大きめの顔（42×19）、夜の色。呼吸とため息・力をぬく練習は眠そうな目
function sessionFace(sleep: boolean) {
  const b = new Buf(64, 34);
  front(b, { cx: 32, y: 28, night: true, sleep, ...FACE_BIG });
  return b;
}
