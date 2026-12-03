// ================================================================ CYBERPUNK CITY (visual only): neon facades, skyline, signs, street FX
// Loaded right after city.js. Hooks: cySkyline/cyCables/cyFacade (baked in buildCity/drawBuilding), cyUnder (wxGround), cyBld/cyTitle/cyPlate (drawCity), cyFx (wxCityHigh).
const CYN = {vault: '#39ff88', lab: '#00e5ff', tower: '#ff2bd6', workshop: '#ff9a1a', forge: '#ff7a1a', hub: '#19ffd0', guild: '#b06cff', hive: '#ff4fa8'};
const CYS = {at: 0, on: true, vig: null, vk: ''};
const cyNeon = B => CYN[B.theme] || '#00e5ff';
function cyOn(){ const n = performance.now(); if (n - CYS.at > 1500){ CYS.at = n; try { const v = localStorage.getItem('cityFx'); CYS.on = !(v === 'false' || v === '0'); } catch(e){ CYS.on = true; } } return CYS.on; }
// baked once per layout: night gradient sky + two parallax tower layers with tiny lit windows
function cySkyline(c, r){ const top = Math.min(...G.blds.map(B => B.ly)), y0 = HDR, W = G.W; G.cySky = {y0, y1: top, reds: []}; G.cyF = (typeof cyNewF === 'function' ? cyNewF() : null); if (top - y0 < 6) return;
  for (let y = y0; y < top; y++) px(c, 0, y, W, 1, wxMix('#0d0a26', '#4a1a5a', Math.pow((y - y0) / (top - y0), 1.6)));
  for (const [L, col, lo] of [[0, '#171036', .5], [1, '#1d1344', .75]]){ let x = -4;
    while (x < W){ const w = 6 + Math.floor(r() * 9), h = Math.max(5, Math.floor((top - y0) * (lo * .45 + r() * .5))), y = top - h;
      px(c, x, y, w, h, col); px(c, x, y, w, 1, shade(col, .25));
      for (let wy = y + 3; wy < top - 2; wy += 3) for (let wx = x + 1; wx < x + w - 1; wx += 3) if (r() < .22) px(c, wx, wy, 1, 1, ['#00e5ff', '#ff2bd6', '#ffb627'][Math.floor(r() * 3)]);
      if (L && h > (top - y0) * .6) G.cySky.reds.push({x: x + (w >> 1), y: y - 1});
      x += w + (r() < .3 ? 2 : 0); } } }
// baked: cables strung between neighbouring buildings with a hanging lantern in the middle
function cyCables(c, r){ G.cyLan = []; const bs = G.blds.slice().sort((a, b) => a.streetY - b.streetY || a.bx - b.bx);
  for (let i = 0; i + 1 < bs.length; i++){ const a = bs[i], b = bs[i + 1]; if (a.streetY !== b.streetY) continue; const x0 = a.bx + a.bw + 1, x1 = b.bx - 1, y0 = a.by + 5, y1 = b.by + 5; if (x1 - x0 < 6) continue;
    for (let x = x0; x <= x1; x++){ const f = (x - x0) / (x1 - x0); px(c, x, y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * 4, 1, 1, '#2a2240'); }
    const mx = Math.round((x0 + x1) / 2), my = Math.round((y0 + y1) / 2 + 4), col = ['#ff2bd6', '#00e5ff', '#ffb627'][i % 3]; px(c, mx, my, 1, 2, '#2a2240'); px(c, mx - 1, my + 2, 3, 3, INK); px(c, mx, my + 3, 1, 1, col); G.cyLan.push({x: mx, y: my + 3, col}); } }
// baked: dim glass + neon edge lines + per-theme facade detail
function cyEdge(c, x, y, len, vert, n, a, r){ for (let i = 0; i < len;){ const l = Math.min(5 + Math.floor(r() * 10), len - i); if (r() > .3) px(c, vert ? x : x + i, vert ? y + i : y, vert ? 1 : l, vert ? l : 1, rgba(n, a)); i += l; } }
function cyFacade(c, B, fy){ const {bx, bw, base, theme} = B, n = cyNeon(B), h = base - fy; if (h < 8) return; const r = rng(bx * 7 + base);
  px(c, bx + 1, fy + 1, bw - 2, h - 2, 'rgba(10,4,30,.22)');
  cyEdge(c, bx + 1, fy + 1, h - 2, true, n, .4, r); cyEdge(c, bx + bw - 2, fy + 1, h - 2, true, n, .4, r); cyEdge(c, bx + 1, fy + 1, bw - 2, false, n, .28, r); cyEdge(c, bx + 1, base - 2, bw - 2, false, n, .25, r);
  if (theme === 'lab'){ for (let i = 0; i < bw / 8; i++){ const x = bx + 3 + Math.floor(r() * (bw - 8)), y = fy + 3 + Math.floor(r() * (h - 8)), L1 = 3 + Math.floor(r() * 6); px(c, x, y, L1, 1, rgba(n, .28)); px(c, x + L1, y, 1, 3 + Math.floor(r() * 3), rgba(n, .28)); if (r() < .4) px(c, x + L1, y, 1, 1, n); } }
  else if (theme === 'hive'){ for (let yy = fy + 7; yy < base - 3; yy += 9) if (r() < .6) px(c, bx + 2, yy, bw - 4, 1, rgba(n, .3)); }
  else if (theme === 'guild'){ cyEdge(c, bx + 2, fy + 3, bw - 4, false, n, .35, r); cyEdge(c, bx + 2, base - 4, bw - 4, false, n, .3, r); }
  else if (theme === 'hub'){ for (let xx = bx + 2; xx < bx + bw - 2; xx += 7) if (r() < .6) px(c, xx, fy + 1, 1, h - 4, rgba(n, .3)); }
  else if (theme === 'tower'){ for (let yy = fy + 6; yy < base - 4; yy += 8){ if (r() < .7) px(c, bx + 3, yy, 3, 1, rgba(n, .4)); if (r() < .7) px(c, bx + bw - 6, yy, 3, 1, rgba(n, .4)); } }
  /* cyGrime off (noir pass: too noisy) */ }
// the neon name plate under the building (title + status): dark plate so glow never washes the text out
function cyPlate(c, str, mx, y){ const w = tw(str) + 4; px(c, mx - Math.floor(w / 2), y - 1, w, 7, 'rgba(6,3,16,.82)'); }
function cyTitle(c, B, str, mx, y, hot, t){ const i = G.blds.indexOf(B), flick = !hot && Math.floor(t / 3) % G.blds.length === i && Math.floor(t * 12) % 3 === 0, n = cyNeon(B);
  cyPlate(c, str, mx, y); text(c, str, mx, y, hot ? '#ffffff' : flick ? shade(n, -.55) : n, 'center'); if (!flick) glowAt(c, mx, y + 2, Math.min(22, tw(str) / 2 + 5), n, hot ? .14 : .05); }
// under the bugs: haze, smog, reflections, puddles, steam, flying car, lanterns, aircraft lights, hologram ads
function cyUnder(c, t, dt){ if (VIEW !== 'city' || !G.blds || !cyOn()) return; const W = G.W, s = wxSun(), day = 1 - s.dark, sk = G.cySky, wet = WXS.wet;
  if (sk && sk.y1 - sk.y0 > 6){ const h = sk.y1 - sk.y0;
    if (day > .02) px(c, 0, sk.y0, W, h, rgba('#ff9a5a', .42 * day));
    for (let k = 0; k < 3; k++){ const x = ((t * (2 + k) + k * 90) % (W + 80)) - 60; px(c, x, sk.y0 + h * (.35 + .2 * k), 70, 3, rgba('#8a4aa0', .1)); }
    for (const q of sk.reds) if (Math.floor(t * .9 + q.x * .13) % 2 === 0){ px(c, q.x, q.y, 1, 1, '#ff3b3b'); glowAt(c, q.x, q.y, 4, '#ff3b3b', .3); }
    const ph = (t / 16) % 1, cy_ = sk.y0 + 6 + (Math.floor(t / 16) % 3) * Math.max(2, (h - 14) / 3); if (h > 14 && ph < .9){ const x = Math.round(ph / .9 * (W + 20) - 10); px(c, x, cy_, 3, 1, '#ffe28a'); px(c, x - 2, cy_, 2, 1, rgba('#ff2bd6', .6)); glowAt(c, x + 1, cy_, 5, '#ffe28a', .2); }
  }
  const dk = .4 + .6 * s.dark;
  G.blds.forEach((B, i) => { const n = cyNeon(B), mx = B.lx + Math.floor(B.lw / 2), a = (.03 + .2 * wet) * dk, sh = .6 + .4 * Math.sin(t * 2 + i), y = B.ly + B.lh + 1;
    px(c, mx - 12, y, 24, 3, rgba(n, a * sh)); px(c, mx - 5, y + 3, 10, 2, rgba(n, a * .8 * sh));
    if (i % 2 === 0){ const vy = Math.round(B.streetY), vx = mx + 14; px(c, vx - 2, vy, 4, 1, '#0e8fa0'); for (let k = 0; k < 4; k++){ const f = (t * .5 + k * .25 + i * .3) % 1; px(c, vx - 1 + Math.sin(f * 6 + k) * 2, vy - f * 12, 2, 1, rgba('#c8d0ff', .3 * (1 - f))); } }
    if (WXS.rain > .1) for (let k = 0; k < Math.ceil(WXS.rain * 4); k++) px(c, B.lx + (k * 17 + Math.floor(t * 30 * (k + 1))) % B.lw, B.ly + (t * 90 + k * 23) % B.lh, 1, 2, rgba(n, .55)); });
  for (const p of wxPuddleSet()){ const a = (.1 + .3 * wet) * dk * (.6 + .4 * Math.sin(t * 2 + p.ph)); px(c, p.x - p.w / 2, p.y + 1, p.w, 1, rgba(Math.floor(p.ph) % 2 ? '#ff2bd6' : '#00e5ff', a)); }
  for (const l of (G.cyLan || [])) glowAt(c, l.x, l.y, 7, l.col, .05 + .06 * s.dark);
  try { if (typeof cyLife === 'function') cyLife(c, t, s, wet); } catch(e){} if (typeof brUnder === 'function') brUnder(c, t); }
// roof effects + signs per building (all above the windows)
function cyBld(c, B, t, dt){ if (VIEW !== 'city' || !cyOn()) return; const n = cyNeon(B), cx = B.bx + Math.floor(B.bw / 2), fy = B.by + B.roofH, k = .5 + .5 * wxSun().dark, th = B.theme;
  if (th === 'vault'){ const pr = typeof AR !== 'undefined' && AR.price != null ? Number(AR.price) : null, up = typeof AR === 'undefined' || !(AR.dirV < 0), col = up ? '#39ff88' : '#ff4a5a', w = Math.min(34, B.bw - 4), x = cx - (w >> 1), y = B.by - 9;
    if (B.by - HDR > 12){ px(c, x - 1, y - 1, w + 2, 8, INK); px(c, x, y, w, 6, '#06140c'); skyTicker(c, 'QQQ ' + (pr == null ? '--' : pr.toFixed(2)) + (pr == null ? '' : up ? ' UP' : ' DN') + '   ', x + 1, y + 1, w - 2, t, col); glowAt(c, cx, y + 3, w * .6, col, .12 * k); } }
  else if (th === 'lab'){ const x = B.bx + 7, y = B.by - 10, f = Math.abs(Math.cos(t * .8)), w = 2 + Math.round(f * 3); px(c, x - w, y - 3, w * 2 + 1, 7, rgba(n, .25)); px(c, x - w, y - 3, w * 2 + 1, 1, n); px(c, x - w, y + 3, w * 2 + 1, 1, n); px(c, x - w, y - 3, 1, 7, n); px(c, x + w, y - 3, 1, 7, n); px(c, x, y - 3, 1, 7, rgba(n, .6)); glowAt(c, x, y, 9, n, .12 * k); }
  else if (th === 'tower' && B.beacon){ const bx0 = B.beacon.x, by0 = B.beacon.y; skyBeam(c, bx0, by0, Math.PI + Math.sin(t * .7) * .8, 42, 5, '#ffffff', .12 * k);
    for (let q = 0; q < 3; q++){ const rr = (t * 7 + q * 7) % 21, a = 1 - rr / 21; for (let d = 0; d < 14; d++){ const an = d / 14 * Math.PI; px(c, bx0 + Math.cos(an) * rr, by0 - Math.sin(an) * rr * .6, 1, 1, rgba(n, .6 * a)); } } }
  else if (th === 'workshop' || th === 'forge'){ if (B.chimney) for (let q = 0; q < 5; q++){ const f = (t * 1.4 + q * .21) % 1; px(c, B.chimney.x + Math.sin(q * 5.3) * f * 7, B.chimney.y - f * 10 + f * f * 9, 1, 1, rgba('#ffb040', 1 - f)); }
    if (th === 'workshop' && B.by - HDR > 8){ const gx = B.bx + 7, gy = B.by - 3, ph = Math.floor(t * 2) % 2; disc(c, gx, gy, 3, n); disc(c, gx, gy, 1, '#0b0810'); for (const [a, b] of (ph ? [[-4, 0], [4, 0], [0, -4], [0, 4]] : [[-3, -3], [3, 3], [-3, 3], [3, -3]])) px(c, gx + a, gy + b, 1, 1, n); glowAt(c, gx, gy, 8, n, .12 * k); } }
  else if (th === 'hub'){ glowAt(c, cx, fy + 12, 16, n, (.05 + .05 * Math.sin(t * 2.4)) * k); if (B.antenna) glowAt(c, B.antenna.x, B.antenna.y, 6, n, .3 * k * (Math.floor(t * 2) % 2 ? 1 : .4)); }
  else if (th === 'guild'){ glowAt(c, cx, fy - 2, 14, n, .05 * k); }
  else if (th === 'hive'){ const str = 'THE HIVE', step = 6, y0 = fy + 3, x = B.bx - 6;
    if (B.bx - B.lx >= 7 && B.ly + B.lh - 17 - y0 >= 8 * step){ const bad = Math.floor(t / 5) % 8, fl = Math.floor(t * 10) % 6 === 0; px(c, x - 1, y0 - 1, 5, 8 * step, 'rgba(6,3,16,.82)'); px(c, x + 3, y0 - 1, 1, 8 * step, rgba(n, .5));
      for (let i = 0; i < 8; i++) if (str[i] !== ' ') text(c, str[i], x, y0 + i * step, i === bad && fl ? shade(n, -.6) : n); glowAt(c, x + 1, y0 + 24, 14, n, .12 * k); } } }
// ================================================================ PASS 2: crowded, grimy, lived-in (filler is baked once per layout by cyCity; cyLife animates the small bits)
const CYP = {con: ['#2c2a34', '#38323a', '#332d2a', '#2a302f', '#403630', '#34312e', '#3d2e2b', '#2c3330'], rust: ['#7a4a28', '#8f5530', '#6a3a22'], tarp: ['#35564a', '#5a3548', '#454a6a', '#6a5a2a', '#3a4a58', '#6a3a30'],
  pal: ['#7a6a58', '#5a6a70', '#6a5a4a', '#4a5058', '#7a5a5a', '#586a50', '#3a3a44', '#8a7a60'], cloth: ['#8a4a4a', '#4a6a8a', '#8a8a4a', '#6a8a5a', '#9a9a9a', '#8a5a8a'], ped: ['#6a6a74', '#7a5a4a', '#5a6a5a', '#8a7a5a', '#5a5a7a', '#7a4a4a', '#4a5a6a', '#8a8a8a'], neon: ['#ff2bd6', '#39ff88', '#ffb627', '#00e5ff']};
const cyPick = (r, a) => a[Math.floor(r() * a.length)];
const cyH = n => { n = Math.imul((n | 0) ^ ((n | 0) >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function cyNewF(){ return {win: [], ac: [], vent: [], ant: [], ad: [], spark: [], steam: [], lamp: [], anch: [], trash: [], stalls: [], top: [], sign: [], rail: null, peds: [], drones: [], bike: null, rats: [], cat: null, lt: 0, hs: [], lanes: []}; }
// window: dark frame baked here, lit overlay drawn by cyLife (more lit at night). k: 0 yellow, 1 TV blue, 2 dead, 3 magenta
function cyWin(c, F, r, x, y, k){ px(c, x, y, 2, 2, '#0a0810'); F.win.push({x, y, k: k !== undefined ? k : (r() < .07 ? 1 : r() < .2 ? 2 : r() < .12 ? 3 : 0), th: r()}); }
// per-building grime: stains, rust, pipes, vents, patch panels, boarded windows, tags, a half-dead neon sign, bolted-on rooms, junk on the roof
function cyGrime(c, B, fy, r, n){ const {bx, bw, base, by, theme} = B, F = G.cyF, h = base - fy; if (!F || h < 14 || bw < 16) return;
  const solid = B.wins.concat(B.deco || [], B.hwins || []).map(w => ({x: w.x - 2, y: w.y - 2, w: w.w + 4, h: w.h + 4})); solid.push({x: B.door.x - 8, y: base - 15, w: 16, h: 15});
  const ok = (x, y, w, hh) => { if (x < bx + 2 || x + w > bx + bw - 2 || y < fy + 2 || y + hh > base - 3) return false; for (const s of solid) if (x < s.x + s.w && x + w > s.x && y < s.y + s.h && y + hh > s.y) return false; return true; };
  const put = (w, hh) => { for (let i = 0; i < 10; i++){ const x = bx + 2 + Math.floor(r() * Math.max(1, bw - 4 - w)), y = fy + 3 + Math.floor(r() * Math.max(1, h - 8 - hh)); if (ok(x, y, w, hh)) return {x, y}; } return null; };
  for (let i = 0; i < Math.ceil(bw / 6); i++){ const x = bx + 2 + Math.floor(r() * (bw - 4)); px(c, x, fy + 2, 1 + (r() < .3 ? 1 : 0), 5 + Math.floor(r() * Math.min(18, h - 8)), 'rgba(18,10,6,.32)'); }
  for (let i = 0; i < Math.ceil(bw / 12); i++){ const x = bx + 2 + Math.floor(r() * (bw - 4)), y = fy + 3 + Math.floor(r() * 7); px(c, x, y, 1, 3 + Math.floor(r() * 8), rgba('#a85a20', .5)); px(c, x - 1, y, 3, 1, rgba('#a85a20', .35)); }
  px(c, bx + 1, base - 6, bw - 2, 4, 'rgba(10,6,4,.25)');
  if (r() < .75){ const x = r() < .5 ? bx + 3 : bx + bw - 4; for (let yy = fy + 3; yy < base - 7; yy++) if (ok(x, yy, 2, 1)) px(c, x, yy, 1, 1, (yy - fy) % 6 === 0 ? '#7a7080' : '#4a4352'); }
  for (let i = 0; i < 3; i++){ const q = put(4, 3); if (!q) continue; px(c, q.x, q.y, 4, 3, INK); px(c, q.x + 1, q.y, 2, 3, '#4c4654'); px(c, q.x + 1, q.y + 1, 2, 1, '#26222c'); if (r() < .5) F.vent.push({x: q.x + 2, y: q.y}); }
  for (let i = 0; i < 3; i++){ const q = put(4 + Math.floor(r() * 2), 3), col = cyPick(r, CYP.pal); if (!q) continue; px(c, q.x, q.y, 5, 3, shade(col, -.45)); px(c, q.x, q.y, 4, 2, col); px(c, q.x, q.y, 4, 1, shade(col, .2)); px(c, q.x + 3, q.y + 1, 1, 1, INK); }
  for (let i = 0; i < 2; i++){ const q = put(5, 4); if (!q) continue; px(c, q.x, q.y, 5, 4, '#1a1410'); px(c, q.x, q.y + 1, 5, 1, '#5a4630'); px(c, q.x, q.y + 3, 5, 1, '#4a3a28'); px(c, q.x + 2, q.y, 1, 4, '#6a5238'); }
  if (bw >= 22) for (let i = 0; i < 2; i++){ const q = put(12, 7); if (!q) continue; let x = q.x, y = q.y + 3, col = cyPick(r, CYP.neon); for (let k = 0; k < 10; k++){ px(c, x, y, 1, 1, rgba(col, .7)); const d = Math.floor(r() * 4); x += d === 0 ? 1 : d === 1 ? 1 : 0; y += d === 2 ? -1 : d === 3 ? 1 : 0; y = Math.max(q.y, Math.min(q.y + 6, y)); } }
  { const str = ['HOTEL', 'NOODLE', 'CLUB', 'PAWN', 'LOANS', 'TEA 24H', 'ARCADE', 'CLINIC'][Math.floor(r() * 8)], q = put(tw(str) + 3, 7); if (q){ px(c, q.x, q.y, tw(str) + 3, 7, INK); px(c, q.x + 1, q.y + 1, tw(str) + 1, 5, '#120a18'); F.sign.push({x: q.x + 2, y: q.y + 1, str, n, bad: Math.floor(r() * str.length), i: F.sign.length}); } }
  for (const side of [-1, 1]){ const room = side < 0 ? bx - B.lx : (B.lx + B.lw) - (bx + bw); if (room < 8 || base - 18 - (fy + 6) < 7 || r() < .2) continue;
    const ax = side < 0 ? bx - 5 : bx + bw, ay = fy + 6 + Math.floor(r() * Math.max(1, base - fy - 30)), col = cyPick(r, CYP.con); px(c, ax, ay, 5, 7, INK); px(c, ax + 1, ay + 1, 3, 5, col); px(c, ax + 1, ay + 1, 3, 1, shade(col, .2)); cyWin(c, F, r, ax + 1, ay + 3); px(c, ax + (side < 0 ? 0 : 4), ay - 2, 1, 2, '#4a4352'); }
  if (theme === 'vault' || theme === 'tower' || theme === 'hub'){ const ry = theme === 'vault' ? fy - 3 : fy - 1;
    [bx + 2, bx + bw - 9].forEach((sx, j) => { const k = Math.floor(r() * 5);
      if (k === 0){ px(c, sx, ry - 5, 5, 4, INK); px(c, sx + 1, ry - 4, 3, 2, '#6a5a48'); px(c, sx + 1, ry - 1, 1, 1, INK); px(c, sx + 3, ry - 1, 1, 1, INK); }
      else if (k === 1){ px(c, sx + 1, ry - 5, 3, 3, INK); px(c, sx + 2, ry - 4, 1, 1, '#9a9aa4'); px(c, sx + 2, ry - 2, 1, 2, INK); }
      else if (k === 2){ px(c, sx + 1, ry - 8, 1, 8, INK); px(c, sx - 1, ry - 6, 5, 1, INK); px(c, sx, ry - 4, 3, 1, INK); F.ant.push({x: sx + 1, y: ry - 9}); F.anch.push({x: sx + 1, y: ry - 6}); }
      else if (k === 3){ px(c, sx, ry - 4, 7, 4, INK); px(c, sx + 1, ry - 3, 5, 3, '#5a4a38'); px(c, sx + 2, ry - 2, 1, 1, '#0a0810'); px(c, sx + 4, ry - 2, 1, 1, '#0a0810'); px(c, sx - 1, ry - 5, 9, 1, '#6a3a30'); F.top.push({x: sx + 3, y: ry - 5}); }
      else { px(c, sx, ry - 3, 7, 3, INK); px(c, sx + 1, ry - 2, 5, 2, '#3a2a1c'); for (let q = 0; q < 4; q++) px(c, sx + 1 + q * 2, ry - 3 - (q & 1), 1, 1 + (q & 1), '#3a6a3a'); }
      if (j === 0 && !F.top.length) F.top.push({x: sx + 2, y: ry - 5}); }); } }
// baked: dense unclickable filler packed into every free pocket + market row + rail line + cables (called at the end of buildCity)
function cyCity(c, r){ const {W, H} = G, F = G.cyF; if (!F || !G.blds.length) return; const o = new Uint8Array(W * H), top = G.cySky ? G.cySky.y1 : Math.min(...G.blds.map(B => B.ly)), py = G.plazaY, h = G.hub, tk = G.tick, tkY = tk ? tk.y : H - 8, hs = (G.roads && G.roads.hs) || [];
  const mark = (x, y, w, hh) => { const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y)), x1 = Math.min(W, Math.ceil(x + w)), y1 = Math.min(H, Math.ceil(y + hh)); for (let yy = y0; yy < y1; yy++) o.fill(1, yy * W + x0, yy * W + x1); };
  const free = (x, y, w, hh) => { if (x < 0 || y < 0 || x + w > W || y + hh > H) return false; for (let yy = y; yy < y + hh; yy++){ const b = yy * W; for (let xx = x; xx < x + w; xx++) if (o[b + xx]) return false; } return true; };
  mark(0, 0, W, top); for (const B of G.blds){ mark(B.lx - 1, B.ly - 1, B.lw + 2, B.lh + 2); mark(B.bx - 3, B.by - 14, B.bw + 6, 14); for (const vx of [B.lx - STREET / 2, B.lx + B.lw + STREET / 2]) mark(vx - 3, B.ly - 4, 7, B.lh + 8); }
  for (const y of hs) mark(0, y - 4, W, 9);
  mark(0, py - 1, W, 2); if (h){ mark(h.x - 16, py, h.w + 30, H - py); if (h.x - 22 > tw('CLICK A BUILDING TO GO IN') + 8) mark(4, py + 6, tw('CLICK A BUILDING TO GO IN') + 4, 9); } for (const x of (G.poles || [])) mark(x - 3, py + 2, 7, 26);
  mark(0, tkY - 4, W, H - tkY + 4); mark(W - 100, tkY - 26, 100, 26);
  const gnd = (x, yb, w) => px(c, x, yb, w, 1, 'rgba(0,0,0,.5)');
  // ---- market row on the plaza ground: stalls under tarps, vending machines, crates, trash, a dead car
  const yb = tkY - 5, stall = (x, w, label, col, kind) => { const hh = 22; px(c, x, yb - 5, w, 5, INK); px(c, x + 1, yb - 4, w - 2, 3, '#4a3a2e'); px(c, x, yb - 6, w, 1, '#6a5a48'); px(c, x, yb - 13, 1, 8, INK); px(c, x + w - 1, yb - 13, 1, 8, INK);
    px(c, x - 1, yb - 15, w + 2, 3, INK); for (let i = 0; i < w; i++){ px(c, x + i, yb - 14, 1, 2, (i >> 1) & 1 ? col : shade(col, -.35)); if ((i >> 1) & 1) px(c, x + i, yb - 12, 1, 1, shade(col, -.2)); }
    px(c, x, yb - 22, w, 7, INK); px(c, x + 1, yb - 21, w - 2, 5, '#120a18'); F.ad.push({x: x + Math.floor(w / 2), y: yb - 20, str: label, col, w, gy: yb + 1, i: F.ad.length}); F.stalls.push({x: x + Math.floor(w / 2), w});
    if (kind === 'noodle'){ px(c, x + 3, yb - 8, 5, 3, INK); px(c, x + 4, yb - 9, 3, 2, '#8a8a92'); px(c, x + 5, yb - 9, 1, 1, '#e8d8a0'); F.steam.push({x: x + 5, y: yb - 10, a: .35}); px(c, x + w - 6, yb - 8, 3, 2, '#c8b890'); px(c, x + w - 5, yb - 7, 1, 1, '#a04030'); }
    else if (kind === 'repair'){ px(c, x + 2, yb - 8, 4, 2, '#6a6a74'); px(c, x + 7, yb - 9, 2, 3, '#8a4a30'); px(c, x + w - 6, yb - 8, 4, 2, '#4a5a6a'); px(c, x + 4, yb - 7, 1, 1, '#00e5ff'); px(c, x + w - 3, yb - 10, 1, 4, '#2a2240'); F.spark.push({x: x + w - 3, y: yb - 10, seed: x}); }
    else { for (let i = 0; i < Math.floor((w - 4) / 4); i++){ px(c, x + 2 + i * 4, yb - 9, 3, 4, ['#39ff88', '#ffb627', '#ff4fa8', '#00e5ff'][i % 4]); px(c, x + 2 + i * 4, yb - 9, 3, 1, INK); } }
    gnd(x, yb, w); };
  const items = [() => { const l = 'NOODLES 24H'; return [tw(l) + 4, x => stall(x, tw(l) + 4, l, '#c8742a', 'noodle')]; }, () => { const l = 'BUG REPAIR'; return [tw(l) + 4, x => stall(x, tw(l) + 4, l, '#3a8a9a', 'repair')]; }, () => { const l = 'VOLT TEA'; return [tw(l) + 4, x => stall(x, tw(l) + 4, l, '#5a8a4a', 'tea')]; },
    () => [7, x => { px(c, x, yb - 12, 7, 12, INK); px(c, x + 1, yb - 11, 5, 10, '#2a3a4a'); px(c, x + 1, yb - 11, 5, 3, '#3a8a9a'); for (let k = 0; k < 6; k++) px(c, x + 1 + (k % 2) * 3, yb - 7 + (k >> 1) * 2, 2, 1, cyPick(r, CYP.neon)); px(c, x + 5, yb - 4, 1, 1, '#ff3b3b'); gnd(x, yb, 7); }],
    () => [9, x => { for (const [dx, dy, ww] of [[0, 0, 8], [1, -6, 6], [5, -6, 4]]){ px(c, x + dx, yb - 6 + dy + 6 - 0, ww, 6, INK); px(c, x + dx + 1, yb - 5 + dy + 6, ww - 2, 4, '#6a4a30'); px(c, x + dx + 1, yb - 5 + dy + 6, ww - 2, 1, '#8a6a44'); } gnd(x, yb, 9); }],
    () => [10, x => { for (let k = 0; k < 5; k++){ const bx_ = x + k * 2 - (k > 2 ? 1 : 0), by_ = yb - 4 - (k % 2) * 2; disc(c, bx_ + 2, by_ + 1, 2, INK); disc(c, bx_ + 2, by_ + 1, 1, ['#1a1a22', '#2a2a30', '#22301f'][k % 3]); } F.trash.push({x: x + 5, y: yb - 1}); gnd(x, yb, 10); }],
    () => [22, x => { px(c, x, yb - 8, 22, 6, INK); px(c, x + 1, yb - 7, 20, 4, '#2e4a50'); px(c, x + 4, yb - 11, 11, 4, INK); px(c, x + 5, yb - 10, 9, 3, '#1a2a30'); px(c, x + 8, yb - 10, 1, 3, '#2e4a50'); px(c, x + 15, yb - 12, 6, 1, '#2e4a50'); px(c, x + 1, yb - 7, 4, 1, '#7a4a28'); px(c, x + 16, yb - 6, 4, 2, '#7a4a28'); px(c, x + 3, yb - 3, 4, 3, INK); px(c, x + 15, yb - 3, 4, 3, INK); px(c, x + 3, yb - 2, 4, 1, '#2a2a30'); F.steam.push({x: x + 17, y: yb - 12, a: .2}); gnd(x, yb, 22); }]];
  let q = 0; for (const [x0, x1] of h ? [[4, h.x - 18], [h.x + h.w + 14, W - 4]] : [[4, W - 4]]){ let x = x0 + Math.floor(r() * 3); while (x < x1 - 6){ const it = items[q++ % items.length](); if (x + it[0] > x1){ x += 3; if (q > 40) break; continue; } if (free(x, yb - 22, it[0], 23)){ it[1](x); mark(x, yb - 23, it[0] + 1, 24); x += it[0] + 1 + Math.floor(r() * 2); } else x += 3; } }
  // ---- shanty stacks: container homes piled up, windows, balconies, ladders, AC, laundry, tarps and roof junk
  const shanty = (x, y, w, hh) => { const rs = hh >= 13 ? 5 : 3; let yb2 = y + hh, k = 0, tx = x, tw_ = w, ty = y + hh; px(c, x, y + hh, w, 1, 'rgba(0,0,0,.4)');
    while (yb2 - (y + rs) >= 5){ const bh = Math.min(yb2 - (y + rs), 5 + Math.floor(r() * 4)); if (bh < 5) break; const inset = k ? Math.floor(r() * 3) : 0, bxx = x + Math.min(inset, w - 4), bww = Math.max(4, w - inset - Math.floor(r() * 3)), byy = yb2 - bh, col = r() < .2 ? cyPick(r, CYP.rust) : cyPick(r, CYP.con);
      px(c, bxx, byy, bww, bh, INK); px(c, bxx + 1, byy + 1, bww - 2, bh - 2, col); px(c, bxx + 1, byy + 1, bww - 2, 1, shade(col, .14));
      if (r() < .45) for (let xx = bxx + 2; xx < bxx + bww - 2; xx += 2) px(c, xx, byy + 2, 1, bh - 3, shade(col, -.14));
      for (let wx = bxx + 2; wx + 2 <= bxx + bww - 2; wx += 3 + Math.floor(r() * 2)) if (r() < .6){ if (r() < .12){ px(c, wx, byy + 2, 2, 2, '#1a1410'); px(c, wx, byy + 2, 2, 1, '#5a4630'); } else cyWin(c, F, r, wx, byy + 2); }
      if (r() < .25){ px(c, bxx - 1, byy + bh - 2, bww + 2, 1, '#5a5060'); for (let xx = bxx; xx < bxx + bww; xx += 2) px(c, xx, byy + bh - 3, 1, 1, '#3a3442'); }
      if (r() < .2) for (let yy = byy + 1; yy < byy + bh; yy++) px(c, bxx + bww - 1 + ((yy & 1) ? 1 : 0), yy, 1, 1, '#6a6070');
      if (r() < .25 && bww >= 6){ px(c, bxx + bww - 1, byy + 2, 3, 2, INK); px(c, bxx + bww, byy + 2, 2, 1, '#7a7a82'); F.ac.push({x: bxx + bww + 1, y: byy + 4, s: r()}); }
      if (r() < .35) px(c, bxx + 1 + Math.floor(r() * (bww - 2)), byy + 1, 1, Math.max(1, Math.floor(bh * .8)), rgba('#8a4a20', .5));
      if (r() < .3) px(c, bxx + 1 + Math.floor(r() * (bww - 3)), byy + bh - 3, 3, 2, cyPick(r, CYP.pal));
      if (r() < .18 && bww >= 8){ px(c, bxx - 2, byy + 3, bww + 4, 1, '#1a1426'); let cx_ = bxx - 1; while (cx_ < bxx + bww + 1){ px(c, cx_, byy + 4, 2, 2 + (r() < .4 ? 1 : 0), cyPick(r, CYP.cloth)); cx_ += 3 + Math.floor(r() * 2); } F.anch.push({x: bxx - 2, y: byy + 3}, {x: bxx + bww + 1, y: byy + 3}); }
      tx = bxx; tw_ = bww; ty = byy; yb2 -= bh; k++; }
    const m = Math.floor(r() * 6), a = tx, b = tx + tw_;
    if (m === 0){ px(c, a - 1, ty - 2, tw_ + 2, 2, INK); px(c, a, ty - 2, tw_, 1, cyPick(r, CYP.tarp)); px(c, a + 1, ty - 1, tw_ - 2, 1, shade('#3a3a44', -.2)); }
    else if (m === 1 && rs >= 5){ px(c, a + 1, ty - 5, 4, 4, INK); px(c, a + 2, ty - 4, 2, 2, '#6a5a48'); px(c, a + 1, ty - 1, 1, 1, INK); px(c, a + 4, ty - 1, 1, 1, INK); }
    else if (m === 2 && rs >= 5){ px(c, a + 2, ty - 4, 3, 3, INK); px(c, a + 3, ty - 3, 1, 1, '#9a9aa4'); px(c, a + 3, ty - 1, 1, 1, INK); }
    else if (m === 3 && rs >= 5){ px(c, a + 2, ty - 5, 1, 5, INK); px(c, a + 1, ty - 3, 3, 1, INK); F.ant.push({x: a + 2, y: ty - 6}); F.anch.push({x: a + 2, y: ty - 4}); }
    else if (m === 4){ for (let xx = a; xx < b; xx++) px(c, xx, ty - 1 - (xx & 1 ? 0 : 1) + 1, 1, 1, '#5a5a62'); px(c, a, ty - 1, tw_, 1, INK); }
    else { px(c, a, ty - 2, tw_, 2, INK); px(c, a + 1, ty - 1, tw_ - 2, 1, '#3a5a2e'); }
    if (hh >= 13) F.anch.push({x: a, y: ty - 1}, {x: b - 1, y: ty - 1}); if (!F.cat && hh >= 15 && tw_ >= 6) F.cat = {x: a + 2, y: ty - 1}; };
  const tries = Math.min(12000, Math.floor(W * H / 14));
  for (let i = 0; i < tries; i++){ const big = i < tries * .6, w = big ? 7 + Math.floor(r() * 9) : 4 + Math.floor(r() * 5), hh = big ? 13 + Math.floor(r() * 16) : 8 + Math.floor(r() * 6), x = Math.floor(r() * (W - w)), y = Math.floor(r() * (H - hh)); if (free(x, y, w, hh)){ shanty(x, y, w, hh); mark(x, y, w + (r() < .5 ? 0 : 1), hh); } }
  for (let y = top + 1; y < H - 2; y += 2) for (let x = 1; x < W - 3; x += 2) if (!o[y * W + x] && !o[y * W + x + 1] && r() < .55){ const k = r(); if (k < .3){ px(c, x, y, 2, 2, INK); px(c, x, y, 2, 1, cyPick(r, CYP.pal)); } else if (k < .5){ px(c, x, y, 1, 1, '#3a2a1c'); px(c, x + 1, y, 1, 1, '#1a1410'); } else if (k < .62){ disc(c, x + 1, y + 1, 1, '#1a1a22'); F.trash.push({x, y}); } else px(c, x, y, 1, 1, '#241c2c'); }
  // ---- rail line across the sky strip on rusty pillars
  const sk = G.cySky; if (sk && sk.y1 - sk.y0 >= 18){ const ry = sk.y0 + Math.max(8, Math.round((sk.y1 - sk.y0) * .42)); F.rail = {y: ry};
    px(c, 0, ry, W, 3, INK); px(c, 0, ry + 1, W, 1, '#6a4a38'); px(c, 0, ry + 2, W, 1, '#3a2a24'); for (let x = 0; x < W; x += 4) px(c, x, ry - 1, 1, 1, '#7a6a58');
    for (let x = 6 + Math.floor(r() * 10); x < W; x += 24 + Math.floor(r() * 10)){ px(c, x, ry + 3, 3, sk.y1 - ry - 3, INK); px(c, x + 1, ry + 3, 1, sk.y1 - ry - 3, '#7a4a28'); for (let y = ry + 6; y < sk.y1 - 3; y += 6){ px(c, x - 1, y, 5, 1, '#5a3a26'); } } }
  // ---- sickly street lamps on the road edges
  for (const y of hs) for (let x = 14 + Math.floor(r() * 20); x < W - 6; x += 70 + Math.floor(r() * 40)){ if (G.roads.vs.some(v => Math.abs(v - x) < 8)) continue; px(c, x, y - 2, 1, 7, INK); px(c, x - 1, y - 3, 3, 1, '#4a4352'); F.lamp.push({x, y: y - 2, i: F.lamp.length}); }
  // ---- grimy asphalt: stains, manholes, trash
  for (const y of hs) for (let x = 3; x < W - 8; x += 9 + Math.floor(r() * 14)){ const k = r(); if (k < .4) px(c, x, y + (r() < .5 ? -3 : 2), 3 + Math.floor(r() * 5), 2, 'rgba(0,0,0,.28)'); else if (k < .55){ disc(c, x, y + 2, 2, '#0a0810'); px(c, x - 1, y + 2, 3, 1, '#2a2430'); } else if (k < .8) px(c, x, y + (r() < .5 ? -3 : 3), 1, 1, cyPick(r, CYP.pal)); else px(c, x, y - 3, 2, 1, 'rgba(60,40,20,.5)'); }
  // ---- tangled cables between anchors (stack tops, roof corners, poles)
  for (const B of G.blds) F.anch.push({x: B.bx + 2, y: B.by + 4}, {x: B.bx + B.bw - 2, y: B.by + 4}); F.anch.push(...(F.lamp.map(l => ({x: l.x, y: l.y - 1}))));
  const an = F.anch.slice().sort((p, q) => p.x - q.x || p.y - q.y), cab = (a, b, col) => { const dx = b.x - a.x, sag = Math.max(1, Math.abs(dx) * .1) + 1; for (let x = 0; x <= Math.abs(dx); x++){ const f = Math.abs(dx) ? x / Math.abs(dx) : 0; px(c, a.x + (dx < 0 ? -x : x), a.y + (b.y - a.y) * f + Math.sin(f * Math.PI) * sag, 1, 1, col); } };
  for (let i = 0; i < an.length; i++){ let n = 0; for (let j = i + 1; j < an.length && n < 2; j++){ const a = an[i], b = an[j]; if (b.x - a.x > 62) break; if (b.x - a.x < 8 || Math.abs(b.y - a.y) > 26) continue; if (r() < (n ? .35 : .75)){ n++; cab(a, b, r() < .12 ? '#3a5a6a' : r() < .5 ? '#1c1628' : '#2e2640'); if (F.spark.length < 10 && r() < .06) F.spark.push({x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2 + Math.abs(b.x - a.x) * .1 + 1), seed: i}); } } }
  F.hs = hs; F.lanes = hs.map(y => y + (r() < .5 ? -3 : 3)); if (tk) F.lanes.push(tkY - 2); F.W = W;
  const np = Math.max(15, Math.min(30, Math.round(W / 26)));
  for (let i = 0; i < np; i++){ const ln = F.lanes[i % F.lanes.length]; F.peds.push({x: r() * W, y: ln, dir: r() < .5 ? -1 : 1, v: 5 + r() * 7, col: cyPick(r, CYP.ped), hood: i === 3, pause: 0, s: r() * 9, h: 4 + Math.floor(r() * 2), w: r() < .4 ? 2 : 1, umb: r() < .5, plaza: !!tk && i % F.lanes.length === F.lanes.length - 1, cl: cyPick(r, CYP.neon)}); }
  for (let i = 0; i < 4; i++) F.drones.push({x: r() * W, y: top + 4 + r() * Math.max(10, H - top - 40), v: 8 + r() * 10, dir: r() < .5 ? -1 : 1, ph: r() * 6});
  F.bike = {x: -30, y: hs.length ? hs[Math.min(1, hs.length - 1)] + 2 : top + 10, dir: 1, wait: 6};
  for (let i = 0; i < Math.min(5, F.trash.length); i++){ const t0 = F.trash[Math.floor(r() * F.trash.length)]; F.rats.push({x: t0.x, y: t0.y, hx: t0.x, ph: r() * 6}); } }
// animated bits (under the bugs): lit windows, tv glow, ads, steam, sparks, drips, rail train, peds, drones, bike, cat, rats
function cyLife(c, t, s, wet){ const F = G.cyF; if (!F || !F.W) return; const W = G.W, dt = Math.min(.1, F.lt ? t - F.lt : .03), dk = s.dark; F.lt = t; const rain = WXS.rain > .12 || WXS.snow > .35;
  const lit = .12 + .62 * dk; for (let i = 0; i < F.win.length; i++){ const w = F.win[i]; if (w.k === 2 || w.th > lit) continue;
    let col = w.k === 1 ? ['#3a8ac8', '#6ab8e8', '#2a5a8a'][Math.floor(t * 6 + i) % 3] : w.k === 3 ? '#a8508a' : (w.th < lit * .3 ? '#c8a448' : '#8a6a2a'); px(c, w.x, w.y, 2, 2, col); if (w.k === 1 && dk > .3) glowAt(c, w.x + 1, w.y + 1, 5, '#3a8ac8', .1); }
  for (const a of F.ad){ const fr = Math.floor(t * 1.6 + a.i) % 2, off = cyH(Math.floor(t * 8) + a.i * 31) < .03; text(c, a.str, a.x, a.y, off ? '#2a2234' : fr ? a.col : shade(a.col, -.4), 'center', null); if (!off) glowAt(c, a.x, a.y + 2, Math.min(14, a.w / 2 + 3), a.col, .05 + .04 * dk); if (wet > .1) px(c, a.x - (a.w >> 1) + 1, a.gy, a.w - 2, 2, rgba(a.col, .22 * wet)); }
  for (const s_ of F.sign){ const on = cyH(Math.floor(t * 3) + s_.i * 17) > .08; if (!on) continue; for (let i = 0; i < s_.str.length; i++) text(c, s_.str[i], s_.x + i * 4, s_.y, i === s_.bad ? shade(s_.n, -.75) : shade(s_.n, -.15), 'left', null); }
  for (const q of F.ac){ const f = (t * .7 + q.s * 3) % 1; px(c, q.x, q.y + f * 6, 1, 1, rgba('#8ab4d0', .6 * (1 - f))); }
  for (const q of F.ant) if (Math.floor(t * .8 + q.x * .1) % 2 === 0) px(c, q.x, q.y, 1, 1, '#ff3b3b');
  for (const q of F.vent) for (let k = 0; k < 3; k++){ const f = (t * .45 + k * .33 + q.x * .1) % 1; px(c, q.x + Math.sin(f * 6 + k) * 2, q.y - f * 9, 2, 1, rgba('#c8d0ff', .22 * (1 - f))); }
  for (const q of F.steam) for (let k = 0; k < 4; k++){ const f = (t * .55 + k * .25 + q.x * .13) % 1; px(c, q.x + Math.sin(f * 6 + k) * 2, q.y - f * 12, 2, 1, rgba('#d8dcff', q.a * (1 - f))); }
  for (const q of F.spark){ const n = Math.floor(t * 9); if (cyH(n * 7 + q.seed) < .1){ for (let k = 0; k < 3; k++) px(c, q.x + Math.floor(cyH(n + k * 5 + q.seed) * 7) - 3, q.y + Math.floor(cyH(n * 3 + k) * 5) - 1, 1, 1, k ? '#ffb040' : '#ffffff'); glowAt(c, q.x, q.y, 6, '#ffd166', .25); } }
  for (const l of F.lamp){ const fl = l.i % 3 === 0 ? cyH(Math.floor(t * 10) + l.i * 7) > .35 : cyH(Math.floor(t * 2) + l.i * 5) > .04; if (fl){ px(c, l.x - 1, l.y - 3, 3, 1, '#d8e07a'); glowAt(c, l.x, l.y + 2, 13, '#c8d870', .07 + .13 * dk); } }
  if (F.rail){ const ph = t % 40, run = 7.5; if (ph < run){ const p = ph / run, dir = Math.floor(t / 40) % 2 ? -1 : 1, hd = dir > 0 ? -50 + p * (W + 100) : W + 50 - p * (W + 100), y = F.rail.y - 6 + (Math.floor(t * 18) % 2 ? 1 : 0) - 0;
      for (let k = 0; k < 3; k++){ const x = Math.round(hd - dir * k * 16); px(c, x, y, 14, 6, INK); px(c, x + 1, y + 1, 12, 4, k === 0 ? '#5a4a56' : '#4a4658'); px(c, x + 1, y + 1, 12, 1, '#7a7080'); for (let q = 0; q < 4; q++) px(c, x + 2 + q * 3, y + 2, 2, 2, (q + k) % 5 === 3 ? '#2a2630' : '#e8c870'); px(c, x + 14, y + 4, 2, 1, INK); }
      glowAt(c, hd + dir * 6, F.rail.y - 2, 12, '#e8c870', .1); px(c, Math.round(hd - dir * 38), F.rail.y + 3, 1, 1, '#ffb040'); } }
  for (const p of F.peds){ if (p.pause > 0) p.pause -= dt; else { p.x += p.dir * p.v * dt; if (p.x > W + 4) p.x = -3; if (p.x < -4) p.x = W + 3; if (cyH(Math.floor(t * 2) * 13 + Math.floor(p.s * 100)) < .006) p.dir = -p.dir;
      if (p.plaza) for (const st of F.stalls) if (Math.abs(p.x - st.x) < 1.2 && p.pause <= 0 && cyH(Math.floor(p.s * 1000) + Math.floor(t)) < .3){ p.pause = 2 + cyH(Math.floor(t * 7)) * 3; p.x += p.dir * 2; } }
    const x = Math.round(p.x), y = p.y, st = Math.floor(t * 4 + p.s) % 2, head = p.hood ? '#19e6ff' : '#9a7a64'; px(c, x, y - p.h, 1, 1, head); px(c, x - (p.w > 1 ? 0 : 0), y - p.h + 1, p.w, p.h - 2, p.col); px(c, x, y - 1, 1, 1, '#1a1a22'); if (p.w > 1) px(c, x + 1, y - (st ? 1 : 0), 1, 1, '#1a1a22');
    if (p.hood) glowAt(c, x, y - p.h, 5, '#19e6ff', .2); if (rain && p.umb){ px(c, x - 2, y - p.h - 2, 5, 1, p.cl); px(c, x - 1, y - p.h - 3, 3, 1, shade(p.cl, -.3)); } }
  for (const d of F.drones){ d.x += d.dir * d.v * dt; if (d.x > W + 6) d.x = -6; if (d.x < -6) d.x = W + 6; const x = Math.round(d.x), y = Math.round(d.y + Math.sin(t * 2 + d.ph) * 1.5); px(c, x - 1, y, 3, 1, '#3a3844'); px(c, x - 2, y - 1, 1, 1, Math.floor(t * 30 + d.ph) % 2 ? '#6a6a76' : '#2a2a34'); px(c, x + 2, y - 1, 1, 1, Math.floor(t * 30 + d.ph) % 2 ? '#2a2a34' : '#6a6a76'); px(c, x, y + 1, 1, 1, Math.floor(t * 2 + d.ph) % 2 ? '#ff3b3b' : '#00e5ff'); glowAt(c, x, y + 1, 5, '#00e5ff', .08); }
  const b = F.bike; if (b){ if (b.wait > 0) b.wait -= dt; else { b.x += b.dir * 38 * dt; if (b.x > W + 30 || b.x < -30){ b.dir = -b.dir; b.wait = 12 + cyH(Math.floor(t)) * 10; b.x = b.dir > 0 ? -20 : W + 20; } const x = Math.round(b.x), y = Math.round(b.y), d = b.dir; px(c, x - 2, y - 1, 2, 2, INK); px(c, x + 2, y - 1, 2, 2, INK); px(c, x - 1, y - 2, 4, 1, '#5a5a66'); px(c, x, y - 5, 1, 3, '#7a4a30'); px(c, x - d, y - 5, 2, 2, '#ff9a1a'); px(c, x + (d > 0 ? 4 : -2), y - 2, 1, 1, '#ffe8a0'); glowAt(c, x + d * 6, y - 1, 7, '#ffe8a0', .16); } }
  if (F.cat){ const x = F.cat.x, y = F.cat.y; px(c, x, y - 2, 3, 2, '#1a1a20'); px(c, x, y - 3, 1, 1, '#1a1a20'); px(c, x + 2, y - 3, 1, 1, '#1a1a20'); if (Math.floor(t / 3) % 4) px(c, x + 1, y - 2, 1, 1, '#d8c040'); px(c, x + 3 + (Math.floor(t * 2) % 2), y - 1, 1, 1, '#1a1a20'); }
  for (const rt of F.rats){ const x = Math.round(rt.hx + Math.sin(t * .9 + rt.ph) * 5), run = Math.cos(t * .9 + rt.ph); px(c, x, rt.y, 2, 1, '#2a2430'); px(c, x + (run > 0 ? -1 : 2), rt.y, 1, 1, '#4a3a40'); }
  if (wet > .15) for (const l of F.lamp) px(c, l.x - 1, l.y + 6, 3, 1, rgba('#c8d870', .25 * wet)); }
// over everything in the city: scanlines + CRT vignette + neon dust (toggle: localStorage cityFx = false)
function cyFx(c, t){ if (VIEW !== 'city' || !cyOn()) return; const W = G.W, H = G.H, s = wxSun();
  if (!s.night) px(c, 0, HDR, W, H - HDR, rgba('#9a8a5a', .11 * (1 - s.dark)));
  for (let y = HDR + 1; y < H; y += 3) px(c, 0, y, W, 1, 'rgba(0,0,0,.05)');
  const key = W + 'x' + H; if (CYS.vk !== key){ CYS.vk = key; const v = document.createElement('canvas'); v.width = W; v.height = H; const x = v.getContext('2d'), g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,0,14,.38)'); x.fillStyle = g; x.fillRect(0, 0, W, H); CYS.vig = v; }
  c.drawImage(CYS.vig, 0, 0);
  if (typeof brFx === 'function') brFx(c, t); }   // noir pass: grade, smog, searchlights, rain (cyber2.js); the old floating specks are gone
