// リラックスのセッションの進み方の確認（npx tsx scripts/test-session.ts）
// 見本 app.js の buildPhases・bFrame・endAct と同じ動きになるか。
import { ACTS } from '../src/content/acts';
import { RING, buildPhases, fmtLeft, progressAt, sessionResult } from '../src/logic/session';

const ok = (c: boolean, m: string) => {
  console.log(c ? 'OK:' : 'NG:', m);
  if (!c) process.exitCode = 1;
};
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps;

// ゆっくり呼吸 5分：すって4秒（輪が大きく）・はいて6秒（小さく）を30回
{
  const ph = buildPhases(ACTS.slow, 5);
  ok(ph.list.length === 60 && ph.total === 300, 'ゆっくり呼吸5分：すって・はいてを30回、ちょうど5分');
  const p0 = progressAt(ph, 0);
  ok(p0.word === 'すって' && near(p0.e, 0) && p0.left === 300, 'はじめは「すって」、輪はいちばん小さい、残り5:00');
  const p2 = progressAt(ph, 2);
  ok(near(p2.e, 0.5) && fmtLeft(p2.left) === '4:58', '2秒で輪は半分（なめらかな余弦の補間）、残り 4:58');
  ok(near(progressAt(ph, 4).e, 1) && progressAt(ph, 4.01).word === 'はいて', '4秒で輪がいちばん大きく、次は「はいて」');
  ok(near(progressAt(ph, 7).e, 0.5), 'はいての途中（3秒）で半分');
  ok(progressAt(ph, 300).done && !progressAt(ph, 299.9).done, '5分で終わる');
}

// ため息呼吸 3分：すって2.5（0.78まで）・もう少し すって1.2（1まで）・ゆっくり はいて6.5
{
  const ph = buildPhases(ACTS.sigh, 3);
  ok(ph.list[0].w === 'すって' && ph.list[1].w === 'もう少し すって' && ph.list[2].w === 'ゆっくり はいて', 'ため息呼吸の3つの段階');
  ok(near(progressAt(ph, 2.5).e, 0.78), '1回目のすうで 0.78 まで');
  ok(near(progressAt(ph, 3.7).e, 1), 'もう少しすって 1 まで');
  ok(near(ph.total % 10.2, 0) || ph.total >= 180, `最後の1回は終わりまで（${ph.total.toFixed(1)}秒）`);
}

// 立つ前の準備（約1分、決まった順番）：ひざ30（右/左）→立つ4→足を交差して ぎゅっ30（残り秒）→ゆるめる3
{
  const ph = buildPhases(ACTS.stand, 0);
  ok(ph.total === 67 && ph.list.map((p) => p.w).join('/') === 'ひざを交互に上げる/ゆっくり立ちます/足を交差して ぎゅっ/ゆるめて おしまい', '立つ前の準備は67秒、4つの段階');
  ok(progressAt(ph, 0.5).sub === '右' && progressAt(ph, 1.5).sub === '左' && progressAt(ph, 3.2).sub === '左', 'ひざは1秒ごとに 右/左（見本の写真：3秒すぎで「左」）');
  ok(fmtLeft(progressAt(ph, 3.2).left) === '1:04', '残り 1:04');
  const k = progressAt(ph, 10.5);
  ok(near(k.e, 0.85), 'ひざの段階は 0.85 を中心に小さく弾む（拍の真ん中で 0.85）');
  ok(near(progressAt(ph, 10).e, 0.85 - 0.12), '拍の変わり目で 0.12 しぼむ');
  ok(progressAt(ph, 34.2).sub === '30' && progressAt(ph, 63.5).sub === '1', 'ぎゅっの段階は残り秒を出す（30→1）');
}

// 力をぬく練習 3分・首と肩のストレッチ 2分（見本と同じ長さ）
ok(buildPhases(ACTS.pmr, 3).total === 180, '力をぬく練習3分は180秒');
ok(buildPhases(ACTS.neck, 2).total === 123, '首と肩のストレッチ2分は123秒（最後のストレッチまで）');
ok(buildPhases(ACTS.slow, 10).total === 600 && buildPhases(ACTS.slow, 3).total === 180, 'ゆっくり呼吸 3分・10分');

// 輪と生き物の大きさ
ok(near(RING.scale(0), 0.78) && near(RING.scale(1), 1.1), '輪は 0.78〜1.10 倍');
ok(near(RING.critY(1), 1.06) && near(RING.critX(1), 1.025), '生き物は縦+6%・横+2.5%');

// 終わったとき・途中でやめたとき
{
  const r = sessionResult(true, 300, 300);
  ok(r.record && near(r.min, 5) && r.toast === 'おつかれさま。水槽にえさが届きました', '最後までやると記録して「えさが届きました」');
  const s = sessionResult(false, 300, 200);
  ok(s.record && near(s.min, 200 / 60) && s.toast === '3分ぶん記録しました', '途中でやめても30秒以上なら記録（3分ぶん）');
  const t = sessionResult(false, 300, 20);
  ok(!t.record && t.toast === null, '30秒未満でやめたら記録しない');
}
