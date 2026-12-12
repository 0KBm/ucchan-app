// 「からだの町」：毎日の体のデータで、小さな町が育っていく（端末に依存しない計算だけ）
// 調子の悪い日も町は縮まない。雨の日は森が育つ。

export type Mood = 'sun' | 'cloud' | 'rain';

export type DayRecord = {
  date: string; // 'YYYY-MM-DD'
  sleepH?: number;
  steps?: number;
  daylightMin?: number;
  mood?: Mood;
  watch?: boolean; // Apple Watch を着けて寝た
  water?: number; // 「飲んだ」を押した回数（任意）
};

export type GainKey = 'homes' | 'shops' | 'green' | 'forest' | 'lamps' | 'water';
export type Gain = { key: GainKey; pts: number; text: string };

const r1 = (x: number) => Math.round(x * 10) / 10;

export function dayGains(r: DayRecord): Gain[] {
  const g: Gain[] = [];
  if (r.sleepH !== undefined) {
    const pts = r.sleepH >= 7 ? 2 : r.sleepH >= 6 ? 1 : 0;
    if (pts === 2) g.push({ key: 'homes', pts, text: `ぐっすり眠れた。家が建った（睡眠${r1(r.sleepH)}時間）` });
    if (pts === 1) g.push({ key: 'homes', pts, text: `家に明かりがともった（睡眠${r1(r.sleepH)}時間）` });
  }
  if (r.steps !== undefined) {
    const steps = Math.round(r.steps).toLocaleString('ja-JP');
    if (r.steps >= 8000) g.push({ key: 'shops', pts: 2, text: `よく歩いた。お店がにぎわった（${steps}歩）` });
    else if (r.steps >= 5000) g.push({ key: 'shops', pts: 1, text: `通りに人が増えた（${steps}歩）` });
  }
  if (r.daylightMin !== undefined) {
    const m = Math.round(r.daylightMin);
    if (r.daylightMin >= 30) g.push({ key: 'green', pts: 2, text: `日なたの日。花と木が増えた（日光${m}分）` });
    else if (r.daylightMin >= 15) g.push({ key: 'green', pts: 1, text: `花壇に芽が出た（日光${m}分）` });
  }
  if (r.mood === 'rain') g.push({ key: 'forest', pts: 2, text: '雨の日。休んだぶん、森が広がった' });
  else if (r.mood === 'cloud') g.push({ key: 'forest', pts: 1, text: 'くもりの日。森に若木が1本' });
  if (r.watch) g.push({ key: 'lamps', pts: 1, text: '街灯がひとつ灯った（Watchを着けて寝た）' });
  if (r.water) {
    const pts = Math.min(3, r.water);
    g.push({ key: 'water', pts, text: `広場の噴水に水が満ちた（水を${r.water}回）` });
  }
  return g;
}

const PRIORITY: Record<GainKey, number> = { forest: 0.6, shops: 0.5, green: 0.4, water: 0.3, homes: 0, lamps: -1 };
export const headlineGain = (r: DayRecord) => dayGains(r).sort((a, b) => b.pts + PRIORITY[b.key] - (a.pts + PRIORITY[a.key]))[0];

// レベル L に必要な合計ポイント：2L(L-1)
export const needFor = (L: number) => 2 * L * (L - 1);
export const levelOf = (pts: number) => {
  let L = 1;
  while (needFor(L + 1) <= pts) L++;
  return L;
};

const RANKS: [number, string][] = [
  [1, 'はじまりの広場'],
  [3, '小さな集落'],
  [6, '村'],
  [10, '町'],
  [16, '市'],
  [25, '都市'],
  [40, 'みやこ'],
  [60, 'ひかりのみやこ'],
];
export const rankOf = (L: number) => [...RANKS].reverse().find(([l]) => L >= l)![1];
export const nextRank = (L: number) => RANKS.find(([l]) => l > L) ?? null;

export type Kind = 'hall' | 'house' | 'shop' | 'tree' | 'flower' | 'forest' | 'lamp' | 'fountain';
export type Tile = 'grass' | 'road' | 'plaza';
export type Obj = { i: number; j: number; kind: Kind; size: number; variant: number };

export type Town = {
  points: number;
  level: number;
  rank: string;
  toNext: { level: number; name: string; pts: number } | null;
  progress: number; // 次のレベルまでの進み具合 0〜1
  totals: Record<GainKey, number>;
  n: number;
  tiles: Tile[][];
  objs: Obj[];
  today: Gain[];
  news: { date: string; text: string }[];
};

const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

export function buildTown(history: DayRecord[], today: string): Town {
  const days = [...history].sort((a, b) => (a.date < b.date ? -1 : 1));
  const totals: Record<GainKey, number> = { homes: 0, shops: 0, green: 0, forest: 0, lamps: 0, water: 0 };
  for (const d of days) for (const g of dayGains(d)) totals[g.key] += g.pts;
  const points = Object.values(totals).reduce((a, b) => a + b, 0);
  const level = levelOf(points);
  const nr = nextRank(level);
  const progress = (points - needFor(level)) / Math.max(1, needFor(level + 1) - needFor(level));

  // 町の広さは、レベルとともに広がる（7〜15マス）
  const n = Math.min(15, 7 + Math.floor((level - 1) / 3) * 2);
  const c = (n - 1) / 2;
  const tiles: Tile[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => 'grass' as Tile));
  const used = new Set<string>();
  const key = (i: number, j: number) => `${i},${j}`;
  const inside = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n;

  // 広場と大通り
  for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) tiles[c + di][c + dj] = 'plaza';
  const reach = Math.min(c, 2 + Math.floor(totals.shops / 6) + Math.floor(level / 4));
  for (let k = 2; k <= reach; k++) {
    for (const [i, j] of [
      [c + k, c],
      [c - k, c],
      [c, c + k],
      [c, c - k],
    ])
      if (inside(i, j)) tiles[i][j] = 'road';
  }
  // レベル10からは環状の道
  if (level >= 10 && c >= 4) {
    const R = 3;
    for (let k = -R; k <= R; k++) {
      for (const [i, j] of [
        [c - R, c + k],
        [c + R, c + k],
        [c + k, c - R],
        [c + k, c + R],
      ])
        tiles[i][j] = 'road';
    }
  }

  const objs: Obj[] = [];
  objs.push({ i: c, j: c, kind: 'hall', size: Math.min(3, 1 + Math.floor(level / 10)), variant: 0 });
  used.add(key(c, c));
  if (totals.water > 0) {
    objs.push({ i: c + 1, j: c + 1, kind: 'fountain', size: Math.min(3, 1 + Math.floor(totals.water / 6)), variant: 0 });
    used.add(key(c + 1, c + 1));
  }

  const r = rng(20261211);
  const dist = (i: number, j: number) => Math.abs(i - c) + Math.abs(j - c);
  const nextToRoad = (i: number, j: number) =>
    [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ].some(([a, b]) => inside(a, b) && tiles[a][b] !== 'grass');
  const cells: { i: number; j: number; d: number; jit: number }[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cells.push({ i, j, d: dist(i, j), jit: r() });
  const free = (x: { i: number; j: number }) => tiles[x.i][x.j] === 'grass' && !used.has(key(x.i, x.j));
  const take = (list: typeof cells, count: number, kind: Kind, sizeOf: (k: number) => number) => {
    let k = 0;
    for (const x of list) {
      if (k >= count) break;
      if (!free(x)) continue;
      used.add(key(x.i, x.j));
      objs.push({ i: x.i, j: x.j, kind, size: sizeOf(k), variant: Math.floor(x.jit * 4) });
      k++;
    }
    return k;
  };

  // 道ぞいの区画：お店は中心寄り、家はその外
  const lots = cells.filter((x) => nextToRoad(x.i, x.j)).sort((a, b) => a.d + a.jit * 0.9 - (b.d + b.jit * 0.9));
  const shopCount = Math.ceil(totals.shops / 3);
  const homeCount = Math.ceil(totals.homes / 3);
  const lotCap = lots.length;
  const shopsPlaced = take(lots, Math.min(shopCount, Math.floor(lotCap * 0.4)), 'shop', () => 1 + Math.min(2, Math.floor(totals.shops / 40)));
  take(lots, Math.min(homeCount, lotCap - shopsPlaced), 'house', (k) => 1 + Math.min(2, Math.floor((homeCount - k) / Math.max(1, lotCap))));

  // 森は北のすみから広がる
  const corner = { i: 0, j: n - 1 };
  const byCorner = [...cells].sort((a, b) => Math.abs(a.i - corner.i) + Math.abs(a.j - corner.j) + a.jit - (Math.abs(b.i - corner.i) + Math.abs(b.j - corner.j) + b.jit));
  take(byCorner, Math.ceil(totals.forest / 2), 'forest', (k) => 1 + Math.floor(((k * 7) % 5) / 2));

  // 花と木は町のあちこちに
  const scattered = [...cells].sort((a, b) => a.jit - b.jit);
  const greens = Math.ceil(totals.green / 2);
  take(scattered, greens, 'tree', () => 1);
  take(scattered, Math.floor(greens / 2), 'flower', () => 1);

  // 街灯は道の上に
  const roadCells = cells.filter((x) => tiles[x.i][x.j] === 'road').sort((a, b) => a.d - b.d);
  roadCells.slice(0, Math.min(roadCells.length, Math.ceil(totals.lamps / 2))).forEach((x, k) => {
    if (k % 2 === 0) objs.push({ i: x.i, j: x.j, kind: 'lamp', size: 1, variant: 0 });
  });

  const todayRec = days.find((d) => d.date === today);
  const news = days
    .slice(-8)
    .reverse()
    .map((d) => {
      const g = headlineGain(d);
      return { date: d.date, text: g ? g.text : '静かな一日' };
    });

  return {
    points,
    level,
    rank: rankOf(level),
    toNext: nr ? { level: nr[0], name: nr[1], pts: needFor(nr[0]) - points } : null,
    progress: Math.max(0, Math.min(1, progress)),
    totals,
    n,
    tiles,
    objs,
    today: todayRec ? dayGains(todayRec) : [],
    news,
  };
}

// 体のデータから、日ごとの記録をつくる（過去の日の天気は、その日の回復度から決める）
export function recordsFromHealth(h: {
  hrv: { date: string; value: number }[];
  sleepHours: { date: string; value: number }[];
  steps?: { date: string; value: number }[];
  daylightMin?: { date: string; value: number }[];
}): DayRecord[] {
  const m = new Map<string, DayRecord>();
  const at = (date: string) => m.get(date) ?? m.set(date, { date }).get(date)!;
  for (const s of h.sleepHours) at(s.date).sleepH = s.value;
  for (const s of h.steps ?? []) at(s.date).steps = s.value;
  for (const s of h.daylightMin ?? []) at(s.date).daylightMin = s.value;
  h.hrv.forEach((s, idx) => {
    const rec = at(s.date);
    rec.watch = true;
    const past = h.hrv.slice(Math.max(0, idx - 28), idx).map((x) => x.value).sort((a, b) => a - b);
    if (past.length >= 7) {
      const med = past[Math.floor(past.length / 2)];
      const z = (s.value - med) / Math.max(1, med * 0.1);
      rec.mood = z <= -1.5 ? 'rain' : z <= -0.75 ? 'cloud' : 'sun';
    }
  });
  return [...m.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

export const moodOf = (overall: 'good' | 'fair' | 'caution'): Mood => (overall === 'caution' ? 'rain' : overall === 'fair' ? 'cloud' : 'sun');
