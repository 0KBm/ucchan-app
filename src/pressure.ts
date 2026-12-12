// iPhoneの気圧計から、いまの気圧（hPa）を1回だけ読む。使えなければ null。
import { Barometer } from 'expo-sensors';

export async function readPhonePressure(timeoutMs = 3000): Promise<number | null> {
  try {
    if (!(await Barometer.isAvailableAsync())) return null;
  } catch {
    return null;
  }
  return new Promise((resolve) => {
    const sub = Barometer.addListener((d) => {
      sub.remove();
      clearTimeout(t);
      resolve(d.pressure);
    });
    const t = setTimeout(() => {
      sub.remove();
      resolve(null);
    }, timeoutMs);
  });
}
