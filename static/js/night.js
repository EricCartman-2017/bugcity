// ================================================================ NIGHT LIFE: nobody works at night. After ~18:00 the bugs leave their rooms for three small cyberpunk hangouts
// (NOODLES, NEON BAR, ARCADE) in the lot right of THE HIVE, sit there with little emoji bubbles, and walk home before their own bedtime (hive.js HV_SLP).
// Visual / behaviour only: stations keep running; only where the bug CHARACTERS are changes. A station that starts WORKING calls its bug back to work.
// Static art is baked once into STATIC (nlBuild); the live layer (nlCity) only adds slow glows, steam, screens and the guests.
const NL = {v: [], ver: 0, hive: null, hub: null, guild: null, b: {}, crew: {}, occ: {}, hs: {}, seen: {}, hov: -1, eve: false, et: 0};
const NL_H = 34, NL_SP = 20;
const NLV = [
  {id: 'noodle', name: 'NOODLES', col: '#ff8a3a', wall: '#3a2230', warm: '#ffb464', what: 'SLURPING', ico: ['noodle', 'laugh', 'heart', 'noodle']},
  {id: 'bar', name: 'NEON BAR', col: '#ff2bd6', wall: '#2a1a40', warm: '#ff7ad0', what: 'DRINKING', ico: ['drink', 'laugh', 'music', 'drink']},
  {id: 'arcade', name: 'ARCADE', col: '#19e6ff', wall: '#1a2440', warm: '#7fe0ff', what: 'PLAYING', ico: ['game', 'laugh', 'star', 'game']}];
const NL_PREF = {paperbot: 'noodle', opend: 'arcade', 'claude-trading': 'bar', 'claude-school': 'noodle', 'claude-research': 'noodle', 'claude-app': 'arcade', chromehearts: 'bar', shell: 'arcade', builder: 'arcade', foreman: 'bar',
  sift: 'noodle', inkwing: 'bar', stamp: 'arcade', checker: 'noodle', researcher: 'noodle', writer: 'bar', dj: 'bar', crew0: 'noodle', crew1: 'arcade', crew2: 'noodle', crew3: 'bar'};
// 5x5 pixel icons for the chat bubbles
const NL_ICO = {
  drink: [['#####', '.###.', '..#..', '..#..', '.###.'], '#ff6bd6'], noodle: [['.#.#.', '#####', '#####', '.###.', '..#..'], '#ffb347'],
  game: [['..#..', '..#..', '.###.', '#####', '#####'], '#19e6ff'], laugh: [['.###.', '#.#.#', '#####', '#...#', '.###.'], '#ffd166'],
  music: [['..###', '..#..', '..#..', '###..', '###..'], '#b06cff'], heart: [['.#.#.', '#####', '#####', '.###.', '..#..'], '#ff5a7a'], star: [['..#..', '..#..', '#####', '.###.', '.#.#.'], '#fff1a8']};
const nlHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const nlEve = () => { const n = performance.now(); if (n - NL.et > 1000){ NL.et = n; const h = nlHour(); NL.eve = h >= 18 || h < 6; } return NL.eve; };   // evening / night = 18:00 - 06:00
const nlNightNow = nlEve;
const nlGrace = () => nlEve() ? 8 : HV_GRACE;   // seconds an idle bug waits at its station before leaving (short at night: nobody idles at work then)
const nlOut = n => !!NL.b[n];   // this Hive bug is out at a hangout (or on its way): it is not at home and not at work
const nlHide = n => { const b = typeof HB !== 'undefined' && HB.bugs && HB.bugs[n]; return !!(b && b.nlHome); };   // a Hub agent asleep at home is nowhere in the Hub
const nlCrewAway = i => !!NL.crew[i];                                                            // a construction ant that is out or home is not in the Guild Hall bay

// ---- layout + baked art
function nlBuild(c, r){
  NL.ver++; NL.v = []; NL.hov = -1; NL.hive = NL.hub = NL.guild = null; if (VIEW !== 'city' || !G.blds) return;
  const hv = G.blds.find(B => B.theme === 'hive'); if (!hv) return; NL.hive = hv; NL.hub = G.blds.find(B => B.z.hubz) || null; NL.guild = G.blds.find(B => B.theme === 'guild') || null;
  const x0 = hv.lx + hv.lw + STREET + 2, x1 = G.W - 8, span = x1 - x0, gap = 5, n = Math.max(0, Math.min(3, Math.floor((span + gap) / (34 + gap)))); if (!n) return;
  const w = Math.min(46, Math.floor((span - (n - 1) * gap) / n)), base = hv.base, tot = n * w + (n - 1) * gap, X0 = x0 + Math.min(4, Math.max(0, Math.floor((span - tot) / 2)));
  // pavement under the three shops
  px(c, X0 - 4, base, tot + 8, 11, INK); px(c, X0 - 3, base + 1, tot + 6, 9, '#221a30'); px(c, X0 - 3, base + 1, tot + 6, 1, '#3a3050');
  for (let xx = X0 - 2; xx < X0 + tot + 2; xx += 6) px(c, xx, base + 6, 3, 1, '#2e2640');
  for (let i = 0; i < n; i++){ const V = Object.assign({idx: i, x: X0 + i * (w + gap), w, base}, NLV[i]); nlShop(c, V, r); NL.v.push(V); }
}
function nlSlots(V){   // where guests stand: in front of each cabinet (arcade) or along the counter (neighbours face each other)
  if (V.cab) return V.cab.map(cx => ({x: cx + 4, y: V.base - 1, dir: 0}));
  const n = V.w >= 42 ? 4 : 3, st = Math.floor((V.w - 20) / (n - 1)), a = []; for (let i = 0; i < n; i++) a.push({x: V.x + 7 + i * st, y: V.base - 1, dir: i % 2 ? 3 : 1}); return a; }
function nlShop(c, V, r){
  const x = V.x, w = V.w, base = V.base, h = NL_H, top = base - h, col = V.col, wall = V.wall, ow = w - 6, ox = x + 3, oy = top + 14, arc = V.id === 'arcade', oh = base - (arc ? 3 : 6) - oy;
  for (let k = 0; k < 14; k++){ const sp = Math.round(k * .7); px(c, x + 1 - sp, base + 1 + k, w - 2 + sp * 2, 1, rgba(V.warm, .2 * (1 - k / 14))); }   // warm light spilling on the street
  px(c, x - 1, top - 1, w + 2, h + 1, INK); px(c, x, top, w, h, wall);
  for (let yy = top + 2; yy < top + 8; yy += 3) px(c, x, yy, w, 1, shade(wall, .07));
  for (let i = 0; i < 6; i++) px(c, x + 2 + Math.floor(r() * (w - 4)), top + 2 + Math.floor(r() * 5), 1, 1, shade(wall, .16));
  px(c, x - 2, top - 3, w + 4, 3, INK); px(c, x - 1, top - 2, w + 2, 1, shade(wall, .28)); px(c, x - 1, top - 1, w + 2, 1, rgba(col, .85));   // roof lip + neon trim
  for (let i = 0; i < w; i++) px(c, x + i, top + 9, 1, 4 + (i % 4 < 2 ? 1 : 0), Math.floor(i / 3) % 2 ? col : shade(col, -.5));            // striped awning
  px(c, x, top + 8, w, 1, INK);
  px(c, ox - 1, oy - 1, ow + 2, oh + 2, INK); px(c, ox, oy, ow, oh, '#1b1022'); px(c, ox, oy, ow, oh, rgba(V.warm, .2)); px(c, ox, oy + oh - 5, ow, 5, rgba(V.warm, .16));
  if (V.id === 'noodle'){
    for (let i = 0; i < 4; i++){ const cx = ox + 2 + i * Math.floor((ow - 4) / 4); px(c, cx, oy, 4, 4, '#a8262b'); px(c, cx + 1, oy + 4, 2, 1, '#a8262b'); px(c, cx, oy, 4, 1, '#d4524a'); }   // noren curtain
    px(c, ox + 2, oy + 6, 5, 6, INK); px(c, ox + 3, oy + 7, 3, 4, '#ff5a3a'); px(c, ox + 3, oy + 7, 1, 4, '#ff9a6a'); px(c, ox + 4, oy + 5, 1, 1, INK);   // paper lantern
    px(c, ox + ow - 14, oy + 9, 12, 1, '#6b4a3a'); for (let j = 0; j < 3; j++){ px(c, ox + ow - 13 + j * 4, oy + 7, 3, 2, '#e8dcc0'); px(c, ox + ow - 13 + j * 4, oy + 8, 3, 1, '#6a8aa0'); }   // bowls on the shelf
    const pxx = x + w - 13; px(c, pxx - 1, base - 13, 11, 7, INK); px(c, pxx, base - 12, 9, 6, '#8a8a98'); px(c, pxx, base - 12, 9, 1, '#c8c8d4'); px(c, pxx + 1, base - 12, 7, 1, '#e8b860'); px(c, pxx - 2, base - 10, 1, 2, INK); px(c, pxx + 10, base - 10, 1, 2, INK);
    V.pot = {x: pxx + 4, y: base - 13}; }
  if (V.id === 'bar'){
    const nb = Math.max(3, Math.floor((ow - 12) / 4)); for (let s = 0; s < 2; s++){ const yy = oy + 4 + s * 6; px(c, ox + 1, yy + 3, nb * 4 + 1, 1, '#5a3a4a');
      for (let i = 0; i < nb; i++){ const bc = ['#ff6bd6', '#19e6ff', '#ffd166', '#7cf0a0', '#b06cff'][(i + s * 2) % 5]; px(c, ox + 2 + i * 4, yy, 2, 3, bc); px(c, ox + 2 + i * 4, yy - 1, 1, 1, shade(bc, .4)); } }
    px(c, ox, oy + 1, ow, 1, rgba(col, .5));
    const jx = x + w - 12, jy = base - 20; px(c, jx - 1, jy - 1, 11, 21, INK); px(c, jx, jy + 2, 9, 18, '#3a1a5a'); px(c, jx + 1, jy, 7, 2, '#3a1a5a'); px(c, jx + 2, jy - 1, 5, 1, '#3a1a5a'); px(c, jx + 1, jy + 2, 7, 1, '#7a4aa0');
    px(c, jx + 1, jy + 3, 7, 9, '#120a22'); px(c, jx + 1, jy + 14, 7, 2, '#c9973a'); px(c, jx + 3, jy + 17, 3, 1, '#ffd166'); V.juke = {x: jx, y: jy}; }
  if (arc){
    for (let yy = oy + 2; yy < oy + oh; yy += 4) px(c, ox, yy, ow, 1, rgba(col, .16)); V.cab = []; const nc = 3, sp = Math.floor((w - 8 - nc * 8) / (nc - 1)) + 8; V.cabs = [];
    for (let i = 0; i < nc; i++){ const cx = x + 4 + i * sp, cy = base - 20; V.cab.push(cx);
      px(c, cx - 1, cy - 1, 10, 21, INK); px(c, cx, cy, 8, 19, '#2a2150'); px(c, cx, cy, 8, 3, col); px(c, cx, cy, 8, 1, shade(col, .4)); px(c, cx + 1, cy + 4, 6, 6, '#06121e');
      px(c, cx + 1, cy + 11, 6, 2, '#4a4070'); px(c, cx + 2, cy + 11, 1, 1, '#ff5a5f'); px(c, cx + 5, cy + 11, 1, 1, '#ffd166'); px(c, cx + 3, cy + 10, 1, 1, '#c8c8d4'); px(c, cx + 3, cy + 14, 2, 1, '#ffd166'); px(c, cx + 1, cy + 18, 6, 1, '#1a1438');
      V.cabs.push({x: cx + 1, y: cy + 4}); } }
  if (!arc){ px(c, x, base - 6, w, 2, INK); px(c, x + 1, base - 6, w - 2, 1, '#a87a50'); px(c, x, base - 4, w, 4, INK); px(c, x + 1, base - 4, w - 2, 3, '#4a3024'); for (let i = 3; i < w - 1; i += 5) px(c, x + i, base - 4, 1, 3, '#3a2418'); }
  // stools / floor mats (the guests stand in front of them)
  V.slots = nlSlots(V); for (const s of V.slots){ if (arc) px(c, s.x - 3, base + 3, 7, 1, rgba(col, .35)); else { px(c, s.x, base + 4, 1, 3, INK); px(c, s.x - 2, base + 7, 5, 1, INK); } }
  // the neon sign on two wires
  const sw = tw(V.name) + 5, sx = x + ((w - sw) >> 1), sy = top - 14; px(c, sx + 3, sy + 8, 1, 3, INK); px(c, sx + sw - 4, sy + 8, 1, 3, INK);
  px(c, sx - 1, sy - 1, sw + 2, 9, INK); px(c, sx, sy, sw, 7, '#0a0812'); V.sg = {x: sx, y: sy, w: sw};
  V.hit = {x: x - 2, y: sy - 2, w: w + 4, h: base + 10 - (sy - 2)};
}

// ---- walking helpers
function nlPath(x, y, s0, dx, dy, s1){   // street route: stand-point -> along its street -> (vertical street) -> along the target street -> target point
  const p = [[x, y]]; if (Math.abs(y - s0) > .5) p.push([x, s0]);
  if (Math.round(s0) !== Math.round(s1)){ const vs = (G.roads && G.roads.vs) || [], vx = vs.length ? vs.reduce((a, v) => Math.abs(v - x) < Math.abs(a - x) ? v : a, vs[0]) : x; p.push([vx, s0], [vx, s1]); }
  p.push([dx, s1]); if (Math.abs(dy - s1) > .5) p.push([dx, dy]); return p; }
function nlWalk(e, dt, sp){   // true when the last waypoint is reached
  let rem = sp * dt;
  while (rem > 0 && e.i < e.pts.length){ const q = e.pts[e.i], dx = q[0] - e.x, dy = q[1] - e.y, d = Math.hypot(dx, dy); if (d < .01){ e.i++; continue; }
    const s = Math.min(d, rem); e.x += dx / d * s; e.y += dy / d * s; rem -= s; e.phase += s; e.dir = dirOf(dx, dy); if (s >= d - .001) e.i++; }
  return e.i >= e.pts.length; }
function nlSit(s){ const v = NL.v[s.vi], sl = v && v.slots[s.si]; if (!sl) return; s.e.x = sl.x; s.e.y = sl.y; s.e.dir = sl.dir; s.st = 'at'; s.e.i = s.e.pts.length; }
function nlBack(s, B){   // walk home: retrace the way here, or take the street from the seat
  const e = s.e, v = NL.v[s.vi];
  if (s.st === 'out') e.pts = [[e.x, e.y]].concat(e.pts.slice(0, e.i).reverse());
  else e.pts = nlPath(e.x, e.y, Math.round(NL.hive.streetY), B.door.x, B.door.y - 2, Math.round(B.streetY));
  e.i = 1; s.st = 'back'; }
// who sits where: personality picks the place, the day seeds a change of mind; neighbours share a table
function nlPick(id){
  const n = NL.v.length; if (!n) return null; const h = hvHash(id + new Date().toDateString()); let pi = NL.v.findIndex(v => v.id === NL_PREF[id]); if (pi < 0) pi = hvHash(id) % n;
  if (h % 100 < 35) pi = (pi + 1 + ((h >> 8) % (n - 1 || 1))) % n;
  for (let k = 0; k < n; k++){ const vi = (pi + k) % n, v = NL.v[vi], m = v.slots.length, free = []; for (let s = 0; s < m; s++) if (!NL.occ[vi + ':' + s]) free.push(s); if (!free.length) continue;
    const next = free.filter(s => NL.occ[vi + ':' + (s - 1)] || NL.occ[vi + ':' + (s + 1)]), si = next.length && (h >> 5) % 10 < 6 ? next[(h >> 3) % next.length] : free[(h >> 3) % free.length]; NL.occ[vi + ':' + si] = id; return {vi, si}; }
  return null; }
// one guest state machine (Hive bugs and construction ants): out -> at -> back -> gone. canGo = may leave now, mustBack = go home now, fast = hurry (a station needs it)
function nlAdvance(S, k, id, B, canGo, mustBack, fast, t, dt, first, day){
  let s = S[k];
  if (!s){ if (!canGo || !NL.hive) return false; const pk = nlPick(id); if (!pk) return false; const sl = NL.v[pk.vi].slots[pk.si];
    const e = {x: B.door.x, y: B.door.y - 2, dir: 2, phase: 0, seed: hvHash(id) % 100 / 10, i: 1, ver: NL.ver}; e.pts = nlPath(e.x, e.y, Math.round(B.streetY), sl.x, sl.y, Math.round(NL.hive.streetY));
    s = S[k] = {st: 'out', e, vi: pk.vi, si: pk.si, until: day ? t + 900 + hvHash(id + 'u') % 900 : 0}; if (first) nlSit(s); return false; }
  const v = NL.v[s.vi]; if (!v){ delete S[k]; return true; }
  if (s.e.ver !== NL.ver){ if (s.st === 'back'){ delete S[k]; return true; } s.e.ver = NL.ver; nlSit(s); if (mustBack) nlBack(s, B); return false; }   // the city was re-laid out: snap to the seat
  if (s.st === 'out'){ if (mustBack) nlBack(s, B); else if (nlWalk(s.e, dt, NL_SP)){ nlSit(s); s.t0 = t; } }
  else if (s.st === 'at'){ if (mustBack || (s.until && t > s.until) || (!s.until && !NL.eve)) nlBack(s, B); }
  else if (s.st === 'back'){ if (nlWalk(s.e, dt, fast ? 34 : NL_SP + 4)){ delete S[k]; return true; } }
  return false; }

// ---- per-frame brain for the Hive residents and the construction crew (Hub agents: nlHub, called from hbIdle)
function nlTick(t, dt){
  if (!G.ready || !BOTS.length || !NL.ver || !NL.hive || !HV.un.length) return;
  nlEve(); const hasV = NL.v.length > 0, h = nlHour(); NL.occ = {};
  const occ = (s, k) => { if (s && (s.st === 'out' || s.st === 'at')) NL.occ[s.vi + ':' + s.si] = k; };
  for (const n in NL.b) occ(NL.b[n], n); for (const i in NL.crew) occ(NL.crew[i], 'crew' + i);
  for (const n in HB.bugs){ const b = HB.bugs[n]; if (b.nl && b.loc !== 'city') b.nl = null; else if (b.nl){ if (!hasV && b.nl.st !== 'home') b.nl = null; else occ(b.nl, n.toLowerCase()); } }
  for (const u of HV.un){
    if (u.interns || u.ants || !u.key || u.key === 'leader') continue; const n = u.key, p = HV.p[n]; if (!p) continue; const first = !NL.seen[n]; NL.seen[n] = 1;
    if (p.loc !== 'home' || !hasV){ if (NL.b[n]) delete NL.b[n]; NL.hs[n] = 0; continue; }
    if (!NL.hs[n]) NL.hs[n] = t;
    const b = BOTS.find(q => q.name === n), want = n === 'foreman' ? !!(typeof THINKING !== 'undefined' && THINKING) : !!(b && hvWant(b)), asl = hvAsleepT(n), long = t - NL.hs[n] > 1200 && h >= 9 && h < 18;   // idle at home a good while: step out for a break
    if (nlAdvance(NL.b, n, n, NL.hive, !want && !asl && (NL.eve || long), want || asl, want, t, dt, first && NL.eve, !NL.eve)) NL.hs[n] = t; }
  const gB = NL.guild, wk = typeof glCrewState === 'function' ? !!glCrewState().wk : false, asl = hvAsleepT('crew'), away = asl || (NL.eve && !hasV);
  for (let i = 0; i < 4; i++){ const k = 'crew' + i, s = NL.crew[i], first = !NL.seen[k]; NL.seen[k] = 1; if (!gB){ continue; }
    if (wk){ if (s && s.st === 'home') delete NL.crew[i]; else if (s) nlAdvance(NL.crew, i, k, gB, false, true, true, t, dt, false, false); continue; }
    if (s && s.st === 'home'){ if (!away) delete NL.crew[i]; continue; }
    if (!s){ if (away && NL.eve){ NL.crew[i] = {st: 'home'}; continue; } if (!NL.eve || asl) continue; }
    else if (!hasV && s.st !== 'back'){ delete NL.crew[i]; continue; }
    if (nlAdvance(NL.crew, i, k, gB, NL.eve && !away, away || !NL.eve, false, t, dt, first, false) && away) NL.crew[i] = {st: 'home'}; }
}

// ---- Hub agents (Checker, Researcher, Writer, DJ, the interns): out for the evening, home (the Hive) at bedtime. Called from hbIdle; returns true when it took over this frame.
const nlIntern = nm => HV.un.some(u => u.interns && u.interns.includes(nm));
function nlWake(b, g){ b.nlHome = false; b.loc = 'hub'; b.abs = false; b.x = g.door.x; b.y = g.door.y - 2; b.tgt = null; b.leaving = false; }
function nlPlace(b, e, dt, walking){ b.x = e.x; b.y = e.y + 5; if (walking){ b.face = e.dir === 3 ? -1 : e.dir === 1 ? 1 : b.face; b.moving = true; b.phase += dt * 11; b.mode = 'walk'; } else { b.face = e.dir === 3 ? -1 : 1; b.moving = false; b.mode = 'idle'; } }
function nlHubGo(b, kind, first, k){   // b stands at (or near) a spot in the city: start the way to a seat / to the Hive door
  const cg = HB.cityGeo, H = NL.hive; if (!cg || !H) return false;
  const e = {x: b.x, y: b.y - 5, dir: 2, phase: 0, seed: hvHash(k) % 100 / 10, i: 1, ver: NL.ver}, s0 = Math.round(cg.streetY), s1 = Math.round(H.streetY);
  if (kind === 'home'){ e.pts = nlPath(e.x, e.y, s0, H.door.x, H.door.y - 2, s1); b.nl = {st: 'home', e, vi: -1, si: -1}; return true; }
  const pk = nlPick(k); if (!pk) return false; const sl = NL.v[pk.vi].slots[pk.si]; e.pts = nlPath(e.x, e.y, s0, sl.x, sl.y, s1);
  b.nl = {st: 'out', e, vi: pk.vi, si: pk.si, until: 0}; if (first){ nlSit(b.nl); nlPlace(b, e, 0, false); } return true; }
function nlHub(b, t, dt, g){
  const nm = b.name, k = nm.toLowerCase(); if (k === 'architect' || b.loc === 'guild' || b.loc === 'post' || !NL.ver || !NL.hive || !HV.un.length) return false;
  if (/^dj$/i.test(nm) && typeof SKY !== 'undefined' && (SKY.aboard || SKY.fly)) return false;
  if (b.active > 0 || (b.plan && b.plan.length) || b.cur){ if (b.nlHome) nlWake(b, g); b.nl = null; return false; }   // real work always wins
  const sk = nlIntern(nm) ? 'interns' : 'hub:' + k; if (!HV_SLP[sk]){ const s = 22 + (hvHash(k) % 4) * .5; HV_SLP[sk] = [Math.floor(s) + ':' + (s % 1 ? '30' : '00'), '06:30']; }
  const asl = hvAsleepT(sk), hasV = NL.v.length > 0, away = asl || (nlEve() && !hasV), out = nlEve() && !away && hasV, first = !b.nlSeen, cg = HB.cityGeo; b.nlSeen = 1;
  if (b.nlHome){ if (away){ b.mode = 'idle'; b.moving = false; return true; } nlWake(b, g); }
  if (b.loc === 'hub'){
    if (!away && !out) return false;
    if (!cg){ if (away){ b.nlHome = true; return true; } return false; }
    if (first && away){ b.nlHome = true; b.mode = 'idle'; return true; }   // page loaded after bedtime: already in bed
    if (!(b.lf && b.lf.soc) || away){ if (!hbMove(b, g.door.x, g.door.y - 2, 24, dt)){ b.lfPose = null; b.lf = null; b.parcel = null; return true; }
      b.loc = 'city'; b.abs = false; b.x = cg.doorX; b.y = cg.doorY; b.leaving = false; b.tgt = null; b.lfPose = null; b.lf = null;
      if (!nlHubGo(b, away ? 'home' : 'out', false, k)){ b.backAt = t + 20; return false; } nlPlace(b, b.nl.e, dt, true); return true; }
    return false; }
  if (b.loc !== 'city' || !cg) return false;
  let s = b.nl;
  if (!s){ if (away){ if (!nlHubGo(b, 'home', false, k)) return false; s = b.nl; } else if (out){ if (!nlHubGo(b, 'out', first, k)) return false; s = b.nl; if (first){ b.mode = 'idle'; return true; } } else return false; }
  if (s.st === 'home'){ if (nlWalk(s.e, dt, NL_SP)){ b.nl = null; b.loc = 'hub'; b.x = g.door.x; b.y = g.door.y - 2; b.nlHome = true; b.moving = false; b.mode = 'idle'; return true; } nlPlace(b, s.e, dt, true); return true; }
  if (away){ const e = s.e; if (s.st === 'out') e.pts = [[e.x, e.y]].concat(e.pts.slice(0, e.i).reverse()).concat(nlPath(e.pts[0][0], e.pts[0][1], Math.round(cg.streetY), NL.hive.door.x, NL.hive.door.y - 2, Math.round(NL.hive.streetY)).slice(1));
    else e.pts = nlPath(e.x, e.y, Math.round(NL.hive.streetY), NL.hive.door.x, NL.hive.door.y - 2, Math.round(NL.hive.streetY));
    e.i = 1; s.st = 'home'; nlPlace(b, e, dt, true); return true; }
  if (!out){ b.nl = null; b.backAt = t; return false; }   // morning: the normal city routine walks it back into the Hub
  if (s.e.ver !== NL.ver){ s.e.ver = NL.ver; nlSit(s); }
  if (s.st === 'out'){ if (nlWalk(s.e, dt, NL_SP)){ nlSit(s); nlPlace(b, s.e, dt, false); } else nlPlace(b, s.e, dt, true); return true; }
  const sl = NL.v[s.vi] && NL.v[s.vi].slots[s.si]; if (!sl){ b.nl = null; return false; } s.e.x = sl.x; s.e.y = sl.y; s.e.dir = sl.dir; nlPlace(b, s.e, dt, false); return true; }

// ---- live layer (city view): slow glows, steam, jukebox, screens, guests + bubbles
function nlEach(fn){
  for (const n in NL.b){ const s = NL.b[n], b = BOTS.find(q => q.name === n); fn({kind: 'bug', key: n, s, e: s.e, name: String(lookOf(n, undefined, b && b.color).name || n), col: b ? b.color : undefined}); }
  for (const n in HB.bugs){ const b = HB.bugs[n]; if (b.nl && b.loc === 'city' && b.nl.st !== 'home') fn({kind: 'hub', key: n.toLowerCase(), s: b.nl, e: {x: b.x, y: b.y - 5, dir: b.nl.e.dir}, name: b.name, col: b.col}); }
  for (const i in NL.crew){ const s = NL.crew[i]; if (s.st !== 'home') fn({kind: 'ant', key: 'crew' + i, s, e: s.e, name: 'Construction ant ' + GL_CREW[i % GL_CREW.length][0].toLowerCase(), col: GL_CREW[i % GL_CREW.length][1], i: +i}); } }
function nlBubble(c, x, y, ico, t){ const I = NL_ICO[ico]; if (!I) return; const bx = Math.round(x) - 4, by = Math.round(y);
  px(c, bx, by, 9, 9, INK); px(c, bx + 1, by + 1, 7, 7, '#17111f'); px(c, bx + 1, by + 1, 7, 1, I[1]); px(c, bx + 4, by + 9, 1, 1, INK);
  I[0].forEach((row, yy) => { for (let xx = 0; xx < 5; xx++) if (row[xx] === '#') px(c, bx + 2 + xx, by + 2 + yy, 1, 1, I[1]); }); }
function nlCity(c, t, dt, items){
  if (!NL.v.length || VIEW !== 'city') return; const dk = typeof wxDark === 'function' ? wxDark() : 0;
  for (const V of NL.v){
    const pul = .8 + .2 * Math.sin(t * 1.1 + V.idx * 2), hov = NL.hov === V.idx, cx = V.x + (V.w >> 1), sg = V.sg, base = V.base;
    px(c, sg.x, sg.y, sg.w, 1, rgba(V.col, .35 + .4 * pul)); px(c, sg.x, sg.y + 6, sg.w, 1, rgba(V.col, .35 + .4 * pul));   // slow neon tube pulse
    text(c, V.name, sg.x + 2, sg.y + 1, hov ? '#fff1a8' : pul > .9 ? V.col : shade(V.col, -.18), 'left', null);
    glowAt(c, cx, sg.y + 3, V.w * .8, V.col, (.08 + .12 * dk) * pul); glowAt(c, cx, base - 9, V.w * .75, V.warm, .08 + .1 * dk); glowAt(c, cx, base + 8, V.w * .9, V.warm, .05 + .08 * dk);
    if (hov){ const k = '#ffb627'; for (const [xx, yy, sx, sy] of [[V.hit.x, V.hit.y, 1, 1], [V.hit.x + V.hit.w - 1, V.hit.y, -1, 1], [V.hit.x, V.hit.y + V.hit.h - 1, 1, -1], [V.hit.x + V.hit.w - 1, V.hit.y + V.hit.h - 1, -1, -1]]){ px(c, sx > 0 ? xx : xx - 3, yy, 4, 1, k); px(c, xx, sy > 0 ? yy : yy - 3, 1, 4, k); } }
    if (V.pot){ for (let i = 0; i < 3; i++){ const k = (t * .3 + i / 3) % 1; c.globalAlpha = (1 - k) * .55; px(c, V.pot.x + Math.round(Math.sin(t * .8 + i * 2) * 1.5), V.pot.y - 1 - k * 9, k < .5 ? 2 : 1, 1, '#f4ecd8'); } c.globalAlpha = 1; }
    if (V.juke){ const J = V.juke, lit = Math.floor(t * 1.3) % 3; for (let r_ = 0; r_ < 3; r_++) px(c, J.x + 2, J.y + 4 + r_ * 3, 5, 2, r_ === lit ? '#ffd166' : rgba(V.col, .55));
      glowAt(c, J.x + 4, J.y + 8, 12, V.col, .1 + .08 * Math.sin(t * 1.5)); const k = (t * .25) % 1; c.globalAlpha = 1 - k; px(c, J.x + 10 + Math.round(Math.sin(t * 2) * 2), J.y - 2 - k * 10, 1, 2, '#fff1a8'); c.globalAlpha = 1; }
    if (V.cabs) V.cabs.forEach((q, i) => { const ci = Math.floor(t * .6 + i * 1.7) % 4, k = ['#19e6ff', '#ff2bd6', '#7cf0a0', '#ffd166'][ci]; px(c, q.x, q.y, 6, 6, shade(k, -.55)); px(c, q.x + (Math.floor(t * 2 + i) % 4), q.y + 2 + (ci % 2) * 2, 2, 1, k); px(c, q.x, q.y, 6, 1, rgba(k, .6)); glowAt(c, q.x + 3, q.y + 3, 9, k, .12); }); }
  // the guests
  nlEach(o => {
    const e = o.e, s = o.s, at = s.st === 'at', v = NL.v[s.vi], dir = e.dir;
    if (o.kind === 'bug'){ const L = lookOf(o.key), n = o.key; items.push({y: e.y + 5, f: () => { drawChar(c, e, n, t, {pose: at ? 'idle' : 'walk', col: o.col, badge: false}); if (!at && typeof wxUmb === 'function' && wxUmb(e)) wxUmbrella(c, Math.round(e.x), Math.round(e.y), Math.floor(e.seed));
        hvOutfit(c, Math.round(e.x), Math.round(e.y), L, t, {dir: e.dir, key: n, moving: !at, hd: Math.floor(e.phase / 2.6) & 1}); }}); }
    else if (o.kind === 'ant') items.push({y: e.y + 4, f: () => glAnt(c, e.x, e.y + 4, t, o.i, e.dir === 3 ? 3 : 1, {walk: !at})});
    if (!at || !v) return;   // a bubble every ~10 s per pair of neighbours (slow, calm); both neighbours show the same icon, as if chatting
    const grp = (s.si >> 1) + v.idx * 7 + hvHash(new Date().toDateString()) % 5, per = 11 + grp % 4, ph = (t + grp * 3.7) % per;
    if (ph < 2.6){ const ico = v.ico[Math.floor((t + grp * 3.7) / per) % v.ico.length]; items.push({y: 9999, f: () => nlBubble(c, e.x, e.y - 24 + (ph > 1.3 ? 1 : 0), ico, t)}); }
  }); }

// ---- click a hangout: who is there right now
function nlOpen(V){
  const old = document.getElementById('nlCard'); if (old){ old.remove(); if (old.dataset.v === String(V.idx)) return; }
  const d = document.createElement('div'); d.id = 'nlCard'; d.dataset.v = V.idx;
  d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;min-width:230px;background:#1c1626;border:2px solid ' + V.col + ';color:#e8dcc0;font:13px monospace;padding:12px 16px;box-shadow:0 4px 18px rgba(0,0,0,.6);cursor:pointer';
  const h = document.createElement('div'); h.textContent = V.name; h.style.cssText = 'color:' + V.col + ';font-weight:bold;margin-bottom:8px;letter-spacing:1px'; d.appendChild(h);
  let n = 0; nlEach(o => { if (o.s.vi !== V.idx) return; n++; const r = document.createElement('div'); r.style.cssText = 'display:flex;justify-content:space-between;gap:18px;padding:2px 0';
    const a = document.createElement('span'), b = document.createElement('span'); a.textContent = o.name; b.textContent = o.s.st === 'at' ? V.what : 'ARRIVING'; b.style.color = o.s.st === 'at' ? '#7cf0a0' : '#ff9f6b'; r.appendChild(a); r.appendChild(b); d.appendChild(r); });
  if (!n){ const r = document.createElement('div'); r.textContent = nlEve() ? 'Nobody here right now.' : 'Closed. Opens after work (18:00).'; r.style.color = '#9a8fae'; d.appendChild(r); }
  const f = document.createElement('div'); f.textContent = 'click to close'; f.style.cssText = 'margin-top:8px;color:#8a7a9a;font-size:11px'; d.appendChild(f); d.onclick = () => d.remove(); document.body.appendChild(d); }
function nlHit(x, y){ if (VIEW !== 'city') return null; for (const V of NL.v) if (inR(V.hit, x, y)) return V; return null; }
$('mapc').addEventListener('mousemove', e => { if (VIEW !== 'city' || !NL.v.length){ NL.hov = -1; return; } const r = $('mapc').getBoundingClientRect(), V = nlHit((e.clientX - r.left) / G.S, (e.clientY - r.top) / G.S); NL.hov = V ? V.idx : -1; });
$('mapc').addEventListener('mouseleave', () => { NL.hov = -1; });
