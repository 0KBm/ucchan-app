/// <reference types="node" />
// 音を作る計算の確認（npx tsx scripts/test-sound.ts）
// 見本 app.js の bed（水の中・川・雨）と bloop（ポコッ）を、WebAudio と同じ計算で WAV にする。
import { BLOOP_FREQS, BLOOP_SEC, LFO, LOOP_SEC, SR, biquad, normalize, renderBed, renderBloop, wav } from './lib/synth';

const ok = (c: boolean, m: string) => {
  console.log(c ? 'OK:' : 'NG:', m);
  if (!c) process.exitCode = 1;
};
const near = (a: number, b: number, eps: number) => Math.abs(a - b) <= eps;

// フィルターの周波数特性 |H(f)|
const mag = (c: ReturnType<typeof biquad>, f: number, sr: number) => {
  const w = (2 * Math.PI * f) / sr;
  const re = (k: number[], s: number) => k[0] + k[1] * Math.cos(w) * s + k[2] * Math.cos(2 * w) * s;
  const num = [c.b0 + c.b1 * Math.cos(-w) + c.b2 * Math.cos(-2 * w), c.b1 * Math.sin(-w) + c.b2 * Math.sin(-2 * w)];
  const den = [1 + c.a1 * Math.cos(-w) + c.a2 * Math.cos(-2 * w), c.a1 * Math.sin(-w) + c.a2 * Math.sin(-2 * w)];
  void re;
  return Math.hypot(num[0], num[1]) / Math.hypot(den[0], den[1]);
};
// ゲルツェル法：ある周波数の強さ
const power = (x: Float32Array, f: number, sr: number) => {
  const k = (2 * Math.PI * f) / sr, c = 2 * Math.cos(k);
  let s1 = 0, s2 = 0;
  for (const v of x) {
    const s = v + c * s1 - s2;
    s2 = s1;
    s1 = s;
  }
  return (s1 * s1 + s2 * s2 - c * s1 * s2) / x.length;
};

// 1. フィルターは WebAudio の式（lowpass・highpass の Q は dB、bandpass の Q はそのまま）
{
  const lp = biquad('lowpass', 330, 0.9, 11025);
  ok(near(mag(lp, 1, 11025), 1, 0.01), 'ローパス：低い音はそのまま');
  ok(near(mag(lp, 330, 11025), Math.pow(10, 0.9 / 20), 0.01), 'ローパス：330Hz で Q=0.9dB ぶん持ち上がる（WebAudio と同じ）');
  ok(mag(lp, 1320, 11025) < 0.08, 'ローパス：4倍の高さではほとんど通さない');
  const bp = biquad('bandpass', 180, 3, 11025);
  ok(near(mag(bp, 180, 11025), 1, 0.01) && mag(bp, 90, 11025) < 0.3 && mag(bp, 360, 11025) < 0.3, 'バンドパス：180Hz だけ通す（Q=3）');
  const hp = biquad('highpass', 900, 1, 22050);
  ok(mag(hp, 100, 22050) < 0.02 && near(mag(hp, 8000, 22050), 1, 0.05), 'ハイパス：900Hz より低い音を切る');
}

// 2. ゆっくりした揺れ（LFO）は、ループの長さの中でちょうど何回かで終わる（つなぎ目で揺れがとばない）
for (const [kind, lfos] of Object.entries(LFO)) {
  for (const l of lfos) {
    const cycles = l.rate * LOOP_SEC[kind as keyof typeof LOOP_SEC];
    ok(near(cycles, Math.round(cycles), 1e-9) && Math.round(cycles) >= 1, `${kind}：揺れ ${l.spec}Hz → ${l.rate.toFixed(4)}Hz（ループ中に ${Math.round(cycles)} 回）`);
    ok(Math.abs(l.rate / l.spec - 1) <= 0.05, `${kind}：見本の速さから5%以内`);
  }
}

// 3. 水の中・川・雨：長さ、つなぎ目、音の高さ
for (const kind of ['water', 'river', 'rain'] as const) {
  const x = renderBed(kind, 1);
  const N = Math.round(LOOP_SEC[kind] * SR[kind]);
  ok(x.length === N, `${kind}：${LOOP_SEC[kind].toFixed(2)}秒（${SR[kind]}Hz）`);
  let maxd = 0;
  for (let i = 1; i < x.length; i++) maxd = Math.max(maxd, Math.abs(x[i] - x[i - 1]));
  const wrap = Math.abs(x[0] - x[N - 1]);
  ok(wrap <= maxd, `${kind}：ループのつなぎ目に段差がない（${wrap.toFixed(4)} ≦ ${maxd.toFixed(4)}）`);
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  ok(peak > 0.01 && peak < 1, `${kind}：音割れしない大きさ（最大 ${peak.toFixed(3)}）`);
}
{
  const w = renderBed('water', 2);
  ok(power(w, 120, SR.water) > 50 * power(w, 2000, SR.water), '水の中：低い音（こもった音）が中心');
  const r = renderBed('rain', 3);
  ok(power(r, 4000, SR.rain) > 20 * power(r, 200, SR.rain), '雨：高い音（サーッ）が中心');
}

// 4. ポコッ：正弦波 240〜620Hz、90ms で 2.5 倍に上がり、170ms で消える。高さ違いを6つ
{
  ok(BLOOP_FREQS.length === 6 && BLOOP_FREQS[0] === 240 && BLOOP_FREQS[5] === 620, '高さ違い6つ（240〜620Hz）');
  const b = renderBloop(400, SR.bloop);
  ok(b.length === Math.round(BLOOP_SEC * SR.bloop), 'ポコッの長さ 0.22秒');
  let pi = 0;
  for (let i = 0; i < b.length; i++) if (Math.abs(b[i]) > Math.abs(b[pi])) pi = i;
  const pt = pi / SR.bloop;
  ok(pt > 0.005 && pt < 0.04, `いちばん大きいのは鳴り始め（${(pt * 1000).toFixed(0)}ms）`);
  let tail = 0;
  for (let i = Math.round(0.17 * SR.bloop); i < b.length; i++) tail = Math.max(tail, Math.abs(b[i]));
  ok(tail < Math.abs(b[pi]) * 0.01, '170ms で消えている');
  const zc = (a: number, z: number) => {
    let n = 0;
    for (let i = Math.round(a * SR.bloop) + 1; i < Math.round(z * SR.bloop); i++) if (b[i - 1] < 0 !== b[i] < 0) n++;
    return n;
  };
  ok(zc(0.06, 0.09) > zc(0, 0.03) * 1.6, '音の高さが上がっていく');
}

// 5. 大きさをそろえて WAV にする
{
  const x = new Float32Array([0, 0.1, -0.2, 0.05]);
  const n = normalize(x, 0.9);
  ok(near(Math.max(...Array.from(n.data, Math.abs)), 0.9, 1e-6) && near(n.gain, 4.5, 1e-6), '最大 0.9 にそろえて、何倍にしたかを覚える');
  const w = wav(n.data, 11025);
  ok(w.toString('ascii', 0, 4) === 'RIFF' && w.toString('ascii', 8, 12) === 'WAVE' && w.readUInt16LE(22) === 1 && w.readUInt32LE(24) === 11025 && w.readUInt16LE(34) === 16, 'WAV（16bit・モノラル）');
  ok(w.length === 44 + 4 * 2, 'WAV の長さ');
}
