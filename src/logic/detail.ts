// くわしくの計算：予報のメーター、気圧のグラフ、がんばれた日のカレンダー、水槽の中、できごと（見本 app.js の detail）
import type { Forecast } from '../forecast';
import type { ActKey, Cond, DayRecord } from '../model';
import { WATER_GOAL } from '../model';
import { careOf, colorOf, relaxMinOf, todOf, type DayColor } from './day';

// ---- 予報のメーター（270°の輪） ----
export type Gauge = { key: 'dizzy' | 'water' | 'autonomic' | 'iron'; label: string; value: string; frac: number; color: string; textColor: string };
const INK = '#eef2f5';
export function gaugesOf(f: Forecast | null, water: number): Gauge[] {
  const st = (k: string) => f?.cards.find((c) => c.key === k)?.status;
  const dz = st('dizzy'),
    au = st('autonomic'),
    fe = st('iron');
  const dizzy = dz === 'caution' ? { value: '注意', frac: 0.92 } : dz === 'fair' ? { value: 'やや注意', frac: 0.64 } : { value: '少なめ', frac: 0.3 };
  const auto = au === 'good' ? { value: 'よい', frac: 0.8 } : au === 'fair' ? { value: 'ふつう', frac: 0.5 } : au === 'caution' ? { value: '注意', frac: 0.22 } : { value: '準備中', frac: 0.02 };
  const iron = fe === 'fair' ? { value: '検査の目安', frac: 0.8 } : { value: 'いつも通り', frac: 0.5 };
  return [
    { key: 'dizzy', label: '立ちくらみ', ...dizzy, color: '#ffb340', textColor: '#ffb340' },
    { key: 'water', label: '水', value: water >= WATER_GOAL ? '達成' : `あと${WATER_GOAL - water}回`, frac: Math.min(1, water / WATER_GOAL), color: '#7fb8ff', textColor: '#7fb8ff' },
    { key: 'autonomic', label: '自律神経', ...auto, color: '#4cd27a', textColor: '#4cd27a' },
    { key: 'iron', label: '鉄分', ...iron, color: '#9aa6b0', textColor: INK },
  ];
}
// 輪の長さ（半径24、周の75%）
export const GAUGE = { r: 24, stroke: 5.5, arc: (frac: number) => Math.max(0.02, Math.min(1, frac)) * 0.75 * 2 * Math.PI * 24, full: 0.75 * 2 * Math.PI * 24, circ: 2 * Math.PI * 24 };

// ---- 気圧のグラフ（0〜24時） ----
// 見本のデータ（天気がとれないときのデモ）
export const DEMO_PRESSURE = [1014.2, 1014, 1013.7, 1013.3, 1012.7, 1011.8, 1010.6, 1009.4, 1008.5, 1008, 1007.8, 1007.9, 1008.1, 1008.4, 1008.7, 1009, 1009.3, 1009.5, 1009.7, 1009.9, 1010, 1010.1, 1010.2, 1010.3, 1010.3];
const TOD_WORD = { morning: '朝', day: '昼', evening: '夕方', night: '夜' };
export const CHART = { w: 320, h: 100, x0: 10, x1: 310, yTop: 76, yH: 58, bandTop: 10, bandH: 70 };

export function pressureChart(P: number[], nowH: number) {
  const mn = Math.min(...P),
    mx = Math.max(...P);
  const lo = mn - 1.3,
    range = Math.max(8.5, mx - mn + 2.1);
  const X = (h: number) => CHART.x0 + (h / 24) * (CHART.x1 - CHART.x0);
  const Y = (p: number) => CHART.yTop - ((p - lo) / range) * CHART.yH;
  const points = P.map((p, h) => [X(h), Y(p)] as [number, number]);
  // いちばん大きく下がった量（ある時刻より後の、いちばん低いところまで）
  let drop = 0;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) drop = Math.max(drop, P[i] - P[j]);
  const d = Math.round(drop);
  const change = d >= 1 ? `−${d} hPa` : '±0 hPa';
  // いちばん下がる4時間（2hPa以上のときだけ帯を出す）
  let best = 0,
    at = -1;
  for (let h = 0; h + 4 < P.length; h++) {
    const dd = P[h] - P[h + 4];
    if (dd > best) {
      best = dd;
      at = h;
    }
  }
  const band = at >= 0 && best >= 2 ? { from: at, to: at + 4, x0: X(at), x1: X(at + 4), label: `${TOD_WORD[todOf(at + 2)]} 気圧↓` } : null;
  return { points, lo, range, change, band, now: { x: X(nowH), y: Y(P[Math.max(0, Math.min(24, Math.round(nowH)))]) }, X, Y };
}

// ---- がんばれた日 ----
export function monthGrid(year: number, month0: number) {
  return { blanks: new Date(year, month0, 1).getDay(), days: new Date(year, month0 + 1, 0).getDate() };
}

const SHORT: Record<ActKey, string> = { slow: 'ゆっくり呼吸', sigh: 'ため息呼吸', stand: '立つ前の準備', pmr: '力をぬく練習', neck: 'ストレッチ' };
export function didText(r: Pick<DayRecord, 'relax' | 'water' | 'daylightMin'>) {
  const parts: string[] = [];
  if (r.relax.length) {
    const names = [...new Set(r.relax.map((x) => SHORT[x.act]))];
    parts.push(`${names.join('・')} ${Math.max(1, Math.round(relaxMinOf(r)))}分`);
  }
  if (r.water.length >= 5) parts.push(`水 ${r.water.length}回`);
  if ((r.daylightMin ?? 0) >= 30) parts.push(`外の光 ${Math.round(r.daylightMin!)}分`);
  return parts.length ? parts.join('・') : 'とくになし';
}

export type DayView = { cond: Cond; care: 0 | 1 | 2; color: DayColor; why: string; did: string };
// その日の式：体調（記録が無いきょうは予報から）＋ やったこと ＝ 色
export function dayView(r: DayRecord, todayCond?: { cond: Cond; why: string }): DayView {
  const cond: Cond = r.cond ?? todayCond?.cond ?? 0;
  const why = r.condWhy ?? todayCond?.why ?? 'いつも通り';
  const care = careOf(r);
  return { cond, care, color: colorOf(cond, care), why, did: didText(r) };
}

export const sleepWords = (h: number) => `睡眠 ${Math.floor(h)}時間${Math.round((h % 1) * 60)}分`;

// ---- 水槽の中 ----
export function tankTiles(w: { tempMaxC: number; place: string } | null, water: number, pastDays: DayRecord[], cond: Cond) {
  const temp = w ? Math.max(4, Math.min(26, Math.round(w.tempMaxC * 0.7 + 6))) : null; // 川の水は気温ほど変わらない
  const place = w ? w.place.replace(/(市|区|町|村)$/, '') : '';
  const unopened = pastDays.slice(-7).filter((d) => d.opened === false).length;
  return [
    { k: '水温', v: temp === null ? '—' : `${temp}℃`, s: w ? `${place}の気温から` : '気温から' },
    { k: '水の澄み', v: `${Math.min(100, 40 + water * 10)}%`, s: '飲んだ水から' },
    { k: '苔', v: unopened === 0 ? 'なし' : unopened <= 2 ? 'すこし' : 'ふえてきた', s: '開かなかった日から' },
    { k: '元気', v: cond > 0 ? 'げんき' : cond < 0 ? 'ねむそう' : 'ふつう', s: '睡眠と自律神経から' },
  ];
}

// ---- できごと（アプリの言葉。生き物のセリフにはしない） ----
const ACT_NAME: Record<ActKey, string> = { slow: 'ゆっくり呼吸', sigh: 'ため息呼吸', stand: '立つ前の準備', pmr: '力をぬく練習', neck: '首と肩のストレッチ' };
export const walkText = (h: number) => (h >= 7 ? 'よく眠れたので、遠くの浅瀬まで歩いた' : h >= 6 ? '少し先の淵まで歩いた' : '短い夜だったので、巣穴のまわりを少しだけ歩いた');
const toMin = (t: string) => {
  const [a, b] = t.split(':').map(Number);
  return a * 60 + b;
};

export function eventsOf(days: DayRecord[], today: string) {
  const out: { when: string; text: string; off: number; m: number }[] = [];
  const t0 = new Date(`${today}T12:00:00`).getTime();
  for (const d of days) {
    const off = Math.round((t0 - new Date(`${d.date}T12:00:00`).getTime()) / 86400000);
    if (off < 0 || off > 2) continue;
    const day = off === 0 ? 'きょう' : off === 1 ? 'きのう' : 'おととい';
    const timed = (t: string, text: string) => out.push({ when: `${day} ${t}`, text, off, m: toMin(t) });
    const untimed = (text: string) => out.push({ when: day, text, off, m: -1 });
    if (d.sleepH) {
      const text = `夜のさんぽから帰ってきた。${walkText(d.sleepH)}`;
      if (d.sleepTo) out.push({ when: `${off === 0 ? 'けさ' : day} ${d.sleepTo}`, text, off, m: toMin(d.sleepTo) });
      else untimed(text);
    }
    for (const r of d.relax) timed(r.from, `${ACT_NAME[r.act]}を一緒にした`);
    if (d.water.length >= 4) timed(d.water[3].at, '水が澄んで、巣穴の入り口から顔を出していた');
    else if (off > 0 && d.water.length <= 2) untimed('水が少しにごった（水の回数が少なめ）');
    if ((d.daylightMin ?? 0) >= 30) untimed('外の光がたっぷり。水草が少しのびた');
  }
  out.sort((a, b) => a.off - b.off || b.m - a.m);
  return out.map(({ when, text }) => ({ when, text }));
}
