// リラックスの絵（見本 app.js の thumbBuf・recs・musicBuf と同じ）
import type { Act } from '../content/acts';
import type { MusicKey } from '../model';
import { scene } from '../pixel/tank';
import { tile } from '../pixel/scenes';

// 一覧の小さな水槽（26×26）
export const thumbArt = (a: Act) => () =>
  scene({ w: 26, h: 26, tod: a.thumb.tod, floorY: 21, seed: 44, rocks: [], creature: { mode: 'peek', cx: 13, y: 22, w: 20, h: 9, sleep: a.thumb.sleep, open: a.thumb.open } });

// おすすめの大きいカード（120×75）
export const standArt = () =>
  scene({ w: 120, h: 75, tod: 'morning', floorY: 52, seed: 41, rays: true, rocks: [{ cx: 100, cy: 42, rx: 28, ry: 17, floor: 53 }], creature: { mode: 'side', x: 26, y: 58, pose: 'up' } });
export const breathArt = (late: boolean) => () =>
  scene({
    w: 120,
    h: 75,
    tod: late ? 'night' : 'day',
    floorY: 52,
    seed: 42,
    rocks: [{ cx: 86, cy: 38, rx: 34, ry: 22, floor: 53 }],
    burrow: { cx: 82, cy: 46, rx: 19, ry: 13 },
    creature: { mode: 'peek', cx: 82, y: 54, w: 32, h: 14, sleep: true },
  });

// 音楽のタイル（音なしは絵なし）
export function musicArt(k: MusicKey) {
  if (k === 'water') return () => scene({ w: 60, h: 41, tod: 'day', floorY: 33, seed: 50, rays: true, rocks: [{ cx: 44, cy: 28, rx: 20, ry: 12, floor: 34 }] });
  if (k === 'river')
    return () =>
      scene({
        w: 60,
        h: 41,
        tod: 'morning',
        floorY: 33,
        seed: 47,
        rocks: [
          { cx: 14, cy: 32, rx: 11, ry: 6, floor: 34 },
          { cx: 46, cy: 30, rx: 14, ry: 8, floor: 34 },
        ],
      });
  if (k === 'rain') return () => scene({ w: 60, h: 41, tod: 'night', weather: 'rain', floorY: 33, seed: 48, rocks: [{ cx: 40, cy: 29, rx: 18, ry: 10, floor: 34 }] });
  if (k === 'fire' || k === 'bugs') return () => tile(k);
  return null;
}
