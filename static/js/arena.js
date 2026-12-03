// ================================================================ TRADING ARENA — 8-bit level visualizer for the paper bot.
// READ-ONLY: it only reads /api/arena (paper bot status / journal / log) and /api/leader (if the engine has it). It never sends orders.
// Prices: REAL 1-minute bars (incl. pre/after-market) from GET /api/bars (TradingView bar alerts saved by the paper bot, else Yahoo), polled every 15s while open. Market closed: replays the last real session at 8x. No data = 'NO PRICE DATA', never fake candles.
const AR = {open:false, W:264, H:135, RX:214, CT:17, CB:116, cv:null, cx:null, raf:0, last:0, t:0, candles:[], events:[], days:{}, day:'', sym:'QQQ',
  price:null, ptime:0, prevP:null, dirV:0, dirT:0, pos:null, day$:0, init:false, lmsg:'', jmsg:'', lvl:[], flags:[], fx:[], shake:0, lo:0, hi:0, by:0, hopT:0,
  lastM:0, noLeader:0, tick:0, rp:null, dirty:false, upnl:0, bars:[], src:'', bprev:null, bts:0, ses:'CLOSED'};
const arNum = v => { const n = typeof v === 'string' ? parseFloat(v.replace(/[$,]/g, '')) : (typeof v === 'number' ? v : NaN); return isFinite(n) && n > 0 ? n : null; };
const arFmt = v => (v >= 0 ? '+' : '-') + '$' + Math.abs(v).toFixed(Math.abs(v) >= 100 ? 0 : 2);
function arET(){ const p = {}; new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false})
  .formatToParts(new Date()).forEach(x => p[x.type] = x.value); return {day: p.year + '-' + p.month + '-' + p.day, mins: (+p.hour % 24) * 60 + +p.minute, wd: p.weekday}; }
function arEntryEnd(){ const v = AR.pb && AR.pb.entry_end, m = typeof v === 'string' ? /^(\d{1,2}):(\d{2})/.exec(v) : null, n = m ? +m[1] * 60 + +m[2] : typeof v === 'number' ? v : 955; return n >= 570 && n <= 960 ? n : 955; }   // paper bot's last entry bar if it exposes it, else 15:55
function arMarketOpen(){ const e = arET(); return e.wd !== 'Sat' && e.wd !== 'Sun' && e.mins >= 570 && e.mins < 960; }

// ---- storage: candles + trade events per day (last 4 days)
function arDay(){ const d = arET().day; if (d === AR.day) return; AR.day = d; const s = AR.days[d] || {c: [], e: []};
  AR.candles = s.c.map(a => ({m: a[0], o: a[1], h: a[2], l: a[3], c: a[4]})); AR.events = s.e || []; AR.flags = [];
  AR.events.forEach(e => { if (e.type === 'in') AR.flags.push({m: e.m, price: e.price, dir: e.dir, born: -9, open: true}); else { const f = AR.flags.filter(x => x.open).pop(); if (f) f.open = false; } }); }
function arSave(){ if (!AR.dirty) return; AR.dirty = false; AR.days[AR.day] = {c: AR.candles.map(k => [k.m, k.o, k.h, k.l, k.c]), e: AR.events.slice(-40)};
  const ks = Object.keys(AR.days).sort(); while (ks.length > 4) delete AR.days[ks.shift()]; try { localStorage.setItem('bugworks.arena', JSON.stringify(AR.days)); } catch(e){} }
try { AR.days = JSON.parse(localStorage.getItem('bugworks.arena') || '{}') || {}; } catch(e){ AR.days = {}; }
arDay();

// ---- data in
function arSession(){ const e = arET(), B = AR.bars, la = B.length ? B[B.length - 1].t : 0;
  if (!B.length || e.wd === 'Sat' || e.wd === 'Sun' || Date.now() / 1000 - la > 600) return 'CLOSED';   // no fresh bar = holiday / no quotes
  return e.mins >= 570 && e.mins < 960 ? 'LIVE' : e.mins >= 240 && e.mins < 570 ? 'PRE' : e.mins >= 960 && e.mins < 1200 ? 'AFTER' : 'CLOSED'; }
async function arBars(){ try { const d = await fetch('/api/bars?symbol=QQQ&interval=1m&range=1d', {cache: 'no-store'}).then(r => r.json());
    if (!d || !d.ok || !(d.bars || []).length) return; AR.sym = d.symbol || AR.sym; AR.src = d.source || ''; AR.bprev = d.prev_close; AR.bts = Date.now();
    AR.bars = d.bars.map(b => ({m: b.t / 60, t: b.t, o: b.o, h: b.h, l: b.l, c: b.c}));
    const p = d.last || AR.bars[AR.bars.length - 1].c; if (AR.price != null && p !== AR.price){ AR.dirV = p - AR.price; AR.dirT = Date.now(); if (Math.abs(p - AR.price) / AR.price >= .0012) AR.shake = .45; }
    AR.price = p; AR.ptime = Date.now(); } catch(e){} }
setInterval(() => { if (AR.open) arBars(); }, 15000);
function arPos(s, p){ let q = s.position; if (!q) return null;
  if (typeof q !== 'object') q = {side: String(q)};
  const side = String(q.side || q.direction || q.dir || q.type || '').toLowerCase(), qty = +(q.qty ?? q.quantity ?? q.shares ?? q.contracts ?? 1) || 1;
  return {dir: (/short|sell/.test(side) || qty < 0) ? -1 : 1, qty: Math.abs(qty), entry: arNum(q.entry ?? q.entry_price ?? q.avg ?? q.avg_price ?? q.cost ?? q.price) || p,
    stop: arNum(q.stop ?? q.stop_loss ?? q.sl), target: arNum(q.target ?? q.take_profit ?? q.tp)}; }
function arKind(s){ s = String(s || ''); return /support|supp|floor|demand|^s\d?$/i.test(s) ? 'S' : /resist|ceiling|supply|^r\d?$/i.test(s) ? 'R' : /entry|enter/i.test(s) ? 'E' : /stop|invalid|^sl$/i.test(s) ? 'X' : /target|goal|^tp\d?$/i.test(s) ? 'T' : null; }
function arCollect(o, hint, out, d){ if (o == null || d > 3) return; if (Array.isArray(o)){ o.forEach(x => arCollect(x, hint, out, d + 1)); return; }
  if (typeof o === 'object'){ const k = arKind(o.type || o.kind || o.label || o.name) || hint, pr = arNum(o.price ?? o.level ?? o.p); if (pr != null){ out.push({p: pr, k: k || 'L'}); return; }
    for (const [key, v] of Object.entries(o)) arCollect(v, arKind(key) || hint, out, d + 1); return; }
  const n = arNum(o); if (n != null && hint) out.push({p: n, k: hint}); }
function arEnter(flags, m, price, dir){ flags.push({m, price, dir, born: AR.t, open: true}); if (flags.length > 10) flags.shift(); AR.shake = Math.max(AR.shake, .18);
  AR.fx.push({k: 'pop', x: AR.RX - 4, y: AR.by - 14, txt: dir > 0 ? 'LONG' : 'SHORT', col: dir > 0 ? '#7cf0a0' : '#ff6b6b', age: 0, life: 1.2}); }
function arExit(flags, pnl){ flags.forEach(f => f.open = false); const x = AR.RX - 4, y = AR.by - 6;
  if (pnl >= 0){ const n = Math.max(2, Math.min(7, 2 + Math.floor(pnl / 4))); for (let i = 0; i < n; i++) AR.fx.push({k: 'coin', x, y, sx: x, sy: y, tx: AR.W - 36, ty: 6, age: -i * .09, life: 1.1, up: 1});
    AR.fx.push({k: 'pop', x: x - 6, y: y - 8, txt: arFmt(pnl), col: '#7cf0a0', age: 0, life: 1.6}); }
  else { AR.fx.push({k: 'coin', x, y, vx: -14, vy: -34, age: 0, life: 1.8, up: 0}); AR.fx.push({k: 'pop', x: x - 6, y: y - 8, txt: arFmt(pnl), col: '#ff6b6b', age: 0, life: 1.6, down: 1}); } }
function arIngest(r){ if (!r || !r.ok) return; const s = r.status || {}; arDay();
  AR.sym = String(s.symbol || s.ticker || AR.sym || 'QQQ').toUpperCase().slice(0, 6); const fresh = (r.age == null || r.age < 180);
  let p = arNum(s.price ?? s.last ?? s.last_price ?? s.quote); const lb = s.last_bar; if (p == null && lb && typeof lb === 'object') p = arNum(lb.close ?? lb.c);
  if (p == null && fresh) for (const l of (r.log || []).slice().reverse()){ const m = /(?:\$|@|price[=: ]+|px[=: ]+|last[=: ]+)(\d{2,4}\.\d{1,4})/i.exec(l); if (m){ p = +m[1]; break; } }
  const price = AR.price || p || 0, np = fresh ? arPos(s, price) : null, d$ = typeof s.pnl === 'number' ? s.pnl : AR.day$, m = Math.floor(Date.now() / 60000);
  if (AR.init){ if (np && !AR.pos){ arEnter(AR.flags, m, np.entry, np.dir); AR.events.push({type: 'in', m, price: np.entry, dir: np.dir, qty: np.qty}); AR.dirty = true; }
    else if (!np && AR.pos){ const pnl = d$ !== AR.day$ ? d$ - AR.day$ : AR.upnl; arExit(AR.flags, pnl); AR.events.push({type: 'out', m, price, pnl}); AR.dirty = true; } }
  else if (np && !AR.flags.some(f => f.open)) AR.flags.push({m, price: np.entry, dir: np.dir, born: -9, open: true});
  AR.pos = np; AR.day$ = d$; AR.init = true;
  AR.pb = r.pb || null;   // paper bot's own status + today's last journal line (read-only)
  AR.orp = r.rp || null;   // Vincent's ORP values from the RP alerts: direction scores (live / 10:30), OR, VWAP
  const sg = Array.isArray(r.signals) ? r.signals : []; if (AR.sigSeen == null) AR.sigSeen = sg.length ? sg[sg.length - 1].t : 0;   // ORP probes / divergences from the paper bot
  sg.forEach(q => { if (q.t > AR.sigSeen){ q.born = AR.t; AR.sigSeen = q.t; arProbeAlarm(q); } else if (q.born == null){ const old = (AR.sigs || []).find(o => o.t === q.t && o.sig === q.sig); q.born = old ? old.born : -99; } }); AR.sigs = sg;
  const j = (r.journal || []).slice().reverse().find(x => !/^(start|rejected|stop|heartbeat)/i.test(x[1] || '')); AR.jmsg = j ? (j[1] + ' ' + (j[3] || '')).trim() : '';
  if (!AR.jmsg){ const l = (r.log || []).slice().reverse().find(x => x.trim()); AR.jmsg = l ? l.trim() : ''; } }
function arLeader(j){ if (!j || typeof j !== 'object') return; const out = []; arCollect(j, null, out, 0); AR.lvl = out;
  let m = j.message ?? j.latest ?? j.msg ?? j.text ?? j.summary ?? j.last_message; if (m && typeof m === 'object') m = m.text ?? m.message ?? ''; AR.lmsg = m ? String(m).replace(/\s+/g, ' ').slice(0, 200) : AR.lmsg; }
async function arPoll(){ try { arIngest(await fetch('/api/arena', {cache: 'no-store'}).then(r => r.json())); } catch(e){}
  if (AR.noLeader < 3 && AR.tick % 3 === 0) try { const r = await fetch('/api/leader', {cache: 'no-store'}); if (r.ok){ AR.noLeader = 0; arLeader(await r.json()); } else AR.noLeader++; } catch(e){ AR.noLeader++; } }
setInterval(() => { AR.tick++; if (AR.open || AR.tick % 5 === 0) arPoll(); if (AR.tick % 10 === 0) arSave(); }, 3000);

// ---- replay (market closed / waiting for live prices): last saved session at 8x, or a demo walk
function arReplay(dt){ if (!AR.bars.length){ AR.rp = null; return null; } let r = AR.rp;   // replays the last REAL session from /api/bars (no invented candles, no invented trades)
  if (!r){ const cs = AR.bars.map((b, i) => ({m: i, o: b.o, h: b.h, l: b.l, c: b.c}));
    r = AR.rp = {cs, pos: Math.min(30, Math.floor(cs.length * .25)), ev: [], flags: [], day: 0, p: null, end: 0, li: -1}; }
  const n = r.cs.length;
  if (r.end){ r.end -= dt; if (r.end <= 0){ AR.rp = null; AR.fx = []; return arReplay(0); } } else { r.pos += dt * 8 / 60; if (r.pos >= n - 1){ r.pos = n - 1; r.end = 3; } }   // 8x: one 1-min candle per 7.5s
  const i = Math.min(n - 1, Math.floor(r.pos)), f = Math.min(.999, r.pos - i), k = r.cs[i];
  if (r.li !== i){ const pk = r.cs[i - 1]; if (pk && Math.abs(pk.c - pk.o) / pk.o >= .0012) AR.shake = .45; r.li = i; }
  for (const e of r.ev){ if (e.f || i < e.i) continue; e.f = 1;
    if (e.t === 'in'){ r.p = {dir: e.dir, qty: e.qty || 10, entry: e.price, stop: e.price * (1 - e.dir * .0015), target: e.price * (1 + e.dir * .0025)}; arEnter(r.flags, e.i, e.price, e.dir); }
    else if (r.p){ const pnl = e.pnl != null ? e.pnl : (e.price - r.p.entry) * r.p.dir * r.p.qty; r.day += pnl; r.p = null; arExit(r.flags, pnl); } }
  const path = k.c >= k.o ? [k.o, k.l, k.h, k.c] : [k.o, k.h, k.l, k.c], sg = f * 3, j = Math.min(2, Math.floor(sg)), price = path[j] + (path[j + 1] - path[j]) * (sg - j), seen = path.slice(0, j + 1).concat(price);
  const cs = r.cs.slice(Math.max(0, i - 124), i).concat({m: i, o: k.o, c: price, h: Math.max(...seen), l: Math.min(...seen)}), lvl = [];
  AR.dirV = price - k.o; AR.dirT = Date.now();   // climbing on a green candle, sliding on a red one
  return {live: false, cs, T: i + f, price, pos: r.p, day: r.day, flags: r.flags, msg: AR.lmsg || AR.jmsg || 'Market closed. Replaying the last real session.', lvl: AR.lvl.slice()}; }
function arView(dt){ if (!AR.bars.length){ AR.rp = null; return null; }   // no price data at all: caller draws 'NO PRICE DATA'
  AR.ses = arSession(); if (AR.ses === 'CLOSED') return arSleep();
  AR.rp = null; AR.sleep = null; const ET = t => { const d = new Date(new Date(t * 1000).toLocaleString('en-US', {timeZone: 'America/New_York'})); return {day: d.toDateString(), m: d.getHours() * 60 + d.getMinutes()}; };
  const lastDay = ET(AR.bars[AR.bars.length - 1].t).day, from = AR.ses === 'PRE' ? 240 : 570;   // TODAY only: the regular session (or today's pre-market before the open)
  let cs = AR.bars.filter(b => { const e = ET(b.t); return e.day === lastDay && e.m >= from; }); if (!cs.length) cs = AR.bars.slice(-30);   // lvl = only what the Leader / paper bot reports (no invented support/resistance)
  const T = Date.now() / 60000, k = Math.max(.5, Math.min(4, (AR.RX - 8) / Math.max(30, T - cs[0].m + 2)));   // fit the whole day so far across the screen
  return {live: true, cs, k, T, price: AR.price || cs[cs.length - 1].c, pos: AR.pos, day: AR.day$, flags: AR.flags, msg: AR.lmsg || AR.jmsg || 'Watching the paper bot.', lvl: AR.lvl.slice()}; }
function arNone(){ const c = AR.cx, W = AR.W, H = AR.H; px(c, 0, 0, W, H, '#0b0f24'); px(c, 0, 0, W, 14, '#0b0810'); px(c, 0, 14, W, 1, INK); px(c, 0, 13, W, 1, '#3a2d4a');
  text(c, AR.sym + ' --', 4, 4, '#6a6080', 'left', ''); text(c, 'NO PRICE DATA', W / 2, H / 2 - 3, Math.floor(AR.t * 1.5) % 2 ? '#ff9a5a' : '#c9704a', 'center');
  text(c, 'WAITING FOR TRADINGVIEW / YAHOO', W / 2, H / 2 + 7, '#6a6080', 'center'); }

// ---- drawing
const AR_COL = {S: '#7fe0c8', R: '#ff8ad0', E: '#ffd166', T: '#7cf0a0', X: '#ff4a4a', L: '#9ab0ff', W: '#e0a82e'}, AR_NAME = {S: 'S', R: 'R', E: 'IN', T: 'TP', X: 'SL', L: 'LV', W: 'LDR'};
function arBug(c, bx, by, o){ const f = Math.floor(o.t * (o.ledge ? 0 : 7)) % 2, hy = by - 6 - (o.dir > 0 ? 1 : 0) + (o.dir < 0 ? 1 : 0);
  glowAt(c, bx, by - 4, 11, '#ffd166', .16 * o.act);
  [-4, -2, 0, 2].forEach((x, i) => { const up = o.dir > 0 && (i + f) % 2 ? 1 : 0; px(c, bx + x, by - 1 - up, 1, 2, INK); });
  if (o.dir < 0){ px(c, bx - 6, by, 1, 1, INK); px(c, bx + 4, by, 1, 1, INK); if (Math.floor(o.t * 12) % 2) px(c, bx - 8, by - 1, 1, 1, '#ffd166'); px(c, bx - 7 - Math.floor(o.t * 9) % 3, by - 2, 1, 1, '#c9a23a'); }
  px(c, bx - 5, by - 6, 8, 5, INK); px(c, bx - 4, by - 5, 6, 1, '#8a634c'); px(c, bx - 4, by - 4, 6, 1, '#6b4a3a'); px(c, bx - 4, by - 3, 6, 1, '#1c2340'); px(c, bx - 4, by - 3, 1, 1, '#c9a23a'); px(c, bx + 1, by - 3, 1, 1, '#c9a23a');
  px(c, bx + 3, hy, 4, 4, INK); px(c, bx + 4, hy + 1, 2, 2, '#8a6a52'); px(c, bx + 5, hy + 1, 1, 2, '#f4ecd8'); px(c, bx + 5, o.look > 0 ? hy + 1 : hy + 2, 1, 1, INK);
  px(c, bx + 7, hy + 2, 1, 1, INK); px(c, bx + 7, hy + 3, 1, 1, INK); const w = Math.floor(o.t * 5) % 2; px(c, bx + 4, hy - 1, 1, 1, INK); px(c, bx + 5 + w, hy - 2, 1, 1, '#ffd166'); }
function arFlag(c, x, y, f, t){ const age = t - f.born, dy = f.born > -5 && age < .45 ? -Math.round((1 - age / .45) * 16) : 0, col = f.dir > 0 ? '#7cf0a0' : '#ff6b6b';
  if (!f.open) c.globalAlpha = .45; px(c, x - 1, y, 3, 1, INK); px(c, x, y - 10 + dy, 1, 10, '#e8dcc0');
  px(c, x + 1, y - 10 + dy, 5, 1, INK); px(c, x + 1, y - 9 + dy, 4, 1, col); px(c, x + 1, y - 8 + dy, 3, 1, col); px(c, x + 1, y - 7 + dy, 2, 1, col); px(c, x + 1, y - 6 + dy, 1, 1, INK); c.globalAlpha = 1; }
function arDraw(V, dt){ const c = AR.cx, W = AR.W, H = AR.H, RX = AR.RX, CT = AR.CT, CB = AR.CB, t = AR.t, pos = V.pos, act = pos ? 1 : .45, cs = V.cs, cur = V.price;
  AR.shake = Math.max(0, AR.shake - dt); c.save(); if (AR.shake > 0) c.translate(Math.round((Math.random() - .5) * 3), Math.round((Math.random() - .5) * 3));
  // range (candles + nearby levels + trade lines), smoothed so the camera glides
  let nlo = Math.min(...cs.map(x => x.l), cur), nhi = Math.max(...cs.map(x => x.h), cur); const span0 = Math.max(nhi - nlo, cur * .002);
  const lv = V.lvl.filter(l => l.p > 0); wrLedges().forEach(l => lv.push({p: l.p, k: 'W'})); if (pos){ pos.entry && lv.push({p: pos.entry, k: 'E'}); pos.stop && lv.push({p: pos.stop, k: 'X'}); pos.target && lv.push({p: pos.target, k: 'T'}); }
  let lo = nlo, hi = nhi; lv.forEach(l => { if (l.p > nlo - span0 * .5 && l.p < nhi + span0 * .5){ lo = Math.min(lo, l.p); hi = Math.max(hi, l.p); } });
  if (V.live && typeof SIGD !== 'undefined' && SIGD.data && SIGD.data.ok){ sgdLevels(SIGD.data).forEach(l => { if (!l.nl && !/^VWAP [+-]/.test(l.tag) && l.p > nlo - span0 * .5 && l.p < nhi + span0 * .5){ lo = Math.min(lo, l.p); hi = Math.max(hi, l.p); } }); }
  const pad = Math.max(hi - lo, cur * .002) * .08; lo -= pad; hi += pad + (hi - lo) * .16;   // extra headroom so the top lines clear the status rows
  if (!AR.hi || Math.abs(lo - AR.lo) > (hi - lo) * 1.5){ AR.lo = lo; AR.hi = hi; }
  const kk = Math.min(1, dt * 3); AR.lo += (lo - AR.lo) * kk; AR.hi += (hi - AR.hi) * kk;
  const yOf = p => Math.round(CB - (p - AR.lo) / Math.max(1e-6, AR.hi - AR.lo) * (CB - CT)), kx = V.k || 2, cw = Math.max(1, Math.min(3, Math.floor(kx))), xOf = m => Math.round(RX - (V.T - m) * kx);
  // sky, stars, hills
  px(c, -4, -4, W + 8, H + 8, '#0b0f24'); for (let i = 0; i < 6; i++) px(c, 0, CT + i * 17, W, 17, ['#0b0f24', '#0e1230', '#121436', '#17163c', '#1c1842', '#221b46'][i]);
  const R = rng(5); for (let i = 0; i < 34; i++){ const sx = Math.floor(R() * W), sy = 14 + Math.floor(R() * 70); if (Math.floor(t * (.5 + act) + i * 3) % 6) px(c, sx, sy, 1, 1, i % 5 ? '#6f78b8' : '#e8ecff'); }
  for (let L = 0; L < 2; L++){ const col = L ? '#15183a' : '#10132e', sc = L ? .6 : .3; for (let x = 0; x < W; x += 2){ const hh = 10 + L * 6 + Math.sin((x + V.T * sc * 2) * .05 + L * 2) * 6 + Math.sin((x + V.T * sc * 2) * .13) * 3; px(c, x, CB - hh - 8, 2, hh + 8, col); } }
  // time grid (every 30 min on the live clock) + faint price lines
  // time axis (ET): faint tick every 15 min (30/60 when narrow); brighter at 10:00 (window opens), last entry and 16:00
  const tk = [], eEnd = arEntryEnd(), off = Math.floor(V.T) - arET().mins, st15 = kx * 15 >= 22 ? 15 : kx * 30 >= 22 ? 30 : 60;
  if (V.live){ const add = (mm, lab, hot) => { const x = xOf(off + mm); if (x < 1 || x > RX) return; const o = tk.find(q => q.mm === mm); if (o){ o.hot = o.hot || hot; if (lab) o.lab = lab; return; } tk.push({mm, x, lab, hot}); };
    for (let mm = 570; mm <= 960; mm += st15) add(mm, Math.floor(mm / 60) + ':' + String(mm % 60).padStart(2, '0'), mm === 600 || mm === 960); add(600, '10:00', 1); add(eEnd, '', 1); add(960, '16:00', 1);
    tk.forEach(q => { const col = q.hot ? '#4a4f94' : '#262a5c'; for (let y = CT; y < CB; y += q.hot ? 2 : 4) px(c, q.x, y, 1, 1, col); }); }
  // terrain pillars under the candle closes (the "level")
  { const sp = AR.hi - AR.lo, st = [.05, .1, .25, .5, 1, 2, 5, 10].find(v => v >= sp / 5) || 10;   // price grid + labels on the right (no more fill-to-the-floor bars)
    for (let p = Math.ceil(AR.lo / st) * st; p < AR.hi; p += st){ const y = yOf(p); if (y < CT + 2 || y > CB - 2) continue; for (let x = 0; x < RX; x += 3) px(c, x, y, 1, 1, '#1e2250'); if (!(typeof SIGD !== 'undefined' && SIGD.data && SIGD.data.ok && V.live)) text(c, p.toFixed(st < 1 ? 2 : 0), W - 2, y - 2, '#4a5288', 'right', null); } }   // price labels only when the level pills aren't using that edge
  // Signal Deck levels (VWAP, POC / value area, opening range, prior day, GEX walls when available): thin lines + short tags
  const SHORT = {'OR HI': 'ORH', 'OR LO': 'ORL', 'OR HIGH*': 'ORH*', 'OR LOW*': 'ORL*', 'PD HIGH': 'PDH', 'PD LOW': 'PDL', 'PD CLOSE': 'PDC', 'CALL WALL': 'CW', 'PUT WALL': 'PW', 'ZERO GAMMA': 'ZG', 'PPOC': 'pPOC'};
  if (typeof sgdTick === 'function') sgdTick();
  const SD = (typeof SIGD !== 'undefined' && SIGD.data && SIGD.data.ok && V.live) ? SIGD.data : null, sigL = SD ? sgdLevels(SD).filter(l => !l.nl && !/^VWAP [+-]/.test(l.tag)) : [];
  if (SD && SD.vwap && SIGD.layers.vwap){ const v = SD.vwap; [[v.s1u, v.s1l]].forEach(([a, b]) => { const ya = yOf(a), yb = yOf(b); if (yb > CT && ya < CB) px(c, 0, Math.max(CT, ya), RX, Math.min(CB, yb) - Math.max(CT, ya), rgba('#ffd166', .04)); }); }   // VWAP +-1 sigma band, faint
  if (SD && SD.profile && SD.profile.vah != null && SD.profile.val != null && SIGD.layers.profile !== false){ const ya = Math.max(CT, yOf(SD.profile.vah)), yb = Math.min(CB, yOf(SD.profile.val)); if (yb > ya) px(c, 0, ya, RX, yb - ya, rgba('#ff8ad0', .045)); }   // value area: very faint band
  const sigLabs = []; sigL.forEach(l => { const y = yOf(l.p); if (y < CT + 1 || y > CB - 1) return; if (l.id === 'poc') sgdLine(c, 0, RX + 2, y, shade(l.col, -.2), 'dash', 1); else if (l.id !== 'vah' && l.id !== 'val') sgdLine(c, 0, RX + 2, y, l.col, l.st, Math.min(2, l.w)); sigLabs.push({y, p: l.p, s: (SHORT[l.tag] || l.tag) + ' ' + l.p.toFixed(1), col: l.col, sig: true}); });
  // ledges
  const labs = []; lv.forEach(l => { const y0 = yOf(l.p), col = AR_COL[l.k] || AR_COL.L, out = y0 < CT ? -1 : y0 > CB ? 1 : 0;
    if (out){ const ey = out < 0 ? CT + 3 : CB - 3, ay = ey + (out < 0 ? 2 : -2) + (Math.floor(t * 2) % 2 ? out : 0);   // far outside the picture: clamp to the edge with an arrow + its price
      for (let x = 2; x < RX; x += 6) px(c, x, ey, 3, 1, shade(col, -.35)); px(c, 3, ay + (out < 0 ? 0 : 2), 1, 1, col); px(c, 2, ay + 1, 3, 1, col); px(c, 1, ay + (out < 0 ? 2 : 0), 5, 1, col);
      l.clamp = true; labs.push({y: ey, s: AR_NAME[l.k] + ' ' + l.p.toFixed(2), col, l}); return; }
    l.clamp = false; const y = y0, near = Math.abs(y - yOf(cur)) <= 2, g = near ? .22 : .1;
    px(c, 0, y - 2, RX + 2, 5, rgba(col, g)); px(c, 0, y, RX + 2, 1, col); for (let x = 3; x < RX; x += 8) px(c, x, y + 1, 3, 1, shade(col, -.45)); px(c, 0, y - 1, RX + 2, 1, rgba(col, .35));
    if (l.k === 'X'){ const below = y > yOf(cur); for (let x = 2; x < RX; x += 4){ const s = below ? -1 : 1; px(c, x - 1, y + s, 3, 1, '#ff4a4a'); px(c, x, y + 2 * s, 1, 1, '#ff4a4a'); px(c, x, y + 3 * s, 1, 1, '#ffb0b0'); } }
    labs.push({y, s: AR_NAME[l.k] + ' ' + l.p.toFixed(2), col, l}); });
  // candles
  cs.forEach(k => { const x = xOf(k.m); if (x < -2 || x > RX + 2) return; const up = k.c >= k.o, col = up ? '#7cf0a0' : '#ff6b6b', yh = yOf(k.h), yl = yOf(k.l), yo = yOf(k.o), yc = yOf(k.c), top = Math.min(yo, yc), bh = Math.max(1, Math.abs(yo - yc));
    px(c, x + Math.floor(cw / 2), yh, 1, Math.max(1, yl - yh + 1), shade(col, -.35)); px(c, x, top, cw, bh, col); px(c, x, top, cw, 1, shade(col, .4)); if (bh > 2 && cw > 1) px(c, x + 1, top + bh - 1, 1, 1, shade(col, -.3)); });
  tk.forEach(q => { if (!q.lab) return; const w = tw(q.lab); if (q.x - w / 2 < 1 || q.x + w / 2 > RX) return; px(c, q.x - Math.ceil(w / 2), CB - 7, w + 1, 7, rgba('#0b0f24', .7)); text(c, q.lab, q.x, CB - 6, q.hot ? '#9ab0ff' : '#5a62a0', 'center', null); });
  if (V.live){ const nx = xOf(V.T); px(c, nx, CB - 12, 1, 5, '#ffd166'); px(c, nx - 1, CB - 8, 3, 1, '#ffd166'); px(c, nx, CB - 7, 1, 1, '#ffd166'); text(c, 'NOW', nx - 3, CB - 19, '#ffd166', 'right', null); }   // "now" marker at the current bar
  // flags
  V.flags.forEach(f => { const x = xOf(f.m); if (x > -3 && x < RX + 4) arFlag(c, x, yOf(f.price), f, t); });
  if (V.live) arProbes(c, cs, xOf, yOf, t, cw);
  // bug: stands on the current price, hops on each new candle, climbs on green, slides on red, rests on ledges
  let dv = 0; if (V.sleep) arCamp(c, yOf(cur), t); else {
  const curM = V.cs[V.cs.length - 1].m; if (curM !== AR.lastM){ if (AR.lastM) AR.hopT = .4; AR.lastM = curM; } AR.hopT = Math.max(0, AR.hopT - dt);
  let ty = yOf(cur); const led = lv.find(l => !l.clamp && Math.abs(yOf(l.p) - ty) <= 2); if (led) ty = yOf(led.p); AR.by += (ty - AR.by) * Math.min(1, dt * 9); if (!AR.by || Math.abs(AR.by - ty) > 60) AR.by = ty;
  dv = Date.now() - AR.dirT < 20000 ? Math.sign(AR.dirV) : 0; const above = V.lvl.concat(lv).filter(l => l.p > cur + 1e-6).sort((a, b) => a.p - b.p)[0], below = lv.filter(l => l.p < cur - 1e-6).sort((a, b) => b.p - a.p)[0];
  const next = dv > 0 ? above : dv < 0 ? below : (above && below ? (above.p - cur < cur - below.p ? above : below) : above || below), look = next ? (next.p > cur ? 1 : -1) : 0;
  const sc = AR.scream && AR.t - AR.scream.t0 < 3.4 ? AR.scream : null, sa = sc ? AR.t - sc.t0 : 0, idle = !sc && dv === 0 && !pos;   // scream = a new ORP probe just landed
  const wan = idle ? Math.round(Math.sin(t * .45) * 3 + Math.sin(t * 1.3) * .6) : 0, lk = sc ? sc.dir : idle ? (Math.floor(t / 2.2) % 3 === 0 ? -look || -1 : look || 1) : look;   // idle: wanders on its spot and looks around
  const hop = sc ? Math.round(Math.abs(Math.sin(sa * 7)) * (sa < 1.3 ? 9 : 3)) : AR.hopT > 0 ? Math.round(Math.sin((1 - AR.hopT / .4) * Math.PI) * (act > .5 ? 4 : 2)) : 0, bob = led || sc ? 0 : (Math.sin(t * (act > .5 ? 6 : 2)) > .6 ? 1 : 0);
  const bx = RX - 4 + wan + (sc && sa < 1.3 ? Math.round(Math.sin(sa * 45)) : 0), by = Math.round(AR.by) - hop - bob;
  if (led) px(c, bx - 6, Math.round(AR.by), 14, 1, shade(AR_COL[led.k] || AR_COL.L, .4));
  arBug(c, bx, by, {t: sc ? t * 3 : t, dir: sc ? sc.dir : dv, look: lk, ledge: sc ? false : !!led, act: sc ? 1 : act}); arLeaderSign(c, bx, by, t);
  if (sc){ for (let i = 0; i < 3; i++) if (Math.floor(sa * 8 + i) % 3 === 0) px(c, bx + 7 + i * 2, by - 9 - i, 1, 2, '#f4ecd8');   // shout lines
    arBubble(c, bx, by - 16, sc.txt, sc.col, sc.sub, sc.subcol); }
  else if (next){ const ac = AR_COL[next.k] || AR_COL.L, ay = by - 13 - (Math.floor(t * 3) % 2), up = next.p > cur;
    px(c, bx + 5, ay + (up ? 0 : 2), 1, 1, ac); px(c, bx + 4, ay + 1, 3, 1, ac); px(c, bx + 3, ay + (up ? 2 : 0), 5, 1, ac); }
  AR.byDraw = by; }
  // coins + popups
  AR.fx = AR.fx.filter(e => (e.age += dt) < e.life); AR.fx.forEach(e => { if (e.age < 0) return; const u = e.age / e.life;
    if (e.k === 'coin'){ let x, y; if (e.up){ const q = 1 - Math.pow(1 - Math.min(1, u * 1.2), 2); x = e.sx + (e.tx - e.sx) * q; y = e.sy + (e.ty - e.sy) * q - Math.sin(q * Math.PI) * 14; }
      else { e.vy += 150 * dt; e.y += e.vy * dt; e.x += e.vx * dt; if (e.y > CB - 2){ e.y = CB - 2; e.vy *= -.45; } x = e.x; y = e.y; c.globalAlpha = Math.max(0, 1 - u * u); }
      const w = Math.floor(t * 9 + (e.sx || 0)) % 4 === 0 ? 1 : 3; px(c, x - 2, y - 2, 5, 5, INK); px(c, x - Math.floor(w / 2), y - 1, w, 3, e.up ? '#ffd166' : '#a8884a'); px(c, x, y - 1, 1, 1, '#fff1a8'); c.globalAlpha = 1; }
    else { c.globalAlpha = Math.max(0, Math.min(1, 2.2 - u * 2.2)); text(c, e.txt, e.x, e.y + (e.down ? 1 : -1) * Math.round(u * 12), e.col, 'center'); c.globalAlpha = 1; } });
  // level labels (pills, nudged apart)
  labs.push(...sigLabs); labs.push({y: yOf(cur), s: cur.toFixed(2), col: Date.now() - AR.ptime > 60000 ? '#8a8aa0' : '#ffd166'}); labs.sort((a, b) => a.y - b.y); for (let i = labs.length - 1; i > 0; i--){ const a = labs[i - 1], b = labs[i]; if (a.sig && b.sig && Math.abs(a.p - b.p) <= .3){ a.s += ' · ' + b.s; labs.splice(i, 1); } } let prev = -99; labs.forEach(L => { L.y = Math.max(L.y, prev + 7); prev = L.y; const w = tw(L.s) + 3; px(c, RX + 5, L.y - 3, w + 2, 7, INK); px(c, RX + 6, L.y - 2, w, 5, shade(L.col, -.65)); text(c, L.s, RX + 7, L.y - 2, L.col, 'left', ''); });
  // HUD
  c.restore(); px(c, 0, 0, W, 14, '#0b0810'); px(c, 0, 14, W, 1, INK); px(c, 0, 13, W, 1, '#3a2d4a');
  text(c, AR.sym + ' ' + cur.toFixed(2), 4, 4, Date.now() - AR.ptime > 60000 ? '#8a8aa0' : '#ffd166', 'left', ''); const tc = dv > 0 ? '#7cf0a0' : dv < 0 ? '#ff6b6b' : '#e8dcc0'; px(c, 4 + tw(AR.sym + ' ' + cur.toFixed(2)) + 3, 5, 1, 1, tc);
  text(c, pos ? (pos.dir > 0 ? 'LONG ' : 'SHORT ') + pos.qty + ' @' + pos.entry.toFixed(2) : 'FLAT', 70, 4, pos ? (pos.dir > 0 ? '#7cf0a0' : '#ff6b6b') : '#9a8fae', 'left', '');
  const up = pos ? (cur - pos.entry) * pos.dir * pos.qty : 0; AR.upnl = up; text(c, 'U ' + arFmt(up), 142, 4, up >= 0 ? '#7cf0a0' : '#ff6b6b', 'left', ''); text(c, 'DAY ' + arFmt(V.day), W - 4, 4, V.day >= 0 ? '#7cf0a0' : '#ff6b6b', 'right', '');
  const ses = V.live ? AR.ses : 'CLOSED', bcol = {LIVE: '#7cf0a0', PRE: '#9ab0ff', AFTER: '#c58aff', CLOSED: '#ffb35a'}[ses] || '#ffb35a', badge = ses + (V.sleep ? ' · BUG ASLEEP' : V.live ? '' : ' · REPLAY 8X') + (AR.src ? ' · ' + AR.src : '');
  const stale = Date.now() - AR.ptime > 60000; text(c, badge.toUpperCase(), 4, 19, bcol, 'left'); if (stale) text(c, 'DELAYED', 4 + tw(badge) + 6, 19, '#8a8aa0', 'left');
  if (SD){ const parts = []; const pfx = (nm, ref, col) => { if (ref == null) return; const d = cur - ref; parts.push([nm + ' ' + (d >= 0 ? '+' : '-') + Math.abs(d).toFixed(2), d >= 0 ? '#7cf0a0' : '#ff6b6b']); };
    if (AR.orp && AR.orp.dir_live != null){ const f = v => (v > 0 ? '+' : '') + Math.round(v); parts.push(['TREND ' + f(AR.orp.dir_live) + ' (10:30 ' + f(AR.orp.dir_1030 || 0) + ')', AR.orp.dir_live > 0 ? '#7cf0a0' : AR.orp.dir_live < 0 ? '#ff6b6b' : '#e8dcc0']); }
    pfx('VWAP', SD.vwap && SD.vwap.v); pfx('POC', SD.profile && SD.profile.poc);
    const cand = sigL.filter(l => isFinite(l.p)), upL = cand.filter(l => l.p > cur + 1e-6).sort((a, b) => a.p - b.p)[0], dnL = cand.filter(l => l.p < cur - 1e-6).sort((a, b) => b.p - a.p)[0];
    if (upL) parts.push(['UP ' + (SHORT[upL.tag] || upL.tag) + ' +' + (upL.p - cur).toFixed(2), '#9fe6b8']); if (dnL) parts.push(['DN ' + (SHORT[dnL.tag] || dnL.tag) + ' -' + (cur - dnL.p).toFixed(2), '#ffa0a0']);
    if (SD.gex) parts.push(['GEX ' + (SD.gex.total >= 0 ? 'DAMPENED' : 'AMPLIFIED'), SD.gex.total >= 0 ? '#9fe6b8' : '#ffa0a0']);
    let tx = 4; parts.forEach(([s_, col]) => { if (tx + tw(s_) > W - 4) return; px(c, tx - 1, 26, tw(s_) + 3, 7, 'rgba(11,8,16,.75)'); text(c, s_, tx, 27, col, 'left', null); tx += tw(s_) + 6; }); }
  if (AR.bprev > 0){ const ch = cur - AR.bprev; text(c, (ch >= 0 ? '+' : '-') + Math.abs(ch).toFixed(2) + ' ' + (ch >= 0 ? '+' : '-') + Math.abs(ch / AR.bprev * 100).toFixed(2) + '%', W - 4, 19, ch >= 0 ? '#7cf0a0' : '#ff6b6b', 'right'); }
  // leader message bar (marquee when long)
  px(c, 0, CB + 2, W, H - CB - 2, '#0b0810'); px(c, 0, CB + 2, W, 1, '#3a2d4a'); px(c, 0, CB + 3, W, 1, INK); const pb = AR.pb, GR = '#9a8fae', chips = [], tail = [];
  if (pb){ const wo = pb.window_open && !pb.done; chips.push([wo ? 'OPEN TO ' + Math.floor(eEnd / 60) + ':' + String(eEnd % 60).padStart(2, '0') : pb.done ? 'DONE TODAY' : 'CLOSED', wo ? '#7cf0a0' : '#ffb35a']);
    const ld = pb.leader, lb = ld && ld.active ? String(ld.bias || '').toLowerCase() : ''; chips.push([ld && ld.active ? 'LEADER ' + (lb === 'short' ? 'SHORT' : lb === 'long' ? 'LONG' : 'NEUTRAL') : 'LEADER: NO CALL TODAY', lb === 'short' ? '#ff6b6b' : lb === 'long' ? '#7cf0a0' : GR]);
    if (ld && ld.active && ld.last) tail.push(['LEADER: ' + ld.last, '#f4ecd8']);
    const nw = pb.news, hm = arET(), nm = nw && /^(\d+):(\d+)/.exec(nw.until || ''), nlive = nw && nw.bias && (!nm || +nm[1] * 60 + +nm[2] > hm.mins);
    if (nlive){ chips.push([(nw.bias === 'up' ? 'CALLS ONLY' : 'PUTS ONLY') + (nw.until ? ' TO ' + nw.until : ''), nw.bias === 'up' ? '#7cf0a0' : '#ff6b6b']); if (nw.why) tail.push(['NEWS: ' + nw.why, '#ffd166']); }
    if (pb.last) tail.push(['LAST: ' + pb.last, '#9ab0ff']); }
  else tail.push(['LEADER: ' + V.msg, '#f4ecd8']);
  c.save(); c.beginPath(); c.rect(2, CB + 4, W - 4, H - CB - 5); c.clip(); let cx0 = 4; chips.forEach(([s_, col]) => { const w = tw(s_.toUpperCase()) + 5; if (cx0 + w > W - 2) return; px(c, cx0, CB + 5, w, 7, INK); px(c, cx0 + 1, CB + 6, w - 2, 5, shade(col, -.65)); text(c, s_.toUpperCase(), cx0 + 3, CB + 6, col, 'left', ''); cx0 += w + 3; });
  const msg = (tail.length ? tail : [['WATCHING THE PAPER BOT', GR]]).map(x => x[0]).join('   ·   ').toUpperCase(), mw = tw(msg) + 1, mc = tail.length ? tail[tail.length - 1][1] : GR, my = CB + 13;
  if (mw <= W - 8) text(c, msg, 4, my, mc, 'left', ''); else { const o = Math.floor(t * 18) % (mw + 40); text(c, msg, 4 - o, my, mc, 'left', ''); text(c, msg, 4 - o + mw + 40, my, mc, 'left', ''); } c.restore(); }
// crisp: whole device pixels per art pixel (backing = art x sd, CSS = backing / DPR), smoothing off, redone after every resize/context reset
function arFit(){ if (!AR.cv) return; const s = Math.max(1, Math.min(8, Math.floor(Math.min((innerWidth - 40) / AR.W, (innerHeight - 100) / AR.H)))); AR.sd = devScale(s); AR.cx = crispCanvas(AR.cv, AR.W, AR.H, AR.sd); }
window.addEventListener('resize', () => { if (AR.open) arFit(); });
function arLoop(now){ if (!AR.open) return; AR.raf = requestAnimationFrame(arLoop); const dt = Math.min(.1, (now - AR.last) / 1000 || 0); AR.last = now; AR.t += dt;
  AR.cx.setTransform(AR.sd, 0, 0, AR.sd, 0, 0); AR.cx.imageSmoothingEnabled = false; const V = arView(dt); if (V) arDraw(V, dt); else arNone(); }
// 'Use TradingView' setup panel: the key is never fetched or shown, only the placeholder text.
async function arTVPanel(){ const ab = document.querySelector('#arena .ab'); if (!ab) return; let p = $('arTVp'); if (p){ p.remove(); return; }
  p = document.createElement('div'); p.id = 'arTVp'; p.style.cssText = 'position:absolute;left:0;right:0;top:30px;bottom:0;overflow:auto;background:#17111fee;color:#e8e0f5;font:11px/1.5 var(--mono);padding:10px 14px;z-index:2';
  const cmd = '"$(command -v tailscale || echo /Applications/Tailscale.app/Contents/MacOS/Tailscale)" funnel --bg --set-path /bugworks http://127.0.0.1:7777/tv'; let url = 'https://<your-funnel-host>/bugworks/bar';
  try { const d = await api('/api/tv/setup'); if (d && d.url) url = d.url; } catch(e){}
  const msg = '{"key":"<TV_BAR_KEY from .env>","type":"bar","symbol":"{{ticker}}","tf":"{{interval}}","t":"{{timenow}}","o":{{open}},"h":{{high}},"l":{{low}},"c":{{close}},"v":{{volume}}}';
  const row = (label, txt) => { const r = document.createElement('div'); r.style.cssText = 'margin:4px 0 10px;display:flex;gap:8px;align-items:flex-start';
    const code = document.createElement('code'); code.textContent = txt; code.style.cssText = 'flex:1;background:#0b0810;border:1px solid var(--edge);padding:4px 6px;word-break:break-all;color:#ffd166';
    const b = document.createElement('button'); b.textContent = 'Copy'; b.onclick = () => { try { navigator.clipboard.writeText(txt); b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1200); } catch(e){} };
    r.appendChild(code); r.appendChild(b); return r; };
  const h = t => { const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'color:#7cf0a0;font-weight:700;margin-top:4px'; return d; };
  const n = t => { const d = document.createElement('div'); d.textContent = t; d.style.color = '#9a8fae'; return d; };
  p.appendChild(h('STEP 1 · open a public path (run once)')); const r1 = row('', cmd), go = document.createElement('button'); go.textContent = '▶ Send to Main Shell'; go.title = 'Types this into the Main Shell bug and presses Enter';
  go.onclick = async () => { go.disabled = true; try { const r = await api('/api/broadcast', {bots: ['shell'], text: cmd, enter: true}); go.textContent = r && r.sent && r.sent.length ? '✓ Sent to Main Shell' : 'Main Shell is off'; } catch(e){ go.textContent = 'Could not send'; } setTimeout(() => { go.disabled = false; go.textContent = '▶ Send to Main Shell'; }, 4000); };
  r1.appendChild(go); p.appendChild(r1);
  p.appendChild(n('This adds a second public path (/bugworks) next to the paper bot\'s. It does not change the paper bot.'));
  p.appendChild(n('Your webhook URL:')); p.appendChild(row('', url));
  p.appendChild(h('STEP 2 · TradingView alert')); p.appendChild(n('On a QQQ 1m chart: Alert · Condition "Once Per Bar Close" · Webhook URL = the URL above · Message:'));
  p.appendChild(row('', msg)); p.appendChild(n('Replace <TV_BAR_KEY from .env> with the TV_BAR_KEY value in this app folder/.env (it is never shown here).'));
  p.appendChild(n('Until TradingView bars arrive for today, the Arena uses the delayed fallback.'));
  ab.appendChild(p); }
function arClose(){ AR.open = false; cancelAnimationFrame(AR.raf); const w = $('arena'); if (w) w.classList.remove('on'); ($('btnArena')||{classList:{remove(){}}}).classList.remove('on'); arSave(); }
function arOpen(){ let w = $('arena');
  if (!w){ w = document.createElement('div'); w.id = 'arena'; w.innerHTML = '<div class="ab" style="position:relative"><div class="ah">▦ TRADING ARENA <em>paper bot · read-only</em><span class="sp"></span><button id="arSig" title="Open the Signal Deck: VWAP, POC, levels">◈ Signals</button><button id="arTV" title="Send TradingView bars to the Arena">Use TradingView</button><button id="arClose" title="Close (Esc)">×</button></div><canvas id="arc" width="240" height="135"></canvas></div>';
    document.body.appendChild(w); $('arTV').onclick = arTVPanel; $('arSig').onclick = () => { if (typeof sgdOpen === 'function'){ arClose(); sgdOpen(); } }; AR.cv = $('arc'); AR.cx = AR.cv.getContext('2d'); AR.cx.imageSmoothingEnabled = false; $('arClose').onclick = arClose; w.onclick = e => { if (e.target === w) arClose(); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && AR.open) arClose(); }); }
  w.classList.add('on'); arFit(); ($('btnArena')||{classList:{add(){}}}).classList.add('on'); AR.open = true; AR.last = performance.now(); AR.hi = 0; arBars(); arPoll(); AR.raf = requestAnimationFrame(arLoop); }
(function(){ let b = $('btnArena');   // the Arena button may be missing from the top bar; add it instead of crashing
  if (!b){ const ref = $('btnEngine'); b = document.createElement('button'); b.id = 'btnArena'; b.textContent = '▦ ARENA'; b.title = 'Trading Arena (paper bot, read-only)'; if (ref && ref.parentNode) ref.parentNode.insertBefore(b, ref); else document.body.appendChild(b); }
  b.onclick = () => AR.open ? arClose() : arOpen(); })();
// ---- the Arena floor in the Finance Center: a live mini chart of today on the big wall screen (click it = open the Arena)
function arFloor(c, t){ const e = G.art; if (!e || !e.scr) return; const s = e.scr;
  if (!AR.open && Date.now() - (AR.bts || 0) > 20000 && !AR.fbusy){ AR.fbusy = true; arBars().finally(() => { AR.fbusy = false; AR.bts = Date.now(); }); }
  if (typeof sgdTick === 'function') sgdTick();
  px(c, s.x, s.y, s.w, s.h, '#0b0f24');
  const ET = tt => { const d = new Date(new Date(tt * 1000).toLocaleString('en-US', {timeZone: 'America/New_York'})); return {day: d.toDateString(), m: d.getHours() * 60 + d.getMinutes()}; };
  const B = AR.bars || []; if (!B.length){ text(c, 'NO PRICE DATA', s.x + s.w / 2, s.y + s.h / 2 - 3, '#6a6080', 'center', null); return; }
  const lastDay = ET(B[B.length - 1].t).day; let day = B.filter(b => { const q = ET(b.t); return q.day === lastDay && q.m >= 570 && q.m < 960; }); if (!day.length) day = B.slice(-60);
  const cx0 = s.x + 2, cx1 = s.x + s.w - 34, cy0 = s.y + 10, cy1 = s.y + s.h - 3, nW = Math.max(1, Math.floor((cx1 - cx0) / 2)), k = Math.max(1, Math.ceil(day.length / nW)), cs = [];
  for (let i = 0; i < day.length; i += k){ const g = day.slice(i, i + k); cs.push({o: g[0].o, h: Math.max(...g.map(x => x.h)), l: Math.min(...g.map(x => x.l)), c: g[g.length - 1].c}); }
  const D = (typeof SIGD !== 'undefined' && SIGD.data && SIGD.data.ok) ? SIGD.data : null, cur = AR.price || cs[cs.length - 1].c;
  let lo = Math.min(...cs.map(x => x.l)), hi = Math.max(...cs.map(x => x.h)); const pad = Math.max(.05, (hi - lo) * .06); lo -= pad; hi += pad;
  const y = p => Math.round(cy1 - (p - lo) / Math.max(1e-6, hi - lo) * (cy1 - cy0));
  const lv = []; if (D){ if (D.vwap) lv.push(['VWAP', D.vwap.v, '#ffd166']); if (D.profile) lv.push(['POC', D.profile.poc, '#ff8ad0']); const L = D.levels || {}; if (L.or_hi) lv.push(['ORH', L.or_hi, '#6aa8ff']); if (L.or_lo) lv.push(['ORL', L.or_lo, '#6aa8ff']); }
  let prevY = -99; lv.filter(q => q[1] > lo && q[1] < hi).sort((a, b) => y(a[1]) - y(b[1])).forEach(([nm, p, col]) => { const yy = y(p); for (let x = cx0; x < cx1; x += 3) px(c, x, yy, 2, 1, col); const ly = Math.max(yy - 2, prevY + 6); prevY = ly; text(c, nm, cx1 + 2, ly, col, 'left', null); });
  cs.forEach((q, i) => { const x = cx0 + i * 2, col = q.c >= q.o ? '#7cf0a0' : '#ff6b6b', a = y(Math.max(q.o, q.c)), b = y(Math.min(q.o, q.c)); px(c, x, y(q.h), 1, Math.max(1, y(q.l) - y(q.h) + 1), shade(col, -.3)); px(c, x, a, 1, Math.max(1, b - a + 1), col); });
  const py = y(cur); if (py >= cy0 && py <= cy1) px(c, cx0, py, cx1 - cx0, 1, rgba('#ffffff', Math.floor(t * 2) % 2 ? .6 : .35));
  const ch = AR.bprev > 0 ? cur - AR.bprev : null;
  text(c, (AR.sym || 'QQQ') + ' ' + cur.toFixed(2), s.x + 3, s.y + 2, '#ffd166', 'left', null);
  if (ch != null) text(c, (ch >= 0 ? '+' : '-') + Math.abs(ch / AR.bprev * 100).toFixed(2) + '%', s.x + s.w - 3, s.y + 2, ch >= 0 ? '#7cf0a0' : '#ff6b6b', 'right', null);
  text(c, AR.src === 'TradingView' ? 'TV' : 'DELAYED', s.x + s.w / 2, s.y + 2, AR.src === 'TradingView' ? '#7cf0a0' : '#ffb35a', 'center', null);
  px(c, s.x, s.y + ((Math.floor(t * 8)) % s.h), s.w, 1, rgba('#ffffff', .05));   // scanline
  if (Math.floor(t * .8) % 5 === 0) text(c, 'CLICK = OPEN ARENA', s.x + s.w / 2, cy1 - 7, '#9a8fae', 'center', null); }

// ---- ORP signals (Vincent's indicator), shared by the Arena and the Signal Deck.
// B-PROBE / T-PROBE = a scout drone that shines a scan beam onto the candle wick; B-DIV / T-DIV = a floating crystal with an orbiting spark;
// O-UP / O-DN = a little rocket; RC / RP = a waving pennant. Several signals on the same spot stack into one sprite with a xN badge.
// A new one pings (rings + beam), the Arena bug jumps and screams it, says whether it agrees with 二代目's bias, and a chime plays.
const ORP_KIND = {b_probe: ['drone', '#7cf0a0'], t_probe: ['drone', '#ff5a6a'], bd: ['crystal', '#7fe0ff'], td: ['crystal', '#ff8ad0'],
  o_up: ['rocket', '#9fe6b8'], o_dn: ['rocket', '#ffa0a0'], rc: ['flag', '#7cf0a0'], rp: ['flag', '#ff6b6b']};
const AR_SIG = {}; for (const k in ORP_KIND) AR_SIG[k] = {k: ORP_KIND[k][0], col: ORP_KIND[k][1]};
const ORP_RANK = {drone: 4, crystal: 3, rocket: 2, flag: 1};
function orpKind(q){ return AR_SIG[q.sig] || {k: 'flag', col: q.dir > 0 ? '#7cf0a0' : '#ff6b6b'}; }
function orpLeader(){ try { const b = typeof wrFresh === 'function' ? wrFresh() : null; return b && (b.bias === 'long' || b.bias === 'short') ? b.bias : null; } catch(e){ return null; } }
function orpPing(c, x, y, wy, col, age){ const r = Math.floor((age * 14) % 16);
  for (let a = 0; a < 20; a++){ const an = a / 20 * Math.PI * 2; px(c, Math.round(x + Math.cos(an) * r), Math.round(y + Math.sin(an) * r * .6), 1, 1, rgba(col, Math.max(0, .85 - r / 17))); }
  for (let yy = Math.min(wy, y); yy < Math.max(wy, y); yy += 2) px(c, x, yy, 1, 1, rgba(col, .7)); glowAt(c, x, y, 12, col, .3); }
function orpDrone(c, x, y, wy, col, up, t, fresh){ y += Math.round(Math.sin(t * 3 + x * .7) * (fresh ? 2 : 1));
  const a = (fresh ? .26 : .13) * (.65 + .35 * Math.sin(t * 2.2 + x)), top = up ? Math.min(wy, y - 4) : y + 3, bot = up ? y - 4 : Math.max(wy, y + 3);   // scan beam to the wick
  for (let yy = top; yy <= bot; yy++){ const d = up ? y - 4 - yy : yy - y - 3, w = Math.min(4, 1 + (d >> 1)); px(c, x - w, yy, 2 * w + 1, 1, rgba(col, a)); }
  const fl = 1 + Math.floor(t * 14) % 2; if (up){ px(c, x - 1, y + 3, 3, 1, '#ffd166'); px(c, x, y + 4, 1, fl, '#ff9a3a'); } else { px(c, x - 1, y - 6, 3, 1, '#ffd166'); px(c, x, y - 6 - fl, 1, fl, '#ff9a3a'); }   // thruster
  px(c, x - 6, y - 3, 13, 1, INK); px(c, x - 5, y - 3, 11, 1, '#5a6080');   // arms
  const f = Math.floor(t * 24) % 3, bl = [5, 3, 1][f]; [-5, 5].forEach(rx => { px(c, x + rx, y - 4, 1, 1, INK); px(c, x + rx - (bl >> 1), y - 5, bl, 1, f === 2 ? '#8890b8' : '#d8def5'); });   // spinning rotors
  px(c, x - 3, y - 3, 7, 6, INK); px(c, x - 2, y - 2, 5, 4, '#3c4262'); px(c, x - 2, y - 2, 5, 1, '#8a92c0'); px(c, x + 2, y - 1, 1, 2, '#262a44');   // hull
  const blink = Math.floor(t * 1.3 + x) % 7 === 0; px(c, x - 1, y, 3, 1, blink ? '#262a44' : col); if (!blink) px(c, x + Math.round(Math.sin(t * 1.7 + x)), y, 1, 1, '#ffffff');   // visor eye, scanning
  if (Math.floor(t * 4 + x) % 2){ px(c, x - 6, y - 2, 1, 1, '#ff5a6a'); px(c, x + 6, y - 2, 1, 1, '#7cf0a0'); } }   // nav lights
function orpCrystal(c, x, y, col, t, fresh){ y += Math.round(Math.sin(t * 2 + x));
  glowAt(c, x, y, 8, col, fresh ? .4 : .18); const rows = [1, 3, 5, 5, 3, 1];
  rows.forEach((w, i) => px(c, x - (w >> 1) - 1, y - 3 + i, w + 2, 1, INK)); px(c, x, y - 4, 1, 1, INK); px(c, x, y + 3, 1, 1, INK);
  rows.forEach((w, i) => px(c, x - (w >> 1), y - 3 + i, w, 1, i < 2 ? shade(col, .35) : i < 4 ? col : shade(col, -.3))); px(c, x - 1, y - 2, 1, 1, '#ffffff');
  const an = t * 3 + x; px(c, Math.round(x + Math.cos(an) * 6), Math.round(y + Math.sin(an) * 3), 1, 1, '#ffffff');
  if (Math.floor(t * 3 + x) % 5 === 0){ px(c, x + 4, y - 6, 1, 2, col); px(c, x + 3, y - 4, 1, 2, col); px(c, x + 4, y - 2, 1, 1, col); } }   // little lightning flick
function orpRocket(c, x, y, col, up, t){ const s = up ? -1 : 1; y += Math.round(Math.sin(t * 5 + x) * .7);
  px(c, x - 2, y - 2, 5, 5, INK); px(c, x - 1, y - 2, 3, 5, '#d8d0e8'); px(c, x, y + s * 3, 1, 1, INK); px(c, x - 1, y + s * 3 + (up ? 1 : -1), 3, 1, INK); px(c, x, y + s * 3, 1, 1, col);   // body + nose
  px(c, x, y, 1, 1, col); px(c, x - 3, y - s * 2, 1, 2, col); px(c, x + 3, y - s * 2, 1, 2, col);   // window + fins
  const fl = 2 + Math.floor(t * 16) % 2; px(c, x - 1, y - s * 3, 3, 1, '#ffd166'); for (let i = 1; i < fl; i++) px(c, x, y - s * (3 + i), 1, 1, i > 1 ? '#ff6b2a' : '#ff9a3a'); }
function orpFlag(c, x, y, col, t){ px(c, x, y - 5, 1, 8, '#c9bfd8'); px(c, x - 1, y + 3, 3, 1, INK);
  for (let i = 0; i < 5; i++){ const wv = Math.round(Math.sin(t * 6 - i * .9) * .8); px(c, x + 1 + i, y - 5 + wv, 1, 3, i % 2 ? col : shade(col, -.2)); } }
function orpSprite(c, x, y, wy, q, st, t, fresh){ const up = q.dir > 0;
  if (st.k === 'drone') orpDrone(c, x, y, wy, st.col, up, t, fresh); else if (st.k === 'crystal') orpCrystal(c, x, y, st.col, t, fresh);
  else if (st.k === 'rocket') orpRocket(c, x, y, st.col, up, t); else orpFlag(c, x, y, st.col, t); }
// S = signals, at(q) -> {x, hi, lo} (screen y of the candle high / low) or null. Returns hover boxes [{x, y, w, h, items}].
function orpDraw(c, S, at, t, opt){ const groups = [];
  S.forEach(q => { const p = at(q); if (!p) return; const up = q.dir > 0; let g = groups.find(g => g.up === up && Math.abs(g.x - p.x) < 11);
    if (!g){ g = {up, x: p.x, edge: up ? p.lo : p.hi, items: []}; groups.push(g); } else g.edge = up ? Math.max(g.edge, p.lo) : Math.min(g.edge, p.hi);
    g.items.push({q, st: orpKind(q), age: opt.age(q)}); });
  return groups.map(g => { g.items.sort((a, b) => ORP_RANK[b.st.k] - ORP_RANK[a.st.k] || b.q.t - a.q.t); const top = g.items[0], ages = g.items.map(i => i.age).filter(a => a >= 0), age = ages.length ? Math.min(...ages) : 99, fresh = age < 12;
    const wy = g.up ? g.edge + 1 : g.edge - 1, y = Math.max(opt.y0 + 7, Math.min(opt.y1 - 6, g.up ? g.edge + 10 : g.edge - 9));
    if (opt.alpha) c.globalAlpha = Math.min(...g.items.map(i => opt.alpha(i.q))); if (opt.leader) px(c, g.x, Math.min(wy, y), 1, Math.abs(y - wy), shade(top.st.col, -.35));   // short leader line from the candle to the tag
    if (fresh) orpPing(c, g.x, y, wy, top.st.col, age); orpSprite(c, g.x, y, wy, top.q, top.st, t, fresh);
    if (g.items.length > 1){ const s = 'X' + g.items.length, w = tw(s) + 2; px(c, g.x + 6, y - 7, w + 2, 7, INK); px(c, g.x + 7, y - 6, w, 5, '#241a33'); text(c, s, g.x + 8, y - 6, '#e8dcc0', 'left', null); }
    if (fresh || opt.label(g)) text(c, top.q.name || top.q.sig, g.x, g.up ? y + 7 : y - 13, top.st.col, 'center', null);
    c.globalAlpha = 1; return {x: g.x - 7, y: y - 7, w: 15, h: 14, items: g.items}; }); }

// ---- the bug screams new probes and checks them against 二代目's bias
function arProbeAlarm(q){ const st = orpKind(q), ld = orpLeader(), agree = ld ? (ld === 'long') === (q.dir > 0) : null;
  AR.scream = {t0: AR.t, txt: (q.sig === 'b_probe' || q.sig === 't_probe' ? 'AAAH! ' : 'OH! ') + (q.name || q.sig) + '!', col: st.col, dir: q.dir,
    sub: agree == null ? (q.dir > 0 ? 'BULLS DEFENDING' : 'BEARS DEFENDING') : agree ? 'SAME AS 2DM ' + ld.toUpperCase() + '!' : 'VS 2DM ' + ld.toUpperCase() + '?!', subcol: agree == null ? '#9a8fae' : agree ? WR_GOLD_ARENA : '#ff9a5a'};
  AR.shake = Math.max(AR.shake, .25); AR.alertT = 3;
  try { if (typeof tone === 'function' && SND.ctx){ [1500, 1900, 1250, 1750].forEach((h, i) => tone(h, .06, {type: 'square', vol: .1, when: i * .055}));   // squeak-scream
      const f = q.dir > 0 ? [784, 988, 1319] : [1319, 988, 784]; f.forEach((h, i) => tone(h, .09, {type: 'triangle', vol: .2, when: .3 + i * .08})); } } catch(e){} }
const WR_GOLD_ARENA = '#e0a82e';
function arBubble(c, x, y, s1, c1, s2, c2){ const w = Math.max(tw(s1), s2 ? tw(s2) : 0) + 6, h = s2 ? 16 : 9, x0 = Math.max(2, Math.min(AR.W - w - 2, x - w + 8)), y0 = Math.max(16, y - h);
  px(c, x0 - 1, y0 - 1, w + 2, h + 2, INK); px(c, x0, y0, w, h, '#f4ecd8'); px(c, x - 1, y0 + h + 1, 3, 1, INK); px(c, x, y0 + h + 2, 1, 1, INK); px(c, x, y0 + h, 1, 1, '#f4ecd8');
  text(c, s1, x0 + 3, y0 + 2, shade(c1, -.45), 'left', null); if (s2) text(c, s2, x0 + 3, y0 + 9, shade(c2, -.35), 'left', null); }
function arLeaderSign(c, bx, by, t){ const ld = orpLeader(); if (!ld) return; const s = '2DM ' + (ld === 'long' ? 'LONG' : 'SHORT'), col = ld === 'long' ? '#7cf0a0' : '#ff6b6b', w = tw(s) + 4, sx = bx - 7 - w, sy = by - 13 + (Math.floor(t * 2) % 2);   // the bug carries 二代目's bias on a little sign
  px(c, bx - 6, sy + 6, 1, by - sy - 8, '#c9a23a'); px(c, sx - 1, sy - 1, w + 2, 9, INK); px(c, sx, sy, w, 7, '#241a33'); px(c, sx, sy, 2, 7, col); text(c, s, sx + 3, sy + 1, WR_GOLD_ARENA, 'left', null); }
function arProbes(c, cs, xOf, yOf, t, cw){ const S = AR.sigs || []; if (!S.length || !cs.length) return; const last = S[S.length - 1];
  const nowS = Date.now() / 1000, S2 = S.filter(q => nowS - q.t < 1200).slice(-2);   // max 2 on screen, gone after 20 min
  if (!S2.length) return; orpDraw(c, S2, q => { const m = Math.floor(q.t / 60); let bar = null; for (let i = cs.length - 1; i >= 0; i--) if (cs[i].m <= m){ bar = cs[i]; break; } if (!bar) return null;
    const x = xOf(bar.m) + Math.floor(cw / 2); return x < 0 || x > AR.RX ? null : {x, hi: yOf(bar.h), lo: yOf(bar.l)}; }, t,
    {leader: true, alpha: q => Math.max(.2, Math.min(1, (1200 - (nowS - q.t)) / 300)), y0: AR.CT + 10, y1: AR.CB, age: q => AR.t - (q.born ?? -99), label: g => g.items.some(i => i.q === last)}); }

// ---- after the close: no replay. The bug hops off the chart, walks to its tent by the campfire and sleeps until the open.
function arOpensIn(){ const e = arET(), D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; let d = D.indexOf(e.wd), add;
  if (d >= 1 && d <= 5 && e.mins < 570) add = 570 - e.mins; else { add = 1440 - e.mins + 570; d = (d + 1) % 7; while (d === 0 || d === 6){ add += 1440; d = (d + 1) % 7; } }
  return 'OPENS IN ' + Math.floor(add / 60) + 'H ' + String(add % 60).padStart(2, '0') + 'M'; }
function arSleep(){ AR.rp = null; const ET = t => { const d = new Date(new Date(t * 1000).toLocaleString('en-US', {timeZone: 'America/New_York'})); return {day: d.toDateString(), m: d.getHours() * 60 + d.getMinutes()}; };
  const lastDay = ET(AR.bars[AR.bars.length - 1].t).day; let cs = AR.bars.filter(b => { const e = ET(b.t); return e.day === lastDay && e.m >= 570 && e.m < 960; }); if (!cs.length) cs = AR.bars.slice(-120);
  if (!AR.sleep) AR.sleep = {t0: AR.t}; const k = Math.max(.5, Math.min(4, (AR.RX - 48) / Math.max(30, cs[cs.length - 1].m - cs[0].m + 2))), T = cs[cs.length - 1].m + 46 / k;   // leave the right side for the camp
  return {live: true, sleep: true, cs, k, T, price: cs[cs.length - 1].c, pos: null, day: AR.day$, flags: AR.flags, msg: AR.lmsg || AR.jmsg || 'Market closed. The bug is camping until the open.', lvl: AR.lvl.slice()}; }
function arCamp(c, py, t){ const RX = AR.RX, CT = AR.CT, CB = AR.CB, gy = CB - 4, tx = RX - 12, fx = RX - 28, s = AR.sleep, el = AR.t - s.t0;
  px(c, 0, CT, RX + 3, CB - CT, rgba('#04050c', .25));
  const mx = RX - 26, my = CT + 22; glowAt(c, mx, my, 14, '#e8ecff', .12); px(c, mx - 3, my - 2, 7, 5, '#e8ecff'); px(c, mx - 2, my - 3, 5, 7, '#e8ecff'); px(c, mx, my - 3, 4, 6, '#17163c'); px(c, mx + 1, my - 2, 3, 5, '#17163c');   // crescent moon
  px(c, RX - 46, gy + 1, 52, 3, '#1a1638'); px(c, RX - 46, gy + 1, 52, 1, '#2a2450');   // ground
  glowAt(c, fx, gy - 3, 18, '#ff9a3a', .2 + .06 * Math.sin(t * 9)); px(c, fx - 3, gy, 7, 1, '#6b4a3a'); px(c, fx - 2, gy - 1, 5, 1, '#8a634c');   // campfire
  const f = Math.floor(t * 10) % 3; px(c, fx - 1, gy - 2, 3, 1, '#ff6b2a'); px(c, fx - 1 + (f & 1), gy - 3, 2, 1, '#ff9a3a'); px(c, fx - (f === 2 ? 1 : 0), gy - 4, 2, 1, '#ffd166'); px(c, fx, gy - 5 - (f === 1 ? 1 : 0), 1, 1, '#fff1a8');
  for (let i = 0; i < 3; i++){ const a = (t * .7 + i / 3) % 1; px(c, fx + Math.round(Math.sin(t * 3 + i * 2) * 2), gy - 6 - Math.round(a * 14), 1, 1, rgba('#ffd166', 1 - a)); }
  for (let i = 0; i < 9; i++){ px(c, tx - i - 1, gy - 8 + i, 2 * i + 3, 1, INK); px(c, tx - i, gy - 8 + i, 2 * i + 1, 1, i % 3 === 0 ? '#5a4a8a' : '#4a3a78'); }   // tent
  for (let i = 3; i < 9; i++){ const h = (i - 3) >> 1; px(c, tx - h, gy - 8 + i, 2 * h + 1, 1, '#120e20'); }
  if (s.y0 == null) s.y0 = Math.min(gy, py);
  if (el < 1.3){ const u = el / 1.3, y = Math.round(s.y0 + (gy - s.y0) * u - Math.sin(u * Math.PI) * 10); arBug(c, RX - 4, y, {t, dir: 0, look: 0, ledge: true, act: .6}); }   // hop down off the chart
  else if (el < 4.2){ const u = (el - 1.3) / 2.9, x = Math.round(RX - 4 + (tx + 3 - (RX - 4)) * u); c.save(); c.translate(2 * x, 0); c.scale(-1, 1); arBug(c, x, gy, {t, dir: 1, look: 0, ledge: false, act: .6}); c.restore();   // walk to the tent
    if (el < 2.6) arBubble(c, x, gy - 12, 'MARKET CLOSED. BEDTIME.', '#9ab0ff'); }
  else { px(c, tx - 2, gy - 2, 4, 3, INK); px(c, tx - 1, gy - 1, 2, 1, '#8a6a52'); px(c, tx - 1, gy - 1, 1, 1, INK); px(c, tx + 2, gy - 1, 2, 1, '#6b4a3a');   // asleep in the doorway, eyes shut
    for (let i = 0; i < 3; i++){ const a = (t * .35 + i / 3) % 1; c.globalAlpha = Math.max(0, 1 - a); text(c, 'Z', tx + 4 + Math.round(a * 8 + Math.sin(t * 2 + i) * 2), gy - 12 - Math.round(a * 16), '#c9cfe8', 'left', null); c.globalAlpha = 1; } }
  text(c, arOpensIn(), RX - 20, gy + 5, '#6a6080', 'center', null); }
