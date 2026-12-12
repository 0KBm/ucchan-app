// リラックス（見本 07）：いまのおすすめ（大きいカード2枚）と、自律神経をととのえる5つ。
// 選ぶと下からシート（時間・音楽）→ はじめる → セッション → 終わると記録とカレンダーに入る。
import { useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../state';
import { Card, Eyebrow, Screen, Sec, Title, tap, useToast } from '../components';
import { ACTS, ACT_ORDER, actTime } from '../content/acts';
import { C, SPACE, T } from '../theme';
import type { ActKey, MusicKey } from '../model';
import PixelView from '../pixel/PixelView';
import { breathArt, standArt, thumbArt } from '../relax/art';
import { ActSheet } from '../relax/ActSheet';
import { Session, type SessionEnd, type SessionRun } from '../relax/Session';

export default function RelaxScreen() {
  const { settings, forecast, tod, addRelax } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const [sheet, setSheet] = useState<ActKey | null>(null);
  const [run, setRun] = useState<SessionRun | null>(null);

  const open = (k: ActKey) => {
    tap();
    setSheet(k);
  };
  const start = (k: ActKey, mins: number, music: MusicKey) => {
    setSheet(null);
    // シートが閉じてからセッションを出す（2つの画面が同時に動かないように）
    setTimeout(() => setRun({ k, mins, music }), 350);
  };
  const end = (r: SessionEnd) => {
    setRun(null);
    if (r.log) addRelax(r.log);
    if (r.toast) setTimeout(() => toast(r.toast!), 350);
  };

  // いまのおすすめ：立ちくらみ予報が「やや注意」以上の日は「立つ前の準備」、夕方・夜は「ゆっくり呼吸」、それ以外は「ため息呼吸」
  const dizzy = forecast?.cards.find((c) => c.key === 'dizzy')?.status;
  const late = tod === 'evening' || tod === 'night';
  const recs: { key: ActKey; cap: string; art: () => ReturnType<typeof standArt>; artKey: string }[] = [];
  if (dizzy === 'fair' || dizzy === 'caution') recs.push({ key: 'stand', cap: '1分 · 立ちくらみ予報の日に', art: standArt, artKey: 'rec-stand' });
  recs.push(late ? { key: 'slow', cap: '5分 · 寝る前に', art: breathArt(true), artKey: 'rec-night' } : { key: 'sigh', cap: '5分 · 気分を切りかえたいときに', art: breathArt(false), artKey: 'rec-day' });
  const recW = Math.round((Math.min(width, 480) - SPACE.side * 2) * 0.78); // 見本：横スクロールの中身の幅の78%
  const recH = Math.round((recW * 10) / 16);

  return (
    <Screen>
      <Eyebrow>{settings.name}と一緒に</Eyebrow>
      <Title>リラックス</Title>

      <Sec>いまのおすすめ</Sec>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={recW + 12}
        decelerationRate="fast"
        style={{ marginHorizontal: -SPACE.side }}
        contentContainerStyle={{ paddingHorizontal: SPACE.side, gap: 12, paddingBottom: 4 }}
      >
        {recs.map((r) => (
          <Pressable key={r.key} accessibilityRole="button" accessibilityLabel={`${ACTS[r.key].name}、${r.cap}`} onPress={() => open(r.key)}>
            <View style={{ width: recW, height: recH, borderRadius: 24, overflow: 'hidden', backgroundColor: C.tank }}>
              <PixelView make={r.art} width={recW} height={recH} cacheKey={`${r.artKey}-${recW}`} />
              <LinearGradient colors={['transparent', 'rgba(0,0,0,0.6)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 40, paddingHorizontal: 16, paddingBottom: 13 }}>
                <Text style={{ color: C.ink, fontSize: 20, fontWeight: '700' }}>{ACTS[r.key].name}</Text>
                <Text style={{ color: '#d0d8de', fontSize: 13 }}>{r.cap}</Text>
              </LinearGradient>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      <Sec>自律神経をととのえる</Sec>
      <Card>
        {ACT_ORDER.map((k, i) => {
          const a = ACTS[k];
          return (
            <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${a.name}、${a.sub}、${actTime(a)}`} onPress={() => open(k)} style={({ pressed }) => ({ backgroundColor: pressed ? 'rgba(255,255,255,0.04)' : undefined })}>
              {i > 0 ? <View style={{ position: 'absolute', left: 78, right: 0, top: 0, height: 0.5, backgroundColor: C.line }} /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, minHeight: 68 }}>
                <View style={{ width: 52, height: 52, borderRadius: 12, overflow: 'hidden' }}>
                  <PixelView make={thumbArt(a)} width={52} height={52} cacheKey={`thumb-${k}`} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[T.itemTitle, { color: C.ink }]}>{a.name}</Text>
                  <Text style={[T.itemSub, { color: C.sub, marginTop: 2 }]}>{a.sub}</Text>
                </View>
                <Text style={{ color: C.sub, fontSize: 13.5 }}>{actTime(a)} ›</Text>
              </View>
            </Pressable>
          );
        })}
      </Card>

      <ActSheet act={sheet} onClose={() => setSheet(null)} onStart={start} />
      <Session run={run} onEnd={end} />
    </Screen>
  );
}
