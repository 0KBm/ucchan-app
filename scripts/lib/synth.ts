/// <reference types="node" />
// 音をコードで作る（見本 docs/prototype/src/app.js の bed と bloop を、WebAudio と同じ計算で再現）。
// 著作権の心配がないよう、すべてノイズと正弦波から作る。

// ---- 乱数（毎回同じ音になるよう種つき） ----
const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ---- WebAudio の BiquadFilterNode と同じ係数（Audio EQ Cookbook）----
// lowpass・highpass の Q は dB（WebAudio の決まり）、bandpass の Q はそのままの値。
export type BiquadType = 'lowpass' | 'highpass' | 'bandpass';
export function biquad(type: BiquadType, f: number, Q: number, sr: number) {
  const w0 = (2 * Math.PI * Math.max(1, Math.min(f, sr / 2 - 1))) / sr;
  const cw = Math.cos(w0),
    sw = Math.sin(w0);
  const alpha = type === 'bandpass' ? sw / (2 * Q) : sw / (2 * Math.pow(10, Q / 20));
  let b0: number, b1: number, b2: number;
  if (type === 'lowpass') {
    b0 = (1 - cw) / 2;
    b1 = 1 - cw;
    b2 = (1 - cw) / 2;
  } else if (type === 'highpass') {
    b0 = (1 + cw) / 2;
    b1 = -(1 + cw);
    b2 = (1 + cw) / 2;
  } else {
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
  }
  const a0 = 1 + alpha;
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: (-2 * cw) / a0, a2: (1 - alpha) / a0 };
}

// 1サンプルずつ動かすフィルター（周波数を毎サンプル変えられる）
class Filter {
  x1 = 0;
  x2 = 0;
  y1 = 0;
  y2 = 0;
  constructor(
    private type: BiquadType,
    private Q: number,
    private sr: number,
  ) {}
  run(x: number, f: number) {
    const c = biquad(this.type, f, this.Q, this.sr);
    const y = c.b0 * x + c.b1 * this.x1 + c.b2 * this.x2 - c.a1 * this.y1 - c.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

// ---- ループの長さとサンプリング周波数 ----
// 見本のゆっくりした揺れ（0.07Hz＝14秒で1回など）が、ループのつなぎ目でとばないよう、
// 揺れがちょうど何回かで終わる長さにした（8秒では 0.07Hz が1回分にならないため）。
export const LOOP_SEC = { water: 200 / 7, river: 30, rain: 20 };
export const SR = { water: 11025, river: 16000, rain: 22050, bloop: 22050 };
const FADE_SEC = 0.25; // つなぎ目のクロスフェード
const PREROLL_SEC = 2; // フィルターが落ち着くまで捨てる長さ

// 揺れの速さ：見本の値（spec）を、ループの中でちょうど何回かになるよう少しだけ合わせたもの（rate）
const fit = (spec: number, loop: number) => ({ spec, rate: Math.max(1, Math.round(spec * loop)) / loop });
export const LFO = {
  water: [fit(0.07, LOOP_SEC.water), fit(0.11, LOOP_SEC.water)], // ローパスの周波数 ±120Hz ／ バンドパスの音量 ±0.2
  river: [fit(0.6, LOOP_SEC.river), fit(0.23, LOOP_SEC.river)], // バンドパスの音量 ±0.06 ／ バンドパスの周波数 ±700Hz
  rain: [fit(0.05, LOOP_SEC.rain)], // ローパスの周波数 ±1500Hz
};

export type BedKind = keyof typeof LOOP_SEC;

export function renderBed(kind: BedKind, seed: number): Float32Array {
  const sr = SR[kind],
    N = Math.round(LOOP_SEC[kind] * sr),
    F = Math.round(FADE_SEC * sr),
    P = Math.round(PREROLL_SEC * sr);
  const R = rng(seed);
  const total = P + N + F;
  const y = new Float32Array(N + F);
  const lfo = (rate: number, t: number) => Math.sin(2 * Math.PI * rate * t);
  let brown = 0;
  const L = LFO[kind];
  // 見本 app.js の bed と同じつなぎかた
  const fA = kind === 'water' ? new Filter('lowpass', 0.9, sr) : kind === 'river' ? new Filter('lowpass', 1, sr) : new Filter('highpass', 1, sr);
  const fB = kind === 'water' ? new Filter('bandpass', 3, sr) : kind === 'river' ? new Filter('bandpass', 0.8, sr) : new Filter('lowpass', 1, sr);
  for (let i = 0; i < total; i++) {
    const t = (i - P) / sr;
    const w1 = R() * 2 - 1,
      w2 = R() * 2 - 1;
    brown = (brown + 0.02 * w1) / 1.02;
    let v: number;
    if (kind === 'water') {
      const a = fA.run(brown * 3.5, 330 + 120 * lfo(L[0].rate, t));
      const b = fB.run(w2 * 0.4, 180) * (0.35 + 0.2 * lfo(L[1].rate, t));
      v = a + b;
    } else if (kind === 'river') {
      const a = fA.run(brown * 3.5, 1100);
      const b = fB.run(w2 * 0.4, 2600 + 700 * lfo(L[1].rate, t)) * (0.12 + 0.06 * lfo(L[0].rate, t));
      v = a + b;
    } else {
      v = fB.run(fA.run(w1 * 0.4, 900), 7000 + 1500 * lfo(L[0].rate, t));
    }
    if (i >= P) y[i - P] = v;
  }
  // つなぎ目：最後のあとに続く音を、はじめに重ねて切れ目なく
  const out = new Float32Array(N);
  for (let j = 0; j < N; j++) out[j] = j < F ? y[j] * (j / F) + y[N + j] * (1 - j / F) : y[j];
  return out;
}

// ---- ポコッ（泡） ----
export const BLOOP_FREQS = [240, 316, 392, 468, 544, 620]; // 240〜620Hz を6つに
export const BLOOP_SEC = 0.22;
export function renderBloop(f0: number, sr: number): Float32Array {
  const n = Math.round(BLOOP_SEC * sr);
  const out = new Float32Array(n);
  const lp = new Filter('lowpass', 1, sr);
  const exp = (v0: number, v1: number, t0: number, t1: number, t: number) => v0 * Math.pow(v1 / v0, (t - t0) / (t1 - t0));
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const f = t < 0.09 ? exp(f0, f0 * 2.5, 0, 0.09, t) : f0 * 2.5; // 90ms で 2.5倍に
    const g = t < 0.012 ? exp(0.0001, 1, 0, 0.012, t) : t < 0.17 ? exp(1, 0.0001, 0.012, 0.17, t) : 0.0001; // 12ms で鳴って 170ms で消える
    out[i] = lp.run(Math.sin(ph) * g, 1300);
    ph += (2 * Math.PI * f) / sr;
  }
  return out;
}

// ---- 大きさをそろえて WAV に ----
export function normalize(x: Float32Array, peak = 0.9) {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  const gain = m > 0 ? peak / m : 1;
  return { data: x.map((v) => v * gain), gain };
}

export function wav(x: Float32Array, sr: number): Buffer {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0, 'ascii');
  b.writeUInt32LE(36 + x.length * 2, 4);
  b.write('WAVE', 8, 'ascii');
  b.write('fmt ', 12, 'ascii');
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); // PCM
  b.writeUInt16LE(1, 22); // モノラル
  b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36, 'ascii');
  b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2);
  return b;
}
