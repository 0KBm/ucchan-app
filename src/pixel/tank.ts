// 暗い水槽とオオサンショウウオのドット絵（見本 docs/prototype/src/tank.js を TypeScript に写したもの）
// 計算の順番まで見本と同じ。scripts/test-pixel.ts で1ピクセルずつ見比べている。
import type { Stage, Tod } from '../model';
import { Buf, hash, mix, type Color } from './buf';

export function vnoise(x: number, y: number, seed: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    xf = x - xi,
    yf = y - yi;
  const h = (i: number, j: number) => (hash(i, j, seed) % 1000) / 1000,
    s = (t: number) => t * t * (3 - 2 * t);
  const a = h(xi, yi),
    b = h(xi + 1, yi),
    c = h(xi, yi + 1),
    d = h(xi + 1, yi + 1),
    u = s(xf),
    v = s(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export type TankPalette = { water: string[]; shaft: string; shaftA: number; surf: string; surfHi: string; rock: string[]; moss: string[]; gravel: string[] };

export const TANK: Record<Tod, TankPalette> = {
  morning: {
    water: ['#29484a', '#1d393b', '#142b2e', '#0c1c1f'],
    shaft: '#d6ecd8',
    shaftA: 0.09,
    surf: '#3f6c66',
    surfHi: '#9fd0bd',
    rock: ['#1d2425', '#2f3738', '#434c4b', '#5f6964'],
    moss: ['#35502f', '#4d6c41'],
    gravel: ['#2a2824', '#38352f', '#47433b', '#5c564a'],
  },
  day: {
    water: ['#2e5355', '#214244', '#173133', '#0e2023'],
    shaft: '#e3f3dc',
    shaftA: 0.12,
    surf: '#4b7c73',
    surfHi: '#b5e0c9',
    rock: ['#1f2627', '#323b3b', '#47514f', '#66706a'],
    moss: ['#37552f', '#507244'],
    gravel: ['#2c2a25', '#3b3831', '#4b473e', '#615a4d'],
  },
  evening: {
    water: ['#3e3b30', '#2c2b25', '#1d2020', '#121718'],
    shaft: '#f2cc92',
    shaftA: 0.09,
    surf: '#6e5f45',
    surfHi: '#e8c38a',
    rock: ['#1f2020', '#332f2b', '#4a433b', '#695e50'],
    moss: ['#3e4a2c', '#5a663b'],
    gravel: ['#2a2520', '#39322b', '#4a4137', '#5f5446'],
  },
  night: {
    water: ['#152234', '#101b2a', '#0b1420', '#070d15'],
    shaft: '#a9bde6',
    shaftA: 0.05,
    surf: '#22344f',
    surfHi: '#7d95c4',
    rock: ['#11161d', '#1c232c', '#29323b', '#3b4550'],
    moss: ['#1f3330', '#2c4640'],
    gravel: ['#16181d', '#1e2128', '#282b33', '#353944'],
  },
};

export type Rock = { cx: number; cy: number; rx: number; ry: number; floor?: number; moss?: boolean };
export type Burrow = { cx: number; cy: number; rx: number; ry: number };

function rock(b: Buf, r: Rock, P: TankPalette, seed: number) {
  const { cx, cy, rx, ry } = r;
  const inside = (x: number, y: number) =>
    ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + (vnoise(x * 0.22, y * 0.22, seed) - 0.5) * 0.45 <= 1 && (r.floor == null || y <= r.floor);
  for (let y = Math.floor(cy - ry - 3); y <= cy + ry + 3; y++)
    for (let x = Math.floor(cx - rx - 3); x <= cx + rx + 3; x++) {
      if (!inside(x, y)) continue;
      const ny = (y - cy) / ry,
        nx = (x - cx) / rx;
      const n = vnoise(x * 0.35, y * 0.35, seed + 7);
      let k = ny < -0.55 ? 3 : ny < -0.1 ? 2 : ny < 0.45 ? 1 : 0;
      if (n > 0.68 && k > 0) k--;
      if (n < 0.2 && k < 3) k++;
      if (nx > 0.55 && k > 0 && ny > -0.4) k--;
      let c: Color = P.rock[k];
      if (hash(x, y, seed) % 23 === 0) c = mix(c, '#ffffff', 0.12);
      b.set(x, y, c);
      if (!inside(x, y - 1)) b.set(x, y, mix(P.rock[3], '#ffffff', 0.12));
      else if (!inside(x, y + 1) || !inside(x - 1, y) || !inside(x + 1, y)) b.set(x, y, mix(P.rock[0], '#000000', 0.35));
      // 上のほうの苔
      if (r.moss && ny < -0.25 && vnoise(x * 0.4, y * 0.4, seed + 3) > 0.55) b.set(x, y, P.moss[(x + y) % 2]);
    }
  return inside;
}

export type TankOpts = {
  tod?: Tod;
  floorY: number;
  seed?: number;
  noShafts?: boolean;
  noParticles?: boolean;
  rays?: boolean;
  weather?: 'rain';
  rocks?: Rock[];
  burrow?: Burrow;
  murky?: number;
  moss?: number;
};

export function drawTank(b: Buf, o: TankOpts) {
  const P = TANK[o.tod || 'day'],
    W = b.w,
    H = b.h,
    seed = o.seed || 3;
  const fy = (x: number) => o.floorY + Math.round((vnoise(x * 0.07, 3, seed) - 0.5) * 3);
  // 水
  b.vgrad(0, 0, W, H, P.water);
  if (o.tod === 'night')
    for (let y = 0; y < H * 0.45; y++)
      for (let x = 0; x < W; x++) {
        const d = Math.hypot(x - W * 0.7, y + 6) / (W * 0.5);
        if (d < 1) b.set(x, y, '#3a4f78', (1 - d) * 0.18);
      }
  // 遠くの影
  for (let x = 0; x < W; x++) {
    const top = Math.round(o.floorY - 6 - vnoise(x * 0.05, 1, seed + 2) * (H * 0.22));
    for (let y = top; y < o.floorY + 2; y++) b.set(x, y, P.water[3], 0.55);
  }
  // 遠くの水草
  for (let k = 0; k < Math.round(W / 14); k++) {
    const px = Math.round((k + 0.5) * 14 + (vnoise(k, 4, seed) - 0.5) * 8),
      ht = 10 + Math.round(vnoise(k, 9, seed) * H * 0.25);
    for (let j = 0; j < ht; j++) {
      const x = px + Math.round(Math.sin(j * 0.25 + k) * 1.2);
      b.set(x, o.floorY - j, P.moss[0], 0.35);
      if (j % 3 === 0) b.set(x + (j % 2 ? 1 : -1), o.floorY - j, P.moss[1], 0.3);
    }
  }
  // 光の筋
  if (!o.noShafts) {
    const sa = P.shaftA * (o.rays ? 1.8 : 1);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const t = vnoise((x + y * 0.42) * 0.09, 0.5, seed + 11);
        if (t > 0.55) b.set(x, y, P.shaft, ((sa * (t - 0.55)) / 0.45) * 2.2 * Math.max(0, 1 - y / (H * 1.05)));
      }
  }
  // 水面
  b.rect(0, 0, W, 2, P.surf, 0.9);
  for (let x = 0; x < W; x++) {
    if (hash(x, 1, seed) % 5 < 2) b.set(x, 1, P.surfHi, 0.7);
    if (hash(x, 2, seed) % 9 === 0) b.set(x, 2, P.surfHi, 0.35);
  }
  if (o.weather === 'rain')
    for (let k = 0; k < W / 4; k++) {
      const x = hash(k, 5, seed) % W;
      b.set(x - 2, 2, '#ffffff', 0.5);
      b.set(x + 2, 2, '#ffffff', 0.5);
      b.set(x - 1, 1, '#ffffff', 0.6);
      b.set(x + 1, 1, '#ffffff', 0.6);
      b.set(x, 3, '#ffffff', 0.35);
      const len = 4 + (k % 4) * 3;
      for (let j = 4; j < 4 + len; j += 2) b.set(x + (j % 4 ? 0 : 1), j, '#d8e8ff', 0.28);
    }
  if (o.weather === 'rain') b.rect(0, 0, W, H, '#1a2430', 0.18);
  // 砂利
  for (let x = 0; x < W; x++)
    for (let y = fy(x); y < H; y++) {
      const h = hash(x, y, seed + 5) % 100;
      let c: Color = P.gravel[h < 35 ? 1 : h < 65 ? 2 : h < 88 ? 0 : 3];
      if (y === fy(x)) c = mix(P.gravel[3], '#ffffff', 0.08);
      b.set(x, y, c);
    }
  for (let k = 0; k < W / 3; k++) {
    const x = hash(k, 7, seed) % W,
      y = fy(x) + 1 + (hash(k, 8, seed) % Math.max(1, H - fy(x) - 1));
    b.rect(x, y, 2, 1, mix(P.gravel[3], '#ffffff', 0.18));
    b.set(x, y + 1, P.gravel[0]);
  }
  // 岩
  const insides: ((x: number, y: number) => boolean)[] = [];
  (o.rocks || []).forEach((r, i) => insides.push(rock(b, Object.assign({ moss: true }, r), P, seed + 20 + i)));
  // 巣穴
  if (o.burrow) {
    const { cx, cy, rx, ry } = o.burrow;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
        if (d > 1 || y > cy + ry * 0.55) continue;
        b.set(x, y, d > 0.75 ? '#0a0f10' : '#040708');
      }
  }
  // 落ち葉
  for (let k = 0; k < Math.round(W / 22); k++) {
    const x = 4 + (hash(k, 11, seed) % (W - 8)),
      y = fy(x) + 1 + (hash(k, 12, seed) % 3);
    const c = ['#6d4626', '#8a5a2f', '#5a3a22'][k % 3];
    const cc = o.tod === 'night' ? mix(c, '#1a2233', 0.55) : c;
    b.rect(x, y, 3, 1, cc);
    b.set(x + 1, y - 1, cc);
    b.set(x + 3, y, mix(cc, '#000000', 0.3));
  }
  // 粒
  if (!o.noParticles)
    for (let k = 0; k < (W * H) / 140; k++) {
      const x = hash(k, 13, seed) % W,
        y = 3 + (hash(k, 14, seed) % Math.max(1, o.floorY - 4));
      b.set(x, y, P.surfHi, 0.22 + (k % 3) * 0.08);
    }
  if (o.murky) {
    b.rect(0, 0, W, H, '#5b5a3a', o.murky * 0.28);
    for (let k = 0; k < (W * H) / 50; k++) b.set(hash(k, 31, seed) % W, hash(k, 32, seed) % H, '#8f8c5e', 0.25);
  }
  if (o.moss) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x < 4 || x > W - 5 || y > H - 4) && hash(x, y, 77) % 100 < o.moss * 45) b.set(x, y, P.moss[(x * 7 + y) % 2], 0.85);
  return { fy, P, insides };
}

// ---------- 生き物（横向き、川底に寝そべる・歩く） ----------
type Look = { L: number; H: number; gills: number; base: string; hi: string; lo: string; blot: string; speck: string; out: string; moss?: boolean };
export const LOOK: Record<Stage, Look> = {
  larva: { L: 46, H: 10, gills: 2, base: '#8c6a47', hi: '#a9875f', lo: '#6a5036', blot: '#4c3624', speck: '#b99a70', out: '#20150d' },
  juvenile: { L: 52, H: 11, gills: 1, base: '#826444', hi: '#9e7f5a', lo: '#624a33', blot: '#463222', speck: '#b0926b', out: '#1e140c' },
  adult: { L: 58, H: 12, gills: 0, base: '#79603f', hi: '#957756', lo: '#5a4630', blot: '#3f2d1f', speck: '#a88a64', out: '#1c120b' },
  nushi: { L: 66, H: 13, gills: 0, base: '#6c553a', hi: '#866a4c', lo: '#4f3d2a', blot: '#33251a', speck: '#9c7f5c', out: '#1a110a', moss: true },
};
type LookKey = 'base' | 'hi' | 'lo' | 'blot' | 'speck' | 'out';
const shade = (c: Color, night?: boolean): Color => (night ? mix(c, '#2a3a5a', 0.3) : c);

export type SideOpts = {
  stage?: Stage;
  x: number;
  y: number; // 足の行
  pose?: 'lie' | 'walk' | 'up';
  step?: number;
  phase?: number;
  face?: number; // 1=右向き、-1=左向き
  night?: boolean;
  sleep?: boolean;
  shine?: boolean;
  seed?: number;
  clip?: (x: number, y: number) => boolean;
};

export function side(b: Buf, o: SideOpts) {
  const S = LOOK[o.stage || 'larva'],
    L = S.L,
    H = S.H,
    night = o.night;
  const C = (k: LookKey) => shade(S[k], night);
  const face = o.face || 1,
    base = o.y;
  const tailEnd = Math.round(L * 0.42),
    headStart = Math.round(L * 0.7);
  const cells = new Map<string, number>(),
    k = (x: number, y: number) => x + ',' + y,
    top: Record<number, number> = {},
    bot: Record<number, number> = {};
  const pose = o.pose || 'lie';
  const hc = L * 0.8,
    hr = L * 0.205;
  for (let x = 0; x < L; x++) {
    let t: number,
      lift = 0;
    if (x < tailEnd) {
      const u = x / tailEnd;
      t = 1.5 + (H * 0.7 - 1.5) * Math.pow(u, 0.7);
      lift = Math.round((1 - u) * 1.8);
    } else if (x < headStart - 2) {
      const u = (x - tailEnd) / (headStart - 2 - tailEnd);
      t = H * (0.74 + 0.14 * Math.sin(u * Math.PI));
    } else if (x < hc) {
      const u = (x - (headStart - 2)) / (hc - headStart + 2);
      t = H * (0.74 + 0.22 * Math.sin(u * Math.PI * 0.5));
    } else {
      const u = (x - hc) / hr;
      t = H * 0.96 * Math.sqrt(Math.max(0, 1 - u * u * u));
      t = Math.max(t, 3);
    }
    let bt = base - 1 - lift,
      tp = Math.round(bt - t + 1);
    if (pose === 'walk' && x < tailEnd) {
      const w = Math.round(Math.sin((x / tailEnd) * Math.PI * 1.5 + (o.phase || 0)) * 1.4 * (1 - x / tailEnd));
      bt += w;
      tp += w;
    }
    if (pose === 'up' && x >= headStart - 4) {
      const r = Math.round((x - (headStart - 4)) * 0.6);
      bt -= r;
      tp -= r;
    }
    top[x] = tp;
    bot[x] = bt;
    for (let y = tp; y <= bt; y++) cells.set(k(x, y), 1);
  }
  // 足（横に広げて、指は地面に）
  const fx = headStart - 3,
    hx = tailEnd + 2;
  const front = [
    [fx, bot[fx] + 1],
    [fx + 1, bot[fx] + 1],
    [fx + 1, base],
    [fx + 2, base],
    [fx + 3, base],
    [fx + 4, base],
  ];
  const hind = [
    [hx, bot[hx] + 1],
    [hx - 1, bot[hx] + 1],
    [hx - 1, base],
    [hx - 2, base],
    [hx - 3, base],
    [hx - 4, base],
    [hx, base],
  ];
  if (pose === 'walk') {
    const d = (o.step || 0) % 2 ? -1 : 1;
    front.forEach((p) => (p[0] += d));
    hind.forEach((p) => (p[0] -= d));
  }
  [...front, ...hind].forEach(([x, y]) => {
    if (!cells.has(k(x, y))) cells.set(k(x, y), 2);
  });
  const W = (x: number) => (face > 0 ? o.x + x : o.x + (L - 1 - x));
  const put = (x: number, y: number, c: Color, a?: number) => {
    const wx = W(x);
    if (o.clip && !o.clip(wx, y)) return;
    b.set(wx, y, c, a);
  };
  // ふち
  const outs = new Set<string>();
  for (const key of cells.keys()) {
    const [x, y] = key.split(',').map(Number);
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].forEach(([dx, dy]) => {
      const nk = k(x + dx, y + dy);
      if (!cells.has(nk)) outs.add(nk);
    });
  }
  for (const key of outs) {
    const [x, y] = key.split(',').map(Number);
    if (y > base) continue;
    put(x, y, C('out'));
  }
  // ぬり
  const sd = o.seed || 9;
  for (const [key, v] of cells) {
    const [x, y] = key.split(',').map(Number);
    const rel = (y - top[x]) / Math.max(1, bot[x] - top[x]);
    let c = rel < 0.25 ? C('hi') : rel > 0.78 ? C('lo') : C('base');
    if (v === 2) c = y === base ? C('speck') : C('lo');
    else {
      const n = vnoise(x * 0.26, y * 0.42, sd);
      if (n > 0.67 && rel > 0.12 && rel < 0.85) c = C('blot');
      else if (hash(x, y, sd) % 13 === 0) c = C('speck');
      if (x >= headStart && rel < 0.5 && hash(x, y, sd + 1) % 5 === 0) c = C('speck'); // 頭のいぼ
      if (x < tailEnd && y === top[x]) c = mix(C('hi'), '#ffffff', 0.1);
    }
    put(x, y, c);
  }
  // 体の横のひだ（おとな）と首のしわ
  if (!S.gills) for (let x = hx + 1; x < fx - 1; x++) put(x, bot[x] - 1 - (x % 4 === 0 ? 1 : 0), mix(C('speck'), '#ffffff', 0.08));
  for (const dx of [-1, 1]) {
    const x = headStart + dx;
    for (let y = top[x] + 2; y < bot[x]; y++) if ((y + dx) % 2 === 0) put(x, y, C('lo'));
  }
  // 口：頭を横切る長いほほえみ
  const mEnd = Math.round(L * 0.75);
  for (let x = mEnd; x < L - 1; x++) put(x, bot[x] - 2, C('out'));
  put(mEnd - 1, bot[mEnd - 1] - 3, C('out'));
  for (let x = mEnd; x < L - 2; x++) put(x, bot[x] - 1, mix(C('lo'), C('speck'), 0.3));
  // 鼻の穴と目（小さく、まぶたなし）
  put(L - 2, top[L - 2] + 1, C('out'));
  const ex = Math.round(L * 0.86),
    ey = top[ex] + 2;
  if (o.sleep) {
    put(ex, ey + 1, C('out'));
    put(ex + 1, ey + 1, C('out'));
  } else {
    put(ex, ey, '#0b0705');
    put(ex + 1, ey, '#0b0705');
    put(ex, ey + 1, '#0b0705');
    put(ex + 1, ey + 1, '#0b0705');
    if (o.shine === true) put(ex, ey, night ? '#9fb0cc' : '#e8dcc6', 0.6);
  }
  put(ex + 1, ey + 3, '#d58f80', night ? 0.25 : 0.4);
  // えら（幼生）：頭のうしろの短いふさ
  if (S.gills) {
    const gx = headStart,
      gy = top[gx];
    const fr =
      S.gills === 2
        ? [
            [
              [0, 1],
              [-1, 0],
              [-2, -1],
              [-3, -2],
            ],
            [
              [0, 2],
              [-1, 2],
              [-2, 1],
              [-3, 1],
              [-4, 0],
            ],
            [
              [0, 3],
              [-1, 3],
              [-2, 4],
              [-3, 4],
            ],
            [
              [0, 4],
              [-1, 5],
              [-2, 6],
            ],
          ]
        : [
            [
              [0, 2],
              [-1, 1],
              [-2, 1],
            ],
            [
              [0, 3],
              [-1, 4],
            ],
          ];
    fr.forEach((f) => f.forEach(([dx, dy], j) => put(gx + dx, gy + dy, shade(j === f.length - 1 ? '#e6a99c' : '#c0817a', night))));
  }
  if (S.moss) for (let x = tailEnd; x < headStart; x += 2) if (hash(x, 1, 5) % 3) put(x, top[x], x % 4 ? '#5f7a3d' : '#7c9a4e');
  return { headX: W(L - 3), headY: top[L - 3] - 1, L };
}

// ---------- 生き物（正面、巣穴から顔を出す） ----------
export type FrontOpts = {
  stage?: Stage;
  cx: number;
  y: number; // 頭のいちばん下の行
  w?: number;
  h?: number;
  ex?: number;
  ey?: number;
  night?: boolean;
  sleep?: boolean;
  open?: boolean;
  gp?: number; // えらの2コマ
  shine?: boolean;
  seed?: number;
};

export function front(b: Buf, o: FrontOpts) {
  const S = LOOK[o.stage || 'larva'],
    night = o.night,
    C = (k: LookKey) => shade(S[k], night);
  const Wd = o.w || 26,
    Hd = o.h || Math.round(Wd * 0.46),
    cx = o.cx,
    by = o.y;
  const cy = by - Hd / 2 + 1.5;
  const inside = (x: number, y: number) => {
    const dx = Math.abs(x + 0.5 - cx) / (Wd / 2),
      dy = Math.abs(y + 0.5 - cy) / (Hd / 2);
    return Math.pow(dx, o.ex || 2.6) + Math.pow(dy, o.ey || 2.2) <= 1 && y <= by;
  };
  const cells: [number, number][] = [];
  for (let y = Math.floor(cy - Hd); y <= by; y++) for (let x = Math.floor(cx - Wd); x <= cx + Wd; x++) if (inside(x, y)) cells.push([x, y]);
  const isIn = new Set(cells.map(([x, y]) => x + ',' + y));
  // 手
  const hands: [number, number][] = [];
  [-1, 1].forEach((s) => {
    const hx = Math.round(cx + s * (Wd / 2 - 2));
    for (let i = 0; i < 5; i++) hands.push([hx + s * (i - 1), by + 1]);
    hands.push([hx, by], [hx + s, by]);
  });
  hands.forEach(([x, y]) => isIn.add(x + ',' + y));
  // ふち
  for (const key of isIn) {
    const [x, y] = key.split(',').map(Number);
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].forEach(([dx, dy]) => {
      if (!isIn.has(x + dx + ',' + (y + dy)) && y + dy <= by + 1) b.set(x + dx, y + dy, C('out'));
    });
  }
  const sd = o.seed || 4;
  cells.forEach(([x, y]) => {
    const rel = (y - (cy - Hd / 2)) / Hd;
    let c = rel < 0.28 ? C('hi') : rel > 0.82 ? C('lo') : C('base');
    const n = vnoise(x * 0.45, y * 0.6, sd);
    if (n > 0.71 && rel > 0.15) c = C('blot');
    else if (hash(x, y, sd) % 7 === 0 && rel < 0.6) c = C('speck');
    b.set(x, y, c);
  });
  hands.forEach(([x, y]) => b.set(x, y, y > by ? C('speck') : C('lo')));
  hands
    .filter(([, y]) => y > by)
    .forEach(([x, y], i) => {
      if (i % 5 === 1 || i % 5 === 3) b.set(x, y, C('lo'));
    });
  // 顔
  const eyeY = Math.round(cy - Hd * 0.14),
    ex = Math.round(Wd * 0.29);
  [-1, 1].forEach((s) => {
    const x = Math.round(cx + s * ex) - (s < 0 ? 1 : 0);
    if (o.sleep) {
      b.set(x, eyeY + 1, C('out'));
      b.set(x + 1, eyeY + 1, C('out'));
    } else {
      b.rect(x, eyeY, 2, 2, '#0b0705');
      if (o.shine === true) b.set(x, eyeY, night ? '#9fb0cc' : '#f4e8d2');
    }
    b.set(Math.round(cx + s * 2) - (s < 0 ? 1 : 0), Math.round(cy - Hd * 0.36), mix(C('out'), C('base'), 0.35)); // 鼻の穴
    b.set(Math.round(cx + s * (ex + 1)) - (s < 0 ? 1 : 0), eyeY + 3, '#d58f80', night ? 0.25 : 0.45); // ほお
  });
  const my = Math.round(cy + Hd * 0.2),
    mw = Math.round(Wd * 0.4);
  if (o.open) {
    for (let x = Math.round(cx - mw); x <= cx + mw; x++) {
      const dep = Math.round(3 * Math.sqrt(Math.max(0, 1 - ((x - cx) / mw) ** 2)));
      for (let y = my; y <= my + dep; y++) b.set(x, y, y === my + dep ? '#8b4a4a' : '#2a0f10');
      b.set(x, my - 1, C('out'));
    }
  } else {
    for (let x = Math.round(cx - mw); x <= cx + mw; x++) {
      const edge = Math.abs(x - cx) > mw - 2;
      b.set(x, my - (edge ? 1 : 0), C('out'));
      if (!edge) b.set(x, my + 1, C('lo'));
    }
  }
  // 両側のえら（幼生）：小さなふさ
  if (S.gills)
    [-1, 1].forEach((s) => {
      const gx = Math.round(cx + s * (Wd / 2)) - (s < 0 ? 1 : 0),
        gy = Math.round(cy - Hd * 0.1);
      [
        [0, 0],
        [1, -1],
        [2, -2],
        [1, 1],
        [2, 0],
        [3, -1],
        [2, 2],
        [3, 2],
      ].forEach(([dx, dy], j) =>
        b.set(gx + s * (dx + 1 + (o.gp && dx >= 2 ? 1 : 0)), gy + dy - (o.gp && dx >= 3 ? 1 : 0), shade(j % 3 === 2 ? '#e6a99c' : '#c0817a', night)),
      );
    });
  return { cx, cy };
}

export function eggs2(b: Buf, o: { x: number; y: number; n?: number; r?: number }) {
  const n = o.n || 7,
    r = o.r || 2.6,
    sp = Math.round(r * 2 + 1);
  const ys = (i: number) => o.y + Math.round(Math.sin(i * 0.8) * 2);
  for (let i = 0; i < n - 1; i++) for (let t = 0; t <= sp; t++) b.set(o.x + i * sp + t, Math.round(ys(i) + ((ys(i + 1) - ys(i)) * t) / sp), '#9fb3a6', 0.7);
  for (let i = 0; i < n; i++) {
    const x = o.x + i * sp,
      y = ys(i);
    b.disc(x, y, r, '#c9d8cc', 0.55);
    b.disc(x, y, r * 0.45, '#e2b75a');
    b.set(Math.round(x - r * 0.45), Math.round(y - r * 0.45), '#ffffff', 0.7);
  }
}

// ---------- 小さな水槽の絵 ----------
export type SceneCreature =
  | { mode: 'peek'; stage?: Stage; cx: number; y: number; w?: number; h?: number; sleep?: boolean; open?: boolean }
  | { mode: 'eggs'; x: number; y: number; n?: number; r?: number }
  | { mode: 'side'; stage?: Stage; x: number; y: number; pose?: 'lie' | 'walk' | 'up'; face?: number; sleep?: boolean; phase?: number };

export type SceneOpts = TankOpts & { w: number; h: number; creature?: SceneCreature };

export function scene(o: SceneOpts) {
  const b = new Buf(o.w, o.h),
    night = o.tod === 'night';
  drawTank(b, o);
  if (o.creature) {
    const c = o.creature;
    if (c.mode === 'peek') front(b, { stage: c.stage || 'larva', cx: c.cx, y: c.y, w: c.w || 24, h: c.h || 11, night, sleep: c.sleep, open: c.open });
    else if (c.mode === 'eggs') eggs2(b, { x: c.x, y: c.y, n: c.n || 6, r: c.r || 2.6 });
    else side(b, { stage: c.stage || 'larva', x: c.x, y: c.y, pose: c.pose || 'lie', face: c.face || 1, night, sleep: c.sleep, phase: c.phase });
  }
  return b;
}

// ウィジェットの大きさ（見本 tank.js の P）
export const PRESETS = {
  small: (tod: Tod, ex: Partial<SceneOpts> = {}) =>
    scene(Object.assign({ w: 85, h: 85, tod, floorY: 68, seed: 5, rocks: [{ cx: 60, cy: 55, rx: 30, ry: 22, floor: 69 }, { cx: 8, cy: 66, rx: 13, ry: 7, floor: 70 }], burrow: { cx: 57, cy: 61, rx: 17, ry: 12 } }, ex)),
  medium: (tod: Tod, ex: Partial<SceneOpts> = {}) =>
    scene(
      Object.assign(
        { w: 182, h: 85, tod, floorY: 68, seed: 8, rocks: [{ cx: 42, cy: 54, rx: 34, ry: 23, floor: 69 }, { cx: 98, cy: 67, rx: 14, ry: 6, floor: 70 }, { cx: 170, cy: 62, rx: 22, ry: 14, floor: 70 }], burrow: { cx: 40, cy: 61, rx: 17, ry: 12 } },
        ex,
      ),
    ),
  large: (tod: Tod, ex: Partial<SceneOpts> = {}) =>
    scene(Object.assign({ w: 182, h: 120, tod, floorY: 100, seed: 12, rocks: [{ cx: 128, cy: 82, rx: 46, ry: 30, floor: 101 }, { cx: 18, cy: 96, rx: 20, ry: 9, floor: 102 }], burrow: { cx: 124, cy: 92, rx: 17, ry: 11 } }, ex)),
};

// ---------- いきもの画面の水槽（見本 app.js の layout・opts） ----------
export const AW = 131; // ドット絵の論理幅
// 顔の形（目の光なし）。水槽では、夜のさんぽ（横向き、頭の高さ10）と同じ縮尺の 24×11（12/12 オーナー決定）。
// リラックスのセッションでは、輪の中で大きく見せるので見本どおり 42×19。
export const FACE = { stage: 'larva' as Stage, w: 24, h: 11 };
export const FACE_BIG = { stage: 'larva' as Stage, w: 42, h: 19 };
export const BURROW = { x: 90, rx: 26, ry: 18 }; // 巣穴の中心の横位置と半径（中心の高さは floorY − 13）

// 画面の大きさ → 拡大率 s・論理の高さ AH・床の高さ floorY
export function tankSize(W: number, H: number) {
  const s = W / AW,
    AH = Math.ceil(H / s);
  return { AW, AH, s, floorY: Math.round(AH * 0.64) };
}

export function tankOpts(AH: number, tod: Tod): TankOpts {
  const f = Math.round(AH * 0.64);
  return {
    tod,
    floorY: f,
    seed: 21,
    noShafts: true,
    noParticles: true,
    rocks: [
      { cx: 42, cy: f - 7, rx: 16, ry: 9, floor: f + 2 },
      { cx: 94, cy: f - 30, rx: 52, ry: 36, floor: f + 2 },
      { cx: 10, cy: f - 6, rx: 20, ry: 11, floor: f + 3 },
    ],
    burrow: { cx: BURROW.x, cy: f - 13, rx: BURROW.rx, ry: BURROW.ry },
  };
}

// 光の筋の層（水槽より35%広い。左右にゆっくり揺らす）
export const SHAFT_W = Math.round(AW * 1.35);
export function drawShafts(AH: number, tod: Tod) {
  const P = TANK[tod],
    sb = new Buf(SHAFT_W, AH);
  for (let y = 0; y < AH; y++)
    for (let x = 0; x < SHAFT_W; x++) {
      const t = vnoise((x + y * 0.42) * 0.09, 0.5, 32);
      if (t > 0.55) sb.set(x, y, P.shaft, ((P.shaftA * 2 * (t - 0.55)) / 0.45) * 2.2 * Math.max(0, 1 - y / (AH * 1.05)));
    }
  return sb;
}

// けさの拾いもの：すべすべの小石（26×26）
export function pebble() {
  const b = scene({ w: 26, h: 26, tod: 'day', floorY: 18, seed: 9, rocks: [] });
  b.disc(13, 17, 6, '#2c3134');
  b.disc(13, 16.5, 5, '#9aa3a2');
  b.disc(12, 15, 3, '#b9c1bd');
  b.set(10, 13, '#e8eeea');
  b.set(11, 13, '#e8eeea');
  return b;
}
