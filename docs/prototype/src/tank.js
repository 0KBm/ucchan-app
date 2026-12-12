// tank.js — dark aquarium scenes and the new giant-salamander sprites (original pixel art)
(function () {
  const { Buf, mix, hash } = PX;
  function vnoise(x, y, seed) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const h = (i, j) => (hash(i, j, seed) % 1000) / 1000, s = t => t * t * (3 - 2 * t);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1), u = s(xf), v = s(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const th = (x, y) => (B4[((y % 4) + 4) % 4][((x % 4) + 4) % 4] + 0.5) / 16;

  const TANK = {
    morning: { water: ['#29484a', '#1d393b', '#142b2e', '#0c1c1f'], shaft: '#d6ecd8', shaftA: 0.09, surf: '#3f6c66', surfHi: '#9fd0bd',
      rock: ['#1d2425', '#2f3738', '#434c4b', '#5f6964'], moss: ['#35502f', '#4d6c41'], gravel: ['#2a2824', '#38352f', '#47433b', '#5c564a'] },
    day: { water: ['#2e5355', '#214244', '#173133', '#0e2023'], shaft: '#e3f3dc', shaftA: 0.12, surf: '#4b7c73', surfHi: '#b5e0c9',
      rock: ['#1f2627', '#323b3b', '#47514f', '#66706a'], moss: ['#37552f', '#507244'], gravel: ['#2c2a25', '#3b3831', '#4b473e', '#615a4d'] },
    evening: { water: ['#3e3b30', '#2c2b25', '#1d2020', '#121718'], shaft: '#f2cc92', shaftA: 0.09, surf: '#6e5f45', surfHi: '#e8c38a',
      rock: ['#1f2020', '#332f2b', '#4a433b', '#695e50'], moss: ['#3e4a2c', '#5a663b'], gravel: ['#2a2520', '#39322b', '#4a4137', '#5f5446'] },
    night: { water: ['#152234', '#101b2a', '#0b1420', '#070d15'], shaft: '#a9bde6', shaftA: 0.05, surf: '#22344f', surfHi: '#7d95c4',
      rock: ['#11161d', '#1c232c', '#29323b', '#3b4550'], moss: ['#1f3330', '#2c4640'], gravel: ['#16181d', '#1e2128', '#282b33', '#353944'] },
  };

  function rock(b, r, P, seed) {
    const { cx, cy, rx, ry } = r;
    const inside = (x, y) => (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + (vnoise(x * 0.22, y * 0.22, seed) - 0.5) * 0.45) <= 1 && (r.floor == null || y <= r.floor);
    for (let y = Math.floor(cy - ry - 3); y <= cy + ry + 3; y++) for (let x = Math.floor(cx - rx - 3); x <= cx + rx + 3; x++) {
      if (!inside(x, y)) continue;
      const ny = (y - cy) / ry, nx = (x - cx) / rx;
      const n = vnoise(x * 0.35, y * 0.35, seed + 7);
      let k = ny < -0.55 ? 3 : ny < -0.1 ? 2 : ny < 0.45 ? 1 : 0;
      if (n > 0.68 && k > 0) k--; if (n < 0.2 && k < 3) k++;
      if (nx > 0.55 && k > 0 && ny > -0.4) k--;
      let c = P.rock[k];
      if (hash(x, y, seed) % 23 === 0) c = mix(c, '#ffffff', 0.12);
      b.set(x, y, c);
      if (!inside(x, y - 1)) b.set(x, y, mix(P.rock[3], '#ffffff', 0.12));
      else if (!inside(x, y + 1) || !inside(x - 1, y) || !inside(x + 1, y)) b.set(x, y, mix(P.rock[0], '#000000', 0.35));
      // moss on the top
      if (r.moss && ny < -0.25 && vnoise(x * 0.4, y * 0.4, seed + 3) > 0.55) b.set(x, y, P.moss[(x + y) % 2]);
    }
    return inside;
  }

  function drawTank(b, o) {
    const P = TANK[o.tod || 'day'], W = b.w, H = b.h, seed = o.seed || 3;
    const fy = (x) => o.floorY + Math.round((vnoise(x * 0.07, 3, seed) - 0.5) * 3);
    // water
    b.vgrad(0, 0, W, H, P.water);
    if (o.tod === 'night') for (let y = 0; y < H * 0.45; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - W * 0.7, y + 6) / (W * 0.5); if (d < 1) b.set(x, y, '#3a4f78', (1 - d) * 0.18); }
    // far silhouettes
    for (let x = 0; x < W; x++) { const top = Math.round(o.floorY - 6 - vnoise(x * 0.05, 1, seed + 2) * (H * 0.22)); for (let y = top; y < o.floorY + 2; y++) b.set(x, y, P.water[3], 0.55); }
    // far plants
    for (let k = 0; k < Math.round(W / 14); k++) {
      const px = Math.round((k + 0.5) * 14 + (vnoise(k, 4, seed) - 0.5) * 8), ht = 10 + Math.round(vnoise(k, 9, seed) * H * 0.25);
      for (let j = 0; j < ht; j++) { const x = px + Math.round(Math.sin(j * 0.25 + k) * 1.2); b.set(x, o.floorY - j, P.moss[0], 0.35); if (j % 3 === 0) b.set(x + (j % 2 ? 1 : -1), o.floorY - j, P.moss[1], 0.3); }
    }
    // light shafts
    if (!o.noShafts) {
    const sa = P.shaftA * (o.rays ? 1.8 : 1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = vnoise((x + y * 0.42) * 0.09, 0.5, seed + 11);
      if (t > 0.55) b.set(x, y, P.shaft, sa * (t - 0.55) / 0.45 * 2.2 * Math.max(0, 1 - y / (H * 1.05)));
    }
    }
    // surface
    b.rect(0, 0, W, 2, P.surf, 0.9);
    for (let x = 0; x < W; x++) { if (hash(x, 1, seed) % 5 < 2) b.set(x, 1, P.surfHi, 0.7); if (hash(x, 2, seed) % 9 === 0) b.set(x, 2, P.surfHi, 0.35); }
    if (o.weather === 'rain') for (let k = 0; k < W / 4; k++) { const x = hash(k, 5, seed) % W; b.set(x - 2, 2, '#ffffff', 0.5); b.set(x + 2, 2, '#ffffff', 0.5); b.set(x - 1, 1, '#ffffff', 0.6); b.set(x + 1, 1, '#ffffff', 0.6); b.set(x, 3, '#ffffff', 0.35); const len = 4 + (k % 4) * 3; for (let j = 4; j < 4 + len; j += 2) b.set(x + (j % 4 ? 0 : 1), j, '#d8e8ff', 0.28); }
    if (o.weather === 'rain') b.rect(0, 0, W, H, '#1a2430', 0.18);
    // gravel
    for (let x = 0; x < W; x++) for (let y = fy(x); y < H; y++) {
      const h = hash(x, y, seed + 5) % 100; let c = P.gravel[h < 35 ? 1 : h < 65 ? 2 : h < 88 ? 0 : 3];
      if (y === fy(x)) c = mix(P.gravel[3], '#ffffff', 0.08);
      b.set(x, y, c);
    }
    for (let k = 0; k < W / 3; k++) { const x = hash(k, 7, seed) % W, y = fy(x) + 1 + hash(k, 8, seed) % Math.max(1, H - fy(x) - 1); b.rect(x, y, 2, 1, mix(P.gravel[3], '#ffffff', 0.18)); b.set(x, y + 1, P.gravel[0]); }
    // rocks
    const insides = [];
    (o.rocks || []).forEach((r, i) => insides.push(rock(b, Object.assign({ moss: true }, r), P, seed + 20 + i)));
    // burrow hole
    if (o.burrow) {
      const { cx, cy, rx, ry } = o.burrow;
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2; if (d > 1 || y > cy + ry * 0.55) continue;
        b.set(x, y, d > 0.75 ? '#0a0f10' : '#040708');
      }
    }
    // leaves
    for (let k = 0; k < Math.round(W / 22); k++) { const x = 4 + hash(k, 11, seed) % (W - 8), y = fy(x) + 1 + hash(k, 12, seed) % 3; const c = ['#6d4626', '#8a5a2f', '#5a3a22'][k % 3]; const cc = o.tod === 'night' ? mix(c, '#1a2233', 0.55) : c; b.rect(x, y, 3, 1, cc); b.set(x + 1, y - 1, cc); b.set(x + 3, y, mix(cc, '#000000', 0.3)); }
    // particles
    if (!o.noParticles) for (let k = 0; k < W * H / 140; k++) { const x = hash(k, 13, seed) % W, y = 3 + hash(k, 14, seed) % Math.max(1, o.floorY - 4); b.set(x, y, P.surfHi, 0.22 + (k % 3) * 0.08); }
    if (o.murky) { b.rect(0, 0, W, H, '#5b5a3a', o.murky * 0.28); for (let k = 0; k < W * H / 50; k++) b.set(hash(k, 31, seed) % W, hash(k, 32, seed) % H, '#8f8c5e', 0.25); }
    if (o.moss) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x < 4 || x > W - 5 || y > H - 4) && hash(x, y, 77) % 100 < o.moss * 45) b.set(x, y, P.moss[(x * 7 + y) % 2], 0.85);
    return { fy, P, insides };
  }

  // ---------- creature (side view, lying on the bottom) ----------
  const LOOK = {
    larva: { L: 46, H: 10, gills: 2, base: '#8c6a47', hi: '#a9875f', lo: '#6a5036', blot: '#4c3624', speck: '#b99a70', out: '#20150d' },
    juvenile: { L: 52, H: 11, gills: 1, base: '#826444', hi: '#9e7f5a', lo: '#624a33', blot: '#463222', speck: '#b0926b', out: '#1e140c' },
    adult: { L: 58, H: 12, gills: 0, base: '#79603f', hi: '#957756', lo: '#5a4630', blot: '#3f2d1f', speck: '#a88a64', out: '#1c120b' },
    nushi: { L: 66, H: 13, gills: 0, base: '#6c553a', hi: '#866a4c', lo: '#4f3d2a', blot: '#33251a', speck: '#9c7f5c', out: '#1a110a', moss: true },
  };
  function shade(c, night) { return night ? mix(c, '#2a3a5a', 0.3) : c; }

  function side(b, o) {
    const S = LOOK[o.stage || 'larva'], L = S.L, H = S.H, night = o.night;
    const C = (k) => shade(S[k], night);
    const face = o.face || 1, base = o.y; // base = ground row (feet)
    const tailEnd = Math.round(L * 0.42), headStart = Math.round(L * 0.7);
    const cells = new Map(), k = (x, y) => x + ',' + y, top = {}, bot = {};
    const pose = o.pose || 'lie';
    const hc = L * 0.8, hr = L * 0.205;
    for (let x = 0; x < L; x++) {
      let t, lift = 0;
      if (x < tailEnd) { const u = x / tailEnd; t = 1.5 + (H * 0.7 - 1.5) * Math.pow(u, 0.7); lift = Math.round((1 - u) * 1.8); }
      else if (x < headStart - 2) { const u = (x - tailEnd) / (headStart - 2 - tailEnd); t = H * (0.74 + 0.14 * Math.sin(u * Math.PI)); }
      else if (x < hc) { const u = (x - (headStart - 2)) / (hc - headStart + 2); t = H * (0.74 + 0.22 * Math.sin(u * Math.PI * 0.5)); }
      else { const u = (x - hc) / hr; t = H * 0.96 * Math.sqrt(Math.max(0, 1 - u * u * u)); t = Math.max(t, 3); }
      let bt = base - 1 - lift, tp = Math.round(bt - t + 1);
      if (pose === 'walk' && x < tailEnd) { const w = Math.round(Math.sin(x / tailEnd * Math.PI * 1.5 + (o.phase || 0)) * 1.4 * (1 - x / tailEnd)); bt += w; tp += w; }
      if (pose === 'up' && x >= headStart - 4) { const r = Math.round((x - (headStart - 4)) * 0.6); bt -= r; tp -= r; }
      top[x] = tp; bot[x] = bt;
      for (let y = tp; y <= bt; y++) cells.set(k(x, y), 1);
    }
    // legs (sprawled, toes on the ground)
    const legs = [];
    const fx = headStart - 3, hx = tailEnd + 2;
    const front = [[fx, bot[fx] + 1], [fx + 1, bot[fx] + 1], [fx + 1, base], [fx + 2, base], [fx + 3, base], [fx + 4, base]];
    const hind = [[hx, bot[hx] + 1], [hx - 1, bot[hx] + 1], [hx - 1, base], [hx - 2, base], [hx - 3, base], [hx - 4, base], [hx, base]];
    if (pose === 'walk') { const d = (o.step || 0) % 2 ? -1 : 1; front.forEach(p => p[0] += d); hind.forEach(p => p[0] -= d); }
    [...front, ...hind].forEach(([x, y]) => { if (!cells.has(k(x, y))) { cells.set(k(x, y), 2); legs.push([x, y]); } });
    const W = (x) => face > 0 ? o.x + x : o.x + (L - 1 - x);
    const put = (x, y, c, a) => { const wx = W(x); if (o.clip && !o.clip(wx, y)) return; b.set(wx, y, c, a); };
    // outline
    const outs = new Set();
    for (const key of cells.keys()) { const [x, y] = key.split(',').map(Number); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nk = k(x + dx, y + dy); if (!cells.has(nk)) outs.add(nk); }); }
    for (const key of outs) { const [x, y] = key.split(',').map(Number); if (y > base) continue; put(x, y, C('out')); }
    // fill
    const sd = o.seed || 9;
    for (const [key, v] of cells) {
      const [x, y] = key.split(',').map(Number);
      const rel = (y - top[x]) / Math.max(1, bot[x] - top[x]);
      let c = rel < 0.25 ? C('hi') : rel > 0.78 ? C('lo') : C('base');
      if (v === 2) c = y === base ? C('speck') : C('lo');
      else {
        const n = vnoise(x * 0.26, y * 0.42, sd);
        if (n > 0.67 && rel > 0.12 && rel < 0.85) c = C('blot');
        else if (hash(x, y, sd) % 13 === 0) c = C('speck');
        if (x >= headStart && rel < 0.5 && hash(x, y, sd + 1) % 5 === 0) c = C('speck'); // warts on the head
        if (x < tailEnd && y === top[x]) c = mix(C('hi'), '#ffffff', 0.1);
      }
      put(x, y, c);
    }
    // lateral skin fold (adults) and neck folds
    if (!S.gills) for (let x = hx + 1; x < fx - 1; x++) put(x, bot[x] - 1 - (x % 4 === 0 ? 1 : 0), mix(C('speck'), '#ffffff', 0.08));
    for (const dx of [-1, 1]) { const x = headStart + dx; for (let y = top[x] + 2; y < bot[x]; y++) if ((y + dx) % 2 === 0) put(x, y, C('lo')); }
    // mouth: a long smile across the head
    const mEnd = Math.round(L * 0.75);
    for (let x = mEnd; x < L - 1; x++) put(x, bot[x] - 2, C('out'));
    put(mEnd - 1, bot[mEnd - 1] - 3, C('out'));
    for (let x = mEnd; x < L - 2; x++) put(x, bot[x] - 1, mix(C('lo'), C('speck'), 0.3));
    // nostril + eye (tiny, no eyelids)
    put(L - 2, top[L - 2] + 1, C('out'));
    const ex = Math.round(L * 0.86), ey = top[ex] + 2;
    if (o.sleep) { put(ex, ey + 1, C('out')); put(ex + 1, ey + 1, C('out')); }
    else { put(ex, ey, '#0b0705'); put(ex + 1, ey, '#0b0705'); put(ex, ey + 1, '#0b0705'); put(ex + 1, ey + 1, '#0b0705'); if (o.shine === true) put(ex, ey, night ? '#9fb0cc' : '#e8dcc6', 0.6); }
    put(ex + 1, ey + 3, '#d58f80', night ? 0.25 : 0.4);
    // gills (larva): short frilly tufts behind the head
    if (S.gills) {
      const gx = headStart, gy = top[gx];
      const fr = S.gills === 2 ? [[[0, 1], [-1, 0], [-2, -1], [-3, -2]], [[0, 2], [-1, 2], [-2, 1], [-3, 1], [-4, 0]], [[0, 3], [-1, 3], [-2, 4], [-3, 4]], [[0, 4], [-1, 5], [-2, 6]]] : [[[0, 2], [-1, 1], [-2, 1]], [[0, 3], [-1, 4]]];
      fr.forEach(f => f.forEach(([dx, dy], j) => put(gx + dx, gy + dy, shade(j === f.length - 1 ? '#e6a99c' : '#c0817a', night))));
    }
    if (S.moss) for (let x = tailEnd; x < headStart; x += 2) if (hash(x, 1, 5) % 3) put(x, top[x], x % 4 ? '#5f7a3d' : '#7c9a4e');
    return { headX: W(L - 3), headY: top[L - 3] - 1, L };
  }

  // ---------- creature (front view, peeking out of the burrow) ----------
  function front(b, o) {
    const S = LOOK[o.stage || 'larva'], night = o.night, C = (k) => shade(S[k], night);
    const Wd = o.w || 26, Hd = o.h || Math.round(Wd * 0.46), cx = o.cx, by = o.y; // by = bottom row of the head
    const cy = by - Hd / 2 + 1.5;
    const inside = (x, y) => { const dx = Math.abs(x + 0.5 - cx) / (Wd / 2), dy = Math.abs(y + 0.5 - cy) / (Hd / 2); return Math.pow(dx, o.ex || 2.6) + Math.pow(dy, o.ey || 2.2) <= 1 && y <= by; };
    const cells = [];
    for (let y = Math.floor(cy - Hd); y <= by; y++) for (let x = Math.floor(cx - Wd); x <= cx + Wd; x++) if (inside(x, y)) cells.push([x, y]);
    const isIn = new Set(cells.map(([x, y]) => x + ',' + y));
    // hands
    const hands = [];
    [-1, 1].forEach(s => { const hx = Math.round(cx + s * (Wd / 2 - 2)); for (let i = 0; i < 5; i++) hands.push([hx + s * (i - 1), by + 1]); hands.push([hx, by], [hx + s, by]); });
    hands.forEach(([x, y]) => isIn.add(x + ',' + y));
    // outline
    for (const key of isIn) { const [x, y] = key.split(',').map(Number); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (!isIn.has((x + dx) + ',' + (y + dy)) && y + dy <= by + 1) b.set(x + dx, y + dy, C('out')); }); }
    const sd = o.seed || 4;
    cells.forEach(([x, y]) => {
      const rel = (y - (cy - Hd / 2)) / Hd;
      let c = rel < 0.28 ? C('hi') : rel > 0.82 ? C('lo') : C('base');
      const n = vnoise(x * 0.45, y * 0.6, sd);
      if (n > 0.71 && rel > 0.15) c = C('blot'); else if (hash(x, y, sd) % 7 === 0 && rel < 0.6) c = C('speck');
      b.set(x, y, c);
    });
    hands.forEach(([x, y]) => b.set(x, y, y > by ? C('speck') : C('lo')));
    hands.filter(([x, y]) => y > by).forEach(([x, y], i) => { if (i % 5 === 1 || i % 5 === 3) b.set(x, y, C('lo')); });
    // face
    const eyeY = Math.round(cy - Hd * 0.14), ex = Math.round(Wd * 0.29);
    [-1, 1].forEach(s => {
      const x = Math.round(cx + s * ex) - (s < 0 ? 1 : 0);
      if (o.sleep) { b.set(x, eyeY + 1, C('out')); b.set(x + 1, eyeY + 1, C('out')); }
      else { b.rect(x, eyeY, 2, 2, '#0b0705'); if (o.shine === true) b.set(x, eyeY, night ? '#9fb0cc' : '#f4e8d2'); }
      b.set(Math.round(cx + s * 2) - (s < 0 ? 1 : 0), Math.round(cy - Hd * 0.36), mix(C('out'), C('base'), 0.35)); // nostrils
      b.set(Math.round(cx + s * (ex + 1)) - (s < 0 ? 1 : 0), eyeY + 3, '#d58f80', night ? 0.25 : 0.45); // cheek
    });
    const my = Math.round(cy + Hd * 0.2), mw = Math.round(Wd * 0.4);
    if (o.open) {
      for (let x = Math.round(cx - mw); x <= cx + mw; x++) { const dep = Math.round(3 * Math.sqrt(Math.max(0, 1 - ((x - cx) / mw) ** 2))); for (let y = my; y <= my + dep; y++) b.set(x, y, y === my + dep ? '#8b4a4a' : '#2a0f10'); b.set(x, my - 1, C('out')); }
    } else {
      for (let x = Math.round(cx - mw); x <= cx + mw; x++) { const edge = Math.abs(x - cx) > mw - 2; b.set(x, my - (edge ? 1 : 0), C('out')); if (!edge) b.set(x, my + 1, C('lo')); }
    }
    // gills on both sides (larva) — little frills
    if (S.gills) [-1, 1].forEach(s => {
      const gx = Math.round(cx + s * (Wd / 2)) - (s < 0 ? 1 : 0), gy = Math.round(cy - Hd * 0.1);
      [[0, 0], [1, -1], [2, -2], [1, 1], [2, 0], [3, -1], [2, 2], [3, 2]].forEach(([dx, dy], j) => b.set(gx + s * (dx + 1 + (o.gp && dx >= 2 ? 1 : 0)), gy + dy - (o.gp && dx >= 3 ? 1 : 0), shade(j % 3 === 2 ? '#e6a99c' : '#c0817a', night)));
    });
    return { cx, cy };
  }

  function eggs2(b, o) {
    const n = o.n || 7, r = o.r || 2.6, sp = Math.round(r * 2 + 1);
    const ys = (i) => o.y + Math.round(Math.sin(i * 0.8) * 2);
    for (let i = 0; i < n - 1; i++) for (let t = 0; t <= sp; t++) b.set(o.x + i * sp + t, Math.round(ys(i) + (ys(i + 1) - ys(i)) * t / sp), '#9fb3a6', 0.7);
    for (let i = 0; i < n; i++) { const x = o.x + i * sp, y = ys(i); b.disc(x, y, r, '#c9d8cc', 0.55); b.disc(x, y, r * 0.45, '#e2b75a'); b.set(Math.round(x - r * 0.45), Math.round(y - r * 0.45), '#ffffff', 0.7); }
  }

  // ---------- scene presets ----------
  function scene(o) {
    const b = new Buf(o.w, o.h), night = o.tod === 'night';
    const r = drawTank(b, o);
    if (o.creature) {
      const c = o.creature;
      if (c.mode === 'peek') front(b, { stage: c.stage || 'larva', cx: c.cx, y: c.y, w: c.w || 24, h: c.h || 11, night, sleep: c.sleep, open: c.open });
      else if (c.mode === 'eggs') eggs2(b, { x: c.x, y: c.y, n: c.n || 6, r: c.r || 2.6 });
      else side(b, { stage: c.stage || 'larva', x: c.x, y: c.y, pose: c.pose || 'lie', face: c.face || 1, night, sleep: c.sleep, phase: c.phase });
    }
    return b;
  }
  const P = {
    small: (tod, ex = {}) => scene(Object.assign({ w: 85, h: 85, tod, floorY: 68, seed: 5,
      rocks: [{ cx: 60, cy: 55, rx: 30, ry: 22, floor: 69 }, { cx: 8, cy: 66, rx: 13, ry: 7, floor: 70 }], burrow: { cx: 57, cy: 61, rx: 17, ry: 12 } }, ex)),
    medium: (tod, ex = {}) => scene(Object.assign({ w: 182, h: 85, tod, floorY: 68, seed: 8,
      rocks: [{ cx: 42, cy: 54, rx: 34, ry: 23, floor: 69 }, { cx: 98, cy: 67, rx: 14, ry: 6, floor: 70 }, { cx: 170, cy: 62, rx: 22, ry: 14, floor: 70 }], burrow: { cx: 40, cy: 61, rx: 17, ry: 12 } }, ex)),
    large: (tod, ex = {}) => scene(Object.assign({ w: 182, h: 120, tod, floorY: 100, seed: 12,
      rocks: [{ cx: 128, cy: 82, rx: 46, ry: 30, floor: 101 }, { cx: 18, cy: 96, rx: 20, ry: 9, floor: 102 }], burrow: { cx: 124, cy: 92, rx: 17, ry: 11 } }, ex)),
    full: (tod, ex = {}) => scene(Object.assign({ w: 131, h: 284, tod, floorY: 214, seed: 21,
      rocks: [{ cx: 40, cy: 207, rx: 16, ry: 9, floor: 216 }, { cx: 92, cy: 186, rx: 52, ry: 36, floor: 216 }, { cx: 12, cy: 207, rx: 20, ry: 11, floor: 217 }], burrow: { cx: 88, cy: 203, rx: 26, ry: 18 } }, ex)),
  };

  window.TK = { scene, P, TANK, drawTank, side, front, eggs2, vnoise, rock };
})();
