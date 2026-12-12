// iPhone：ヘルスケア（Apple Watch）から体のデータを読む。
// Expo Go ではヘルスケアを使えないので null を返し、デモデータに切り替える。
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { DailyValue, HealthSnapshot } from './forecast';
import { addDays, localDate, morningDate } from './dates';

type HK = typeof import('@kingstinct/react-native-healthkit');

const loadHK = (): HK | null => {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null; // Expo Go
  try {
    // Expo Go には入っていないので、使えるときだけ読み込む
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@kingstinct/react-native-healthkit') as HK;
  } catch {
    return null;
  }
};

const daily = (items: { date: string; v: number }[], how: 'mean' | 'sum' | 'last'): DailyValue[] => {
  const m = new Map<string, number[]>();
  for (const it of items) m.set(it.date, [...(m.get(it.date) ?? []), it.v]);
  return [...m.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, vs]) => ({
      date,
      value: how === 'sum' ? vs.reduce((a, b) => a + b, 0) : how === 'last' ? vs[vs.length - 1] : vs.reduce((a, b) => a + b, 0) / vs.length,
    }));
};

export const healthExpected = () => loadHK() !== null;

export async function readHealth(): Promise<HealthSnapshot | null> {
  const hk = loadHK();
  if (!hk || !hk.isHealthDataAvailable()) return null;

  await hk.requestAuthorization({
    toRead: [
      'HKQuantityTypeIdentifierHeartRateVariabilitySDNN',
      'HKQuantityTypeIdentifierRestingHeartRate',
      'HKQuantityTypeIdentifierAppleSleepingWristTemperature',
      'HKQuantityTypeIdentifierActiveEnergyBurned',
      'HKQuantityTypeIdentifierStepCount',
      'HKQuantityTypeIdentifierTimeInDaylight',
      'HKCategoryTypeIdentifierSleepAnalysis',
    ],
  });

  const now = new Date();
  const startDate = addDays(now, -36);
  const filter = { date: { startDate } };

  const [hrv, rhr, temp, sleep, energy, steps, light] = await Promise.all([
    hk.queryQuantitySamples('HKQuantityTypeIdentifierHeartRateVariabilitySDNN', { limit: 0, filter, unit: 'ms' }),
    hk.queryQuantitySamples('HKQuantityTypeIdentifierRestingHeartRate', { limit: 0, filter }),
    hk.queryQuantitySamples('HKQuantityTypeIdentifierAppleSleepingWristTemperature', { limit: 0, filter, unit: 'degC' }),
    hk.queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', { limit: 0, filter }),
    hk.queryStatisticsCollectionForQuantity('HKQuantityTypeIdentifierActiveEnergyBurned', ['cumulativeSum'], startDate, { day: 1 }, { filter, unit: 'kcal' }),
    hk.queryStatisticsCollectionForQuantity('HKQuantityTypeIdentifierStepCount', ['cumulativeSum'], startDate, { day: 1 }, { filter, unit: 'count' }),
    hk.queryStatisticsCollectionForQuantity('HKQuantityTypeIdentifierTimeInDaylight', ['cumulativeSum'], startDate, { day: 1 }, { filter, unit: 'min' }).catch(() => []),
  ]);

  const perDay = (rows: readonly { startDate?: Date; sumQuantity?: { quantity: number } }[]) =>
    rows.filter((e) => e.startDate && e.sumQuantity).map((e) => ({ date: localDate(e.startDate as Date), value: e.sumQuantity!.quantity }));

  // 眠っていた区間（浅い・深い・レム・区別なし）だけを足す
  const asleep = new Set<number>([1, 3, 4, 5]);
  const sleepItems = sleep
    .filter((s) => asleep.has(Number(s.value)))
    .map((s) => ({ date: localDate(s.endDate), v: (s.endDate.getTime() - s.startDate.getTime()) / 3600000 }));

  return {
    source: 'healthkit',
    hrv: daily(hrv.map((s) => ({ date: morningDate(s.startDate), v: s.quantity })), 'mean'),
    restingHR: daily(rhr.map((s) => ({ date: localDate(s.startDate), v: s.quantity })), 'last'),
    wristTemp: daily(temp.map((s) => ({ date: localDate(s.endDate), v: s.quantity })), 'last'),
    sleepHours: daily(sleepItems, 'sum'),
    activeEnergy: perDay(energy),
    steps: perDay(steps),
    daylightMin: perDay(light),
  };
}
