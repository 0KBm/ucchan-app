// Apple Watch のデータが無いとき（Expo Go・Web）に使うデモデータ。毎回同じ値になる。
import type { DailyValue, HealthSnapshot, WeatherSnapshot } from './forecast';
import { addDays, localDate } from './dates';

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
  place: 'デモ',
  pressureNowHpa: 1018,
  pressureMinNext24hHpa: 1011,
  pressureMinTime: '18:00',
  tempMaxC: 10,
  apparentMaxC: 6,
  humidityMeanPct: 30,
});
