// ================================================================ SIGNAL DECK — 8-bit signals screen (War Room wall monitor -> zoomable overlay).
// READ-ONLY: only GET /api/signals (QQQ 1m bars, VWAP + bands, volume profile POC/VAH/VAL, GEX walls + zero-gamma flip, opening range, prior day). It never sends orders.
// No data / no options chain = it says so (never fake numbers). Zoom = + / - / mouse wheel (price axis), drag = pan the price axis, chips = layers (saved in localStorage).
const SIGD = {open: false, W: 320, H: 200, cv: null, cx: null, raf: 0, last: 0, t: 0, sd: 1, data: null, fetchT: 0, busy: false, mx: -1, my: -1, drag: null, mtick: 0,
  zoom: 1, cy: null, layers: {vwap: 1, profile: 1, gex: 1, or: 1, prior: 1, wire: 1, orp: 1}, rects: {}, cand: [], view: null, lv: [], pm: []};
const SGD_C = {vwap: '#ffd166', poc: '#ff8ad0', cw: '#7cf0a0', pw: '#ff6b6b', flip: '#ffffff', or: '#6aa8ff', prior: '#9a8fae', up: '#7cf0a0', dn: '#ff6b6b', dim: '#6a6080', bg: '#0b0f24'};
const SGD_LAYERS = [['orp', 'ORP'], ['vwap', 'VWAP'], ['profile', 'PROF'], ['gex', 'GEX'], ['or', 'OR'], ['prior', 'PD'], ['wire', '2DM']];
try { const s = JSON.parse(localStorage.getItem('bugworks.signals') || '{}'); if (s && typeof s === 'object'){ if (s.layers) for (const k in SIGD.layers) if (k in s.layers) SIGD.layers[k] = s.layers[k] ? 1 : 0; if (s.zoom >= .5 && s.zoom <= 12) SIGD.zoom = +s.zoom; } } catch(e){}
function sgdSave(){ try { localStorage.setItem('bugworks.signals', JSON.stringify({layers: SIGD.layers, zoom: SIGD.zoom})); } catch(e){} }

// ---- data (light poll: 30 s while the deck is open, 90 s while the War Room monitor is on screen)
async function sgdPoll(){ if (SIGD.busy) return; SIGD.busy = true;
  try { const d = await fetch('/api/signals?sym=QQQ', {cache: 'no-store'}).then(r => r.json()); SIGD.fetchT = Date.now(); if (d && d.ok){ sgdNew(d.probes || []); SIGD.data = d; sgdPrep(d); } else if (!SIGD.data) SIGD.data = {ok: false, error: (d && d.error) || 'no data'}; } catch(e){ SIGD.fetchT = Date.now(); } SIGD.busy = false; }
function sgdNew(P){ const B = SIGD.born || (SIGD.born = {}), first = SIGD.seen == null; let fresh = null; if (first) SIGD.seen = P.reduce((m, q) => Math.max(m, q.t), 0);   // new ORP signal: ping on the chart + chime
  P.forEach(q => { const k = q.t + q.sig; if (B[k] == null) B[k] = q.t > SIGD.seen ? SIGD.t : -99; q.born = B[k]; if (q.t > SIGD.seen){ SIGD.seen = q.t; fresh = q; } });
  if (fresh && SIGD.open) try { if (typeof tone === 'function' && SND.ctx){ const f = fresh.dir > 0 ? [784, 988, 1319] : [1319, 988, 784]; f.forEach((h, i) => tone(h, .09, {type: 'triangle', vol: .2, when: i * .08})); } } catch(e){} }
function sgdTick(){ if (!SIGD.busy && Date.now() - SIGD.fetchT > (SIGD.open ? 30000 : 90000)) sgdPoll(); }
const SGD_ETF = new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false});
function sgdEtMin(ts){ const p = {}; SGD_ETF.formatToParts(new Date(ts * 1000)).forEach(x => p[x.type] = x.value); return (+p.hour % 24) * 60 + +p.minute; }
function sgdPrep(d){ const B0 = d.bars || [], reg = B0.filter(b => { const m = sgdEtMin(b[0]); return m >= 570 && m < 960; }), B = reg.length ? reg : B0, n = B.length, k = Math.max(1, Math.ceil(n / 92)), out = [];   // candles: aggregate k one-minute bars so the day fits the chart
  for (let i = 0; i < n; i += k){ const g = B.slice(i, i + k), t = g[0][0], em = sgdEtMin(t); out.push({t, em, o: g[0][1], h: Math.max(...g.map(x => x[2])), l: Math.min(...g.map(x => x[3])), c: g[g.length - 1][4], ext: em < 570 || em >= 960}); }
  SIGD.cand = out; SIGD.step = Math.max(2, Math.min(5, Math.floor(178 / Math.max(1, out.length)))); SIGD.x0 = 42; }

// ---- levels (price, tag, colour, line style, layer, what it means)
function sgdLevels(D){ const L = [], lv = D.levels || {}, add = (id, p, tag, col, st, w, layer, desc, nl) => { if (p != null && isFinite(p)) L.push({id, p: +p, tag, col, st, w, layer, desc, nl: !!nl}); };
  const v = D.vwap, pf = D.profile, g = D.gex, C = SGD_C;
  if (v){ add('vwap', v.v, 'VWAP', C.vwap, 'solid', 1, 'vwap', 'VWAP: the average price paid today, weighted by volume. Above it buyers are in control.');
    [['s1u', '+1S'], ['s1l', '-1S'], ['s2u', '+2S'], ['s2l', '-2S']].forEach(([k, tg]) => add(k, v[k], 'VWAP ' + tg, shade(C.vwap, -.5), 'dash', 1, 'vwap', 'VWAP band ' + tg + ': price rarely stays out here long, so moves tend to stretch then snap back.', true)); }
  if (pf){ add('poc', pf.poc, 'POC', C.poc, 'solid', 2, 'profile', 'POC: the price where the most volume traded today. Price often gets pulled back to it.');
    add('vah', pf.vah, 'VAH', C.poc, 'dash', 1, 'profile', 'VAH: top of the value area (70% of today\'s volume traded between VAL and VAH).');
    add('val', pf.val, 'VAL', C.poc, 'dash', 1, 'profile', 'VAL: bottom of the value area. Back inside it from below often travels toward POC.');
    if (pf.prior && SIGD.layers.prior){ add('ppoc', pf.prior.poc, 'PPOC', shade(C.poc, -.45), 'solid', 1, 'prior', 'Yesterday\'s POC: where the most volume traded yesterday.');
      add('pvah', pf.prior.vah, 'PVAH', shade(C.poc, -.45), 'dash', 1, 'prior', 'Yesterday\'s value area high.', true); add('pval', pf.prior.val, 'PVAL', shade(C.poc, -.45), 'dash', 1, 'prior', 'Yesterday\'s value area low.', true); } }
  if (g){ add('cw', g.call_wall, 'CALL WALL', C.cw, 'solid', 1, 'gex', 'Call wall: the strike with the biggest positive gamma. Dealers hedge there, so it often acts like a ceiling.');
    add('pw', g.put_wall, 'PUT WALL', C.pw, 'solid', 1, 'gex', 'Put wall: the strike with the biggest negative gamma. Often acts like a floor until it breaks.');
    add('flip', g.flip, 'ZERO GAMMA', C.flip, 'dot', 1, 'gex', 'Zero-gamma flip: above it dealer hedging dampens moves, below it hedging amplifies them.'); }
  add('orh', lv.or_hi, lv.or_ready ? 'OR HI' : 'OR HIGH*', C.or, 'solid', 1, 'or', 'Opening range high: the top of the first 15 minutes. A break above is a classic momentum trigger.' + (lv.or_ready ? '' : ' (still forming)'));
  add('orl', lv.or_lo, lv.or_ready ? 'OR LO' : 'OR LOW*', C.or, 'solid', 1, 'or', 'Opening range low: the bottom of the first 15 minutes. A break below is a classic weakness trigger.' + (lv.or_ready ? '' : ' (still forming)'));
  add('pdh', lv.pd_hi, 'PD HIGH', C.prior, 'solid', 1, 'prior', 'Prior day high: yesterday\'s regular-session high.'); add('pdl', lv.pd_lo, 'PD LOW', C.prior, 'solid', 1, 'prior', 'Prior day low: yesterday\'s regular-session low.');
  add('pdc', lv.pd_close, 'PD CLOSE', C.prior, 'dash', 1, 'prior', 'Prior day close: where yesterday ended. The gap is measured from here.');
  add('onh', lv.on_hi, 'ON HIGH', shade(C.prior, -.3), 'dot', 1, 'prior', 'Overnight high: highest price since yesterday\'s close (pre-market included).', true); add('onl', lv.on_lo, 'ON LOW', shade(C.prior, -.3), 'dot', 1, 'prior', 'Overnight low: lowest price since yesterday\'s close.', true);
  wrLedges().forEach((l, i) => add('wire' + i, l.p, 'NIDAIME ' + l.kind, '#e0a82e', 'solid', 2, 'wire', '二代目\'s level (' + l.kind + '), converted to QQQ from his ' + l.sym + ' ' + l.orig + '. A paper reference only, never an order.'));
  return L.filter(l => SIGD.layers[l.layer]); }

// ---- money / number formats
const sgdM = v => { const a = Math.abs(v); return (v >= 0 ? '+' : '-') + '$' + (a >= 1e9 ? (a / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (a / 1e6).toFixed(a >= 1e8 ? 0 : 1) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'K' : Math.round(a)); };
const sgdS = v => (v >= 0 ? '+' : '-') + Math.abs(v).toFixed(2);
function sgdWrap(s, n){ const out = []; let cur = ''; String(s).split(' ').forEach(w => { if ((cur + ' ' + w).trim().length > n){ out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) out.push(cur); return out; }
function sgdNice(span){ const t = span / 6, st = [.05, .1, .25, .5, 1, 2, 5, 10, 25, 50]; return st.find(x => x >= t) || 50; }

// ---- price axis: auto range (candles + nearby levels), then zoom + pan
function sgdRange(D, cand, L){ let lo = Infinity, hi = -Infinity; cand.forEach(k => { lo = Math.min(lo, k.l); hi = Math.max(hi, k.h); }); const spot = D.spot; lo = Math.min(lo, spot); hi = Math.max(hi, spot);
  const span0 = Math.max(hi - lo, spot * .003); let a = lo, b = hi; L.forEach(l => { if (!l.nl && l.p > lo - span0 * .6 && l.p < hi + span0 * .6){ a = Math.min(a, l.p); b = Math.max(b, l.p); } });
  const pad = (b - a) * .06; return {lo: a - pad, hi: b + pad}; }
function sgdView(D, L, y0, y1){ const r = sgdRange(D, SIGD.cand, L), mid = (r.lo + r.hi) / 2, span = Math.max(.2, (r.hi - r.lo) / SIGD.zoom), c = SIGD.cy != null ? SIGD.cy : mid;
  return {lo: c - span / 2, hi: c + span / 2, y0, y1, ppd: (y1 - y0) / span}; }
const sgdY = (V, p) => Math.round(V.y1 - (p - V.lo) * V.ppd), sgdP = (V, y) => V.lo + (V.y1 - y) / V.ppd;
function sgdZoom(f, y){ const V = SIGD.view; if (!V) return; const py = y != null ? sgdP(V, y) : (V.lo + V.hi) / 2, nz = Math.max(.5, Math.min(12, SIGD.zoom * f)); if (nz === SIGD.zoom) return;
  const span = (V.hi - V.lo) * SIGD.zoom / nz, fr = y != null ? (V.y1 - y) / (V.y1 - V.y0) : .5, lo = py - fr * span; SIGD.zoom = nz; SIGD.cy = lo + span / 2; sgdSave(); }

// ---- line helpers
function sgdLine(c, x0, x1, y, col, st, w){ if (st === 'solid') return px(c, x0, y, x1 - x0, w, col); const on = st === 'dash' ? 4 : 1, per = st === 'dash' ? 7 : 3; for (let x = x0; x < x1; x += per) px(c, x, y, Math.min(on, x1 - x), w, col); }

// ---- drawing
function sgdDraw(dt){ const c = SIGD.cx, W = SIGD.W, H = SIGD.H, t = SIGD.t, D = SIGD.data, C = SGD_C; SIGD.rects = {};
  px(c, 0, 0, W, H, '#0b0810'); px(c, 0, 12, W, 1, INK); px(c, 0, 11, W, 1, '#3a2d4a');
  text(c, 'SIGNAL DECK', 4, 4, '#ffd166', 'left', ''); text(c, 'PAPER IDEAS · READ-ONLY', 52, 4, '#6a6080', 'left', ''); wrBanner(c, W - 4, 4, 'right');
  if (!D || !D.ok){ text(c, !D ? 'LOADING SIGNALS...' : 'NO PRICE DATA', W / 2, H / 2 - 3, Math.floor(t * 1.5) % 2 ? '#ff9a5a' : '#c9704a', 'center'); if (D && D.error) text(c, fit(D.error, 200), W / 2, H / 2 + 7, '#6a6080', 'center'); return; }
  const L = sgdLevels(D), spot = D.spot, v = D.vwap, pf = D.profile, g = D.gex, lv = D.levels || {};
  // top strip: tiles
  const tile = (i, title, big, col, sub, subcol) => { const x = 2 + i * 64, y = 14, w = 62, h = 32; px(c, x - 1, y - 1, w + 2, h + 2, INK); px(c, x, y, w, h, '#17111f'); px(c, x, y, w, 1, '#3a2d4a');
    text(c, title, x + 3, y + 3, '#9a8fae', 'left', null); const im = textImg(String(big).toUpperCase(), col, null), sc = im.width * 2 <= w - 5 ? 2 : 1; c.drawImage(im, x + 3, y + 10, im.width * sc, im.height * sc);
    if (sub) text(c, fit(sub, w - 5), x + 3, y + 12 + im.height * sc, subcol || '#b8aecb', 'left', null); };
  const chg = D.prev_close > 0 ? spot - D.prev_close : null;
  tile(0, D.sym || 'QQQ', spot.toFixed(2), '#ffd166', chg == null ? '' : sgdS(chg) + ' ' + (chg >= 0 ? '+' : '-') + Math.abs(chg / D.prev_close * 100).toFixed(2) + '%', chg == null ? null : chg >= 0 ? C.up : C.dn);
  if (v) tile(1, 'VS VWAP', sgdS(spot - v.v), spot >= v.v ? C.up : C.dn, (spot >= v.v ? 'ABOVE ' : 'BELOW ') + v.v.toFixed(2), '#b8aecb'); else tile(1, 'VS VWAP', 'N/A', C.dim, 'NO VOLUME YET', C.dim);
  if (pf) tile(2, 'VS POC', sgdS(spot - pf.poc), spot >= pf.poc ? C.up : C.dn, (spot >= pf.poc ? 'ABOVE ' : 'BELOW ') + pf.poc.toFixed(2), '#b8aecb'); else tile(2, 'VS POC', 'N/A', C.dim, 'NO VOLUME YET', C.dim);
  if (g) tile(3, 'NET GEX', sgdM(g.total), g.total >= 0 ? C.up : C.dn, g.total >= 0 ? 'DAMPENED MOVES' : 'AMPLIFIED MOVES', g.total >= 0 ? '#9fe6b8' : '#ffa0a0'); else tile(3, 'NET GEX', 'N/A', C.dim, 'GEX UNAVAILABLE', '#ff9a5a');
  { const x = 2 + 4 * 64, y = 14, w = 62, h = 32, cand = L.filter(l => !l.nl), up = cand.filter(l => l.p > spot + 1e-6).sort((a, b) => a.p - b.p)[0], dn = cand.filter(l => l.p < spot - 1e-6).sort((a, b) => b.p - a.p)[0];
    px(c, x - 1, y - 1, w + 2, h + 2, INK); px(c, x, y, w, h, '#17111f'); px(c, x, y, w, 1, '#3a2d4a'); text(c, 'NEAREST LEVEL', x + 3, y + 3, '#9a8fae', 'left', null);
    [[up, 'UP', 12, C.up], [dn, 'DN', 22, C.dn]].forEach(([l, nm, dy, col]) => { if (!l){ text(c, nm + ' --', x + 3, y + dy, C.dim, 'left', null); return; } const dist = Math.abs(l.p - spot).toFixed(2);
      text(c, nm, x + 3, y + dy, col, 'left', null); text(c, fit(l.tag, w - 20 - tw((nm === 'UP' ? '+' : '-') + dist)), x + 13, y + dy, '#e8dcc0', 'left', null); text(c, (nm === 'UP' ? '+' : '-') + dist, x + w - 3, y + dy, col, 'right', null); }); }
  // chart geometry
  const CX0 = 40, CX1 = 222, GX0 = 226, GX1 = 262, PX0 = 2, PX1 = 36, CY0 = 52, CY1 = 150, LX = 265;
  const V = SIGD.view = sgdView(D, SIGD.cand.length ? L : [], CY0, CY1);
  [[PX0, PX1], [CX0, CX1], [GX0, GX1]].forEach(([a, b]) => { px(c, a - 1, CY0 - 1, b - a + 2, CY1 - CY0 + 3, INK); px(c, a, CY0, b - a, CY1 - CY0 + 1, C.bg); });
  c.save(); c.beginPath(); c.rect(PX0, CY0, LX - PX0 - 2, CY1 - CY0 + 1); c.clip();
  const st = sgdNice(V.hi - V.lo);   // faint price grid
  for (let p = Math.ceil(V.lo / st) * st; p < V.hi; p += st){ const y = sgdY(V, p); px(c, CX0, y, CX1 - CX0, 1, '#151a38'); text(c, p.toFixed(st < 1 ? 2 : 0), CX0 + 2, y - 5, '#3d4470', 'left', null); }
  // volume profile (left): one row per pixel, value area lighter, POC bright
  if (SIGD.layers.profile && pf){ const rows = {}; let mx = 0; pf.bins.forEach(([p, vol]) => { const y = sgdY(V, p); if (y < CY0 - 1 || y > CY1 + 1) return; rows[y] = (rows[y] || 0) + vol; });
    Object.values(rows).forEach(x => mx = Math.max(mx, x)); const pocY = sgdY(V, pf.poc), thick = Math.max(1, Math.round(V.ppd * pf.step * .9));
    Object.keys(rows).forEach(ys => { const y = +ys, p = sgdP(V, y), w = Math.max(1, Math.round(rows[y] / mx * (PX1 - PX0 - 2))), inVA = p >= pf.val - pf.step && p <= pf.vah + pf.step;
      px(c, PX0 + 1, y, w, Math.min(thick, 2) || 1, inVA ? '#8a4a8a' : '#4a3a6a'); });
    px(c, PX0 + 1, pocY, PX1 - PX0 - 2, Math.max(1, Math.min(2, thick)), C.poc);
    (pf.hvn || []).forEach(p => { const y = sgdY(V, p); px(c, PX1 - 3, y, 2, 1, '#ffd166'); }); (pf.lvn || []).forEach(p => { const y = sgdY(V, p); px(c, PX1 - 3, y, 2, 1, '#6aa8ff'); }); }
  // GEX by strike (right): green = +, red = -, walls bright
  if (SIGD.layers.gex){ if (g){ const mid = Math.round((GX0 + GX1) / 2), half = (GX1 - GX0) / 2 - 2; let mx = 1; g.strikes.forEach(r => mx = Math.max(mx, Math.abs(r[1]))); px(c, mid, CY0, 1, CY1 - CY0, '#2a2a5a');
      g.strikes.forEach(([K, net]) => { const y = sgdY(V, K); if (y < CY0 || y > CY1) return; const w = Math.max(1, Math.round(Math.abs(net) / mx * half)), wall = K === g.call_wall || K === g.put_wall, col = net >= 0 ? C.up : C.dn, th = Math.max(1, Math.min(3, Math.round(V.ppd * .8)));
        px(c, net >= 0 ? mid + 1 : mid - w, y, w, th, wall ? shade(col, .35) : shade(col, -.2)); if (wall) px(c, net >= 0 ? mid + w + 1 : mid - w - 2, y, 1, th, '#ffffff'); }); }
    else { text(c, 'GEX', (GX0 + GX1) / 2, CY1 - 14, '#6a6080', 'center', null); text(c, 'N/A', (GX0 + GX1) / 2, CY1 - 7, '#6a6080', 'center', null); } }
  // levels (under the candles)
  L.forEach(l => { l.y = sgdY(V, l.p); l.vis = l.y >= CY0 && l.y <= CY1; if (!l.vis) return; const hot = SIGD.hot === l.id; if (l.st === 'solid' && l.w > 1) px(c, CX0, l.y - 1, GX1 - CX0, 3, rgba(l.col, .13));
    sgdLine(c, CX0, GX1, l.y, hot ? shade(l.col, .4) : l.col, l.st, Math.min(2, l.w)); });
  // VWAP curve
  if (SIGD.layers.vwap && v && v.series.length){ let prev = null; v.series.forEach(([ts, m]) => { const x = sgdXof(ts), y = sgdY(V, m); if (x == null) return; if (prev && prev[0] !== x) px(c, x, y, 1, 1, shade(C.vwap, .1)); prev = [x, y]; }); }
  // candles
  const cs = SIGD.cand, step = SIGD.step, bw = step - 1;
  cs.forEach((k, i) => { const x = CX0 + 2 + i * step, up = k.c >= k.o, col = up ? C.up : C.dn, yh = sgdY(V, k.h), yl = sgdY(V, k.l), yo = sgdY(V, k.o), yc = sgdY(V, k.c), top = Math.min(yo, yc), bh = Math.max(1, Math.abs(yo - yc));
    if (k.ext) c.globalAlpha = .55; px(c, x + Math.floor((bw - 1) / 2), yh, 1, Math.max(1, yl - yh + 1), shade(col, -.3)); px(c, x, top, bw, bh, col); c.globalAlpha = 1;
    if (i && k.em % 60 < (cs[i - 1].em % 60) && k.em >= 240){ for (let y = CY0; y < CY1; y += 4) px(c, x, y, 1, 1, '#1f2350'); text(c, String(Math.floor(k.em / 60)), x, CY1 + 3, '#6a6080', 'left', null); } });
  // Vincent's ORP signals: bearish (T-PROBE, T-DIV, RP, O-DN) above the candle high, bullish below the low
  SIGD.pm = []; if (SIGD.layers.orp && cs.length) sgdProbes(c, D.probes || [], V, CY0, CY1);
  // price marker
  { const y = sgdY(V, spot); if (y >= CY0 && y <= CY1){ px(c, CX0, y, GX1 - CX0, 1, rgba('#ffffff', Math.floor(t * 2) % 2 ? .75 : .45)); } }
  c.restore();
  // right-hand labels: pills, nudged apart, with a tick back to the line when moved
  const labs = L.filter(l => l.vis && !l.nl).map(l => ({y: l.y, ly: l.y, s: l.tag + ' ' + l.p.toFixed(2), col: l.col, id: l.id}));
  const py = sgdY(V, spot); if (py >= CY0 - 3 && py <= CY1 + 3) labs.push({y: py, ly: py, s: spot.toFixed(2), col: '#ffffff', id: 'px', px: true});
  labs.sort((a, b) => a.y - b.y); let pv = CY0 - 2; labs.forEach(q => { q.ly = Math.max(q.ly, pv + 7); pv = q.ly; }); let nx = CY1 + 3; for (let i = labs.length - 1; i >= 0; i--){ labs[i].ly = Math.min(labs[i].ly, nx); nx = labs[i].ly - 7; }
  labs.forEach(q => { const s = fit(q.s, W - LX - 5), w = tw(s) + 3; if (q.ly !== q.y) px(c, GX1 + 1, Math.min(q.y, q.ly), 1, Math.abs(q.ly - q.y) + 1, shade(q.col, -.5)); px(c, GX1 + 1, q.ly, 2, 1, q.col);
    px(c, LX - 1, q.ly - 3, w + 2, 7, INK); px(c, LX, q.ly - 2, w, 5, q.px ? '#4a4a60' : shade(q.col, -.65)); text(c, s, LX + 1, q.ly - 2, q.col, 'left', null); q.rx = LX - 1; q.rw = w + 2; });
  SIGD.labs = labs;
  // chips: layer toggles + zoom
  const cy = 161; let cx = 3; SGD_LAYERS.forEach(([k, nm]) => { const w = tw(nm) + 7, on = SIGD.layers[k]; px(c, cx - 1, cy - 1, w + 2, 9, INK); px(c, cx, cy, w, 7, on ? '#3a2d4a' : '#17111f'); px(c, cx + 2, cy + 2, 3, 3, on ? C.up : '#3a3446');
    text(c, nm, cx + 7, cy + 1, on ? '#e8dcc0' : '#6a6080', 'left', null); SIGD.rects['chip:' + k] = {x: cx - 1, y: cy - 1, w: w + 2, h: 9}; cx += w + 4; });
  { const nm = 'AUTO', w = tw(nm) + 5; px(c, cx - 1, cy - 1, w + 2, 9, INK); px(c, cx, cy, w, 7, SIGD.cy == null && SIGD.zoom === 1 ? '#17111f' : '#5a3a22'); text(c, nm, cx + 2, cy + 1, '#ffd166', 'left', null); SIGD.rects.auto = {x: cx - 1, y: cy - 1, w: w + 2, h: 9}; cx += w + 4; }
  { const zt = 'ZOOM ' + SIGD.zoom.toFixed(1) + 'X'; if (cx + tw(zt) + 4 < W) text(c, zt, W - 3, cy + 1, '#6a6080', 'right', null); }
  // read line + footer
  px(c, 0, 171, W, H - 171, '#0b0810'); px(c, 0, 171, W, 1, '#3a2d4a'); px(c, 0, 172, W, 1, INK);
  sgdWrap((D.read || 'NO READ').toUpperCase(), 77).slice(0, 2).forEach((ln, i) => text(c, ln, 4, 175 + i * 8, i ? '#e8dcc0' : '#f4ecd8', 'left', ''));
  const tm = new Date(D.ts * 1000), hh = String(tm.getHours()).padStart(2, '0') + ':' + String(tm.getMinutes()).padStart(2, '0') + ':' + String(tm.getSeconds()).padStart(2, '0');
  const src = 'BARS: ' + (D.src.bars || '--') + ' · GEX: ' + (g ? (D.src.gex || '--') + ' ' + (g.expiries || []).length + ' EXP' : 'UNAVAILABLE' + (D.gex_reason ? ' (' + D.gex_reason + ')' : ''));
  text(c, fit('UPDATED ' + hh + ' · ' + src, W - 8), 4, 193, '#6a6080', 'left', null);
  sgdTip(c, L, labs, V, CX0, GX1); }
const SGD_ORP = {t_probe: ['P', 'T-PROBE: Vincent\'s top probe. Sellers defended a high, a bearish signal.'], b_probe: ['P', 'B-PROBE: Vincent\'s bottom probe. Buyers defended a low, a bullish signal.'],
  td: ['D', 'T-DIV: bearish divergence on Vincent\'s ORP.'], bd: ['D', 'B-DIV: bullish divergence on Vincent\'s ORP.'], rc: ['R', 'RC: ORP RC signal (bullish side).'], rp: ['R', 'RP: ORP RP signal (bearish side).'],
  o_up: ['O', 'O-UP: ORP opening-range break up.'], o_dn: ['O', 'O-DN: ORP opening-range break down.']};
function sgdIdx(ts){ const cs = SIGD.cand; if (!cs.length) return null; let lo = 0, hi = cs.length - 1; while (lo < hi){ const m = (lo + hi + 1) >> 1; if (cs[m].t <= ts) lo = m; else hi = m - 1; } return lo; }
function sgdProbes(c, P, V, Y0, Y1){ const cs = SIGD.cand; if (!cs.length || !P.length || typeof orpDraw !== 'function') return; const last = P[P.length - 1], t0 = cs[0].t;   // same drones / crystals as the Arena (arena.js)
  SIGD.pm = orpDraw(c, P, q => { if (q.t < t0) return null; const k = cs[sgdIdx(q.t)]; return {x: sgdXof(q.t), hi: sgdY(V, k.h), lo: sgdY(V, k.l)}; }, SIGD.t,
    {y0: Y0, y1: Y1, age: q => SIGD.t - (q.born ?? -99), label: g => g.items.some(i => i.q === last)}); }
function sgdXof(ts){ const cs = SIGD.cand; if (!cs.length) return null; let lo = 0, hi = cs.length - 1; while (lo < hi){ const m = (lo + hi + 1) >> 1; if (cs[m].t <= ts) lo = m; else hi = m - 1; } return SIGD.x0 + lo * SIGD.step + Math.floor((SIGD.step - 2) / 2); }

// ---- hover tooltip: nearest level line (or its label pill) -> exact price + one sentence
function sgdTip(c, L, labs, V, X0, X1){ const mx = SIGD.mx, my = SIGD.my; SIGD.hot = null; if (mx < 0 || SIGD.drag) return; let best = null, bd = 4;
  const pm = (SIGD.pm || []).find(m => mx >= m.x && mx < m.x + m.w && my >= m.y && my < m.y + m.h);
  if (pm){ const it = pm.items, tm = q => SGD_ETF.format(new Date(q.t * 1000)), nm = q => q.name || q.sig, col = it[0].st.col;
    const head = it.length > 1 ? it.length + ' ORP SIGNALS HERE' : nm(it[0].q) + ' ' + tm(it[0].q) + ' ET @ ' + (+it[0].q.price).toFixed(2);
    const lines = (it.length > 1 ? it.slice(0, 6).map(i => nm(i.q) + ' ' + tm(i.q) + ' @ ' + (+i.q.price).toFixed(2)) : []).concat(sgdWrap(((SGD_ORP[it[0].q.sig] || [0, ''])[1]).toUpperCase(), 40));
    const w = Math.max(tw(head), ...lines.map(tw)) + 8, h = 12 + lines.length * 7, x = Math.min(SIGD.W - w - 2, Math.max(2, mx + 6)), y = Math.min(SIGD.H - h - 2, Math.max(14, my - h - 4));
    px(c, x - 1, y - 1, w + 2, h + 2, INK); px(c, x, y, w, h, '#241a33'); px(c, x, y, w, 1, col); text(c, head, x + 4, y + 3, col, 'left', null); lines.forEach((ln, i) => text(c, ln, x + 4, y + 11 + i * 7, '#e8dcc0', 'left', null)); return; }
  L.forEach(l => { if (!l.vis || mx < X0 || mx > X1) return; const d = Math.abs(l.y - my); if (d < bd){ bd = d; best = l; } });
  (labs || []).forEach(q => { if (q.px || mx < q.rx || mx > q.rx + q.rw || Math.abs(q.ly - my) > 3) return; const l = L.find(z => z.id === q.id); if (l){ best = l; bd = 0; } });
  if (!best) return; SIGD.hot = best.id; const lines = sgdWrap(best.desc.toUpperCase(), 40), head = best.tag + ' ' + best.p.toFixed(2) + (SIGD.data ? ' (' + sgdS(best.p - SIGD.data.spot) + ')' : ''), w = Math.max(tw(head), ...lines.map(tw)) + 8, h = 12 + lines.length * 7;
  let x = Math.min(SIGD.W - w - 2, Math.max(2, mx + 6)), y = Math.min(SIGD.H - h - 2, Math.max(14, my - h - 4)); px(c, x - 1, y - 1, w + 2, h + 2, INK); px(c, x, y, w, h, '#241a33'); px(c, x, y, w, 1, best.col);
  text(c, head, x + 4, y + 3, best.col, 'left', null); lines.forEach((ln, i) => text(c, ln, x + 4, y + 11 + i * 7, '#e8dcc0', 'left', null)); }

// ---- the War Room wall monitor (drawn every frame in the room; click = open the deck)
const sgdRect = e => ({x: e.x + 37, y: e.y + 14, w: 23, h: 19});
function sgdMonitor(c, e, t){ const r = sgdRect(e), D = SIGD.data; sgdTick();
  px(c, r.x + 8, r.y + r.h, 7, 1, INK); px(c, r.x + 5, r.y + r.h + 1, 13, 1, INK); px(c, r.x - 1, r.y - 1, r.w + 2, r.h + 2, INK); px(c, r.x, r.y, r.w, r.h, '#4a4258'); px(c, r.x, r.y, r.w, 1, '#6a607a');
  const sx = r.x + 2, sy = r.y + 2, sw = r.w - 4, sh = 10; px(c, sx, sy, sw, sh, '#0b0f24');
  const cs = SIGD.cand.slice(-Math.floor((sw - 1) / 2));
  if (D && D.ok && cs.length){ let lo = Math.min(...cs.map(k => k.l)), hi = Math.max(...cs.map(k => k.h)); const pf = D.profile, g = D.gex; [pf && pf.poc, g && g.call_wall, g && g.put_wall].forEach(p => { if (p && p > lo - (hi - lo) && p < hi + (hi - lo)){ lo = Math.min(lo, p); hi = Math.max(hi, p); } });
    const yy = p => sy + sh - 1 - Math.round((p - lo) / Math.max(1e-6, hi - lo) * (sh - 2));
    if (pf) for (let x = sx; x < sx + sw; x += 3) px(c, x, yy(pf.poc), 2, 1, '#ff8ad0');
    if (g && g.call_wall) px(c, sx + sw - 3, yy(g.call_wall), 3, 1, '#7cf0a0'); if (g && g.put_wall) px(c, sx + sw - 3, yy(g.put_wall), 3, 1, '#ff6b6b');
    cs.forEach((k, i) => { const x = sx + 1 + i * 2, col = k.c >= k.o ? '#7cf0a0' : '#ff6b6b'; px(c, x, Math.max(sy, yy(k.h)), 1, Math.max(1, yy(k.l) - yy(k.h) + 1), col); }); }
  else { for (let i = 0; i < 5; i++) px(c, sx + 2 + i * 3, sy + 4 + (Math.floor(t * 3 + i) % 3), 1, 1, '#6a6080'); }
  px(c, sx, sy + ((Math.floor(t * 6)) % sh), sw, 1, rgba('#ffffff', .07));   // scanline
  text(c, 'SIG', r.x + 3, r.y + 13, '#ffd166', 'left', null); px(c, r.x + r.w - 4, r.y + 14, 2, 2, Math.floor(t * 1.5) % 2 ? '#7cf0a0' : '#2a5a3a');
  if (Math.floor(t * 1.2) % 4 === 0) glowAt(c, r.x + r.w / 2, r.y + r.h / 2, 18, '#9ab0ff', .08); }

// ---- overlay shell, fit, input
function sgdFit(){ if (!SIGD.cv) return; const s = Math.max(1, Math.min(8, Math.floor(Math.min((innerWidth - 40) / SIGD.W, (innerHeight - 100) / SIGD.H)))); SIGD.sd = devScale(s); SIGD.cx = crispCanvas(SIGD.cv, SIGD.W, SIGD.H, SIGD.sd); }
window.addEventListener('resize', () => { if (SIGD.open) sgdFit(); });
function sgdLoop(now){ if (!SIGD.open) return; SIGD.raf = requestAnimationFrame(sgdLoop); const dt = Math.min(.1, (now - SIGD.last) / 1000 || 0); SIGD.last = now; SIGD.t += dt; sgdTick();
  SIGD.cx.setTransform(SIGD.sd, 0, 0, SIGD.sd, 0, 0); SIGD.cx.imageSmoothingEnabled = false; try { sgdDraw(dt); } catch(e){ px(SIGD.cx, 0, 0, SIGD.W, SIGD.H, '#0b0810'); text(SIGD.cx, 'SIGNAL DECK ERROR', 4, 4, '#ff6b6b', 'left', ''); } }
function sgdPos(e){ const r = SIGD.cv.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width * SIGD.W, y: (e.clientY - r.top) / r.height * SIGD.H}; }
function sgdClose(){ SIGD.open = false; cancelAnimationFrame(SIGD.raf); const w = $('sigdeck'); if (w) w.classList.remove('on'); }
function sgdOpen(){ let w = $('sigdeck');
  if (!w){ w = document.createElement('div'); w.id = 'sigdeck';
    w.innerHTML = '<div class="ab" style="position:relative"><div class="ah">▦ SIGNAL DECK <em>QQQ · VWAP · PROFILE · GEX · ORP · read-only</em><span class="sp"></span><button id="sgZm" title="Zoom out (-)">−</button><button id="sgZp" title="Zoom in (+)">+</button><button id="sgClose" title="Close (Esc)">×</button></div><canvas id="sgc" width="320" height="200"></canvas></div>';
    document.body.appendChild(w); SIGD.cv = $('sgc'); SIGD.cx = SIGD.cv.getContext('2d'); SIGD.cx.imageSmoothingEnabled = false;
    $('sgClose').onclick = sgdClose; $('sgZp').onclick = () => sgdZoom(1.4); $('sgZm').onclick = () => sgdZoom(1 / 1.4); w.onclick = e => { if (e.target === w) sgdClose(); };
    const cv = SIGD.cv; cv.addEventListener('wheel', e => { e.preventDefault(); sgdZoom(Math.exp(-e.deltaY * .0015), sgdPos(e).y); }, {passive: false});
    cv.addEventListener('mousemove', e => { const p = sgdPos(e); SIGD.mx = p.x; SIGD.my = p.y; if (SIGD.drag && SIGD.view){ const d = SIGD.drag; SIGD.cy = d.cy + (p.y - d.y) / SIGD.view.ppd; }
      let h = false; for (const k in SIGD.rects){ const r = SIGD.rects[k]; if (p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) h = true; } cv.style.cursor = SIGD.drag ? 'grabbing' : h ? 'pointer' : SIGD.hot ? 'help' : p.x > 38 && p.x < 264 && p.y > 43 && p.y < 147 ? 'grab' : 'default'; });
    cv.addEventListener('mouseleave', () => { SIGD.mx = SIGD.my = -1; SIGD.drag = null; });
    cv.addEventListener('mousedown', e => { const p = sgdPos(e); for (const k in SIGD.rects){ const r = SIGD.rects[k]; if (p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h){
        if (k === 'auto'){ SIGD.zoom = 1; SIGD.cy = null; } else { const kk = k.slice(5); SIGD.layers[kk] = SIGD.layers[kk] ? 0 : 1; } sgdSave(); try { SFX.click(); } catch(e_){} return; } }
      if (SIGD.view && p.y > 43 && p.y < 147 && p.x > 38 && p.x < 264){ const V = SIGD.view; SIGD.drag = {y: p.y, cy: (V.lo + V.hi) / 2}; } });
    window.addEventListener('mouseup', () => { SIGD.drag = null; });
    document.addEventListener('keydown', e => { if (!SIGD.open) return; if (e.key === 'Escape') sgdClose(); else if (e.key === '+' || e.key === '=') sgdZoom(1.4); else if (e.key === '-' || e.key === '_') sgdZoom(1 / 1.4); }); }
  w.classList.add('on'); sgdFit(); SIGD.open = true; SIGD.last = performance.now(); sgdPoll(); SIGD.raf = requestAnimationFrame(sgdLoop); }
