// リラックス。Phase 1 は一覧とおすすめの形だけ。絵・シート・セッションは Phase 4。
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../state';
import { Card, Eyebrow, Screen, Sec, Title, tap, useToast } from '../components';
import { ACTS, ACT_ORDER, actTime } from '../content/acts';
import { C, SPACE, T } from '../theme';
import type { ActKey } from '../model';

export default function RelaxScreen() {
  const { settings, forecast, tod } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const open = (k: ActKey) => {
    tap();
    toast(`${ACTS[k].name}は Phase 4 で始められるようになります`);
  };

  // いまのおすすめ：立ちくらみ予報が注意寄りの日は「立つ前の準備」、夕方・夜は「ゆっくり呼吸」、それ以外は「ため息呼吸」
  const dizzy = forecast?.cards.find((c) => c.key === 'dizzy')?.status;
  const late = tod === 'evening' || tod === 'night';
  const recs: { key: ActKey; cap: string }[] = [];
  if (dizzy === 'fair' || dizzy === 'caution') recs.push({ key: 'stand', cap: '1分 · 立ちくらみ予報の日に' });
  recs.push(late ? { key: 'slow', cap: '5分 · 寝る前に' } : { key: 'sigh', cap: '5分 · 気分を切りかえたいときに' });
  const recW = Math.round((Math.min(width, 480) - SPACE.side * 2) * 0.78); // 見本：横スクロールの中身の幅の78%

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
        {recs.map((r, i) => (
          <Pressable key={r.key} accessibilityRole="button" accessibilityLabel={`${ACTS[r.key].name}、${r.cap}`} onPress={() => open(r.key)}>
            <View style={{ width: recW, aspectRatio: 16 / 10, borderRadius: 24, overflow: 'hidden', backgroundColor: C.tank }}>
              {/* 絵は Phase 4 でドット絵の水槽になる */}
              <LinearGradient colors={i === 0 ? ['#29484a', '#142b2e'] : late ? ['#152234', '#0b1420'] : ['#2e5355', '#173133']} style={{ flex: 1 }} />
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
                <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' }} />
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
    </Screen>
  );
}
