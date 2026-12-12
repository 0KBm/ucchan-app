// 端末の中だけに保存する（AsyncStorage）。健康の数字は外に出さない。
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Forecast, WeatherSnapshot } from './forecast';
import { DEFAULT_SETTINGS, type Creature, type DayRecord, type Settings } from './model';

const KEY = {
  settings: 'settings:v2',
  oldSettings: 'settings:v1',
  days: 'days:v1',
  creature: 'creature:v1',
  forecast: 'forecast:v1',
  weather: 'weather:v1',
};

const read = async <T,>(k: string): Promise<T | null> => {
  try {
    const s = await AsyncStorage.getItem(k);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
};
const write = (k: string, v: unknown) => AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {});

export type { Settings };

export const loadSettings = async (): Promise<Settings> => {
  const s = await read<Partial<Settings>>(KEY.settings);
  if (s) return { ...DEFAULT_SETTINGS, ...s };
  // 前の版（朝の通知の時刻だけ）を引きつぐ
  const old = await read<{ hour: number; minute: number }>(KEY.oldSettings);
  return { ...DEFAULT_SETTINGS, ...(old ? { hour: old.hour, minute: old.minute } : {}) };
};
export const saveSettings = (s: Settings) => write(KEY.settings, s);

// 日ごとの記録（水・リラックスなど、アプリで入ったもの）。キーは 'YYYY-MM-DD'
export const loadDays = async (): Promise<Record<string, DayRecord>> => (await read<Record<string, DayRecord>>(KEY.days)) ?? {};
export const saveDays = (d: Record<string, DayRecord>) => write(KEY.days, d);

export const loadCreature = () => read<Creature>(KEY.creature);
export const saveCreature = (c: Creature) => write(KEY.creature, c);

export const loadForecast = () => read<Forecast>(KEY.forecast);
export const saveForecast = (f: Forecast) => write(KEY.forecast, f);

export const loadWeather = () => read<WeatherSnapshot>(KEY.weather);
export const saveWeather = (w: WeatherSnapshot) => write(KEY.weather, w);
