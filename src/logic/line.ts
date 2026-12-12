// いきもの画面の下のカードに出す「今日の予報のひとこと」
import type { Forecast } from '../forecast';

export const WATER_BASE = 4; // 予報の水の回数の「いつも」

export function todayLine(f: Forecast | null): { title: string; text: string } {
  if (!f) return { title: '予報をつくっています', text: 'もう少しで、今日の体調予報が出ます。' };
  const dizzy = f.cards.find((c) => c.key === 'dizzy');
  const auto = f.cards.find((c) => c.key === 'autonomic');
  const extra = f.waterTimes.length - WATER_BASE;
  const water = extra > 0 ? `水はいつもより${extra}回多めに。` : '';
  const pressure = dizzy && dizzy.status !== 'good' && /気圧/.test(dizzy.detail);
  if (pressure) return { title: '気圧が下がる日', text: `朝はゆっくり起き上がってください。${water}` };
  if (dizzy && dizzy.status !== 'good') return { title: '立ちくらみに気をつけたい日', text: `立ち上がるときはゆっくり。${water}` };
  if (auto?.status === 'caution') return { title: '回復が追いついていない日', text: `予定を詰めすぎず、昼に少し目を閉じる時間を。${water}` };
  if (auto?.status === 'fair') return { title: '少し疲れ気味の日', text: `朝の光を浴びて、夜は少し早めに休みましょう。${water}` };
  if (extra > 0) return { title: '水を多めに飲みたい日', text: water };
  return { title: 'いつも通りの日', text: '今日はいつも通りで大丈夫です。' };
}
