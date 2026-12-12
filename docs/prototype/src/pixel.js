// pixel.js — small pixel-art engine for the うっちゃん mockups (all art is original, drawn in code)
(function () {
  let PX_mix;
  const HX = new Map();
  function rgb(c) {
    if (Array.isArray(c)) return c;
    let v = HX.get(c);
    if (!v) { const s = c.slice(1); v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; HX.set(c, v); }
    return v;
  }
  const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const th = (x, y) => (B4[((y % 4) + 4) % 4][((x % 4) + 4) % 4] + 0.5) / 16;
  PX_mix = (a,b,t)=>mix(a,b,t);
  function mix(a, b, t) { const A = rgb(a), B = rgb(b); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + (s || 0) * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }

  class Buf {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); this.clip = null; }
    ok(x, y) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
      if (this.clip) { const c = this.clip; if (typeof c === 'function') return c(x, y); if (x < c[0] || y < c[1] || x >= c[2] || y >= c[3]) return false; }
      return true;
    }
    set(x, y, c, a = 1) {
      x = Math.round(x); y = Math.round(y); if (!this.ok(x, y)) return;
      const i = (y * this.w + x) * 4, d = this.d, v = rgb(c);
      if (a >= 1) { d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255; return; }
      if (d[i + 3] === 0) { d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = Math.round(a * 255); return; }
      d[i] += (v[0] - d[i]) * a; d[i + 1] += (v[1] - d[i + 1]) * a; d[i + 2] += (v[2] - d[i + 2]) * a;
      d[i + 3] = Math.min(255, d[i + 3] + Math.round(a * (255 - d[i + 3])));
    }
    rect(x, y, w, h, c, a = 1) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c, a); }
    vgrad(x, y, w, h, stops, a = 1) {
      if (stops.length === 1) return this.rect(x, y, w, h, stops[0], a);
      const n = stops.length - 1;
      for (let j = 0; j < h; j++) {
        const f = (h <= 1 ? 0 : j / (h - 1)) * n, k = Math.min(n - 1, Math.floor(f)), fr = f - k;
        for (let i = 0; i < w; i++) this.set(x + i, y + j, fr > th(x + i, y + j) ? stops[k + 1] : stops[k], a);
      }
    }
    disc(cx, cy, r, c, a = 1, pred) {
      for (let j = Math.floor(cy - r - 1); j <= Math.ceil(cy + r + 1); j++)
        for (let i = Math.floor(cx - r - 1); i <= Math.ceil(cx + r + 1); i++)
          if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= r * r && (!pred || pred(i, j))) this.set(i, j, c, a);
    }
    canvas(scale) {
      const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
      cv.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0);
      cv.className = 'px';
      if (scale) { cv.style.width = this.w * scale + 'px'; cv.style.height = this.h * scale + 'px'; }
      return cv;
    }
  }

  // ---------- palettes by time of day ----------
  const TOD = {
    morning: { sky: ['#8fc3e6', '#bcdcec', '#f3d9b6', '#f6c38f'], sea: ['#6fa5c2', '#93bfd1'], wall: '#f1e3cd', wallD: '#e0ccb0',
      wood: '#9a6744', woodD: '#6b4430', woodL: '#bd895d', hill: '#7d9a86', curtain: '#f6ecdc', curtainD: '#e4d4bb',
      water: ['#a6e6da', '#6cc4ba', '#3f98a2'], glass: '#5b8f95', sand: ['#ddc597', '#d0b480', '#c2a26d'], cloud: '#fff4e6', light: 0.12 },
    day: { sky: ['#6fb8ea', '#9fd0f1', '#cfeaf8'], sea: ['#4b98c8', '#79b9da'], wall: '#f3eadb', wallD: '#e2d5bd',
      wood: '#9a6744', woodD: '#6b4430', woodL: '#bf8a5e', hill: '#6c9a78', curtain: '#f8f1e4', curtainD: '#e6d9c2',
      water: ['#a2e8dc', '#5fc0b6', '#2d8f9c'], glass: '#568c93', sand: ['#e0c899', '#d2b682', '#c3a36e'], cloud: '#ffffff', light: 0.16 },
    evening: { sky: ['#3a3a6c', '#764e7c', '#cf6f78', '#f2a25e'], sea: ['#6a5a86', '#a8737c'], wall: '#e2c3ac', wallD: '#c9a58e',
      wood: '#8a5a3c', woodD: '#5b3a29', woodL: '#a8744f', hill: '#5a4d6c', curtain: '#efd2bd', curtainD: '#d6b39c',
      water: ['#b1cfc8', '#76a3a8', '#43708a'], glass: '#5d6f86', sand: ['#d2b08c', '#c09a7a', '#a8866c'], cloud: '#f1b39d', light: 0.06 },
    night: { sky: ['#0f1329', '#192043', '#27305e'], sea: ['#1a2848', '#26365c'], wall: '#3a3452', wallD: '#2b2640',
      wood: '#54403e', woodD: '#35282b', woodL: '#6d5450', hill: '#1c2240', curtain: '#5c5376', curtainD: '#4a4262',
      water: ['#5a93a6', '#33708a', '#1e4b6c'], glass: '#33536a', sand: ['#7d7b86', '#6c6a78', '#5a596a'], cloud: '#323a6a', light: 0, moon: '#f4efd2' },
  };

  // ---------- room with window and sill ----------
  function drawRoom(b, o) {
    const T = TOD[o.tod], W = o.win, R = rng(o.seed || 7), S = o.sill;
    b.vgrad(0, 0, b.w, b.h, [T.wall, T.wall, T.wallD]);
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) if (hash(i, j, 3) % 29 === 0) b.set(i, j, T.wallD, 0.6);
    // frame
    b.rect(W.x - 3, W.y - 3, W.w + 6, W.h + 6, T.woodD);
    b.rect(W.x - 2, W.y - 2, W.w + 4, W.h + 4, T.wood);
    b.rect(W.x - 2, W.y - 2, W.w + 4, 1, T.woodL);
    b.rect(W.x - 1, W.y - 1, W.w + 2, W.h + 2, T.woodD);
    b.clip = [W.x, W.y, W.x + W.w, W.y + W.h];
    let sky = T.sky, sea = T.sea, hill = T.hill;
    const grey = o.weather === 'rain' ? 0.55 : o.weather === 'cloud' ? 0.3 : 0;
    if (grey) { sky = sky.map(c => mix(c, o.tod === 'night' ? '#2a2f44' : '#97a3ae', grey)); sea = sea.map(c => mix(c, '#7d8a96', grey)); hill = mix(hill, '#8d97a0', grey * 0.6); }
    const hz = W.y + Math.round(W.h * 0.68);
    b.vgrad(W.x, W.y, W.w, hz - W.y, sky);
    b.vgrad(W.x, hz, W.w, W.y + W.h - hz, sea);
    if (o.tod === 'night' && !grey) for (let k = 0; k < Math.round(W.w * W.h / 45); k++)
      b.set(W.x + Math.floor(R() * W.w), W.y + Math.floor(R() * (hz - W.y - 3)), R() < 0.35 ? '#ffffff' : '#9aa6dc');
    if (!grey) {
      if (o.tod === 'day') { const sx = W.x + W.w * 0.8, sy = W.y + W.h * 0.2; b.disc(sx, sy, 3.4, '#fff0b0'); b.disc(sx, sy, 2.3, '#fffbe8'); }
      if (o.tod === 'morning') { const sx = W.x + W.w * 0.24, sy = hz - 2; b.disc(sx, sy, 3.6, '#ffd59a', 1, (i, j) => j < hz); b.disc(sx, sy, 2.4, '#fff1d2', 1, (i, j) => j < hz); }
      if (o.tod === 'evening') {
        const sx = W.x + W.w * 0.7, sy = hz; b.disc(sx, sy, 4.6, '#ff9a6a', 1, (i, j) => j < hz); b.disc(sx, sy, 3, '#ffc690', 1, (i, j) => j < hz);
        for (let j = hz + 1; j < W.y + W.h; j += 2) { const ww = Math.max(1, Math.round(4 - (j - hz) * 0.5)); b.rect(Math.round(sx - ww), j, ww * 2, 1, '#ffb27a', 0.85); }
      }
      if (o.tod === 'night') { const mx = W.x + W.w * 0.76, my = W.y + W.h * 0.24; b.disc(mx, my, 3.3, T.moon); b.disc(mx + 1.7, my - 1.1, 2.9, T.sky[0]); }
    }
    // far hills + island (Shonan-ish)
    const hx1 = W.x + W.w * 0.36;
    for (let x = W.x; x < hx1; x++) { const top = Math.round(hz - (3 + 2.2 * Math.sin((x - W.x) * 0.25) + (hx1 - x) * 0.14)); b.rect(x, top, 1, hz - top, hill); }
    const ix = W.x + W.w * 0.6;
    for (let x = Math.floor(ix - 7); x <= ix + 7; x++) { const u = (x - ix) / 7.5; if (Math.abs(u) >= 1) continue; const hh = Math.round(3.6 * Math.sqrt(1 - u * u)); b.rect(x, hz - hh, 1, hh, mix(hill, sea[0], 0.25)); }
    // sea glints
    if (o.tod !== 'night' && !grey) for (let k = 0; k < W.w / 3; k++) { const x = W.x + Math.floor(R() * W.w), y = hz + 1 + Math.floor(R() * (W.y + W.h - hz - 1)); b.rect(x, y, 2, 1, '#ffffff', 0.55); }
    // clouds
    const cloudC = grey ? (o.tod === 'night' ? '#3a4060' : '#c9d1d8') : T.cloud;
    const cloud = (x, y, s) => { b.disc(x, y + 1, 2.2 * s, cloudC); b.disc(x + 3 * s, y, 3 * s, cloudC); b.disc(x + 6 * s, y + 1, 2.3 * s, cloudC); b.rect(Math.round(x - 1), Math.round(y + 1), Math.round(8 * s), 2, cloudC); };
    cloud(W.x + W.w * 0.12, W.y + W.h * 0.18, 1); cloud(W.x + W.w * 0.48, W.y + W.h * 0.34, 0.8);
    if (grey) { cloud(W.x + W.w * 0.3, W.y + W.h * 0.08, 1.2); cloud(W.x + W.w * 0.7, W.y + W.h * 0.15, 1.1); }
    if (o.weather === 'rain') for (let k = 0; k < W.w * W.h / 22; k++) { const x = W.x + Math.floor(R() * W.w), y = W.y + Math.floor(R() * W.h); for (let t = 0; t < 3; t++) b.set(x - t, y + t * 2, '#dbe7f0', 0.75); }
    b.clip = null;
    // mullion
    const mx = Math.round(W.x + W.w / 2); b.rect(mx - 1, W.y, 2, W.h, T.wood); b.rect(mx - 1, W.y, 1, W.h, T.woodL);
    // curtains
    if (o.curtain !== false) {
      const cur = (x0) => { for (let x = x0; x < x0 + 6; x++) { const c = (x - x0) % 3 === 2 ? T.curtainD : T.curtain; b.rect(x, W.y - 5, 1, S.y - (W.y - 5), c); } b.rect(x0, W.y - 6, 6, 2, T.woodD); };
      cur(W.x - 6); cur(W.x + W.w);
    }
    // sill
    b.rect(S.x0, S.y, S.x1 - S.x0, 2, T.woodL);
    b.rect(S.x0, S.y + 2, S.x1 - S.x0, 3, T.wood);
    b.rect(S.x0, S.y + 5, S.x1 - S.x0, 1, T.woodD);
    b.rect(S.x0, S.y + 6, S.x1 - S.x0, 2, '#000000', 0.12);
    if (T.light > 0) for (let x = W.x; x < W.x + W.w; x++) b.set(x, S.y, '#ffffff', T.light * 1.6);
  }

  // ---------- creature: original pixel design of a Japanese giant salamander ----------
  const STAGES = {
    larva: { L: 24, H: 7, base: '#8e7052', top: '#aa8c6c', top2: '#9c7e5f', belly: '#bfa07c', spot: '#755a42', spotMod: 17, gills: 3, fold: false, moss: false, eye: 2 },
    juvenile: { L: 28, H: 7, base: '#7d6147', top: '#9a7e61', top2: '#8b6f53', belly: '#ae8f6d', spot: '#5d4532', spotMod: 10, gills: 1, fold: false, moss: false, eye: 2 },
    adult: { L: 34, H: 8, base: '#6d543e', top: '#8b6e53', top2: '#7c6148', belly: '#a28463', spot: '#4b382b', spotMod: 6, gills: 0, fold: true, moss: false, eye: 2 },
    mini: { L: 16, H: 5, base: '#8e7052', top: '#aa8c6c', top2: '#9c7e5f', belly: '#bfa07c', spot: '#755a42', spotMod: 19, gills: 1, fold: false, moss: false, eye: 2 },
    nushi: { L: 42, H: 9, base: '#5e4837', top: '#7c614b', top2: '#6d5441', belly: '#957859', spot: '#3e2e24', spotMod: 5, gills: 0, fold: true, moss: true, eye: 1 },
  };
  function salamander(b, o) {
    const st = STAGES[o.stage], L = st.L, H = st.H, pose = o.pose || 'swim';
    const cells = new Map(), key = (x, y) => x + ',' + y;
    const tailEnd = Math.round(L * 0.4), headStart = Math.round(L * 0.63);
    const topR = {}, botR = {};
    for (let x = 0; x < L; x++) {
      let t;
      if (x < tailEnd) t = 1 + (H * 0.8 - 1) * Math.pow(x / tailEnd, 0.7);
      else if (x < headStart) t = H * 0.8 + H * 0.2 * Math.sin(((x - tailEnd) / (headStart - tailEnd)) * Math.PI * 0.5 + 0.3);
      else { const u = (x - headStart) / (L - headStart); t = Math.max(2.5, H * 1.0 * Math.pow(Math.max(0, 1 - Math.pow(u, 2.6)), 0.5)); }
      let c = 0;
      if (pose === 'swim') c = Math.sin(x / L * Math.PI * 1.6 + (o.phase || 0)) * 1.5 * Math.pow(1 - x / L, 1.4);
      if (pose === 'stretch') c = x > headStart - 6 ? -(x - (headStart - 6)) * 0.5 : 0;
      let top = Math.round(c - t / 2), bot = Math.round(c + t / 2);
      if (x >= headStart && pose !== 'stretch') { const sh = Math.round((H - t) * 0.35); top += sh; bot += sh; }
      if (pose === 'sleep' && x < tailEnd) top += Math.round((tailEnd - x) * 0.05);
      if (bot < top) bot = top;
      topR[x] = top; botR[x] = bot;
      for (let y = top; y <= bot; y++) cells.set(key(x, y), 1);
    }
    const legC = PX_mix(st.base, '#000000', 0.12), toeC = st.belly;
    const legs = [headStart - 2, tailEnd + 1];
    const extra = [];
    for (const lx of legs) { const by = botR[lx]; extra.push([lx, by + 1, legC], [lx + 1, by + 2, legC], [lx + 2, by + 2, toeC]); }
    for (const [x, y] of extra) cells.set(key(x, y), 2);
    const W = (x) => (o.face || 1) > 0 ? o.x + x : o.x + (L - 1 - x);
    const put = (x, y, c, a) => { const wx = W(x), wy = o.y + y; if (o.clip && !o.clip(wx, wy)) return; b.set(wx, wy, c, a); };
    // gills: feathery fronds on the side of the neck, sweeping back and a little up
    const gill = [];
    if (st.gills) {
      const gx = headStart + 1, ty = topR[gx];
      const fronds = st.gills === 3
        ? [[[0, 1], [-1, 0], [-2, -1], [-3, -2]], [[0, 2], [-1, 2], [-2, 1], [-3, 0], [-4, 0]], [[0, 3], [-1, 3], [-2, 3], [-3, 2], [-4, 2]]]
        : [[[0, 2], [-1, 2], [-2, 1]]];
      fronds.forEach(f => f.forEach(([dx, dy], j) => gill.push([gx + dx, ty + dy, j === f.length - 1 ? '#ffd0ca' : (j % 2 ? '#f4a1a5' : '#e3808b')])));
    }
    // outline (soft dark brown), skip where gills will sit
    const OUT = o.outline || '#3b2a1d';
    const outSet = new Set();
    for (const k of cells.keys()) {
      const [x, y] = k.split(',').map(Number);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nk = key(x + dx, y + dy); if (!cells.has(nk)) outSet.add(nk); }
    }
    for (const k of outSet) { const [x, y] = k.split(',').map(Number); put(x, y, OUT); }
    const seed = o.seed || 5;
    for (const [k, v] of cells) {
      const [x, y] = k.split(',').map(Number);
      let c = st.base;
      if (v === 2) c = extra.find(e => e[0] === x && e[1] === y)[2];
      else if (y === topR[x]) c = x < tailEnd ? PX_mix(st.top, '#ffffff', 0.18) : st.top;
      else if (y === topR[x] + 1) c = st.top2;
      else if (y >= botR[x] - 1 && x > 3) c = st.belly;
      else if (hash(x, y, seed) % st.spotMod === 0 && x > 2) c = st.spot;
      if (v === 1 && st.fold && y === botR[x] - 2 && x > tailEnd && x < headStart && x % 2 === 0) c = PX_mix(st.belly, '#ffffff', 0.18);
      put(x, y, c);
    }
    // mouth: a gentle smile along the lower head
    for (let x = L - 7; x < L - 1; x++) put(x, botR[x] - 1, PX_mix(st.base, '#1a120c', 0.55));
    put(L - 8, botR[L - 8] - 2, PX_mix(st.base, '#1a120c', 0.45));
    if (st.moss) for (let x = tailEnd; x < headStart; x += 3) put(x, topR[x], x % 2 ? '#7f9e4a' : '#9bbb5d');
    // eye + cheek
    const ex = L - 6, ey = topR[ex] + 2;
    if (pose === 'sleep') { put(ex, ey + 1, '#2a1c12'); put(ex + 1, ey + 1, '#2a1c12'); put(ex - 1, ey, '#2a1c12'); }
    else if (st.eye === 2) { put(ex, ey, '#120c08'); put(ex + 1, ey, '#120c08'); put(ex, ey + 1, '#120c08'); put(ex + 1, ey + 1, '#120c08'); put(ex, ey, '#fff6e6'); }
    else { put(ex, ey, '#120c08'); put(ex + 1, ey, '#120c08'); }
    if (o.stage === 'larva' || o.stage === 'juvenile') put(ex + 1, ey + 2, '#e79a94', 0.8);
    for (const [x, y, c] of gill) put(x, y, c);
    return { headX: W(L - 3), headY: o.y + topR[L - 4] - 1, L, H };
  }

  function eggs(b, o) {
    // eggs joined in a soft string
    const n = o.n || 6, r = o.r || 2.3, sp = Math.round(r * 2 + 1.2);
    const ys = (i) => o.y + Math.round(Math.sin(i * 0.9) * 1.5);
    for (let i = 0; i < n - 1; i++) for (let t = 1; t < sp; t++) b.set(o.x + i * sp + t, Math.round(ys(i) + (ys(i + 1) - ys(i)) * t / sp), '#cfe3d2', 0.9);
    for (let i = 0; i < n; i++) {
      const x = o.x + i * sp, y = ys(i);
      b.disc(x, y, r, '#e6f2e4', 0.92); b.disc(x, y, r, '#8fb092', 1, (ii, jj) => (ii + 0.5 - x) ** 2 + (jj + 0.5 - y) ** 2 > (r - 1) * (r - 1));
      b.disc(x, y, Math.max(1, r * 0.42), '#e7c25e'); b.set(x - 1, y, '#d9ab45'); b.set(Math.round(x - r * 0.5), Math.round(y - r * 0.5), '#ffffff', 0.85);
    }
  }

  // ---------- goldfish-bowl style jar ----------
  function drawBowl(b, o) {
    const T = TOD[o.tod], R = rng(o.seed || 11);
    const r = o.r, ry = r * 0.9, cx = o.cx, cy = o.base - ry + 0.5;
    const topCut = Math.round(cy - ry * 0.72);
    const inside = (x, y) => (((x + 0.5 - cx) / r) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) && y >= topCut;
    const lvl = o.water == null ? 0.88 : o.water;
    const waterTop = Math.round(topCut + 3 + (1 - lvl) * (o.base - topCut - 8));
    const sandY = (x) => Math.round(cy + ry * 0.56 + Math.sin(x * 0.45) * 0.8);
    const clar = o.clarity == null ? 1 : o.clarity;
    const night = o.tod === 'night';
    const x0 = Math.floor(cx - r - 3), x1 = Math.ceil(cx + r + 3), y0 = topCut - 4, y1 = Math.ceil(o.base + 2);
    // shadow on sill
    for (let x = Math.round(cx - r * 0.9); x <= cx + r * 0.9; x++) { b.set(x, o.base + 1, '#000000', 0.18); if (Math.abs(x - cx) < r * 0.6) b.set(x, o.base + 2, '#000000', 0.1); }
    const water = T.water.map(c => mix(c, '#86916a', (1 - clar) * 0.75));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!inside(x, y)) continue;
      if (y < waterTop) { b.set(x, y, night ? '#9fc3d6' : '#eafcf8', 0.22); continue; }
      if (y >= sandY(x)) { const s = T.sand; b.set(x, y, hash(x, y, 9) % 7 === 0 ? s[2] : (th(x, y) > 0.5 ? s[0] : s[1])); continue; }
      const t = (y - waterTop) / Math.max(1, (o.base - waterTop)), n = water.length - 1, f = t * n, k = Math.min(n - 1, Math.floor(f));
      b.set(x, y, (f - k) > th(x, y) ? water[k + 1] : water[k], 0.93);
    }
    const inWater = (x, y) => inside(x, y) && y >= waterTop;
    b.clip = inWater;
    // pebbles
    for (let k = 0; k < r * 0.7; k++) { const x = Math.round(cx - r * 0.75 + R() * r * 1.5), y = sandY(x) + Math.floor(R() * 2); const c = ['#8e9396', '#70777b', '#b8b2a4', '#a28f78'][k % 4]; b.rect(x, y, 2, 1, night ? mix(c, '#2c3355', 0.4) : c); }
    // stone
    if (o.stone !== false) {
      const sx = cx + r * 0.33, sy = sandY(Math.round(cx + r * 0.33)) - 2, srx = Math.max(5, r * 0.3), sry = Math.max(2.5, r * 0.11);
      for (let y = Math.floor(sy - sry - 1); y <= sy + sry + 1; y++) for (let x = Math.floor(sx - srx - 1); x <= sx + srx + 1; x++) {
        const d = ((x + 0.5 - sx) / srx) ** 2 + ((y + 0.5 - sy) / sry) ** 2;
        if (d <= 1) { const top = ((x + 0.5 - sx) / srx) ** 2 + ((y - 0.5 - sy) / sry) ** 2 > 1; b.set(x, y, top ? '#b2b6b3' : (y > sy ? '#6b7172' : '#8d9292')); }
        else if (d <= 1.45) b.set(x, y, '#40474a');
      }
      if (night) for (let y = Math.floor(sy - sry - 1); y <= sy + sry + 1; y++) for (let x = Math.floor(sx - srx - 1); x <= sx + srx + 1; x++) b.set(x, y, '#1c2448', 0.0);
    }
    // plants
    const plantX = o.plants || [cx - r * 0.58, cx - r * 0.46, cx + r * 0.66];
    plantX.forEach((px, idx) => {
      px = Math.round(px); const base = sandY(px); const top = waterTop + 3 + (idx % 2) * 3;
      for (let y = base; y >= top; y--) {
        const x = px + Math.round(Math.sin(y * 0.32 + (o.phase || 0) + idx) * 1);
        b.set(x, y, night ? '#2f5a4a' : '#3d8a4c');
        if ((y + idx) % 3 === 0) b.set(x + ((y >> 1) % 2 ? 1 : -1), y, night ? '#3f7a5c' : '#6cb862');
        if ((y + idx) % 3 === 0) b.set(x + ((y >> 1) % 2 ? 2 : -2), y - 1, night ? '#3f7a5c' : '#8fcd78', 0.9);
      }
    });
    b.clip = null;
    // creature
    let head = null;
    const cr = o.creature;
    if (cr && cr.stage === 'egg') {
      b.clip = inWater; eggs(b, { x: Math.round(cx - r * 0.45), y: sandY(Math.round(cx)) - 3, n: Math.max(4, Math.round(r / 5)) }); b.clip = null;
    } else if (cr) {
      const st = STAGES[cr.stage];
      let x = Math.round(cx - st.L / 2 + (cr.dx || 0)), y;
      const floor = sandY(Math.round(cx)) - Math.ceil(st.H / 2) - 2;
      if (cr.pose === 'swim') y = Math.round((waterTop + floor) / 2) + (cr.dy || 0);
      else if (cr.pose === 'bask') y = waterTop + Math.ceil(st.H / 2) + 2 + (cr.dy || 0);
      else y = floor + (cr.dy || 0);
      if (cr.pose === 'sleep' || cr.pose === 'rest') x = Math.round(cx - st.L * 0.75 + r * 0.33 + (cr.dx || 0));
      head = salamander(b, { stage: cr.stage, pose: cr.pose, x, y, face: cr.face || 1, phase: cr.phase || 0, clip: inWater, seed: 5 });
    }
    // sunlight rays through water
    if (o.rays) for (let y = waterTop; y <= o.base; y++) for (let x = x0; x <= x1; x++) if (inWater(x, y) && y < sandY(x) && (((x - Math.floor(y * 0.55)) % 11) + 11) % 11 < 2) b.set(x, y, '#ffffff', 0.13);
    // surface
    for (let x = x0; x <= x1; x++) { if (inside(x, waterTop)) b.set(x, waterTop, night ? '#8fc6da' : '#d8f8f1', (x % 5 === 0) ? 0.5 : 0.9); if (inside(x, waterTop + 1) && (x + 2) % 6 === 0) b.set(x, waterTop + 1, '#ffffff', 0.35); }
    // bubbles
    if (o.bubbles !== false && head && cr.pose !== 'sleep') {
      const bx = head.headX, by = head.headY;
      [[0, -3, 1], [1, -7, 2], [-1, -11, 1]].forEach(([dx, dy, s]) => { const x = bx + dx, y = by + dy; if (y <= waterTop + 1 || !inside(x, y)) return; if (s === 1) b.set(x, y, '#effdff', 0.9); else { b.set(x, y - 1, '#effdff', 0.8); b.set(x - 1, y, '#effdff', 0.8); b.set(x + 1, y, '#effdff', 0.8); b.set(x, y + 1, '#effdff', 0.8); } });
    }
    // moss on the glass
    if (o.moss) for (let y = waterTop; y <= o.base; y++) for (let x = x0; x <= x1; x++) {
      if (!inside(x, y)) continue;
      const edge = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y + 2);
      if (edge && hash(x, y, 21) % 100 < o.moss * 55) b.set(x, y, hash(x, y, 4) % 2 ? '#6c8a3d' : '#86a54d', 0.9);
    }
    // glass edge + thickness
    const edgeC = T.glass;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const inn = inside(x, y);
      const nb = inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1) || inside(x, y - 1);
      if (!inn && nb && y >= topCut) b.set(x, y, edgeC);
      if (inn && (!inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1))) b.set(x, y, '#ffffff', 0.35);
    }
    // rim (scalloped, like a goldfish bowl)
    const hw = r * Math.sqrt(Math.max(0, 1 - ((topCut + 0.5 - cy) / ry) ** 2));
    for (let x = Math.round(cx - hw - 2); x <= Math.round(cx + hw + 2); x++) {
      const scal = (Math.floor((x - cx + 100) / 3) % 2 === 0) ? 1 : 0;
      const yt = topCut - 2 - scal;
      b.set(x, yt - 1, edgeC); for (let y = yt; y < topCut; y++) b.set(x, y, night ? '#8fb7c8' : '#d9f4ef');
      b.set(x, topCut, edgeC, 0.6);
    }
    b.set(Math.round(cx - hw - 3), topCut - 2, edgeC); b.set(Math.round(cx + hw + 3), topCut - 2, edgeC);
    // highlights
    for (let a = 198; a <= 250; a += 1.5) { const rad = a * Math.PI / 180; b.set(cx + Math.cos(rad) * r * 0.8, cy + Math.sin(rad) * ry * 0.8, '#ffffff', night ? 0.35 : 0.8); }
    for (let a = 205; a <= 228; a += 2) { const rad = a * Math.PI / 180; b.set(cx + Math.cos(rad) * r * 0.68, cy + Math.sin(rad) * ry * 0.68, '#ffffff', night ? 0.2 : 0.45); }
    for (let a = 25; a <= 45; a += 3) { const rad = a * Math.PI / 180; b.set(cx + Math.cos(rad) * r * 0.86, cy + Math.sin(rad) * ry * 0.86, '#ffffff', 0.3); }
    return { cx, cy, r, ry, topCut, waterTop, inside };
  }

  // pixel droplet icon
  function droplet(b, x, y, c, outline) {
    const m = ['..x..', '.xxx.', 'xxxxx', 'xxxxx', '.xxx.'];
    m.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'x') b.set(x + i, y + j, c); }));
    if (outline) b.set(x + 1, y + 2, '#ffffff', 0.8);
  }

  window.PX = { Buf, TOD, drawRoom, drawBowl, salamander, eggs, droplet, mix, rgb, STAGES, hash, rng };
})();
