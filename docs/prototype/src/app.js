{
const $ = (q) => document.querySelector(q);
const pad2 = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const S = { tod: 'auto', name: 'うっちゃん', drops: 2, kept: false, notif: 450, amb: true, music: 'water', relaxMin: 0, sess: [], wlog: [], day: '' };
try { Object.assign(S, JSON.parse(localStorage.getItem('ucchan-v2') || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem('ucchan-v2', JSON.stringify(S)); } catch (e) {} };
if (S.day !== dayKey(new Date())) { S.day = dayKey(new Date()); S.relaxMin = 0; S.sess = []; S.wlog = []; S.drops = 2; save(); }
const HASH = location.hash.slice(1);
const autoTod = () => { const h = new Date().getHours(); return h >= 5 && h < 10 ? 'morning' : h >= 10 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'evening' : 'night'; };
const tod = () => S.tod === 'auto' ? autoTod() : S.tod;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (t) => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowHM = () => { const d = new Date(); return `${d.getHours()}:${pad2(d.getMinutes())}`; };

let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }

// ================= sound (generated, no files) =================
let AC = null, master = null, amb = null, mus = null, bloopT = 0;
function ac() {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 1; master.connect(AC.destination); }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function loopNoise(kind, sec) {
  const sr = AC.sampleRate, n = Math.floor(sr * sec), F = Math.floor(sr * 0.25), d0 = new Float32Array(n + F);
  let last = 0;
  for (let i = 0; i < n + F; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d0[i] = last * 3.5; } else d0[i] = w * 0.4; }
  for (let j = 0; j < F; j++) d0[j] = d0[j] * (j / F) + d0[n + j] * (1 - j / F); // seamless loop
  const b = AC.createBuffer(1, n, sr); b.getChannelData(0).set(d0.subarray(0, n));
  const src = AC.createBufferSource(); src.buffer = b; src.loop = true; return src;
}
function lfo(target, rate, depth) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g).connect(target); o.start(); return o; }
// one sound bed = { out: GainNode, stop() }
function bed(kind, vol) {
  const out = AC.createGain(); out.gain.value = 0.0001; out.connect(master);
  const nodes = [];
  if (kind === 'water') {
    const n = loopNoise('brown', 6), f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 330; f.Q.value = 0.9;
    n.connect(f).connect(out); n.start(); nodes.push(n, lfo(f.frequency, 0.07, 120));
    const n2 = loopNoise('white', 4), f2 = AC.createBiquadFilter(), g2 = AC.createGain(); f2.type = 'bandpass'; f2.frequency.value = 180; f2.Q.value = 3; g2.gain.value = 0.35;
    n2.connect(f2).connect(g2).connect(out); n2.start(); nodes.push(n2, lfo(g2.gain, 0.11, 0.2));
  } else if (kind === 'river') {
    const n = loopNoise('brown', 6), f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100;
    n.connect(f).connect(out); n.start();
    const n2 = loopNoise('white', 4), f2 = AC.createBiquadFilter(), g2 = AC.createGain(); f2.type = 'bandpass'; f2.frequency.value = 2600; f2.Q.value = 0.8; g2.gain.value = 0.12;
    n2.connect(f2).connect(g2).connect(out); n2.start(); nodes.push(n, n2, lfo(g2.gain, 0.6, 0.06), lfo(f2.frequency, 0.23, 700));
  } else if (kind === 'rain') {
    const n = loopNoise('white', 4), f = AC.createBiquadFilter(), f2 = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900; f2.type = 'lowpass'; f2.frequency.value = 7000;
    n.connect(f).connect(f2).connect(out); n.start(); nodes.push(n, lfo(f2.frequency, 0.05, 1500));
  }
  out.gain.setTargetAtTime(vol, AC.currentTime, 0.6);
  return { out, kind, stop() { out.gain.setTargetAtTime(0.0001, AC.currentTime, 0.35); setTimeout(() => { nodes.forEach(x => { try { x.stop(); } catch (e) {} }); out.disconnect(); }, 1600); } };
}
function bloop(vol) {
  if (!AC || AC.state !== 'running') return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(), f0 = 240 + Math.random() * 380;
  o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 2.5, t + 0.09);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.06, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
  f.type = 'lowpass'; f.frequency.value = 1300; o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 0.22);
}
function ambOn() { if (!S.amb || amb || document.hidden) return; try { ac(); amb = bed('water', curTab === 'tank' ? 0.22 : 0.12); } catch (e) {} }
function ambOff() { if (amb) { amb.stop(); amb = null; } }
function ambLevel() { if (amb && AC) amb.out.gain.setTargetAtTime(mus ? 0.0001 : curTab === 'tank' ? 0.22 : 0.12, AC.currentTime, 0.5); }
function unlock() { if (S.amb && !amb && !mus) ambOn(); else if (AC && AC.state === 'suspended') AC.resume(); }
['pointerdown', 'touchend', 'click'].forEach(ev => document.addEventListener(ev, unlock, { passive: true }));

// ================= tank =================
const box = $('#tankbox'), world = $('#world'), bg = $('#bg'), sh = $('#shafts'), crit = $('#crit'), fx = $('#fx'), vt = $('#v-tank');
const AW = 131, FACE = { stage: 'larva', w: 42, h: 19 };
let s = 3, AH = 284, floorY = 182, W = 393, H = 852, dpr = Math.min(3, window.devicePixelRatio || 1), curTab = 'tank';
const CB = new PX.Buf(64, 34);
crit.width = 64; crit.height = 34;
const cctx = crit.getContext('2d'), fctx = fx.getContext('2d');
const night = () => tod() === 'night';
function opts() {
  const f = floorY;
  return { tod: tod(), floorY: f, seed: 21, noShafts: true, noParticles: true,
    rocks: [{ cx: 42, cy: f - 7, rx: 16, ry: 9, floor: f + 2 }, { cx: 94, cy: f - 30, rx: 52, ry: 36, floor: f + 2 }, { cx: 10, cy: f - 6, rx: 20, ry: 11, floor: f + 3 }],
    burrow: { cx: 90, cy: f - 13, rx: 26, ry: 18 } };
}
function put(canvas, buf) { canvas.width = buf.w; canvas.height = buf.h; canvas.getContext('2d').putImageData(new ImageData(buf.d, buf.w, buf.h), 0, 0); }
// creature state. day: 'hidden' (in the burrow) or 'out' (resting with its head out of the burrow)
const critState = { zoom: false, day: 'hidden', e: 0, et: 0, bubT: 2, mode: 'peek', blink: 0, nextBlink: 2.5, open: 0, gp: 0, gpT: 0, x: 8, dir: 1, step: 0, stepT: 0, pause: 0, phase: 0 };
let lastTod = '';
function pickDay() { critState.day = HASH === 'out' ? 'out' : HASH === 'hidden' || HASH === 'shy' || HASH === 'noshy' ? 'hidden' : Math.random() < 0.3 ? 'out' : 'hidden'; }
function layout() {
  W = box.clientWidth; H = box.clientHeight; if (!W || !H) return;
  s = W / AW; AH = Math.ceil(H / s); floorY = Math.round(AH * 0.64);
  const b = new PX.Buf(AW, AH); TK.drawTank(b, opts()); put(bg, b);
  bg.style.width = W + 'px'; bg.style.height = AH * s + 'px';
  const P = TK.TANK[tod()], SW = Math.round(AW * 1.35), sb = new PX.Buf(SW, AH);
  for (let y = 0; y < AH; y++) for (let x = 0; x < SW; x++) { const t = TK.vnoise((x + y * 0.42) * 0.09, 0.5, 32); if (t > 0.55) sb.set(x, y, P.shaft, P.shaftA * 2 * (t - 0.55) / 0.45 * 2.2 * Math.max(0, 1 - y / (AH * 1.05))); }
  put(sh, sb); sh.style.width = SW * s + 'px'; sh.style.height = AH * s + 'px';
  crit.style.width = 64 * s + 'px'; crit.style.height = 34 * s + 'px';
  fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr); fx.style.width = W + 'px'; fx.style.height = H + 'px';
  setMurk();
  if (tod() !== lastTod) {
    lastTod = tod(); critState.zoom = false; cam.z = 1; vt.classList.remove('zoom');
    critState.mode = night() ? 'walk' : 'peek';
    if (!night()) pickDay();
    critState.e = critState.et = night() || critState.day === 'out' ? 1 : 0;
  }
  renderCrit(true);
  vt.classList.toggle('night', night());
  const pb = $('#peekbtn'); pb.textContent = night() || critState.day === 'out' ? '近くで見る' : 'そっとのぞく';
  pb.style.left = ((night() ? W / 2 : 90 * s) - pb.offsetWidth / 2) + 'px'; pb.style.top = ((floorY - (night() ? 34 : critState.day === 'out' ? 22 : 31)) * s - 52) + 'px';
  applyCam();
  $('#todic').innerHTML = TODICON[tod()];
}
const TODICON = {
  morning: '<path d="M4 17h16M7 13a5 5 0 0 1 10 0" fill="none" stroke="#eef2f5" stroke-width="1.8" stroke-linecap="round"/><path d="M12 4v3M5 8l2 2M19 8l-2 2" stroke="#eef2f5" stroke-width="1.8" stroke-linecap="round"/>',
  day: '<circle cx="12" cy="12" r="4" fill="#eef2f5"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="#eef2f5" stroke-width="1.8" stroke-linecap="round"/>',
  evening: '<path d="M3 16h18M6 20h12M7 16a5 5 0 0 1 10 0" fill="none" stroke="#e6b86a" stroke-width="1.8" stroke-linecap="round"/>',
  night: '<path d="M15 3.5A8.5 8.5 0 1 0 20.5 15 7 7 0 0 1 15 3.5Z" fill="#eef2f5"/>',
};
function setMurk() { $('#murk').style.opacity = Math.max(0, Math.min(1, (4 - S.drops) / 4)); }
let lastKey = '';
function renderCrit(force) {
  const c = critState, n = night();
  const key = [c.mode, c.blink > 0, c.open > 0, c.gp, c.step, Math.round(c.phase * 4), c.dir, n].join();
  if (!force && key === lastKey) return; lastKey = key;
  CB.d.fill(0);
  if (c.mode === 'peek') TK.front(CB, Object.assign({ cx: 32, y: 28, night: n, sleep: c.blink > 0, open: c.open > 0, gp: c.gp }, FACE));
  else TK.side(CB, { stage: 'larva', x: 9, y: 22, pose: 'walk', step: c.step, phase: c.phase, face: c.dir, night: n, sleep: c.blink > 0 });
  cctx.putImageData(new ImageData(CB.d, 64, 34), 0, 0);
}
// particles & bubbles
const R = PX.rng(7);
const parts = Array.from({ length: 42 }, () => ({ x: R() * AW, y: 4 + R() * 170, v: 0.6 + R() * 1.4, p: R() * 6.28, a: 0.15 + R() * 0.3 }));
const bubbles = [];
function bubble(x, y, n, quiet) {
  for (let i = 0; i < n; i++) bubbles.push({ x: x + (R() - 0.5) * 4, y: y - i * 3, vy: 7 + R() * 5, p: R() * 6.28, big: R() < 0.4 });
  if (!quiet && amb && curTab === 'tank') for (let i = 0; i < Math.min(n, 3); i++) setTimeout(() => bloop(0.05 + Math.random() * 0.03), i * 110 + Math.random() * 60);
}
function mouth() { return critState.mode === 'peek' ? [90, floorY - 4] : [critState.x + (critState.dir > 0 ? 52 : 12), floorY + 2]; }

let t0 = performance.now(), T = 0, running = true;
function frame(now) {
  const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; T += dt;
  const c = critState;
  c.nextBlink -= dt; if (c.nextBlink <= 0) { c.blink = 0.16; c.nextBlink = 2.5 + R() * 4.5; }
  if (c.blink > 0) c.blink -= dt;
  if (c.open > 0) c.open -= dt;
  c.gpT += dt; if (c.gpT > 0.9) { c.gpT = 0; c.gp = 1 - c.gp; }
  let tx, ty, sy = 1;
  if (c.mode === 'peek') {
    c.e += (c.et - c.e) * Math.min(1, dt * 2.4);
    sy = 1 + 0.028 * Math.sin(T * 2 * Math.PI / 3.6);
    tx = (90 - 32) * s; ty = (floorY + 2 - 28 + (1 - c.e) * 10) * s;
    crit.style.opacity = Math.max(0, Math.min(1, c.e * 1.3 - 0.15)).toFixed(3);
    if (c.e < 0.3) { c.bubT -= dt; if (c.bubT <= 0) { c.bubT = 3 + R() * 4; bubble(88 + R() * 6, floorY - 17, 1 + (R() < 0.4 ? 1 : 0)); } }
  } else {
    crit.style.opacity = '1';
    if (c.pause > 0) c.pause -= dt;
    else {
      c.x += c.dir * 2.4 * dt; c.phase += dt * 2.2; c.stepT += dt; if (c.stepT > 0.42) { c.stepT = 0; c.step++; }
      if (c.x > AW - 56) { c.dir = -1; c.pause = 1.6; } if (c.x < -8) { c.dir = 1; c.pause = 1.6; }
      if (R() < dt * 0.06) c.pause = 1.2 + R() * 2;
    }
    sy = 1 + 0.02 * Math.sin(T * 2 * Math.PI / 3.2);
    tx = c.x * s; ty = (floorY + 8 - 22) * s;
  }
  // a quiet bloop now and then
  bloopT -= dt; if (bloopT <= 0) { bloopT = 3 + Math.random() * 6; if (amb && curTab === 'tank' && c.e > 0.5) bloop(0.035); }
  stepCam(dt);
  crit.style.transformOrigin = '50% 82%';
  crit.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scaleY(${sy.toFixed(4)})`;
  renderCrit(false);
  const P = TK.TANK[tod()], k = s * dpr;
  fctx.clearRect(0, 0, fx.width, fx.height);
  fctx.fillStyle = P.surfHi;
  for (let i = 0; i < 9; i++) { const x = ((i * 19 + T * (4 + i % 3)) % (AW + 10)) - 5; fctx.globalAlpha = 0.35 + 0.25 * Math.sin(T * 1.7 + i); fctx.fillRect(x * k, 1 * k, (3 + i % 3) * k, k); }
  for (const q of parts) {
    q.x += q.v * dt; q.y += Math.sin(T * 0.8 + q.p) * 0.04; if (q.x > AW + 2) { q.x = -2; q.y = 4 + R() * (floorY - 8); }
    fctx.globalAlpha = q.a * (0.7 + 0.3 * Math.sin(T * 2 + q.p)); fctx.fillRect(q.x * k, q.y * k, k, k);
  }
  fctx.fillStyle = '#eefcff';
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i]; b.y -= b.vy * dt; b.x += Math.sin(T * 5 + b.p) * 0.12; if (b.y < 3) { bubbles.splice(i, 1); continue; }
    fctx.globalAlpha = 0.85;
    if (b.big) { fctx.fillRect((b.x - 1) * k, b.y * k, k, k); fctx.fillRect((b.x + 1) * k, b.y * k, k, k); fctx.fillRect(b.x * k, (b.y - 1) * k, k, k); fctx.fillRect(b.x * k, (b.y + 1) * k, k, k); }
    else fctx.fillRect(b.x * k, b.y * k, k, k);
  }
  fctx.globalAlpha = 1;
  if (running && !reduce) requestAnimationFrame(frame);
}
function start() { if (running) return; running = true; t0 = performance.now(); requestAnimationFrame(frame); }
function stop() { running = false; }
crit.addEventListener('click', (ev) => {
  if (critState.mode === 'peek' && critState.e < 0.5) return;
  ev.stopPropagation();
  if (critState.mode === 'peek') {
    critState.open = 0.55; const [x, y] = mouth(); bubble(x, y - 4, 3);
    if (critState.zoom) $('#zoomcap').textContent = 'パクッ。水の揺れに反応しました'; else toast('パクッ');
  } else { critState.pause = 1.5; const [x, y] = mouth(); bubble(x, y - 8, 2); }
  if (reduce) { renderCrit(true); frame(performance.now()); }
});

// ---- going to look into the burrow ----
let capT, shyT;
const cam = { z: 1, fx: 0, fy: 0 };
function camTarget() {
  if (!critState.zoom) return null;
  return night() ? { z: 1.6, fx: (critState.x + 32) * s, fy: (floorY - 4) * s } : { z: 1.6, fx: 90 * s, fy: (floorY - 10) * s };
}
function applyCam() {
  const z = cam.z;
  if (z < 1.0005 && !critState.zoom) { cam.z = 1; world.style.transform = ''; return; }
  let tx = W / 2 - z * cam.fx, ty = H * 0.48 - z * cam.fy;
  tx = Math.min(0, Math.max(W - W * z, tx)); ty = Math.min(0, Math.max(H - AH * s * z, ty));
  world.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${z.toFixed(4)})`;
}
function stepCam(dt) {
  const tg = camTarget() || { z: 1, fx: cam.fx, fy: cam.fy }, k = reduce ? 1 : 1 - Math.exp(-dt * 3.4);
  cam.z += (tg.z - cam.z) * k; cam.fx += (tg.fx - cam.fx) * k; cam.fy += (tg.fy - cam.fy) * k;
  applyCam();
}
function zoomIn() {
  if (critState.zoom) return;
  critState.zoom = true; const tg = camTarget(); if (cam.z < 1.01) { cam.fx = tg.fx; cam.fy = tg.fy; }
  vt.classList.add('zoom'); clearTimeout(capT); clearInterval(shyT);
  if (reduce) stepCam(1);
  if (night()) { $('#zoomcap').textContent = `${S.name}は夜のさんぽ中`; return; }
  if (critState.day === 'out') { $('#zoomcap').textContent = `${S.name}は巣穴の入り口で休んでいます`; return; }
  $('#zoomcap').textContent = 'そっと近づいています…';
  const shy = HASH === 'shy' ? true : HASH === 'noshy' ? false : Math.random() < 0.2;
  capT = setTimeout(() => {
    if (shy) {
      $('#zoomcap').textContent = '奥で休んでいるみたい。泡だけ見えます';
      let n = 0; shyT = setInterval(() => { bubble(87 + Math.random() * 6, floorY - 15, 1 + (n % 2)); if (++n > 4) clearInterval(shyT); }, 900);
    } else { critState.et = 1; $('#zoomcap').textContent = `${S.name}が顔を出しました`; }
  }, 1000);
}
function zoomOut() {
  clearTimeout(capT); clearInterval(shyT);
  const was = !night() && critState.e > 0.5 && critState.day === 'hidden';
  if (!night() && critState.day === 'hidden') critState.et = 0;
  $('#zoomcap').textContent = was ? `${S.name}は巣穴にもどりました` : '';
  capT = setTimeout(() => { critState.zoom = false; vt.classList.remove('zoom'); if (reduce) stepCam(1); }, was ? 650 : 0);
}
$('#peekbtn').addEventListener('click', zoomIn);
$('#backbtn').addEventListener('click', zoomOut);
box.addEventListener('click', (ev) => {
  if (critState.zoom || night()) return;
  const r = box.getBoundingClientRect(), x = (ev.clientX - r.left) / s, y = (ev.clientY - r.top) / s;
  if (((x - 90) / 30) ** 2 + ((y - (floorY - 13)) / 22) ** 2 <= 1) zoomIn();
});

// water
const DROP = (f) => `<svg viewBox="0 0 10 13"><path d="M5 1C5 1 1.2 5.8 1.2 8.5A3.8 3.8 0 0 0 8.8 8.5C8.8 5.8 5 1 5 1Z" fill="${f ? '#7fb8ff' : 'none'}" stroke="#7fb8ff" stroke-width="1.4"/></svg>`;
function drawDrops() { $('#drops').innerHTML = Array.from({ length: 6 }, (_, i) => DROP(i < S.drops)).join(''); $('#wl').textContent = `今日の水 ${S.drops} / 6`; }
$('#drink').addEventListener('click', () => {
  if (S.drops >= 6) { toast('今日の分はもう十分です'); return; }
  S.drops++; S.wlog.push(nowHM()); save(); drawDrops(); setMurk();
  const [x, y] = mouth(); bubble(x, y - 6, 4);
  const d = $('#drops').children[S.drops - 1]; if (d) { d.style.transform = 'scale(1.35)'; setTimeout(() => d.style.transform = '', 260); }
  toast(S.drops >= 4 ? '水槽が澄みました' : '水を足しました');
});
$('#b-tod').addEventListener('click', () => { const order = ['morning', 'day', 'evening', 'night']; S.tod = order[(order.indexOf(tod()) + 1) % 4]; save(); layout(); drawSeg(); toast({ morning: '朝', day: '昼', evening: '夕方', night: '夜：うっちゃんが川底を歩きます' }[tod()].replace('うっちゃん', S.name)); });

// morning pickup
function pebbleBuf() { const b = TK.scene({ w: 26, h: 26, tod: 'day', floorY: 18, seed: 9, rocks: [] }); b.disc(13, 17, 6, '#2c3134'); b.disc(13, 16.5, 5, '#9aa3a2'); b.disc(12, 15, 3, '#b9c1bd'); b.set(10, 13, '#e8eeea'); b.set(11, 13, '#e8eeea'); return b; }
put($('#pickc'), pebbleBuf());
function showPick() { $('#pick').classList.toggle('gone', !!S.kept); $('#zb').style.display = S.kept ? 'flex' : 'none'; }
$('#keep').addEventListener('click', () => { S.kept = true; save(); showPick(); toast('図鑑にしまいました'); });

// sheets
function sheet(html) { $('#sheetc').innerHTML = html; $('#sheet').scrollTop = 0; $('#sheet').classList.add('on'); $('#scrim').classList.add('on'); }
function closeSheet() { $('#sheet').classList.remove('on'); $('#scrim').classList.remove('on'); }
$('#scrim').addEventListener('click', closeSheet);
const ITEMS = [['すべすべの小石', 'よく眠れた夜に、遠くの浅瀬で'], ['赤い木の葉', '秋に、外の光をたっぷり浴びた日'], ['サワガニのぬけがら', '雨の日に5000歩'], ['朝焼けの石', '日の出前に起きる'], ['夢見の羽', '7日続けて7時間ねる'], ['水草のかけら', '水を6回飲んだ日'], ['古い皮', 'レベルが上がった日'], ['ぬしのうろこ', 'ずっと先のおたのしみ']];
$('#b-zukan').addEventListener('click', () => {
  sheet(`<div style="font-size:22px;font-weight:300;margin-bottom:4px">図鑑</div><div style="font-size:13px;color:var(--sub);margin-bottom:14px">${esc(S.name)}が拾ってきたもの</div>
  <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px">${ITEMS.map(([n, c], i) => { const got = i === 0 && S.kept; return `<div style="text-align:center"><div class="card" style="aspect-ratio:1;border-radius:16px;display:flex;align-items:center;justify-content:center;overflow:hidden">${got ? '<canvas class="px zi" style="width:100%;height:100%"></canvas>' : '<span style="font-size:22px;color:#55626d">？</span>'}</div><div style="font-size:11.5px;margin-top:5px;line-height:1.35;color:${got ? '#eef2f5' : '#6f7d89'}">${got ? n : c}</div></div>`; }).join('')}</div>`);
  const zi = document.querySelector('.zi'); if (zi) put(zi, pebbleBuf());
});
$('#b-news').addEventListener('click', () => sheet(`<div style="font-size:22px;font-weight:300;margin-bottom:12px">できごと</div>
  ${[['けさ 6:40', '夜のさんぽから帰ってきた。よく眠れたので、遠くの浅瀬まで歩いた'], ['きのう 22:50', 'いつもより早くあくびをした'], ['きのう 15:20', '外の光がたっぷり。水草が少しのびた'], ['きのう 9:10', '水が澄んで、巣穴の入り口から顔を出していた'], ['おととい', '水が少しにごった（水の回数が少なめ）']].map(([a, b]) => `<div style="display:flex;gap:12px;padding:11px 0;border-top:.5px solid var(--line)"><div style="width:86px;flex:none;color:var(--sub);font-size:13px;font-variant-numeric:tabular-nums">${a}</div><div style="font-size:14.5px;line-height:1.5">${b}</div></div>`).join('')}`));

// ================= relax =================
const ACTS = {
  slow: { name: 'ゆっくり呼吸', sub: '1分に6回。すう4秒・はく6秒', ev: 3, mins: [3, 5, 10], def: 5, sleep: true,
    how: '鼻から4秒でゆっくりすって、6秒かけてはきます。輪っかと{N}のふくらみに合わせるだけで大丈夫。',
    paper: '223本の研究をまとめた分析で、ゆっくり呼吸をしている間もその後も、副交感神経のはたらきを表す心拍変動が上がっていました。',
    cite: 'Laborde et al., 2022, Neuroscience & Biobehavioral Reviews',
    loop: [['すって', 4, 1], ['はいて', 6, 0]], thumb: ['night', { mode: 'peek', cx: 13, y: 22, w: 20, h: 9, sleep: true }] },
  sigh: { name: 'ため息呼吸', sub: '2回すって、長くはく', ev: 2, mins: [1, 3, 5], def: 5, sleep: true,
    how: '鼻から大きくすって、もう一度少しだけすい足します。そのあと口からゆっくり、長くはききります。',
    paper: '毎日5分の比較実験で、マインドフルネス瞑想よりも気分が上がり、ふだんの呼吸数も下がりました。',
    cite: 'Balban et al., 2023, Cell Reports Medicine',
    loop: [['すって', 2.5, 0.78], ['もう少し すって', 1.2, 1], ['ゆっくり はいて', 6.5, 0]], thumb: ['evening', { mode: 'peek', cx: 13, y: 22, w: 20, h: 9, sleep: true }] },
  stand: { name: '立つ前の準備', sub: '座ったまま、ひざを交互に上げる', ev: 2, fixed: '約1分', sleep: false,
    how: '立つ前に30秒、座ったままひざを交互に上げます。立ったら足を交差して、お尻と太ももに30秒ぎゅっと力を入れます。',
    paper: '立ちくらみがよく起きる人の実験で、立つ前に30秒ひざを上げても、立った後に足を交差して力を入れても、立ったときの血圧の下がり方と症状が小さくなりました。',
    cite: 'Sheikh et al., 2022, Heart Rhythm',
    seq: [['ひざを交互に上げる', 30, 0.85, 1, ['右', '左']], ['ゆっくり立ちます', 4, 0.5, 2], ['足を交差して ぎゅっ', 30, 1, 1.5, 'count'], ['ゆるめて おしまい', 3, 0, 2]], thumb: ['morning', { mode: 'peek', cx: 13, y: 22, w: 20, h: 9, open: true }] },
  pmr: { name: '力をぬく練習', sub: 'ぎゅっと力を入れて、ふっとぬく', ev: 1, mins: [3, 5], def: 3, sleep: true,
    how: '体の場所ごとに5秒ぎゅっと力を入れて、10秒かけてゆるめます。手 → 肩 → 顔 → お腹 → 足の順に。',
    paper: '心拍や血圧が下がったという報告はありますが、心拍変動が長く上がるかどうかはまだはっきりしていません。',
    cite: 'Groß & Kohlmann, 2021, IJERPH ほか',
    loop: [['両手を ぎゅっ', 5, 1, 1.2], ['ふっと ゆるめる', 10, 0], ['肩を すくめて ぎゅっ', 5, 1, 1.2], ['すとんと 落とす', 10, 0], ['顔を くしゃっ', 5, 1, 1.2], ['ふわっと ゆるめる', 10, 0], ['お腹に 力', 5, 1, 1.2], ['ふっと ぬく', 10, 0], ['足先を のばして ぎゅっ', 5, 1, 1.2], ['だらんと ゆるめる', 10, 0]], thumb: ['day', { mode: 'peek', cx: 13, y: 22, w: 20, h: 9, sleep: true }] },
  neck: { name: '首と肩のストレッチ', sub: '座ったままできる', ev: 1, mins: [2, 3], def: 2, sleep: false,
    how: '息は止めずに、気持ちいいところで止めます。痛いときはそこでやめてください。',
    paper: '体のかたい人の小さな研究で、ストレッチ中は心拍変動が一時的に下がり、終わったあとの休憩で上がりました。',
    cite: 'Farinatti et al., 2011, J Strength Cond Res',
    loop: [['首を右にたおす', 15, 1, 3], ['まんなかに もどす', 3, 0.4, 2], ['首を左にたおす', 15, 1, 3], ['まんなかに もどす', 3, 0.4, 2], ['肩をうしろに回す', 12, 0.8, 2], ['肩を すとんと落とす', 6, 0, 3]], thumb: ['morning', { mode: 'peek', cx: 13, y: 22, w: 20, h: 9 }] },
};
const MUSIC = [['water', '水の中', false], ['river', '川のせせらぎ', false], ['rain', '雨', false], ['none', '音なし', false], ['fire', 'たき火', true], ['bugs', '虫の声', true]];
function musicBuf(k) {
  if (k === 'water') return TK.scene({ w: 60, h: 41, tod: 'day', floorY: 33, seed: 50, rays: true, rocks: [{ cx: 44, cy: 28, rx: 20, ry: 12, floor: 34 }] });
  if (k === 'river') return TK.scene({ w: 60, h: 41, tod: 'morning', floorY: 33, seed: 47, rocks: [{ cx: 14, cy: 32, rx: 11, ry: 6, floor: 34 }, { cx: 46, cy: 30, rx: 14, ry: 8, floor: 34 }] });
  if (k === 'rain') return TK.scene({ w: 60, h: 41, tod: 'night', weather: 'rain', floorY: 33, seed: 48, rocks: [{ cx: 40, cy: 29, rx: 18, ry: 10, floor: 34 }] });
  if (k === 'none') return null;
  return SC.tile(k);
}
const thumbBuf = (a) => TK.scene({ w: 26, h: 26, tod: a.thumb[0], floorY: 21, seed: 44, rocks: [], creature: a.thumb[1] });
function relax() {
  $('#relaxwho').textContent = S.name + 'と一緒に';
  const late = tod() === 'night' || tod() === 'evening';
  const recs = [['stand', '1分 · 立ちくらみ予報の日に', () => TK.scene({ w: 120, h: 75, tod: 'morning', floorY: 52, seed: 41, rays: true, rocks: [{ cx: 100, cy: 42, rx: 28, ry: 17, floor: 53 }], creature: { mode: 'side', x: 26, y: 58, pose: 'up' } })],
    [late ? 'slow' : 'sigh', late ? '5分 · 寝る前に' : '5分 · 気分を切りかえたいときに', () => TK.scene({ w: 120, h: 75, tod: late ? 'night' : 'day', floorY: 52, seed: 42, rocks: [{ cx: 86, cy: 38, rx: 34, ry: 22, floor: 53 }], burrow: { cx: 82, cy: 46, rx: 19, ry: 13 }, creature: { mode: 'peek', cx: 82, y: 54, w: 32, h: 14, sleep: true } })]];
  $('#recs').innerHTML = recs.map(([k, d]) => `<button class="rec" data-a="${k}"><canvas class="px"></canvas><div class="cap"><b>${ACTS[k].name}</b><span>${d}</span></div></button>`).join('');
  [...$('#recs').children].forEach((el, i) => put(el.querySelector('canvas'), recs[i][2]()));
  const keys = Object.keys(ACTS);
  $('#acts').innerHTML = keys.map(k => { const a = ACTS[k]; return `<button class="it" data-a="${k}"><canvas class="px"></canvas><div><div class="t">${a.name}</div><div class="s">${a.sub}</div></div><div class="r">${a.fixed || a.def + '分'} ›</div></button>`; }).join('');
  [...$('#acts').children].forEach((el, i) => put(el.querySelector('canvas'), thumbBuf(ACTS[keys[i]])));
}
let pick = { key: '', min: 0 };
function openAct(k) {
  const a = ACTS[k]; pick = { key: k, min: a.def || 1 };
  sheet(`<div class="ash"><h2>${a.name}</h2>
    <p class="how">${esc(a.how.replace('{N}', S.name))}</p>
    <div class="paper">${a.paper}<small>${a.cite}</small></div>
    <div class="lab">時間</div>${a.fixed ? `<div class="chip2" style="display:inline-block;font-size:14px">${a.fixed}</div>` : `<div class="seg" id="amin">${a.mins.map(m => `<button data-min="${m}" class="${m === pick.min ? 'on' : ''}">${m}分</button>`).join('')}</div>`}
    <div class="lab">音楽</div><div class="mus" id="mus">${MUSIC.map(([mk, n, l]) => `<button class="mu ${mk === S.music ? 'on' : ''}" data-m="${mk}"><canvas class="px"></canvas><b>${n}</b>${l ? '<em>追加</em>' : ''}</button>`).join('')}</div>
    <p class="foot" style="margin:10px 2px 0">自然の音を聞くと、ストレスのあとの回復が早まったという研究があります（Alvarsson et al., 2010 ほか）。</p>
    <button class="pill go" id="ago">はじめる</button></div>`);
  [...$('#mus').children].forEach((el, i) => { const b = musicBuf(MUSIC[i][0]); const cv = el.querySelector('canvas'); if (b) put(cv, b); else cv.remove(); });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-a]'); if (a) { openAct(a.dataset.a); return; }
  const m = e.target.closest('[data-min]'); if (m) { pick.min = +m.dataset.min; document.querySelectorAll('#amin button').forEach(b => b.classList.toggle('on', b === m)); return; }
  const mu = e.target.closest('[data-m]');
  if (mu) {
    const k = mu.dataset.m; if (k === 'fire' || k === 'bugs') { toast('買い切りで追加できる音です'); return; }
    S.music = k; save(); document.querySelectorAll('.mu').forEach(b => b.classList.toggle('on', b === mu));
    previewMusic(k); return;
  }
  if (e.target.closest('#ago')) { closeSheet(); stopPreview(); runAct(pick.key, pick.min); }
});
let prevT, prevBed = null;
function previewMusic(k) {
  stopPreview(); if (k === 'none') return;
  try { ac(); if (amb) amb.out.gain.setTargetAtTime(0.0001, AC.currentTime, 0.3); prevBed = bed(k, 0.2); prevT = setTimeout(stopPreview, 3500); } catch (e) {}
}
function stopPreview() { clearTimeout(prevT); if (prevBed) { prevBed.stop(); prevBed = null; ambLevel(); } }
$('#scrim').addEventListener('click', stopPreview);

// ---- guided session ----
const BB = new PX.Buf(64, 34), bcrit = $('#bcrit');
let run = null;
function buildPhases(a, mins) {
  const list = []; let t = 0;
  const push = (p) => { list.push({ w: p[0], d: p[1], to: p[2], ramp: p[3] || p[1], extra: p[4], at: t }); t += p[1]; };
  if (a.seq) a.seq.forEach(push);
  else { const total = mins * 60; while (t < total - 0.01) for (const p of a.loop) { if (t >= total - 0.01) break; push(p); } }
  return { list, total: t };
}
function runAct(k, mins) {
  const a = ACTS[k], ph = buildPhases(a, mins);
  run = { k, a, ph, t: 0, i: 0, last: performance.now(), from: 0, startHM: nowHM() };
  BB.d.fill(0); TK.front(BB, Object.assign({ cx: 32, y: 28, night: true, sleep: a.sleep }, FACE)); put(bcrit, BB);
  const bw = Math.min(W, 420) * 0.6; bcrit.style.width = bw + 'px'; bcrit.style.height = bw * 34 / 64 + 'px';
  $('#bname').textContent = a.name; $('#breath').classList.add('on');
  try { if (S.music !== 'none') { ac(); mus = bed(S.music, 0.26); } ambLevel(); } catch (e) {}
  requestAnimationFrame(bFrame);
}
function bFrame(now) {
  if (!run) return;
  const dt = Math.min(0.05, (now - run.last) / 1000); run.last = now; run.t += dt;
  const L = run.ph.list;
  while (run.i < L.length - 1 && run.t >= L[run.i + 1].at) { run.from = L[run.i].to; run.i++; }
  const p = L[run.i], u = Math.min(1, (run.t - p.at) / p.ramp), ease = 0.5 - 0.5 * Math.cos(u * Math.PI);
  let e = run.from + (p.to - run.from) * ease, sub = '';
  if (Array.isArray(p.extra)) { const n = Math.floor(run.t - p.at); sub = p.extra[n % 2]; e = p.to - 0.12 * (1 - Math.abs(Math.sin((run.t - p.at) * Math.PI))); }
  else if (p.extra === 'count') sub = String(Math.max(1, Math.ceil(p.at + p.d - run.t)));
  $('#ring').style.transform = `scale(${(0.78 + 0.32 * e).toFixed(4)})`;
  bcrit.style.transform = `scaleY(${(1 + 0.06 * e).toFixed(4)}) scaleX(${(1 + 0.025 * e).toFixed(4)})`;
  $('#bword').textContent = p.w; $('#bsub').textContent = sub;
  const left = Math.max(0, Math.ceil(run.ph.total - run.t)); $('#btime').textContent = `${Math.floor(left / 60)}:${pad2(left % 60)}`;
  if (run.t >= run.ph.total) { endAct(true); return; }
  if (!reduce) requestAnimationFrame(bFrame);
}
function endAct(done) {
  if (!run) return;
  const r = run; run = null; $('#breath').classList.remove('on');
  if (mus) { mus.stop(); mus = null; } ambLevel();
  const min = done ? r.ph.total / 60 : r.t / 60;
  if (min >= 0.5) {
    S.relaxMin += min; S.sess.push({ name: r.a.name, music: (MUSIC.find(m => m[0] === S.music) || [0, ''])[1], from: r.startHM, to: nowHM(), min }); save();
    toast(done ? 'おつかれさま。水槽にえさが届きました' : `${Math.round(min)}分ぶん記録しました`);
  }
}
$('#bclose').addEventListener('click', () => endAct(false));

// ================= detail =================
const WK = '日月火水木金土';
const COL = { g: '#4cd27a', y: '#f2c94c', r: '#ff6b6b' };
const CONDN = { 1: 'いい', 0: 'ふつう', '-1': 'よくない' }, CAREN = { 2: 'たくさん', 1: 'すこし', 0: 'なし' };
const colorOf = (c, k) => { const v = c + k; return v >= 2 ? 'g' : v >= 0 ? 'y' : 'r'; };
const hm = (m) => `${Math.floor(m / 60)}:${pad2(Math.round(m % 60))}`;
const OUTSIDE = 38;
function todayCare() {
  const parts = [];
  if (S.relaxMin >= 0.5) parts.push(`リラックス ${Math.round(S.relaxMin)}分`);
  if (S.drops >= 5) parts.push(`水 ${S.drops}回`);
  parts.push(`外の光 ${OUTSIDE}分`);
  const k = S.relaxMin >= 5 ? 2 : (S.relaxMin >= 0.5 || S.drops >= 5 || OUTSIDE >= 30) ? 1 : 0;
  return { k, txt: parts.join('・') };
}
function dayData(d) {
  const t0d = new Date(); t0d.setHours(0, 0, 0, 0);
  if (d > t0d) return null;
  if (d.getTime() === t0d.getTime()) { const c = todayCare(); return { cond: 0, why: '睡眠 6時間20分', care: c.k, did: c.txt, today: true }; }
  const r = PX.rng(d.getDate() * 7 + (d.getMonth() + 1) * 977); r();
  const h1 = Math.floor(r() * 100), h2 = Math.floor(r() * 100);
  const cond = h1 < 32 ? -1 : h1 < 72 ? 0 : 1, care = h2 < 30 ? 0 : h2 < 62 ? 1 : 2;
  const why = cond < 0 ? ['睡眠 5時間台', '気圧が下がった', '心拍変動が低め'][h1 % 3] : cond > 0 ? ['よく眠れた', '心拍変動が高め'][h1 % 2] : ['いつも通り', '睡眠 6時間台'][h1 % 2];
  const did = care === 2 ? ['ゆっくり呼吸 5分', 'ため息呼吸 5分・水 6回', 'ストレッチと呼吸 8分'][h2 % 3] : care === 1 ? ['水 5回', '外の光 40分', 'ストレッチ 2分'][h2 % 3] : 'とくになし';
  return { cond, why, care, did };
}
let calOff = 0, calSel = null;
function calendar() {
  const now = new Date(), base = new Date(now.getFullYear(), now.getMonth() + calOff, 1);
  $('#calm').textContent = `${base.getMonth() + 1}月`;
  $('#calp').style.opacity = calOff <= -1 ? 0.3 : 1; $('#caln').style.opacity = calOff >= 0 ? 0.3 : 1;
  const n = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  let h = '<span></span>'.repeat(base.getDay());
  for (let i = 1; i <= n; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), i), dd = dayData(d), key = dayKey(d);
    if (!dd) { h += `<span class="day fut">${i}</span>`; continue; }
    const c = colorOf(dd.cond, dd.care);
    h += `<button class="day ${dd.today ? 'today' : ''} ${calSel === key ? 'sel' : ''}" data-day="${key}" style="background:${COL[c]}" aria-label="${d.getMonth() + 1}月${i}日">${i}${dd.care > 0 ? '<i></i>' : ''}</button>`;
  }
  $('#days').innerHTML = h;
  if (!calSel) calSel = dayKey(now);
  eq();
}
function eq() {
  const [y, m, d] = calSel.split('-').map(Number), dt = new Date(y, m - 1, d), dd = dayData(dt);
  if (!dd) { $('#eq').innerHTML = ''; return; }
  const c = colorOf(dd.cond, dd.care);
  $('#eq').innerHTML = `<div class="d">${m}月${d}日(${WK[dt.getDay()]})${dd.today ? ' · きょう' : ''}</div><div class="row3">
    <div class="chip2"><small>体調</small>${CONDN[dd.cond]}<em>${dd.why}</em></div><span class="op">＋</span>
    <div class="chip2"><small>やったこと</small>${CAREN[dd.care]}<em>${dd.did}</em></div><span class="op">＝</span>
    <span class="res" style="background:${COL[c]}"></span></div>`;
}
$('#days').addEventListener('click', (e) => { const b = e.target.closest('[data-day]'); if (!b) return; calSel = b.dataset.day; calendar(); });
$('#calp').addEventListener('click', () => { if (calOff > -1) { calOff--; calendar(); } });
$('#caln').addEventListener('click', () => { if (calOff < 0) { calOff++; calendar(); } });
$('#calq').addEventListener('click', () => {
  const rows = [[1, 'いい'], [0, 'ふつう'], [-1, 'よくない']];
  sheet(`<div style="font-size:22px;font-weight:300">色のきまり</div><div style="font-size:13.5px;color:var(--sub);margin-top:6px;line-height:1.6">その日の体調と、やったことの組み合わせで決まります。しんどい日にととのえたら、元気な日に何もしなかったのと同じ黄色。</div>
  <div class="mx"><span></span><span>たくさん</span><span>すこし</span><span>なし</span>${rows.map(([c, n]) => `<span style="text-align:left">体調 ${n}</span>${[2, 1, 0].map(k => `<i style="background:${COL[colorOf(c, k)]}"></i>`).join('')}`).join('')}</div>
  <p class="foot" style="margin-top:12px">やったこと：リラックスの時間、水、外の光など。<br>体調：睡眠、心拍変動、気圧などから。</p>`);
});
// forecast, drawn not written
const GI = {
  stand: '<circle cx="32" cy="22" r="3.2" fill="#ffb340"/><path d="M32 26v10M27 31l5-3 5 3M29 44l3-8 3 8" fill="none" stroke="#ffb340" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  drop: '<path d="M32 19s-7 8.5-7 13.3a7 7 0 0 0 14 0C39 27.5 32 19 32 19Z" fill="#7fb8ff"/>',
  heart: '<path d="M32 43s-10-6-10-12.5A5.5 5.5 0 0 1 32 27a5.5 5.5 0 0 1 10 3.5C42 37 32 43 32 43Z" fill="none" stroke="#4cd27a" stroke-width="2.2"/><path d="M24 33h5l2-3 3 6 2-3h4" fill="none" stroke="#4cd27a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  fe: '<text x="32" y="38" text-anchor="middle" font-size="14" font-weight="700" fill="#9aa6b0" font-family="-apple-system,sans-serif">Fe</text>',
};
function gauge(frac, color, icon) {
  const C = 2 * Math.PI * 24, L = 0.75 * C, v = Math.max(0.02, Math.min(1, frac)) * L;
  return `<svg viewBox="0 0 64 64"><g transform="rotate(135 32 32)"><circle cx="32" cy="32" r="24" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${L.toFixed(1)} ${C.toFixed(1)}"/><circle cx="32" cy="32" r="24" fill="none" stroke="${color}" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="${v.toFixed(1)} ${C.toFixed(1)}"/></g>${icon}</svg>`;
}
function forecast() {
  const G = [['立ちくらみ', 0.64, '#ffb340', 'やや注意', GI.stand], ['水', S.drops / 6, '#7fb8ff', S.drops >= 6 ? '達成' : `あと${6 - S.drops}回`, GI.drop], ['自律神経', 0.5, '#4cd27a', 'ふつう', GI.heart], ['鉄分', 0.5, '#9aa6b0', 'いつも通り', GI.fe]];
  $('#gauges').innerHTML = G.map(([k, f, c, v, ic]) => `<div class="gauge">${gauge(f, c, ic)}<div class="v" style="color:${c === '#9aa6b0' ? '#eef2f5' : c}">${v}</div><div class="k">${k}</div></div>`).join('');
  const P = [1014.2, 1014, 1013.7, 1013.3, 1012.7, 1011.8, 1010.6, 1009.4, 1008.5, 1008, 1007.8, 1007.9, 1008.1, 1008.4, 1008.7, 1009, 1009.3, 1009.5, 1009.7, 1009.9, 1010, 1010.1, 1010.2, 1010.3, 1010.3];
  const X = (h) => 10 + h / 24 * 300, Y = (p) => 76 - (p - 1006.5) / 8.5 * 58;
  const path = P.map((p, h) => `${h ? 'L' : 'M'}${X(h).toFixed(1)} ${Y(p).toFixed(1)}`).join('');
  const now = new Date(), nh = now.getHours() + now.getMinutes() / 60;
  $('#pchart').innerHTML = `<svg viewBox="0 0 320 100" role="img" aria-label="きょうの気圧。朝5時から9時に下がります">
    <rect x="${X(5)}" y="10" width="${X(9) - X(5)}" height="70" rx="6" fill="rgba(255,179,64,.13)"/>
    <text x="${(X(5) + X(9)) / 2}" y="24" text-anchor="middle" font-size="11" font-weight="700" fill="#ffb340" font-family="-apple-system,sans-serif">朝 気圧↓</text>
    ${[6, 12, 18].map(h => `<line x1="${X(h)}" x2="${X(h)}" y1="10" y2="80" stroke="rgba(255,255,255,.07)"/>`).join('')}
    <path d="${path}" fill="none" stroke="#c3ccd3" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    <line x1="${X(nh)}" x2="${X(nh)}" y1="10" y2="80" stroke="#fff" stroke-width="1.5"/><circle cx="${X(nh)}" cy="${Y(P[Math.min(24, Math.round(nh))])}" r="3.5" fill="#fff"/>
    <text x="10" y="8" font-size="11" font-weight="700" fill="#93a1ad" font-family="-apple-system,sans-serif">気圧</text><text x="310" y="8" text-anchor="end" font-size="11" font-weight="700" fill="#93a1ad" font-family="-apple-system,sans-serif">−6 hPa</text>
    ${[0, 6, 12, 18, 24].map(h => `<text x="${X(h)}" y="96" text-anchor="middle" font-size="11" fill="#6f7d89" font-family="-apple-system,sans-serif">${h}</text>`).join('')}</svg>`;
}
function detail() {
  const now = new Date();
  $('#dtitle').textContent = `${now.getMonth() + 1}月${now.getDate()}日(${WK[now.getDay()]})`;
  const toM = (t) => { const [a2, b2] = t.split(':').map(Number); return a2 * 60 + b2; };
  forecast(); calendar();
  const TG = [['水温', '13℃', '藤沢の気温から'], ['水の澄み', `${Math.min(100, 40 + S.drops * 10)}%`, '飲んだ水から'], ['苔', 'すこし', '開かなかった日から'], ['元気', 'ふつう', '睡眠と自律神経から']];
  $('#tankgrid').innerHTML = TG.map(([k, v, s2]) => `<div class="card fct"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s2}</div></div>`).join('');
  const L = [
    ...S.sess.map(x => [toM(x.from), '#4cd27a', `${x.name}${x.music && x.music !== '音なし' ? ' · ' + x.music : ''}`, `${x.from} – ${x.to} · iPhone`, hm(x.min)]),
    ...S.wlog.map(t => [toM(t), '#7fb8ff', '水 · アプリから', t, '1回']),
    [730, '#7fb8ff', '水 · ウィジェットから', '12:10', '1回'], [605, '#7fb8ff', '水 · ウィジェットから', '10:05', '1回'],
    [500, '#f0b860', '外に出た · 位置情報', '8:20 – 8:58', '0:38'], [40, '#a99cf2', 'ねむり · Apple Watch', '0:40 – 7:00', '6:20']].sort((a, b) => b[0] - a[0]);
  $('#log').innerHTML = L.map(([, c, t, s2, d]) => `<div class="logi"><span class="bar2" style="background:${c}"></span><div><div class="t">${esc(t)}</div><div class="s">${s2}</div></div><span class="d">${d}</span></div>`).join('');
}

// ================= settings =================
function drawSeg() { const o = [['auto', '自動'], ['morning', '朝'], ['day', '昼'], ['evening', '夕'], ['night', '夜']]; $('#seg').innerHTML = o.map(([k, n]) => `<button data-t="${k}" class="${S.tod === k ? 'on' : ''}">${n}</button>`).join(''); }
$('#seg').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; S.tod = b.dataset.t; save(); drawSeg(); layout(); relax(); });
document.querySelectorAll('.sw').forEach(sw => { if (sw.id !== 's-amb') sw.addEventListener('click', () => sw.classList.toggle('on')); });
$('#s-amb').classList.toggle('on', S.amb);
$('#s-amb').addEventListener('click', () => { S.amb = !S.amb; save(); $('#s-amb').classList.toggle('on', S.amb); if (S.amb) ambOn(); else ambOff(); });
const fmt = (m) => `${Math.floor(m / 60)}:${pad2(m % 60)}`;
function drawTime() { $('#t-v').textContent = fmt(S.notif); }
$('#t-dn').addEventListener('click', () => { S.notif = Math.max(300, S.notif - 15); save(); drawTime(); });
$('#t-up').addEventListener('click', () => { S.notif = Math.min(660, S.notif + 15); save(); drawTime(); });
function drawName() { $('#nm').textContent = S.name; $('#s-nm').textContent = S.name; }
$('#s-name').addEventListener('click', () => {
  sheet(`<div style="font-size:22px;font-weight:300;margin-bottom:12px">名前を変える</div><input id="nmin" maxlength="10" value="${esc(S.name)}" style="width:100%;font:inherit;font-size:18px;color:#eef2f5;background:rgba(255,255,255,.08);border:0;border-radius:14px;padding:12px 14px;outline:none"><div style="font-size:12.5px;color:var(--sub);margin:8px 2px 14px">10文字まで。いつでも変えられます。</div><button class="pill" id="nmok" style="width:100%">この名前にする</button>`);
  $('#nmok').addEventListener('click', () => { const v = $('#nmin').value.trim(); if (v) { S.name = v.slice(0, 10); save(); drawName(); relax(); } closeSheet(); });
});

// ================= tabs =================
const TABS = [['tank', 'いきもの', '<path d="M3 13c3-4.5 7-6 10.5-6S19.5 9 21 13c-1.5 4-4 6-7.5 6S6 17.5 3 13Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16.5" cy="11.5" r="1.2" fill="currentColor"/><path d="M6 13.5c2.5 1.2 5 1.4 8 .6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'],
  ['relax', 'リラックス', '<circle cx="12" cy="5.2" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 10.5c3 1.6 5 2.2 7.5 2.2s4.5-.6 7.5-2.2M12 12.7v4.6M7.5 22l4.5-4.7 4.5 4.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['detail', 'くわしく', '<path d="M5 20v-6M10 20V9M15 20v-8M20 20V5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'],
  ['set', '設定', '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>']];
$('#tabbar').innerHTML = TABS.map(([k, n, ic], i) => `<button class="tab ${i === 0 ? 'on' : ''}" data-tab="${k}"><svg viewBox="0 0 24 24">${ic}</svg>${n}</button>`).join('');
$('#tabbar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]'); if (!b) return; const k = b.dataset.tab;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t === b));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + k));
  closeSheet(); stopPreview(); curTab = k; ambLevel();
  if (k === 'tank') { layout(); start(); } else stop();
  if (k === 'detail') detail();
  if (k === 'relax') relax();
});

// ================= boot =================
drawDrops(); drawName(); drawTime(); drawSeg(); showPick(); relax(); detail();
layout();
running = false; start();
setTimeout(() => { if (!amb) toast('画面にふれると、水の中の音が流れます'); }, 900);
addEventListener('resize', () => { if ($('#v-tank').classList.contains('on')) layout(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stop(); if (AC) AC.suspend(); }
  else { if (AC) AC.resume(); if ($('#v-tank').classList.contains('on')) start(); }
});
window.__uc = { S, critState, ACTS, runAct, endAct, ac: () => AC };
}
