// からだの町を、ななめ上から見た小さなジオラマとして描く（react-native-svg）
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import type { Mood, Obj, Town } from './town';

type P = [number, number];
const pts = (a: P[]) => a.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

const SKY: Record<string, [string, string]> = {
  'sun-day': ['#6EC1F5', '#D7F0FF'],
  'cloud-day': ['#95AFC6', '#E2EAF1'],
  'rain-day': ['#6B8196', '#B9C6D2'],
  'sun-night': ['#0B1533', '#2C3E70'],
  'cloud-night': ['#121A2E', '#323E5C'],
  'rain-night': ['#0E1524', '#2A3444'],
};

const WALLS = ['#FFF6E8', '#F3E6D2', '#E9F1F8', '#FBEAEA'];
const ROOFS = ['#E46C4C', '#4E7CD6', '#E8A73A', '#5AA466'];
const AWNING = ['#FF6B6B', '#4DABF7', '#FAB005', '#40C057'];
const LEAVES = ['#5DBB63', '#4CAF50', '#7BC96F', '#66BB6A'];

// 決まった種から同じ並びの乱数を出す（描くたびに同じ絵になる）
function seq(seed: number) {
  const box = { s: seed };
  return () => {
    box.s = (box.s * 16807) % 2147483647;
    return box.s / 2147483647;
  };
}

function useReduceMotion() {
  const [rm, setRm] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setRm).catch(() => {});
  }, []);
  return rm;
}

function useLoop(ms: number, on: boolean) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!on) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    a.start();
    return () => a.stop();
  }, [v, ms, on]);
  return v;
}

export function TownView({ town, mood, width, height, night: nightProp }: { town: Town; mood: Mood; width: number; height: number; night?: boolean }) {
  const hour = new Date().getHours();
  const night = nightProp ?? (hour < 6 || hour >= 18);
  const reduce = useReduceMotion();
  const rain = useLoop(1100, mood === 'rain' && !reduce);
  const drift = useLoop(24000, mood !== 'sun' && !reduce);

  const scene = useMemo(() => drawTown(town, width, height, night, mood), [town, width, height, night, mood]);
  const sky = SKY[`${mood}-${night ? 'night' : 'day'}`];

  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <LinearGradient colors={sky} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {night ? <Stars width={width} height={height * 0.45} /> : null}
        {mood === 'sun' ? night ? <Moon x={width * 0.84} y={height * 0.15} r={Math.min(width, height) * 0.05} /> : <Sun x={width * 0.84} y={height * 0.15} r={Math.min(width, height) * 0.06} /> : null}
      </Svg>
      {mood !== 'sun' ? (
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-18, 18, -18] }) }] }]}>
          <Svg width={width} height={height}>
            <Clouds width={width} height={height} dark={mood === 'rain'} night={night} />
          </Svg>
        </Animated.View>
      ) : null}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        {scene}
      </Svg>
      {mood === 'rain' ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ translateY: rain.interpolate({ inputRange: [0, 1], outputRange: [-height, 0] }) }] }]}>
          <Svg width={width} height={height * 2}>
            <RainLines width={width} height={height * 2} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

function Sun({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r * 2.2} fill="#FFF3B0" opacity={0.35} />
      <Circle cx={x} cy={y} r={r * 1.5} fill="#FFE57A" opacity={0.5} />
      <Circle cx={x} cy={y} r={r} fill="#FFD43B" />
    </G>
  );
}
function Moon({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r * 1.8} fill="#FFF8D6" opacity={0.12} />
      <Circle cx={x} cy={y} r={r} fill="#FFF3C4" />
      <Circle cx={x + r * 0.45} cy={y - r * 0.2} r={r * 0.85} fill="#1B2950" />
    </G>
  );
}
function Stars({ width, height }: { width: number; height: number }) {
  const r = seq(7);
  return (
    <G>
      {Array.from({ length: 40 }, (_, k) => (
        <Circle key={k} cx={r() * width} cy={r() * height} r={0.6 + r() * 0.9} fill="#FFFFFF" opacity={0.35 + r() * 0.5} />
      ))}
    </G>
  );
}
function Clouds({ width, height, dark, night }: { width: number; height: number; dark: boolean; night: boolean }) {
  const c = night ? (dark ? '#2C3546' : '#3A4664') : dark ? '#9AA8B5' : '#FFFFFF';
  const cloud = (x: number, y: number, s: number, k: string) => (
    <G key={k} opacity={dark ? 0.95 : 0.9}>
      <Ellipse cx={x} cy={y} rx={34 * s} ry={14 * s} fill={c} />
      <Circle cx={x - 12 * s} cy={y - 8 * s} r={13 * s} fill={c} />
      <Circle cx={x + 8 * s} cy={y - 12 * s} r={16 * s} fill={c} />
    </G>
  );
  return (
    <G>
      {cloud(width * 0.2, height * 0.13, width / 380, 'a')}
      {cloud(width * 0.72, height * 0.1, (width / 380) * 1.2, 'b')}
      {dark ? cloud(width * 0.48, height * 0.2, (width / 380) * 0.9, 'c') : null}
    </G>
  );
}
function RainLines({ width, height }: { width: number; height: number }) {
  const r = seq(3);
  return (
    <G>
      {Array.from({ length: Math.round(width / 6) }, (_, k) => {
        const x = r() * width;
        const y = r() * height;
        return <Line key={k} x1={x} y1={y} x2={x - 3} y2={y + 12} stroke="#DCE8F2" strokeWidth={1.2} opacity={0.55} strokeLinecap="round" />;
      })}
    </G>
  );
}

function drawTown(town: Town, W: number, H: number, night: boolean, mood: Mood): ReactElement[] {
  const n = town.n;
  const tw = Math.min((W * 0.9) / n, (H * 0.9) / (1.9 + n / 2 + 0.45));
  const th = tw / 2;
  const slab = th * 0.9;
  const cx = W / 2;
  const oy = (H - n * th - slab) / 2 + tw * 0.75;
  const top = (i: number, j: number): P => [cx + ((i - j) * tw) / 2, oy + ((i + j) * th) / 2];

  const ground = night
    ? { a: '#3D6A49', b: '#386244', road: '#4B5160', plaza: '#6C6556', slabL: '#5A4636', slabR: '#4A392C', edge: '#2E4A36' }
    : { a: mood === 'rain' ? '#8EC57B' : '#A0D18B', b: mood === 'rain' ? '#86BD73' : '#97CA83', road: '#C9CCD3', plaza: '#ECDDBF', slabL: '#BE8E60', slabR: '#9F724A', edge: '#7FB36C' };

  const out: ReactElement[] = [];
  // 土台
  const T: P = [cx, oy];
  const R: P = [cx + (n * tw) / 2, oy + (n * th) / 2];
  const B: P = [cx, oy + n * th];
  const L: P = [cx - (n * tw) / 2, oy + (n * th) / 2];
  out.push(<Polygon key="slabL" points={pts([L, B, [B[0], B[1] + slab], [L[0], L[1] + slab]])} fill={ground.slabL} />);
  out.push(<Polygon key="slabR" points={pts([B, R, [R[0], R[1] + slab], [B[0], B[1] + slab]])} fill={ground.slabR} />);
  out.push(<Polygon key="top" points={pts([T, R, B, L])} fill={ground.a} />);

  // 地面のマス
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const [x, y] = top(i, j);
      const t = town.tiles[i][j];
      const fill = t === 'road' ? ground.road : t === 'plaza' ? ground.plaza : (i + j) % 2 ? ground.a : ground.b;
      out.push(<Polygon key={`t${i}-${j}`} points={pts([[x, y], [x + tw / 2, y + th / 2], [x, y + th], [x - tw / 2, y + th / 2]])} fill={fill} />);
      if (t === 'road' && (i === (n - 1) / 2 || j === (n - 1) / 2))
        out.push(<Line key={`m${i}-${j}`} x1={x - (i === (n - 1) / 2 ? -tw / 8 : tw / 8)} y1={y + th / 2 - th / 8} x2={x + (i === (n - 1) / 2 ? -tw / 8 : tw / 8)} y2={y + th / 2 + th / 8} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.7} />);
    }

  const objs = [...town.objs].sort((a, b) => a.i + a.j - (b.i + b.j) || order(a) - order(b));
  for (const o of objs) out.push(drawObj(o, top(o.i, o.j), tw, th, night));
  return out;
}

const order = (o: Obj) => (o.kind === 'lamp' ? 1 : o.kind === 'flower' ? -1 : 0);

function box(c: P, tw: number, th: number, f: number, h: number) {
  const a = (tw / 2) * f;
  const b = (th / 2) * f;
  const T: P = [c[0], c[1] - b];
  const R: P = [c[0] + a, c[1]];
  const B: P = [c[0], c[1] + b];
  const L: P = [c[0] - a, c[1]];
  const up = (p: P): P => [p[0], p[1] - h];
  return { T, R, B, L, Tu: up(T), Ru: up(R), Bu: up(B), Lu: up(L) };
}

// 面の上の窓（u: 横 0〜1、v: 下から 0〜1）
function windowOn(p0: P, p1: P, h: number, u0: number, u1: number, v0: number, v1: number): string {
  const at = (u: number, v: number): P => [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u - h * v];
  return pts([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
}

function drawObj(o: Obj, t: P, tw: number, th: number, night: boolean): ReactElement {
  const c: P = [t[0], t[1] + th / 2]; // マスの中心
  const k = `${o.kind}${o.i}-${o.j}`;
  const lit = (seed: number) => (night ? ((o.i * 7 + o.j * 3 + seed) % 5 === 0 ? '#2B3346' : '#FFD36E') : '#A9CDEB');

  if (o.kind === 'house' || o.kind === 'hall') {
    const hall = o.kind === 'hall';
    const f = hall ? 0.86 : 0.62;
    const h = hall ? th * (2.2 + 0.6 * o.size) : th * (0.95 + 0.55 * (o.size - 1));
    const wall = hall ? '#FBF8F2' : WALLS[o.variant % 4];
    const roof = hall ? '#3E73C9' : ROOFS[o.variant % 4];
    const b = box(c, tw, th, f, h);
    const apex: P = [c[0], c[1] - h - th * (hall ? 0.9 : 0.75)];
    const floors = hall ? 2 : o.size;
    const wins: ReactElement[] = [];
    for (let fl = 0; fl < floors; fl++) {
      const v0 = 0.18 + (fl / floors) * 0.8;
      const v1 = v0 + 0.5 / floors;
      wins.push(<Polygon key={`wl${fl}`} points={windowOn(b.L, b.B, h, 0.3, 0.62, v0, v1)} fill={lit(fl)} />);
      wins.push(<Polygon key={`wr${fl}`} points={windowOn(b.B, b.R, h, 0.38, 0.7, v0, v1)} fill={lit(fl + 2)} />);
    }
    return (
      <G key={k}>
        <Polygon points={pts([b.L, b.B, b.Bu, b.Lu])} fill={shade(wall, 0.92)} />
        <Polygon points={pts([b.B, b.R, b.Ru, b.Bu])} fill={shade(wall, 0.8)} />
        {wins}
        <Polygon points={pts([b.Lu, b.Bu, apex])} fill={shade(roof, 1.0)} />
        <Polygon points={pts([b.Bu, b.Ru, apex])} fill={shade(roof, 0.82)} />
        {hall ? (
          <G>
            <Line x1={apex[0]} y1={apex[1]} x2={apex[0]} y2={apex[1] - th * 0.9} stroke="#5B6070" strokeWidth={1} />
            <Polygon points={pts([[apex[0], apex[1] - th * 0.9], [apex[0] + tw * 0.16, apex[1] - th * 0.75], [apex[0], apex[1] - th * 0.6]])} fill="#FF6B6B" />
          </G>
        ) : null}
      </G>
    );
  }

  if (o.kind === 'shop') {
    const h = th * (1.6 + 0.9 * (o.size - 1));
    const b = box(c, tw, th, 0.72, h);
    const glass = night ? '#3B4B6B' : '#CFE2F5';
    const floors = 1 + o.size;
    const wins: ReactElement[] = [];
    for (let fl = 1; fl < floors; fl++) {
      const v0 = 0.22 + ((fl - 1) / (floors - 1)) * 0.72;
      const v1 = v0 + 0.5 / floors;
      wins.push(<Polygon key={`a${fl}`} points={windowOn(b.L, b.B, h, 0.15, 0.45, v0, v1)} fill={lit(fl)} />);
      wins.push(<Polygon key={`b${fl}`} points={windowOn(b.L, b.B, h, 0.55, 0.85, v0, v1)} fill={lit(fl + 1)} />);
      wins.push(<Polygon key={`c${fl}`} points={windowOn(b.B, b.R, h, 0.15, 0.45, v0, v1)} fill={lit(fl + 2)} />);
      wins.push(<Polygon key={`d${fl}`} points={windowOn(b.B, b.R, h, 0.55, 0.85, v0, v1)} fill={lit(fl + 3)} />);
    }
    return (
      <G key={k}>
        <Polygon points={pts([b.L, b.B, b.Bu, b.Lu])} fill={shade(glass, 0.95)} />
        <Polygon points={pts([b.B, b.R, b.Ru, b.Bu])} fill={shade(glass, 0.82)} />
        {wins}
        <Polygon points={windowOn(b.L, b.B, h, 0, 1, 0.02, 0.18)} fill={AWNING[o.variant % 4]} />
        <Polygon points={windowOn(b.B, b.R, h, 0, 1, 0.02, 0.18)} fill={shade(AWNING[o.variant % 4], 0.85)} />
        <Polygon points={pts([b.Tu, b.Ru, b.Bu, b.Lu])} fill={night ? '#5A6478' : '#F4F6F9'} />
      </G>
    );
  }

  if (o.kind === 'tree') {
    const r = tw * 0.2;
    const leaf = night ? shade(LEAVES[o.variant % 4], 0.6) : LEAVES[o.variant % 4];
    return (
      <G key={k}>
        <Ellipse cx={c[0]} cy={c[1] + th * 0.08} rx={r * 0.9} ry={r * 0.4} fill="#000" opacity={0.1} />
        <Rect x={c[0] - tw * 0.03} y={c[1] - th * 0.6} width={tw * 0.06} height={th * 0.62} fill="#8B5E3C" />
        <Circle cx={c[0]} cy={c[1] - th * 0.6 - r * 0.6} r={r} fill={leaf} />
        <Circle cx={c[0] - r * 0.35} cy={c[1] - th * 0.6 - r * 0.95} r={r * 0.4} fill="#FFFFFF" opacity={night ? 0.06 : 0.18} />
      </G>
    );
  }

  if (o.kind === 'flower') {
    const cols = ['#FF8FAB', '#FFD166', '#B39DFF', '#FF9F68'];
    return (
      <G key={k}>
        {[-0.18, 0, 0.18].map((d, q) => (
          <Circle key={q} cx={c[0] + d * tw} cy={c[1] + (q - 1) * th * 0.12} r={tw * 0.05} fill={cols[(o.variant + q) % 4]} opacity={night ? 0.6 : 1} />
        ))}
      </G>
    );
  }

  if (o.kind === 'forest') {
    const count = 1 + o.size;
    const g = night ? '#1F4D33' : '#2E7D4F';
    return (
      <G key={k}>
        {Array.from({ length: count }, (_, q) => {
          const dx = (q - (count - 1) / 2) * tw * 0.2;
          const dy = (q % 2) * th * 0.18;
          const w = tw * 0.16;
          const hh = th * (1.3 + (q % 2) * 0.3);
          const bx = c[0] + dx;
          const by = c[1] + dy;
          return (
            <G key={q}>
              <Polygon points={pts([[bx - w, by], [bx, by - hh], [bx, by]])} fill={g} />
              <Polygon points={pts([[bx, by], [bx, by - hh], [bx + w, by]])} fill={shade(night ? '#1F4D33' : '#2E7D4F', 0.82)} />
            </G>
          );
        })}
      </G>
    );
  }

  if (o.kind === 'lamp') {
    const x = c[0] + tw * 0.22;
    const y = c[1] - th * 0.05;
    return (
      <G key={k}>
        {night ? <Circle cx={x} cy={y - th * 1.05} r={tw * 0.22} fill="#FFD36E" opacity={0.22} /> : null}
        <Line x1={x} y1={y} x2={x} y2={y - th * 1.0} stroke="#5B6070" strokeWidth={1.2} />
        <Circle cx={x} cy={y - th * 1.05} r={tw * 0.045} fill={night ? '#FFE9A8' : '#FFE08A'} />
      </G>
    );
  }

  // fountain
  const rx = tw * 0.3 * (0.8 + 0.2 * o.size);
  return (
    <G key={k}>
      <Ellipse cx={c[0]} cy={c[1]} rx={rx} ry={rx / 2} fill="#D9E2EA" />
      <Ellipse cx={c[0]} cy={c[1] - 1} rx={rx * 0.78} ry={rx * 0.36} fill={night ? '#3D7FB0' : '#6EC6FF'} />
      <Path d={`M ${c[0]} ${c[1] - 1} q ${-tw * 0.06} ${-th * 0.5 * o.size} 0 ${-th * 0.7 * o.size} q ${tw * 0.06} ${th * 0.2 * o.size} 0 ${th * 0.7 * o.size}`} fill="#FFFFFF" opacity={0.85} />
    </G>
  );
}
