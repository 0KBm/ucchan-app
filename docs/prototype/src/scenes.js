// scenes.js — compositions used by the mockup pages
(function () {
  const { Buf, drawRoom, drawBowl, droplet, salamander, TOD } = PX;

  // a window-sill scene with the bowl. o: {w,h, tod, weather, bowl:{cx,r,base}, win:{x,y,w,h}, sillY, creature, water, clarity, moss, rays, thirsty}
  function scene(o) {
    const b = new Buf(o.w, o.h);
    drawRoom(b, { tod: o.tod, weather: o.weather, win: o.win, sill: { y: o.sillY, x0: 0, x1: o.sillX1 || o.w }, seed: o.seed || 3, curtain: o.curtain });
    // below the sill: a little desk
    const T = TOD[o.tod];
    if (o.desk !== false) {
      b.rect(0, o.sillY + 6, o.w, o.h - o.sillY - 6, PX.mix(T.wall, T.wallD, 0.6));
    }
    drawBowl(b, { cx: o.bowl.cx, r: o.bowl.r, base: o.sillY, tod: o.tod, creature: o.creature, water: o.water, clarity: o.clarity, moss: o.moss, rays: o.rays, phase: o.phase || 0, seed: o.seed || 11 });
    if (o.thirsty) { // a small droplet badge above the bowl (the app's sign, not speech)
      const x = o.bowl.cx + Math.round(o.bowl.r * 0.55), y = o.sillY - Math.round(o.bowl.r * 1.75);
      b.rect(x - 2, y - 2, 9, 9, '#ffffff'); b.rect(x - 3, y - 1, 11, 7, '#ffffff'); b.rect(x - 1, y - 3, 7, 11, '#ffffff');
      droplet(b, x, y, '#3aa0e8', true);
    }
    return b;
  }

  const presets = {
    small: (tod, extra = {}) => scene(Object.assign({ w: 85, h: 85, tod, win: { x: 12, y: 10, w: 61, h: 54 }, sillY: 70, bowl: { cx: 42, r: 25 } }, extra)),
    medium: (tod, extra = {}) => scene(Object.assign({ w: 182, h: 85, tod, win: { x: 12, y: 9, w: 72, h: 55 }, sillY: 70, sillX1: 94, desk: false, bowl: { cx: 48, r: 26 } }, extra)),
    large: (tod, extra = {}) => scene(Object.assign({ w: 182, h: 120, tod, win: { x: 22, y: 12, w: 138, h: 76 }, sillY: 104, bowl: { cx: 91, r: 36 } }, extra)),
    card: (tod, extra = {}) => scene(Object.assign({ w: 180, h: 150, tod, win: { x: 20, y: 12, w: 140, h: 90 }, sillY: 130, bowl: { cx: 90, r: 48 } }, extra)),
    thumb: (draw) => { const b = new PX.Buf(26, 26); draw(b); return b; },
  };

  // full-screen aquarium (Apple Watch)
  function aquarium(o) {
    const b = new Buf(o.w, o.h);
    const T = TOD[o.tod || 'day'];
    const water = T.water;
    b.vgrad(0, 0, o.w, o.h, [PX.mix(water[0], '#ffffff', 0.15), water[0], water[1], water[2]]);
    const sandY = (x) => Math.round(o.h - 12 + Math.sin(x * 0.3) * 1.2);
    for (let x = 0; x < o.w; x++) for (let y = sandY(x); y < o.h; y++) b.set(x, y, PX.hash(x, y, 9) % 7 === 0 ? T.sand[2] : ((x + y) % 2 ? T.sand[0] : T.sand[1]));
    // rays
    for (let y = 0; y < o.h - 12; y++) for (let x = 0; x < o.w; x++) if ((((x - Math.floor(y * 0.5)) % 13) + 13) % 13 < 2) b.set(x, y, '#ffffff', 0.12);
    // plants
    [8, 13, o.w - 12, o.w - 7].forEach((px, idx) => {
      for (let y = sandY(px); y > o.h * 0.35 + (idx % 2) * 10; y--) {
        const x = px + Math.round(Math.sin(y * 0.25 + idx) * 1.3); b.set(x, y, '#3d8a4c');
        if ((y + idx) % 3 === 0) b.set(x + ((y >> 1) % 2 ? 1 : -1), y, '#6cb862'); if ((y + idx) % 4 === 0) b.set(x + ((y >> 1) % 2 ? 2 : -2), y - 1, '#8fcd78');
      }
    });
    // stone
    const sx = o.w * 0.66, sy = o.h - 14;
    for (let y = sy - 5; y <= sy + 4; y++) for (let x = sx - 14; x <= sx + 14; x++) { const d = ((x - sx) / 12) ** 2 + ((y - sy) / 4) ** 2; if (d <= 1) b.set(x, y, y < sy - 2 ? '#b2b6b3' : y > sy + 1 ? '#6b7172' : '#8d9292'); else if (d <= 1.35) b.set(x, y, '#40474a'); }
    const h = salamander(b, { stage: o.stage || 'larva', pose: 'swim', x: o.cx || 22, y: o.cy || 52, face: 1, phase: o.phase || 0.6 });
    [[0, -3, 1], [1, -7, 2], [-1, -12, 1], [2, -17, 2]].forEach(([dx, dy, s]) => { const x = h.headX + dx, y = h.headY + dy; if (s === 1) b.set(x, y, '#effdff', 0.9); else { b.set(x, y - 1, '#effdff', 0.85); b.set(x - 1, y, '#effdff', 0.85); b.set(x + 1, y, '#effdff', 0.85); b.set(x, y + 1, '#effdff', 0.85); } });
    for (let x = 0; x < o.w; x++) b.set(x, 0, '#ffffff', 0.5);
    return b;
  }

  // monochrome glyph of the bowl (lock screen)
  function glyph(o) {
    const b = new Buf(o.w, o.h);
    const r = o.r, ry = r * 0.9, cx = o.cx, cy = o.base - ry + 0.5, topCut = Math.round(cy - ry * 0.72);
    const inside = (x, y) => (((x + 0.5 - cx) / r) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) && y >= topCut;
    const wt = topCut + 4;
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
      if (inside(x, y)) { if (y >= wt) b.set(x, y, '#ffffff', 0.32); }
      else if (y >= topCut && (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1))) b.set(x, y, '#ffffff', 1);
    }
    for (let x = Math.round(cx - r * 0.62); x <= cx + r * 0.62; x++) b.set(x, topCut - 1, '#ffffff', 1);
    salamander(b, { stage: 'larva', pose: 'swim', x: Math.round(cx - 10), y: Math.round(cy + 2), face: 1, outline: '#ffffff', clip: inside });
    // recolor creature to white solid: draw over with white where alpha is full and color is dark
    const d = b.d;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] === 255 && !(d[i] === 255 && d[i + 1] === 255 && d[i + 2] === 255)) { d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255; } }
    return b;
  }

  function tile(kind) {
    const b = new Buf(86, 44), R = PX.rng(31);
    if (kind === 'river') {
      b.vgrad(0, 0, 86, 10, ['#9fcf8a', '#6fae62']);
      b.vgrad(0, 10, 86, 34, ['#a6e6da', '#5fbfb6', '#2d8f9c']);
      for (let k = 0; k < 40; k++) { const x = Math.floor(R() * 84), y = 12 + Math.floor(R() * 28); b.rect(x, y, 3, 1, '#ffffff', 0.6); }
      [[14, 38, 7], [40, 40, 9], [66, 37, 6], [78, 41, 5]].forEach(([x, y, r]) => { b.disc(x, y, r * 0.6, '#40474a'); b.disc(x, y, r * 0.6 - 1, '#8d9292'); b.rect(x - 2, Math.round(y - r * 0.6 + 1), 3, 1, '#b2b6b3'); });
    } else if (kind === 'rain') {
      b.vgrad(0, 0, 86, 44, ['#2b3552', '#3d4a6c', '#55638a']);
      b.rect(0, 30, 86, 14, '#2a2f46'); for (let x = 4; x < 86; x += 12) b.rect(x, 26 + (x % 3), 6, 18, '#3a4262');
      for (let x = 6; x < 86; x += 12) for (let y = 30; y < 40; y += 4) b.rect(x + 1, y, 2, 2, '#ffd27a', 0.8);
      for (let k = 0; k < 70; k++) { const x = Math.floor(R() * 86), y = Math.floor(R() * 44); for (let t = 0; t < 3; t++) b.set(x - t, y + t * 2, '#cfe0ff', 0.7); }
    } else if (kind === 'fire') {
      b.vgrad(0, 0, 86, 44, ['#141a33', '#262247', '#3b2a3f']);
      for (let k = 0; k < 18; k++) b.set(Math.floor(R() * 86), Math.floor(R() * 22), '#c9cff5');
      b.rect(0, 36, 86, 8, '#2b2230');
      b.rect(30, 33, 26, 3, '#6b4430'); b.rect(34, 31, 18, 3, '#8a5a3c');
      const fl = [[43, 30, 7, '#ff8a3d'], [43, 27, 5, '#ffb04a'], [43, 24, 3, '#ffe08a']];
      fl.forEach(([x, y, r, c]) => { for (let j = 0; j < r * 2; j++) { const ww = Math.round((r - Math.abs(j - r) * 0.6) * (j / (r * 2) + 0.4)); b.rect(x - ww, y - j + r, ww * 2, 1, c); } });
      for (let k = 0; k < 8; k++) b.set(36 + Math.floor(R() * 14), 6 + Math.floor(R() * 14), '#ffb04a');
      for (let x = 10; x < 76; x++) b.set(x, 37, '#ff8a3d', Math.max(0, 0.5 - Math.abs(x - 43) / 60));
    } else if (kind === 'bugs') {
      b.vgrad(0, 0, 86, 44, ['#0f1329', '#1b2245', '#26305c']);
      b.disc(68, 10, 4, '#f4efd2'); b.disc(70, 9, 3.4, '#0f1329');
      for (let k = 0; k < 20; k++) b.set(Math.floor(R() * 86), Math.floor(R() * 24), '#aab3e0');
      for (let x = 0; x < 86; x++) { const h = 8 + Math.round(Math.abs(Math.sin(x * 0.9)) * 9 + (x % 5)); b.rect(x, 44 - h, 1, h, x % 2 ? '#1f3a33' : '#284a3c'); }
      for (let k = 0; k < 9; k++) b.set(4 + Math.floor(R() * 78), 24 + Math.floor(R() * 14), '#e8f59a');
    }
    return b;
  }

  window.SC = { tile, scene, presets, aquarium, glyph };
})();
