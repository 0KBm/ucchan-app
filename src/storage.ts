import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Forecast } from './forecast';
import type { DayRecord } from './town';

export type Settings = { hour: number; minute: number };
const DEFAULT: Settings = { hour: 7, minute: 30 };

export const loadSettings = async (): Promise<Settings> => {
  try {
    const s = await AsyncStorage.getItem('settings:v1');
    return s ? { ...DEFAULT, ...JSON.parse(s) } : DEFAULT;
  } catch {
    return DEFAULT;
  }
};
export const saveSettings = (s: Settings) => AsyncStorage.setItem('settings:v1', JSON.stringify(s)).catch(() => {});

export const loadForecast = async (): Promise<Forecast | null> => {
  try {
    const s = await AsyncStorage.getItem('forecast:v1');
    return s ? (JSON.parse(s) as Forecast) : null;
  } catch {
    return null;
  }
};
export const saveForecast = (f: Forecast) => AsyncStorage.setItem('forecast:v1', JSON.stringify(f)).catch(() => {});

export const loadHistory = async (): Promise<Record<string, DayRecord>> => {
  try {
    const s = await AsyncStorage.getItem('history:v1');
    return s ? JSON.parse(s) : {};
  } catch {
    return {};
  }
};
export const saveHistory = (h: Record<string, DayRecord>) => AsyncStorage.setItem('history:v1', JSON.stringify(h)).catch(() => {});
