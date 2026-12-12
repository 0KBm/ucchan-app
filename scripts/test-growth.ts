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
ok(stageOf(8) === 'larva' && stageOf(9) === 'juvenile' && stageOf(20) === 'adult' && stageOf(35) === 'nushi', '段階の境目');
ok(dayXp(emptyDay('x')) === 0, '何もない日は0');
ok(dayXp({ ...emptyDay('x'), sleepH: 20 }) === 90, '睡眠は9時間ぶんまで（たくさん寝ても速くならない）');
ok(dayXp({ ...emptyDay('x'), water: Array(10).fill({ at: '9:00', from: 'app' }) }) === 18, '水は6回ぶんまで');

// 見本の名前カード：Lv.4 えらのある子ども・バー64%・えらが消えるまで あと12日くらい
const per = recentXpPerDay(demoDays(new Date(2026, 11, 12)));
const g = growthOf(512, per);
console.log(g, Math.round(per));
ok(g.level === 4 && g.stageName === 'えらのある子ども', '見本：Lv.4 えらのある子ども');
ok(Math.round(g.progress * 100) === 64, '見本：経験値バー 64%');
ok(g.nextStage === 'えらが消えるまで あと12日くらい', '見本：えらが消えるまで あと12日くらい');
ok(growthOf(xpToReach(35), 100).nextStage === null, 'ぬしになったら次の段階の言葉はない');
