// ================================================================ THE LEADER WIRE: Watchtower "Wire Room" floor (radio-operator moth, reel + lamp, wall board of 二代目's last messages, bias tiles, paste box)
// Data comes from GET /api/wire (the engine ingests messages the owner pastes / drops in leader/inbox/, translates + classifies them, writes leader/wire_bias.json).
// Discord is read by the engine's own hidden Chrome (Discord Eye). Advisory only: nothing here touches orders, and nothing from the wire appears outside this room.
const WR = {data: null, seen: {}, cls: {}, first: true, flashT: -99, msgr: null, op: {x: 0, y: 0, dir: 2, seed: 23}, mg: {x: 0, y: 0, dir: 1, seed: 24, phase: 0}};
const WR_BADGE = {T: '#ff6b6b', S: '#ff9f1c', P: '#5aa9ff', R: '#b06cff', O: '#8a8498', M: '#5a5468'}, WR_BIAS = {long: '#7cf0a0', short: '#ff6b6b', neutral: '#8a8498'}, WR_GOLD = '#e0a82e';
const wrNow = () => performance.now() / 1000;
const wrHM = ts => new Date(ts * 1000).toLocaleTimeString('en-GB', {timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false});
const wrLine = s => String(s || '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim();   // the pixel font is ASCII only
const wrFresh = () => { const b = WR.data && WR.data.bias; return b && b.fresh && b.active ? b : null; };
function wrLedges(){ const b = wrFresh(); return b ? (b.levels || []).filter(l => l.qqq).map(l => ({p: +l.qqq, kind: String(l.kind || 'level').toUpperCase().slice(0, 4), sym: l.sym, orig: l.orig})) : []; }
function wrBanner(c, x, y, align){   // small bias banner for the Signal Deck / Arena
  const b = wrFresh(); if (!b) return; const s = 'NIDAIME ' + String(b.bias || 'neutral').toUpperCase(), col = WR_BIAS[b.bias] || WR_BIAS.neutral, w = tw(s) + 6, x0 = align === 'right' ? x - w : x;
  px(c, x0 - 1, y - 2, w + 2, 9, INK); px(c, x0, y - 1, w, 7, '#17111f'); px(c, x0, y - 1, 2, 7, col); text(c, s, x0 + 4, y, WR_GOLD, 'left', null); }

async function wrPoll(){
  try {
    const d = await api('/api/wire'); if (!d || !d.ok) return; const first = WR.first; WR.data = d; WR.first = false;
    for (const m of d.msgs || []){   // quiet: no ledger, inbox, toast, sound or city item; everything stays inside the Wire Room
      if (!WR.seen[m.id]){ WR.seen[m.id] = 1; if (!first && wrNow() - WR.flashT > .5) WR.flashT = wrNow(); }
      if (!m.an || WR.cls[m.id]) continue; WR.cls[m.id] = 1; }
    wmSync(d);
  } catch(e){}
}

// ---- the Wire Room floor (baked into the static layer)
function wrGeo(e){
  const lw = Math.min(112, Math.floor(e.w * .42)), tw_ = Math.floor((e.w - 8 - 9) / 4), bx = e.x + lw + 8;
  return {lw, tiles: [0, 1, 2, 3].map(i => ({x: e.x + 4 + i * (tw_ + 3), y: e.y + 13, w: tw_, h: 21})), latest: {x: e.x + 4, y: e.y + 37, w: lw, h: 38},
    board: {x: bx, y: e.y + 37, w: e.x + e.w - 4 - bx, h: e.h - 42}, desk: {x: e.x + 5, y: e.y + e.h - 15, w: lw - 2, h: 9}, op: {x: e.x + 26, y: e.y + e.h - 12},
    rcv: {x: e.x + lw - 32, y: e.y + e.h - 24}, reel: {x: e.x + lw - 14, y: e.y + e.h - 42}, exit: {x: e.x + e.w - 8, y: e.y + e.h - 12}};
}
function wrStatic(c, e){
  const g = wrGeo(e); px(c, e.x, e.y, e.w, e.h, INK); px(c, e.x + 1, e.y + 1, e.w - 2, e.h - 2, '#171a26');
  for (let yy = e.y + 12; yy < e.y + e.h - 5; yy += 6) px(c, e.x + 1, yy, e.w - 2, 1, '#12151f');
  px(c, e.x + 1, e.y + e.h - 5, e.w - 2, 4, '#4a3426'); for (let xx = e.x + 1; xx < e.x + e.w - 1; xx += 7) px(c, xx, e.y + e.h - 5, 1, 4, '#2e2018');
  text(c, 'WIRE ROOM', e.x + 4, e.y + 4, WR_GOLD); text(c, 'NIDAIME LEADER WIRE', e.x + 4 + 40, e.y + 4, '#6a6080');
  for (const r of g.tiles){ px(c, r.x - 1, r.y - 1, r.w + 2, r.h + 2, INK); px(c, r.x, r.y, r.w, r.h, '#0f0b16'); px(c, r.x, r.y, r.w, 1, '#c9973a'); }
  for (const r of [g.latest, g.board]){ px(c, r.x - 1, r.y - 1, r.w + 2, r.h + 2, INK); px(c, r.x, r.y, r.w, r.h, '#0f0b16'); px(c, r.x, r.y, r.w, 1, WR_GOLD); }
  text(c, 'LATEST', g.latest.x + 3, g.latest.y + 3, '#9a8fae', 'left', null); text(c, 'WIRE', g.board.x + 3, g.board.y + 3, WR_GOLD, 'left', null);
  const r = g.reel; px(c, r.x - 1, r.y - 9, 3, 9, INK); px(c, r.x, r.y - 8, 1, 8, '#6a6270');   // reel bracket on the wall
  const d = g.desk; px(c, d.x, d.y + d.h, 2, 4, INK); px(c, d.x + d.w - 2, d.y + d.h, 2, 4, INK); box(c, d.x, d.y, d.w, d.h, '#6b4a2a'); px(c, d.x + 1, d.y + 1, d.w - 2, 1, '#8a6a40');
  const v = g.rcv; box(c, v.x, v.y + 4, 16, 6, '#c9973a'); px(c, v.x + 1, v.y + 5, 14, 1, '#f0cf7a'); px(c, v.x + 3, v.y + 8, 10, 1, '#8a6a22');   // brass receiver + horn
  px(c, v.x + 15, v.y + 1, 1, 8, INK); px(c, v.x + 16, v.y, 4, 1, INK); px(c, v.x + 16, v.y + 1, 3, 1, '#c9973a'); px(c, v.x + 18, v.y + 2, 1, 4, '#c9973a'); px(c, v.x + 17, v.y + 6, 3, 1, INK);
  px(c, e.x + 5, e.y + e.h - 9, 40, 2, 'rgba(0,0,0,.3)');
}

// ---- per frame
function wrLook(){
  if (!CH.lc.wireop){ const L = Object.assign(genLook('wireop', 'moth', '#c9b48a'), {name: 'Dot', species: 'moth', title: 'Radio operator', cloak: '#3a3050', trim: WR_GOLD, mask: 'visor', maskc: '#e8dcc0', glow: WR_GOLD, tool: 'quill', body: 'std',
    personality: 'Listens to every crackle of the wire.', quirk: 'Taps the receiver and nods.'}); L._k = ['wireop', L.shell, L.cloak, L.glow, L.head, L.mask, L.trim].join('|'); CH.lc.wireop = L; }
  if (!CH.lc.wiremsg){ const L = Object.assign(genLook('wiremsg', 'ant', '#d0583a'), {name: 'Dash', species: 'ant', title: 'Messenger', cloak: '#6a2a2a', trim: '#ff6b6b', mask: 'visor', maskc: '#e8dcc0', glow: '#ff6b6b', tool: 'quill', body: 'std',
    personality: 'Runs the red slip to the War Room.', quirk: 'Checks the slip twice.'}); L._k = ['wiremsg', L.shell, L.cloak, L.glow, L.head, L.mask, L.trim].join('|'); CH.lc.wiremsg = L; }
}
function wrWrap(s, n, max){ const out = []; let cur = ''; for (const w of String(s).toUpperCase().split(' ')){ let ww = w; while (ww.length > n){ if (cur){ out.push(cur); cur = ''; } out.push(ww.slice(0, n)); ww = ww.slice(n); }
    if (!cur) cur = ww; else if ((cur + ' ' + ww).length <= n) cur += ' ' + ww; else { out.push(cur); cur = ww; } } if (cur) out.push(cur); return out.slice(0, max); }
function wrCJK(c, s, x, y, w, col){ if (!s) return; c.save(); c.beginPath(); c.rect(x, y - 1, w, 9); c.clip(); c.font = '7px "PingFang SC","Hiragino Sans GB","Noto Sans CJK SC",sans-serif'; c.textBaseline = 'top'; c.fillStyle = col; c.fillText(s, x, y); c.restore(); }
function wrDraw(c, t, dt){
  if (VIEW === 'city' || !G.wire) return; wrLook(); const e = G.wire, g = wrGeo(e), d = WR.data || {msgs: [], bias: {}}, ms = d.msgs || [], b = d.bias || {}, fresh = !!(b.fresh && b.active), now = wrNow(), hot = now - WR.flashT < 6;
  // tiles: BIAS NOW / BOX / NEXT TRIGGER / CLOCK
  const bc = fresh ? (WR_BIAS[b.bias] || WR_BIAS.neutral) : '#6a6080', big = (r, s, col) => { const im = textImg(fit(s, Math.floor((r.w - 6) / 2)), col, null); c.drawImage(im, Math.round(r.x + 3), Math.round(r.y + 9), im.width * 2, im.height * 2); };
  const T = g.tiles; text(c, 'BIAS NOW', T[0].x + 3, T[0].y + 3, '#9a8fae', 'left', null); big(T[0], fresh ? String(b.bias).toUpperCase() : 'NONE', bc); px(c, T[0].x + T[0].w - 5, T[0].y + 3, 2, 2, bc);
  text(c, 'BOX', T[1].x + 3, T[1].y + 3, '#9a8fae', 'left', null); big(T[1], fresh && b.box ? b.box.lo.toFixed(2) + '-' + b.box.hi.toFixed(2) : '--', b.box && fresh ? '#e8dcc0' : '#6a6080');
  text(c, 'NEXT TRIGGER', T[2].x + 3, T[2].y + 3, '#9a8fae', 'left', null); wrWrap(wrLine(fresh ? b.wait_for : '') || 'NONE STATED', Math.floor((T[2].w - 6 + 1) / 4), 2).forEach((s, i) => text(c, s, T[2].x + 3, T[2].y + 10 + i * 6, fresh && b.wait_for ? '#ffd166' : '#6a6080', 'left', null));
  text(c, 'CLOCK', T[3].x + 3, T[3].y + 3, '#9a8fae', 'left', null); wrWrap(wrLine(b.clock_window || '--'), Math.floor((T[3].w - 6 + 1) / 4), 2).forEach((s, i) => text(c, s, T[3].x + 3, T[3].y + 10 + i * 6, '#e8dcc0', 'left', null));
  // latest message: Chinese original small, English below
  const L = g.latest, last = [...ms].reverse().find(m => m.an) || ms[ms.length - 1];
  if (last){ wrCJK(c, last.text.replace(/\s+/g, ' '), L.x + 3, L.y + 10, L.w - 6, '#9a8fae'); const en = last.an ? wrLine(last.an.en) : 'READING...';
    wrWrap(en, Math.floor((L.w - 6 + 1) / 4), 4).forEach((s, i) => text(c, s, L.x + 3, L.y + 19 + i * 6, '#f4ecd8', 'left', null));
    if (last.an) { px(c, L.x + L.w - 9, L.y + 2, 7, 5, WR_BADGE[last.an.type] || '#5a5468'); text(c, last.an.type, L.x + L.w - 7, L.y + 2, '#fff', 'left', null); } }
  else text(c, 'WAITING FOR THE WIRE', L.x + 3, L.y + 14, '#6a6080', 'left', null);
  // wall board: the last messages, newest first
  const B = g.board, rows = Math.max(1, Math.min(15, Math.floor((B.h - 9) / 6))), lst = ms.slice(-rows).reverse(); text(c, ms.length + ' MSG', B.x + B.w - 3, B.y + 3, '#6a6080', 'right', null); text(c, d.follow === false ? 'BOT FOLLOW: OFF' : 'BOT FOLLOW: ON', B.x + 3, B.y + 3, d.follow === false ? '#ff6b6b' : '#7be08a', 'left', null);
  lst.forEach((m, i) => { const y = B.y + 9 + i * 6, ty = m.an ? m.an.type : '?', col = WR_BADGE[ty] || '#5a5468'; if (hot && i === 0) px(c, B.x + 1, y - 1, B.w - 2, 6, rgba(WR_GOLD, .2));
    px(c, B.x + 3, y - 1, 7, 6, col); text(c, ty, B.x + 5, y, '#fff', 'left', null); text(c, fit(wrHM(m.ts) + ' ' + (m.an ? wrLine(m.an.en) : 'READING...'), B.w - 16), B.x + 13, y, ty === 'T' ? '#ff9a9a' : ty === 'M' || ty === 'O' ? '#8a8498' : '#e8dcc0', 'left', null); });
  if (!lst.length) text(c, fit('PASTE A MESSAGE: CLICK THIS FLOOR', B.w - 8), B.x + 4, B.y + 12, '#6a6080', 'left', null);
  // reel (spins while messages arrive), lamp (blinks), operator moth with big headphones
  const R = g.reel, ang = t * (hot ? 7 : .6); disc(c, R.x, R.y, 8, INK); disc(c, R.x, R.y, 7, '#2a2f38'); disc(c, R.x, R.y, 2, '#c9973a');
  for (let k = 0; k < 3; k++){ const a = ang + k * 2.094; line(c, R.x, R.y, R.x + Math.cos(a) * 6, R.y + Math.sin(a) * 6, '#8a8f9a'); }
  const v = g.rcv, on = hot && Math.floor(t * 6) % 2; px(c, v.x + 6, v.y + 1, 3, 3, INK); px(c, v.x + 7, v.y + 2, 1, 1, on ? '#ff6b6b' : '#5a2a2a'); if (on) glowAt(c, v.x + 7, v.y + 2, 11, '#ff6b6b', .35);
  const op = WR.op; op.x = g.op.x; op.y = g.op.y; drawChar(c, op, 'wireop', t, {pose: hot ? 'alert' : 'idle', badge: false, sc: 2});
  { const hx = op.x, hy = op.y - 25; px(c, hx - 7, hy - 3, 15, 1, INK); px(c, hx - 8, hy - 2, 1, 6, INK); px(c, hx + 8, hy - 2, 1, 6, INK); px(c, hx - 9, hy + 2, 3, 6, INK); px(c, hx + 7, hy + 2, 3, 6, INK);   // big headphones
    px(c, hx - 8, hy + 3, 2, 4, '#c9973a'); px(c, hx + 8, hy + 3, 2, 4, '#c9973a'); px(c, hx - 6, hy - 2, 13, 1, '#6a6270'); }
  const dk = g.desk; box(c, dk.x, dk.y, dk.w, dk.h, '#6b4a2a'); px(c, dk.x + 1, dk.y + 1, dk.w - 2, 1, '#8a6a40'); px(c, v.x, v.y + 4, 16, 6, INK); px(c, v.x + 1, v.y + 5, 14, 4, '#c9973a'); px(c, v.x + 2, v.y + 5, 12, 1, '#f0cf7a');
}

// ---- Discord Eye: Bugcity's own hidden Chrome reads the channels (engine: disc_* in server.py). Status line + login section live ONLY in the Wire Room panel.
function wrSrcLine(s){
  s = s || {state: 'offline'}; const n = (s.channels || []).length, m = {live: ['LIVE (' + n + ' channel' + (n === 1 ? '' : 's') + ')', '#7be08a'], login: ['LOGIN NEEDED', '#f0c060'], headful: ['LOGGING IN (Chrome window open)', '#f0c060'], starting: ['STARTING', '#9a8fae']}[s.state] || ['OFFLINE', '#ff6b6b'];
  return `<div style="margin:4px 0">Discord Eye: <b style="color:${m[1]}">${m[0]}</b></div>`;
}
function wrEyeHtml(s){
  s = s || {state: 'offline', channels: []}; const li = s.login === 'in', head = s.state === 'headful', btn = 'style="margin-right:6px"';
  const chans = (s.channels || []).map((u, i) => `<div style="font-size:11px;display:flex;gap:6px;align-items:center"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(u)}">${esc(u.replace('https://discord.com/channels/', ''))}</span><button class="wrRm" data-i="${i}">remove</button></div>`).join('') || '<div class="dim" style="font-size:11px">no channels yet: click Log in, open the leader channels in that window, then Done</div>';
  return `<div style="margin:8px 0;padding:6px 8px;border:1px solid #ffffff22;background:#ffffff08"><b>DISCORD LOGIN</b> <b style="color:${li ? '#7be08a' : head || s.login === 'needed' ? '#f0c060' : '#9a8fae'}">${li ? 'LOGGED IN' : head ? 'WINDOW OPEN' : s.login === 'needed' ? 'LOG IN NEEDED' : 'CHECKING'}</b>
    ${s.error ? `<div style="color:#ff6b6b;font-size:11px">${esc(s.error)}</div>` : ''}
    <div style="margin:5px 0"><button id="wrLogin" ${btn}>Log in</button><button id="wrDone" ${btn}${head ? '' : ' disabled'}>Done</button><span class="dim" style="font-size:11px">${head ? 'Log in in the Chrome window, open the leader channels there, then click Done.' : 'Log in opens a normal Chrome window; you type your own login.'}</span></div>
    <div class="dim" style="font-size:11px">CHANNELS WATCHED</div>${chans}
    <div style="margin-top:4px;display:flex;gap:6px"><input id="wrAddUrl" placeholder="https://discord.com/channels/..." spellcheck="false" style="flex:1;font-size:11px"><button id="wrAdd">Add</button></div><div class="dim" id="wrEyeMsg" style="font-size:11px"></div></div>`;
}
async function wrEyeRefresh(msg){
  await wrPoll(); const el = $('wrEye'); if (!el) return; const s = (WR.data || {}).src;
  el.innerHTML = wrSrcLine(s) + wrEyeHtml(s); wrEyeBind(); if (msg) $('wrEyeMsg').textContent = msg;
}
function wrEyeBind(){
  const say = t => { const e = $('wrEyeMsg'); if (e) e.textContent = t; }, cs = () => ((WR.data || {}).src || {}).channels || [];
  $('wrLogin').onclick = async () => { say('opening Chrome...'); try { const r = await api('/api/wire/eye/login', {}); await wrEyeRefresh(r && r.ok ? 'Chrome is open: log in there.' : (r && r.error) || 'could not open Chrome'); } catch(e){ say('could not open Chrome'); } };
  $('wrDone').onclick = async () => { say('saving channels...'); try { const r = await api('/api/wire/eye/done', {}); await wrEyeRefresh(r && r.ok ? (r.saved == null ? 'back to hidden mode (no channel tabs found, list unchanged)' : 'saved ' + r.saved + ' channel(s), back to hidden mode') : (r && r.error) || 'failed'); } catch(e){ say('failed'); } };
  $('wrAdd').onclick = async () => { const v = $('wrAddUrl').value.trim(); if (!v) return; try { const r = await api('/api/wire/eye/channels', {add: v}); await wrEyeRefresh(r && r.ok ? 'added' : 'not a discord.com/channels/... link'); } catch(e){ say('not a discord.com/channels/... link'); } };
  document.querySelectorAll('.wrRm').forEach(b => b.onclick = async () => { const u = cs()[+b.dataset.i]; if (!u) return; try { await api('/api/wire/eye/channels', {remove: u}); await wrEyeRefresh('removed'); } catch(e){ say('failed'); } });
}

// ---- click the Wire Room floor: the last 15 messages in full, the bias, and the paste box
function wrOpen(){
  const d = WR.data || {msgs: [], bias: {}}, b = d.bias || {}, fresh = b.fresh && b.active, col = fresh ? (WR_BIAS[b.bias] || '#8a8498') : '#6a6080';
  const rows = (d.msgs || []).slice(-15).reverse().map(m => { const a = m.an, ty = a ? a.type : '?';
    return `<div style="margin:5px 0;padding:4px 6px;border-left:3px solid ${WR_BADGE[ty] || '#5a5468'};background:#ffffff08"><span class="dim">${wrHM(m.ts)}</span> <b style="color:${WR_BADGE[ty] || '#8a8498'}">${esc(ty)}</b>
      ${a && a.bias !== 'neutral' ? `<span style="color:${WR_BIAS[a.bias]}">${esc(a.bias.toUpperCase())}</span>` : ''} ${a && a.rules && a.rules.length ? `<span class="dim">${esc(a.rules.join(' '))}</span>` : ''}
      <div style="font-size:11px;color:#9a8fae">${esc(m.text)}</div><div style="color:#f4ecd8">${esc(a ? a.en : 'reading...')}</div>
      ${a && (a.wait_for || a.cancel_if) ? `<div class="dim">${a.wait_for ? 'wait for: ' + esc(a.wait_for) + ' ' : ''}${a.cancel_if ? '· cancel if: ' + esc(a.cancel_if) : ''}</div>` : ''}</div>`; }).join('') || '<div class="dim">no messages yet</div>';
  const acts = (d.actions || []).slice(-5).reverse().map(x => `<div style="font-size:11px"><span class="dim">${wrHM(x.ts)}</span> <b style="color:${x.action === 'enter_long' ? WR_BIAS.long : x.action === 'enter_short' ? WR_BIAS.short : WR_GOLD}">${esc(x.action)}</b> <span class="dim">${esc(x.why)}</span></div>`).join('') || '<div class="dim" style="font-size:11px">no actions yet</div>';
  const follow = `<div style="margin:4px 0"><b style="color:${d.follow === false ? '#ff6b6b' : '#7be08a'}">Paper bot follows 二代目: ${d.follow === false ? 'OFF' : 'ON'}</b></div><div class="dim">LAST 5 ACTIONS</div>${acts}`;
  $('modalbox').innerHTML = `<h3>WIRE ROOM <span class="dim">二代目 · paper / advisory only</span></h3><div style="max-height:56vh;overflow:auto">
    <div style="margin-bottom:6px">BIAS NOW <b style="color:${col}">${fresh ? esc(String(b.bias).toUpperCase()) : 'NONE'}</b> · BOX ${fresh && b.box ? esc(b.box.lo + '-' + b.box.hi) : '--'} · CLOCK ${esc(b.clock_window || '--')} · allowed now ${esc(b.allowed || '--')}</div>
    <div class="dim">NEXT TRIGGER: ${esc(fresh && b.wait_for ? b.wait_for : 'none stated')}</div>${follow}<div id="wrEye">${wrSrcLine(d.src)}${wrEyeHtml(d.src)}</div>${rows}</div>
    <div class="hbf"><label>PASTE 二代目's MESSAGE (Chinese is fine)</label><textarea id="wrPaste" style="min-height:70px" spellcheck="false" placeholder="paste his Discord message here"></textarea></div>
    <div class="btns"><button id="mNo">Close</button><button id="wrFetch">Fetch now</button><button id="mYes" class="acc">Send to the wire</button></div><div class="dim" id="wrMsg" style="margin-top:6px">information only, never an order</div>`;
  $('modal').classList.add('on'); $('mNo').onclick = () => $('modal').classList.remove('on');
  $('wrFetch').onclick = async () => { await wrPoll(); wrOpen(); $('wrMsg').textContent = 'refreshed (the Discord Eye checks every 5 s by itself)'; };
  wrEyeBind();
  $('mYes').onclick = async () => { const ta = $('wrPaste'), text = ta.value.trim(); if (!text) return; $('mYes').textContent = '…';
    try { const r = await api('/api/wire/leader', {text, source: 'paste'}); await wrPoll(); wrOpen(); $('wrMsg').textContent = r && r.added ? 'sent: reading it now…' : r && r.dup ? 'already on the wire' : r && r.ignored ? 'ignored (not from 二代目)' : 'nothing to send'; } catch(e){ wrOpen(); $('wrMsg').textContent = 'could not send'; } };
}
setTimeout(() => { wrPoll(); setInterval(wrPoll, 5000); }, 1800);
