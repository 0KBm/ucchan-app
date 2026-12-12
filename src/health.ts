// iPhone以外（Web・Android）では Apple Watch のデータは読めないので、デモデータに切り替える。
import type { HealthSnapshot } from './forecast';

export async function readHealth(): Promise<HealthSnapshot | null> {
  return null;
}

export const healthExpected = () => false;
