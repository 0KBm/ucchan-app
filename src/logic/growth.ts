// 育ち方：経験値はからだから入り、減らない（アイデア帳3章）。数字は仮で、ここの定数で調整する。
import type { DayRecord, Stage } from '../model';
import { relaxMinOf } from './day';

// 1日に入る経験値（それぞれ上限つき。無理をしても速くならない）
export const XP_RULES = {
  sleepPerH: 10,
  sleepMaxH: 9,
  daylightPerMin: 0.5,
  daylightMaxMin: 60,
  stepsPer1000: 5,
  stepsMax: 15000,
  relaxPerMin: 3,
  relaxMaxMin: 30,
  water: 3,
  waterMax: 6,
};

export function dayXp(r: DayRecord): number {
  const R = XP_RULES;
  const xp =
    Math.min(r.sleepH ?? 0, R.sleepMaxH) * R.sleepPerH +
    Math.min(r.daylightMin ?? 0, R.daylightMaxMin) * R.daylightPerMin +
    (Math.min(r.steps ?? 0, R.stepsMax) / 1000) * R.stepsPer1000 +
    Math.min(relaxMinOf(r), R.relaxMaxMin) * R.relaxPerMin +
    Math.min(r.water.length, R.waterMax) * R.water;
  return Math.round(xp);
}

// レベル L から L+1 に上がるのに要る経験値
export const needFor = (level: number) => 100 + 30 * (level - 1);

// 段階が変わるレベル（12/12 オーナー決定：ゆっくり育つ。1日90前後なら、子どもまで約1か月・おとなまで約6か月・ぬしまで約1年9か月）
export const STAGE_FROM: Record<Stage, number> = { larva: 1, juvenile: 12, adult: 31, nushi: 60 };
export const STAGE_NAME: Record<Stage, string> = {
  larva: 'えらのある子ども',
  juvenile: '子ども',
  adult: 'おとな',
  nushi: '巣穴のぬし',
};
// 次の段階までの言葉（子どもはまだ小さなえらがあり、おとなで消える：見本 tank.js の LOOK）
// 名前カードで1行に収まる長さにしてある（全角15文字くらいまで）
const NEXT_WORD: Record<Stage, string | null> = {
  larva: 'えらが縮むまで',
  juvenile: 'えらが消えるまで',
  adult: 'ぬしになるまで',
  nushi: null,
};
const ORDER: Stage[] = ['larva', 'juvenile', 'adult', 'nushi'];

export const stageOf = (level: number): Stage => [...ORDER].reverse().find((s) => level >= STAGE_FROM[s]) ?? 'larva';

// 経験値がたまった合計 → そのレベルになるのに要る合計
export const xpToReach = (level: number) => {
  let t = 0;
  for (let l = 1; l < level; l++) t += needFor(l);
  return t;
};

export type Growth = {
  level: number;
  stage: Stage;
  stageName: string;
  progress: number; // 次のレベルまでの 0〜1
  nextStage: string | null; // 例：'えらが縮むまで あと24日くらい'
};

// xpPerDay：ここ最近の1日あたりの経験値（次の段階までの日数の目安に使う）
export function growthOf(xp: number, xpPerDay: number): Growth {
  let level = 1;
  while (xp >= xpToReach(level + 1)) level++;
  const stage = stageOf(level);
  const base = xpToReach(level);
  const progress = Math.max(0, Math.min(1, (xp - base) / needFor(level)));
  const i = ORDER.indexOf(stage);
  const word = NEXT_WORD[stage];
  let nextStage: string | null = null;
  if (word && i < ORDER.length - 1) {
    const left = xpToReach(STAGE_FROM[ORDER[i + 1]]) - xp;
    const days = Math.max(1, Math.round(left / Math.max(1, xpPerDay)));
    nextStage = `${word} あと${days <= 60 ? `${days}日` : `${Math.round(days / 30)}か月`}くらい`;
  }
  return { level, stage, stageName: STAGE_NAME[stage], progress, nextStage };
}

// 最近 n 日の1日あたりの経験値
export const recentXpPerDay = (days: DayRecord[], n = 7) => {
  const last = days.slice(-n);
  return last.length ? last.reduce((a, d) => a + dayXp(d), 0) / last.length : 0;
};
