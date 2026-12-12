// リラックスのセッションの進み方（見本 app.js の buildPhases・bFrame・endAct と同じ計算）
import type { Act } from '../content/acts';

export type PhaseItem = { w: string; d: number; to: number; ramp: number; extra?: [string, string] | 'count'; at: number };
export type Phases = { list: PhaseItem[]; total: number };

// 段階の並び。決まった順番（seq）か、選んだ分数ぶん loop をくり返す（最後の段階は終わりまでやる）
export function buildPhases(a: Act, mins: number): Phases {
  const list: PhaseItem[] = [];
  let t = 0;
  const push = (p: NonNullable<Act['loop']>[number]) => {
    list.push({ w: p[0], d: p[1], to: p[2], ramp: p[3] || p[1], extra: p[4], at: t });
    t += p[1];
  };
  if (a.seq) a.seq.forEach(push);
  else if (a.loop) {
    const total = mins * 60;
    while (t < total - 0.01)
      for (const p of a.loop) {
        if (t >= total - 0.01) break;
        push(p);
      }
  }
  return { list, total: t };
}

export type Progress = { i: number; word: string; sub: string; e: number; left: number; done: boolean };

// t 秒のときの様子：言葉・補助（右/左、残り秒）・輪の大きさ e（0〜1）・残り秒
export function progressAt(ph: Phases, t: number): Progress {
  'worklet';
  const L = ph.list;
  let i = 0;
  while (i < L.length - 1 && t >= L[i + 1].at) i++;
  const p = L[i];
  const from = i > 0 ? L[i - 1].to : 0;
  const u = Math.min(1, Math.max(0, (t - p.at) / p.ramp)),
    ease = 0.5 - 0.5 * Math.cos(u * Math.PI);
  let e = from + (p.to - from) * ease,
    sub = '';
  if (Array.isArray(p.extra)) {
    const n = Math.floor(t - p.at);
    sub = p.extra[n % 2];
    e = p.to - 0.12 * (1 - Math.abs(Math.sin((t - p.at) * Math.PI)));
  } else if (p.extra === 'count') sub = String(Math.max(1, Math.ceil(p.at + p.d - t)));
  return { i, word: p.w, sub, e, left: Math.max(0, Math.ceil(ph.total - t)), done: t >= ph.total };
}

export const fmtLeft = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

// 輪と生き物のふくらみ（見本：輪 0.78〜1.10倍、生き物は縦+6%・横+2.5%）
export const RING = {
  size: 250,
  scale: (e: number) => {
    'worklet';
    return 0.78 + 0.32 * e;
  },
  critY: (e: number) => {
    'worklet';
    return 1 + 0.06 * e;
  },
  critX: (e: number) => {
    'worklet';
    return 1 + 0.025 * e;
  },
};

export const MIN_RECORD_SEC = 30; // 途中でやめても30秒以上なら記録する

export function sessionResult(done: boolean, total: number, t: number): { record: boolean; min: number; toast: string | null } {
  const min = (done ? total : t) / 60;
  if (min * 60 < MIN_RECORD_SEC) return { record: false, min, toast: null };
  return { record: true, min, toast: done ? 'おつかれさま。水槽にえさが届きました' : `${Math.round(min)}分ぶん記録しました` };
}
