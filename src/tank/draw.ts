// 毎フレームの描画（UI スレッドの worklet）。見本 app.js の #world の重なり順：背景 → 光の筋 → にごり → 生き物 → 水面・粒・泡
import { FilterMode, MipmapMode, Skia, type SkCanvas, type SkImage } from '@shopify/react-native-skia';
import { SPRITE, camTransform, spriteKey, swayAt, type Sim } from './sim';

const NEAREST = FilterMode.Nearest; // ドット絵は最近傍で拡大（ぼかさない）
const NO_MIP = MipmapMode.None;
export const MURK_RGB = 'rgba(98,96,58,1)';
export const MURK_ALPHA = 0.38;
const SHAFT_ALPHA = 0.9;
const SHAFT_SWAY = 0.22; // 光の筋の層の幅の22%ぶん左右に揺れる
const BUBBLE = '#eefcff';

export type DrawImages = { bg: SkImage | null; shafts: SkImage | null; frames: (SkImage | null)[]; SW: number; surfHi: string };

export function drawScene(canvas: SkCanvas, s: Sim, im: DrawImages, murk: number) {
  'worklet';
  const k = s.s;
  const c = camTransform(s);
  canvas.save();
  canvas.translate(c.tx, c.ty);
  canvas.scale(c.z, c.z);

  // 背景（岩・砂・巣穴）
  if (im.bg) canvas.drawImageRectOptions(im.bg, Skia.XYWHRect(0, 0, s.AW, s.AH), Skia.XYWHRect(0, 0, s.W, s.AH * k), NEAREST, NO_MIP, null);

  // 光の筋（26秒で片道、ゆっくり左右に）
  if (im.shafts) {
    const p = Skia.Paint();
    p.setAlphaf(SHAFT_ALPHA);
    const off = s.reduce ? 0 : -SHAFT_SWAY * im.SW * k * swayAt(s.T);
    canvas.drawImageRectOptions(im.shafts, Skia.XYWHRect(0, 0, im.SW, s.AH), Skia.XYWHRect(off, 0, im.SW * k, s.AH * k), NEAREST, NO_MIP, p);
  }

  // 水のにごり
  if (murk > 0.001) {
    const p = Skia.Paint();
    p.setColor(Skia.Color(MURK_RGB));
    p.setAlphaf(MURK_ALPHA * murk);
    canvas.drawRect(Skia.XYWHRect(0, 0, s.W, s.H), p);
  }

  // 生き物（足元を基準に縦に伸び縮み。左向きは反転）
  const img = im.frames[spriteKey(s)];
  if (img && s.alpha > 0.001) {
    const ox = (SPRITE.w / 2) * k,
      oy = SPRITE.originY * SPRITE.h * k;
    const p = Skia.Paint();
    p.setAlphaf(s.alpha);
    canvas.save();
    canvas.translate(s.tx + ox, s.ty + oy);
    canvas.scale(s.mode === 'walk' && s.dir < 0 ? -1 : 1, s.sy);
    canvas.translate(-ox, -oy);
    canvas.drawImageRectOptions(img, Skia.XYWHRect(0, 0, SPRITE.w, SPRITE.h), Skia.XYWHRect(0, 0, SPRITE.w * k, SPRITE.h * k), NEAREST, NO_MIP, p);
    canvas.restore();
  }

  // 水面のきらめき9本
  const hi = Skia.Paint();
  hi.setColor(Skia.Color(im.surfHi));
  hi.setAntiAlias(true);
  const T = s.T;
  for (let i = 0; i < 9; i++) {
    const x = ((i * 19 + T * (4 + (i % 3))) % (s.AW + 10)) - 5;
    hi.setAlphaf(0.35 + 0.25 * Math.sin(T * 1.7 + i));
    canvas.drawRect(Skia.XYWHRect(x * k, 1 * k, (3 + (i % 3)) * k, k), hi);
  }
  // 浮遊する粒42個
  for (const q of s.parts) {
    hi.setAlphaf(q.a * (0.7 + 0.3 * Math.sin(T * 2 + q.p)));
    canvas.drawRect(Skia.XYWHRect(q.x * k, q.y * k, k, k), hi);
  }
  // 泡
  const bp = Skia.Paint();
  bp.setColor(Skia.Color(BUBBLE));
  bp.setAlphaf(0.85);
  bp.setAntiAlias(true);
  for (const b of s.bubbles) {
    if (b.big) {
      canvas.drawRect(Skia.XYWHRect((b.x - 1) * k, b.y * k, k, k), bp);
      canvas.drawRect(Skia.XYWHRect((b.x + 1) * k, b.y * k, k, k), bp);
      canvas.drawRect(Skia.XYWHRect(b.x * k, (b.y - 1) * k, k, k), bp);
      canvas.drawRect(Skia.XYWHRect(b.x * k, (b.y + 1) * k, k, k), bp);
    } else canvas.drawRect(Skia.XYWHRect(b.x * k, b.y * k, k, k), bp);
  }
  canvas.restore();
}
