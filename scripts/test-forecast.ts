// 予報ロジックの確認用（npx tsx scripts/test-forecast.ts）
import { makeForecast, notificationText, spreadTimes, baseline } from '../src/forecast';
import { demoHealth, demoWeather } from '../src/demo';
import { localDate } from '../src/dates';

const assert = (c: boolean, m: string) => { if (!c) { console.error('NG:', m); process.exitCode = 1; } else console.log('OK:', m); };
const now = new Date(2026, 11, 11, 7, 0);
const today = localDate(now);
const h = demoHealth(now), w = demoWeather();

const f = makeForecast(h, w, today);
console.log(JSON.stringify({ overall: f.overall, headline: f.headline, reasons: f.reasons, actions: f.actions, water: f.waterTimes }, null, 1));
for (const c of f.cards) console.log(`- ${c.title}: ${c.status} / ${c.label} / ${c.detail}`);
console.log(notificationText(f));

assert(f.cards.length === 4, 'カードは4枚');
assert(f.cards.find(c => c.key === 'autonomic')!.status === 'fair', 'デモ：自律神経は「ふつう」');
assert(f.cards.find(c => c.key === 'dizzy')!.status === 'fair', 'デモ：立ちくらみは「ふつう」（気圧-7hPa）');
assert(f.cards.find(c => c.key === 'water')!.status === 'fair', 'デモ：水分は5回で「ふつう」');
assert(f.overall === 'fair', 'デモ：全体は「少し気をつけたい日」');

// 良い日：気圧の変化なし、HRVいつも通り
const good = { ...h, hrv: h.hrv.map((d, i, a) => i === a.length - 1 ? { ...d, value: 46 } : d), restingHR: h.restingHR.map((d, i, a) => i === a.length - 1 ? { ...d, value: 60 } : d), sleepHours: h.sleepHours.map((d, i, a) => i === a.length - 1 ? { ...d, value: 7.2 } : d) };
const g = makeForecast(good, { ...w, pressureMinNext24hHpa: 1017, humidityMeanPct: 50 }, today);
assert(g.overall === 'good', '良い日は「いつも通りの日」');
assert(g.waterTimes.length === 4, '良い日の水分は4回');

// 悪い日：HRV大きく低下、睡眠5時間、気圧-8、暑い
const bad = { ...good, hrv: good.hrv.map((d, i, a) => i === a.length - 1 ? { ...d, value: 30 } : d), sleepHours: good.sleepHours.map((d, i, a) => i === a.length - 1 ? { ...d, value: 5 } : d) };
const b = makeForecast(bad, { ...w, pressureMinNext24hHpa: 1010, apparentMaxC: 33, tempMaxC: 31 }, today);
assert(b.overall === 'caution', '悪い日は「無理をしない日」');
assert(b.cards.find(c => c.key === 'dizzy')!.status === 'caution', '悪い日の立ちくらみは「注意」');
assert(b.waterTimes.length >= 7, '暑い日の水分は7回以上');

// データが少ないとき
const few = { ...h, hrv: h.hrv.slice(-3), restingHR: h.restingHR.slice(-3) };
const c = makeForecast(few, w, today);
assert(c.cards[0].status === 'collecting', '3日分だけなら自律神経は「準備中」');

// けさのデータが無いとき
const stale = { ...h, hrv: h.hrv.slice(0, -1) };
assert(makeForecast(stale, w, today).cards[0].status === 'collecting', 'けさのHRVが無ければ「準備中」');

// 鉄分：安静時心拍が上がり続けたら目安を出す
const rising = { ...h, restingHR: h.restingHR.map((d, i) => ({ ...d, value: i >= 28 ? 65 : 60 })) };
assert(makeForecast(rising, w, today).cards.find(c => c.key === 'iron')!.status === 'fair', '安静時心拍の上昇で鉄分カードが「検査を考える目安」');

assert(spreadTimes(4).join(',') === '9:00,12:45,16:15,20:00', '4回の時刻');
const bl = baseline([1, 2, 3, 4, 100]);
assert(bl.median === 3, '外れ値に強い中央値');
