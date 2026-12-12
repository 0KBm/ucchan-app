// 音楽のタイルの絵（見本 docs/prototype/src/scenes.js の tile のうち、買い切りで追加する たき火・虫の声）
import { Buf, rng } from './buf';

export function tile(kind: 'fire' | 'bugs') {
  const b = new Buf(86, 44),
    R = rng(31);
  if (kind === 'fire') {
    b.vgrad(0, 0, 86, 44, ['#141a33', '#262247', '#3b2a3f']);
    for (let k = 0; k < 18; k++) b.set(Math.floor(R() * 86), Math.floor(R() * 22), '#c9cff5');
    b.rect(0, 36, 86, 8, '#2b2230');
    b.rect(30, 33, 26, 3, '#6b4430');
    b.rect(34, 31, 18, 3, '#8a5a3c');
    const fl: [number, number, number, string][] = [
      [43, 30, 7, '#ff8a3d'],
      [43, 27, 5, '#ffb04a'],
      [43, 24, 3, '#ffe08a'],
    ];
    fl.forEach(([x, y, r, c]) => {
      for (let j = 0; j < r * 2; j++) {
        const ww = Math.round((r - Math.abs(j - r) * 0.6) * (j / (r * 2) + 0.4));
        b.rect(x - ww, y - j + r, ww * 2, 1, c);
      }
    });
    for (let k = 0; k < 8; k++) b.set(36 + Math.floor(R() * 14), 6 + Math.floor(R() * 14), '#ffb04a');
    for (let x = 10; x < 76; x++) b.set(x, 37, '#ff8a3d', Math.max(0, 0.5 - Math.abs(x - 43) / 60));
  } else {
    b.vgrad(0, 0, 86, 44, ['#0f1329', '#1b2245', '#26305c']);
    b.disc(68, 10, 4, '#f4efd2');
    b.disc(70, 9, 3.4, '#0f1329');
    for (let k = 0; k < 20; k++) b.set(Math.floor(R() * 86), Math.floor(R() * 24), '#aab3e0');
    for (let x = 0; x < 86; x++) {
      const h = 8 + Math.round(Math.abs(Math.sin(x * 0.9)) * 9 + (x % 5));
      b.rect(x, 44 - h, 1, h, x % 2 ? '#1f3a33' : '#284a3c');
    }
    for (let k = 0; k < 9; k++) b.set(4 + Math.floor(R() * 78), 24 + Math.floor(R() * 14), '#e8f59a');
  }
  return b;
}
