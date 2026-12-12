// やることを選んだときのシート（見本 08）：名前・やり方・研究メモ・時間・音楽（試聴）・はじめる
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Pill, Seg, tap, useToast } from '../components';
import { Sheet } from '../sheet';
import { ACTS, MUSIC, NATURE_NOTE } from '../content/acts';
import { Sound, VOLUME, type BedKind } from '../audio/sound';
import { useApp } from '../state';
import { C } from '../theme';
import type { ActKey, MusicKey } from '../model';
import PixelView from '../pixel/PixelView';
import { musicArt } from './art';

const PREVIEW_MS = 3500; // タップで3.5秒試聴

export function ActSheet({ act, onClose, onStart }: { act: ActKey | null; onClose: () => void; onStart: (k: ActKey, mins: number, music: MusicKey) => void }) {
  const [shown, setShown] = useState<ActKey | null>(act);
  if (act && act !== shown) setShown(act);
  return (
    <Sheet visible={!!act} onClose={onClose}>
      {shown ? <Body key={shown} k={shown} onStart={onStart} /> : null}
    </Sheet>
  );
}

function Body({ k, onStart }: { k: ActKey; onStart: (k: ActKey, mins: number, music: MusicKey) => void }) {
  const a = ACTS[k];
  const { settings, updateSettings } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const [mins, setMins] = useState(a.def ?? 1);
  const music = settings.music;

  // 試聴（3.5秒）。閉じたとき・別の音を選んだとき・はじめるときに止める
  const preview = useRef<{ stop: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopPreview = () => {
    if (timer.current) clearTimeout(timer.current);
    preview.current?.stop();
    preview.current = null;
  };
  useEffect(() => () => stopPreview(), []);

  const pick = (m: (typeof MUSIC)[number]) => {
    tap();
    if (m.paid) return toast('買い切りで追加できる音です');
    updateSettings({ music: m.key });
    stopPreview();
    if (m.key === 'none') return;
    preview.current = Sound.startBed(m.key as BedKind, VOLUME.preview);
    timer.current = setTimeout(stopPreview, PREVIEW_MS);
  };

  const tileW = (Math.min(width, 480) - 36 - 16) / 3;
  return (
    <View>
      <Text accessibilityRole="header" style={{ fontSize: 26, fontWeight: '300', lineHeight: 31, color: C.ink }}>
        {a.name}
      </Text>
      <Text style={{ fontSize: 15, lineHeight: 25, marginTop: 12, color: C.ink }}>{a.how.replace('{N}', settings.name)}</Text>
      <View style={{ marginTop: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.06)', paddingVertical: 11, paddingHorizontal: 13 }}>
        <Text style={{ fontSize: 13, lineHeight: 21, color: C.text4 }}>{a.paper}</Text>
        <Text style={{ fontSize: 11.5, color: C.dim, marginTop: 4 }}>{a.cite}</Text>
      </View>

      <Label>時間</Label>
      {a.fixed ? (
        <View style={{ alignSelf: 'flex-start', borderRadius: 14, paddingVertical: 7, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,0.07)' }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>{a.fixed}</Text>
        </View>
      ) : (
        <Seg big items={(a.mins ?? []).map((m) => ({ key: String(m), label: `${m}分` }))} value={String(mins)} onChange={(v) => setMins(Number(v))} />
      )}

      <Label>音楽</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {MUSIC.map((m) => {
          const art = musicArt(m.key);
          const on = m.key === music;
          return (
            <Pressable
              key={m.key}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${m.name}${m.paid ? '（買い切りで追加）' : ''}`}
              onPress={() => pick(m)}
              style={{ width: tileW, height: tileW / 1.45, borderRadius: 14, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.06)' }}
            >
              {art ? <PixelView make={art} width={tileW} height={tileW / 1.45} cacheKey={`music-${m.key}-${Math.round(tileW)}`} /> : null}
              <Text style={{ position: 'absolute', left: 8, bottom: 5, fontSize: 12.5, fontWeight: '700', color: C.ink, textShadowColor: '#000', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } }}>{m.name}</Text>
              {m.paid ? (
                <View style={{ position: 'absolute', right: 6, top: 6, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1, backgroundColor: 'rgba(0,0,0,0.55)' }}>
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: C.ink }}>追加</Text>
                </View>
              ) : null}
              {on ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 14, borderWidth: 2.5, borderColor: '#ffffff' }} /> : null}
            </Pressable>
          );
        })}
      </View>
      <Text style={{ fontSize: 12.5, lineHeight: 20, color: C.dim, marginTop: 10, marginHorizontal: 2 }}>{NATURE_NOTE}</Text>
      <Pill
        title="はじめる"
        onPress={() => {
          stopPreview();
          onStart(k, a.fixed ? 1 : mins, music);
        }}
        style={{ marginTop: 18 }}
      />
    </View>
  );
}

function Label({ children }: { children: string }) {
  return <Text style={{ fontSize: 13, fontWeight: '600', color: C.dim, marginTop: 16, marginHorizontal: 2, marginBottom: 8 }}>{children}</Text>;
}
