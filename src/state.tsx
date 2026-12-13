// アプリ全体の状態：設定・日ごとの記録・生き物・予報。画面どうしで共有する。
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import type { Forecast, WeatherSnapshot } from './forecast';
import { buildForecast } from './collect';
import { healthExpected } from './health';
import { loadCreature, loadDays, loadForecast, loadSettings, loadWeather, saveCreature, saveDays, saveSettings } from './storage';
import { ensurePermission, hasPermission, scheduleAll } from './notify';
import { registerBackground } from './background';
import { demoDays, demoToday } from './demo';
import { localDate } from './dates';
import { condOf, hm, todOf } from './logic/day';
import { sleepWords } from './logic/detail';
import { growthOf, recentXpPerDay, type Growth } from './logic/growth';
import { Sound } from './audio/sound';
import { DEFAULT_SETTINGS, WATER_GOAL, emptyDay, type Cond, type Creature, type DayRecord, type RelaxLog, type Settings, type Tod, type WaterFrom } from './model';

type Ctx = {
  ready: boolean;
  today: string;
  tod: Tod;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  days: DayRecord[]; // 古い順（きょうが最後）
  todayRec: DayRecord;
  creature: Creature;
  growth: Growth;
  forecast: Forecast | null;
  weather: WeatherSnapshot | null;
  todayCond: { cond: Cond; why: string }; // きょうの体調（予報と睡眠から）
  demo: boolean; // 体のデータがデモ（Expo Go・Web）
  busy: boolean;
  notice: string;
  refresh: () => Promise<void>;
  askNotifications: () => Promise<boolean>; // 初回の流れ：通知の許可を聞いて、朝の予報を組む
  drink: (from?: WaterFrom) => 'added' | 'enough';
  addRelax: (log: RelaxLog) => void;
  keepFind: () => void;
  markZukanSeen: () => void;
};

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const v = useContext(AppCtx);
  if (!v) throw new Error('AppProvider がありません');
  return v;
};

// デモのときの生き物（見本の名前カードと同じ：Lv.4・64%・けさ小石が届いている）
const demoCreature = (today: Date): Creature => ({ xp: 512, bornOn: localDate(new Date(today.getTime() - 6 * 86400000)), items: [], pendingFind: 'pebble', pendingLine: 'よく眠れたので、遠くの浅瀬まで。' });

// 拾いものを図鑑にしまった形にする
const autoKept = (c: Creature): Creature =>
  c.pendingFind ? { ...c, items: c.items.includes(c.pendingFind) ? c.items : [...c.items, c.pendingFind], pendingFind: null, pendingLine: undefined } : c;

const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(t);
  }, []);
  return now;
};

export function AppProvider({ children }: { children: ReactNode }) {
  const now = useNow();
  const today = localDate(now);
  const demo = !healthExpected();
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [stored, setStored] = useState<Record<string, DayRecord>>({}); // アプリで入った記録
  const [creature, setCreature] = useState<Creature>(() => demoCreature(new Date()));
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const storedRef = useRef<Record<string, DayRecord>>({});

  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      const { forecast: f, weather: w } = await buildForecast();
      setForecast(f);
      setWeather(w);
      // 通知は許可されているときだけ組む（許可を聞くのは初回の流れ）
      if (Platform.OS !== 'web') {
        const ok = await hasPermission();
        if (ok) await scheduleAll(f, await loadSettings());
        setNotice(ok ? '' : '通知がオフです。「設定」アプリの「通知」から許可すると、朝の予報と水のお知らせが届きます。');
      }
    } catch {
      setNotice('予報をつくれませんでした。あとでもう一度ためします。');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const [s, d, c, f, w] = await Promise.all([loadSettings(), loadDays(), loadCreature(), loadForecast(), loadWeather()]);
      if (w) setWeather(w);
      setSettings(s);
      // 開いた日を記録（開かなかった日は苔が少しつく）
      const t = localDate(new Date());
      const next = { ...d, [t]: { ...(d[t] ?? emptyDay(t)), opened: true } };
      storedRef.current = next;
      setStored(next);
      saveDays(next);
      if (c) {
        const night = (s.devTod === 'auto' ? todOf(new Date().getHours()) : s.devTod) === 'night';
        const cc = night && c.pendingFind ? autoKept(c) : c;
        if (cc !== c) saveCreature(cc);
        setCreature(cc);
      }
      if (f) setForecast(f);
      setReady(true);
      await refresh();
      if (Platform.OS !== 'web') await registerBackground();
    })();
  }, [refresh]);

  // 音：起動時に用意し、設定の「水の中の音」に合わせる
  useEffect(() => {
    if (!ready) return;
    Sound.init();
    Sound.setEnabled(settings.ambient);
  }, [ready, settings.ambient]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => {
      const n = { ...s, ...patch };
      saveSettings(n);
      return n;
    });
  }, []);

  const putToday = useCallback(
    (f: (r: DayRecord) => DayRecord) => {
      const cur = storedRef.current;
      const r = f(cur[today] ?? emptyDay(today));
      const next = { ...cur, [today]: r };
      storedRef.current = next;
      setStored(next);
      saveDays(next);
      return r;
    },
    [today],
  );

  const drink = useCallback(
    (from: WaterFrom = 'app'): 'added' | 'enough' => {
      if ((storedRef.current[today]?.water.length ?? 0) >= WATER_GOAL) return 'enough';
      putToday((r) => ({ ...r, water: [...r.water, { at: hm(new Date()), from }] }));
      return 'added';
    },
    [putToday, today],
  );

  const askNotifications = useCallback(async () => {
    if (Platform.OS === 'web') return false;
    const ok = await ensurePermission();
    if (ok && forecast) await scheduleAll(forecast, await loadSettings());
    setNotice(ok ? '' : '通知がオフです。「設定」アプリの「通知」から許可すると、朝の予報と水のお知らせが届きます。');
    return ok;
  }, [forecast]);

  const addRelax = useCallback((log: RelaxLog) => void putToday((r) => ({ ...r, relax: [...r.relax, log] })), [putToday]);

  const keepFind = useCallback(() => {
    setCreature((c) => {
      if (!c.pendingFind) return c;
      const n = autoKept(c);
      saveCreature(n);
      return n;
    });
  }, []);

  const markZukanSeen = useCallback(() => {
    setCreature((c) => {
      if ((c.seenItems ?? 0) === c.items.length) return c;
      const n = { ...c, seenItems: c.items.length };
      saveCreature(n);
      return n;
    });
  }, []);

  // 日ごとの記録：体のデータ（いまはデモ）に、アプリで入った水・リラックスを重ねる
  const days = useMemo(() => {
    const base: Record<string, DayRecord> = {};
    const day = new Date(`${today}T12:00:00`);
    if (demo) {
      for (const d of demoDays(day)) base[d.date] = d;
      base[today] = demoToday(day);
    }
    for (const [k, r] of Object.entries(stored)) {
      const b = base[k] ?? emptyDay(k);
      base[k] = { ...b, water: r.water.length || !b.demo || k === today ? r.water : b.water, relax: r.relax.length || !b.demo || k === today ? r.relax : b.relax, opened: r.opened ?? b.opened };
    }
    if (!base[today]) base[today] = emptyDay(today);
    return Object.values(base).sort((a, b) => (a.date < b.date ? -1 : 1));
  }, [demo, stored, today]);

  const todayRec = days[days.length - 1];
  const todayCond = useMemo(() => {
    const st = (k: string) => forecast?.cards.find((c) => c.key === k)?.status ?? 'collecting';
    return {
      cond: condOf({ autonomic: st('autonomic'), dizzy: st('dizzy'), sleepH: todayRec.sleepH }),
      why: todayRec.condWhy ?? (todayRec.sleepH ? sleepWords(todayRec.sleepH) : 'いつも通り'),
    };
  }, [forecast, todayRec]);
  const growth = useMemo(() => growthOf(creature.xp, recentXpPerDay(days.slice(0, -1))), [creature.xp, days]);
  const tod: Tod = settings.devTod === 'auto' ? todOf(now.getHours()) : settings.devTod;

  // 夜になっても図鑑にしまっていない拾いものは、しまったものとして見せる（なくならないように）。
  // 保存は、夜にアプリを開いたとき（下の読みこみ）に行う。
  const creatureView = useMemo(() => (tod === 'night' && creature.pendingFind ? autoKept(creature) : creature), [tod, creature]);

  const value: Ctx = {
    ready,
    today,
    tod,
    settings,
    updateSettings,
    days,
    todayRec,
    creature: creatureView,
    growth,
    forecast,
    weather,
    todayCond,
    demo,
    busy,
    notice,
    refresh,
    askNotifications,
    drink,
    addRelax,
    keepFind,
    markZukanSeen,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
