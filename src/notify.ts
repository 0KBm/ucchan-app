// 朝の体調予報と、水分リマインドの通知
import * as Notifications from 'expo-notifications';
import { notificationText, type Forecast } from './forecast';
import type { Settings } from './storage';
import { localDate } from './dates';

export const setupNotificationHandler = () =>
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

// 許可されているか（聞かない）
export async function hasPermission() {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function ensurePermission() {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return req.granted;
}

const at = (base: Date, h: number, m: number) => {
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
};

const DATE = Notifications.SchedulableTriggerInputTypes.DATE;

export async function scheduleAll(f: Forecast, s: Settings) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = new Date();
  const fresh = f.date === localDate(now);

  // けさの予報が通知時刻より前にできていれば、中身入りで出す
  const morning = at(now, s.hour, s.minute);
  if (fresh && now < morning) {
    const t = notificationText(f);
    await Notifications.scheduleNotificationAsync({ content: { title: t.title, body: t.body }, trigger: { type: DATE, date: morning } });
  }

  // 明日の朝：バックグラウンドで予報が更新されなかったときのための声かけ
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  await Notifications.scheduleNotificationAsync({
    content: { title: '体調予報', body: '今日の体調予報を見てみましょう。' },
    trigger: { type: DATE, date: at(tomorrow, s.hour, s.minute) },
  });

  // 今日の水分リマインド（これからの時刻だけ）
  if (fresh) {
    const n = f.waterTimes.length;
    for (const [i, t] of f.waterTimes.entries()) {
      const [hh, mm] = t.split(':').map(Number);
      const d = at(now, hh, mm);
      if (d <= now) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: '水分', body: `コップ1杯の水を（今日の${i + 1}回目／${n}回）` },
        trigger: { type: DATE, date: d },
      });
    }
  }
}
