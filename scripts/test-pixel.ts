/// <reference types="node" />
// ドット絵エンジンの確認（npx tsx scripts/test-pixel.ts）
// 見本の pixel.js / tank.js をそのまま Node で動かし、移植した TypeScript 版と1ピクセルずつ同じかを見る。
// 見比べ用の PNG を /tmp/ucchan-pixel/ に書き出す（見本｜移植 を左右に並べる）。
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadPrototype } from './lib/prototype';
import { writePng } from './lib/png';
import { Buf } from '../src/pixel/buf';
import { tile } from '../src/pixel/scenes';
import { itemArt } from '../src/pixel/items';
import { ITEMS } from '../src/content/items';
import { FACE, FACE_BIG, PRESETS, TANK, drawShafts, drawTank, front, pebble, scene, side, tankOpts, tankSize } from '../src/pixel/tank';
import type { Tod } from '../src/model';

const { PX, TK, SC } = loadPrototype();
const out = join(tmpdir(), 'ucchan-pixel');
mkdirSync(out, { recursive: true });

let fails = 0;
const ok = (c: boolean, m: string) => {
  console.log(c ? 'OK:' : 'NG:', m);
  if (!c) {
    fails++;
    process.exitCode = 1;
  }
};

type B = { w: number; h: number; d: Uint8ClampedArray };
// 見本と移植を見比べる。違うピクセルの数を返し、左右に並べた PNG を書き出す
function compare(name: string, a: B, b: B) {
  let diff = 0;
  if (a.w !== b.w || a.h !== b.h) diff = -1;
  else for (let i = 0; i < a.d.length; i += 4) if (a.d[i] !== b.d[i] || a.d[i + 1] !== b.d[i + 1] || a.d[i + 2] !== b.d[i + 2] || a.d[i + 3] !== b.d[i + 3]) diff++;
  if (a.w === b.w && a.h === b.h) {
    const W = a.w * 2 + 2, both = new Uint8ClampedArray(W * a.h * 4);
    for (let y = 0; y < a.h; y++)
      for (let x = 0; x < a.w; x++)
        for (let k = 0; k < 4; k++) {
          both[(y * W + x) * 4 + k] = a.d[(y * a.w + x) * 4 + k];
          both[(y * W + a.w + 2 + x) * 4 + k] = b.d[(y * b.w + x) * 4 + k];
        }
    writePng(join(out, `${name}.png`), W, a.h, both, a.w < 80 ? 6 : 3);
  }
  return diff;
}
const same = (name: string, a: B, b: B) => {
  const d = compare(name, a, b);
  ok(d === 0, `${name}：見本と同じ${d ? `（違うピクセル ${d}）` : ''}`);
};

const tods: Tod[] = ['morning', 'day', 'evening', 'night'];

// 1. 水槽の背景（画面の大きさ 3 つ：iPhone 15/16・SE・Pro Max）
for (const [W, H] of [[393, 852], [375, 667], [440, 956]]) {
  const { AW, AH } = tankSize(W, H);
  for (const tod of tods) {
    const pb = new PX.Buf(AW, AH);
    const f = Math.round(AH * 0.64);
    TK.drawTank(pb, {
      tod, floorY: f, seed: 21, noShafts: true, noParticles: true,
      rocks: [{ cx: 42, cy: f - 7, rx: 16, ry: 9, floor: f + 2 }, { cx: 94, cy: f - 30, rx: 52, ry: 36, floor: f + 2 }, { cx: 10, cy: f - 6, rx: 20, ry: 11, floor: f + 3 }],
      burrow: { cx: 90, cy: f - 13, rx: 26, ry: 18 },
    });
    const tb = new Buf(AW, AH);
    drawTank(tb, tankOpts(AH, tod));
    same(`tank-${W}x${H}-${tod}`, pb, tb);
  }
}

// 2. 光の筋（見本 app.js の layout と同じ作り方）
{
  const AH = 284;
  for (const tod of tods) {
    const P = TK.TANK[tod], SW = Math.round(131 * 1.35), sb = new PX.Buf(SW, AH);
    for (let y = 0; y < AH; y++) for (let x = 0; x < SW; x++) { const t = TK.vnoise((x + y * 0.42) * 0.09, 0.5, 32); if (t > 0.55) sb.set(x, y, P.shaft, P.shaftA * 2 * (t - 0.55) / 0.45 * 2.2 * Math.max(0, 1 - y / (AH * 1.05))); }
    same(`shafts-${tod}`, sb, drawShafts(AH, tod));
  }
}

// 3. 生き物：正面（巣穴から顔を出す）。見本の大きさ（42×19）と、水槽で使う大きさ（12/12 決定：夜のさんぽと同じ縮尺）
ok(FACE_BIG.w === 42 && FACE_BIG.h === 19, 'セッションの顔は見本と同じ 42×19');
ok(FACE.w === 24 && FACE.h === 11, '水槽の顔は 24×11（横向きの頭の高さ 10 に合わせた縮尺）');
for (const [tag, F] of [['big', FACE_BIG], ['tank', FACE]] as const)
  for (const night of [false, true])
    for (const sleep of [false, true])
      for (const open of [false, true])
        for (const gp of [0, 1]) {
          const pb = new PX.Buf(64, 34);
          TK.front(pb, Object.assign({ cx: 32, y: 28, night, sleep, open, gp }, { stage: F.stage, w: F.w, h: F.h }));
          const tb = new Buf(64, 34);
          front(tb, { cx: 32, y: 28, night, sleep, open, gp, ...F });
          same(`front-${tag}-n${+night}-s${+sleep}-o${+open}-g${gp}`, pb, tb);
        }

// 4. 生き物：横向き（夜に歩く）
for (const night of [false, true])
  for (const face of [1, -1])
    for (const step of [0, 1])
      for (const phase of [0, 0.75, 2.5, 4.25])
        for (const sleep of [false, true]) {
          const pb = new PX.Buf(64, 34);
          TK.side(pb, { stage: 'larva', x: 9, y: 22, pose: 'walk', step, phase, face, night, sleep });
          const tb = new Buf(64, 34);
          side(tb, { stage: 'larva', x: 9, y: 22, pose: 'walk', step, phase, face, night, sleep });
          same(`side-n${+night}-f${face}-st${step}-p${phase}-s${+sleep}`, pb, tb);
        }
// 段階ごとの姿
for (const stage of ['larva', 'juvenile', 'adult', 'nushi'] as const) {
  const pb = new PX.Buf(80, 24);
  TK.side(pb, { stage, x: 4, y: 20, pose: 'lie' });
  const tb = new Buf(80, 24);
  side(tb, { stage, x: 4, y: 20, pose: 'lie' });
  same(`side-${stage}`, pb, tb);
}

// 5. 小さな水槽の絵（リラックスの一覧・おすすめ・音楽・拾いもの）
for (const tod of tods)
  for (const c of [{ sleep: true }, { open: true }, {}]) {
    const o = { w: 26, h: 26, tod, floorY: 21, seed: 44, rocks: [], creature: { mode: 'peek', cx: 13, y: 22, w: 20, h: 9, ...c } };
    same(`thumb-${tod}-${Object.keys(c).join('') || 'awake'}`, TK.scene(o), scene(o as never));
  }
const recs = [
  { w: 120, h: 75, tod: 'morning', floorY: 52, seed: 41, rays: true, rocks: [{ cx: 100, cy: 42, rx: 28, ry: 17, floor: 53 }], creature: { mode: 'side', x: 26, y: 58, pose: 'up' } },
  { w: 120, h: 75, tod: 'night', floorY: 52, seed: 42, rocks: [{ cx: 86, cy: 38, rx: 34, ry: 22, floor: 53 }], burrow: { cx: 82, cy: 46, rx: 19, ry: 13 }, creature: { mode: 'peek', cx: 82, y: 54, w: 32, h: 14, sleep: true } },
  { w: 60, h: 41, tod: 'day', floorY: 33, seed: 50, rays: true, rocks: [{ cx: 44, cy: 28, rx: 20, ry: 12, floor: 34 }] },
  { w: 60, h: 41, tod: 'morning', floorY: 33, seed: 47, rocks: [{ cx: 14, cy: 32, rx: 11, ry: 6, floor: 34 }, { cx: 46, cy: 30, rx: 14, ry: 8, floor: 34 }] },
  { w: 60, h: 41, tod: 'night', weather: 'rain', floorY: 33, seed: 48, rocks: [{ cx: 40, cy: 29, rx: 18, ry: 10, floor: 34 }] },
];
recs.forEach((o, i) => same(`scene-${i}`, TK.scene(o), scene(o as never)));
// けさの拾いもの（すべすべの小石）
{
  const b = TK.scene({ w: 26, h: 26, tod: 'day', floorY: 18, seed: 9, rocks: [] });
  b.disc(13, 17, 6, '#2c3134'); b.disc(13, 16.5, 5, '#9aa3a2'); b.disc(12, 15, 3, '#b9c1bd'); b.set(10, 13, '#e8eeea'); b.set(11, 13, '#e8eeea');
  same('pebble', b, pebble());
}
// ウィジェット用の大きさ（見本 tank.js の P）
for (const tod of tods) for (const k of ['small', 'medium', 'large'] as const) same(`preset-${k}-${tod}`, TK.P[k](tod), PRESETS[k](tod));

// 音楽のタイル（買い切りで追加する たき火・虫の声。見本 scenes.js の tile）
for (const k of ['fire', 'bugs'] as const) same(`tile-${k}`, SC.tile(k), tile(k));

// 図鑑の拾いもの：8つ全部に絵があり、どれも違う。小石は見本と同じ
{
  const arts = ITEMS.map((it) => itemArt(it.key));
  ok(arts.every((b) => b.w === 26 && b.h === 26), '拾いものの絵は全部 26×26');
  const sig = arts.map((b) => Array.from(b.d).join(','));
  ok(new Set(sig).size === ITEMS.length, '8つの絵がどれも違う');
  same('item-pebble', pebble(), itemArt('pebble'));
}

// 6. 色の表がそろっている
ok(JSON.stringify(TANK) === JSON.stringify(TK.TANK), '時間帯の色（TANK）が見本と同じ');
console.log(fails ? `\n${fails} 件ちがう。${out} の PNG を見てください` : `\n見比べ用の PNG：${out}`);
