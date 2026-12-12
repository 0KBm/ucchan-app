// ドット絵の小さなエンジン（見本 docs/prototype/src/pixel.js の Buf・mix・hash・rng を TypeScript に写したもの）
// 絵はすべてコードで描く。計算の順番まで見本と同じにしてあり、scripts/test-pixel.ts で1ピクセルずつ見比べている。

export type RGB = number[]; // [r, g, b]（小数のこともある）
export type Color = string | RGB;

const HX = new Map<string, RGB>();
export function rgb(c: Color): RGB {
  if (Array.isArray(c)) return c;
  let v = HX.get(c);
  if (!v) {
    const s = c.slice(1);
    v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
    HX.set(c, v);
  }
  return v;
}

// 4×4 のディザ（ベイヤー）
const B4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
export const th = (x: number, y: number) => (B4[((y % 4) + 4) % 4][((x % 4) + 4) % 4] + 0.5) / 16;

export function mix(a: Color, b: Color, t: number): RGB {
  const A = rgb(a),
    B = rgb(b);
  return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
}

// 種つきの乱数（0〜1）
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 座標からいつも同じ数を出す
export function hash(x: number, y: number, s?: number) {
  let h = (x * 374761393 + y * 668265263 + (s || 0) * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export type Clip = null | [number, number, number, number] | ((x: number, y: number) => boolean);

// RGBA のバッファ
export class Buf {
  w: number;
  h: number;
  d: Uint8ClampedArray;
  clip: Clip = null;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  ok(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    if (this.clip) {
      const c = this.clip;
      if (typeof c === 'function') return c(x, y);
      if (x < c[0] || y < c[1] || x >= c[2] || y >= c[3]) return false;
    }
    return true;
  }
  set(x: number, y: number, c: Color, a = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (!this.ok(x, y)) return;
    const i = (y * this.w + x) * 4,
      d = this.d,
      v = rgb(c);
    if (a >= 1) {
      d[i] = v[0];
      d[i + 1] = v[1];
      d[i + 2] = v[2];
      d[i + 3] = 255;
      return;
    }
    if (d[i + 3] === 0) {
      d[i] = v[0];
      d[i + 1] = v[1];
      d[i + 2] = v[2];
      d[i + 3] = Math.round(a * 255);
      return;
    }
    d[i] += (v[0] - d[i]) * a;
    d[i + 1] += (v[1] - d[i + 1]) * a;
    d[i + 2] += (v[2] - d[i + 2]) * a;
    d[i + 3] = Math.min(255, d[i + 3] + Math.round(a * (255 - d[i + 3])));
  }
  rect(x: number, y: number, w: number, h: number, c: Color, a = 1) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c, a);
  }
  vgrad(x: number, y: number, w: number, h: number, stops: Color[], a = 1) {
    if (stops.length === 1) return this.rect(x, y, w, h, stops[0], a);
    const n = stops.length - 1;
    for (let j = 0; j < h; j++) {
      const f = (h <= 1 ? 0 : j / (h - 1)) * n,
        k = Math.min(n - 1, Math.floor(f)),
        fr = f - k;
      for (let i = 0; i < w; i++) this.set(x + i, y + j, fr > th(x + i, y + j) ? stops[k + 1] : stops[k], a);
    }
  }
  disc(cx: number, cy: number, r: number, c: Color, a = 1, pred?: (x: number, y: number) => boolean) {
    for (let j = Math.floor(cy - r - 1); j <= Math.ceil(cy + r + 1); j++)
      for (let i = Math.floor(cx - r - 1); i <= Math.ceil(cx + r + 1); i++)
        if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= r * r && (!pred || pred(i, j))) this.set(i, j, c, a);
  }
}
