// 水槽の絵（Skia）。動きは UI スレッドで毎フレーム計算し、1枚の Picture にまとめて描く。
// 画面（いきもの）からは ref の命令（寄る・もどる・顔を出す・泡）で動かす。
import { useEffect, useImperativeHandle, useMemo, useRef, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Picture, createPicture } from '@shopify/react-native-skia';
import { Easing, useDerivedValue, useFrameCallback, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import type { DayPlace, Tod } from '../model';
import { TANK } from '../pixel/tank';
import { tankImages } from './images';
import { drawScene, type DrawImages } from './draw';
import { addBubbles, createSim, mouth, setScene, stepSim, takeBloops, tapAt, tapCreature, zoomIn, type Sim } from './sim';

export type TapKind = 'creature-peek' | 'creature-walk' | 'burrow';

export type TankHandle = {
  zoomIn: () => void;
  zoomOut: () => void;
  setEmerge: (on: boolean) => void; // 巣穴から顔を出す／引っこめる
  bubbles: (x: number, y: number, n: number) => void; // 論理座標
  mouthBubbles: (n: number, dy: number) => void; // 口のあたりから
};

type Props = {
  W: number;
  H: number;
  tod: Tod;
  day: DayPlace;
  sceneId: number; // 変わるたびに場面を決め直す（時間帯が変わったとき・アプリを開いたとき）
  murk: number; // にごりの目標 0〜1（1.4秒かけて変わる）
  reduce: boolean; // 視差効果を減らす
  active: boolean; // 画面が見えているときだけ動かす
  seed: number;
  onTap: (k: TapKind) => void;
  onSound?: (kind: 'bubbles' | 'quiet', n: number) => void; // 泡のポコッ・ときどきのポコッ
  ref?: Ref<TankHandle>;
};

const EMPTY = createPicture(() => {});

export default function TankCanvas({ W, H, tod, day, sceneId, murk, reduce, active, seed, onTap, onSound, ref }: Props) {
  const sim = useSharedValue<Sim | null>(null);
  const tick = useSharedValue(0);
  const murkSV = useSharedValue(murk);

  // 大きさが決まったら作り直す
  useEffect(() => {
    scheduleOnUI(
      (w: number, h: number, sd: number, rd: boolean) => {
        'worklet';
        sim.value = createSim({ W: w, H: h, seed: sd, reduce: rd });
      },
      W,
      H,
      seed,
      reduce,
    );
  }, [W, H, seed, reduce, sim]);

  // 時間帯・昼の居場所が変わったら
  useEffect(() => {
    scheduleOnUI(
      (night: boolean, d: DayPlace) => {
        'worklet';
        if (sim.value) setScene(sim.value, { night, day: d });
      },
      tod === 'night',
      day,
    );
  }, [tod, day, sceneId, sim, W, H, seed, reduce]);

  // にごり：1.4秒かけて（CSS の ease）
  useEffect(() => {
    murkSV.value = withTiming(murk, { duration: 1400, easing: Easing.bezier(0.25, 0.1, 0.25, 1) });
  }, [murk, murkSV]);

  // 絵（時間帯が変わったときだけ作る）
  const AH = Math.ceil(H / (W / 131));
  const imgs: DrawImages = useMemo(() => {
    const t = tankImages(AH, tod);
    return { bg: t.bg, shafts: t.shafts, frames: t.frames, SW: t.SW, surfHi: TANK[tod].surfHi };
  }, [AH, tod]);

  // 音（JS スレッドで鳴らす）
  const onSoundRef = useRef(onSound);
  useEffect(() => {
    onSoundRef.current = onSound;
  }, [onSound]);
  const sound = (kind: 'bubbles' | 'quiet', n: number) => onSoundRef.current?.(kind, n);
  const lastQuiet = useSharedValue(0);

  const fc = useFrameCallback((info) => {
    'worklet';
    const s = sim.value;
    if (!s) return;
    const dt = Math.min(0.05, (info.timeSincePreviousFrame ?? 16) / 1000);
    stepSim(s, dt);
    tick.value = s.T;
    const nb = takeBloops(s);
    if (nb > 0) scheduleOnRN(sound, 'bubbles', nb);
    if (s.quietBloops !== lastQuiet.value) {
      lastQuiet.value = s.quietBloops;
      scheduleOnRN(sound, 'quiet', 1);
    }
  }, false);
  useEffect(() => {
    fc.setActive(active);
  }, [active, fc]);

  const picture = useDerivedValue(() => {
    const t = tick.value; // 毎フレーム描き直す
    const s = sim.value;
    if (!s || t < 0) return EMPTY;
    const m = murkSV.value;
    return createPicture((canvas) => drawScene(canvas, s, imgs, m), { width: W, height: H });
  }, [imgs, W, H]);

  // タップ（UI スレッドで当たり判定 → 結果を JS へ）
  const onTapRef = useRef(onTap);
  useEffect(() => {
    onTapRef.current = onTap;
  }, [onTap]);
  const report = (k: TapKind) => onTapRef.current(k);
  const onPress = (x: number, y: number) => {
    scheduleOnUI(
      (px: number, py: number) => {
        'worklet';
        const s = sim.value;
        if (!s) return;
        const r = tapAt(s, px, py);
        if (r === 'creature') scheduleOnRN(report, tapCreature(s) === 'peek' ? 'creature-peek' : 'creature-walk');
        else if (r === 'burrow') scheduleOnRN(report, 'burrow');
      },
      x,
      y,
    );
  };

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () =>
        scheduleOnUI(() => {
          'worklet';
          if (sim.value) zoomIn(sim.value);
        }),
      zoomOut: () =>
        scheduleOnUI(() => {
          'worklet';
          if (sim.value) sim.value.zoom = false;
        }),
      setEmerge: (on: boolean) =>
        scheduleOnUI((v: boolean) => {
          'worklet';
          if (sim.value) sim.value.et = v ? 1 : 0;
        }, on),
      bubbles: (x: number, y: number, n: number) =>
        scheduleOnUI(
          (bx: number, by: number, bn: number) => {
            'worklet';
            if (sim.value) addBubbles(sim.value, bx, by, bn);
          },
          x,
          y,
          n,
        ),
      mouthBubbles: (n: number, dy: number) =>
        scheduleOnUI(
          (bn: number, d: number) => {
            'worklet';
            const s = sim.value;
            if (!s) return;
            const [x, y] = mouth(s);
            addBubbles(s, x, y + d, bn);
          },
          n,
          dy,
        ),
    }),
    [sim],
  );

  return (
    // タップの位置は「レスポンダー」の座標で受ける（Pressable の onPress は Web で位置が入らないため）
    <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} onResponderRelease={(e) => onPress(e.nativeEvent.locationX, e.nativeEvent.locationY)}>
      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        <Picture picture={picture} />
      </Canvas>
    </View>
  );
}
