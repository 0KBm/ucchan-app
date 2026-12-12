// くわしくの計算の確認（npx tsx scripts/test-detail.ts）
import { makeForecast } from '../src/forecast';
import { demoDay, demoHealth, demoToday, demoWeather } from '../src/demo';
import { localDate } from '../src/dates';
import { DEMO_PRESSURE, didText, dayView, eventsOf, gaugesOf, monthGrid, pressureChart, tankTiles } from '../src/logic/detail';
import { emptyDay, type DayRecord } from '../src/model';

const ok = (c: boolean, m: string) => {
  console.log(c ? 'OK:' : 'NG:', m);
  if (!c) process.exitCode = 1;
};
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps;
const now = new Date(2026, 11, 12, 21, 0);
const today = localDate(now);
const f = makeForecast(demoHealth(now), demoWeather(), today);

// メーター4つ（見本 11：やや注意／あと4回／ふつう／いつも通り）
{
  const g = gaugesOf(f, 2);
  ok(g.map((x) => x.label).join() === '立ちくらみ,水,自律神経,鉄分', 'メーターは 立ちくらみ・水・自律神経・鉄分');
  ok(g[0].value === 'やや注意' && near(g[0].frac, 0.64) && g[0].color === '#ffb340', '立ちくらみ：やや注意（琥珀）');
  ok(g[1].value === 'あと4回' && near(g[1].frac, 2 / 6) && g[1].color === '#7fb8ff', '水：今日飲んだ回数 ÷ 6、あと4回');
  ok(gaugesOf(f, 6)[1].value === '達成' && gaugesOf(f, 7)[1].frac === 1, '水：6回で達成');
  ok(g[2].value === 'ふつう' && near(g[2].frac, 0.5) && g[2].color === '#4cd27a', '自律神経：ふつう（緑）');
  ok(g[3].value === 'いつも通り' && g[3].color === '#9aa6b0' && g[3].textColor === '#eef2f5', '鉄分：いつも通り（灰の輪、白い文字）');
}

// 気圧のグラフ（見本の24時間の値で、見本と同じ位置になる）
{
  const c = pressureChart(DEMO_PRESSURE, 21);
  ok(near(c.lo, 1006.5, 1e-9) && near(c.range, 8.5, 1e-9), '縦の目盛り：見本と同じ 1006.5〜1015 hPa');
  ok(near(c.points[0][0], 10) && near(c.points[24][0], 310) && near(c.points[0][1], 76 - ((1014.2 - 1006.5) / 8.5) * 58, 1e-6), '線の位置が見本の式と同じ');
  ok(c.change === '−6 hPa', `変化量：−6 hPa（${c.change}）`);
  ok(!!c.band && c.band.from === 4 && c.band.to === 8 && c.band.label === '朝 気圧↓', `いちばん下がる4時間に琥珀色の帯「朝 気圧↓」（${c.band?.from}〜${c.band?.to}時）`);
  ok(near(c.now.x, 10 + (21 / 24) * 300) && near(c.now.y, c.points[21][1]), '今の時刻の縦線と点');
  const flat = pressureChart(Array(25).fill(1013), 9);
  ok(flat.band === null && flat.change === '±0 hPa', '気圧が変わらない日は帯なし・±0 hPa');
}

// カレンダー：2026年12月は火曜はじまり、31日
{
  const g = monthGrid(2026, 11);
  ok(g.blanks === 2 && g.days === 31, '12月：はじめに空きが2つ（火曜から）、31日まで');
  ok(monthGrid(2026, 10).blanks === 0 && monthGrid(2026, 10).days === 30, '11月：日曜から、30日まで');
}

// 日の式：体調＋やったこと＝色（見本：12月12日 ふつう／睡眠 6時間20分 ＋ すこし／外の光 38分 ＝ 黄）
{
  const v = dayView(demoToday(now), { cond: 0, why: '睡眠 6時間20分' });
  ok(v.cond === 0 && v.why === '睡眠 6時間20分' && v.care === 1 && v.did === '外の光 38分' && v.color === 'yellow', 'きょう：ふつう＋すこし（外の光 38分）＝黄');
  const d4 = dayView(demoDay(new Date(2026, 11, 4)));
  ok(d4.cond === 0 && d4.care === 2 && d4.color === 'green' && d4.did === 'ゆっくり呼吸 5分', '12月4日：ふつう＋たくさん（ゆっくり呼吸 5分）＝緑（見本 12）');
  const r: DayRecord = { ...emptyDay('x'), relax: [{ act: 'neck', music: 'none', from: '9:00', to: '9:03', min: 3 }, { act: 'slow', music: 'water', from: '22:00', to: '22:05', min: 5 }], water: Array(6).fill({ at: '9:00', from: 'app' }), daylightMin: 10 };
  ok(didText(r) === 'ストレッチ・ゆっくり呼吸 8分・水 6回', 'やったことの言葉：リラックスをまとめて・水');
  ok(didText(emptyDay('x')) === 'とくになし', '何もない日は「とくになし」');
}

// 水槽の中（見本：13℃ 藤沢の気温から／60% 飲んだ水から／すこし 開かなかった日から／ふつう 睡眠と自律神経から）
{
  const days = Array.from({ length: 8 }, (_, i) => demoDay(new Date(2026, 11, 4 + i)));
  const t = tankTiles({ tempMaxC: 10, place: '藤沢市' }, 2, days, 0);
  ok(t.map((x) => `${x.k}:${x.v}:${x.s}`).join('|') === '水温:13℃:藤沢の気温から|水の澄み:60%:飲んだ水から|苔:すこし:開かなかった日から|元気:ふつう:睡眠と自律神経から', '水槽の中の4つが見本と同じ');
  ok(tankTiles({ tempMaxC: 30, place: '那覇市' }, 7, days, 1)[0].v === '26℃' && tankTiles(null, 7, days, 1)[1].v === '100%', '水温は上限26℃、澄みは100%まで');
  ok(tankTiles(null, 0, days.map((d) => ({ ...d, opened: true })), -1).map((x) => x.v).slice(2).join() === 'なし,ねむそう', '毎日開いていれば苔なし・体調がよくない日は「ねむそう」');
}

// できごと（生き物のセリフにしない。アプリの言葉で、新しい順）
{
  const td = { ...demoToday(now), water: Array.from({ length: 4 }, (_, i) => ({ at: `${9 + i}:10`, from: 'app' as const })), relax: [{ act: 'slow' as const, music: 'water' as const, from: '15:20', to: '15:25', min: 5 }] };
  const yd = { ...demoDay(new Date(2026, 11, 11)), water: [{ at: '9:00', from: 'app' as const }], daylightMin: 40 };
  const ev = eventsOf([yd, td], today);
  ok(ev[0].when === 'きょう 15:20' && ev[0].text === 'ゆっくり呼吸を一緒にした', 'いちばん新しいのは、きょうのリラックス');
  ok(ev.some((e) => e.when === 'けさ 7:00' && e.text.startsWith('夜のさんぽから帰ってきた。')), '朝：夜のさんぽから帰ってきた');
  ok(ev.some((e) => e.when === 'きょう 12:10' && e.text === '水が澄んで、巣穴の入り口から顔を出していた'), '4回目の水で、水が澄んだ');
  ok(ev.some((e) => e.when === 'きのう' && e.text === '外の光がたっぷり。水草が少しのびた'), 'きのう：外の光がたっぷり');
  ok(ev.some((e) => e.when === 'きのう' && e.text === '水が少しにごった（水の回数が少なめ）'), 'きのう：水が少なめで、にごった');
  ok(ev.every((e) => !/[「」]/.test(e.text)), '生き物のセリフ（かぎかっこ）はない');
}
