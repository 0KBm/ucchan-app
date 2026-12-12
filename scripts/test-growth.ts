// 育ち方の確認（npx tsx scripts/test-growth.ts）
import { dayXp, growthOf, needFor, recentXpPerDay, stageOf, xpToReach } from '../src/logic/growth';
import { demoDays } from '../src/demo';
import { emptyDay } from '../src/model';

const ok = (c: boolean, m: string) => {
  console.log(c ? 'OK:' : 'NG:', m);
  if (!c) process.exitCode = 1;
};

ok(needFor(1) === 100 && needFor(4) === 190, 'レベルごとの必要な経験値');
ok(xpToReach(1) === 0 && xpToReach(2) === 100 && xpToReach(4) === 390, 'レベルに届く合計');
ok(growthOf(0, 100).level === 1 && growthOf(99, 100).level === 1 && growthOf(100, 100).level === 2, 'レベルの境目');
ok(stageOf(11) === 'larva' && stageOf(12) === 'juvenile' && stageOf(30) === 'juvenile' && stageOf(31) === 'adult' && stageOf(60) === 'nushi', '段階の境目');
// ゆっくり育つ（1日90なら、子どもまで約1か月・おとなまで約6か月・ぬしまで約1年9か月）
const daysTo = (lv: number) => Math.round(xpToReach(lv) / 90);
console.log('日数', { 子ども: daysTo(12), おとな: daysTo(31), ぬし: daysTo(60) });
ok(daysTo(12) >= 25 && daysTo(12) <= 40, '子どもまで約1か月');
ok(daysTo(31) >= 160 && daysTo(31) <= 200, 'おとなまで約6か月');
ok(daysTo(60) >= 540, 'ぬしまで1年半以上');
ok(dayXp(emptyDay('x')) === 0, '何もない日は0');
ok(dayXp({ ...emptyDay('x'), sleepH: 20 }) === 90, '睡眠は9時間ぶんまで（たくさん寝ても速くならない）');
ok(dayXp({ ...emptyDay('x'), water: Array(10).fill({ at: '9:00', from: 'app' }) }) === 18, '水は6回ぶんまで');

// 見本の名前カード：Lv.4 えらのある子ども・バー64%（次の段階までの日数は、ゆっくり育つ決定で見本より長い）
const per = recentXpPerDay(demoDays(new Date(2026, 11, 12)));
const g = growthOf(512, per);
console.log(g, Math.round(per));
ok(g.level === 4 && g.stageName === 'えらのある子ども', '見本：Lv.4 えらのある子ども');
ok(Math.round(g.progress * 100) === 64, '見本：経験値バー 64%');
ok(g.nextStage === 'えらが小さくなるまで あと24日くらい', 'デモ：えらが小さくなるまで あと24日くらい');
ok(growthOf(xpToReach(31), 90).nextStage === '巣穴のぬしになるまで あと15か月くらい', '60日をこえたら「か月」で言う');
ok(growthOf(xpToReach(60), 100).nextStage === null, 'ぬしになったら次の段階の言葉はない');
