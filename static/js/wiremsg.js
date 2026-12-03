// ================================================================ MESSENGER BUG: every analysed 二代目 message is carried room to room (visual only, never in the city view)
// Wire Room (moth tears a slip, ant courier runs out) -> War Room (the Leader reads it, 4 s bubble) -> Trading Desk (Ledgerling reacts to what the paper bot DID within 20 s) -> Coach Room (copy on the desk, P/T/S).
// O and M messages stop at the Leader. Each room plays its own part on the wall clock (T = seconds since the trip began), so it is in the right place whichever building you look at.
// Read-only: the only call is GET /api/wire/react (reads the paper journal). Nothing here touches orders, the Ledger, the Inbox, toasts or banners. wmSync is fed by wrPoll (wire.js).
const WM = {trips: [], skew: 0, hits: []};
const WM_SLIP = {T: '#e03a3a', S: '#ff9f1c', P: '#5aa9ff', R: '#b06cff', O: '#8a8498', M: '#8a8498'};
const WM_LEN = 31, WM_ROUTE = [['Wire Room (leaving by the door)', 5.5], ['Finance Center War Room (the Warlord reads it)', 12.9], ['Trading Desk (Ledgerling, paper bot)', 24], ['Coach Room (copy on the desk)', 30.5]];
const wmNow = () => Date.now() / 1000 + WM.skew;
const wmGoes = tr => tr.type !== 'O' && tr.type !== 'M';
const wmCoach = tr => tr.type === 'P' || tr.type === 'T' || tr.type === 'S';
const wmLerp = (T, a, b, p, q) => p + (q - p) * Math.max(0, Math.min(1, (T - a) / (b - a)));
const wmRoom = n => G.rooms && G.rooms.find(r => r.st && r.st.bot && r.st.bot.name === n);
function wmSync(d){   // new analysed messages become trips: one starts per 2 s, at most 3 under way at once
  if (d.now) WM.skew = d.now - Date.now() / 1000; const now = wmNow();
  const cand = (d.msgs || []).filter(m => m.an && !m.an.failed && m.an_at && now - m.an_at < WM_LEN + 14 && !WM.trips.some(x => x.id === m.id)).sort((a, b) => a.an_at - b.an_at);
  for (const m of cand){ let t0 = now - m.an_at < 7 ? now : m.an_at; const last = WM.trips.length ? WM.trips[WM.trips.length - 1].t0 : -1e9; t0 = Math.max(t0, last + 2);
    for (let g = 0; g < 9; g++){ const act = WM.trips.filter(x => x.t0 <= t0 && t0 < x.t0 + WM_LEN); if (act.length < 3) break; t0 = Math.min(...act.map(x => x.t0 + WM_LEN)); }
    WM.trips.push({id: m.id, t0, an_at: m.an_at, type: m.an.type, bias: m.an.bias || 'neutral', en: wrLine(m.an.en), zh: String(m.text || ''), ts: m.ts, react: null, fet: 0, e: {x: 0, y: 0, dir: 1, seed: 24 + WM.trips.length % 9, phase: 0}}); }
  WM.trips = WM.trips.filter(x => now < x.t0 + 50);
}
function wmSlip(c, x, y, col){ px(c, x - 1, y - 1, 7, 5, INK); px(c, x, y, 5, 3, '#f4ecd8'); px(c, x, y, 5, 1, col); }
function wmMsgr(c, t, tr, x, y, dir, run, sc, slip){   // the ant courier: satchel on his back, the slip (coloured by type) in his hand
  const e = tr.e, s = sc / 2, bk = dir === 3 ? 1 : -1; e.x = x; e.y = y; e.dir = dir; e.phase = Math.abs(x);
  drawChar(c, e, 'wiremsg', t, {pose: run ? 'walk' : 'idle', badge: false, sc, q: false}); const X = Math.round(x), Y = Math.round(y);
  px(c, X + bk * Math.round(6 * s) - 2, Y - Math.round(9 * s), 5, 5, INK); px(c, X + bk * Math.round(6 * s) - 1, Y - Math.round(9 * s) + 1, 3, 3, '#8a5a2a'); px(c, X + bk * Math.round(6 * s) - 1, Y - Math.round(9 * s) + 1, 3, 1, '#b8844a');
  if (slip) wmSlip(c, X + (dir === 3 ? -1 : 1) * Math.round(7 * s) - 2, Y - Math.round(12 * s), WM_SLIP[tr.type] || '#8a8498');
  WM.hits.push({x: X, y: Y, tr});
}
function wmSay(c, x, y, tr){   // '二代目: LONG - short english' (the three Chinese characters are canvas text, the rest the pixel font)
  const rest = fit(String(tr.bias || 'neutral').toUpperCase() + ' - ' + tr.en, 96), w = 25 + tw(rest) + 6, bx = Math.round(Math.min(Math.max(x - w / 2, 2), G.W - w - 2)), by = Math.round(y - 19), col = WR_BIAS[tr.bias] || '#ffd166';
  px(c, bx, by, w, 10, INK); px(c, bx + 1, by + 1, w - 2, 8, '#17111f'); px(c, bx + 1, by + 1, w - 2, 1, col); px(c, x - 1, by + 10, 3, 1, INK); px(c, x, by + 11, 1, 1, INK);
  wrCJK(c, '二代目', bx + 3, by + 2, 22, '#ffd166'); text(c, ':', bx + 24, by + 3, '#ffd166', 'left', null); text(c, rest, bx + 28, by + 3, '#f4ecd8', 'left', null);
}
function wmWire(c, t, tr, T){
  if (!G.wire || T > 4.7) return; const g = wrGeo(G.wire), sx = g.op.x + 14, col = WM_SLIP[tr.type] || '#8a8498';
  if (T < .9){ const k = T / .9; wmMsgr(c, t, tr, sx, g.exit.y, 3, false, 2, false); wmSlip(c, Math.round(g.op.x + 8 + (sx - g.op.x - 6) * k), Math.round(g.op.y - 16 - 5 * Math.sin(k * Math.PI)), col);
    if (T < .3) for (let i = 0; i < 2; i++) px(c, g.op.x + 10 + i * 3, g.op.y - 18 + Math.floor(T * 20) + i, 1, 1, '#f4ecd8'); }   // two bits of torn paper
  else wmMsgr(c, t, tr, wmLerp(T, .9, 4.6, sx, g.exit.x), g.exit.y, 1, true, 2, true);
}
function wmWar(c, t, tr, T){
  if (!G.war || T < 5.5 || T > 12.9) return; const e = G.war, g = ldGeo(e), gx = g.pod.x, gy = g.pod.y, tx = gx + 22, y = e.y + e.h - 12, lx = e.x + 3, col = WM_SLIP[tr.type] || '#8a8498';
  if (T < 8) wmMsgr(c, t, tr, wmLerp(T, 5.5, 8, lx, tx), y, 1, true, 2, true);
  else if (T < 9.4){ wmMsgr(c, t, tr, tx, y, 3, false, 2, T < 8.8);
    if (T < 8.8){ const k = (T - 8) / .8; wmSlip(c, Math.round(tx - 3 + (gx + 8 - tx + 3) * k), Math.round(y - 22 + (gy - 18 - y + 22) * k - 5 * Math.sin(k * Math.PI)), col); } }
  else if (T < 11.9) wmMsgr(c, t, tr, wmLerp(T, 9.4, 11.9, tx, lx), y, 3, true, 2, false);
  if (T >= 8.8 && T < 12.8){ wmSlip(c, gx + 8, gy - 18, col); wmSay(c, gx, gy - 31 - (LD.cur ? 12 : 0), tr); }
}
function wmDesk(c, t, tr, T){
  const rm = wmRoom('paperbot'); if (!wmGoes(tr) || !rm || !rm.st.bug || T < 17.5 || T > 28) return; const b = rm.st.bug, lane = rm.y + rm.h - 6, lx = rm.x + 3, tx = Math.max(rm.x + 8, b.x - 13), col = WM_SLIP[tr.type] || '#8a8498', sc = 1.5;
  if (T < 20) wmMsgr(c, t, tr, wmLerp(T, 17.5, 20, lx, tx), wmLerp(T, 17.5, 20, lane, b.y), 1, true, sc, true);
  else if (T < 21.3){ wmMsgr(c, t, tr, tx, b.y, 1, false, sc, T < 20.5);
    if (T >= 20.5){ const k = (T - 20.5) / .8; wmSlip(c, Math.round(tx + 5 + (b.x - tx - 4) * k), Math.round(b.y - 14 - 4 * Math.sin(k * Math.PI)), col); } }
  else if (T < 21.8) wmMsgr(c, t, tr, tx, b.y, 1, false, sc, false);
  else if (T < 24) wmMsgr(c, t, tr, wmLerp(T, 21.8, 24, tx, lx), wmLerp(T, 21.8, 24, b.y, lane), 3, true, sc, false);
  if (T >= 21.3 && T < 27.3) wmReact(c, t, tr, b, T - 21.3);
}
function wmReact(c, t, tr, b, k){   // Ledgerling reacts to what the paper bot really did (react = the journal 20 s after the message)
  const r = tr.react, X = Math.round(b.x), Y = Math.round(b.y);
  if (!r){ text(c, '...', X, Y - 24, '#9a8fae'); return; }
  if (r.kind === 'trade'){ const up = r.side !== 'put', fc = up ? '#7cf0a0' : '#ff6b6b', wv = Math.floor(t * 4) % 2; if (k < 2.2) b.happy = Math.max(b.happy || 0, t + .3);
    px(c, X + 9, Y - 26, 1, 15, INK); px(c, X + 10, Y - 26 + wv, 7, 5, INK); px(c, X + 10, Y - 25 + wv, 6, 3, fc); bubble(c, X, Y - 8, up ? 'BUY CALL' : 'BUY PUT', fc); }
  else if (r.kind === 'close'){ if (k < 2.2) b.happy = Math.max(b.happy || 0, t + .3);
    for (let i = 0; i < 3; i++) chCarry(c, X - 8 + i * 8, Y - 14 - ((k * 12 + i * 7) % 18), 'coin');
    bubble(c, X, Y - 8, 'CLOSED' + (r.pnl != null ? ' ' + (r.pnl >= 0 ? '+$' : '-$') + Math.abs(r.pnl) : ''), r.pnl != null && r.pnl < 0 ? '#ff6b6b' : '#ffd166'); }
  else if (r.kind === 'skip'){ const sh = Math.floor(t * 10) % 2 ? 1 : -1; px(c, X + sh * 9, Y - 15, 2, 1, '#c9bfd8'); px(c, X + sh * 11, Y - 13, 1, 1, '#c9bfd8'); px(c, X - sh * 9, Y - 15, 1, 1, '#6a6080');   // head-shake marks
    bubble(c, X, Y - 8, 'SKIP: ' + wrLine(r.why || 'no trade'), '#ff9f1c'); }
  else bubble(c, X, Y - 8, 'NOTED: ' + String(tr.bias || 'neutral').toUpperCase(), WR_BIAS[tr.bias] || '#8a8498');
}
function wmCoachRoom(c, t, tr, T){
  const rm = wmRoom('coach'); if (!wmCoach(tr) || !rm || T < 24.5 || T > 45) return; const lane = rm.y + rm.h - 6, lx = rm.x + 3, dx = rm.x + rm.w - 20, dy = rm.y + rm.h - 12, mx = dx - 15, my = dy + 3, col = WM_SLIP[tr.type] || '#8a8498', sc = 1.5;
  px(c, dx - 9, dy - 4, 18, 8, INK); px(c, dx - 8, dy - 3, 16, 5, '#6b4a2a'); px(c, dx - 8, dy - 3, 16, 1, '#8a6a40'); px(c, dx - 8, dy + 4, 2, 3, INK); px(c, dx + 6, dy + 4, 2, 3, INK);   // the Coach's little desk
  if (T >= 27.8) wmSlip(c, dx - 2, dy - 6, col);
  if (T < 27) wmMsgr(c, t, tr, wmLerp(T, 24.5, 27, lx, mx), wmLerp(T, 24.5, 27, lane, my), 1, true, sc, true);
  else if (T < 28.3){ wmMsgr(c, t, tr, mx, my, 1, false, sc, T < 27); if (T < 27.8){ const k = (T - 27) / .8; wmSlip(c, Math.round(mx + 6 + (dx - 2 - mx - 6) * k), Math.round(my - 10 + (dy - 6 - my + 10) * k - 4 * Math.sin(k * Math.PI)), col); } }
  else if (T < 30.5) wmMsgr(c, t, tr, wmLerp(T, 28.3, 30.5, mx, lx), wmLerp(T, 28.3, 30.5, my, lane), 3, true, sc, false);
}
function wmDraw(c, t){   // called once per frame from the building draw in main.js (never runs in the city view)
  WM.hits = []; WM.hf = performance.now(); if (VIEW === 'city' || !WM.trips.length) return; wrLook(); const now = wmNow();
  for (const tr of WM.trips){ const T = now - tr.t0; if (T < 0 || T > 45) continue;
    if (T >= 20.3 && !tr.fet && wmGoes(tr)){ tr.fet = 1; api('/api/wire/react?since=' + tr.an_at).then(r => { tr.react = r && r.ok ? r : {kind: 'noted'}; }).catch(() => { tr.react = {kind: 'noted'}; }); }
    wmWire(c, t, tr, T); wmWar(c, t, tr, T); wmDesk(c, t, tr, T); wmCoachRoom(c, t, tr, T); }
}
function wmHit(x, y){ if (VIEW === 'city' || performance.now() - (WM.hf || 0) > 250) return null; for (let i = WM.hits.length - 1; i >= 0; i--){ const h = WM.hits[i]; if (Math.abs(x - h.x) <= 9 && y >= h.y - 26 && y <= h.y + 8) return h.tr; } return null; }
function wmOpen(tr){   // click the messenger: the message in Chinese + English and where it is going
  const T = wmNow() - tr.t0, stops = WM_ROUTE.filter((s, i) => i < 2 || (i === 2 ? wmGoes(tr) : wmCoach(tr))), cur = stops.findIndex(s => T < s[1]), ty = tr.type, col = WM_SLIP[ty] || '#8a8498';
  const route = stops.map((s, i) => `<div style="margin:2px 0;color:${i === cur ? '#ffd166' : i < cur || cur < 0 ? '#6a6080' : '#c9bfd8'}">${i < cur || cur < 0 ? '✓' : i === cur ? '▶' : '·'} ${esc(s[0])}${i === cur ? ' <b>(now)</b>' : ''}</div>`).join('');
  $('modalbox').innerHTML = `<h3>MESSENGER <span class="dim">二代目 · ${esc(wrHM(tr.ts))}</span></h3><div style="max-height:56vh;overflow:auto">
    <div style="margin:5px 0;padding:4px 6px;border-left:3px solid ${col};background:#ffffff08"><b style="color:${col}">${esc(ty)}</b> <span style="color:${WR_BIAS[tr.bias] || '#8a8498'}">${esc(String(tr.bias).toUpperCase())}</span>
      <div style="font-size:12px;color:#9a8fae">${esc(tr.zh)}</div><div style="color:#f4ecd8">${esc(tr.en)}</div></div>
    <div class="dim">WHERE IT IS GOING${wmGoes(tr) ? '' : ' (O / M messages stop at the Warlord)'}</div>${route}</div>
    <div class="btns"><button id="mNo">Close</button></div>`;
  $('modal').classList.add('on'); $('mNo').onclick = () => $('modal').classList.remove('on');
}
