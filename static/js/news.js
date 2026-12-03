// ================================================================ THE NEWS ROOM: Watchtower "Newsroom" floor (reporter cricket at a teletype, scrolling ticker, wall board of the latest 15)
// Data comes from GET /api/news (the engine fetches jin10 flash / RSS headlines, the Hub router translates the important ones).
// Information only: nothing here touches orders. Important headlines also land in the Ledger (red) and play a short teletype chime.
const NW = {data: null, seen: {}, q: [], cur: null, curT: 0, last: null, arr: {}, flashT: -99, rep: {x: 0, y: 0, dir: 2, seed: 11}, lastN: 0};
try { NW.seen = JSON.parse(localStorage.getItem('bugworks.newsseen') || '{}') || {}; } catch(e){}
const NW_RED = '#ff6b6b', NW_CJK = /[⺀-鿿＀-￯]/;
const nwReady = it => !!it.en || !NW_CJK.test(String(it.text || '')) || (Date.now() / 1000 - (it.ts || 0)) > 180;   // a brand-new Chinese headline waits ~3 min for its English line; after that it shows anyway (FLASH + tags) so the wire never goes empty when translators are out of quota
const nwHM = ts => new Date(ts * 1000).toLocaleTimeString('en-GB', {timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false});
function nwLine(it){   // the English line when we have it; the pixel font has no Chinese, so untranslated flashes show their tags instead
  let s = String(it.en || it.text || '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...');
  if (NW_CJK.test(s)) return 'FLASH' + ((it.tags || []).length ? ': ' + it.tags.slice(0, 3).join(' ') : '');
  return s.replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim(); }
function nwWrap(s, n, max){ const out = []; let cur = ''; for (const w of String(s).toUpperCase().split(' ')){ let ww = w; while (ww.length > n){ if (cur){ out.push(cur); cur = ''; } out.push(ww.slice(0, n)); ww = ww.slice(n); }
    if (!cur) cur = ww; else if ((cur + ' ' + ww).length <= n) cur += ' ' + ww; else { out.push(cur); cur = ww; } } if (cur) out.push(cur); return out.slice(0, max); }
SFX.tele = () => { [0, .06, .12].forEach(w => tone(2400, .02, {type: 'square', vol: .1, when: w})); tone(1568, .1, {type: 'triangle', vol: .2, when: .22}); tone(2093, .18, {type: 'triangle', vol: .2, when: .32}); };   // teletype chime

async function nwPoll(){
  try {
    const d = await api('/api/news'); if (!d || !d.ok) return; const first = !NW.data, now = Date.now() / 1000, fresh = []; NW.data = d;
    for (const it of d.items || []){ if (NW.seen[it.id] || !nwReady(it)) continue;
      NW.seen[it.id] = 1; if (first && now - it.ts > 600) continue; if (it.importance) fresh.push(it); }
    fresh.slice(-4).forEach(it => { NW.q.push(it); NW.arr[it.id] = performance.now() / 1000; NW.flashT = performance.now() / 1000;
      ledgerAdd({name: 'newsroom', label: 'FLASH', color: NW_RED}, nwHM(it.ts) + ' ' + nwLine(it) + (it.impact ? ' · impact ' + it.impact + (it.affects && !/^none$/i.test(it.affects) ? ' · ' + it.affects : '') : ''), 'alert', it.ts); });
    let brief = false;
    for (const k of ['am', 'pm']){ const b = (d.briefs || {})[k]; if (!b) continue; const id = 'brief-' + b.day + '-' + k; if (NW.seen[id]) continue; NW.seen[id] = 1; brief = !first;
      ledgerAdd({name: 'newsroom-brief', label: k === 'am' ? 'MORNING BRIEF' : 'CLOSE BRIEF', color: '#ffd166'}, String(b.text).replace(/^\s*[-•*]\s*/, '').replace(/\n\s*[-•*]\s*/g, ' • '), 'line', b.ts, first); }
    if (fresh.length || brief){ try { SFX.tele(); } catch(e_){} ledgerSave(); renderLedger(true); }
    const ks = Object.keys(NW.seen); if (ks.length > 500) ks.slice(0, ks.length - 400).forEach(k => delete NW.seen[k]);
    try { localStorage.setItem('bugworks.newsseen', JSON.stringify(NW.seen)); } catch(e_){}
  } catch(e){}
}

// ---- the Newsroom floor (baked into the static layer): wall, ticker frame, brief poster, teletype with its paper, the wire board
function nwGeo(e){
  const lw = Math.max(70, Math.floor(e.w * .5)), bx = e.x + lw + 6;
  return {lw, tick: {x: e.x + 3, y: e.y + 2, w: e.w - 6, h: 9}, post: {x: e.x + 4, y: e.y + 14, w: lw - 4, h: 40},
    paper: {x: e.x + 36, y: e.y + e.h - 60, w: lw - 36, h: 36}, mach: {x: e.x + 34, y: e.y + e.h - 24, w: lw - 32, h: 17},
    board: {x: bx, y: e.y + 14, w: e.x + e.w - 4 - bx, h: e.h - 19}, rep: {x: e.x + 18, y: e.y + e.h - 8}};
}
function nwStatic(c, e){
  const g = nwGeo(e); px(c, e.x, e.y, e.w, e.h, INK); px(c, e.x + 1, e.y + 1, e.w - 2, e.h - 2, '#18202c');
  for (let yy = e.y + 12; yy < e.y + e.h - 5; yy += 6){ px(c, e.x + 1, yy, e.w - 2, 1, '#141a24'); }
  for (let xx = e.x + 12; xx < e.x + e.w - 2; xx += 24) px(c, xx, e.y + 12, 1, e.h - 17, '#141a24');
  px(c, e.x + 1, e.y + e.h - 5, e.w - 2, 4, '#4a3426'); for (let xx = e.x + 1; xx < e.x + e.w - 1; xx += 7) px(c, xx, e.y + e.h - 5, 1, 4, '#2e2018');
  px(c, g.tick.x - 1, g.tick.y - 1, g.tick.w + 2, g.tick.h + 2, INK); px(c, g.tick.x, g.tick.y, g.tick.w, g.tick.h, '#0c0810');
  const p = g.post; px(c, p.x - 1, p.y - 1, p.w + 2, p.h + 2, INK); px(c, p.x, p.y, p.w, p.h, '#241b2e'); px(c, p.x, p.y, p.w, 1, '#c9973a'); px(c, p.x + 2, p.y - 1, 2, 3, '#ff6b6b'); px(c, p.x + p.w - 4, p.y - 1, 2, 3, '#ff6b6b');   // pinned poster
  const b = g.board; px(c, b.x - 1, b.y - 1, b.w + 2, b.h + 2, INK); px(c, b.x, b.y, b.w, b.h, '#0f0b16'); px(c, b.x, b.y, b.w, 1, NW_RED); text(c, 'WIRE', b.x + 3, b.y + 3, '#ffd166');
  const m = g.mach, pp = g.paper;   // teletype: paper sheet coming out of the roller, a keyed body on a little stand
  px(c, pp.x - 1, pp.y - 1, pp.w + 2, pp.h + 2, INK); px(c, pp.x, pp.y, pp.w, pp.h, '#f4ecd8'); px(c, pp.x, pp.y, pp.w, 1, '#c9c4b8');
  px(c, m.x + 3, m.y + m.h, 2, 4, INK); px(c, m.x + m.w - 5, m.y + m.h, 2, 4, INK);
  box(c, m.x, m.y, m.w, m.h, '#4a505c'); px(c, m.x + 1, m.y + 1, m.w - 2, 1, '#6a7280'); px(c, m.x - 1, m.y - 3, m.w + 2, 3, INK); px(c, m.x, m.y - 2, m.w, 1, '#c9c4b8');
  for (let r = 0; r < 2; r++) for (let xx = m.x + 3; xx < m.x + m.w - 8; xx += 3) px(c, xx, m.y + 6 + r * 4, 2, 2, r ? '#2a2f38' : '#c9c4b8');
  px(c, e.x + 4, e.y + e.h - 9, 22, 2, 'rgba(0,0,0,.3)');   // the reporter's rug
}

// ---- per frame
function nwPages(d){   // poster pages: today's briefs bullet by bullet, then the scheduled events
  const pg = [], bl = k => String((d.briefs[k] || {}).text || '').split('\n').map(s => s.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
  for (const k of ['pm', 'am']){ const l = d.briefs && d.briefs[k] ? bl(k) : []; l.forEach((s, i) => pg.push({t: (k === 'am' ? 'AM BRIEF ' : 'CLOSE BRIEF ') + (i + 1) + '/' + l.length, s})); }
  const ev = (d.events || []).map(x => x.hm + ' ' + x.name).join('  /  '); pg.push({t: 'TODAY ET', s: ev || 'NO HIGH-IMPACT EVENTS ON FILE'});
  if (!(d.briefs && (d.briefs.am || d.briefs.pm))) pg.push({t: 'BRIEFS', s: 'MORNING BRIEF 08:45 ET AND CLOSE BRIEF 16:15 ET LAND HERE'});
  return pg; }
function nwDraw(c, t, dt){
  if (VIEW === 'city' || !G.news) return; const e = G.news, g = nwGeo(e), d = NW.data || {items: [], briefs: {}, events: []}, its = (d.items || []).filter(nwReady), rep = NW.rep;
  if (!NW.cur && NW.q.length){ NW.cur = NW.q.shift(); NW.curT = t; NW.lastN = 0; }
  const cur = NW.cur, txt = cur ? nwLine(cur) : '', n = cur ? Math.floor((t - NW.curT) * 26) : 0;
  if (cur && n > txt.length + 40){ NW.last = cur; NW.cur = null; }
  else if (cur && n !== NW.lastN){ NW.lastN = n; if (n % 3 === 0 && n <= txt.length) try { SFX.tick(); } catch(e_){} }
  // ticker: newest headlines scroll across the top (important in red)
  const tk = g.tick, imgs = its.slice(-10).reverse().map(it => textImg((nwHM(it.ts) + ' ' + nwLine(it)).toUpperCase(), it.importance ? NW_RED : '#ffb627', null)), gap = 40, per = imgs.reduce((a, im) => a + im.width + gap, 0) || 1;
  c.save(); c.beginPath(); c.rect(tk.x, tk.y, tk.w, tk.h); c.clip();
  if (!imgs.length) text(c, 'NEWSROOM ON THE WIRE  +++  WAITING FOR HEADLINES', tk.x + 3, tk.y + 2, '#6a6080', 'left', null);
  for (let x0 = tk.x - ((t * 18) % per); x0 < tk.x + tk.w; x0 += per){ let x = x0; for (const im of imgs){ c.drawImage(im, Math.round(x), tk.y + 1); x += im.width + gap; } }
  c.restore();
  // poster: brief bullets / events, one page at a time
  const p = g.post, pgs = nwPages(d), pg = pgs[Math.floor(t / 7) % pgs.length], cpl = Math.max(6, Math.floor((p.w - 6 + 1) / 4));
  text(c, fit(pg.t, p.w - 6), p.x + 3, p.y + 3, '#ffd166', 'left', null); nwWrap(pg.s, cpl, 5).forEach((s, i) => text(c, s, p.x + 3, p.y + 10 + i * 6, '#e8dcc0', 'left', null));
  // wall board: the latest 15, newest first, important in red
  const b = g.board, rows = Math.max(1, Math.floor((b.h - 9) / 6)), lst = its.slice(-rows).reverse(), lbl = d.src === 'jin10' ? 'JIN10' : d.src === 'rss' ? 'RSS' : d.err ? 'OFFLINE' : '';
  if (lbl) text(c, lbl, b.x + b.w - 3, b.y + 3, d.err && !d.src ? NW_RED : '#6a6080', 'right', null);
  lst.forEach((it, i) => { const y = b.y + 9 + i * 6, col = it.importance ? NW_RED : '#b8aecb', a = NW.arr[it.id];
    if (a && t - a < 8) px(c, b.x + 1, y - 1, b.w - 2, 6, rgba(NW_RED, .22 * (1 - (t - a) / 8)));
    px(c, b.x + 3, y + 1, 2, 3, it.importance ? NW_RED : '#4a4458'); text(c, fit(nwHM(it.ts) + ' ' + nwLine(it), b.w - 12), b.x + 8, y, col, 'left', null); });
  if (!lst.length) text(c, fit('NO HEADLINES YET', b.w - 8), b.x + 4, b.y + 12, '#6a6080', 'left', null);
  // teletype paper: the headline being typed (or the last one), wrapped
  const pp = g.paper, shown = cur || NW.last || [...its].reverse().find(i => i.importance) || its[its.length - 1];
  if (shown){ const s = nwLine(shown), full = !cur || n >= s.length, lines = nwWrap(s, Math.max(4, Math.floor((pp.w - 4 + 1) / 4)), Math.max(1, Math.floor((pp.h - 10) / 6))); let left = full ? 1e9 : n;
    text(c, nwHM(shown.ts) + (shown.importance ? ' FLASH' : ' WIRE'), pp.x + 2, pp.y + 2, shown.importance ? '#c0392b' : '#5a5068', 'left', null);
    lines.forEach((l, i) => { if (left <= 0) return; text(c, l.slice(0, left), pp.x + 2, pp.y + 9 + i * 6, '#2a2233', 'left', null); left -= l.length + 1; }); }
  // teletype lamp + the reporter (press-hat cricket)
  const m = g.mach, busy = !!cur && n <= (txt.length + 4); px(c, m.x + m.w - 5, m.y + 3, 2, 2, busy ? (Math.floor(t * 8) % 2 ? NW_RED : '#7a2a2a') : '#7cf0a0'); if (busy) glowAt(c, m.x + m.w - 4, m.y + 4, 9, NW_RED, .3);
  if (!CH.lc.reporter){ const L = Object.assign(genLook('reporter', 'cricket', '#9ac05a'), {name: 'Scoop', species: 'cricket', title: 'Reporter', cloak: '#3a3f58', trim: '#ffd166', mask: 'half', maskc: '#e8dcc0', head: 'presshat', acc: 'satchel', glow: '#ffd166', tool: 'quill', body: 'std',
    personality: 'Chirps every headline the second it hits the wire.', quirk: 'Taps the teletype and chirps on a flash.'}); L._k = ['reporter', L.shell, L.cloak, L.glow, L.head, L.acc, L.body, L.mask, L.maskc, L.trim, L.tool].join('|'); CH.lc.reporter = L; }
  rep.x = g.rep.x; rep.y = g.rep.y; const hot = performance.now() / 1000 - NW.flashT < 1.4;
  drawChar(c, rep, 'reporter', t, {pose: hot ? 'alert' : busy ? 'work' : 'idle', badge: false, sc: 2});
  if (busy && cur && cur.importance) bubble(c, rep.x + 6, rep.y - 31, 'FLASH!', NW_RED);
}

// ---- city view: a small news ticker along the street in front of the Watchtower
function nwRoof(c, B, t){ return;   // removed: news now lives on its own megaboard (THE WIRE, mega.js)
  const d = NW.data; if (!d || !/watch/i.test(B.z.g)) return; const its = (d.items || []).filter(nwReady).slice(-8).reverse(); if (!its.length) return;
  const T = G.tick; if (!T || T.w < 60) return;   // the ticker has its own strip along the bottom street (city.js reserves it), clear of labels and the ledger note
  const w = Math.min(T.w, 260), x = T.x + T.w - w, y = T.y, lab = 17, hot = its.some(i => i.importance && Date.now() / 1000 - i.ts < 180);
  px(c, x - 1, y - 1, w + 2, 9, INK); px(c, x, y, w, 7, '#0c0810'); px(c, x, y, lab, 7, hot && Math.floor(t * 3) % 2 ? NW_RED : '#7a2a2a'); text(c, 'NEWS', x + 1, y + 1, '#f4ecd8', 'left', null);
  const imgs = its.map(it => textImg((nwHM(it.ts) + ' ' + nwLine(it)).toUpperCase(), it.importance ? NW_RED : '#ffb627', null)), gap = 30, per = imgs.reduce((a, im) => a + im.width + gap, 0) || 1;
  c.save(); c.beginPath(); c.rect(x + lab + 1, y, w - lab - 1, 7); c.clip();
  for (let x0 = x + lab + 1 - ((t * 14) % per); x0 < x + w; x0 += per){ let xx = x0; for (const im of imgs){ c.drawImage(im, Math.round(xx), y); xx += im.width + gap; } }
  c.restore(); if (hot) glowAt(c, x + w / 2, y + 3, w * .6, NW_RED, .1);
}

// ---- click the Newsroom floor: today's briefs, the schedule and the latest headlines in full
function nwOpen(){
  const d = NW.data || {items: [], briefs: {}, events: []}, pre = 'white-space:pre-wrap;margin:2px 0 8px;font:12px/1.45 inherit;color:#e8dcc0';
  const br = k => d.briefs && d.briefs[k] ? `<div class="dim">${k === 'am' ? 'MORNING BRIEF' : 'CLOSE BRIEF'}</div><div style="${pre}">${esc(d.briefs[k].text)}</div>` : '';
  const ev = (d.events || []).length ? (d.events || []).map(x => `${esc(x.hm)} ET · ${esc(x.name)}`).join('<br>') : 'none on file (add your own in news/events.txt)';
  const hl = (d.items || []).slice(-15).reverse().map(i => `<div style="margin:2px 0;color:${i.importance ? NW_RED : '#c9bfd8'}"><span class="dim">${nwHM(i.ts)}</span> ${esc(i.text || i.en)}${i.impact ? ` <span class="dim">· impact ${esc(i.impact)}${i.affects ? ' · ' + esc(i.affects) : ''}</span>` : ''}</div>`).join('') || '<div class="dim">no headlines yet</div>';
  $('modalbox').innerHTML = `<h3>NEWSROOM</h3><div style="max-height:62vh;overflow:auto">${br('am')}${br('pm')}<div class="dim">TODAY'S SCHEDULED EVENTS</div><div style="${pre}">${ev}</div><div class="dim">LATEST HEADLINES · ${esc(d.src || 'no source')}${d.err ? ' · ' + esc(d.err) : ''}</div>${hl}</div>
    <div class="btns"><button id="mNo">Close</button><button id="mYes" class="acc">Fetch now</button></div><div class="dim" style="margin-top:6px">information only, not investment advice</div>`;
  $('modal').classList.add('on'); $('mNo').onclick = () => $('modal').classList.remove('on');
  $('mYes').onclick = async () => { $('mYes').textContent = '…'; try { await api('/api/news/refresh', {}); await nwPoll(); } catch(e){} nwOpen(); };
}
setTimeout(() => { nwPoll(); setInterval(nwPoll, 6000); }, 1500);
