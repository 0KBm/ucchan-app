// いきもの（水槽）。Phase 1 は水槽の絵のかわりに色だけ。絵と生き物は Phase 2 で入る。
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state';
import { Glass, Pill, success, tap, useToast } from '../components';
import { Drop, NewsIcon, PressureIcon, TodIcon, ZukanIcon } from '../icons';
import { todayLine } from '../logic/line';
import { C, R, SPACE, T } from '../theme';
import { TODS, WATER_GOAL, type Tod } from '../model';

// 水の色（見本 tank.js の TANK の water と gravel）。Phase 2 でドット絵に置きかえる。
const WATER: Record<Tod, { water: [string, string, string, string]; gravel: string }> = {
  morning: { water: ['#29484a', '#1d393b', '#142b2e', '#0c1c1f'], gravel: '#38352f' },
  day: { water: ['#2e5355', '#214244', '#173133', '#0e2023'], gravel: '#3b3831' },
  evening: { water: ['#3e3b30', '#2c2b25', '#1d2020', '#121718'], gravel: '#39322b' },
  night: { water: ['#152234', '#101b2a', '#0b1420', '#070d15'], gravel: '#1e2128' },
};
const TOD_TOAST: Record<Tod, string> = { morning: '朝', day: '昼', evening: '夕方', night: '夜：{N}が川底を歩きます' };

// 水のにごり：茶色の層の不透明度 = (4 − 飲んだ回数) / 4、1.4秒かけて変わる
const MURK = 'rgba(98,96,58,0.38)';
const murkOf = (n: number) => Math.max(0, Math.min(1, (4 - n) / 4));

export default function TankScreen() {
  const { settings, todayRec, growth, creature, forecast, tod, drink, updateSettings } = useApp();
  const toast = useToast();
  const ins = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const top = Math.max(ins.top, SPACE.topMin) + 8;
  const count = todayRec.water.length;
  const line = todayLine(forecast);
  const P = WATER[tod];

  const [murk] = useState(() => new Animated.Value(murkOf(count)));
  useEffect(() => {
    Animated.timing(murk, { toValue: murkOf(count), duration: 1400, useNativeDriver: true }).start();
  }, [count, murk]);

  const onDrink = () => {
    const r = drink('app');
    if (r === 'enough') {
      tap();
      toast('今日の分はもう十分です');
      return;
    }
    success();
    toast(count + 1 >= 4 ? '水槽が澄みました' : '水を足しました');
  };

  const nextTod = () => {
    tap();
    const n = TODS[(TODS.indexOf(tod) + 1) % 4];
    updateSettings({ devTod: n });
    toast(TOD_TOAST[n].replace('{N}', settings.name));
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.tank }}>
      {/* 水と川底（Phase 2 でドット絵になる） */}
      <LinearGradient colors={P.water} style={StyleSheet.absoluteFill} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: Math.round(height * 0.64), bottom: 0, backgroundColor: P.gravel }} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: MURK, opacity: murk }]} />

      {/* 名前カード */}
      <Glass radius={R.nameCard} style={{ position: 'absolute', left: 16, top, width: '62%', maxWidth: 260, paddingTop: 13, paddingHorizontal: 16, paddingBottom: 12 }}>
        <Text style={[T.name, { color: C.ink }]} numberOfLines={1}>
          {settings.name}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 5 }}>
          <Text style={{ color: C.amber, fontSize: 16, fontWeight: '700' }}>Lv.{growth.level}</Text>
          <Text style={{ color: C.ink, fontSize: 14.5, fontWeight: '600' }}>{growth.stageName}</Text>
        </View>
        <View style={{ height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 9, overflow: 'hidden' }}>
          <View style={{ height: 5, borderRadius: 3, width: `${Math.round(growth.progress * 100)}%`, backgroundColor: C.amber }} />
        </View>
        {growth.nextStage ? <Text style={[T.small, { color: C.sub, marginTop: 7 }]}>{growth.nextStage}</Text> : null}
      </Glass>

      {/* 丸ボタン（図鑑・できごと・時間帯は開発用） */}
      <View style={{ position: 'absolute', right: 16, top, gap: 11 }}>
        <RoundButton label="図鑑" badge={creature.items.length} onPress={() => toast('図鑑は Phase 5 で開けるようになります')}>
          <ZukanIcon />
        </RoundButton>
        <RoundButton label="できごと" onPress={() => toast('できごとは Phase 5 で開けるようになります')}>
          <NewsIcon />
        </RoundButton>
        {__DEV__ ? (
          <RoundButton label="時間帯を切り替える（開発用）" onPress={nextTod}>
            <TodIcon tod={tod} />
          </RoundButton>
        ) : null}
      </View>

      {/* 下のカード：今日の予報のひとこと＋水 */}
      <Glass radius={R.bottomCard} style={{ position: 'absolute', left: 16, right: 16, bottom: ins.bottom + 90, paddingTop: 15, paddingHorizontal: 16, paddingBottom: 14 }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(230,184,106,0.16)', alignItems: 'center', justifyContent: 'center' }}>
            <PressureIcon />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[T.cardTitle, { color: C.ink }]}>{line.title}</Text>
            <Text style={[T.cardText, { color: C.text2, marginTop: 2 }]}>{line.text}</Text>
          </View>
        </View>
        <View style={{ height: 0.5, backgroundColor: C.line, marginVertical: 12 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ fontSize: 12.5, color: C.sub, fontWeight: '600', marginBottom: 5 }}>
              今日の水 {count} / {WATER_GOAL}
            </Text>
            <Drops count={count} />
          </View>
          <Pill title="飲んだ" height={40} onPress={onDrink} />
        </View>
      </Glass>
    </View>
  );
}

function RoundButton({ label, badge, onPress, children }: { label: string; badge?: number; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <Glass radius={25} style={{ width: 50, height: 50, alignItems: 'center', justifyContent: 'center' }}>
        <View>{children}</View>
      </Glass>
      {badge ? (
        <View style={{ position: 'absolute', right: -2, top: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.amber, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
          <Text style={{ color: '#1a1206', fontSize: 11, fontWeight: '800' }}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

// しずく6個。飲んだとき、増えたしずくが一瞬大きくなる
function Drops({ count }: { count: number }) {
  const [scale] = useState(() => new Animated.Value(1));
  const prev = useRef(count);
  useEffect(() => {
    if (count > prev.current) {
      scale.setValue(1.35);
      Animated.timing(scale, { toValue: 1, duration: 260, useNativeDriver: true }).start();
    }
    prev.current = count;
  }, [count, scale]);
  return (
    <View style={{ flexDirection: 'row', gap: 5 }} accessibilityLabel={`今日の水 ${count}回`}>
      {Array.from({ length: WATER_GOAL }, (_, i) => (
        <Animated.View key={i} style={{ transform: [{ scale: i === count - 1 ? scale : 1 }] }}>
          <Drop filled={i < count} />
        </Animated.View>
      ))}
    </View>
  );
}
