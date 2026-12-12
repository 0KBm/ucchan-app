// 水槽の中の動き：生き物の状態・まばたき・えら・呼吸・歩く・泡・粒・カメラ（見本 app.js の frame・camTarget・stepCam）
// 画面と切り離した純粋な計算。UI スレッドで毎フレーム動かすため、関数は 'worklet' にしてある。
// 数字は見本と同じ。フレームごとに足していた量（泡と粒の揺れ）は、60fps のときと同じになるよう dt でそろえた。
import type { DayPlace } from '../model';

export type Bubble = { x: number; y: number; vy: number; p: number; big: boolean };
export type Particle = { x: number; y: number; v: number; p: number; a: number };

export type Sim = {
  // 大きさ（論理ピクセル＝ドット絵の1マス。画面のピクセルは × s）
  W: number;
  H: number;
  AW: number;
  AH: number;
  s: number;
  floorY: number;
  T: number; // 経過時間（秒）
  seed: number; // 乱数の種
  reduce: boolean; // 視差効果を減らす
  noRandomPause: boolean; // テスト用：歩いている途中で勝手に止まらない
  night: boolean;
  mode: 'peek' | 'walk'; // 昼は正面（巣穴）、夜は横向きで歩く
  day: DayPlace;
  e: number; // 顔の出ぐあい 0〜1
  et: number; // 目標の出ぐあい
  bubT: number;
  blink: number;
  nextBlink: number;
  open: number; // 口を開けている残り時間
  gp: number; // えらのコマ 0/1
  gpT: number;
  x: number; // 歩く位置（左端）
  dir: number; // 1=右、-1=左
  step: number;
  stepT: number;
  pause: number;
  phase: number; // 尾のゆらぎ
  zoom: boolean;
  cam: { z: number; fx: number; fy: number };
  parts: Particle[];
  bubbles: Bubble[];
  emitted: number; // 泡を出した回数（テスト用）
  pendingBloops: number; // まだ鳴らしていない泡のポコッの数（画面側で最大3つ鳴らして0に戻す）
  bloopT: number; // 次の小さなポコッまで
  quietBloops: number; // 小さなポコッを鳴らした回数（画面側は増えたら鳴らす）
  // 毎フレームの結果
  sy: number; // 呼吸の縦の伸び
  tx: number; // 生き物の絵の左上（画面のピクセル、カメラの前）
  ty: number;
  alpha: number;
};

export const SPRITE = { w: 64, h: 34, originY: 0.82 }; // 生き物の絵の大きさと、伸び縮みの基準（足元）
// タップで「生き物」とみなす範囲（絵の中の座標）。顔（24×11＋えら＋手）と、歩く姿の体
export const HIT = { peek: { x: 16, y: 14, w: 32, h: 18 }, walk: { x: 7, y: 8, w: 50, h: 16 } };
export const BURROW_X = 90;
export const WALK_SPEED = 2.4; // px/秒
export const ZOOM = 1.6;
export const FOLLOW = 3.4; // カメラの毎秒の追従率
export const SWAY_SEC = 26; // 光の筋の片道
export const PEEK = {
  emergeAfter: 1.0, // 寄ってから判定するまで（秒）
  shyChance: 0.2, // 出てこない確率
  shyBubbles: 5,
  shyEvery: 0.9,
  backDelay: 0.65, // 顔を引っこめてからズームを戻すまで
  stickyShyMin: 10, // 一度出てこなかったら N 分は出てこない（12/12 オーナー決定：10分）。0 にすると毎回抽選
};
export const DAY_OUT_CHANCE = 0.3; // 昼に入り口で休んでいる確率

// 種つきの乱数（0〜1）。見本 pixel.js の rng と同じ式
export function rand(r: { seed: number }) {
  'worklet';
  r.seed = (r.seed + 0x6d2b79f5) >>> 0;
  let t = r.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function pickDay(r: { seed: number }): DayPlace {
  'worklet';
  return rand(r) < DAY_OUT_CHANCE ? 'out' : 'hidden';
}

// のぞいたとき：顔を出すか、出てこないか
export function decidePeek(r: { seed: number }, lastShyAt: number | null, nowSec: number, P = PEEK): 'emerge' | 'shy' {
  if (P.stickyShyMin > 0 && lastShyAt !== null && nowSec - lastShyAt < P.stickyShyMin * 60) return 'shy';
  return rand(r) < P.shyChance ? 'shy' : 'emerge';
}

export function createSim(o: { W: number; H: number; seed: number; reduce: boolean }): Sim {
  'worklet';
  const AW = 131,
    s = o.W / AW,
    AH = Math.ceil(o.H / s),
    floorY = Math.round(AH * 0.64);
  const sim: Sim = {
    W: o.W,
    H: o.H,
    AW,
    AH,
    s,
    floorY,
    T: 0,
    seed: o.seed >>> 0,
    reduce: o.reduce,
    noRandomPause: false,
    night: false,
    mode: 'peek',
    day: 'hidden',
    e: 0,
    et: 0,
    bubT: 2,
    blink: 0,
    nextBlink: 2.5,
    open: 0,
    gp: 0,
    gpT: 0,
    x: 8,
    dir: 1,
    step: 0,
    stepT: 0,
    pause: 0,
    phase: 0,
    zoom: false,
    cam: { z: 1, fx: 0, fy: 0 },
    parts: [],
    bubbles: [],
    emitted: 0,
    pendingBloops: 0,
    bloopT: 0,
    quietBloops: 0,
    sy: 1,
    tx: 0,
    ty: 0,
    alpha: 0,
  };
  for (let i = 0; i < 42; i++) sim.parts.push({ x: rand(sim) * AW, y: 4 + rand(sim) * 170, v: 0.6 + rand(sim) * 1.4, p: rand(sim) * 6.28, a: 0.15 + rand(sim) * 0.3 });
  return sim;
}

// 時間帯が変わったとき・開いたとき：夜は歩く、昼は巣穴の中か入り口
export function setScene(s: Sim, o: { night: boolean; day: DayPlace }) {
  'worklet';
  s.night = o.night;
  s.day = o.day;
  s.zoom = false;
  s.cam.z = 1;
  s.mode = o.night ? 'walk' : 'peek';
  s.e = s.et = o.night || o.day === 'out' ? 1 : 0;
}

export function addBubbles(s: Sim, x: number, y: number, n: number) {
  'worklet';
  for (let i = 0; i < n; i++) s.bubbles.push({ x: x + (rand(s) - 0.5) * 4, y: y - i * 3, vy: 7 + rand(s) * 5, p: rand(s) * 6.28, big: rand(s) < 0.4 });
  s.emitted++;
  s.pendingBloops += n;
}

export function mouth(s: Sim): [number, number] {
  'worklet';
  return s.mode === 'peek' ? [BURROW_X, s.floorY - 4] : [s.x + (s.dir > 0 ? 52 : 12), s.floorY + 2];
}

export function camTarget(s: Sim) {
  'worklet';
  if (!s.zoom) return null;
  return s.night ? { z: ZOOM, fx: (s.x + 32) * s.s, fy: (s.floorY - 4) * s.s } : { z: ZOOM, fx: BURROW_X * s.s, fy: (s.floorY - 10) * s.s };
}

// カメラ → 画面への変換（平行移動と拡大）。水槽の外が見えないように端で止める
export function camTransform(s: Sim) {
  'worklet';
  const z = s.cam.z;
  if (z < 1.0005 && !s.zoom) return { tx: 0, ty: 0, z: 1 };
  let tx = s.W / 2 - z * s.cam.fx,
    ty = s.H * 0.48 - z * s.cam.fy;
  tx = Math.min(0, Math.max(s.W - s.W * z, tx));
  ty = Math.min(0, Math.max(s.H - s.AH * s.s * z, ty));
  return { tx, ty, z };
}

// 寄るとき：いまズームしていなければ、注目点からまっすぐ寄る
export function zoomIn(s: Sim) {
  'worklet';
  s.zoom = true;
  const tg = camTarget(s);
  if (tg && s.cam.z < 1.01) {
    s.cam.fx = tg.fx;
    s.cam.fy = tg.fy;
  }
}

export function stepSim(s: Sim, dt: number) {
  'worklet';
  const f = dt * 60; // 60fps のときに 1
  s.T += dt;
  s.nextBlink -= dt;
  if (s.nextBlink <= 0) {
    s.blink = 0.16;
    s.nextBlink = 2.5 + rand(s) * 4.5;
  }
  if (s.blink > 0) s.blink -= dt;
  if (s.open > 0) s.open -= dt;
  s.gpT += dt;
  if (s.gpT > 0.9) {
    s.gpT = 0;
    s.gp = 1 - s.gp;
  }
  if (s.mode === 'peek') {
    s.e += (s.et - s.e) * Math.min(1, dt * 2.4);
    s.sy = s.reduce ? 1 : 1 + 0.028 * Math.sin((s.T * 2 * Math.PI) / 3.6);
    s.tx = (BURROW_X - 32) * s.s;
    s.ty = (s.floorY + 2 - 28 + (1 - s.e) * 10) * s.s;
    s.alpha = Math.max(0, Math.min(1, s.e * 1.3 - 0.15));
    if (s.e < 0.3) {
      s.bubT -= dt;
      if (s.bubT <= 0) {
        s.bubT = 3 + rand(s) * 4;
        addBubbles(s, 88 + rand(s) * 6, s.floorY - 17, 1 + (rand(s) < 0.4 ? 1 : 0));
      }
    }
  } else {
    s.alpha = 1;
    if (s.pause > 0) s.pause -= dt;
    else {
      s.x += s.dir * WALK_SPEED * dt;
      s.phase += dt * 2.2;
      s.stepT += dt;
      if (s.stepT > 0.42) {
        s.stepT = 0;
        s.step++;
      }
      if (s.x > s.AW - 56) {
        s.dir = -1;
        s.pause = 1.6;
      }
      if (s.x < -8) {
        s.dir = 1;
        s.pause = 1.6;
      }
      if (!s.noRandomPause && rand(s) < dt * 0.06) s.pause = 1.2 + rand(s) * 2;
    }
    s.sy = s.reduce ? 1 : 1 + 0.02 * Math.sin((s.T * 2 * Math.PI) / 3.2);
    s.tx = s.x * s.s;
    s.ty = (s.floorY + 8 - 22) * s.s;
  }
  // 生き物が見えているときは、ときどき小さくポコッ（見本：3〜9秒に一度）
  s.bloopT -= dt;
  if (s.bloopT <= 0) {
    s.bloopT = 3 + rand(s) * 6;
    if (s.e > 0.5) s.quietBloops++;
  }
  // カメラ
  const tg = camTarget(s);
  const k = s.reduce ? 1 : 1 - Math.exp(-dt * FOLLOW);
  s.cam.z += ((tg ? tg.z : 1) - s.cam.z) * k;
  s.cam.fx += ((tg ? tg.fx : s.cam.fx) - s.cam.fx) * k;
  s.cam.fy += ((tg ? tg.fy : s.cam.fy) - s.cam.fy) * k;
  if (s.cam.z < 1.0005 && !s.zoom) s.cam.z = 1;
  // 浮遊する粒
  for (const q of s.parts) {
    q.x += q.v * dt;
    q.y += Math.sin(s.T * 0.8 + q.p) * 0.04 * f;
    if (q.x > s.AW + 2) {
      q.x = -2;
      q.y = 4 + rand(s) * (s.floorY - 8);
    }
  }
  // 泡
  for (let i = s.bubbles.length - 1; i >= 0; i--) {
    const b = s.bubbles[i];
    b.y -= b.vy * dt;
    b.x += Math.sin(s.T * 5 + b.p) * 0.12 * f;
    if (b.y < 3) s.bubbles.splice(i, 1);
  }
}

// 鳴らす予定のポコッの数を受けとって、0 に戻す（画面側が毎フレーム呼ぶ）
export function takeBloops(s: Sim) {
  'worklet';
  const n = s.pendingBloops;
  s.pendingBloops = 0;
  return n;
}

// 画面の座標で、どこをタップしたか
export function tapAt(s: Sim, px: number, py: number): 'creature' | 'burrow' | null {
  'worklet';
  const c = camTransform(s);
  const lx = (px - c.tx) / c.z / s.s,
    ly = (py - c.ty) / c.z / s.s;
  const visible = !(s.mode === 'peek' && s.e < 0.5);
  const box = s.mode === 'peek' ? HIT.peek : HIT.walk;
  // 歩く姿は左向きのとき左右反転して描くので、範囲も反転する
  const bx = s.mode === 'walk' && s.dir < 0 ? SPRITE.w - box.x - box.w : box.x;
  const left = s.tx / s.s + bx,
    top = s.ty / s.s + box.y;
  if (visible && lx >= left && lx < left + box.w && ly >= top && ly < top + box.h) return 'creature';
  if (!s.zoom && !s.night && ((lx - BURROW_X) / 30) ** 2 + ((ly - (s.floorY - 13)) / 22) ** 2 <= 1) return 'burrow';
  return null;
}

// 生き物をタップ：顔が出ているなら口を開けて泡3つ、歩いているなら1.5秒止まって泡2つ
export function tapCreature(s: Sim): 'peek' | 'walk' {
  'worklet';
  const [x, y] = mouth(s);
  if (s.mode === 'peek') {
    s.open = 0.55;
    addBubbles(s, x, y - 4, 3);
    return 'peek';
  }
  s.pause = 1.5;
  addBubbles(s, x, y - 8, 2);
  return 'walk';
}

// 絵の番号：絵の中身（まばたき・口・えら・足・尾）が変わるときだけ変わる
export const WALK_PHASES = 25; // 尾のゆらぎを 1/4 ずつ区切った数（2π×4 ≒ 25）
export function spriteKey(s: Sim) {
  'worklet';
  if (s.mode === 'peek') return (s.blink > 0 ? 4 : 0) + (s.open > 0 ? 2 : 0) + s.gp;
  const q = ((Math.round(s.phase * 4) % WALK_PHASES) + WALK_PHASES) % WALK_PHASES;
  return 8 + ((s.blink > 0 ? 2 : 0) + (s.step % 2)) * WALK_PHASES + q;
}

// 光の筋の揺れ 0〜1（CSS の ease-in-out＝cubic-bezier(.42,0,.58,1)、26秒で片道、行ったり来たり）
export function swayAt(T: number) {
  'worklet';
  const per = SWAY_SEC * 2;
  let p = (((T % per) + per) % per) / SWAY_SEC;
  if (p > 1) p = 2 - p;
  const bx = (t: number) => 3 * 0.42 * t * (1 - t) * (1 - t) + 3 * 0.58 * t * t * (1 - t) + t * t * t;
  const by = (t: number) => 3 * t * t * (1 - t) + t * t * t;
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (bx(m) < p) lo = m;
    else hi = m;
  }
  return by((lo + hi) / 2);
}
