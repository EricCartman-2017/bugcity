// ================================================================ THE WARLORD (was General Antler) + the War Room (Finance Center, top floor)
// Data comes from GET /api/leader (the engine turns the paper bot's journal into calls). Paper trading only; nothing here touches orders.
const LD = {px: null, data: null, seen: {}, chk: {}, q: [], cur: null, curT: 0, parcel: null, fresh: 0, ge: {x: 0, y: 0, dir: 2, seed: 5}};
const LD_COL = {long: '#7cf0a0', short: '#ff6b6b', flat: '#c9bfd8'};
const ldMoney = v => (v >= 0 ? '+$' : '-$') + (Math.abs(v) >= 100 ? Math.abs(Math.round(v)) : Math.abs(v).toFixed(2).replace(/\.00$/, ''));
const ldTxt = m => String(m.flavor || m.text || '');
const ldNews = m => m.news ? ' | NEWS: ' + m.news : '';   // fresh high-impact headline at the time of the call (set by the engine)

async function ldPrice(){   // real last price of QQQ from the same endpoint as the Arena (read-only; null = no data, never a fake number)
  try { const b = await api('/api/bars?symbol=QQQ&interval=1m&range=1d'); LD.px = b && b.ok && b.last > 0 ? {last: +b.last, src: String(b.source || ''), t: Date.now()} : null; } catch(e){ if (LD.px && Date.now() - LD.px.t > 120000) LD.px = null; } }
async function ldPoll(){
  await ldPrice();
  try {
    const d = await api('/api/leader'); if (!d || !d.ok) return;
    const first = !LD.data; LD.data = d;
    const fresh = (d.messages || []).filter(m => !LD.seen[m.id]); fresh.forEach(m => { LD.seen[m.id] = 1; });
    (d.messages || []).filter(m => m.wire && m.wire.v && !LD.chk['w' + m.id]).forEach(m => { LD.chk['w' + m.id] = 1;   // Checker: AGREES WITH 二代目 / CONFLICTS: rule + reason
      if (!first){ ledgerAdd({name: 'checker', label: 'CHECKER', color: m.wire.v === 'AGREES' ? '#e0a82e' : '#ff9f1c'}, (m.wire.v === 'AGREES' ? 'AGREES WITH NIDAIME' : 'CONFLICTS: ' + m.wire.r) + ' (' + (m.time || '') + ' call)', m.wire.v === 'AGREES' ? 'line' : 'alert', Date.now() / 1000); ledgerSave(); renderLedger(true); } });
    const stamped = (d.messages || []).filter(m => m.check && !LD.chk[m.id]); stamped.forEach(m => { LD.chk[m.id] = 1;   // the Checker's OK / CAUTION stamp arrives a little after the call
      if (!first){ ledgerAdd({name: 'checker', label: 'CHECKER', color: m.check.v === 'OK' ? '#7cf0a0' : '#ff9f1c'}, m.check.v + ' · ' + m.check.r + ' (' + (m.time || '') + ' call)', m.check.v === 'OK' ? 'line' : 'alert', Date.now() / 1000); ledgerSave(); renderLedger(true); } });
    if (first || !fresh.length) return;   // messages from before the page opened are not shouted again
    fresh.slice(-3).forEach(m => { LD.q.push(m); ledgerAdd({name: 'leader', label: 'WARLORD', color: '#ffd166'}, ldTxt(m) + ldNews(m), 'line', m.ts); });
    LD.fresh = performance.now() / 1000; ledgerSave(); renderLedger(true);
  } catch(e){}
}

// ---- the War Room floor (baked into the static layer): brick wall, banner, wood floor, screens for the feed and the P&L
function ldGeo(e){
  const fx = e.x + 62, fw = Math.max(54, Math.floor((e.w - 62 - 14) * .44)), rx = fx + fw + 6;
  return {tick: {x: e.x + 3, y: e.y + 2, w: e.w - 6, h: 9}, feed: {x: fx, y: e.y + 14, w: fw, h: e.h - 19}, right: {x: rx, y: e.y + 14, w: e.x + e.w - 4 - rx, h: e.h - 19},
    pod: {x: e.x + 22, y: e.y + e.h - 18}, crate: {x: e.x + 48, y: e.y + e.h - 13}};
}
function ldStatic(c, e){
  const g = ldGeo(e); px(c, e.x, e.y, e.w, e.h, INK); px(c, e.x + 1, e.y + 1, e.w - 2, e.h - 2, '#241524');
  for (let yy = e.y + 12, r = 0; yy < e.y + e.h - 5; yy += 5, r++){ px(c, e.x + 1, yy, e.w - 2, 1, '#1a0f1a'); for (let xx = e.x + 1 + (r & 1) * 6; xx < e.x + e.w - 1; xx += 12) px(c, xx, yy, 1, 5, '#1a0f1a'); }
  px(c, e.x + 1, e.y + e.h - 5, e.w - 2, 4, '#4a3426'); for (let xx = e.x + 1; xx < e.x + e.w - 1; xx += 7) px(c, xx, e.y + e.h - 5, 1, 4, '#2e2018');
  px(c, g.tick.x - 1, g.tick.y - 1, g.tick.w + 2, g.tick.h + 2, INK); px(c, g.tick.x, g.tick.y, g.tick.w, g.tick.h, '#0c0810');
  const bx = e.x + 8; px(c, bx - 1, e.y + 12, 28, 26, INK); px(c, bx, e.y + 13, 26, 23, '#8a1f2c'); px(c, bx, e.y + 13, 26, 2, '#ffd166'); px(c, bx, e.y + 34, 26, 2, '#ffd166');   // banner behind the podium
  px(c, bx + 8, e.y + 36, 10, 2, INK); px(c, bx + 10, e.y + 38, 6, 2, INK); px(c, bx + 12, e.y + 40, 2, 1, INK);
  [[12, 20, 2, 7], [10, 23, 6, 2], [11, 21, 4, 4]].forEach(([a, b, w, h]) => px(c, bx + a, e.y + b - 2, w, h, '#ffd166'));   // gold star
  for (const [r, lab] of [[g.feed, 'CALLS'], [g.right, 'P&L']]){ px(c, r.x - 1, r.y - 1, r.w + 2, r.h + 2, INK); px(c, r.x, r.y, r.w, r.h, '#0f0b16'); px(c, r.x, r.y, r.w, 1, '#c9973a'); text(c, lab, r.x + 3, r.y + 3, '#9a8fae'); }
  box(c, g.crate.x - 5, g.crate.y - 4, 11, 9, '#6b4a2a'); px(c, g.crate.x - 3, g.crate.y - 2, 7, 3, '#f4ecd8'); px(c, g.crate.x, g.crate.y - 2, 1, 3, '#c0461a');   // the Ledger crate
}

// ---- the general's shift: weekdays 9:00-16:30 New York time
function ldOnDuty(){ const p = {}; new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false}).formatToParts(new Date()).forEach(x => p[x.type] = x.value);
  const m = (+p.hour % 24) * 60 + +p.minute; return p.weekday !== 'Sat' && p.weekday !== 'Sun' && m >= 540 && m < 990; }
function ldDoor(c, e, open){ const x = e.x + 1, h = 22, y = e.y + e.h - 5 - h;   // side door on the left wall
  px(c, x, y - 1, 9, h + 1, INK); px(c, x + 1, y, 7, h, open ? '#0b0810' : '#5a3a22'); if (!open){ px(c, x + 1, y, 7, 1, '#8a6a40'); px(c, x + 6, y + 11, 1, 2, '#ffd166'); } else glowAt(c, x + 4, y + h / 2, 10, '#ffd98a', .12); }

// ---- per frame: ticker, feed, P&L numbers, equity bars, the general and his podium
function ldBars(c, r, d){   // equity sparkline: last 30 days + today, thin strip at the bottom of the money screen
  const days = ((d.pnl || {}).days || []).filter(x => x.d !== d.today).slice(-30), today = (d.pnl || {}).today || [], vals = days.map(x => x.day).concat(today.length ? [today[today.length - 1].pnl] : []);
  const x0 = r.x + 3, w = r.w - 6, mid = r.y + r.h - 5, half = 3; px(c, x0, mid, w, 1, '#2a2436');
  if (!vals.length) return;
  const slots = Math.max(4, Math.floor(w / 3)), vv = vals.slice(-slots), mx = Math.max(1, ...vv.map(v => Math.abs(v || 0)));
  vv.forEach((v, i) => { if (!v) return; const h = Math.max(1, Math.round(half * Math.abs(v) / mx)), last = i === vv.length - 1 && today.length;
    px(c, x0 + w - (vv.length - i) * 3 + 1, v > 0 ? mid - h : mid + 1, 2, h, last ? '#ffd166' : v > 0 ? '#7cf0a0' : '#ff6b6b'); });
}
function ldDraw(c, t, dt){
  const e = G.war; if (!e) return; const g = ldGeo(e), d = LD.data, ms = d ? d.messages || [] : [], st = d ? d.stats || {} : {}, ge = LD.ge;
  sgdMonitor(c, e, t);   // the SIGNAL DECK wall monitor (signals.js); click opens the deck
  if (!LD.cur && LD.q.length){ LD.cur = LD.q.shift(); LD.curT = t; LD.parcel = null; try { SFX.chime(); } catch(e_){} }
  if (LD.cur && t - LD.curT > 4.5) LD.cur = null;
  // ticker banner: the newest calls scroll across the top of the room
  const cl = d ? d.calls || [] : [], tk = g.tick, msg = cl.slice(-3).reverse().map(m => m.text).join('  +++  ') || (d && d.live) || 'THE WARLORD IS WATCHING THE PAPER BOT', im = textImg(msg.toUpperCase(), '#ffb627', null), gap = 60, per = im.width + gap;
  c.save(); c.beginPath(); c.rect(tk.x, tk.y, tk.w, tk.h); c.clip(); for (let x = tk.x - ((t * 16) % per); x < tk.x + tk.w; x += per) c.drawImage(im, Math.round(x), tk.y + 1); c.restore();
  // feed: last 20 calls, newest on top; scrolls slowly when there are more than fit
  const f = g.feed, rows = Math.max(1, Math.floor((f.h - 11) / 6)), lst = cl.slice().reverse(); let off = 0;
  if (lst.length > rows){ const since = t - LD.fresh; off = since < 8 ? 0 : Math.floor((since - 8) / 3) % (lst.length - rows + 1); }
  text(c, lst.length + '/20', f.x + f.w - 3, f.y + 3, '#6a6080', 'right');
  lst.slice(off, off + rows).forEach((m, i) => { const y = f.y + 10 + i * 6, col = LD_COL[m.bias] || LD_COL.flat; px(c, f.x + 3, y + 1, 2, 3, col);
    text(c, fit(m.text.toUpperCase(), f.w - 12), f.x + 8, y, m.pend ? '#ffb627' : i === 0 && off === 0 ? '#f4ecd8' : '#b8aecb', 'left', null); });
  if (!lst.length) text(c, fit(((d && d.live) || 'WAITING FOR THE PAPER BOT').toUpperCase(), f.w - 8), f.x + 4, f.y + 12, '#ffb627', 'left', null);
  // MONEY SCREEN: bot status tag · today's P&L big · W/L + all-time · position or risk left · sparkline
  const r = g.right, pv = st.today_pnl || 0, col = pv > 0 ? '#7cf0a0' : pv < 0 ? '#ff6b6b' : '#c9bfd8', S = (d && d.status) || {};
  const ageMin = S.time ? (Date.now() - Date.parse(S.time)) / 60000 : 1e9, live = ageMin < 5;
  const tag = !d ? ['...', '#6a6080'] : S.done ? ['DONE', '#ff6b6b'] : S.bias === 'long' ? ['IN CALL', '#7cf0a0'] : S.bias === 'short' ? ['IN PUT', '#ff6b6b'] : live ? ['BOT ON', '#7cf0a0'] : ['BOT OFF', '#6a6080'];
  if (live && Math.floor(t * 2) % 2) px(c, r.x + r.w - 5 - tag[0].length * 4 - 4, r.y + 4, 2, 2, tag[1]);   // blinking live dot
  text(c, tag[0], r.x + r.w - 3, r.y + 3, tag[1], 'right', null);
  const big = textImg(ldMoney(pv).toUpperCase(), col, null), k = big.width * 2 <= r.w - 6 ? 2 : 1;
  c.drawImage(big, Math.round(r.x + 3), Math.round(r.y + 10), big.width * k, big.height * k);
  if (big.width * k + 26 <= r.w - 6) text(c, 'TODAY', r.x + r.w - 3, r.y + 13, '#6a6080', 'right', null);
  px(c, r.x + 3, r.y + 24, r.w - 6, 1, '#2a2436');
  text(c, `W${st.today_wins || 0} L${st.today_losses || 0}`, r.x + 3, r.y + 27, '#f4ecd8', 'left', null);
  text(c, 'ALL ' + ldMoney(st.total_pnl || 0), r.x + r.w - 3, r.y + 27, (st.total_pnl || 0) >= 0 ? '#7cf0a0' : '#ff6b6b', 'right', null);
  const risk = S.bias === 'long' || S.bias === 'short' ? fit((S.price ? '@' + (+S.price).toFixed(2) : '') + (S.stop ? ' STOP ' + (+S.stop).toFixed(2) : ''), r.w - 6)
             : fit(`LOSSES ${S.losses || 0}/3  CAP -$250`, r.w - 6);
  text(c, risk, r.x + 3, r.y + 33, '#9a8fae', 'left', null);
  if (d) ldBars(c, r, d);
  // the general behind his podium (the podium front is drawn last so it hides his legs)
  const shout = !!LD.cur, bias = d && d.status ? d.status.bias : 'flat', duty = ldOnDuty() || shout;   // off duty outside 9:00-16:30 ET weekdays (back early for a call)
  if (LD.away == null) LD.away = !duty;   // first frame: no walk, just put him where he belongs
  if (!duty && !LD.away && LD.walk == null) LD.walk = {t0: t, out: true};
  if (duty && LD.away && LD.walk == null){ LD.walk = {t0: t, out: false}; LD.away = false; }
  const door = {x: e.x + 4, y: g.pod.y}, W = LD.walk, wu = W ? Math.min(1, (t - W.t0) / (W.out ? 3.6 : 2.4)) : 0;
  ldDoor(c, e, W ? (wu < .85 || !W.out ? 1 : 0) : 0);
  if (W && wu >= 1){ if (W.out) LD.away = true; LD.walk = null; }
  if (LD.walk){ const k = LD.walk.out ? wu : 1 - wu, gx = Math.round(g.pod.x + (door.x - g.pod.x) * Math.min(1, k * 1.15)); ge.x = gx; ge.y = g.pod.y; ge.dir = LD.walk.out ? 3 : 1;   // walks between the podium and the side door
    c.save(); c.globalAlpha = k > .87 ? Math.max(0, (1 - k) / .13) : 1; drawChar(c, ge, 'leader', t, {pose: 'walk', badge: false, sc: 2}); c.restore();
    if (LD.walk.out && wu < .55) bubble(c, ge.x, ge.y - 31, 'GOOD NIGHT. BACK 9:30.', '#9ab0ff'); if (!LD.walk.out && wu > .6) bubble(c, ge.x, ge.y - 31, 'MORNING. LET\'S GO.', '#ffd166'); }
  else if (!LD.away){ ge.x = g.pod.x; ge.y = g.pod.y; ge.dir = 2; drawChar(c, ge, 'leader', t, {pose: shout ? 'work' : 'idle', badge: false, sc: 2}); }
  ge.x = g.pod.x; ge.y = g.pod.y;
  px(c, ge.x - 13, ge.y + 5, 27, 9, INK); px(c, ge.x - 12, ge.y + 6, 25, 8, '#5a3a22'); px(c, ge.x - 12, ge.y + 6, 25, 1, '#8a6a40'); px(c, ge.x - 4, ge.y + 8, 9, 3, '#c9973a');
  px(c, ge.x - 1, ge.y + 9, 3, 1, LD_COL[bias] || LD_COL.flat);
  if (LD.away && !LD.walk){ const sy = ge.y - 4 + (Math.floor(t * .7) % 2); px(c, ge.x - 12, sy - 1, 25, 9, INK); px(c, ge.x - 11, sy, 23, 7, '#f4ecd8'); text(c, 'OFF DUTY', ge.x, sy + 1, '#8a1f2c', 'center', null);   // sign on the podium
    text(c, 'BACK 9:30', ge.x, ge.y + 16, '#6a6080', 'center', null); px(c, ge.x + 6, ge.y + 2, 5, 3, INK); px(c, ge.x + 7, ge.y + 3, 3, 1, '#c9973a'); }   // + his megaphone left on the podium
  if (LD.cur){ bubble(c, ge.x, ge.y - 31, ldTxt(LD.cur), LD_COL[LD.cur.bias] || '#ffd166'); if (LD.cur.news) bubble(c, ge.x, ge.y - 43, 'NEWS: ' + LD.cur.news, '#ff6b6b');
    if (!LD.parcel && t - LD.curT > .9) LD.parcel = {t0: t, x0: ge.x + 12, y0: ge.y - 12, x1: g.crate.x, y1: g.crate.y - 4}; }
  const p = LD.parcel; if (p){ const k = Math.min(1, (t - p.t0) / 1.1); if (k >= 1){ LD.parcel = null; try { SFX.click(); } catch(e_){} for (let i = 0; i < 5; i++) CH.parts.push({x: p.x1, y: p.y1, vx: (Math.random() - .5) * 20, vy: -8 - Math.random() * 10, l: .7, l0: .7, col: '#ffd166'}); }
    else chCarry(c, p.x0 + (p.x1 - p.x0) * k, p.y0 + (p.y1 - p.y0) * k - Math.sin(k * Math.PI) * 14, 'letter'); }
}

// ---- city view: a little rooftop P&L sign on the Finance Center (green = up, red = down)
function ldRoof(c, B, t){
  const d = LD.data; if (!d || !/financ/i.test(B.z.g)) return; const v = (d.stats || {}).today_pnl || 0, s = ldMoney(v).toUpperCase(), col = v > 0 ? '#7cf0a0' : v < 0 ? '#ff6b6b' : '#c9bfd8', w = tw(s) + 6, x = B.bx + 4, y = B.by - 9;
  px(c, x + 2, y + 8, 1, 4, INK); px(c, x + w - 3, y + 8, 1, 4, INK); box(c, x, y, w, 9, '#17111f'); px(c, x + 1, y + 1, w - 2, 1, col);
  text(c, s, x + 3, y + 3, col, 'left', null); if (v && Math.floor(t * 2) % 2) glowAt(c, x + w / 2, y + 4, w, col, .16);
}
