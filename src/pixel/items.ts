// 図鑑の拾いものの絵（26×26）。すべすべの小石は見本 app.js の pebbleBuf、ほかは同じ作りでコードで描いたもの。
import type { Buf } from './buf';
import { pebble, scene } from './tank';

const base = () => scene({ w: 26, h: 26, tod: 'day', floorY: 18, seed: 9, rocks: [] });

const ART: Record<string, () => Buf> = {
  pebble,
  // 赤い木の葉
  leaf: () => {
    const b = base();
    for (let i = 0; i < 9; i++) {
      const w = Math.round(3.2 * Math.sin((i / 8) * Math.PI));
      b.rect(13 - w, 9 + i, w * 2 + 1, 1, i % 3 === 0 ? '#c4502e' : '#d9653a');
    }
    for (let i = 0; i < 9; i++) b.set(13, 9 + i, '#8f3a22');
    b.set(13, 18, '#6b2a18');
    b.set(13, 19, '#6b2a18');
    b.set(11, 11, '#f08a5a');
    return b;
  },
  // サワガニのぬけがら（白っぽく透けた殻）
  crab: () => {
    const b = base();
    b.disc(13, 15, 4.2, '#e6c9b2', 0.9);
    b.disc(13, 14.5, 3, '#f3e2d3', 0.85);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        b.set(13 + s * (5 + k), 15 + k, '#d9b49a');
        b.set(13 + s * (6 + k), 16 + k, '#d9b49a');
      }
      b.set(13 + s * 4, 11, '#d9b49a');
      b.set(13 + s * 5, 10, '#c99f84');
      b.set(13 + s * 6, 10, '#c99f84');
    }
    b.set(11, 13, '#7a5a48');
    b.set(15, 13, '#7a5a48');
    return b;
  },
  // 朝焼けの石（だいだいと桃色）
  dawn: () => {
    const b = base();
    b.disc(13, 16.5, 5.5, '#3a2a2a');
    b.disc(13, 16, 4.6, '#e58a5c');
    b.disc(12, 14.5, 3, '#f2a77c');
    b.disc(14.5, 17.5, 2, '#d0607a');
    b.set(10, 13, '#ffe0c2');
    b.set(11, 12, '#ffe0c2');
    return b;
  },
  // 夢見の羽（白と淡い青）
  feather: () => {
    const b = base();
    for (let i = 0; i < 12; i++) {
      const x = 8 + i,
        y = 18 - Math.round(i * 0.75);
      b.set(x, y, '#c9d3e8');
      const w = Math.round(2.4 * Math.sin((i / 11) * Math.PI));
      for (let k = 1; k <= w; k++) {
        b.set(x - k, y - k, '#eef3ff');
        b.set(x + k, y + k, '#dde6fa');
      }
    }
    b.set(19, 9, '#9fb3e0');
    b.set(18, 10, '#9fb3e0');
    return b;
  },
  // 水草のかけら
  weed: () => {
    const b = base();
    for (let y = 19; y > 7; y--) {
      const x = 13 + Math.round(Math.sin(y * 0.6) * 1.5);
      b.set(x, y, '#3d8a4c');
      if (y % 3 === 0) b.set(x + (y % 2 ? 1 : -1), y, '#6cb862');
      if (y % 3 === 1) b.set(x + (y % 2 ? 2 : -2), y - 1, '#8fcd78');
    }
    return b;
  },
  // 古い皮（脱いだ皮。うすい茶色で透けている）
  skin: () => {
    const b = base();
    for (let x = 6; x < 21; x++) {
      const t = Math.round(2 + 1.6 * Math.sin(((x - 6) / 14) * Math.PI));
      b.rect(x, 16 - t, 1, t + 1, '#c8ad8c', 0.6);
      b.set(x, 16 - t, '#e8d6bc', 0.8);
    }
    for (let x = 8; x < 20; x += 3) b.set(x, 15, '#a88d6c', 0.7);
    return b;
  },
  // ぬしのうろこ（暗い緑で、光る縁）
  scale: () => {
    const b = base();
    b.disc(13, 14.5, 5, '#1f2a24');
    b.disc(13, 14.5, 4, '#3d5a48');
    b.disc(12, 13.5, 2.4, '#5f8a6c');
    for (let a = 200; a < 330; a += 12) b.set(13 + Math.cos((a * Math.PI) / 180) * 4.4, 14.5 + Math.sin((a * Math.PI) / 180) * 4.4, '#bfe6c8');
    b.set(11, 12, '#e8fff0');
    return b;
  },
};

export const itemArt = (key: string): Buf => (ART[key] ?? pebble)();
