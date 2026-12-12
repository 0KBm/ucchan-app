// 1日の決まり（時間帯・体調・やったこと・色）の確認（npx tsx scripts/test-day.ts）
import { careOf, colorOf, condOf, todOf, relaxMinOf } from '../src/logic/day';
import { demoDay, demoDays } from '../src/demo';
import { emptyDay, type Care, type Cond } from '../src/model';

const ok = (c: boolean, m: string) => {
  console.log(c ? 'OK:' : 'NG:', m);
  if (!c) process.exitCode = 1;
};

// 時間帯（朝5〜10・昼10〜16・夕16〜19・夜19〜5）
ok([4, 5, 9, 10, 15, 16, 18, 19, 23, 0].map(todOf).join() === 'night,morning,morning,day,day,evening,evening,night,night,night', '時間帯の境目');

// 体調
ok(condOf({ autonomic: 'caution', dizzy: 'good', sleepH: 8 }) === -1, '自律神経が注意なら「よくない」');
ok(condOf({ autonomic: 'good', dizzy: 'caution', sleepH: 8 }) === -1, '立ちくらみが注意なら「よくない」');
ok(condOf({ autonomic: 'good', dizzy: 'good', sleepH: 5.4 }) === -1, '睡眠5.5時間未満なら「よくない」');
ok(condOf({ autonomic: 'good', dizzy: 'fair', sleepH: 7 }) === 1, '自律神経よい・睡眠7時間・立ちくらみ注意でない →「いい」');
ok(condOf({ autonomic: 'good', dizzy: 'good', sleepH: 6.9 }) === 0, '睡眠7時間未満なら「ふつう」');
ok(condOf({ autonomic: 'fair', dizzy: 'good', sleepH: 8 }) === 0, '自律神経ふつうなら「ふつう」');
ok(condOf({ autonomic: 'collecting', dizzy: 'good', sleepH: null }) === 0, 'データがないときは「ふつう」');

// やったこと
const d = emptyDay('2026-12-12');
ok(careOf(d) === 0, '何もなければ「なし」');
ok(careOf({ ...d, water: Array(5).fill({ at: '9:00', from: 'app' }) }) === 1, '水5回で「すこし」');
ok(careOf({ ...d, water: Array(4).fill({ at: '9:00', from: 'app' }) }) === 0, '水4回では「なし」');
ok(careOf({ ...d, daylightMin: 30 }) === 1, '外の光30分で「すこし」');
ok(careOf({ ...d, relax: [{ act: 'neck', music: 'none', from: '9:00', to: '9:01', min: 0.5 }] }) === 1, 'リラックスを少しでもしたら「すこし」');
const r5 = { ...d, relax: [{ act: 'slow' as const, music: 'water' as const, from: '9:00', to: '9:03', min: 3 }, { act: 'neck' as const, music: 'none' as const, from: '12:00', to: '12:02', min: 2 }] };
ok(relaxMinOf(r5) === 5 && careOf(r5) === 2, 'リラックス合計5分以上で「たくさん」');

// がんばれた日の色（SPEC 4章の表）
const table: Record<string, string> = { '1': 'green,green,yellow', '0': 'green,yellow,yellow', '-1': 'yellow,yellow,red' };
for (const c of [1, 0, -1] as Cond[]) {
  const row = ([2, 1, 0] as Care[]).map((k) => colorOf(c, k)).join();
  ok(row === table[String(c)], `色の表：体調 ${c} → ${row}`);
}

// デモの日々は見本の12月のカレンダーと同じ色になる（screens/11-detail-forecast.png）
const want = ['red', 'red', 'yellow', 'green', 'yellow', 'yellow', 'green', 'green', 'yellow', 'yellow', 'yellow'];
const dots = [false, false, true, true, false, true, true, true, true, true, true];
const got = want.map((_, i) => {
  const r = demoDay(new Date(2026, 11, i + 1));
  return { color: colorOf(r.cond!, careOf(r)), dot: careOf(r) > 0 };
});
ok(got.map((g) => g.color).join() === want.join(), `デモ：12月1〜11日の色が見本と同じ（${got.map((g) => g.color[0]).join('')}）`);
ok(got.map((g) => g.dot).join() === dots.join(), 'デモ：何かやった日の点が見本と同じ');
const days = demoDays(new Date(2026, 11, 12), 45);
ok(days.length === 45 && days[44].date === '2026-12-11' && days[0].date === '2026-10-28', 'デモ：きのうまでの45日ぶん');
