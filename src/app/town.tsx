import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SFSymbol } from 'expo-symbols';
import { useApp } from '../state';
import { type, useTheme, type Theme } from '../theme';
import { Group, IconTile, Sep, Sym } from '../components';
import { TownView } from '../TownView';
import { moodOf, type GainKey } from '../town';

const GAIN: Record<GainKey, { ios: SFSymbol; md: string; color: (t: Theme) => string; how: string; what: string }> = {
  homes: { ios: 'house.fill', md: 'home', color: (t) => t.orange, how: '6時間以上眠る', what: '家が建つ' },
  shops: { ios: 'storefront.fill', md: 'storefront', color: (t) => t.pink, how: '5,000歩以上歩く', what: 'お店がにぎわう' },
  green: { ios: 'leaf.fill', md: 'eco', color: (t) => t.green, how: '日なたに15分以上いる', what: '花と木が増える' },
  forest: { ios: 'cloud.rain.fill', md: 'rainy', color: (t) => t.teal, how: '調子が悪い日（雨・くもり）', what: '森が広がる' },
  lamps: { ios: 'lightbulb.fill', md: 'lightbulb', color: (t) => t.yellow, how: 'Watchを着けて眠る', what: '街灯が灯る' },
  water: { ios: 'drop.fill', md: 'water_drop', color: (t) => t.blue, how: '水を飲んで「飲んだ」を押す', what: '噴水が育つ' },
};
const ORDER: GainKey[] = ['homes', 'shops', 'green', 'forest', 'lamps', 'water'];
const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;

export default function TownScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { forecast: f, town } = useApp();
  const mood = moodOf(f?.overall ?? 'good');
  const W = Math.min(width, 900);
  const H = Math.min(520, Math.round(W * 1.02)) + insets.top;
  const skyLabel = mood === 'sun' ? '晴れ' : mood === 'cloud' ? 'くもり' : '雨';

  if (!town) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Text style={[type.body, { color: t.label2, textAlign: 'center' }]}>町を準備しています…</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 96 }}>
      <View style={{ alignSelf: 'center' }}>
        <TownView town={town} mood={mood} width={W} height={H} />
        <View style={{ position: 'absolute', top: insets.top + 12, left: 20, right: 20, flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={[type.foot, { color: '#fff', fontWeight: '600', textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6 }]}>からだの町</Text>
            <Text style={[type.largeTitle, { color: '#fff', textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 8 }]}>{town.rank}</Text>
            <Text style={[type.sub, { color: '#fff', fontWeight: '600', textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6 }]}>Lv.{town.level}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.3)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 }}>
            <Sym ios={mood === 'sun' ? 'sun.max.fill' : mood === 'cloud' ? 'cloud.sun.fill' : 'cloud.rain.fill'} md={mood === 'sun' ? 'sunny' : mood === 'cloud' ? 'partly_cloudy_day' : 'rainy'} size={16} color="#fff" />
            <Text style={[type.foot, { color: '#fff', fontWeight: '600' }]}>今日の空は{skyLabel}</Text>
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, width: '100%', maxWidth: 700, alignSelf: 'center' }}>
        <View style={{ marginTop: -28, backgroundColor: t.cell, borderRadius: 20, padding: 18, gap: 10, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text style={[type.headline, { color: t.label }]}>Lv.{town.level + 1}まで</Text>
            <Text style={[type.sub, { color: t.label2, fontVariant: ['tabular-nums'] }]}>{town.points} pt</Text>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: t.fill, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round(town.progress * 100)}%`, height: 8, borderRadius: 4, backgroundColor: t.green }} />
          </View>
          {town.toNext ? (
            <Text style={[type.foot, { color: t.label2 }]}>
              あと{town.toNext.pts}ptで「{town.toNext.name}」（Lv.{town.toNext.level}）になります。
            </Text>
          ) : null}
          <Text style={[type.foot, { color: t.label2 }]}>今日の空は、あなたの体調予報です。雨の日は休んだぶん森が育ち、町は小さくなりません。</Text>
        </View>

        <Group header="今日ふえたもの">
          {town.today.length ? (
            town.today.map((g, idx) => {
              const m = GAIN[g.key];
              return (
                <View key={g.key}>
                  {idx ? <Sep /> : null}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 52 }}>
                    <IconTile ios={m.ios} md={m.md} bg={m.color(t)} />
                    <Text style={[type.sub, { color: t.label, flex: 1 }]}>{g.text}</Text>
                    <Text style={[type.headline, { color: t.green, fontVariant: ['tabular-nums'] }]}>+{g.pts}</Text>
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={[type.sub, { color: t.label2, padding: 16 }]}>今夜Watchを着けて眠ると、あしたの朝に町が育ちます。</Text>
          )}
        </Group>

        <Group header="町のできごと">
          {town.news.map((n, idx) => (
            <View key={n.date}>
              {idx ? <Sep inset={16} /> : null}
              <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12 }}>
                <Text numberOfLines={1} style={[type.sub, { color: t.label2, width: 54, fontVariant: ['tabular-nums'] }]}>{md(n.date)}</Text>
                <Text style={[type.sub, { color: t.label, flex: 1 }]}>{n.text}</Text>
              </View>
            </View>
          ))}
        </Group>

        <Group header="町の育て方" footer="入力はいりません。Apple Watchとヘルスケアの記録から、毎朝自動で育ちます。水だけは、飲んだときに押すと噴水が育ちます（押さなくても大丈夫）。">
          {ORDER.map((k, idx) => {
            const m = GAIN[k];
            return (
              <View key={k}>
                {idx ? <Sep /> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 52 }}>
                  <IconTile ios={m.ios} md={m.md} bg={m.color(t)} />
                  <Text style={[type.sub, { color: t.label, flex: 1 }]}>{m.how}</Text>
                  <Text style={[type.sub, { color: t.label2 }]}>{m.what}</Text>
                </View>
              </View>
            );
          })}
        </Group>
      </View>
    </ScrollView>
  );
}
