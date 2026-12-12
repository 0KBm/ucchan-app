// データを集めて予報をつくる（画面からもバックグラウンドからも使う）
import { makeForecast, type Forecast, type HealthSnapshot, type WeatherSnapshot } from './forecast';
import { readHealth } from './health';
import { getWeather } from './weather';
import { readPhonePressure } from './pressure';
import { demoHealth, demoWeather } from './demo';
import { localDate } from './dates';
import { saveForecast, saveWeather } from './storage';

export async function buildForecast(): Promise<{ forecast: Forecast; health: HealthSnapshot; weather: WeatherSnapshot; demoHealth: boolean }> {
  const now = new Date();
  const [hk, wx, phone] = await Promise.all([
    readHealth().catch(() => null),
    getWeather().catch(() => null),
    readPhonePressure().catch(() => null),
  ]);
  const h = hk ?? demoHealth(now);
  const w = { ...(wx ?? demoWeather()), phonePressureHpa: phone };
  const f = makeForecast(h, w, localDate(now));
  await Promise.all([saveForecast(f), saveWeather(w)]);
  return { forecast: f, health: h, weather: w, demoHealth: !hk };
}
