// ================================================================ NEO-NOIR CITY (visual only): original side-view cyberpunk towers, real streets + alleys, and the BIZARRE set.
// Loaded right after city.js. Baked once per layout (ncBuild, called from buildCity: sky block, streets + alleys, drawLot, drawBuilding, ncFurn, ncStairs, ncEye);
// only the small live bits run per frame (ncLife from drawWisps, ncVhs from skyDrawCity). cyber2.js (grade, smog, searchlights, LUMA, flares) is untouched. Toggle: cityFx flag (cyOn()).
const NC = {cx: -1, cy: -1, nb: [], bugs: [], hooked: false, t0: performance.now() / 1000, tear: {next: 14, until: 0, r: null, seed: 1}, wave: {next: 9, t0: -99, w: null}, peek: {next: 10, t0: -99}, can: {next: 7, t0: -99}, bend: {next: 8, t0: -99, tx: 0, ty: 0}};
try { document.addEventListener('mousemove', e => { NC.cx = e.clientX; NC.cy = e.clientY; }); } catch(e){}
const ncH = n => { n = Math.imul((n | 0) ^ ((n | 0) >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function ncCur(){ const m = $('mapc'); if (!m || NC.cx < 0 || !G.S) return null; const q = m.getBoundingClientRect(); return {x: (NC.cx - q.left) / G.S, y: (NC.cy - q.top) / G.S}; }
const NCB = {vault: '#1b1830', lab: '#37324a', tower: '#222640', workshop: '#3d2f3c', forge: '#44302f', hub: '#232b44', guild: '#2c2a4c', hive: '#3a2740'};
function ncFree(B, x, y, w, h){ const q = a => x < a.x + a.w + 1 && x + w + 1 > a.x && y < a.y + a.h + 1 && y + h + 1 > a.y; return !(B.wins.some(q) || (B.deco || []).some(q) || (B.hwins || []).some(q) || (B.occ || []).some(q)); }
function ncSpot(B, w, h, r, y0, y1, x0, x1){ if (x1 - x0 < w || y1 - y0 < h) return null; for (let i = 0; i < 40; i++){ const x = Math.round(x0 + r() * (x1 - x0 - w)), y = Math.round(y0 + r() * (y1 - y0 - h)); if (ncFree(B, x, y, w, h)) return {x, y, w, h}; } return null; }
function ncCable(c, x0, y0, x1, y1, sag, col){ const n = Math.max(6, Math.abs(x1 - x0)); for (let i = 0; i <= n; i++){ const f = i / n; px(c, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * sag, 1, 1, col); } }
// concrete / steel wall: outline, light edge, panel seams, rivets, grime streaks
function ncWall(c, x, y, w, h, col, r){ if (w < 3 || h < 2) return; px(c, x - 1, y - 1, w + 2, h + 2, INK); px(c, x, y, w, h, col); px(c, x, y, w, 1, shade(col, .3)); px(c, x, y, 1, h, shade(col, .12)); px(c, x + w - 2, y, 2, h, shade(col, -.25));
  for (let xx = x + 7; xx < x + w - 3; xx += 8 + (xx & 3)) px(c, xx, y + 1, 1, h - 2, shade(col, -.14));
  for (let yy = y + 9; yy < y + h - 2; yy += 9){ px(c, x + 1, yy, w - 3, 1, shade(col, -.12)); for (let xx = x + 2; xx < x + w - 3; xx += 8) px(c, xx, yy + 1, 1, 1, shade(col, .28)); }
  for (let i = 0; i < w / 5; i++){ const gl = 5 + Math.floor(r() * Math.min(26, h)); px(c, x + 2 + Math.floor(r() * (w - 4)), y + 1 + Math.floor(r() * Math.max(1, h - gl)), 1, gl, 'rgba(0,0,0,.2)'); } }
function ncSign(c, B, str, r, col){ const w = tw(str) + 4, q = ncSpot(B, w, 7, r, B.by + B.roofH + 3, B.base - 16, B.bx + 3, B.bx + B.bw - 3); if (!q) return; B.occ.push(q);
  px(c, q.x - 1, q.y - 1, w + 2, 9, INK); px(c, q.x, q.y, w, 7, '#0a0614'); px(c, q.x, q.y, w, 1, rgba(col, .4)); const dead = Math.floor(r() * str.length);
  for (let i = 0; i < str.length; i++) if (str[i] !== ' ') text(c, str[i], q.x + 2 + i * 4, q.y + 1, i === dead ? shade(col, -.7) : col, 'left', null);
  B.nsig.push({x: q.x, y: q.y, w, col, ph: Math.floor(r() * 90)}); }
// ---- sky: the UPSIDE-DOWN apartment block hanging from the sky band (animated bits in ncLife)
function ncSky(c, r){ const W = G.W; if (W < 160) return; const w = 22, h = 19, x = Math.round(W * .76 - w / 2), y = HDR + 1; G.nc.ud = {x, y, w, h, wins: []};
  px(c, x + 5, HDR, 1, 3, '#3a3350'); px(c, x + w - 6, HDR, 1, 3, '#3a3350');
  ncWall(c, x, y, w, h, '#2d2646', r); px(c, x - 2, y, w + 4, 2, '#4a4468');   // its "foundation" is stuck to the sky
  px(c, x + 9, y + 2, 4, 4, '#0b0810'); px(c, x + 8, y + 6, 6, 1, '#6a6488');   // front door + step, up in the air
  for (let ry = 0; ry < 3; ry++) for (let cx = 0; cx < 4; cx++){ const wx = x + 3 + cx * 5, wy = y + 7 + ry * 4; px(c, wx - 1, wy - 1, 4, 4, INK); const lit = r() < .6; px(c, wx, wy, 2, 2, lit ? '#ffb35a' : '#120d18'); G.nc.ud.wins.push({x: wx, y: wy, lit}); }
  px(c, x + w - 8, y + h + 1, 5, 3, INK); px(c, x + w - 7, y + h + 1, 3, 2, '#5a5a78'); px(c, x + 4, y + h + 1, 1, 5, INK); px(c, x + 3, y + h + 5, 3, 1, '#ff3b3b');   // roof tank + antenna dangle downward
  px(c, x, y + h - 1, w, 1, '#1a1430'); }
// ---- streets: side-on road band under every row of lots, narrow alleys between the lots
function ncStreets(c, r){ const {W} = G, rows = [...new Set(G.blds.map(B => B.ly + B.lh))].sort((a, b) => a - b), vs = G.roads.vs; G.nc.rows = rows;
  rows.forEach((y0, ri) => { px(c, 0, y0, W, STREET, '#110c1b'); px(c, 0, y0, W, 1, '#3d3555'); px(c, 0, y0 + 1, W, 1, INK); px(c, 0, y0 + STREET - 1, W, 1, '#2a2438');
    for (let x = 4 + (ri * 5) % 12; x < W; x += 14) px(c, x, y0 + 5, 6, 1, '#3d3822');   // faded lane paint
    for (let i = 0; i < W / 55; i++){ const x = 6 + Math.floor(r() * (W - 14)), col = r() < .5 ? '#ff2bd6' : '#00e5ff'; px(c, x, y0 + 7, 6, 1, rgba(col, .4)); px(c, x + 1, y0 + 8, 4, 1, rgba(col, .2)); }   // oil puddles
    for (let i = 0; i < Math.max(1, Math.floor(W / 260)); i++){ const x = 14 + Math.floor(r() * (W - 40)), col = ['#6a2a4a', '#2a3a6a', '#5a4a2a', '#2a5a4a'][Math.floor(r() * 4)];   // parked car, side view
      px(c, x, y0 + 3, 15, 5, INK); px(c, x + 1, y0 + 4, 13, 3, col); px(c, x + 4, y0 + 2, 7, 2, INK); px(c, x + 5, y0 + 3, 5, 1, '#7fd0e8'); px(c, x + 13, y0 + 5, 1, 1, '#ffe28a'); px(c, x + 2, y0 + 7, 3, 2, INK); px(c, x + 10, y0 + 7, 3, 2, INK); } });
  const mid = []; G.blds.forEach(B => { for (const vx of [Math.round(B.lx - STREET / 2), Math.round(B.lx + B.lw + STREET / 2)]) if (!mid.some(a => a.vx === vx && a.ly === B.ly)) mid.push({vx, ly: B.ly, lh: B.lh}); });
  const pk = Math.floor(mid.length / 2);
  mid.forEach((a, i) => { const {vx, ly, lh} = a, x0 = vx - 5, gnd = ly + lh; px(c, x0, ly, STREET, lh, '#0a0710'); px(c, x0, gnd - 2, STREET, 2, '#16111f'); px(c, vx - 4, ly + 4, 1, lh - 8, 'rgba(255,255,255,.03)');
    for (let yy = ly + 14; yy < gnd - 22; yy += 16){ px(c, vx - 5, yy, 5, 1, '#4a4468'); px(c, vx - 5, yy - 2, 5, 1, '#322c4a'); line(c, vx - 1, yy + 1, vx - 5, yy + 15, '#3a3454'); }   // fire escape
    if (i !== pk){ px(c, vx + 3, ly + 10, 1, lh - 26, '#3a3454'); for (let yy = ly + 12; yy < gnd - 14; yy += 3) px(c, vx + 2, yy, 3, 1, '#3a3454'); }   // ladder
    ncCable(c, vx - 5, ly + 5, vx + 4, ly + 9, 3, '#2a2240'); ncCable(c, vx - 5, ly + 14, vx + 4, ly + 12, 4, '#2a2240');
    if (i % 2 === 0){ px(c, vx - 3, gnd - 7, 9, 5, INK); px(c, vx - 2, gnd - 6, 7, 3, '#2f5a46'); px(c, vx - 3, gnd - 8, 9, 2, '#3a3a4a'); }   // dumpster
    else { px(c, vx + 1, gnd - 12, 4, 10, INK); px(c, vx + 2, gnd - 11, 2, 8, '#ffb627'); }   // lit doorway
    if (i === pk){ const d = G.nc.door = {x: vx, y: gnd - 14, w: 6, h: 12}; px(c, d.x, d.y, d.w, d.h, INK); px(c, d.x + 2, d.y + 1, 3, d.h - 1, '#6a0a16'); px(c, d.x + 3, d.y + 1, 1, d.h - 1, '#ff2b3b'); px(c, d.x + 1, d.y + 1, 1, d.h - 1, '#3a2418'); px(c, d.x - 1, d.y - 1, d.w + 2, 1, '#3a3050'); }   // the door that is always ajar
  }); }
// ---- the ground in front of each building: night wall behind, pavement with curb, tall street lamps
function drawLot(c, B, r){ const {lx, ly, lw, lh, base} = B; B.lamps = [];
  px(c, lx, ly, lw, lh, INK); px(c, lx + 1, ly + 1, lw - 2, lh - 2, '#191228');
  for (let y = ly + 1; y < base; y += 5) px(c, lx + 1, y, lw - 2, 2, rgba('#3a1f58', .05 + .07 * (y - ly) / lh));
  for (let x = lx + 2; x < lx + lw - 3;){ const w = 5 + Math.floor(r() * 9), h = 10 + Math.floor(r() * (lh * .45)), y = base - h; px(c, x, y, w, h, '#150f24'); px(c, x, y, w, 1, '#221a38');
    for (let k = 0; k < w * h / 40; k++) if (r() < .5) px(c, x + 1 + Math.floor(r() * (w - 2)), y + 2 + Math.floor(r() * (h - 3)), 1, 1, ['#ffb35a', '#00e5ff', '#ff2bd6'][Math.floor(r() * 3)]); x += w + 1; }
  px(c, lx + 1, base, lw - 2, ly + lh - 1 - base, '#1d1729'); px(c, lx + 1, base, lw - 2, 2, '#3d3555'); px(c, lx + 1, base + 2, lw - 2, 1, INK);   // pavement + curb edge
  for (let i = 0; i < lw * (lh - 20) / 90; i++) px(c, lx + 2 + r() * (lw - 5), base + 3 + r() * (ly + lh - base - 5), 1, 1, '#2a2238');
  for (const x of [lx + 3, lx + lw - 4]){ if (G.nc.bendB === B && x !== lx + 3){ G.nc.bl = {x, top: base - 15, foot: base + 3}; px(c, x - 1, base + 2, 3, 2, INK); continue; }
    px(c, x, base - 14, 1, 17, INK); px(c, x - 1, base + 2, 3, 2, INK); px(c, x, base - 13, 1, 15, '#3a3446'); B.lamps.push({x, y: base - 15}); } }
function ncFurn(c, B, r){ const {bx, bw, base} = B, dx = B.door.x;
  [[bx + 2, dx - 9], [dx + 9, bx + bw - 2]].forEach(s => { const sw = s[1] - s[0]; if (sw < 5) return; let k = !G.nc.vend ? 'vend' : ['vend', 'trash', 'bus', 'mail'][Math.floor(r() * 4)]; const WD = {vend: 7, trash: 5, bus: 15, mail: 5}; if (WD[k] > sw) k = sw >= 7 && k === 'bus' ? 'vend' : 'trash';
    const w = WD[k]; if (w > sw) return; const x = s[0] + Math.floor(r() * (sw - w + 1)), y = base - 10; if (!ncFree(B, x, y, w, 10)) return; B.occ.push({x, y, w, h: 10});
    if (k === 'vend'){ px(c, x - 1, y - 1, 9, 12, INK); px(c, x, y, 7, 10, '#2a3a6a'); px(c, x + 1, y + 1, 4, 6, '#101830'); for (let i = 0; i < 3; i++) px(c, x + 1, y + 2 + i * 2, 4, 1, ['#ff2bd6', '#00e5ff', '#ffb627'][i]); px(c, x + 1, y + 8, 4, 1, INK); px(c, x + 6, y + 1, 1, 8, '#c0306a'); if (!G.nc.vend) G.nc.vend = {x: x + 3, y: y + 8}; }
    else if (k === 'trash'){ px(c, x, base - 5, 5, 5, INK); px(c, x + 1, base - 4, 3, 4, '#3a4a40'); px(c, x, base - 6, 5, 1, '#5a5a6a'); px(c, x + 3, base - 7, 2, 1, '#8a8a70'); }
    else if (k === 'mail'){ px(c, x, base - 7, 5, 7, INK); px(c, x + 1, base - 6, 3, 4, '#3a5a9a'); px(c, x + 1, base - 2, 3, 1, '#ffd166'); }
    else { px(c, x, base - 11, 15, 1, INK); px(c, x, base - 10, 15, 9, 'rgba(0,229,255,.1)'); px(c, x, base - 10, 1, 10, INK); px(c, x + 14, base - 10, 1, 10, INK); px(c, x + 3, base - 4, 9, 1, '#6a5a7a'); px(c, x + 3, base - 3, 1, 3, INK); px(c, x + 11, base - 3, 1, 3, INK); px(c, x + 1, base - 9, 4, 3, '#ffb627'); } }); }
// ---- bank / lab / mast / hangar / capsule hotel / temple-megablock: the silhouettes (THE HIVE keeps its found-object tower + add-ons)
function ncVault(c, B, fy, cx, r, body){ const {bx, bw, roofH, base} = B, dx = B.door.x;
  for (let xx = bx + 4; xx < bx + bw - 4; xx += 7) for (let yy = fy + 3; yy < base - 16; yy += 11) px(c, xx, yy, 1, 7, 'rgba(0,229,255,.1)');   // tinted glass glints
  const sh = Math.max(3, Math.floor((roofH - 1) / 3)); let yy = fy; [bw - 6, Math.round(bw * .66), Math.round(bw * .4)].forEach((w_, i) => { yy -= sh; ncWall(c, cx - (w_ >> 1), yy, w_, sh + 1, shade(body, i * .04), r); px(c, cx - (w_ >> 1) + 1, yy, w_ - 2, 1, '#1e8f52'); });   // stepped crown
  for (const [x0, x1] of [[bx + 3, dx - 8], [dx + 8, bx + bw - 3]]) if (x1 - x0 >= 6){ px(c, x0, base - 10, x1 - x0, 10, INK); for (let y2 = base - 9; y2 < base - 1; y2 += 2) px(c, x0 + 1, y2, x1 - x0 - 2, 1, (y2 & 2) ? '#4a4a60' : '#33334a'); B.occ.push({x: x0, y: base - 10, w: x1 - x0, h: 10}); }   // armoured shutters
  for (const x of [bx + bw - 8, bx + 3]) if (ncFree(B, x, fy + 3, 6, 45)){ px(c, x - 1, fy + 2, 7, 46, INK); px(c, x, fy + 3, 5, 44, '#06140c'); B.vt = {x, y: fy + 3}; B.occ.push({x: x - 1, y: fy + 2, w: 7, h: 46}); break; }   // vertical LED price strip
  B.cam = {x: bx + bw - 3, y: base - 14}; px(c, B.cam.x - 2, B.cam.y - 1, 3, 1, '#5a5a70'); }
function ncLab(c, B, fy, cx, r){ const {bx, bw, roofH, base} = B, R = roofH, h = base - fy;
  for (let dy = -R; dy <= 0; dy++){ const ww = Math.floor(Math.sqrt(Math.max(0, R * R - dy * dy))); px(c, cx - ww - 1, fy + dy - 1, 2 * ww + 3, 1, INK); }
  for (let dy = -R + 1; dy <= 0; dy++){ const ww = Math.floor(Math.sqrt(Math.max(0, (R - 1) * (R - 1) - dy * dy))); px(c, cx - ww, fy + dy - 1, 2 * ww + 1, 1, dy < -R * .6 ? '#5a5470' : '#443f58'); px(c, cx - ww, fy + dy - 1, 1, 1, '#7a7498'); }
  for (let i = 0; i < R - 1; i++) px(c, cx + 2 + (i % 2 ? 1 : -1), fy - R + i, 1, 1, '#00e5ff');   // the crack
  px(c, bx - 1, fy - 1, bw + 2, 2, INK); px(c, bx, fy, bw, 1, '#6a6488'); px(c, cx, fy - R - 5, 1, 5, INK); B.orb = {x: cx, y: fy - R - 6};
  px(c, bx + 4, fy, bw - 8, 5, INK); px(c, bx + 5, fy + 1, bw - 10, 3, '#06101a'); B.occ.push({x: bx + 4, y: fy, w: bw - 8, h: 5});   // server racks seen through a window band
  for (let xx = bx + 8; xx < bx + bw - 8; xx += 6){ px(c, xx, fy + 1, 1, 3, '#2a3a4a'); B.leds.push({x: xx + 2, y: fy + 2, col: ['#39ff88', '#ff2bd6', '#00e5ff', '#ffb627'][Math.floor(r() * 4)]}); }
  for (const x of [bx + 1, bx + bw - 4]){ const y0 = fy + 7, len = h - 24; if (len < 12) continue; px(c, x, y0, 3, len, INK); px(c, x + 1, y0, 1, len, '#0b8a9a'); for (let yy = y0 + 10; yy < y0 + len; yy += 22) px(c, x, yy, 3, 2, '#0b8a9a'); B.pipes.push({x: x + 1, y0, y1: y0 + len}); B.occ.push({x: x - 1, y: y0, w: 5, h: len}); }   // coolant pipes
  for (let xx = bx + 1; xx < bx + bw - 1; xx++) if (Math.abs(xx - B.door.x) > 8) px(c, xx, base - 3, 1, 3, (xx >> 1) & 1 ? '#ffcc22' : '#14110a'); }   // warning stripes
function ncTower(c, B, fy, cx, r){ const {bx, bw, by, base, lx} = B;
  for (let yy = fy; yy + 8 < base - 12; yy += 8){ line(c, bx + 2, yy, bx + bw - 3, yy + 8, '#343a5c'); line(c, bx + bw - 3, yy, bx + 2, yy + 8, '#343a5c'); px(c, bx + 1, yy, bw - 2, 1, '#3a4166'); }
  px(c, bx - 2, fy - 2, bw + 4, 3, INK); px(c, bx - 1, fy - 1, bw + 2, 1, '#4a5076');
  px(c, cx, by - 17, 1, 17, INK); px(c, cx - 3, by - 9, 7, 1, '#6a7096'); px(c, cx - 2, by - 13, 5, 1, '#6a7096'); px(c, cx, by - 17, 1, 15, '#6a7096'); B.beacon = {x: cx, y: by - 2}; B.reds = [{x: cx, y: by - 18}, {x: cx - 3, y: by - 10}, {x: cx + 3, y: by - 10}, {x: bx + 1, y: fy - 3}, {x: bx + bw - 2, y: fy - 3}];
  const dish = (x, y, d) => { disc(c, x, y, 3, INK); disc(c, x, y, 2, '#8a90b0'); px(c, x + d, y - 1, 2, 2, '#ffd166'); px(c, x, y + 3, 1, 3, INK); };
  if (bx - 4 > lx + 2){ dish(bx - 3, by + 14, -1); ncCable(c, cx - 3, by - 9, bx - 3, by + 11, 6, '#2a2240'); }
  if (bx + bw + 4 < lx + B.lw - 2){ dish(bx + bw + 3, by + 32, 1); ncCable(c, cx + 3, by - 9, bx + bw + 3, by + 29, 8, '#2a2240'); }
  ncCable(c, bx + 2, fy + 6, bx + bw - 3, fy + 18, 5, '#2a2240'); }
function ncShop(c, B, fy, r, body){ const {bx, bw, by, roofH, base} = B, dx = B.door.x;
  for (let yy = fy; yy < base - 1; yy += 2) px(c, bx + 1, yy, bw - 2, 1, shade(body, (yy & 2) ? .07 : -.1));   // corrugated metal
  px(c, bx - 2, fy - 2, bw + 4, 3, INK); px(c, bx - 1, fy - 1, bw + 2, 1, '#5a4a52');
  const cxx = bx + bw - 10, cy_ = '#d8a030'; px(c, cxx, fy - 13, 3, 12, INK); px(c, cxx + 1, fy - 13, 1, 12, cy_); px(c, cxx - 24, fy - 15, 28, 3, INK); px(c, cxx - 23, fy - 14, 26, 1, cy_); px(c, cxx - 20, fy - 12, 1, 7, '#8a8498'); px(c, cxx - 22, fy - 5, 5, 3, INK); px(c, cxx - 21, fy - 5, 3, 2, cy_);   // roof crane + hook
  const sx = bx + 14; px(c, sx, by - 6, 5, roofH + 4, INK); px(c, sx + 1, by - 5, 3, roofH + 3, '#5a4a5a'); px(c, sx, by - 6, 5, 1, '#3a3446'); B.chimney = {x: sx + 2, y: by - 7};
  for (const [x0, x1] of [[bx + 4, dx - 8], [dx + 8, bx + bw - 4]]) if (x1 - x0 >= 16){ const w = x1 - x0; px(c, x0 - 1, base - 17, w + 2, 17, INK);
    for (let y2 = 0; y2 < 16; y2++){ if (y2 < 8) px(c, x0, base - 16 + y2, w, 1, (y2 & 1) ? '#6a5a60' : '#4a3c44'); else px(c, x0, base - 16 + y2, w, 1, wxMix('#ff9a1a', '#7a3a10', (y2 - 8) / 8)); }
    for (let k = 0; k < 3; k++){ const mx = x0 + 3 + Math.floor(r() * Math.max(1, w - 9)); px(c, mx, base - 6, 4 + Math.floor(r() * 3), 5, 'rgba(10,5,10,.8)'); }
    px(c, x0, base - 9, w, 1, INK); B.occ.push({x: x0 - 1, y: base - 17, w: w + 2, h: 17}); B.spark = {x: x0 + (w >> 1), y: base - 5, w}; break; } }   // giant rolling shutter, half open
function ncHub(c, B, fy, cx, r){ const {bx, bw, by, roofH, base} = B, h = base - fy, cols = bw >= 46 ? 3 : 2, pw = Math.floor((bw - 4) / cols), ph = 11, pal = ['#2a4a52', '#3a2f5a', '#5a3a34', '#2d3f5c'];
  for (let ry = 0; (ry + 1) * ph <= h + 2; ry++){ const yy = base - (ry + 1) * ph; for (let k = 0; k < cols; k++){ const x = bx + 2 + k * pw, col = pal[Math.floor(r() * 4)]; px(c, x, yy, pw, ph, INK); px(c, x + 1, yy + 1, pw - 2, ph - 2, col); px(c, x + 1, yy + 1, pw - 2, 1, shade(col, .3));
      for (let q = x + 3; q < x + pw - 2; q += 3) px(c, q, yy + 2, 1, ph - 4, shade(col, -.15)); const lit = r() < .5, wc_ = r() < .5 ? '#ffb35a' : '#7fe0ff'; disc(c, x + (pw >> 1), yy + (ph >> 1), 2, INK); disc(c, x + (pw >> 1), yy + (ph >> 1), 1, lit ? wc_ : '#0a0814'); if (lit) glowAt(c, x + (pw >> 1), yy + (ph >> 1), 6, wc_, .08); } }
  px(c, bx + 3, by, bw - 6, roofH + 1, INK); px(c, bx + 4, by + 1, bw - 8, roofH - 1, '#101426'); B.open = {x: cx, y: by + 2};
  px(c, cx, by - 10, 1, 10, INK); px(c, cx - 2, by - 6, 5, 1, INK); px(c, cx - 1, by - 10, 3, 1, INK); B.antenna = {x: cx, y: by - 11}; }
function ncGuild(c, B, fy, r){ const {bx, bw, by, base} = B, h = base - fy, tH = Math.round(h * .45);
  ncWall(c, bx - 2, fy, bw + 4, h - tH, '#2b2e4a', r); for (let yy = fy + 8; yy < base - tH - 2; yy += 10){ px(c, bx - 1, yy, bw + 2, 2, '#4a4f70'); for (let x = bx; x < bx + bw; x += 6) px(c, x, yy, 1, 1, '#9aa0c0'); }   // ugly steel floors bolted on
  px(c, bx + bw - 14, fy + Math.floor(h * .25), 16, 5, INK); px(c, bx + bw - 13, fy + Math.floor(h * .25) + 1, 14, 3, '#5a3a46');
  const ty = base - tH; px(c, bx, ty, bw, tH, INK); px(c, bx + 1, ty + 1, bw - 2, tH - 1, '#4a4468'); px(c, bx, ty, bw, 3, '#8a82a8'); px(c, bx, ty + 3, bw, 1, INK);   // the old temple underneath
  for (let xx = bx + 4; xx < bx + bw - 6; xx += 9){ px(c, xx - 1, ty + 4, 6, 1, '#a69ec4'); px(c, xx, ty + 5, 4, tH - 5, '#7a7298'); px(c, xx + 3, ty + 5, 1, tH - 5, '#4a4468'); px(c, xx + 1, ty + 6, 1, Math.max(1, tH - 8), '#9a92b8'); }
  B.occ.push({x: bx, y: ty, w: bw, h: tH + 1});
  const ad = B.ad = {x: bx + 6, y: fy + 4, w: bw - 12, h: Math.max(6, Math.min(16, h - tH - 10))}; px(c, ad.x - 1, ad.y - 1, ad.w + 2, ad.h + 2, INK); px(c, ad.x, ad.y, ad.w, ad.h, '#10142c'); B.occ.push({x: ad.x - 1, y: ad.y - 1, w: ad.w + 2, h: ad.h + 2});
  px(c, bx - 4, fy - 2, bw + 8, 3, INK); px(c, bx - 3, fy - 1, bw + 6, 1, '#5a5f84'); px(c, bx + 4, by + 1, 6, 4, INK); px(c, bx + 5, by + 2, 4, 2, '#6a6a80');
  const fl = Math.floor(Date.now() / 450) % 2; for (let x = bx, k = 0; x < bx + bw; x += 5, k++) px(c, x, fy + 1, 2, 2, k % 2 === fl ? '#ffd166' : '#ff2bd6'); }   // marquee bulbs
function ncHive(c, B, fy, r){ const {bx, bw, by, base, lx, lw} = B;
  ncCable(c, bx + 2, fy + 2, Math.max(lx + 3, bx - 9), fy + 24, 6, '#2a2240'); ncCable(c, bx + bw - 3, fy + 4, Math.min(lx + lw - 4, bx + bw + 9), fy + 30, 6, '#2a2240'); ncCable(c, bx + 4, fy + 14, bx + bw - 4, fy + 10, 5, '#3a2f52');
  for (let i = 0; i < 4; i++){ const y = fy + 12 + i * 17, right = i % 2; if (y + 6 > base - 14) break; const x = right ? bx + bw : bx - 4; if (x < lx + 2 || x + 4 > lx + lw - 2) continue; px(c, x, y, 4, 5, INK); px(c, x + 1, y + 1, 2, 3, '#6a6a80'); px(c, x + 1, y + 2, 2, 1, INK); }   // AC units
  px(c, bx + bw - 6, by - 6, 1, 6, INK); px(c, bx + bw - 7, by - 6, 3, 1, '#ff2b8a'); }
function ncDrawBuildingBase(c, B){
  const {bx, by, bw, roofH, base, theme} = B, T = THEMES[theme], cx = bx + Math.floor(bw / 2), fy = by + roofH, r = rng(bx * 7 + base * 3 + 5), dx = B.door.x, h = base - fy, body = NCB[theme] || '#3d2f3c';
  B.occ = [{x: dx - 8, y: base - 14, w: 16, h: 14}]; B.nsig = []; B.nwin = []; B.leds = []; B.pipes = []; B.reds = [];
  px(c, bx + 2, base, bw + 1, 3, 'rgba(0,0,0,.45)'); px(c, bx + bw, fy + 3, 3, base - fy - 2, 'rgba(0,0,0,.3)');
  if (theme === 'hive'){ box(c, bx, fy, bw, h, body); hvBuilding(c, B, body, cx, fy); ncHive(c, B, fy, r); }
  else { ncWall(c, bx, fy, bw, h, body, r);
    if (theme === 'vault') ncVault(c, B, fy, cx, r, body); else if (theme === 'lab') ncLab(c, B, fy, cx, r); else if (theme === 'tower') ncTower(c, B, fy, cx, r);
    else if (theme === 'hub') ncHub(c, B, fy, cx, r); else if (theme === 'guild') ncGuild(c, B, fy, r); else ncShop(c, B, fy, r, body); }
  px(c, dx - 5, base - 11, 10, 11, INK); px(c, dx - 4, base - 10, 8, 10, '#0b0810'); px(c, dx - 4, base - 10, 8, 2, shade(T.lit, -.55)); px(c, dx + 2, base - 5, 1, 1, '#c9973a'); px(c, dx - 7, base - 13, 14, 2, INK); px(c, dx - 6, base - 13, 12, 1, T.lit);
  if (B.floors) B.floors.forEach((f, i) => { if (i < B.floors.length - 1){ px(c, bx + 1, f.y - 1, bw - 2, 1, INK); px(c, bx + 1, f.y, bw - 2, 1, shade(body, .25)); } });
  if (theme !== 'hive'){   // bolted-on neon + tiny windows (some with a figure / TV flicker behind the blinds)
    const sg = {vault: ['PAWN', '#ffb627'], lab: ['NO SLEEP', '#ff2bd6'], tower: ['24H', '#39ff88'], workshop: ['REPAIR', '#ff9a1a'], forge: ['REPAIR', '#ff7a1a'], hub: ['ROOMS', '#19ffd0'], guild: ['NOODLE', '#00e5ff']}[theme];
    if (sg) ncSign(c, B, sg[0], r, sg[1]); if (bw > 60 && theme !== 'hub') ncSign(c, B, '24H', r, '#ff2bd6');
    const n = Math.min(16, Math.floor(bw * h / 420)); for (let i = 0; i < n; i++){ const q = ncSpot(B, 4, 5, r, fy + 6, base - 16, bx + 3, bx + bw - 3); if (!q) continue; B.occ.push(q); px(c, q.x - 1, q.y - 1, 6, 7, INK); px(c, q.x, q.y, 4, 5, '#0a0814');
      const o = {x: q.x, y: q.y, k: r() < .3 ? 0 : r() < .35 ? 1 : r() < .45 ? 2 : r() < .5 ? 3 : 4, ph: r() * 9}; B.nwin.push(o); G.nc.allw.push(o); } }
  for (const w of B.wins.concat(B.deco || [], B.hwins || [])){ px(c, w.x - 1, w.y - 1, w.w + 2, w.h + 2, INK); px(c, w.x, w.y, w.w, w.h, '#120d18'); px(c, w.x - 1, w.y + w.h + 1, w.w + 2, 1, shade(body, .3)); }
}
// the staircase to nowhere: climbs off one roof into the smog
function ncStairs(c, r){ let best = null; for (const B of G.blds){ if (B.theme === 'hive') continue; const above = G.blds.some(q => q.ly < B.ly), rise = above ? Math.min(24, B.by - B.ly + 6) : Math.min(30, B.by - HDR - 8); if (rise >= 12 && (!best || rise > best.rise)) best = {B, rise}; }
  if (!best) return; const B = best.B, n = Math.floor(best.rise / 2), dir = B.bx + B.bw + 4 * n + 4 < G.W - 2 ? 1 : -1, sx = dir > 0 ? B.bx + B.bw - 6 : B.bx + 6;
  for (let i = 0; i < n; i++){ const a = 1 - i / (n + 2) * .85, x = sx + dir * i * 4 - (dir < 0 ? 4 : 0), y = B.by - 1 - i * 2; px(c, x, y, 5, 2, rgba('#0d0a12', a)); px(c, x, y, 5, 1, rgba('#8a84a8', a)); if (i % 3 === 0) px(c, x + (dir > 0 ? 0 : 4), y - 4, 1, 4, rgba('#6a6488', a)); px(c, x, y - 4, 5, 1, rgba('#6a6488', a * .8)); } }
function ncEye(c, B){ let x = B.bx + B.bw + 3, y = B.by + 6; const w = 16, h = 10; if (x + w > B.lx + B.lw - 2){ x = B.bx - w - 3; if (x < B.lx + 2){ const q = ncSpot(B, w, h, rng(5), B.by + B.roofH + 3, B.base - 16, B.bx + 3, B.bx + B.bw - 3); if (!q) return; x = q.x; y = q.y; B.occ.push(q); } }
  px(c, x - 1, y - 1, w + 2, h + 2, INK); px(c, x, y, w, h, '#0a0614'); px(c, x, y, w, 1, '#ff2bd6'); px(c, x, y + h - 1, w, 1, '#ff2bd6'); px(c, x < B.bx ? x + w : x - 3, y + 4, 3, 1, INK); G.nc.eye = {x, y, w, h}; }
// per-layout geometry reset + the whole static city (replaces the old brick/house facades and dashed roads)
function ncBuild(c, r){ G.nc = {vend: null, door: null, eye: null, allw: [], bendB: null, gm: null, bl: null, ud: null, rows: []};
  cySkyline(c, r); ncSky(c, r);
  const hs = [...new Set(G.blds.map(B => Math.round(B.streetY)))], vs = [...new Set(G.blds.flatMap(B => [Math.round(B.lx - STREET / 2), Math.round(B.lx + B.lw + STREET / 2)]))]; G.roads = {hs, vs};
  ncStreets(c, r); G.nc.bendB = G.blds[Math.min(2, G.blds.length - 1)];
  const rowsU = [...new Set(G.blds.map(B => B.ly))].sort((a, b) => a - b), eyeB = G.blds.find(B => B.theme === 'tower') || G.blds[0];
  for (const B of G.blds){ drawLot(c, B, r); drawBuilding(c, B); ncFurn(c, B, r); if (B === eyeB) ncEye(c, B);
    const far = rowsU.length > 1 ? 1 - rowsU.indexOf(B.ly) / (rowsU.length - 1) : .3; px(c, B.lx + 1, B.ly + 1, B.lw - 2, B.lh - 2, rgba('#5a2a7a', .05 + .12 * far)); }   // back rows: more haze
  ncStairs(c, r); let gm = null; for (const B of G.blds) if (!gm || B.bx - B.lx > gm.m) gm = {m: B.bx - B.lx, x: B.lx + 3, y: B.base - 15}; G.nc.gm = gm; }
// ---- live bits (called at the end of drawWisps, under the bugs): tiny windows, neon flicker, pipes, LEDs, sparks, camera, + the BIZARRE set
function ncLife(c, t, dt){ if (VIEW !== 'city' || !G.blds || !G.nc || !cyOn()) return; const N = G.nc, dk = wxSun().dark, k = .5 + .5 * dk;
  if (!NC.hooked && typeof drawBug === 'function'){ NC.hooked = true; const o = drawBug; drawBug = function(cc, e){ if (VIEW === 'city' && e && typeof e.x === 'number') NC.nb.push(e); return o.apply(this, arguments); }; }
  NC.bugs = NC.nb.map(e => ({x: e.x, y: e.y})); NC.nb = [];
  for (const B of G.blds){ if (!B.nwin) continue;
    c.globalAlpha = .45 + .55 * dk; for (const w of B.nwin){ const x = w.x, y = w.y;
      if (w.k === 1) px(c, x, y, 4, 5, '#c8963a'); else if (w.k === 2){ px(c, x, y, 4, 5, '#7a5a28'); const fx = x + Math.floor(((t * .6 + w.ph) % 1) * 3); px(c, fx, y + 1, 1, 1, INK); px(c, fx, y + 2, 1, 3, INK); }
      else if (w.k === 3) px(c, x, y, 4, 5, ['#00a8c8', '#c01ea0', '#2a50b0', '#1a6a88'][Math.floor(ncH(Math.floor(t * 8) + Math.floor(w.ph * 11)) * 4)]);
      else if (w.k === 4){ px(c, x, y, 4, 5, '#8a5a2a'); px(c, x, y + 1, 4, 1, INK); px(c, x, y + 3, 4, 1, INK); } }
    c.globalAlpha = 1;
    B.nsig.forEach((s, i) => { if (ncH(Math.floor(t * 10) + s.ph + i) < .05) px(c, s.x, s.y, s.w, 7, 'rgba(10,6,20,.8)'); else glowAt(c, s.x + s.w / 2, s.y + 3, s.w / 2 + 4, s.col, .13 * k); });
    for (const p of B.pipes){ const y = p.y0 + ((t * 14 + p.x * 3) % (p.y1 - p.y0 - 3)); px(c, p.x, y, 1, 3, '#aef8ff'); }
    B.leds.forEach((l, i) => { if (ncH(Math.floor(t * 4) + i * 7) > .4) px(c, l.x, l.y, 1, 1, l.col); });
    for (const q of B.reds) if (Math.floor(t * 1.2 + q.x * .1) % 2 === 0){ px(c, q.x, q.y, 1, 1, '#ff3b3b'); glowAt(c, q.x, q.y, 4, '#ff3b3b', .3); }
    if (B.spark){ const s = B.spark; glowAt(c, s.x, s.y, s.w * .6, '#ff9a1a', .14 + .05 * Math.sin(t * 5)); if (ncH(Math.floor(t * 14)) > .6) for (let i = 0; i < 4; i++) px(c, s.x + (Math.random() - .5) * 10, s.y - Math.random() * 8, 1, 1, i % 2 ? '#fff1a8' : '#ffb627'); }
    if (B.cam){ const a = Math.sin(t * .8) * .9, q = B.cam; px(c, q.x - 1, q.y, 3, 2, '#5a5a70'); px(c, q.x - 1 + Math.round(Math.sin(a) * 2), q.y + 2, 2, 1, Math.floor(t * 2) % 2 ? '#ff3b3b' : '#5a1f24'); for (let d = 3; d < 9; d++) px(c, q.x + Math.sin(a) * d * 1.3, q.y + 2 + d, 1, 1, rgba('#ff3b3b', .18 * (1 - d / 10))); }
    if (B.vt){ const pr = typeof AR !== 'undefined' && AR.price != null ? Number(AR.price) : null, s = pr == null ? '--' : pr.toFixed(2), col = typeof AR !== 'undefined' && AR.dirV < 0 ? '#ff4a5a' : '#39ff88'; for (let i = 0; i < Math.min(7, s.length); i++) text(c, s[i], B.vt.x + 1, B.vt.y + 1 + i * 6, col, 'left', null); }
    if (B.open){ const f = Math.floor(t * 3) % 7 === 0; px(c, B.open.x - 9, B.open.y - 1, 19, 7, '#0a0614'); for (let i = 0; i < 4; i++) text(c, 'OPEN'[i], B.open.x - 7 + i * 4, B.open.y, i === 0 && f ? '#6a1a60' : '#ff2bd6', 'left', null); glowAt(c, B.open.x, B.open.y + 2, 12, '#ff2bd6', .12 * k); }
    if (B.ad){ const a = B.ad; c.save(); c.beginPath(); c.rect(a.x, a.y, a.w, a.h); c.clip(); px(c, a.x, a.y, a.w, a.h, '#10142c'); px(c, a.x, a.y + ((t * 6) % a.h), a.w, 2, rgba('#b06cff', .45)); for (let i = 0; i < 3; i++) px(c, a.x + ((t * 9 + i * 20) % (a.w + 6)) - 3, a.y, 2, a.h, rgba(['#ff2bd6', '#00e5ff', '#ffb627'][i], .25)); c.restore(); if (a.h >= 7) skyTicker(c, 'NOODLE HOUSE  OPEN 24H  ', a.x + 1, a.y + (a.h >> 1) - 2, a.w - 2, t, '#ffd166'); glowAt(c, a.x + a.w / 2, a.y + a.h / 2, a.w * .6, '#b06cff', .1 * k); }
  }
  // GIANT EYE billboard: blinks and slowly follows the cursor
  if (N.eye){ const e = N.eye, ex = e.x + 8, ey = e.y + 5, cu = ncCur(), blink = (t % 5.5) < .16; N.eyeP = N.eyeP || {x: 0, y: 0}; let tx = 0, ty = 0; if (cu){ const dx = cu.x - ex, dy = cu.y - ey, L = Math.hypot(dx, dy) || 1, m = Math.min(1, L / 60); tx = dx / L * 4 * m; ty = dy / L * 1.4 * m; } N.eyeP.x += (tx - N.eyeP.x) * Math.min(1, dt * 2.2); N.eyeP.y += (ty - N.eyeP.y) * Math.min(1, dt * 2.2);
    if (blink) px(c, e.x + 1, ey, e.w - 2, 1, '#ff2bd6'); else { for (let dy = -3; dy <= 3; dy++){ const hw = Math.round(7 * Math.sqrt(1 - (dy / 4) * (dy / 4))); px(c, ex - hw, ey + dy, 2 * hw + 1, 1, '#dfe6ff'); }
      const ix = Math.round(N.eyeP.x), iy = Math.round(N.eyeP.y); disc(c, ex + ix, ey + iy, 3, '#ff2bd6'); disc(c, ex + ix, ey + iy, 1, INK); px(c, ex + ix - 1, ey + iy - 2, 1, 1, '#ffe0f8'); px(c, e.x + 3, ey - 1, 1, 1, '#ff8a9a'); px(c, e.x + 12, ey + 1, 1, 1, '#ff8a9a'); }
    glowAt(c, ex, ey, 16, '#ff2bd6', .16 * k); }
  // UPSIDE-DOWN block: lights glow, a tiny figure walks on its ceiling (feet up)
  if (N.ud){ const u = N.ud; for (const w of u.wins) if (w.lit) glowAt(c, w.x + 1, w.y + 1, 4, '#ffb35a', .07 * k); const fx = u.x + 3 + Math.floor(((t * .5) % 1) * (u.w - 7)); px(c, fx, u.y + 2, 1, 1, INK); px(c, fx, u.y + 3, 1, 3, INK); px(c, fx + 1, u.y + 3, 1, 1, INK); }
  // vending machine: now and then a can pops out and floats UP
  const cn = NC.can; if (N.vend && t >= cn.next){ cn.t0 = t; cn.next = t + 14 + Math.random() * 14; } const cp = t - cn.t0;
  if (N.vend){ glowAt(c, N.vend.x, N.vend.y - 4, 8, '#7fd0ff', .08 * k); if (cp >= 0 && cp < 5){ const x = N.vend.x - 1 + Math.sin(cp * 2.2) * 2, y = N.vend.y - cp * 7; c.globalAlpha = 1 - Math.pow(cp / 5, 2); px(c, x, y, 3, 4, '#d0305a'); px(c, x, y, 3, 1, '#e8e8f0'); px(c, x + 1, y + 2, 1, 1, '#ffd166'); c.globalAlpha = 1; } }
  // the door that is always ajar: red glow, and every ~30 s something peeks out
  if (N.door){ const d = N.door, p = NC.peek; glowAt(c, d.x + 3, d.y + 6, 10, '#ff2b3b', .14 + .06 * Math.sin(t * 2)); if (t >= p.next){ p.t0 = t; p.next = t + 28 + Math.random() * 6; } const q = (t - p.t0) / 2.4;
    if (q > .12 && q < .85 && !(q > .5 && q < .56)){ px(c, d.x + 2, d.y + 4, 1, 1, '#fff0f0'); px(c, d.x + 4, d.y + 4, 1, 1, '#fff0f0'); } }
  // the window figure that waves at you, then the light goes off; next time it is a different window
  const wv = NC.wave; if (t >= wv.next && N.allw.length){ wv.t0 = t; wv.next = t + 22 + Math.random() * 12; wv.w = N.allw[Math.floor(Math.random() * N.allw.length)]; }
  if (wv.w){ const w = wv.w, p = t - wv.t0; if (p >= 0 && p < 3.2){ c.globalAlpha = .45 + .55 * dk; px(c, w.x, w.y, 4, 5, '#ffcf66'); px(c, w.x + 1, w.y + 1, 1, 1, INK); px(c, w.x + 1, w.y + 2, 1, 3, INK); px(c, w.x + (Math.floor(p * 4) % 2 ? 3 : 2), w.y + (Math.floor(p * 4) % 2 ? 1 : 2), 1, 2, INK); c.globalAlpha = 1; } else if (p >= 3.2 && p < 5) px(c, w.x, w.y, 4, 5, '#0a0814'); }
  // the street lamp that bends down to look at a passing bug
  if (N.bl){ const l = N.bl, bd = NC.bend; if (t >= bd.next){ let best = null, bdist = 55; for (const q of NC.bugs){ const d = Math.hypot(q.x - l.x, q.y - l.top); if (d < bdist){ bdist = d; best = q; } } if (best){ bd.t0 = t; bd.next = t + 18 + Math.random() * 14; bd.tx = best.x; bd.ty = best.y; } }
    const p = (t - bd.t0) / 3.2, a = p < 0 || p > 1 ? 0 : p < .25 ? p / .25 : p > .75 ? (1 - p) / .25 : 1, tx = Math.max(-14, Math.min(14, bd.tx - l.x)), ty = Math.max(0, Math.min(16, bd.ty - l.top)), hx = l.x + tx * a, hy = l.top + (ty * .8 + 3) * a;
    for (let i = 0; i <= 16; i++){ const f = i / 16, u = 1 - f, qx = u * u * l.x + 2 * u * f * l.x + f * f * hx, qy = u * u * l.foot + 2 * u * f * (l.top + 3) + f * f * hy; px(c, qx, qy, 1, 1, '#3a3446'); }
    const off = Math.floor(t * 5 + l.x) % 23 === 0; px(c, hx - 1, hy, 3, 1, off ? '#8a6a2a' : '#ffd166'); if (!off) glowAt(c, hx, hy + 3, 12, '#ffb627', .16 * (typeof wxLamp === 'function' ? wxLamp() : 1)); }
  // moths circle every lamp; one lamp has a moth the size of a car
  const lamps = []; for (const B of G.blds) for (const lp of B.lamps) lamps.push(lp); for (const lp of (G.parkLamps || [])) lamps.push(lp);
  if (dk > .15) lamps.forEach((lp, i) => { const a = t * (2.2 + (i % 3) * .4) + i * 1.7, x = lp.x + Math.cos(a) * 5, y = lp.y + 2 + Math.sin(a * 1.3) * 3, fl = Math.floor(t * 12 + i) % 2; c.globalAlpha = Math.min(1, dk * 1.4); px(c, x - 1, y, 3, 1, fl ? '#d8c8f0' : '#8a7aa8'); px(c, x, y - (fl ? 1 : 0), 1, 2, '#d8c8f0'); c.globalAlpha = 1; });
  if (N.gm){ const g = N.gm, x = g.x + Math.cos(t * .6) * 5, y = g.y + 4 + Math.sin(t * .9) * 3, fw = 3 + Math.round(5 * (.35 + .65 * Math.abs(Math.sin(t * 6))));
    c.globalAlpha = .85; for (let dy = -4; dy <= 4; dy++){ const ww = Math.max(1, Math.round(fw * (1 - Math.abs(dy) / 5.5))); px(c, x + 1, y + dy, ww, 1, '#3a2a5a'); px(c, x - ww, y + dy, ww, 1, '#3a2a5a'); px(c, x + ww, y + dy, 1, 1, '#b08ae8'); px(c, x - ww, y + dy, 1, 1, '#b08ae8'); }
    px(c, x - 1, y - 4, 2, 9, '#1a1226'); px(c, x - 3, y - 6, 1, 3, '#b08ae8'); px(c, x + 2, y - 6, 1, 3, '#b08ae8'); px(c, x - 5, y - 1, 2, 2, '#ffb35a'); px(c, x + 4, y - 1, 2, 2, '#ffb35a'); c.globalAlpha = 1; glowAt(c, x, y, 14, '#b06cff', .12 * k); }
  // REALITY TEAR: a small rectangle of the city is inverted / hue-shifted for 0.3 s (facades only, never over labels)
  const tr = NC.tear; if (t >= tr.next){ tr.next = t + 20 + Math.random() * 20; tr.until = t + .3; tr.seed = Math.floor(Math.random() * 1e6); const B = G.blds[Math.floor(Math.random() * G.blds.length)], w = Math.min(B.bw, 22 + Math.floor(Math.random() * 14)), h = Math.min(B.base - B.by - 4, 12 + Math.floor(Math.random() * 10));
    tr.r = h > 6 ? {x: B.bx + Math.floor(Math.random() * Math.max(1, B.bw - w)), y: Math.max(HDR + 2, B.by + 2 + Math.floor(Math.random() * Math.max(1, B.base - B.by - h - 4))), w, h} : null; }
  if (tr.r && t < tr.until){ const q = tr.r, rr = rng(tr.seed + Math.floor(t * 30)); c.save(); c.beginPath(); c.rect(q.x, q.y, q.w, q.h); c.clip();
    for (let y = 0; y < q.h; y += 2){ const sx = Math.round((rr() - .5) * 6); c.drawImage(c.canvas, q.x, q.y + y, q.w, 2, q.x + sx, q.y + y, q.w, 2); }
    c.globalCompositeOperation = 'difference'; c.fillStyle = '#ffffff'; c.fillRect(q.x, q.y, q.w, q.h); c.globalCompositeOperation = 'hue'; c.fillStyle = '#ff00c8'; c.fillRect(q.x, q.y, q.w, q.h); c.restore(); } }
// VHS layer (called from skyDrawCity, under the grade): slow rolling bar + a tiny tape timestamp where nothing else lives
function ncVhs(c, t){ if (VIEW !== 'city' || !G.blds || !cyOn()) return; const W = G.W, H = G.H, y = HDR + ((t * 12) % (H - HDR + 40)) - 20; px(c, 0, y, W, 9, 'rgba(255,255,255,.028)'); px(c, 0, y + 9, W, 1, 'rgba(255,190,255,.05)');
  if (Math.random() < .03) px(c, 0, HDR + Math.random() * (H - HDR), W, 1, 'rgba(255,255,255,.07)');
  return;   // the VHS 'PLAY 00:00:00' tape timer is removed (the owner: no purpose)
  const s = Math.floor(t - NC.t0), str = 'PLAY  ' + [Math.floor(s / 3600) % 100, Math.floor(s / 60) % 60, s % 60].map(n => (n < 10 ? '0' : '') + n).join(':'), h = G.hub;
  if (h && G.plazaY && W - tw(str) - 5 > h.x + h.w + 60){ const x = W - tw(str) - 5, yy = G.plazaY + 8; px(c, x - 2, yy - 1, tw(str) + 4, 7, 'rgba(6,3,16,.7)'); text(c, str, x, yy, '#c8c0d8', 'left', null); } }
