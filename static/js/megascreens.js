// ================================================================ CITY MEGASCREENS (visual only): giant pixel screens bolted onto the tower sides.
// Baked once per layout (msBake, called from buildCity right after ncBuild): steel frame, scaffolding, cables, bolts, scanline + dead-pixel overlay.
// Per frame (msDraw, from drawWisps) only the cheap content: WEATHER / NEWS / STOCKS / ADS / 2DM / PAPER BOT, read from globals that are already loaded (WXS, NW, AR, SIGD, wrFresh). No network calls, no trading behaviour.
// One HERO screen rotates WEATHER > NEWS > STOCKS > AD > 2DM > PAPER BOT > AD (8-12 s each, static glitch between); small screens: stocks ticker, ads, news crawl. Clicking the hero jumps to the Newsroom / Signal Deck / Arena.
const MS_HERO = ['weather', 'news', 'stocks', 'ad', 'dm', 'paper', 'ad'];
const MS_ADS = [
  {art: 'vend', l: ['DRINK VOLT.', 'FEEL NOTHING.'], bg: '#14204a', col: '#7fe0ff'}, {art: 'moon', l: ['SLEEP IS A', 'SUBSCRIPTION'], bg: '#10143a', col: '#c8b8ff'},
  {art: 'bug', l: ['BUG INSURANCE', 'WE COVER EXOSKELETONS'], bg: '#0e2a22', col: '#7cf0a0'}, {art: 'noodle', l: ['NOODLE 24H', 'OPEN. ALWAYS.'], bg: '#3a1420', col: '#ffd166'},
  {art: 'can', l: ['VOLT', 'FLOATS. SO CAN YOU.'], bg: '#2a1038', col: '#ff8ad0'}];
const msBigText = (c, s, x, y, col, k) => { s = asc(s).toUpperCase(); const im = textImg(s, col, null); c.drawImage(im, Math.round(x) - k, Math.round(y) - k, im.width * k, im.height * k); };
const msCrawl = (c, s, x, y, w, t, sp, col) => { const n = tw(s); c.save(); c.beginPath(); c.rect(x, y - 1, w, 7); c.clip(); text(c, s, x + w - ((t * sp) % (n + w)), y, col, 'left', null); c.restore(); };
function msFind(B, ow, oh){ const y0 = B.by + B.roofH + 3, y1 = B.base - 18 - oh, x0 = B.bx + 3, x1 = B.bx + B.bw - 3 - ow; if (x1 < x0 || y1 < y0) return null;
  const cx = (x0 + x1) >> 1;
  for (let y = y0; y <= y1; y += 2) for (let d = 0; d <= x1 - x0; d += 2) for (const x of [cx + d, cx - d]) if (x >= x0 && x <= x1 && ncFree(B, x, y, ow, oh)) return {x, y};
  return null; }
function msFrame(c, B, q, iw, ih, r, kind){ const ow = iw + 4, fh = ih + 4, S = {x: q.x + 2, y: q.y + 2, w: iw, h: ih};
  B.occ.push({x: q.x - 1, y: q.y - 1, w: ow + 2, h: fh + 7});
  px(c, q.x - 1, q.y - 1, ow + 2, fh + 2, INK); px(c, q.x, q.y, ow, fh, '#2e2a46'); px(c, q.x, q.y, ow, 1, '#6a6490'); px(c, q.x, q.y + fh - 1, ow, 1, '#1a1730'); px(c, S.x - 1, S.y - 1, iw + 2, ih + 2, INK);
  for (const [bx, by] of [[q.x, q.y], [q.x + ow - 1, q.y], [q.x, q.y + fh - 1], [q.x + ow - 1, q.y + fh - 1]]) px(c, bx, by, 1, 1, '#a49ec4');   // corner bolts
  px(c, q.x - 1, q.y + fh, ow + 2, 1, INK); px(c, q.x, q.y + fh, ow, 1, '#5a5478');   // catwalk under the frame
  const sy = q.y + fh + 1; for (const x of [q.x + 1, q.x + ow - 3, q.x + (ow >> 1)]){ px(c, x, sy, 2, 5, INK); px(c, x, sy, 1, 5, '#4a4468'); }
  line(c, q.x + 2, sy, q.x + (ow >> 1), sy + 4, '#3a3454'); line(c, q.x + ow - 3, sy, q.x + (ow >> 1) + 1, sy + 4, '#3a3454');   // scaffold braces
  ncCable(c, q.x + 3, q.y - 1, Math.max(B.bx + 1, q.x - 7), q.y - 9, 3, '#2a2240'); ncCable(c, q.x + ow - 4, q.y - 1, Math.min(B.bx + B.bw - 2, q.x + ow + 7), q.y - 7, 3, '#2a2240');
  ncCable(c, q.x + ow - 1, q.y + 3, q.x + ow + 2, q.y + fh + 6, 4, '#3a2f52');
  const ov = document.createElement('canvas'); ov.width = iw; ov.height = ih; const o = ov.getContext('2d');   // scanlines + dead pixels + glass sheen, baked once
  for (let y = 0; y < ih; y += 2){ o.fillStyle = 'rgba(0,0,0,.24)'; o.fillRect(0, y, iw, 1); }
  for (let i = 0; i < 4 + Math.floor(r() * 3); i++){ o.fillStyle = r() < .6 ? '#07050c' : '#2a2a30'; o.fillRect(Math.floor(r() * iw), Math.floor(r() * ih), 1, 1 + (r() < .2 ? 1 : 0)); }
  if (r() < .7){ o.fillStyle = '#05040a'; o.fillRect(Math.floor(r() * iw), 0, 1, ih); }   // one dead column
  o.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < Math.min(iw, ih) * .6; i++) o.fillRect(i, Math.floor(ih * .5 - i * .7), 2, 1);
  const hero = kind === 'hero', s = {kind, B, S, O: {x: q.x - 1, y: q.y - 1, w: ow + 2, h: fh + 7}, ov, seq: hero ? MS_HERO : kind === 'stocks' ? ['stocks'] : kind === 'news' ? ['news'] : ['ad'], i: 0, adn: Math.floor(r() * 5), next: 0, tr: 0, cache: {}, lamp: [{x: q.x + 1, y: q.y - 2}, {x: q.x + ow - 2, y: q.y - 2}]};
  px(c, s.lamp[0].x, s.lamp[0].y, 1, 1, '#5a1f24'); px(c, s.lamp[1].x, s.lamp[1].y, 1, 1, '#5a1f24'); return s; }
function msBakeBase(c, r){ G.ms = {list: [], hero: null}; if (!G.blds || G.W < 200) return;
  const cand = G.blds.filter(B => B.theme !== 'hive' && B.occ && B.bw >= 36); let best = null;
  for (const B of cand) for (let w = Math.min(B.bw - 12, 76); w >= 44; w -= 4){ const h = Math.round(w * .56), q = msFind(B, w + 4, h + 11); if (q){ if (!best || w > best.w || (w === best.w && B.bw * B.base > best.B.bw * best.B.base)) best = {B, w, h, q}; break; } }
  if (best){ const s = msFrame(c, best.B, best.q, best.w, best.h, r, 'hero'); G.ms.list.push(s); G.ms.hero = s; }
  const kinds = ['stocks', 'ad', 'news'], order = cand.filter(B => !best || B !== best.B).sort((a, b) => b.bw - a.bw).concat(best ? [best.B] : []);
  for (const B of order){ if (!kinds.length) break; for (let w = Math.min(B.bw - 12, 38); w >= 28; w -= 2){ const h = Math.max(16, Math.round(w * .58)), q = msFind(B, w + 4, h + 11); if (q){ G.ms.list.push(msFrame(c, B, q, w, h, r, kinds.shift())); break; } } }
  G.ms.list.forEach((s, i) => { s.next = 3 + i * 2.3 + r() * 4; s.hid = i; }); }
// ---------------------------------------------------------------- content
function msStocksData(){ const bars = AR.bars || [], lastB = bars.length ? bars[bars.length - 1] : null, last = AR.price != null ? Number(AR.price) : lastB ? lastB.c : null;
  const prev = AR.bprev || (bars.length ? bars[0].o : null), pct = last != null && prev ? (last - prev) / prev * 100 : null; return {bars, last, pct}; }
function msSpark(c, s, x, y, w, h, col, bars){ if (bars.length < 3) return; const key = bars.length + '|' + bars[bars.length - 1].c + '|' + w + h; let P = s.cache.sp;
  if (!P || P.key !== key){ const v = bars.slice(-80).map(b => b.c), n = Math.max(2, Math.min(w, v.length)), lo = Math.min(...v), hi = Math.max(...v), pts = [];
    for (let i = 0; i < n; i++){ const a = v[Math.floor(i / (n - 1) * (v.length - 1))]; pts.push(h - 1 - Math.round((a - lo) / ((hi - lo) || 1) * (h - 1))); } P = s.cache.sp = {key, pts}; }
  const st = w / P.pts.length; P.pts.forEach((yy, i) => { px(c, x + Math.floor(i * st), y + yy, Math.max(1, Math.ceil(st)), 1, col); if (i && Math.abs(yy - P.pts[i - 1]) > 1) px(c, x + Math.floor(i * st), y + Math.min(yy, P.pts[i - 1]), 1, Math.abs(yy - P.pts[i - 1]), col); }); }
function msStocks(c, S, s, t){ const D = msStocksData(), up = D.pct == null || D.pct >= 0, col = D.pct == null ? '#9a8fae' : up ? '#39ff88' : '#ff4a5a', px_ = D.last == null ? '--' : D.last.toFixed(2), pc = D.pct == null ? '--' : (up ? '+' : '') + D.pct.toFixed(2) + '%';
  px(c, S.x, S.y, S.w, S.h, '#06100c'); const sg = typeof SIGD !== 'undefined' && SIGD.data && SIGD.data.ok !== false ? SIGD.data : null, vw = sg && sg.vwap && sg.vwap.v, poc = sg && sg.profile && sg.profile.poc;
  const extra = (vw ? 'VWAP ' + Number(vw).toFixed(2) + '  ' : '') + (poc ? 'POC ' + Number(poc).toFixed(2) : '');
  if (S.h >= 26){ text(c, 'QQQ', S.x + 3, S.y + 3, '#7cf0a0', 'left', null); text(c, pc, S.x + S.w - 3, S.y + 3, col, 'right', null);
    msBigText(c, px_, S.x + 3, S.y + 10, col, tw(px_) * 2 <= S.w - 6 ? 2 : 1); msSpark(c, s, S.x + 2, S.y + 21, S.w - 4, Math.max(3, S.h - 22 - (extra ? 8 : 2)), col, D.bars);
    if (extra) skyTicker(c, extra, S.x + 1, S.y + S.h - 7, S.w - 2, t, '#ffd166'); }
  else { msCrawl(c, 'QQQ ' + px_ + ' ' + pc + (extra ? '   ' + extra : ''), S.x + 1, S.y + 2, S.w - 2, t, 14, col); msSpark(c, s, S.x + 2, S.y + 10, S.w - 4, S.h - 12, col, D.bars); if (!D.bars.length) text(c, '--', S.x + (S.w >> 1), S.y + 10, '#9a8fae', 'center', null); }
  return col; }
function msWeather(c, S, s, t){ const night = wxNight(), k = S.w >= 56 ? 3 : 2, ok = WXS.ok && WXS.temp != null; px(c, S.x, S.y, S.w, S.h, night ? '#0a1030' : '#1f4a80');
  if (night) for (let i = 0; i < 6; i++) px(c, S.x + ((i * 17 + 5) % S.w), S.y + ((i * 7 + 2) % Math.max(1, S.h - 4)), 1, 1, (Math.floor(t * 2 + i) % 3) ? '#e8e8ff' : '#6a6a90');
  else px(c, S.x, S.y + S.h - 5, S.w, 5, '#2a5a94');
  c.save(); c.beginPath(); c.rect(S.x, S.y, S.w, S.h); c.clip(); c.translate(S.x + 3, S.y + Math.max(2, (S.h - 7 * k) >> 1)); c.scale(k, k); wxIcon(c, 0, 0, WXS.kind, night); c.restore();
  const x0 = S.x + 6 + 9 * k, rw = S.x + S.w - x0 - 2, tmp = ok ? Math.round(WXS.temp) + 'F' : '--', big = tw(tmp) * 2 <= rw && S.h >= 22;
  if (big) msBigText(c, tmp, x0, S.y + 3, '#ffe9a8', 2); else text(c, tmp, x0, S.y + 3, '#ffe9a8', 'left', null);
  const yy = S.y + (big ? 14 : 10); skyTicker(c, 'NEW YORK', x0, yy, rw, t, '#e8dcc0');
  const pct = v => Math.round(Math.min(1, v) * 100) + '%', ln = !ok ? '--' : WXS.storm ? 'STORM ' + pct(WXS.rain) : WXS.rain > .05 ? 'RAIN ' + pct(WXS.rain) : WXS.snow > .05 ? 'SNOW ' + pct(WXS.snow) : WXS.fog > .3 ? 'FOG' : 'WIND ' + Math.round(WXS.mph || 0) + ' MPH';
  if (S.h >= 20) skyTicker(c, ln, x0, yy + 7, rw, t, '#8fd0ff'); return night ? '#6a8aff' : '#4fa3ff'; }
function msNews(c, S, s, t){ const d = typeof NW !== 'undefined' ? NW.data : null, its = d ? (d.items || []).filter(nwReady).slice(-8).reverse() : [], now = Date.now() / 1000, brk = its.slice(0, 5).find(i => i.importance && now - i.ts < 3600), head = brk || its[0];
  px(c, S.x, S.y, S.w, S.h, '#0a0a14'); const hot = !!brk, blink = Math.floor(t * 2) % 2; px(c, S.x, S.y, S.w, 7, hot ? (blink ? '#d01c34' : '#8a1224') : '#1c1a34');
  text(c, hot ? 'BREAKING' : 'NEWS', S.x + 3, S.y + 1, hot ? '#fff0f0' : '#ffb627', 'left', null); if (head) text(c, nwHM(head.ts), S.x + S.w - 3, S.y + 1, hot ? '#ffd0d0' : '#8a82a0', 'right', null);
  if (!head){ text(c, 'WIRE QUIET', S.x + (S.w >> 1), S.y + (S.h >> 1) + 1, '#6a6080', 'center', null); return '#ffb627'; }
  const key = its.map(i => i.id).join(','); if (s.cache.nk !== key){ s.cache.nk = key; s.cache.crawl = its.map(i => nwHM(i.ts) + ' ' + nwLine(i)).join('   +++   ').slice(0, 420); s.cache.wr = {}; }
  const tall = S.h >= 24, cy = S.y + S.h - 7;
  if (tall){ const n = Math.floor((S.w - 5) / 4), lines = (s.cache.wr[head.id + n] = s.cache.wr[head.id + n] || nwWrap(nwLine(head), n, S.h >= 32 ? 3 : 2)); lines.forEach((l, i) => text(c, l, S.x + 3, S.y + 9 + i * 6, hot ? '#ffe0e0' : '#f4ecd8', 'left', null)); }
  msCrawl(c, s.cache.crawl, S.x + 1, tall ? cy : S.y + 10 + ((S.h - 10 - 5) >> 1), S.w - 2, t, 16, head.importance ? '#ff8a8a' : '#ffb627'); return hot ? '#ff3b4b' : '#ffb627'; }
function msPaper(c, S, s, t){ const ok = AR.init, p = ok && typeof AR.day$ === 'number' ? AR.day$ : null, col = p == null ? '#9a8fae' : p >= 0 ? '#39ff88' : '#ff4a5a', ps = p == null ? '--' : arFmt(p), pos = AR.pos ? (AR.pos.dir > 0 ? 'LONG' : 'SHORT') + ' x' + AR.pos.qty : 'FLAT', pc = !AR.pos ? '#9a8fae' : AR.pos.dir > 0 ? '#39ff88' : '#ff4a5a';
  px(c, S.x, S.y, S.w, S.h, '#0a0f1c'); text(c, 'PAPER BOT', S.x + 3, S.y + 3, '#7fa8ff', 'left', null); px(c, S.x + S.w - 5, S.y + 3, 3, 3, Math.floor(t * 2) % 2 && AR.pos ? pc : '#2a3050');
  text(c, 'TODAY', S.x + 3, S.y + 11, '#6a6a90', 'left', null); const k = tw(ps) * 2 <= S.w - 6 ? 2 : 1; msBigText(c, ps, S.x + 3, S.y + 18, col, k);
  if (S.h >= 36) text(c, 'POS ' + pos, S.x + 3, S.y + S.h - 8, pc, 'left', null); return col; }
function msDm(c, S, s, t){ const b = typeof wrFresh === 'function' ? wrFresh() : null, bias = b ? String(b.bias || 'neutral').toLowerCase() : null, word = bias === 'long' ? 'LONG' : bias === 'short' ? 'SHORT' : bias ? 'NEUTRAL' : '--', col = bias === 'long' ? '#39ff88' : bias === 'short' ? '#ff4a5a' : bias ? '#ffb627' : '#6a6080';
  px(c, S.x, S.y, S.w, S.h, '#14081c'); text(c, '2DM', S.x + 3, S.y + 3, '#ff8ad0', 'left', null); const k = tw(word) * 2 <= S.w - 8 ? 2 : 1; msBigText(c, word, S.x + (S.w >> 1) - ((tw(word) * k) >> 1), S.y + 12, col, k);
  const m = S.x + S.w - 8, fl = Math.floor(t * 2) % 2; if (bias === 'long'){ px(c, m + 2, S.y + 3 - fl, 1, 4, col); px(c, m + 1, S.y + 4 - fl, 3, 1, col); px(c, m, S.y + 5 - fl, 5, 1, col); } else if (bias === 'short'){ px(c, m + 2, S.y + 3 + fl, 1, 4, col); px(c, m + 1, S.y + 5 + fl, 3, 1, col); px(c, m, S.y + 4 + fl, 5, 1, col); }
  if (S.h >= 30) text(c, bias ? 'BIAS' : 'NO SIGNAL', S.x + 3, S.y + S.h - 8, '#8a6a9a', 'left', null); return col; }
// 14x14 ad art, 2 frames (f) - drawn on a scaled context
function msArt(c, a, f, t){ if (a === 'vend'){ px(c, 0, 0, 12, 14, INK); px(c, 1, 1, 10, 12, '#3b5bb5'); px(c, 2, 2, 8, 7, '#101830'); px(c, 3, 4, 1, 1, '#ffe28a'); px(c, 8, 4, 1, 1, '#ffe28a'); px(c, 3, 6, 1, 1, '#ffe28a'); px(c, 8, 6, 1, 1, '#ffe28a'); px(c, 4, 7, 4, f ? 2 : 1, '#ffe28a'); px(c, 3, 10, 6, 2, INK); px(c, 5, 10 + f, 2, 2, '#ff2b8a'); }
  else if (a === 'moon'){ disc(c, 6, 7, 5, '#f4ecd8'); disc(c, 8, 6, 4, '#10143a'); px(c, 9 + f, 2 - f, 2, 1, '#9ad0ff'); px(c, 10 + f, 3 - f, 1, 1, '#9ad0ff'); px(c, 9 + f, 4 - f, 2, 1, '#9ad0ff'); px(c, 2, 11, 9, 2, '#5a4a9a'); px(c, 2, 11, 9, 1, '#8a7ac8'); }
  else if (a === 'bug'){ px(c, 3, 5, 8, 7, INK); px(c, 4, 6, 6, 5, '#39c06a'); px(c, 6, 6, 1, 5, INK); px(c, 5, 3, 4, 3, INK); px(c, 6, 4, 2, 1, '#9affc0'); for (const y of [6, 8, 10]){ px(c, 2, y + f, 1, 1, INK); px(c, 11, y + 1 - f, 1, 1, INK); } px(c, 4, 2 + f, 1, 2, INK); px(c, 9, 3 - f, 1, 2, INK);
    const sc = f ? '#00e5ff' : '#0a8aa0'; px(c, 0, 1, 14, 1, sc); px(c, 0, 1, 1, 12, sc); px(c, 13, 1, 1, 12, sc); px(c, 1, 12, 12, 1, sc); }
  else if (a === 'noodle'){ px(c, 2, 8, 10, 1, '#e8dcc0'); px(c, 3, 9, 8, 2, '#d0504a'); px(c, 4, 11, 6, 1, '#d0504a'); px(c, 3, 7, 8, 1, '#ffd166'); px(c, 4 + f, 6, 5, 1, '#ffd166'); px(c, 5 - f, 5, 4, 1, '#e8b84a'); px(c, 5, 2 + f, 1, 2, '#c8c8d8'); px(c, 8, 3 - f, 1, 2, '#c8c8d8'); line(c, 12, 1, 8, 7, '#c9973a'); line(c, 13, 2, 9, 7, '#c9973a'); }
  else { const bob = Math.round(Math.sin(t * 3) * 1), w = Math.max(1, Math.round(3 + 3 * Math.abs(Math.cos(t * 1.7)))), x = 7 - w; px(c, x - 1, 2 + bob, 2 * w + 2, 11, INK); px(c, x, 3 + bob, 2 * w, 9, '#d0305a'); px(c, x, 3 + bob, 2 * w, 1, '#e8e8f0'); px(c, x, 11 + bob, 2 * w, 1, '#a0204a');
    const st = Math.round(Math.sin(t * 1.7) * (w - 1)); px(c, 7 + st, 5 + bob, 1, 5, '#ffd166'); px(c, 7 + (f ? 3 : -3), 13 - bob, 1, 1, '#9ad0ff'); } }
function msAd(c, S, s, t){ const A = MS_ADS[s.adn % MS_ADS.length], f = Math.floor(t * 2) % 2, ka = S.h >= 30 ? 2 : 1; px(c, S.x, S.y, S.w, S.h, A.bg);
  for (let i = 0; i < S.w; i += 6) px(c, S.x + i, S.y + S.h - 2, 3, 1, rgba(A.col, .25));
  c.save(); c.beginPath(); c.rect(S.x, S.y, S.w, S.h); c.clip(); c.translate(S.x + 2, S.y + Math.max(0, (S.h - 14 * ka) >> 1)); c.scale(ka, ka); msArt(c, A.art, f, t); c.restore();
  const x0 = S.x + 5 + 14 * ka, rw = S.x + S.w - x0 - 2;
  if (rw >= 30 && S.h >= 22){ skyTicker(c, A.l[0], x0, S.y + (S.h >> 1) - 6, rw, t, '#ffffff'); skyTicker(c, A.l[1] || '', x0, S.y + (S.h >> 1) + 1, rw, t + 3, A.col); }
  else msCrawl(c, A.l.join('  -  '), x0, S.y + (S.h >> 1) - 2, Math.max(6, rw), t, 14, '#ffffff'); return A.col; }
const MS_FN = {weather: msWeather, news: msNews, stocks: msStocks, ad: msAd, dm: msDm, paper: msPaper};
function msTick(s, t){ if (t < s.next) return; s.i = (s.i + 1) % s.seq.length; s.next = t + 8 + Math.random() * 4; if (s.seq.length > 1 || s.seq[0] === 'ad'){ s.tr = t + .4; if (s.seq[s.i] === 'ad') s.adn = (s.adn + 1) % MS_ADS.length; } }
function msDraw(c, t, dt){ if (VIEW !== 'city' || !G.ms || !G.ms.list.length) return; const dk = wxSun().dark;
  for (const s of G.ms.list){ msTick(s, t); const S = s.S, ch = s.seq[s.i]; c.save(); c.beginPath(); c.rect(S.x, S.y, S.w, S.h); c.clip();
    let gc = '#7fd0ff'; try { gc = MS_FN[ch](c, S, s, t) || gc; } catch(e){ px(c, S.x, S.y, S.w, S.h, '#10101a'); }
    if (t < s.tr){ const sd = Math.floor(t * 40); for (let y = 0; y < S.h; y += 2){ const h = ncH(sd * 31 + y); for (let x = 0; x < S.w; x += 8){ const v = ncH(sd * 7 + y * 13 + x); if (v > .3){ const g = Math.floor(v * 255); c.fillStyle = v > .93 ? '#ff2bd6' : v > .88 ? '#00e5ff' : 'rgb(' + g + ',' + g + ',' + g + ')'; c.fillRect(S.x + x + Math.floor(h * 4), S.y + y, 8, 2); } } } }
    else if (ncH(Math.floor(t * 6) + s.hid * 9) < .035) px(c, S.x, S.y + ncH(Math.floor(t * 6)) * S.h, S.w, 2, 'rgba(255,255,255,.35)');   // tiny glitch tear
    px(c, S.x, S.y + ((t * 9 + s.hid * 7) % (S.h + 8)) - 4, S.w, 3, 'rgba(255,255,255,.05)');   // slow roll bar
    c.drawImage(s.ov, S.x, S.y); c.restore();
    if (Math.floor(t * 1.2 + s.hid) % 2 === 0) for (const l of s.lamp) px(c, l.x, l.y, 1, 1, '#ff3b3b');
    const cx = S.x + S.w / 2, cy = S.y + S.h / 2, R = Math.max(S.w, S.h); glowAt(c, cx, cy, R * .75, gc, .13 + .1 * dk); glowAt(c, cx, cy + 4, R * 1.5, gc, .035 + .05 * dk); } }   // light on the haze in front of it
function msHit(x, y){ if (G.ms && G.ms.wire && VIEW === 'city' && inR(G.ms.wire.O, x, y)) return 'news'; const s = G.ms && G.ms.hero; if (!s || VIEW !== 'city' || !inR(s.O, x, y)) return null; const ch = s.seq[s.i]; return ch === 'news' ? 'news' : ch === 'stocks' ? 'sig' : ch === 'paper' ? 'art' : null; }
function msJump(k){ if (k === 'news') nwOpen(); else if (k === 'sig') sgdOpen(); else if (k === 'art') arOpen(); }
