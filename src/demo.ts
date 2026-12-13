// Apple Watch のデータが無いとき（Expo Go・Web）に使うデモデータ。毎回同じ値になる。
import type { DailyValue, HealthSnapshot, WeatherSnapshot } from './forecast';
import { addDays, localDate } from './dates';
import type { DayRecord, RelaxLog, WaterLog } from './model';

const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const series = (today: Date, days: number, base: number, sd: number, last: number, seed: number): DailyValue[] => {
  const r = rng(seed);
  return Array.from({ length: days }, (_, i) => {
    const d = addDays(today, i - days + 1);
    const noise = (r() + r() + r() - 1.5) * 2 * sd; // おおよそ正規分布
    return { date: localDate(d), value: i === days - 1 ? last : Math.round((base + noise) * 10) / 10 };
  });
};

export const demoHealth = (today: Date): HealthSnapshot => ({
  source: 'demo',
  hrv: series(today, 35, 46, 4, 42, 11),
  restingHR: series(today, 35, 60, 1.5, 62, 23),
  sleepHours: series(today, 35, 7, 0.5, 6.3, 37),
  wristTemp: series(today, 35, 34.8, 0.12, 34.9, 41),
  activeEnergy: series(today, 35, 330, 50, 180, 53),
  steps: series(today, 35, 6800, 2200, 3200, 67).map((d) => ({ ...d, value: Math.max(800, Math.round(d.value)) })),
  daylightMin: series(today, 35, 24, 14, 6, 71).map((d) => ({ ...d, value: Math.max(0, Math.round(d.value)) })),
});

export const demoWeather = (): WeatherSnapshot => ({
  source: 'demo',
  place: '藤沢市',
  pressureNowHpa: 1018,
  pressureMinNext24hHpa: 1011,
  pressureMinTime: '18:00',
  tempMaxC: 10,
  apparentMaxC: 6,
  humidityMeanPct: 30,
  // 見本のグラフと同じ24時間（朝に気圧が下がる）
  pressure24: [1014.2, 1014, 1013.7, 1013.3, 1012.7, 1011.8, 1010.6, 1009.4, 1008.5, 1008, 1007.8, 1007.9, 1008.1, 1008.4, 1008.7, 1009, 1009.3, 1009.5, 1009.7, 1009.9, 1010, 1010.1, 1010.2, 1010.3, 1010.3],
});

// ---- デモの日々（見本 app.js の dayData を写したもの）。カレンダーと記録の見本に使う ----

// 見本 pixel.js の rng と同じ並び
export const rng32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const waters = (n: number): WaterLog[] =>
  Array.from({ length: n }, (_, i) => ({ at: `${9 + Math.round((i * 11) / Math.max(1, n - 1))}:${i % 2 ? '30' : '05'}`, from: i % 2 ? 'widget' : 'app' }));
const relax = (act: RelaxLog['act'], min: number, from: string): RelaxLog => {
  const [h, m] = from.split(':').map(Number);
  const end = h * 60 + m + min;
  return { act, music: 'water', from, to: `${Math.floor(end / 60)}:${String(end % 60).padStart(2, '0')}`, min };
};

export function demoDay(d: Date): DayRecord {
  const r = rng32(d.getDate() * 7 + (d.getMonth() + 1) * 977);
  r();
  const h1 = Math.floor(r() * 100);
  const h2 = Math.floor(r() * 100);
  const cond = h1 < 32 ? -1 : h1 < 72 ? 0 : 1;
  const care = h2 < 30 ? 0 : h2 < 62 ? 1 : 2;
  const condWhy =
    cond < 0 ? ['睡眠 5時間台', '気圧が下がった', '心拍変動が低め'][h1 % 3] : cond > 0 ? ['よく眠れた', '心拍変動が高め'][h1 % 2] : ['いつも通り', '睡眠 6時間台'][h1 % 2];
  const sleepH = condWhy === '睡眠 5時間台' ? 5.3 : cond > 0 ? 7.4 : condWhy === '睡眠 6時間台' ? 6.5 : 6.9;
  const rec: DayRecord = { date: localDate(d), water: waters(3), relax: [], outings: [], sleepH, daylightMin: 12, cond, condWhy, opened: d.getDate() % 5 !== 0, demo: true }; // 5の倍数の日は開かなかった（苔の見本）
  if (care === 2) {
    const k = h2 % 3;
    if (k === 0) rec.relax = [relax('slow', 5, '22:10')];
    else if (k === 1) {
      rec.relax = [relax('sigh', 5, '15:40')];
      rec.water = waters(6);
    }
    else rec.relax = [relax('neck', 3, '12:30'), relax('slow', 5, '22:00')];
  } else if (care === 1) {
    const k = h2 % 3;
    if (k === 0) rec.water = waters(5);
    else if (k === 1) rec.daylightMin = 40;
    else rec.relax = [relax('neck', 2, '13:10')];
  }
  return rec;
}

// きょうの、自動で入ってくる分だけ（睡眠・外の光・外出）。水とリラックスは本物の操作で入る。
export const demoToday = (d: Date): DayRecord => ({
  date: localDate(d),
  water: [],
  relax: [],
  outings: [{ from: '8:20', to: '8:58', min: 38 }],
  sleepH: 6 + 20 / 60,
  sleepFrom: '0:40',
  sleepTo: '7:00',
  daylightMin: 38,
  condWhy: '睡眠 6時間20分',
  opened: true,
  demo: true,
});

// きょうより前の n 日ぶん
export const demoDays = (today: Date, n = 45): DayRecord[] => Array.from({ length: n }, (_, i) => demoDay(addDays(today, i - n)));
