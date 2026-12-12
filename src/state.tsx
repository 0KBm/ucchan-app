// 予報と町を、2つの画面で共有する
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import type { Forecast } from './forecast';
import { buildForecast } from './collect';
import { loadForecast, loadHistory, loadSettings, saveHistory, saveSettings, type Settings } from './storage';
import { ensurePermission, scheduleAll } from './notify';
import { registerBackground } from './background';
import { buildTown, moodOf, recordsFromHealth, type DayRecord, type Town } from './town';
import { localDate } from './dates';
import { success } from './components';

type Ctx = {
  forecast: Forecast | null;
  town: Town | null;
  busy: boolean;
  notice: string;
  settings: Settings;
  waterToday: number;
  refresh: () => Promise<void>;
  shiftTime: (deltaMin: number) => Promise<void>;
  drink: () => Promise<void>;
};

const C = createContext<Ctx | null>(null);
export const useApp = () => {
  const v = useContext(C);
  if (!v) throw new Error('AppProvider がありません');
  return v;
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [history, setHistory] = useState<Record<string, DayRecord>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [settings, setSettings] = useState<Settings>({ hour: 7, minute: 30 });
  const today = localDate(new Date());

  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      const [{ forecast: f, health }, stored, s] = await Promise.all([buildForecast(), loadHistory(), loadSettings()]);
      // 体のデータから日ごとの記録をつくり、保存してある記録（水の回数など）と合わせる
      const merged: Record<string, DayRecord> = { ...stored };
      for (const r of recordsFromHealth(health)) merged[r.date] = { ...merged[r.date], ...r, water: merged[r.date]?.water };
      merged[f.date] = { ...(merged[f.date] ?? { date: f.date }), mood: moodOf(f.overall) };
      await saveHistory(merged);
      setHistory(merged);
      setForecast(f);
      if (Platform.OS !== 'web') {
        const ok = await ensurePermission();
        if (ok) await scheduleAll(f, s);
        setNotice(ok ? '' : '通知がオフです。「設定」アプリの「通知」から許可すると、朝の予報と水分のお知らせが届きます。');
      }
    } catch {
      setNotice('予報をつくれませんでした。下に引っぱって、もう一度更新してください。');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const [cached, s, h] = await Promise.all([loadForecast(), loadSettings(), loadHistory()]);
      if (cached) setForecast(cached);
      setHistory(h);
      setSettings(s);
      await refresh();
      if (Platform.OS !== 'web') await registerBackground();
    })();
  }, [refresh]);

  const shiftTime = useCallback(
    async (delta: number) => {
      const total = (settings.hour * 60 + settings.minute + delta + 1440) % 1440;
      const s = { hour: Math.floor(total / 60), minute: total % 60 };
      setSettings(s);
      await saveSettings(s);
      if (forecast && Platform.OS !== 'web') await scheduleAll(forecast, s);
    },
    [settings, forecast],
  );

  const drink = useCallback(async () => {
    const next = { ...history, [today]: { ...(history[today] ?? { date: today }), water: (history[today]?.water ?? 0) + 1 } };
    setHistory(next);
    await saveHistory(next);
    success();
  }, [history, today]);

  const town = useMemo(() => (Object.keys(history).length ? buildTown(Object.values(history), today) : null), [history, today]);

  const value: Ctx = { forecast, town, busy, notice, settings, waterToday: history[today]?.water ?? 0, refresh, shiftTime, drink };
  return <C.Provider value={value}>{children}</C.Provider>;
}
