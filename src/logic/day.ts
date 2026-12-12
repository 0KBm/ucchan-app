// 1日の決まり：時間帯、その日の体調（cond）、やったこと（care）、がんばれた日の色
// すべて純粋な関数。数字はここの定数で調整する（docs/SPEC.md 4章）。
import type { Status } from '../forecast';
import type { Care, Cond, DayRecord, Tod } from '../model';

// ---- 時間帯（見本 app.js の autoTod と同じ境目） ----
export const TOD_HOURS = { morning: 5, day: 10, evening: 16, night: 19 };
export const todOf = (hour: number): Tod =>
  hour >= TOD_HOURS.morning && hour < TOD_HOURS.day
    ? 'morning'
    : hour >= TOD_HOURS.day && hour < TOD_HOURS.evening
      ? 'day'
      : hour >= TOD_HOURS.evening && hour < TOD_HOURS.night
        ? 'evening'
        : 'night';

// ---- その日の体調 ----
export const COND_RULES = {
  badSleepH: 5.5, // これより短いと「よくない」
  goodSleepH: 7, // これ以上で、自律神経が「よい」なら「いい」
};

export type CondInput = { autonomic: Status; dizzy: Status; sleepH?: number | null };

export function condOf({ autonomic, dizzy, sleepH }: CondInput): Cond {
  const sleep = typeof sleepH === 'number' ? sleepH : null;
  if (autonomic === 'caution' || dizzy === 'caution' || (sleep !== null && sleep < COND_RULES.badSleepH)) return -1;
  if (autonomic === 'good' && sleep !== null && sleep >= COND_RULES.goodSleepH) return 1;
  return 0;
}

// ---- やったこと ----
export const CARE_RULES = {
  manyRelaxMin: 5, // リラックス合計がこれ以上で「たくさん」
  someWater: 5, // 水がこの回数以上で「すこし」
  someDaylightMin: 30, // 外の光がこの分以上で「すこし」
};

export const relaxMinOf = (r: Pick<DayRecord, 'relax'>) => r.relax.reduce((a, s) => a + s.min, 0);

export function careOf(r: Pick<DayRecord, 'relax' | 'water' | 'daylightMin'>): Care {
  const relax = relaxMinOf(r);
  if (relax >= CARE_RULES.manyRelaxMin) return 2;
  if (relax > 0 || r.water.length >= CARE_RULES.someWater || (r.daylightMin ?? 0) >= CARE_RULES.someDaylightMin) return 1;
  return 0;
}

// ---- がんばれた日の色 ----
export type DayColor = 'green' | 'yellow' | 'red';
export function colorOf(cond: Cond, care: Care): DayColor {
  const v = cond + care;
  return v >= 2 ? 'green' : v >= 0 ? 'yellow' : 'red';
}

export const COND_LABEL: Record<Cond, string> = { 1: 'いい', 0: 'ふつう', [-1]: 'よくない' } as Record<Cond, string>;
export const CARE_LABEL: Record<Care, string> = { 2: 'たくさん', 1: 'すこし', 0: 'なし' };

// 時刻 'H:MM'
export const hm = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
// 分 → 'H:MM'（記録の長さ）
export const durHM = (min: number) => {
  const m = Math.round(min);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};
