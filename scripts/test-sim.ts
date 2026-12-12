// 水槽の生き物の動き・カメラ・のぞく判定の確認（npx tsx scripts/test-sim.ts）
// 数字は docs/SPEC.md 3.1 と見本 app.js の frame / camTarget / zoomIn から。
import { takeBloops, swayAt, addBubbles, camTransform, createSim, decidePeek, mouth, PEEK, pickDay, setScene, spriteKey, stepSim, tapAt, type Sim } from '../src/tank/sim';

const ok = (c: boolean, m: string) => {
  console.log(c ? 'OK:' : 'NG:', m);
  if (!c) process.exitCode = 1;
};
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps;
const run = (s: Sim, sec: number, dt = 1 / 60) => {
  for (let t = 0; t < sec - 1e-9; t += dt) stepSim(s, dt);
};
const make = (night = false, day: 'hidden' | 'out' = 'hidden', seed = 1) => {
  const s = createSim({ W: 393, H: 852, seed, reduce: false });
  setScene(s, { night, day });
  return s;
};

// 大きさ
{
  const s = make();
  ok(s.AW === 131 && near(s.s, 393 / 131) && s.AH === 284 && s.floorY === 182, '論理幅131・拡大率・高さ284・床182（393×852）');
  ok(s.parts.length === 42, '浮遊する粒は42個');
}

// 昼の状態：巣穴の中 70%・入り口で休む 30%
{
  let out = 0;
  const N = 20000;
  const r = { seed: 7 };
  for (let i = 0; i < N; i++) if (pickDay(r) === 'out') out++;
  ok(Math.abs(out / N - 0.3) < 0.015, `入り口で休むのは30%くらい（${((out / N) * 100).toFixed(1)}%）`);
}

// 巣穴の中：見えない（e=0）。3〜7秒ごとに巣穴から泡が1〜2個
{
  const s = make(false, 'hidden');
  ok(s.mode === 'peek' && s.e === 0 && s.alpha === 0, '巣穴の中では見えない');
  const times: number[] = [];
  let last = s.emitted;
  for (let i = 0; i < 60 * 40; i++) {
    stepSim(s, 1 / 60);
    if (s.emitted > last) times.push(s.T);
    last = s.emitted;
  }
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  ok(gaps.length >= 4 && gaps.every((g) => g >= 2.95 && g <= 7.05), `泡は3〜7秒ごと（${gaps.map((g) => g.toFixed(1)).join(', ')}）`);
  ok(s.bubbles.every((b) => b.x >= 82 && b.x <= 100), '泡は巣穴のあたりから（ゆらゆら横に揺れる分を含む）');
}

// 入り口で休む：はじめから見えている
{
  const s = make(false, 'out');
  stepSim(s, 1 / 60);
  ok(s.e === 1 && s.alpha > 0.99, '入り口で休んでいるときは顔が見えている');
}

// 呼吸：縦に ±2.8%（3.6秒）、足元が基準。歩くときは ±2%（3.2秒）
{
  const s = make(false, 'out');
  let mx = 0, mn = 2;
  for (let i = 0; i < 60 * 4; i++) {
    stepSim(s, 1 / 60);
    mx = Math.max(mx, s.sy);
    mn = Math.min(mn, s.sy);
  }
  ok(near(mx, 1.028, 0.001) && near(mn, 0.972, 0.001), `昼の呼吸は ±2.8%（${mn.toFixed(4)}〜${mx.toFixed(4)}）`);
  const w = make(true);
  mx = 0;
  mn = 2;
  for (let i = 0; i < 60 * 4; i++) {
    stepSim(w, 1 / 60);
    mx = Math.max(mx, w.sy);
    mn = Math.min(mn, w.sy);
  }
  ok(near(mx, 1.02, 0.001) && near(mn, 0.98, 0.001), '歩くときの呼吸は ±2%');
  const r = createSim({ W: 393, H: 852, seed: 1, reduce: true });
  setScene(r, { night: false, day: 'out' });
  run(r, 2);
  ok(r.sy === 1, '視差効果を減らす：呼吸を止める');
}

// まばたき：2.5〜7秒おきに0.16秒。えら：0.9秒おきに2コマ
{
  const s = make(false, 'out');
  const starts: number[] = [];
  let was = false, len = 0, maxLen = 0;
  const gpFlips: number[] = [];
  let gp = s.gp;
  for (let i = 0; i < 60 * 30; i++) {
    stepSim(s, 1 / 60);
    const b = s.blink > 0;
    if (b && !was) starts.push(s.T);
    len = b ? len + 1 / 60 : 0;
    maxLen = Math.max(maxLen, len);
    was = b;
    if (s.gp !== gp) gpFlips.push(s.T);
    gp = s.gp;
  }
  const gaps = starts.slice(1).map((t, i) => t - starts[i]);
  ok(gaps.length >= 3 && gaps.every((g) => g >= 2.5 && g <= 7.1), `まばたきは2.5〜7秒おき（${gaps.map((g) => g.toFixed(1)).join(', ')}）`);
  ok(maxLen <= 0.18, `まばたきは0.16秒くらい（${maxLen.toFixed(3)}）`);
  const fg = gpFlips.slice(1).map((t, i) => t - gpFlips[i]);
  ok(fg.every((g) => near(g, 0.9167, 0.02)), 'えらは0.9秒くらいおきに2コマ');
}

// 夜：横向きで左右に歩く。2.4px/秒、端で1.6秒止まって向きを変える
{
  const s = make(true);
  ok(s.mode === 'walk' && s.e === 1, '夜は川底を歩く');
  s.x = 20;
  s.dir = 1;
  s.pause = 0;
  s.noRandomPause = true;
  run(s, 1);
  ok(near(s.x, 22.4, 0.05), `1秒で2.4px進む（${s.x.toFixed(2)}）`);
  s.x = s.AW - 56.01;
  run(s, 0.1);
  ok(s.dir === -1 && s.pause > 1.4, '右の端で止まって左を向く');
  const x0 = s.x;
  run(s, 1.4);
  ok(near(s.x, x0, 1e-9), '止まっている間は進まない');
  run(s, 0.4);
  ok(s.x < x0, '1.6秒たつとまた歩き出す');
  // ときどき 1.2〜3.2秒止まる
  const r = make(true, 'hidden', 3);
  let pauses = 0, prev = 0;
  for (let i = 0; i < 60 * 600; i++) {
    stepSim(r, 1 / 60);
    if (r.pause > prev + 0.5 && r.pause <= 3.2 && r.pause >= 1.2 - 1 / 60) pauses++;
    prev = r.pause;
  }
  ok(pauses >= 15, `ときどき止まる（10分で${pauses}回）`);
}

// のぞく：ズーム1.6、注目点を画面の(横中央, 高さ48%)へ、毎秒の追従率3.4、端で止める
{
  const s = make(false, 'hidden');
  s.zoom = true;
  s.cam.fx = 90 * s.s;
  s.cam.fy = (s.floorY - 10) * s.s;
  run(s, 1);
  const want = 1 + 0.6 * (1 - Math.exp(-3.4));
  ok(near(s.cam.z, want, 0.01), `1秒でズームが ${want.toFixed(3)} くらい（${s.cam.z.toFixed(3)}）`);
  run(s, 4);
  const c = camTransform(s);
  ok(near(c.z, 1.6, 0.001), 'ズーム率は1.6');
  const fx = c.tx + c.z * 90 * s.s, fy = c.ty + c.z * (s.floorY - 10) * s.s;
  ok(near(fy, 852 * 0.48, 0.5), `巣穴が画面の高さ48%に来る（${fy.toFixed(1)}）`);
  ok(c.tx <= 0 && c.tx >= 393 - 393 * 1.6, '横は水槽の外が見えないように止まる');
  ok(near(fx, 393 / 2, 0.5), `巣穴が画面の横中央に来る（${fx.toFixed(1)}）`);
  s.zoom = false;
  run(s, 5);
  ok(camTransform(s).z === 1, 'もどるとズームが1に戻る');
  const r = createSim({ W: 393, H: 852, seed: 1, reduce: true });
  setScene(r, { night: false, day: 'hidden' });
  r.zoom = true;
  stepSim(r, 1 / 60);
  ok(near(r.cam.z, 1.6, 1e-9), '視差効果を減らす：ズームはすぐ切り替える');
}

// 夜は歩く姿をカメラが追う
{
  const s = make(true);
  s.noRandomPause = true;
  s.zoom = true;
  s.x = 30;
  s.cam.fx = (s.x + 32) * s.s;
  s.cam.fy = (s.floorY - 4) * s.s;
  run(s, 3);
  ok(near(s.cam.fx, (s.x + 32) * s.s, 6), '夜はカメラが生き物の中心を追う');
}

// 顔を出す：下から10px持ち上がりながら、1.2秒くらいでふわっと
{
  const s = make(false, 'hidden');
  const ty0 = (() => {
    stepSim(s, 1 / 60);
    return s.ty;
  })();
  s.et = 1;
  run(s, 1.2);
  ok(s.e > 0.9 && s.e < 1, `1.2秒で9割以上出る（${s.e.toFixed(3)}）`);
  ok(near(ty0 - s.ty, 10 * s.s * s.e, 0.5), '下から持ち上がる（最大10px）');
}

// のぞいたときの判定：80%で顔を出す、20%は出てこない
{
  const r = { seed: 11 };
  let shy = 0;
  const N = 20000;
  for (let i = 0; i < N; i++) if (decidePeek(r, null, 0) === 'shy') shy++;
  ok(Math.abs(shy / N - 0.2) < 0.015, `出てこないのは20%くらい（${((shy / N) * 100).toFixed(1)}%）`);
  ok(PEEK.emergeAfter === 1.0 && PEEK.shyBubbles === 5 && PEEK.shyEvery === 0.9 && PEEK.backDelay === 0.65, 'のぞく時間の決まり（1.0秒後・泡5回0.9秒おき・もどる0.65秒）');
  ok(PEEK.stickyShyMin === 10, '一度出てこなかったら10分は出てこない（12/12 オーナー決定）');
  ok(decidePeek({ seed: 1 }, 1000, 1000 + 9 * 60) === 'shy', '出てこなかった9分後にのぞいても、また出てこない');
  let after = 0;
  const r2 = { seed: 5 };
  for (let i = 0; i < 2000; i++) if (decidePeek(r2, 1000, 1000 + 11 * 60) === 'emerge') after++;
  ok(after / 2000 > 0.75, `11分たてば、また8割くらいで出てくる（${((after / 2000) * 100).toFixed(1)}%）`);
  ok(decidePeek({ seed: 1 }, null, 0, { ...PEEK, stickyShyMin: 0 }) !== undefined, '定数を0にすると毎回抽選にもどせる');
}

// 口の位置・泡・タップ
{
  const s = make(false, 'out');
  stepSim(s, 1 / 60);
  ok(mouth(s).join() === `90,${s.floorY - 4}`, '顔を出しているときの口は巣穴の入り口');
  addBubbles(s, 90, 100, 4);
  ok(s.bubbles.length >= 4, '泡を足せる');
  const b = s.bubbles[s.bubbles.length - 1];
  ok(b.vy >= 7 && b.vy <= 12, '泡は毎秒7〜12pxで上がる');
  run(s, 30);
  ok(s.bubbles.every((x) => x.y >= 3), '水面に着いた泡は消える');
  // タップ：顔（画面の座標）
  const cx = 90 * s.s, cy = (s.floorY - 6) * s.s;
  ok(tapAt(s, cx, cy) === 'creature', '顔をタップできる');
  const h = make(false, 'hidden');
  stepSim(h, 1 / 60);
  ok(tapAt(h, 90 * h.s, (h.floorY - 13) * h.s) === 'burrow', '巣穴の中のとき、巣穴をタップするとのぞける');
  ok(tapAt(h, 10, 10) === null, '関係ないところは何もしない');
  // 顔のまわりの空いたところ（絵の左上のすみ）は顔ではない → 入り口で休んでいるときは巣穴をのぞく
  const o2 = make(false, 'out');
  stepSim(o2, 1 / 60);
  ok(tapAt(o2, (o2.tx / o2.s + 2) * o2.s, (o2.ty / o2.s + 6) * o2.s) !== 'creature', '顔のまわりの空いたところは顔のタップにならない');
  ok(tapAt(o2, 90 * o2.s, (o2.floorY - 13) * o2.s) === 'burrow', '入り口で休んでいるとき、巣穴（顔の上）をタップすると近くで見る');
  const w = make(true);
  w.x = 40;
  stepSim(w, 1 / 60);
  ok(tapAt(w, (w.x + 32) * w.s, (w.floorY + 2) * w.s) === 'creature', '夜は歩いている生き物をタップできる');
  ok(mouth(w)[0] === w.x + (w.dir > 0 ? 52 : 12), '夜の口の位置は頭の先');
}

// 絵の描き直しが要るときだけ、絵の番号が変わる
{
  const s = make(false, 'out');
  stepSim(s, 1 / 60);
  const k0 = spriteKey(s);
  s.blink = 0.1;
  ok(spriteKey(s) !== k0, 'まばたきで絵が変わる');
  s.blink = 0;
  s.open = 0.3;
  ok(spriteKey(s) !== k0, '口を開けると絵が変わる');
  const w = make(true);
  w.phase = 1;
  const a = spriteKey(w);
  w.phase = 1.05;
  ok(spriteKey(w) === a, '少しの尾の動きでは描き直さない');
  w.phase = 1.2;
  ok(spriteKey(w) !== a, '尾が動いたら描き直す');
}

// 光の筋：26秒で片道、行ったり来たり（CSS の ease-in-out と同じ曲線）
{
  ok(near(swayAt(0), 0) && near(swayAt(13), 0.5, 1e-4) && near(swayAt(26), 1, 1e-6) && near(swayAt(39), 0.5, 1e-4) && near(swayAt(52), 0, 1e-6), '0秒→13秒→26秒→39秒→52秒で 0→半分→端→半分→0');
  ok(near(swayAt(6.5), 0.1291, 0.002), `ease-in-out の曲線（4分の1の時間で ${swayAt(6.5).toFixed(4)}）`);
  let mono = true;
  for (let t = 0; t < 26; t += 0.5) if (swayAt(t + 0.5) < swayAt(t)) mono = false;
  ok(mono, '片道の間はなめらかに一方向');
}

// ポコッ（音）：泡が出たら鳴らす数を数える。生き物が見えているときは 3〜9秒に一度、小さく鳴らす
{
  const s = make(false, 'out');
  s.pendingBloops = 0;
  addBubbles(s, 90, 100, 3);
  ok(s.pendingBloops === 3, '泡3つで、ポコッを3つ鳴らす予定になる');
  const times: number[] = [];
  let last = s.quietBloops;
  for (let i = 0; i < 60 * 60; i++) {
    stepSim(s, 1 / 60);
    if (s.quietBloops > last) times.push(s.T);
    last = s.quietBloops;
  }
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  ok(gaps.length >= 6 && gaps.every((g) => g >= 2.95 && g <= 9.05), `見えているときは 3〜9秒に一度（${gaps.map((g) => g.toFixed(1)).join(', ')}）`);
  const h = make(false, 'hidden');
  for (let i = 0; i < 60 * 30; i++) stepSim(h, 1 / 60);
  ok(h.quietBloops === 0, '巣穴の中で見えないときは、小さなポコッは鳴らさない');
}
{
  const s = make(false, 'out');
  addBubbles(s, 90, 100, 2);
  const n0 = s.pendingBloops;
  ok(takeBloops(s) === n0 && s.pendingBloops === 0, '鳴らす予定のポコッを受けとると 0 に戻る');
}
