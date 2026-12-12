// ドット絵（Buf）を Skia の画像にする。JS スレッドで、時間帯が変わったときだけ作る。
import { AlphaType, ColorType, Skia, type SkImage } from '@shopify/react-native-skia';
import { Buf } from '../pixel/buf';
import { FACE, drawShafts, drawTank, front, side, tankOpts } from '../pixel/tank';
import type { Tod } from '../model';
import { SPRITE, WALK_PHASES } from './sim';

export function bufToImage(b: Buf): SkImage | null {
  const data = Skia.Data.fromBytes(new Uint8Array(b.d.buffer, b.d.byteOffset, b.d.byteLength));
  return Skia.Image.MakeImage({ width: b.w, height: b.h, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul }, data, b.w * 4);
}

// 生き物の絵：昼は正面8コマ（まばたき×口×えら）、夜は横向き100コマ（まばたき×足×尾）
// 番号は sim.ts の spriteKey と同じ並び。左向きは右向きの絵を左右に反転して描く（形が左右対称になる位置に置いてある）。
export function creatureFrames(tod: Tod): (SkImage | null)[] {
  const night = tod === 'night';
  const frames: (SkImage | null)[] = [];
  if (!night) {
    for (let i = 0; i < 8; i++) {
      const b = new Buf(SPRITE.w, SPRITE.h);
      front(b, { cx: 32, y: 28, night: false, sleep: (i & 4) > 0, open: (i & 2) > 0, gp: i & 1, ...FACE });
      frames.push(bufToImage(b));
    }
    return frames;
  }
  for (let i = 0; i < 8; i++) frames.push(null);
  for (let bs = 0; bs < 4; bs++)
    for (let q = 0; q < WALK_PHASES; q++) {
      const b = new Buf(SPRITE.w, SPRITE.h);
      // 見本は尾の区切り（phase×4 の四捨五入）が変わった瞬間に描き直すので、その瞬間の phase で描く
      side(b, { stage: 'larva', x: 9, y: 22, pose: 'walk', step: bs & 1, phase: (q - 0.5) / 4, face: 1, night: true, sleep: (bs & 2) > 0 });
      frames.push(bufToImage(b));
    }
  return frames;
}

export type TankImages = { bg: SkImage | null; shafts: SkImage | null; frames: (SkImage | null)[]; AH: number; SW: number };

export function tankImages(AH: number, tod: Tod): TankImages {
  const bg = new Buf(131, AH);
  drawTank(bg, tankOpts(AH, tod));
  const sh = drawShafts(AH, tod);
  return { bg: bufToImage(bg), shafts: bufToImage(sh), frames: creatureFrames(tod), AH, SW: sh.w };
}
