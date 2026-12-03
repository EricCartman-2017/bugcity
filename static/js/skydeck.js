// ================================================================ SKY DECK DANCE FLOOR (loaded after city.js)
// Off-duty bugs (idle station / idle Hub bug, 3+ min, empty to-do) fly up to the DJ airship and dance on a rhythm-game style beat grid.
// EVERYTHING is quantized to the music clock: skdClock() turns the audio bar clock (or a 120 bpm virtual clock when silent) into beats, and a dancer
// only picks its next tile when a NEW beat arrives (one hop, up/down/left/right, landing before the next beat). Hooks: city.js (skyTick/skyDrawCity/
// skyShip/skyDrawInside), bugs.js (station 'away' mode), rooms.js (AWAY tag), music.js (club vs chill key + activity).
const SKD_C = 8, SKD_R = 4, SKD_DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], SKD_MAX = 5;
const SKD = {dn: [], idle: {}, next: {}, chk: 0, gap: 0, n: 0, bi: -1, bars: 0, ph: 0, fresh: false, flash: 0, shake: 0, dropPend: false, wasDrop: false, mAt: 0, cg: null, rq: null, trails: []};
const SKD_HOP = {ledgerling: 5, pip: 1, forgemother: 3, quill: 2, wirewick: 5}, SKD_SQ = {forgemother: 1.9, quill: .45, pip: .7};
const skdAway = id => SKD.dn.some(d => d.id === id), skdGone = id => SKD.dn.some(d => d.id === id && d.ph !== 'door');
const skdDancing = () => SKD.dn.filter(d => d.ph === 'dance'), skdN = () => skdDancing().length;
const skdAct = () => VIEW === SKYV ? (skdN() >= 4 ? 5 : skdN() >= 2 ? 4 : skdN() >= 1 ? 3 : 0) : 0;   // activity bump so 2+ dancers = full club mix (4+ = drops)
const skdNight = () => wxNight();
const skdTodo = k => [k, String(k).toLowerCase()].some(q => { const L = TD.lists[q]; return !!L && L.items.some(i => i.status === 'queued' || i.status === 'doing'); });
const skdBob = (t, busy) => skdN() ? (SKD.ph < .5 ? 1 : 0) : Math.floor(t * (busy ? 6 : 2.2)) % 2;   // Vinyl bobs on the beat once anyone dances
const skdRand = (a, b) => a + Math.random() * (b - a);

// ---- the music clock: beat counter + phase (0..1 inside the beat) + position in the bar. Audio bar clock when music plays, else 120 bpm (same as skyKick's old fallback)
function skdClock(t){ const c = SND.ctx, S = SND.S, au = c && c.state === 'running' && SND.mode === 2 && S.barT && S.beatLen, bl = au ? S.beatLen : .5, x = au ? (c.currentTime - S.barT) / bl : t / bl, fl = Math.floor(x), bi = ((fl % 4) + 4) % 4;
  SKD.ph = x - fl; SKD.fresh = 0;   // fresh = how many beats passed since the last frame (a slow frame can skip some; none are lost)
  if (bi !== SKD.bi){ const st = SKD.bi >= 0 ? (bi - SKD.bi + 4) % 4 : 0; SKD.fresh = st; SKD.n += st || 1; if (bi === 0 || bi < SKD.bi) SKD.bars++; SKD.bi = bi; }
  const dr = au && S.drop === 2; if (dr && !SKD.wasDrop) SKD.dropPend = true; SKD.wasDrop = !!dr;   // the song's drop -> the floor flashes on the next downbeat
  if (!au && SKD.fresh && bi === 0 && SKD.bars % 16 === 0) SKD.dropPend = true; }   // silent: a drop moment every 16 bars so the floor still has its show
function skdDrop(){ SKD.dropPend = false; if (!skdN()) return; SKD.flash = 1; for (const d of skdDancing()) d.big = SKD.n;   // everyone jumps
  if (VIEW === SKYV && G.skyFy){ const g = skdGeo(); for (const d of skdDancing()) chBurst(g.x0 + d.ti * g.tz + g.tz / 2, g.y0 + d.tj * g.tz, d.col, 6); } }

// ---- who goes: idle station bugs / idle Hub bugs, checked once a second
function skdStIdle(b){ const st = ST[b.name]; return !!st && !!st.room && hvLoc(b.name) === 'work' && b.kind !== 'builder' && b.kind !== 'browser' && isOn(b) && stateOf(b) === 'idle' && !liveAct(b.name) && !b.busy_action && !skdTodo(b.name) && !CH.walk.some(w => w.key === b.name) && !(st.lf && st.lf.soc); }
const skdHubIdle = (n, b) => b.loc === 'hub' && b.mode === 'idle' && !b.active && !b.leaving && !b.abs && !/^dj$/i.test(n) && !skdTodo(n);
function skdSched(t){ const seen = {}, cand = [];
  const mark = id => { seen[id] = 1; if (SKD.idle[id] == null){ SKD.idle[id] = t; if (SKD.next[id] == null) SKD.next[id] = t + 180 + Math.random() * 420; }   // idle for 3+ min, then spread the first trips out
    if (t - SKD.idle[id] >= 180 && t >= SKD.next[id] && !skdAway(id)) cand.push(id); };
  for (const b of BOTS) if (skdStIdle(b)) mark(b.name);
  if (typeof HB !== 'undefined' && HB.bugs) for (const n in HB.bugs) if (skdHubIdle(n, HB.bugs[n])) mark('hub:' + n);
  for (const id in SKD.idle) if (!seen[id] && !skdAway(id)) delete SKD.idle[id];   // real work / a to-do item resets the 3-minute clock
  if (cand.length && SKD.dn.length < SKD_MAX && t - SKD.gap > 25){ SKD.gap = t; skdGo(cand[Math.floor(Math.random() * cand.length)], t); } }
function skdGo(id, t){ const hub = id.indexOf('hub:') === 0, n = hub ? id.slice(4) : id, b = hub ? HB.bugs[n] : BOTS.find(q => q.name === n); if (!b) return; const key = hub ? n.toLowerCase() : n, nm = lookOf(key).name.toLowerCase();
  SKD.dn.push({id, kind: hub ? 'hub' : 'st', key, st: hub ? null : ST[n], col: hub ? b.col : b.color, sp: hub ? b.sp : undefined, ph: hub ? 'out' : 'door', t0: t, dur: 1.2, seed: Math.random() * 9, pers: nm,
    stay: skdNight() ? skdRand(120, 300) : skdRand(60, 180), ti: 0, tj: 0, fx: 0, fy: 0, dx: 0, hx: Math.random() < .5 ? 1 : -1, vy: Math.random() < .5 ? 1 : -1, k: 0, roll: 0}); }
const skdBusy = d => { const hub = d.kind === 'hub', b = hub ? HB.bugs[d.id.slice(4)] : BOTS.find(q => q.name === d.id); if (!b) return true;
  return hub ? (b.active > 0 || skdTodo(d.id.slice(4))) : (!isOn(b) || stateOf(b) !== 'idle' || !!liveAct(b.name) || !!b.busy_action || skdTodo(b.name)); };
function skdDoorXY(d){ const r = d.st.room; if (!r) return null; return {x: r.door.x, y: r.y + r.h - 9}; }
function skdPh(d, ph, t, dur){ d.ph = ph; d.t0 = t; d.dur = dur; }
function skdEnd(d, t){ const i = SKD.dn.indexOf(d); if (i >= 0) SKD.dn.splice(i, 1); if (SKD.rq && SKD.rq.d === d) SKD.rq = null;
  SKD.next[d.id] = t + (skdNight() ? 330 : 600) * skdRand(.8, 1.2); if (d.busy) delete SKD.idle[d.id];   // ~1 trip per 10 min, the rest of the time it does its normal in-room routines
  if (d.st && d.st.bug){ const e = d.st.bug, p = skdDoorXY(d); if (p){ e.x = p.x; e.y = p.y; e.moving = false; e.gx = null; } } }   // back in its room at the door
function skdLand(d, t){ const used = {}; skdDancing().forEach(q => { used[q.ti + ',' + q.tj] = 1; }); const free = []; for (let j = 0; j < SKD_R; j++) for (let i = 0; i < SKD_C; i++) if (!used[i + ',' + j]) free.push([i, j]);
  const p = free[Math.floor(Math.random() * free.length)] || [0, 0]; d.ti = d.fx = p[0]; d.tj = d.fy = p[1]; d.dx = 0; skdPh(d, 'dance', t, 0); d.until = t + d.stay; d.land = t; }

// ---- every frame (called from skyTick)
function skdTick(t, dt){ skdClock(t); if (t - SKD.chk > 1){ SKD.chk = t; if (G.ready) skdSched(t); }
  for (const d of SKD.dn.slice()){
    if (d.ph !== 'ret' && skdBusy(d)){ if (d.ph === 'door'){ d.busy = true; skdEnd(d, t); continue; } skdPh(d, 'ret', t, 1.9); d.busy = true; }   // real work / a to-do arrived: straight back
    const p = t - d.t0;
    if (d.ph === 'door'){ const e = d.st.bug, q = skdDoorXY(d); if (!q){ skdEnd(d, t); continue; } if (!e || p > 10 || (!e.moving && Math.hypot(e.x - q.x, e.y - q.y) < 3)) skdPh(d, 'out', t, 1.2); }
    else if (d.ph === 'out' && p > d.dur) skdPh(d, 'fly', t, 4.5);
    else if (d.ph === 'fly' && p > d.dur) skdLand(d, t);
    else if (d.ph === 'dance' && t > d.until) skdPh(d, 'ret', t, 3.5);
    else if (d.ph === 'ret' && p > d.dur) skdEnd(d, t); }
  if (SKD.fresh){ if (SKD.bi === 0 && SKD.dropPend) skdDrop(); const nEnd = SKD.n, nf = SKD.fresh; for (let k = 0; k < nf; k++){ SKD.n = nEnd - nf + 1 + k; skdBeat(t); } SKD.n = nEnd;   // replay every beat that passed

    if (VIEW === 'city' && skdN() && SND.ctx && SND.mode && SKY.ship && SKY.ship.x > -10 && SKY.ship.x < G.W + 10){ const v = .12 * (1 - Math.abs(SKY.ship.x - G.W / 2) / (G.W / 2 + 40));   // the city hears the airship faintly as it passes over
      tone(70, .14, {type: 'sine', vol: v, slide: .5}); if (skdN() >= 2) tone(6500, .03, {type: 'square', vol: v * .12, when: (SND.S.beatLen || .5) / 2}); } }
  for (const d of skdDancing()) if (SKD.ph >= .7 && d.landN !== SKD.n){ d.landN = SKD.n;   // landing: Forgemother's stomp shakes the floor
    if (d.pers === 'forgemother'){ SKD.shake = 1; if (VIEW === SKYV){ SFX.chip('thud'); if (G.skyFy){ const g = skdGeo(); lfP(g.x0 + d.ti * g.tz + g.tz / 2, g.y0 + (d.tj + 1) * g.tz - 2, '#ff8a3c', 3, 12); } } } }
  SKD.flash = Math.max(0, SKD.flash - dt * 1.3); SKD.shake = Math.max(0, SKD.shake - dt * 5); }

// ---- the per-beat step: group moments, then each dancer picks ONE neighbouring tile (its personality decides which)
function skdOk(d, i, j){ return i >= 0 && i < SKD_C && j >= 0 && j < SKD_R && !SKD.dn.some(q => q !== d && q.ph === 'dance' && q.ti === i && q.tj === j); }
function skdTry(d, vecs, strict){ for (const v of vecs) if (skdOk(d, d.ti + v[0], d.tj + v[1])) return [d.ti + v[0], d.tj + v[1]]; if (strict) return null;
  const o = SKD_DIR.slice().sort(() => Math.random() - .5); for (const v of o) if (skdOk(d, d.ti + v[0], d.tj + v[1])) return [d.ti + v[0], d.tj + v[1]]; return [d.ti, d.tj]; }
const skdR = () => SKD_DIR[Math.floor(Math.random() * 4)];
function skdPers(d){ const P = d.pers; let to;
  if (P === 'ledgerling'){ d.k++; const vert = d.k & 1, v = vert ? [0, d.vy] : [d.hx, 0]; to = skdTry(d, [v], true); if (vert) d.vy = -d.vy; if (to) return to; if (!vert) d.hx = -d.hx; return skdTry(d, [vert ? [0, d.vy] : [d.hx, 0]]); }   // zig-zag
  if (P === 'pip'){ if (d.roll > 0 && d.rv){ d.roll--; to = skdTry(d, [d.rv], true); if (to) return to; } d.rv = skdR(); d.roll = 1; return skdTry(d, [d.rv]); }                                  // rolls 2 tiles
  if (P === 'forgemother'){ if (!d.rv || d.k++ % 4 === 0) d.rv = skdR(); to = skdTry(d, [d.rv], true); if (to) return to; d.rv = skdR(); return skdTry(d, [d.rv]); }                       // heavy straight stomps
  if (P === 'quill'){ d.k++; return skdTry(d, [SKD_DIR[d.k & 3]]); }                                                                                                                          // careful little loop
  if (P === 'wirewick'){ if (!d.rv || Math.random() < .35) d.rv = skdR(); to = skdTry(d, [d.rv], true); if (to) return to; d.rv = skdR(); return skdTry(d, [d.rv]); }                       // leaves glowing trails
  return skdTry(d, [skdR()]); }
function skdCongaHead(d, cg){ const N = SKD_C * SKD_R, idx = (i, j) => j * SKD_C + (j & 1 ? SKD_C - 1 - i : i), at = k => { const j = Math.floor(k / SKD_C), r = k % SKD_C; return [j & 1 ? SKD_C - 1 - r : r, j]; };
  const k = idx(d.ti, d.tj); if (!cg.dir) cg.dir = k < N / 2 ? 1 : -1; let nk = k + cg.dir; if (nk < 0 || nk >= N){ cg.dir = -cg.dir; nk = k + cg.dir; } const to = at(nk); return skdOk(d, to[0], to[1]) ? to : [d.ti, d.tj]; }   // snakes row by row
function skdToward(d, g){ let best = [d.ti, d.tj], bd = Math.abs(d.ti - g[0]) + Math.abs(d.tj - g[1]); for (const v of SKD_DIR){ const i = d.ti + v[0], j = d.tj + v[1], m = Math.abs(i - g[0]) + Math.abs(j - g[1]); if (m < bd && skdOk(d, i, j)){ bd = m; best = [i, j]; } } return best; }
function skdBeat(t){ const dd = skdDancing(), n = SKD.n; if (!dd.length){ SKD.cg = SKD.rq = null; return; }
  if (SKD.bi === 0 && !SKD.cg && !SKD.rq && dd.length >= 2 && SKD.bars - SKD.mAt >= 6 && Math.random() < .5){ SKD.mAt = SKD.bars;   // a group moment every ~8 bars
    if (dd.length >= 3 && Math.random() < .55) SKD.cg = {end: n + 14, dir: 0}; else SKD.rq = {d: dd[Math.floor(Math.random() * dd.length)], n0: n, hit: 0}; }
  const cg = SKD.cg && dd.length >= 2 ? SKD.cg : null; if (SKD.cg && !cg) SKD.cg = null; const pre = dd.map(d => [d.ti, d.tj]);
  dd.forEach((d, i) => { d.fx = d.ti; d.fy = d.tj; const to = cg ? (i === 0 ? skdCongaHead(d, cg) : skdToward(d, pre[i - 1])) : skdPers(d); d.ti = to[0]; d.tj = to[1]; d.dx = to[0] - d.fx;
    if (d.pers === 'wirewick' && (d.fx !== d.ti || d.fy !== d.tj)) SKD.trails.push({i: d.fx, j: d.fy, col: lookOf(d.key).glow, n0: n}); });
  SKD.trails = SKD.trails.filter(q => n - q.n0 < 7).slice(-40);
  if (cg && n >= cg.end){ SKD.cg = null; SKD.mAt = SKD.bars; }
  const q = SKD.rq; if (q){ if (n - q.n0 >= 8 && !q.hit){ q.hit = 1; SKD.flash = Math.max(SKD.flash, .35); tone(900, .12, {type: 'sawtooth', vol: .1, slide: .3}); tone(400, .1, {type: 'sawtooth', vol: .08, slide: 2, when: .1}); }   // Vinyl scratches the record in
    if (n - q.n0 > 14){ SKD.rq = null; SKD.mAt = SKD.bars; } } }

// ---- drawing: the dance floor inside the Sky Deck (called from skyDrawInside, after the booth, before the record crates)
function skdGeo(){ const sw = G.skyW, H = G.H, ty = G.skyFy + 10, top = ty + 24, tz = clamp(Math.floor(Math.min((H - top - 6) / SKD_R, (sw - 120) / SKD_C)), 6, 14);
  return {tz, x0: Math.floor((sw - tz * SKD_C) / 2), y0: Math.min(top, H - 6 - tz * SKD_R), ty}; }
function skdInside(c, t, dt){ const sw = G.skyW, fy = G.skyFy, g = skdGeo(), tz = g.tz, dd = skdDancing(), dim = dd.length ? 1 : .4, k = Math.pow(1 - SKD.ph, 2), down = SKD.bi === 0, fl = SKD.flash, nc = SKD.bars & 1 ? MAG : CYA, cx = Math.floor(sw / 2);
  for (const x of [1, sw - 3]){ px(c, x, HDR + 3, 2, fy - HDR - 6, rgba(nc, (.3 + .6 * k) * dim)); glowAt(c, x + 1, (HDR + fy) / 2, 28, nc, (.06 + .16 * k) * dim); }   // neon walls pulse with the kick
  const sh = SKD.shake > .02 ? [Math.round(Math.sin(t * 90) * SKD.shake * 1.5), Math.round(Math.cos(t * 70) * SKD.shake * 1.5)] : [0, 0]; c.save(); c.translate(sh[0], sh[1]);
  px(c, g.x0 - 2, g.y0 - 2, tz * SKD_C + 3, tz * SKD_R + 3, INK); px(c, g.x0 - 2, g.y0 - 2, tz * SKD_C + 3, 1, rgba(nc, .4 + .5 * k)); px(c, g.x0 - 2, g.y0 + tz * SKD_R, tz * SKD_C + 3, 1, rgba(nc, .4 + .5 * k));
  for (let j = 0; j < SKD_R; j++) for (let i = 0; i < SKD_C; i++){ const X = g.x0 + i * tz, Y = g.y0 + j * tz, col = ((i + j + SKD.n) & 1) ? MAG : CYA;   // checkerboard: colors swap on every beat
    px(c, X, Y, tz - 1, tz - 1, (i + j) & 1 ? '#1d1236' : '#271848'); px(c, X, Y, tz - 1, tz - 1, rgba(col, dim * (down ? .3 + .55 * k : .14 + .4 * k)));   // downbeats pulse brighter
    if (down && k > .3) px(c, X + 1, Y + 1, tz - 3, 1, rgba('#ffffff', .6 * k * dim)); if (fl > 0) px(c, X, Y, tz - 1, tz - 1, rgba('#ffffff', fl * .75)); }   // drop = whole floor flashes
  for (const q of SKD.trails){ const a = 1 - (SKD.n - q.n0 + SKD.ph) / 7; if (a > 0){ px(c, g.x0 + q.i * tz + 1, g.y0 + q.j * tz + 1, tz - 3, tz - 3, rgba(q.col, .7 * a)); glowAt(c, g.x0 + q.i * tz + tz / 2, g.y0 + q.j * tz + tz / 2, tz, q.col, .25 * a); } }   // Wirewick's glowing tile trail
  const items = [], hp = clamp(SKD.ph / .7, 0, 1), ease = hp * hp * (3 - 2 * hp), air = SKD.ph < .7, jam = SKD.n;
  for (const d of dd){ px(c, g.x0 + d.ti * tz, g.y0 + d.tj * tz, tz - 1, tz - 1, rgba(d.col, .3));
    const X = g.x0 + (d.fx + (d.ti - d.fx) * ease) * tz + tz / 2, Y0 = g.y0 + (d.fy + (d.tj - d.fy) * ease) * tz + tz - 3, fall = Math.max(0, 1 - (t - d.land) / .5) * 50;
    items.push({y: Y0, f: () => { const H = d.big === jam ? 12 : (SKD_HOP[d.pers] || 4), arc = (air ? 4 * H * hp * (1 - hp) : 0) + fall, sq = SKD_SQ[d.pers] || 1, u = air ? 0 : (SKD.ph - .7) / .3,
        sy = air ? 1 + .2 * sq * Math.sin(Math.PI * hp) : 1 - .28 * sq * (1 - u) * (1 - u), sx = 1 + (1 - sy) * .7, pv = Y0 + 5 - arc, e = d.e || (d.e = {x: 0, y: 0, dir: 2, seed: d.seed, phase: 0});   // squash & stretch around the feet
      e.x = X; e.y = Y0; e.dir = d.dx > 0 ? 1 : d.dx < 0 ? 3 : 2; c.save(); c.translate(X, pv); c.scale(sx, sy); c.translate(-X, -pv);
      drawChar(c, e, d.key, t, {pose: d.pers === 'pip' ? 'quirk' : air ? 'happy' : 'idle', col: d.col, sp: d.sp, still: true, q: false, badge: false, bob: -arc}); c.restore();
      if (SKD.rq && SKD.rq.d === d && jam - SKD.rq.n0 < 4) items.push({y: 9999, f: () => chEmote(c, Math.round(X), Math.round(Y0 - arc - 14), '♪', lookOf(d.key).glow)}); }}); }
  items.sort((a, b) => a.y - b.y); for (const it of items) it.f();
  const q = SKD.rq; if (q){ const u = jam - q.n0 + SKD.ph, d = q.d, dx = g.x0 + d.ti * tz + tz / 2, dy = g.y0 + d.tj * tz - 8;   // a ♪ song request floats from the dancer to Vinyl's booth
    if (u >= 4 && u < 8){ const f = (u - 4) / 4, x = dx + (cx - dx) * f, y = dy + (g.ty + 4 - dy) * f - Math.sin(Math.PI * f) * 14; px(c, x, y, 2, 2, INK); px(c, x + 1, y - 3, 1, 4, '#ff7be8'); px(c, x, y - 1, 2, 2, '#ff7be8'); }
    if (u >= 8 && u < 14) bubble(c, cx, g.ty + 2, 'REQUEST: ' + lookOf(d.key).name, '#ff7be8'); }
  if (SKD.cg) text(c, 'CONGA!', cx, g.y0 - 9, nc, 'center'); else if (fl > .5) text(c, 'DROP!', cx, g.y0 - 9, '#ffffff', 'center');
  c.restore(); }

// ---- the city: walkers + flyers heading to / from the airship (called from skyDrawCity), and silhouettes in the gondola window (skyShip)
function skdFly(c, d, x, y, t){ const up = Math.floor(t * 16) % 2;
  if (d.seed % 2 < 1){ px(c, x - 9, y - 10 - up * 2, 5, 2, '#bfe9ff'); px(c, x + 5, y - 10 - up * 2, 5, 2, '#bfe9ff'); }   // wing flutter
  else { px(c, x - 7, y - 10, 3, 5, INK); px(c, x - 6, y - 9, 1, 3, '#9a8fae'); px(c, x - 6, y - 5, 1, 2, up ? '#ffd166' : '#ff8a3c'); if (Math.random() < .6) CH.parts.push({x: x - 6, y: y - 3, vx: (Math.random() - .5) * 6, vy: 8 + Math.random() * 6, l: .4, l0: .4, col: Math.random() < .5 ? '#ffd166' : '#d8d2e6'}); }   // jetpack puff
  drawChar(c, {x, y, dir: 2, seed: d.seed}, d.key, t, {pose: 'happy', col: d.col, sp: d.sp, still: true, q: false, badge: false}); }
function skdCity(c, t, dt){ if (VIEW !== 'city' || !SKD.dn.length || !G.blds || !SKY.ship) return; const sh = SKY.ship;
  for (const d of SKD.dn){ if (d.ph === 'door' || d.ph === 'dance') continue; const B = d.kind === 'hub' ? G.blds.find(q => q.z.hubz) : G.blds.find(q => q.z === d.st.zone); if (!B) continue;
    const dx = B.door.x, dy = B.door.y - 2, sy = Math.round(B.streetY), p = clamp((t - d.t0) / d.dur, 0, 1), e = p * p * (3 - 2 * p);
    if (d.ph === 'out') drawChar(c, {x: dx, y: dy + (sy - dy) * p, dir: 2, seed: d.seed}, d.key, t, {pose: 'walk', wf: Math.floor(t * 8) % 4, col: d.col, sp: d.sp, badge: false});   // walks out to the street
    else { const a = d.ph === 'fly' ? [dx, sy] : [sh.x, sh.y + 14], z = d.ph === 'fly' ? [sh.x, sh.y + 14] : [dx, dy];
      skdFly(c, d, a[0] + (z[0] - a[0]) * e + Math.sin(t * 6) * 1.5 * (1 - e), a[1] + (z[1] - a[1]) * e - Math.sin(Math.PI * p) * 18, t); } } }
function skdWin(c, cx, cy, t, k){ const dd = skdDancing(); if (!dd.length) return false;
  px(c, cx + 3, cy + 10, 9, 5, INK); px(c, cx + 4, cy + 11, 7, 3, (SKD.n & 1) ? (k > .5 ? '#ff6ad5' : '#b0239a') : (k > .5 ? '#6af0ff' : '#17a5b8'));   // window lights swap colors on the beat
  dd.slice(0, 5).forEach((d, i) => { const x = cx + 4 + Math.floor(i * 1.5), h = ((SKD.n + i) & 1) && SKD.ph < .6 ? 1 : 0; px(c, x, cy + 12 - h, 1, 2, '#0a0514'); px(c, x, cy + 11 - h, 1, 1, '#0a0514'); });   // little dancing silhouettes
  return true; }
