// 天気予報（Open-Meteo、登録不要）から、気圧の変化・気温・湿度を取る。
import * as Location from 'expo-location';
import type { WeatherSnapshot } from './forecast';
import { localDate } from './dates';

// 位置情報が使えないときの場所（必要なら書き換える）
export const FALLBACK = { latitude: 35.339, longitude: 139.49, name: '藤沢市' };

async function where() {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return FALLBACK;
    const pos = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    let name = '現在地';
    try {
      const [g] = await Location.reverseGeocodeAsync(pos.coords);
      name = g?.city || g?.subregion || g?.region || name;
    } catch {}
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude, name };
  } catch {
    return FALLBACK;
  }
}

type OM = {
  hourly: {
    time: string[];
    pressure_msl: number[];
    temperature_2m: number[];
    apparent_temperature: number[];
    relative_humidity_2m: number[];
  };
};

export async function getWeather(): Promise<WeatherSnapshot | null> {
  const p = await where();
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${p.latitude.toFixed(3)}&longitude=${p.longitude.toFixed(3)}` +
    `&hourly=pressure_msl,temperature_2m,apparent_temperature,relative_humidity_2m&timezone=auto&forecast_days=2`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const j = (await res.json()) as OM;
  const H = j.hourly;
  const now = new Date();
  const today = localDate(now);
  const hourKey = `${today}T${String(now.getHours()).padStart(2, '0')}:00`;
  let i0 = H.time.indexOf(hourKey);
  if (i0 < 0) i0 = 0;
  const next = H.pressure_msl.slice(i0, i0 + 25);
  let minI = 0;
  next.forEach((v, i) => {
    if (v < next[minI]) minI = i;
  });
  const todayIdx = H.time.map((t, i) => (t.startsWith(today) ? i : -1)).filter((i) => i >= 0);
  const dayIdx = todayIdx.filter((i) => {
    const h = Number(H.time[i].slice(11, 13));
    return h >= 9 && h <= 21;
  });
  const pick = (a: number[], idx: number[]) => idx.map((i) => a[i]).filter((v) => typeof v === 'number');
  const temps = pick(H.temperature_2m, todayIdx);
  const app = pick(H.apparent_temperature, todayIdx);
  const hum = pick(H.relative_humidity_2m, dayIdx.length ? dayIdx : todayIdx);
  return {
    source: 'open-meteo',
    place: p.name,
    pressureNowHpa: next[0],
    pressureMinNext24hHpa: next[minI],
    pressureMinTime: H.time[i0 + minI].slice(11, 16).replace(/^0/, ''),
    tempMaxC: Math.max(...temps),
    apparentMaxC: Math.max(...app),
    humidityMeanPct: hum.reduce((a, b) => a + b, 0) / Math.max(1, hum.length),
  };
}
