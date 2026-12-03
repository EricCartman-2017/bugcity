// ================================================================ MEGASTRUCTURES: strange cyberpunk buildings, each shaped by what it does (city view, visual only).
// Overrides drawBuilding (neonoir.js) and msBake (megascreens.js). Station windows (B.wins) are re-placed INSIDE each shape so they
// still light up when a bot works. Every sign / screen has a job: the pyramid's band is the live QQQ ticker, the ziggurat carries the
// big rotating screen (news / weather / stocks / 2DM / paper bot), the needle hangs the weather screen. No ads.
const MG = {};
const mgLot = B => ({L: B.lx + 4, R: B.lx + B.lw - 4, T: B.ly + 5, base: B.base, cx: B.door.x});
function mgWins(B, x0, y0, x1, y1){ const ws = B.wins || []; if (!ws.length) return; let x = x0, y = y0;   // grid the station windows inside a safe zone of the shape
  for (const w of ws){ if (x + w.w > x1){ x = x0; y += w.h + 4; } w.x = Math.round(x); w.y = Math.round(Math.min(y, y1 - w.h)); x += w.w + 4; } }
// windows FOLLOW each shape: every station (and lit floor) gets a spot carved out of the facade (glass floor band, rack slot, shaft port, pod porthole)
function mgPlace(B, spots){ const all = (B.wins || []).concat(B.deco || []), door = B.door ? {x: B.door.x - 10, y: B.base - 17, w: 20, h: 17} : null;
  const ok = spots.filter(q => q.w >= 3 && !(door && q.x < door.x + door.w && q.x + q.w > door.x && q.y < door.y + door.h && q.y + q.h > door.y));
  all.forEach((w, i) => { const q = ok[i % Math.max(1, ok.length)]; if (!q) return; Object.assign(w, {x: q.x, y: q.y + (i >= ok.length ? 0 : 0), w: q.w, h: q.h}); }); }
function mgWinDraw(c, B, body){ for (const w of (B.wins || []).concat(B.deco || [])){ px(c, w.x - 1, w.y - 1, w.w + 2, w.h + 2, '#07060c'); px(c, w.x, w.y, w.w, w.h, '#0d1628'); px(c, w.x, w.y, 1, 1, 'rgba(160,200,255,.25)'); } }
function mgWinDrawBoxed(c, B, body){ for (const w of (B.wins || []).concat(B.deco || [])){ px(c, w.x - 2, w.y - 2, w.w + 4, w.h + 4, INK); px(c, w.x - 1, w.y - 1, w.w + 2, w.h + 2, '#4a4668'); px(c, w.x - 1, w.y - 1, w.w + 2, 1, '#7a74a0');
    px(c, w.x, w.y, w.w, w.h, '#0a1222'); for (let k = 0; k < Math.min(w.w, w.h) - 1; k++) px(c, w.x + 1 + k, w.y + w.h - 2 - k, 1, 1, 'rgba(120,160,220,.16)');   // dark glass + a diagonal glint
    px(c, w.x - 2, w.y + w.h + 2, w.w + 4, 1, '#5a5478'); px(c, w.x - 2, w.y + w.h + 3, w.w + 4, 1, 'rgba(0,0,0,.4)'); } }   // steel sill + its shadow
// the entrance: recessed sliding glass doors in a neon frame under a little canopy, light spilling onto the step
function mgDoor(c, dx, base, lit){ px(c, dx - 8, base - 15, 16, 3, INK); px(c, dx - 7, base - 14, 14, 1, '#5a5478'); px(c, dx - 7, base - 13, 14, 1, lit);   // canopy with a neon edge
  px(c, dx - 6, base - 12, 12, 12, INK); px(c, dx - 5, base - 11, 10, 11, '#151a2c');
  for (const x0 of [dx - 5, dx]){ px(c, x0, base - 11, 5, 11, '#1c3a4a'); px(c, x0, base - 11, 5, 1, '#3a7a8a'); px(c, x0 + 1, base - 9, 1, 6, 'rgba(180,240,255,.35)'); }   // two glass panes
  px(c, dx - 1, base - 11, 1, 11, '#0a0c14'); px(c, dx - 3, base - 6, 1, 2, '#c9c4b8'); px(c, dx + 2, base - 6, 1, 2, '#c9c4b8');   // seam + handles
  px(c, dx - 6, base - 12, 1, 12, lit); px(c, dx + 5, base - 12, 1, 12, lit); glowAt(c, dx, base - 6, 14, lit, .12); px(c, dx - 7, base, 14, 1, 'rgba(160,230,255,.25)'); }
function mgSign(c, x, y, str, col){ const w = tw(str) + 4; px(c, x - 1, y - 1, w + 2, 9, INK); px(c, x, y, w, 7, '#0a0812'); text(c, str, x + 2, y + 1, col, 'left', null); return {x, y, w, h: 7}; }

// ---- FINANCE CENTER: the trading pyramid
function mgPyramid(c, B, r){ const {L, R, T, base, cx} = mgLot(B), H = base - T, hw = (R - L) / 2;
  for (let y = T; y < base; y++){ const f = (y - T) / H, h = Math.max(1, Math.round(hw * f)), mid = (y - T) % 7 === 0;
    px(c, cx - h, y, h, 1, mid ? '#2a3256' : '#1a1f3a'); px(c, cx, y, h, 1, mid ? '#1d2342' : '#11142a');                     // lit face / shadow face, glass floors every 7 px
    px(c, cx - h - 1, y, 1, 1, '#9ff0ff'); px(c, cx + h, y, 1, 1, '#3a8aa8'); }                                                   // edges
  for (let k = 1; k < 7; k++){ const xx = Math.round(cx - hw + k * (hw * 2 / 7)); for (let y = T; y < base; y++){ const h = hw * (y - T) / H; if (Math.abs(xx - cx) < h - 1 && (y & 1)) px(c, xx, y, 1, 1, xx < cx ? '#2e3862' : '#1f2546'); } }   // mullions
  for (let i = 0; i < 70; i++){ const y = T + 8 + Math.floor(r() * (H - 12)), h = hw * (y - T) / H, x = Math.round(cx - h + 2 + r() * (h * 2 - 4)); if (h > 4) px(c, x, y, 2, 1, r() < .7 ? 'rgba(255,200,120,.55)' : 'rgba(160,230,255,.6)'); }
  MG.pyr = {cx, T, bandY: base - 26, bandL: Math.round(cx - hw * (base - 26 - T) / H) + 3, bandR: Math.round(cx + hw * (base - 26 - T) / H) - 3};
  px(c, MG.pyr.bandL - 1, MG.pyr.bandY - 1, MG.pyr.bandR - MG.pyr.bandL + 2, 9, INK); px(c, MG.pyr.bandL, MG.pyr.bandY, MG.pyr.bandR - MG.pyr.bandL, 7, '#05070a');
  { const sp = []; for (let y = base - 21; y > T + 14; y -= 7){ if (y + 4 > MG.pyr.bandY - 2 && y < MG.pyr.bandY + 9) continue; if (y + 4 > base - 37 && y < base - 27) continue;
      const h = Math.floor(hw * (y - T) / H) - 4, sw = Math.min(14, h - 5); if (sw < 4) continue; sp.push({x: cx - 3 - sw, y, w: sw, h: 3}, {x: cx + 3, y, w: sw, h: 3}); }
    mgPlace(B, sp); }
  B.occ.push({x: cx - 24, y: MG.pyr.bandY - 2, w: 48, h: 10}); mgSign(c, cx - 18, base - 36, 'EXCHANGE', '#39ff88'); }
// ---- CLAUDE LAB: cantilevered compute boxes
function mgStack(c, B, r){ const {L, R, T, base, cx} = mgLot(B), n = 4, H = base - T, bh = Math.floor(H / n); MG.srv = [];
  for (let i = 0; i < n; i++){ const w = 44 + Math.floor(r() * 18), off = [0, 12, -10, 7][i], x = Math.max(L, Math.min(R - w, cx - (w >> 1) + off)), y = base - (i + 1) * bh;
    px(c, x - 1, y - 1, w + 2, bh + 1, INK); px(c, x, y, w, bh - 1, i % 2 ? '#2c2a3c' : '#34304a'); px(c, x, y, w, 1, '#5a5478'); px(c, x, y + bh - 2, w, 1, '#00e5ff');   // glowing seam under each box
    if (i > 0){ px(c, x + 3, y + 3, w - 6, 3, '#0a0814'); for (let k = x + 4; k < x + w - 4; k += 3) MG.srv.push({x: k, y: y + 4, ph: r() * 9}); }                        // server rack band
    px(c, x + w - 6, y - 3, 4, 3, '#4a4660'); (MG.box || (MG.box = [])).push({x, y, w, h: bh}); }                                                                                    // AC unit on each box
  { const sp = []; for (const b of MG.box.splice(0)) for (let k = b.x + 4; k + 10 < b.x + b.w - 3; k += 14) sp.push({x: k, y: b.y + b.h - 7, w: 10, h: 3}); mgPlace(B, sp); } mgSign(c, cx - 15, T + 1, 'COMPUTE', '#ff2bd6'); }
// ---- WATCHTOWER: the needle with ring platforms
function mgNeedle(c, B, r){ const {L, R, T, base, cx} = mgLot(B), H = base - T; px(c, cx - 4, T + 6, 8, H - 6, INK); px(c, cx - 3, T + 6, 6, H - 6, '#232846'); px(c, cx - 3, T + 6, 2, H - 6, '#353c64');
  px(c, cx, T - 4, 1, 10, '#6a6490'); MG.ndl = {cx, top: T - 4, rings: []};
  for (const [f, rw] of [[.18, 30], [.42, 22], [.66, 36]]){ const y = Math.round(T + H * f); px(c, cx - (rw >> 1) - 1, y - 1, rw + 2, 5, INK); px(c, cx - (rw >> 1), y, rw, 3, '#2e3458'); px(c, cx - (rw >> 1), y, rw, 1, '#6a74a8'); MG.ndl.rings.push({y: y + 3, w: rw}); }
  px(c, cx + 6, T + 10, 6, 4, '#4a4868'); px(c, cx - 12, T + 22, 5, 3, '#4a4868');                                                     // dishes
  { const sp = []; for (let y = base - 22; y > T + 10; y -= 6){ if (MG.ndl.rings.some(q => y + 4 > q.y - 5 && y < q.y + 1)) continue; sp.push({x: cx - 2, y, w: 4, h: 3}); } mgPlace(B, sp); } }
// ---- WORKSHOP: the foundry
function mgFoundry(c, B, r){ const {L, R, T, base, cx} = mgLot(B), x = L + 2, w = R - L - 4, y = base - 42;
  for (const sx of [x + 6, x + w - 14]){ px(c, sx - 1, T + 4, 9, y - T - 3, INK); px(c, sx, T + 4, 7, y - T - 3, '#2b2430'); for (let yy = T + 8; yy < y; yy += 9) px(c, sx, yy, 7, 2, '#6a3a22'); }   // exhaust stacks
  MG.fnd = {stacks: [x + 9, x + w - 11], top: T + 3};
  px(c, x - 1, y - 1, w + 2, 43, INK); px(c, x, y, w, 42, '#2a2230'); for (let k = 0; k < w; k += 12){ px(c, x + k, y - 6, 12, 6, '#2a2230'); line(c, x + k, y - 1, x + k + 11, y - 6, '#4a3a44'); }   // sawtooth roof
  px(c, x + 4, y + 8, w - 8, 3, '#120a0a'); MG.fnd.slit = {x: x + 4, y: y + 8, w: w - 8};                                                                       // furnace slit (glows)
  for (let k = 0; k < 3; k++) px(c, x + 2, y + 16 + k * 6, w - 4, 1, '#3a2c38');
  { const sp = []; for (let k = 0; k < 3; k++) for (let xx = x + 22; xx + 12 < x + w - 3; xx += 16) sp.push({x: xx, y: y + 18 + k * 6, w: 12, h: 3}); mgPlace(B, sp); }
  mgSign(c, x + 3, y + 13, 'FAB', '#ff9a1a'); }
// ---- THE HUB: capsule spine
function mgPods(c, B, r){ const {L, R, T, base, cx} = mgLot(B), H = base - T; px(c, cx - 5, T, 10, H, INK); px(c, cx - 4, T, 8, H, '#262c48'); MG.pods = [];
  for (let y = T + 4, i = 0; y < base - 22; y += 11, i++){ const side = i % 2 ? 1 : -1, w = 14 + Math.floor(r() * 6), x = side > 0 ? cx + 4 + Math.floor(r() * 4) : cx - 4 - w - Math.floor(r() * 4), yy = y + Math.floor(r() * 3);
    px(c, x - 1, yy - 1, w + 2, 10, INK); px(c, x, yy, w, 8, '#33405e'); px(c, x, yy, w, 1, '#5a6a94'); px(c, x + (w >> 1) - 2, yy + 2, 4, 4, '#0a0814'); MG.pods.push({x: x + (w >> 1) - 2, y: yy + 2, ph: r() * 9});
    if (r() < .4) px(c, side > 0 ? x + w : x - 6, yy + 4, 6, 1, '#5a6a94'); }                                                                           // walkway stubs
  mgPlace(B, MG.pods.map(p => ({x: p.x - 1, y: p.y, w: 6, h: 4}))); mgSign(c, cx - 8, base - 28, 'HUB', '#19ffd0'); }
// ---- GUILD HALL: inverted ziggurat carrying the big screen
function mgZiggurat(c, B, r){ const {L, R, T, base, cx} = mgLot(B), tiers = 5, H = base - T, th = Math.floor(H / tiers);
  for (let i = 0; i < tiers; i++){ const w = Math.round(22 + (R - L - 22) * (i / (tiers - 1))), y = base - (i + 1) * th, x = cx - (w >> 1);   // narrow at the bottom, wide at the top
    px(c, x - 1, y - 1, w + 2, th + 1, INK); px(c, x, y, w, th - 1, i % 2 ? '#2c2a4c' : '#34305a'); px(c, x, y + th - 2, w, 1, '#b06cff'); }
  const sw = Math.min(R - L - 10, 74), sh = Math.round(sw * .5); MG.zig = {q: {x: cx - (sw >> 1) - 2, y: T - 2}, w: sw, h: Math.min(sh, th * 2 - 2)};
  { const sp = []; for (let i = 1; i < tiers; i++){ const w = Math.round(22 + (R - L - 22) * (i / (tiers - 1))), y = base - (i + 1) * th + 3; sp.push({x: cx - (w >> 1) + 4, y, w: Math.min(12, (w >> 1) - 6), h: 3}, {x: cx + 2, y, w: Math.min(12, (w >> 1) - 6), h: 3}); } mgPlace(B, sp); } }
// ---- the dispatcher (replaces neonoir's drawBuilding)
function drawBuilding(c, B){
  const {bx, bw, base, theme} = B, T = THEMES[theme], r = rng(bx * 7 + base * 3 + 5), dx = B.door.x, body = (typeof NCB !== 'undefined' && NCB[theme]) || '#3d2f3c';
  B.occ = [{x: dx - 8, y: base - 14, w: 16, h: 14}]; B.nsig = []; B.nwin = []; B.leds = []; B.pipes = []; B.reds = [];
  if (theme === 'hive'){ const fy = B.by + B.roofH; box(c, bx, fy, bw, base - fy, body); hvBuilding(c, B, body, bx + Math.floor(bw / 2), fy); ncHive(c, B, fy, r); mgWinDraw(c, B, body); }
  else { ({vault: mgPyramid, lab: mgStack, tower: mgNeedle, hub: mgPods, guild: mgZiggurat}[theme] || mgFoundry)(c, B, r); mgWinDraw(c, B, body); }
  mgDoor(c, dx, base, T.lit); B.occ[0] = {x: dx - 9, y: base - 16, w: 18, h: 16}; }
// ---- screens with a job (replaces msBake): the ziggurat's big rotating screen + the needle's weather screen
function msBake(c, r){ G.ms = {list: [], hero: null}; if (!G.blds) return;
  const gB = G.blds.find(B => B.theme === 'guild'); if (gB && MG.zig){ const s = msFrame(c, gB, MG.zig.q, MG.zig.w, MG.zig.h, r, 'hero'); s.seq = ['arch', 'weather', 'stocks', 'arch', 'dm', 'paper']; G.ms.list.push(s); G.ms.hero = s; }
  const tB = G.blds.find(B => B.theme === 'tower'); if (tB && MG.ndl){ const ring = MG.ndl.rings[1], w = 26, h = 16, q = {x: Math.min(tB.lx + tB.lw - w - 8, MG.ndl.cx + 8), y: ring.y + 2}; const s = msFrame(c, tB, q, w, h, r, 'weather'); s.seq = ['weather']; G.ms.list.push(s); }
  // THE WIRE: a dedicated news megaboard on its own steel pylon in the empty lot left of the Hive (news only, always on; click = Newsroom)
  { const hv = G.blds.find(B => B.theme === 'hive'); if (hv){ const x0 = 12, x1 = hv.bx - 6, w = Math.min(x1 - x0 - 10, 92), h = 32;
    if (w >= 40){ const q = {x: x0 + ((x1 - x0 - w - 4) >> 1), y: hv.base - h - 4 - 22}, P = {bx: x0, bw: x1 - x0, occ: []}, py = q.y + h + 4;
      for (const lx of [q.x + 8, q.x + w - 8]){ px(c, lx - 1, py, 5, hv.base - py, INK); px(c, lx, py, 3, hv.base - py, '#3a3454'); px(c, lx, py, 1, hv.base - py, '#5a5478');   // pylon legs
        for (let y = py + 3; y < hv.base - 2; y += 5) px(c, lx - 2, y, 7, 1, '#2a2440'); }
      line(c, q.x + 10, py + 2, q.x + w - 8, hv.base - 3, '#2e2a46'); line(c, q.x + w - 7, py + 2, q.x + 11, hv.base - 3, '#2e2a46');                                       // cross brace
      px(c, q.x - 3, hv.base - 2, w + 10, 2, INK);
      const s = msFrame(c, P, q, w, h, r, 'news'); s.seq = ['news']; s.wire = true; G.ms.list.push(s); G.ms.wire = s;
      mgSign(c, q.x + (w >> 1) - 17, q.y - 10, 'THE WIRE', '#ff3b3b'); } } }
  G.ms.list.forEach((s, i) => { s.next = 3 + i * 2.3; s.hid = i; }); }
// ---- the ARCHITECT channel on the ziggurat's big screen: what the city's own architect is doing right now
function mgArchData(){ return typeof HB !== 'undefined' && HB.data && HB.data.architect ? HB.data.architect : null; }
function msArch(c, S, s, t){ const A = mgArchData(), work = A && (A.busy || A.now), col = work ? '#7fd0ff' : '#b06cff';
  px(c, S.x, S.y, S.w, S.h, '#08101c'); for (let x = S.x; x < S.x + S.w; x += 6) px(c, x, S.y, 1, S.h, 'rgba(80,140,220,.18)'); for (let y = S.y; y < S.y + S.h; y += 6) px(c, S.x, y, S.w, 1, 'rgba(80,140,220,.18)');   // blueprint grid
  text(c, 'ARCHITECT', S.x + 3, S.y + 2, '#ffd166', 'left', null); if (work && Math.floor(t * 2) % 2) px(c, S.x + S.w - 6, S.y + 3, 3, 3, '#ff3b3b');
  const lines = !A ? ['OFFLINE'] : A.now ? ['UPGRADING:', String(A.now).toUpperCase()] : A.busy ? ['SURVEYING THE CITY...'] : [String(A.last_msg || 'RESTING').toUpperCase()];
  const out = []; lines.forEach(L => { let cur = ''; for (const w of L.split(' ')){ if (tw(cur + ' ' + w) > S.w - 6){ out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); } if (cur) out.push(cur); });
  out.slice(0, Math.floor((S.h - 18) / 7)).forEach((L, i) => text(c, L, S.x + 3, S.y + 10 + i * 7, i === 0 && A && A.now ? col : '#e8f4ff', 'left', null));
  if (A) text(c, 'UPGRADES TODAY ' + ((A.applied_today || 0)) + ' · IDEAS ' + (A.ideas || 0), S.x + 3, S.y + S.h - 8, '#7fd0ff', 'left', null);
  return col; }
MS_FN.arch = msArch;

// ---- live bits (added to ncLife): beacon, ticker band, server lights, ring lights, furnace, smoke, pod windows
function mgLife(c, t){ if (VIEW !== 'city' || !G.blds) return; const dk = wxSun().dark;
  const P = MG.pyr; if (P){ if (Math.floor(t * 1.4) % 2) { px(c, P.cx - 1, P.T - 2, 2, 2, '#ff3b3b'); glowAt(c, P.cx, P.T - 1, 8, '#ff3b3b', .4); }
    if (typeof AR !== 'undefined' && !AR.fbusy && Date.now() - (AR.bts || 0) > 60000 && typeof arBars === 'function'){ AR.fbusy = true; arBars().finally(() => { AR.fbusy = false; AR.bts = Date.now(); }); }
    const lb = typeof AR !== 'undefined' && AR.bars && AR.bars.length ? AR.bars[AR.bars.length - 1].c : null, last = typeof AR !== 'undefined' && AR.price != null ? +AR.price : lb, prev = typeof AR !== 'undefined' ? AR.bprev : null, ch = last != null && prev > 0 ? (last - prev) / prev * 100 : null;
    const str = 'QQQ ' + (last != null ? last.toFixed(2) : '--') + (ch != null ? (ch >= 0 ? '  +' : '  ') + ch.toFixed(2) + '%' : '') + '   ', col = ch == null ? '#9a8fae' : ch >= 0 ? '#39ff88' : '#ff4a6a', im = textImg(str, col, null), W_ = P.bandR - P.bandL;
    c.save(); c.beginPath(); c.rect(P.bandL, P.bandY, W_, 7); c.clip(); const off = (t * 14) % im.width; for (let x = P.bandL - off; x < P.bandR; x += im.width) c.drawImage(im, Math.round(x), P.bandY); c.restore(); glowAt(c, P.cx, P.bandY + 3, W_ * .6, col, .1); }
  for (const s of MG.srv || []) if (Math.floor(t * 3 + s.ph) % 4) px(c, s.x, s.y, 1, 1, (Math.floor(t + s.ph) % 5) ? '#00e5ff' : '#ff2bd6');
  const N = MG.ndl; if (N){ if (Math.floor(t * .9) % 2){ px(c, N.cx, N.top, 1, 1, '#ff3b3b'); glowAt(c, N.cx, N.top, 5, '#ff3b3b', .35); }
    N.rings.forEach((g, i) => { const k = (t * .6 + i * .33) % 1, x = Math.round(N.cx - g.w / 2 + k * g.w); px(c, x, g.y - 1, 2, 1, '#39ff88'); }); }
  const F = MG.fnd; if (F){ const s = F.slit, fl = .6 + .4 * Math.sin(t * 7) * Math.sin(t * 3.1); px(c, s.x, s.y, s.w, 3, rgba('#ff7a1a', .55 + .35 * fl)); glowAt(c, s.x + s.w / 2, s.y + 1, s.w * .5, '#ff7a1a', .12 + .1 * fl);
    F.stacks.forEach((x, i) => { for (let k = 0; k < 4; k++){ const u = (t * .25 + k / 4 + i * .4) % 1; px(c, x - 1 + Math.round(Math.sin(t + k) * 2 + u * 6), F.top - u * 22, 3 + Math.round(u * 3), 2, rgba('#9a90a8', .35 * (1 - u))); } }); }
  const Z = MG.zig, A = mgArchData(); if (Z && A && (A.busy || A.now)){ const gB = G.blds.find(B => B.theme === 'guild'); if (gB){ const y0 = Z.q.y + Z.h + 8, y1 = gB.base - 2, k = (t * .5) % 1, yy = Math.round(y0 + (y1 - y0) * k);
      px(c, gB.lx + 6, yy, gB.lw - 12, 1, 'rgba(127,208,255,.75)'); glowAt(c, gB.lx + gB.lw / 2, yy, 26, '#7fd0ff', .14);
      for (let x = gB.lx + 10; x < gB.lx + gB.lw - 10; x += 7) if (Math.floor(t * 4 + x) % 3 === 0) px(c, x, yy - 3, 2, 2, '#ffd166'); } }   // sparks where the scan "builds"
  for (const p of MG.pods || []) px(c, p.x, p.y, 4, 4, (Math.floor(t * .3 + p.ph) % 3) ? rgba('#ffd98a', .55 + .3 * dk) : '#0a0814'); }
if (typeof ncLife === 'function' && !MG.hooked){ MG.hooked = true; const _ncl = ncLife; ncLife = function(c, t, dt){ _ncl(c, t, dt); try { mgLife(c, t); } catch(e){} }; }
