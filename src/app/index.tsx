// いきもの（水槽）。水槽の絵と生き物は src/tank/、ここは上に重なるカードと、のぞく・もどるの流れ。
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';
import { useApp } from '../state';
import { Glass, Pill, soft, success, tap, useToast } from '../components';
import { Drop, NewsIcon, PressureIcon, TodIcon, ZukanIcon } from '../icons';
import { todayLine } from '../logic/line';
import { C, R, SPACE, T } from '../theme';
import { TODS, WATER_GOAL, type DayPlace, type Tod } from '../model';
import TankView, { type TankHandle, type TapKind } from '../tank/TankView';
import PixelView from '../pixel/PixelView';
import { pebble, tankSize } from '../pixel/tank';
import { DAY_OUT_CHANCE, PEEK, decidePeek } from '../tank/sim';
import { itemByKey } from '../content/items';
import { Sound } from '../audio/sound';
import { EventsSheet, ZukanSheet } from '../sheets';

const TOD_TOAST: Record<Tod, string> = { morning: '朝', day: '昼', evening: '夕方', night: '夜：{N}が川底を歩きます' };
const FADE = 400; // カードが消える・出る（見本 .4s）
// 下のカードの下の余白（12/12 オーナー決定：見本の 90 から下げて、川底を歩く生き物の全身が見えるように。タブバーの上 12pt くらい）
const BOTTOM_CARD_GAP = 65;

// 水のにごり：茶色の層の不透明度 = (4 − 飲んだ回数) / 4
const murkOf = (n: number) => Math.max(0, Math.min(1, (4 - n) / 4));

// Web で確かめるとき、見本と同じく #out #hidden #shy #noshy で状態を決められる
const forced = Platform.OS === 'web' && typeof location !== 'undefined' ? location.hash.slice(1) : '';
const pickDay = (): DayPlace => (forced === 'out' ? 'out' : forced === 'hidden' || forced === 'shy' || forced === 'noshy' ? 'hidden' : Math.random() < DAY_OUT_CHANCE ? 'out' : 'hidden');

export default function TankScreen() {
  const { settings, todayRec, growth, creature, forecast, tod, drink, updateSettings, keepFind, markZukanSeen } = useApp();
  const [zukan, setZukan] = useState(false);
  const [news, setNews] = useState(false);
  const toast = useToast();
  const ins = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduce = useReducedMotion();
  const top = Math.max(ins.top, SPACE.topMin) + 8;
  const { s, floorY } = tankSize(W, H);
  const name = settings.name;
  const night = tod === 'night';
  const count = todayRec.water.length;
  const line = todayLine(forecast);
  const [seed] = useState(() => (Math.random() * 4294967296) >>> 0);
  const [rng] = useState(() => ({ seed: (Math.random() * 4294967296) >>> 0 }));

  // 昼の居場所（巣穴の中 70%／入り口で休む 30%）：時間帯が変わったとき・アプリを開いたときに決める
  const [day, setDay] = useState<DayPlace>(pickDay);
  const tank = useRef<TankHandle>(null);
  const [zoom, setZoom] = useState(false);
  const [cap, setCap] = useState('');
  const emerged = useRef(false);
  const lastShyAt = useRef<number | null>(null);
  const capT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shyT = useRef<ReturnType<typeof setInterval> | null>(null);
  const clearTimers = () => {
    if (capT.current) clearTimeout(capT.current);
    if (shyT.current) clearInterval(shyT.current);
  };

  const [sceneId, setSceneId] = useState(0); // 増えるたびに水槽の場面を決め直す
  const resetScene = useCallback(() => {
    clearTimers();
    emerged.current = false;
    setZoom(false);
    setCap('');
    setDay(pickDay());
    setSceneId((n) => n + 1);
  }, []);
  const prevTod = useRef(tod);
  useEffect(() => {
    if (prevTod.current === tod) return;
    prevTod.current = tod;
    resetScene();
  }, [tod, resetScene]);

  // 見えているときだけ動かす（タブを離れたとき・アプリが裏に回ったときは止める）
  const [focused, setFocused] = useState(true);
  const [appActive, setAppActive] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      Sound.setScene('tank'); // 水の中の音：いきものでは 0.22、ほかのタブでは 0.12
      return () => {
        setFocused(false);
        Sound.setScene('other');
      };
    }, []),
  );
  const prevApp = useRef(AppState.currentState);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      setAppActive(st === 'active');
      // 裏から戻ってきたとき（＝アプリを開いたとき）に場面を決め直す。通知センターを下ろしただけでは決め直さない
      if (st === 'active' && prevApp.current === 'background') resetScene();
      prevApp.current = st;
    });
    return () => sub.remove();
  }, [resetScene]);
  useEffect(() => () => clearTimers(), []);

  // カードを消す・出す
  const [fade] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(fade, { toValue: zoom ? 1 : 0, duration: reduce ? 0 : FADE, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [zoom, fade, reduce]);
  const cardsOpacity = fade.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  // ---- のぞく ----
  const zoomIn = () => {
    if (zoom) return;
    soft();
    setZoom(true);
    tank.current?.zoomIn();
    clearTimers();
    if (night) return setCap(`${name}は夜のさんぽ中`);
    if (day === 'out') return setCap(`${name}は巣穴の入り口で休んでいます`);
    setCap('そっと近づいています…');
    const now = Date.now() / 1000;
    const r = forced === 'shy' ? 'shy' : forced === 'noshy' ? 'emerge' : decidePeek(rng, lastShyAt.current, now);
    capT.current = setTimeout(() => {
      if (r === 'shy') {
        setCap('奥で休んでいるみたい。泡だけ見えます');
        lastShyAt.current = now;
        let n = 0;
        shyT.current = setInterval(() => {
          tank.current?.bubbles(87 + Math.random() * 6, floorY - 15, 1 + (n % 2));
          if (++n >= PEEK.shyBubbles && shyT.current) clearInterval(shyT.current);
        }, PEEK.shyEvery * 1000);
      } else {
        tank.current?.setEmerge(true);
        emerged.current = true;
        setCap(`${name}が顔を出しました`);
      }
    }, PEEK.emergeAfter * 1000);
  };
  const zoomOut = () => {
    tap();
    clearTimers();
    const was = !night && emerged.current && day === 'hidden';
    if (!night && day === 'hidden') {
      tank.current?.setEmerge(false);
      emerged.current = false;
    }
    setCap(was ? `${name}は巣穴にもどりました` : '');
    capT.current = setTimeout(
      () => {
        setZoom(false);
        tank.current?.zoomOut();
      },
      was ? PEEK.backDelay * 1000 : 0,
    );
  };

  const onTap = (k: TapKind) => {
    if (k === 'burrow') return zoomIn();
    if (k === 'creature-peek') {
      tap();
      if (zoom) setCap('パクッ。水の揺れに反応しました');
      else toast('パクッ');
    }
  };

  const onSound = useCallback((kind: 'bubbles' | 'quiet', n: number) => (kind === 'bubbles' ? Sound.bubbles(n) : Sound.quiet()), []);

  const onDrink = () => {
    const r = drink('app');
    if (r === 'enough') {
      tap();
      toast('今日の分はもう十分です');
      return;
    }
    success();
    tank.current?.mouthBubbles(4, -6);
    toast(count + 1 >= 4 ? '水槽が澄みました' : '水を足しました');
  };

  const nextTod = () => {
    tap();
    const n = TODS[(TODS.indexOf(tod) + 1) % 4];
    updateSettings({ devTod: n });
    toast(TOD_TOAST[n].replace('{N}', name));
  };

  // 朝の拾いものカード（12/12 決定：朝〜夕方に出す。しまうと消える。夜になったら自動で図鑑へ＝state.tsx）
  const item = creature.pendingFind ? itemByKey(creature.pendingFind) : undefined;
  const showPick = !!item && tod !== 'night';
  const [pickAnim] = useState(() => new Animated.Value(1));
  const keep = () => {
    tap();
    Animated.timing(pickAnim, { toValue: 0, duration: reduce ? 0 : 450, useNativeDriver: Platform.OS !== 'web' }).start(() => {
      keepFind();
      pickAnim.setValue(1);
    });
    toast('図鑑にしまいました');
  };

  // のぞくボタンの位置（巣穴の上。夜は画面の横中央）
  const peekLabel = night || day === 'out' ? '近くで見る' : 'そっとのぞく';
  const peekX = night ? W / 2 : 90 * s;
  const peekY = (floorY - (night ? 34 : day === 'out' ? 14 : 31)) * s - 52; // 入り口で休んでいるときは、小さくなった顔のすぐ上
  const a11yState = night ? `${name}は川底を歩いています` : day === 'out' ? `${name}は巣穴の入り口で休んでいます` : `${name}は巣穴で休んでいます`;

  return (
    <View style={{ flex: 1, backgroundColor: C.tank }}>
      <View style={StyleSheet.absoluteFill} accessible accessibilityLabel={`水槽。${a11yState}`}>
        <TankView ref={tank} W={W} H={H} tod={tod} day={day} sceneId={sceneId} murk={murkOf(count)} reduce={reduce} active={focused && appActive} seed={seed} onTap={onTap} onSound={onSound} />
      </View>

      {/* のぞくボタン */}
      <Animated.View pointerEvents={zoom ? 'none' : 'box-none'} style={{ position: 'absolute', left: peekX - 100, width: 200, top: peekY, alignItems: 'center', opacity: cardsOpacity }}>
        <Pressable accessibilityRole="button" accessibilityLabel={peekLabel} onPress={zoomIn} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
          <Glass radius={18} style={{ paddingVertical: 8, paddingHorizontal: 14 }}>
            <Text style={{ color: C.ink, fontSize: 13.5, fontWeight: '700' }}>{peekLabel}</Text>
          </Glass>
        </Pressable>
      </Animated.View>

      {/* 名前カード */}
      <Animated.View pointerEvents={zoom ? 'none' : 'auto'} style={{ position: 'absolute', left: 16, top, width: '62%', maxWidth: 260, opacity: cardsOpacity }}>
        <Glass radius={R.nameCard} style={{ paddingTop: 13, paddingHorizontal: 16, paddingBottom: 12 }}>
          <Text style={[T.name, { color: C.ink }]} numberOfLines={1}>
            {name}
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
      </Animated.View>

      {/* 丸ボタン（図鑑・できごと・時間帯は開発用） */}
      <Animated.View pointerEvents={zoom ? 'none' : 'box-none'} style={{ position: 'absolute', right: 16, top, gap: 11, opacity: cardsOpacity }}>
        <RoundButton
          label="図鑑"
          badge={Math.max(0, creature.items.length - (creature.seenItems ?? 0))}
          onPress={() => {
            tap();
            setZukan(true);
            markZukanSeen();
          }}
        >
          <ZukanIcon />
        </RoundButton>
        <RoundButton
          label="できごと"
          onPress={() => {
            tap();
            setNews(true);
          }}
        >
          <NewsIcon />
        </RoundButton>
        {__DEV__ ? (
          <RoundButton label="時間帯を切り替える（開発用）" onPress={nextTod}>
            <TodIcon tod={tod} />
          </RoundButton>
        ) : null}
      </Animated.View>

      {/* 朝の拾いもの */}
      {showPick && item ? (
        <Animated.View
          pointerEvents={zoom ? 'none' : 'auto'}
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            top: top - 8 + 196,
            opacity: Animated.multiply(cardsOpacity, pickAnim),
            transform: [{ translateY: pickAnim.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }, { scale: pickAnim.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }],
          }}
        >
          <Glass radius={R.pick} style={{ paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <View style={{ width: 52, height: 52, borderRadius: 12, overflow: 'hidden' }}>
              <PixelView make={pebble} width={52} height={52} cacheKey={item.key} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.ink, fontWeight: '700', fontSize: 15.5 }}>夜のさんぽから帰ってきました</Text>
              <Text style={{ color: C.text2, fontSize: 13, lineHeight: 19.5, marginTop: 1 }}>
                {creature.pendingLine ?? 'よく眠れたので、遠くの浅瀬まで。'}
                {'\n'}拾いもの：{item.name}
              </Text>
              <Pill title="図鑑にしまう" height={33} small onPress={keep} style={{ alignSelf: 'flex-start', marginTop: 8, borderRadius: 16 }} />
            </View>
          </Glass>
        </Animated.View>
      ) : null}

      {/* 下のカード：今日の予報のひとこと＋水 */}
      <Animated.View pointerEvents={zoom ? 'none' : 'auto'} style={{ position: 'absolute', left: 16, right: 16, bottom: ins.bottom + BOTTOM_CARD_GAP, opacity: cardsOpacity }}>
        <Glass radius={R.bottomCard} style={{ paddingTop: 15, paddingHorizontal: 16, paddingBottom: 14 }}>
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
      </Animated.View>

      <ZukanSheet visible={zukan} onClose={() => setZukan(false)} />
      <EventsSheet visible={news} onClose={() => setNews(false)} />

      {/* ズーム中：もどる と一行の説明 */}
      <Animated.View pointerEvents={zoom ? 'auto' : 'none'} style={{ position: 'absolute', left: 16, top, opacity: fade }}>
        <Pressable accessibilityRole="button" accessibilityLabel="もどる" onPress={zoomOut} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
          <Glass radius={22} style={{ height: 44, paddingHorizontal: 16, justifyContent: 'center' }}>
            <Text style={{ color: C.ink, fontWeight: '700', fontSize: 15 }}>‹ もどる</Text>
          </Glass>
        </Pressable>
      </Animated.View>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: ins.bottom + 96, alignItems: 'center', opacity: fade }}>
        {cap ? (
          <Glass radius={18} style={{ paddingVertical: 10, paddingHorizontal: 16 }}>
            <Text accessibilityLiveRegion="polite" style={[T.toast, { color: C.ink }]}>
              {cap}
            </Text>
          </Glass>
        ) : null}
      </Animated.View>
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
      Animated.timing(scale, { toValue: 1, duration: 260, useNativeDriver: Platform.OS !== 'web' }).start();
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
