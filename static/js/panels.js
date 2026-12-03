// ================================================================ city power: Claude Code tokens used this week (from the engine)
let USAGE = null;
async function pollUsage(){ try { USAGE = await api('/api/usage'); } catch(e){} }
function fmtTok(n){ return n >= 1e9 ? (n/1e9).toFixed(1) + 'B' : n >= 1e6 ? (n/1e6).toFixed(n >= 1e8 ? 0 : 1) + 'M' : n >= 1e3 ? Math.round(n/1e3) + 'K' : String(n|0); }

// The page never reloads by itself and never renders from a failed fetch: a bad/empty answer keeps the last good city on screen,
// and if the engine is really gone the "city rebooting" overlay takes over until /api/bots answers with valid data again.
let POLLFAILS = 0;
async function fetchBots(){
  const resp = await fetch('/api/bots', {cache: 'no-store'}); if (!resp.ok) throw new Error('http ' + resp.status);
  const data = await resp.json(); if (!Array.isArray(data) || (!data.length && BOTS.length)) throw new Error('bad data');
  return {data, v: resp.headers.get('X-Deck-Version')};
}
async function poll(){
  if (ENG.down) return;
  try { const r = await fetchBots(); VER = r.v || VER; BOTS = r.data; POLLFAILS = 0; }
  catch(e){ POLLFAILS++; if (POLLFAILS >= (BUILD.restarting || !BOTS.length ? 1 : 2)) engineDown(); return; }
  restoreOnce();
  if (Date.now() - ENG.logAt > 30000) fetchLogTail();
  try { ACTS = await api('/api/activity'); } catch(e){}
  let snd = null;
  for (const b of BOTS){ const p = prevState[b.name]; if (p && p !== b.state && (b.state==='alert' || b.state==='dead')){ toast('⚠ ' + b.label + ': ' + (b.state==='dead' ? 'stopped (code '+b.exit_code+')' : (b.alert_line || 'error'))); snd = 'alert'; } prevState[b.name] = b.state;
    const r = prevRun[b.name]; if (r !== undefined && r !== !!b.running && !snd) snd = b.running ? 'start' : 'stop'; prevRun[b.name] = !!b.running; }
  if (snd) SFX[snd]();
  if (SEL && !BOTS.find(b=>b.name===SEL)) SEL = null;
  if (!SEL && BOTS.length){ let fm = true; try { fm = localStorage.getItem('bugworks.fman') !== '0'; } catch(e){}
    if (fm && !FMAN){ SEL = BOTS[0].name; showForeman(true); } else if (!FMAN) select(BOTS[0].name); else SEL = BOTS[0].name; }
  layout(); spawnItems(); renderSide(); renderTargets(); renderCounts(); ledgerTick(); pbAutoLedger(); placeLedger();
}
function renderCounts(){
  const c = {working:0, idle:0, alert:0, off:0};
  for (const b of BOTS){ const s = stateOf(b); if(s==='dead') c.alert++; else if(s==='done') c.off++; else c[s]++; }
  const ai = BOTS.filter(b=>b.overseer && b.overseer.running).length + (THINKING?1:0);
  $('counts').innerHTML = `<span class="count">WORKING <b>${c.working}</b></span><span class="count">IDLE <b>${c.idle}</b></span>`+
    `<span class="count ${c.alert?'bad':''}">ALERT <b>${c.alert}</b></span><span class="count">OFF <b>${c.off}</b></span><span class="count">CLAUDE BUSY <b>${ai}</b></span>`;
  document.title = (c.alert ? `(${c.alert}⚠) ` : '') + 'BUGWORKS';
}

// ================================================================ the ledger: machines' status lines live here instead of on the map
// Every new line a machine prints is written down once; repeats of the same message (only the numbers/time changed) just bump a ×N
// counter. Routine "idle / no change" lines are kept but quiet; anything else makes the note shine until the owner opens it.
const LEDGER = {rows: [], seen: 0, open: false, last: {}, verd: {}, seeded: false, q: []};
setInterval(() => { if (!LEDGER.q.length) return; const rows = LEDGER.q.splice(0, 50); api('/api/hub/ledger', {rows}).catch(() => {}); }, 15000);   // the Writer reads the day's Ledger from the engine
try { const s = JSON.parse(localStorage.getItem('bugworks.ledger') || 'null'); if (s){ LEDGER.rows = s.rows || []; LEDGER.seen = s.seen || 0; } } catch(e){}
const QUIET_RE = /\b(idle|no change|no changes|unchanged|nothing new|heartbeat|sleeping|polling|waiting)\b/i;
const normLine = s => String(s).replace(/\x1b\[[0-9;]*m/g, '').replace(/[\d:.,\-\/]+/g, '#').replace(/\s+/g, ' ').trim().toLowerCase();
function ledgerSave(){ try { localStorage.setItem('bugworks.ledger', JSON.stringify({rows: LEDGER.rows.slice(-200), seen: LEDGER.seen})); } catch(e){} }
function ledgerAdd(b, text, kind, ts, silent){
  text = String(text).replace(/\x1b\[[0-9;]*m/g, '').trim(); if (!text) return; const key = normLine(text);
  const prev = [...LEDGER.rows].reverse().find(r => r.bot === b.name);
  if (prev && prev.key === key){ if (silent) return; prev.n = (prev.n || 1) + 1; prev.ts = ts; prev.text = text; return; }
  const quiet = kind === 'line' && QUIET_RE.test(text);
  LEDGER.rows.push({ts, bot: b.name, label: b.label, color: b.color, text, key, kind: quiet ? 'quiet' : kind, n: 1, loud: !quiet && !silent});
  if (!silent && LEDGER.q.length < 200) LEDGER.q.push({ts, label: b.label, text: text.slice(0, 160)});
  try { inboxCapture(b, text, quiet ? 'quiet' : kind, ts, silent); } catch(e){}
  if (LEDGER.rows.length > 200) LEDGER.rows.splice(0, LEDGER.rows.length - 200); }
function ledgerTick(){
  const now = Date.now()/1000;
  for (const b of BOTS){ if (b.kind === 'builder') continue;
    const ln = b.alert_line || b.last_line || '';
    if (ln && ln !== LEDGER.last[b.name]){ LEDGER.last[b.name] = ln; ledgerAdd(b, ln, b.alert_line ? 'alert' : 'line', now, !LEDGER.seeded); }
    const ov = b.overseer, v = ov && ov.verdict && !ov.running ? ov.verdict.replace(/^\[[^\]]*\]\s*/, '').split('\n')[0] : '';
    if (v && v !== LEDGER.verd[b.name]){ const fresh = LEDGER.verd[b.name] !== undefined || (ov.last_ago != null && ov.last_ago < 25); LEDGER.verd[b.name] = v; if (fresh) ledgerAdd(b, '◈ ' + v, 'ai', now); }
    else if (LEDGER.verd[b.name] === undefined) LEDGER.verd[b.name] = v; }
  LEDGER.seeded = true; ledgerSave(); renderLedger(true); }
// ---------------- the INBOX: only what needs the owner (ACTION/ALERT are computed live so they clear themselves) or matters today (TRADING/NEWS events)
// The full Ledger above is untouched and lives on as the ACTIVITY tab.
const INBOX = {ev: [], read: {}, first: {}, tab: 'inbox', q: '', items: [], sig: ''};
const INB_CATS = [['ACTION', '◆', '#ffb627', 'needs your OK'], ['ALERT', '▲', '#ff5a5f', 'something is down'], ['TRADING', '●', '#7cf0a0', 'trades & calls'], ['NEWS', '■', '#7fb2ff', 'headlines & briefs']];
try { const s = JSON.parse(localStorage.getItem('bugworks.inbox') || 'null'); if (s){ INBOX.ev = s.ev || []; INBOX.read = s.read || {}; } } catch(e){}
(() => { const st = document.createElement('style'); st.textContent = `
  #ledgerBtn .n.mute{background:#5a5070;color:#e8dcc0} #ledgerBtn .n.dot{min-width:0;width:7px;height:7px;padding:0;border-radius:0;background:#7cf0a0}
  #ledger .lh .tab{padding:0 7px;opacity:.6} #ledger .lh .tab.on{opacity:1;background:#ffb627;color:#2a1c08}
  #ledger .lh input{font:10px var(--mono);width:130px;background:#0d0a12;color:#e8dcc0;border:1px solid var(--edge);padding:1px 4px}
  .ibh{padding:3px 8px;font:700 9.5px var(--mono);letter-spacing:1.5px;border-top:1px solid #2b2036;margin-top:2px}
  .ib{display:flex;align-items:center;gap:6px;padding:2px 8px;font:10.5px/1.4 var(--mono);color:#e8dcc0;border-left:2px solid transparent}
  .ib.un{border-left-color:var(--c);background:#ffffff08} .ib:not(.un) .x{color:#7d7392}
  .ib .t{color:#5a5070;flex:none} .ib .b{font-weight:700;flex:none} .ib .x{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ib button{padding:0 6px;font-size:9.5px;flex:none} .ib button.ok{color:#7cf0a0}` ; document.head.appendChild(st);
  $('ledgerBtn').title = 'Inbox: only what needs you or matters today. Flashes for actions and alerts.'; $('ledgerBtn').innerHTML = '<span class="pg"></span>INBOX<span class="n" id="ledgerN"></span>';
  $('ledger').querySelector('.lh').innerHTML = '▤ <button class="tab on" id="inbTabI">INBOX</button><button class="tab" id="inbTabA" title="Everything the machines said">ACTIVITY</button><span class="sp"></span><input id="inbQ" placeholder="search activity" style="display:none"><button id="inbAll" title="Mark everything read">mark all read</button><button id="ledgerClear" title="Empty the activity log" style="display:none">clear</button><button id="ledgerClose" title="Close">×</button>'; })();
function inboxSave(){ try { localStorage.setItem('bugworks.inbox', JSON.stringify({ev: INBOX.ev.slice(-80), read: INBOX.read})); } catch(e){} }
function inboxCapture(b, text, kind, ts, silent){   // classify one Ledger line; routine chatter returns before it is stored
  let cat = null, label = b.label, brief = false;
  if (b.name === 'leader' || b.name === 'leader-wire') cat = 'TRADING';   // leader-wire = T / S messages from 二代目 (P / R use the quiet 'leader-wire-q', O / M never reach the ledger)
  else if (b.name === 'coach' && /\b(rule|broke|break|violat|revenge|over-?trad|oversiz)/i.test(text)) cat = 'TRADING';
  else if (b.name === 'paperbot' && kind !== 'quiet' && !/auto-?start/i.test(text) && /\b(buy|sell|bought|sold|entry|entered|exit|exited|closed|filled|p&?l|pnl|stopped|target hit|flatten)/i.test(text)) cat = 'TRADING';
  else if (b.name === 'newsroom') cat = 'NEWS';
  else if (b.name === 'newsroom-brief'){ cat = 'NEWS'; brief = true; }
  if (!cat || (silent && !brief)) return;
  const id = 'ev:' + b.name + ':' + Math.round(ts) + ':' + normLine(text).slice(0, 24); if (INBOX.ev.some(e => e.id === id)) return;
  INBOX.ev.push({id, cat, ts, label, color: b.color, text, brief, bot: b.name}); if (silent) INBOX.read[id] = 1; inboxSave(); }
const inbMarket = () => { try { const p = {}; new Intl.DateTimeFormat('en-US', {timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false}).formatToParts(new Date()).forEach(x => p[x.type] = x.value);
  const m = (+p.hour % 24) * 60 + +p.minute; return !/^(Sat|Sun)$/.test(p.weekday) && m >= 570 && m < 960; } catch(e){ return false; } };
function inboxBuild(){   // current list of items (computed ones vanish by themselves when resolved)
  const out = [], now = Date.now() / 1000, add = (id, cat, label, color, text, btns, ts) => { if (!INBOX.first[id]) INBOX.first[id] = now; out.push({id, cat, label, color, text, btns, ts: ts || INBOX.first[id]}); };
  try { const A = HB.data && HB.data.architect; (A && A.proposals || []).forEach(p => { if (p.status === 'pending' && p.risk === 'high') add('prop:' + p.id, 'ACTION', 'ARCHITECT', '#5aa9ff', 'Proposal: ' + p.title, [['approve', 'Approve', p.id], ['dismiss', 'Dismiss', p.id]]); }); } catch(e){}
  for (const s of CON.sites){
    if (s.state === 'ready') add('upd:' + s.id, 'ACTION', 'BUILDER', '#ff7a1a', 'UPDATE READY: ' + oneLine(s.summary), [['openupd', 'Open'], ['undo', 'Undo', s.id]]);
    else if (s.state === 'fail') add('fail:' + s.id, 'ACTION', 'BUILDER', '#ff7a1a', 'Build rolled back: ' + (s.reason || 'no changes were made'), [['station', 'Open', (BOTS.find(x => x.kind === 'builder') || {}).name]]); }
  const mk = inbMarket();
  for (const b of BOTS){ if (b.kind === 'builder') continue; const st = b.state, go = [['station', 'Go to station', b.name]];
    if (b.name === 'opend' && !b.running && mk) add('down:' + b.name, 'ALERT', b.label, b.color, 'OpenD is down (market is open)', go);
    else if (b.name === 'paperbot' && !b.running && mk) add('down:' + b.name, 'ALERT', b.label, b.color, 'Paper bot is not running (market hours)', go);
    else if (st === 'dead') add('down:' + b.name, 'ALERT', b.label, b.color, 'Station is down' + (b.exit_code != null ? ' (exit ' + b.exit_code + ')' : ''), go);
    else if (st === 'alert') add('alert:' + b.name, 'ALERT', b.label, b.color, b.alert_line || 'printed an alert', go); }
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  INBOX.ev.forEach(e => { if (e.ts >= t0 / 1000) out.push({id: e.id, cat: e.cat, label: e.label, color: e.color, text: e.text, ts: e.ts, btns: e.brief ? [['brief', 'Read brief']] : e.cat === 'NEWS' ? [['brief', 'Read']] : BOTS.some(x => x.name === e.bot) ? [['station', 'Go to station', e.bot]] : []}); });
  const live = new Set(out.map(i => i.id)); for (const k in INBOX.first) if (!live.has(k)) delete INBOX.first[k]; for (const k in INBOX.read) if (!live.has(k) && !k.startsWith('ev:')) delete INBOX.read[k];
  return out; }
function inboxRead(id){ INBOX.read[id] = 1; inboxSave(); renderLedger(true); }
function inboxGo(name){ const b = BOTS.find(x => x.name === name); if (!b) return toast('Station not found'); setSide(true); select(b.name); toggleLedger(false); }
async function inboxAct(a, arg, id){
  if (a === 'approve' || a === 'dismiss'){ if (a === 'approve' && !await ask('Approve this proposal? The Builder will start changing the app.', 'Approve')) return; const r = await api('/api/architect/' + a, {id: arg}); toast(r.ok ? (a === 'approve' ? 'Sent to the Builder' : 'Dismissed') : (r.error || 'failed')); try { HB.sig = ''; hbPoll(); } catch(e){} }
  else if (a === 'openupd'){ CON.later = false; toggleLedger(false); applyUpdate({}); }
  else if (a === 'undo'){ if (!await ask('Undo this change? The app goes back to how it was right before it.', 'Undo')) return; const r = await api('/api/build/undo', {id: arg}); toast(r.ok ? (r.deferred ? 'Undone — ' + r.deferred : 'Undone. Rebuilding the old version…') : (r.error || 'failed')); pollBuild(); if (r.ok) conUndo(BUILD.history.find(x => x.id === arg), r.changed || [], r.deferred); }
  else if (a === 'station') inboxGo(arg);
  else if (a === 'brief'){ const e = INBOX.ev.find(x => x.id === id); if (e){ $('modalbox').innerHTML = `<h3>${esc(e.label)}</h3><pre class="hbres" style="white-space:pre-wrap">${esc(e.text.replace(/ • /g, '\n• '))}</pre><div class="btns"><button id="inbX" class="acc">Close</button></div>`; $('modal').classList.add('on'); $('inbX').onclick = hbCloseModal; $('modal').onclick = ev => { if (ev.target === $('modal')) hbCloseModal(); }; } }
  INBOX.read[id] = 1; inboxSave(); renderLedger(true); }
function ledgerUnread(){ return INBOX.items.filter(i => !INBOX.read[i.id]).length; }
function renderLedger(changed){
  INBOX.items = inboxBuild(); const un = INBOX.items.filter(i => !INBOX.read[i.id]), urgent = un.some(i => i.cat === 'ACTION' || i.cat === 'ALERT'), btn = $('ledgerBtn'), nb = $('ledgerN');
  nb.textContent = un.length ? (urgent ? (un.length > 99 ? '99+' : un.length) : '') : ''; nb.className = 'n' + (un.length && !urgent ? ' dot' : '');
  btn.classList.toggle('new', urgent);
  if (!LEDGER.open || changed === false) return;
  const act = INBOX.tab === 'act'; $('inbTabI').classList.toggle('on', !act); $('inbTabA').classList.toggle('on', act);
  $('inbQ').style.display = act ? '' : 'none'; $('ledgerClear').style.display = act ? '' : 'none'; $('inbAll').style.display = act ? 'none' : '';
  const L = $('ledgerList');
  if (act){ const q = INBOX.q.toLowerCase(), rows = LEDGER.rows.filter(r => !q || (r.label + ' ' + r.text).toLowerCase().includes(q)), atBottom = L.scrollHeight - L.scrollTop - L.clientHeight < 20;
    L.innerHTML = rows.length ? rows.map(r => `<div class="le ${r.kind}"><span class="t">${hms(r.ts)}</span><span class="b" style="color:${r.color}">${esc(r.label)}</span><span class="x">${esc(r.text)}</span>${r.n > 1 ? `<span class="c">×${r.n}</span>` : ''}</div>`).join('') : '<div class="none">' + (q ? 'NO MATCHES' : 'NOTHING YET — NEWS FROM THE MACHINES LANDS HERE') + '</div>';
    if (atBottom || changed === 'open') L.scrollTop = L.scrollHeight; return; }
  const keep = L.scrollTop, html = INB_CATS.map(([c, ic, col, sub]) => { const rs = INBOX.items.filter(i => i.cat === c).sort((a, b) => b.ts - a.ts); if (!rs.length) return '';
    return `<div class="ibh" style="color:${col}">${ic} ${c} · ${rs.length}<span style="color:#5a5070;font-weight:400"> ${sub}</span></div>` + rs.map(i => `<div class="ib ${INBOX.read[i.id] ? '' : 'un'}" style="--c:${col}"><span class="t">${hms(i.ts)}</span><span class="b" style="color:${i.color}">${esc(i.label)}</span><span class="x" title="${esc(i.text)}">${esc(i.text)}</span>${i.btns.map(([a, l, arg]) => `<button data-a="${a}" data-arg="${esc(arg || '')}" data-id="${esc(i.id)}">${l}</button>`).join('')}${INBOX.read[i.id] ? '' : `<button class="ok" data-a="read" data-id="${esc(i.id)}" title="Mark read">✓</button>`}</div>`).join(''); }).join('');
  L.innerHTML = html || '<div class="none">ALL CLEAR — NOTHING NEEDS YOU</div>'; L.scrollTop = keep; }
function placeLedger(){ const r = $('map').getBoundingClientRect(), btn = $('ledgerBtn'), lg = $('ledger');
  const hide = r.width < 60 || getComputedStyle($('map')).display === 'none'; btn.style.display = hide ? 'none' : ''; if (hide){ lg.classList.remove('on'); LEDGER.open = false; return; }
  btn.style.left = (r.left + 8) + 'px'; btn.style.top = (r.bottom - btn.offsetHeight - 8) + 'px';
  const w = Math.min(520, r.width - 16), h = Math.min(260, r.height * .55);
  lg.style.left = (r.left + 8) + 'px'; lg.style.width = w + 'px'; lg.style.top = (r.bottom - btn.offsetHeight - 14 - h) + 'px'; lg.style.height = h + 'px'; }
function toggleLedger(on){ LEDGER.open = on === undefined ? !LEDGER.open : on; $('ledger').classList.toggle('on', LEDGER.open);
  if (LEDGER.open){ placeLedger(); renderLedger('open'); } else renderLedger(false); }
$('ledgerBtn').onclick = () => toggleLedger();
$('ledgerClose').onclick = () => toggleLedger(false);
$('ledgerClear').onclick = () => { LEDGER.rows = []; ledgerSave(); renderLedger(true); };
$('inbTabI').onclick = () => { INBOX.tab = 'inbox'; renderLedger('open'); };
$('inbTabA').onclick = () => { INBOX.tab = 'act'; renderLedger('open'); };
$('inbQ').oninput = e => { INBOX.q = e.target.value; renderLedger('open'); };
$('inbAll').onclick = () => { INBOX.items.forEach(i => INBOX.read[i.id] = 1); inboxSave(); renderLedger(true); };
$('ledgerList').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b) inboxAct(b.dataset.a, b.dataset.arg, b.dataset.id); });
new ResizeObserver(placeLedger).observe($('map')); window.addEventListener('resize', placeLedger);

// ================================================================ foreman chat
let CHATKEY = '', THINKWAS = false;
let FMAN = false;   // true while the side panel shows the Foreman chat instead of a machine
async function pollChat(){
  let d; try { d = await api('/api/chat'); } catch(e){ return; }
  if (THINKING && !d.thinking) SFX.chat();
  THINKING = d.thinking;
  $('commsState').textContent = d.thinking ? 'thinking ' + ago(d.thinking_for) : ''; $('commsTab').textContent = d.thinking && !FMAN ? '◈ foreman thinking…' : '';
  if (!FMAN && d.messages.length && CHATKEY && d.messages[d.messages.length-1].role !== 'user' && !d.thinking && THINKWAS) $('tabForeman').classList.add('new');
  THINKWAS = d.thinking;
  const key = d.messages.length + ':' + (d.messages.length ? d.messages[d.messages.length-1].ts : 0) + ':' + d.thinking;
  if (key === CHATKEY) return; CHATKEY = key;
  const el = $('chat');
  el.innerHTML = (d.messages.length ? '' : '<div class="msg c"><span class="ts">FOREMAN</span>Tell me what you need. Ask me to search anything and I’ll look it up and answer here; I can also open a site for you (try “tradingview qqq 5m”), check or restart any machine, and read its logs.</div>')
    + d.messages.map(m => `<div class="msg ${m.role==='user'?'u':'c'}"><span class="ts">${m.role==='user'?'YOU':'FOREMAN'} · ${hms(m.ts)}${m.model ? ' · ' + esc(m.model) : ''}</span>${esc(m.text)}</div>`).join('')
    + (d.thinking ? '<div class="msg c think">◈ working on it…</div>' : '');
  el.scrollTop = el.scrollHeight;
}
async function sendChat(){ const t = $('chatin').value.trim(); if (!t) return; const r = await api('/api/chat', {text: t}); if (!r.ok){ toast(r.error || 'failed'); return; } $('chatin').value = ''; pollChat(); }
$('chatSend').onclick = sendChat;
$('chatin').addEventListener('keydown', e => { if (e.key==='Enter' && !e.shiftKey){ e.preventDefault(); sendChat(); } });
async function loadModels(){
  let d; try { d = await api('/api/models'); } catch(e){ return; }
  if (!d || !d.foreman) return;
  const names = {claude: 'CLAUDE', gemini: 'GEMINI', codex: 'CHATGPT'}, sel = $('fmProv');
  for (const o of sel.options) o.textContent = names[o.value] + (d.installed && !d.installed[o.value] ? ' (not installed)' : '');
  sel.value = d.foreman.provider; sel.title = 'Foreman: ' + d.foreman.label + ' · Autopilot: ' + d.autopilot.label + ' · Builder: ' + d.builder.label;
}
$('fmProv').onchange = async e => {
  const r = await api('/api/models', {role: 'foreman', provider: e.target.value});
  if (!r.ok){ toast(r.error || 'failed'); } else toast(r.warning || ('Foreman now on ' + r.foreman.label));
  loadModels();
};
loadModels();
$('chatClear').onclick = async () => { if (await ask('Clear the chat history?', 'Clear')) { await api('/api/chat/clear', {}); CHATKEY=''; pollChat(); } };

// ================================================================ side panel
function showForeman(quiet){ FMAN = true; if (quiet !== true) setSide(true); ['buildview'].forEach(i => $(i).style.display = 'none');
  for (const n in TERMS) TERMS[n].el.classList.remove('on'); $('empty').style.display = 'none'; $('foremanview').style.display = 'flex';
  $('tabForeman').classList.add('on'); $('tabForeman').classList.remove('new'); $('tabBuilder').classList.remove('on'); $('commsTab').textContent = '';
  $('info').innerHTML = `<span class="t" style="color:var(--acc2)">FOREMAN</span><span class="m">ask, search, open sites, check or restart machines</span>`;
  $('controls').innerHTML = ''; $('controls')._key = ''; $('ovbox').hidden = true; $('statusbox').hidden = true; $('note').textContent = '';
  try { localStorage.setItem('bugworks.fman', '1'); } catch(e){}
  CHATKEY = ''; pollChat(); setTimeout(() => { $('chat').scrollTop = $('chat').scrollHeight; $('chatin').focus(); }, 30); }
$('tabForeman').onclick = () => showForeman();
$('tabBuilder').onclick = () => { const b = BOTS.find(x => x.kind === 'builder'); if (!b) return toast('No Builder machine in bots.json'); setSide(true); select(b.name); };
function select(name){
  FMAN = false; $('foremanview').style.display = 'none'; $('tabForeman').classList.remove('on');
  try { localStorage.setItem('bugworks.fman', '0'); } catch(e){}
  SEL = name; const b = BOTS.find(x => x.name === name), isBuild = b && b.kind === 'builder';
  $('buildview').style.display = isBuild ? 'flex' : 'none';
  if (isBuild) openTerm(name, $('bdlog')); else openTerm(name);
  for (const n in TERMS) TERMS[n].el.classList.toggle('on', n === name);
  $('empty').style.display = 'none'; $('tabBuilder').classList.toggle('on', !!isBuild); renderSide();
  if (isBuild){ pollBuild(); setTimeout(() => { const T = TERMS[name]; if (T) T.fit.fit(); $('breq').focus(); }, 30); return; }
  setTimeout(() => { const T = TERMS[name]; if (T){ T.fit.fit(); T.term.focus(); } }, 30);
}
// a short, plain description of what a machine runs ("paperbot.py", "claude", "watcher.py") instead of the full path + command chain
function shortCmd(b){ const cmd = String(b.cmd || ''), m = cmd.match(/[\w.-]+\.(py|sh|command|js)\b/);
  if (m) return m[0]; const w = cmd.trim().split(/\s+/)[0] || ''; return w.split('/').pop() || String(b.cwd || '').split('/').pop() || ''; }
// ---- the "Helpers" line on a station's panel: which Hub bugs help it, and their last verdict (read-only helpers)
function renderHelpers(){
  const el = $('helpers'); if (!el) return; const b = FMAN ? null : BOTS.find(x => x.name === SEL), d = HB.data;
  const list = b && d && (!b.kind || b.kind === 'bot') ? d.agents.map(a => ({a, ps: (a.posts || []).filter(p => p.bot === b.name || p.bot === '*')})).filter(x => x.ps.length) : [];
  el.classList.toggle('on', list.length > 0); if (!list.length){ el._k = ''; return; }
  const html = list.map(({a, ps}) => { const last = (d.posts || []).slice().reverse().find(p => p.agent === a.name && (p.bot === b.name)), out = Object.values(HB.bugs).some(g => g.name === a.name && g.postBot === b.name && g.loc === 'post');
    const v = out ? '<span class="go">HELPING NOW</span>' : last ? (last.ok ? (last.verdict ? `<span class="${last.verdict === 'OK' ? 'ok' : 'no'}">${esc(last.verdict)}</span>` : '<span class="ok">NOTE</span>') : '<span class="no">FAILED</span>') + ' ' + hms(last.ts) : '<span>NO REPORT YET</span>';
    return `<span class="hp" title="${esc(last && last.ok ? last.text : a.role)}"><canvas width="22" height="18" data-sp="${esc(a.species)}" data-col="${esc(a.color)}"></canvas><b style="color:${esc(a.color)}">${esc(a.name.toUpperCase())}</b> ${v}</span>`; }).join('');
  if (el._k === html) return; el._k = html; el.innerHTML = '<span>HELPERS</span>' + html;
  el.querySelectorAll('canvas').forEach(cv => { const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(hbBugImg(cv.dataset.sp, cv.dataset.col, 0, 1, 'n'), 0, 0); }); }
function renderSide(){
  renderHelpers();
  if (FMAN) return;
  const b = BOTS.find(x => x.name === SEL); if (!b) return;
  if (b.kind === 'builder'){ $('info').innerHTML = `<span class="t" style="color:${b.color}">BUILDER</span><span class="pill ${BUILD.running?'s-working':'s-idle'}">${BUILD.running?'building':'ready'}</span><span class="m">edits this app folder · undo any change</span>`;
    $('controls').innerHTML = ''; $('controls')._key = ''; $('ovbox').hidden = true; $('statusbox').hidden = true; $('note').textContent = ''; return; }
  $('info').innerHTML = `<span class="t" style="color:${b.color}">${esc(b.label.toUpperCase())}</span><span class="pill s-${b.state}">${b.busy_action ? 'running: '+esc(b.busy_action) : b.state}</span><span class="m" title="${esc(b.cwd)} $ ${esc(b.cmd)}">${esc(shortCmd(b))}</span>`;
  const ov = b.overseer || {level:'off'}, key = JSON.stringify([b.name,b.running,b.actions,b.busy_action,b.temp,ov.level,ov.running,b.pb_auto && [b.pb_auto.enabled, b.pb_auto.last_start_txt]]), c = $('controls');
  if (c._key !== key){ c._key = key; c.innerHTML = '';
    const add = (label, fn, cls, dis) => { const x = document.createElement('button'); x.textContent = label; if (cls) x.className = cls; x.disabled = !!dis; x.onclick = fn; c.appendChild(x); };
    add('▶ Start', () => act('start'), '', b.running); add('■ Stop', () => act('stop'), 'danger', !b.running); add('↻ Restart', () => act('restart'));
    add('Kill', async () => { if (await ask('Force-kill '+b.label+'?', 'Kill', true)) act('kill'); }, 'danger', !b.running); add('Clear', () => act('clear'));
    if (b.temp) add('Remove', () => act('remove'), 'danger');
    b.actions.forEach((a,i) => add(a.label, async () => { if (!a.confirm || await ask(`Run "${a.label}" for ${b.label}?`, a.label, true)) act('act'+i); }, a.confirm ? 'danger' : '', !!b.busy_action));
    if (b.pb_auto){ const l = document.createElement('span'); l.className = 'lbl'; l.textContent = 'AUTO-START'; c.appendChild(l);
      add(b.pb_auto.enabled ? 'on' : 'off', () => setPbAuto(!b.pb_auto.enabled), b.pb_auto.enabled ? 'on' : '');
      const s = document.createElement('span'); s.className = 'lbl'; s.textContent = b.pb_auto.last_start_txt ? 'last ' + b.pb_auto.last_start_txt : 'not yet'; c.appendChild(s); }
    if (ov.available){ const l = document.createElement('span'); l.className = 'lbl'; l.textContent = 'AUTOPILOT'; c.appendChild(l);
      for (const lv of ['off','advise','fix']) add(lv, () => setOv(lv), ov.level === lv ? 'on' : '');
      add(ov.running ? '◈ checking…' : '◈ Check now', () => runOv(), 'acc', ov.running); } }
  const box = $('ovbox');
  if (ov.available){ box.hidden = false; $('ovstate').textContent = ov.level === 'off' ? '· off' : (ov.running ? '· checking (' + ago(ov.running_for) + ')' : (ov.last_at ? '· last check ' + ago(ov.last_ago) + ' ago' : '· watching'));
    // keep it to one short line; the full finding shows on hover
    const vfull = String(ov.verdict || '').replace(/^\[[^\]]*\]\s*/, '').trim(), v1 = vfull.split('\n').map(s => s.trim()).find(Boolean) || '';
    $('ovverdict').textContent = v1 ? (v1.length > 110 ? v1.slice(0, 107) + '…' : v1) : (ov.level === 'off' ? 'Autopilot off.' : 'All good so far.');
    $('ovverdict').title = vfull; }
  else box.hidden = true;
  $('note').textContent = b.note || '';
  const sb = $('statusbox');
  if (b.status){ sb.hidden = false; sb.querySelector('summary').textContent = b.status.data ? `Status file (updated ${ago(b.status.age)} ago)` : `Status file: ${b.status.error}`; $('statuspre').textContent = b.status.data ? JSON.stringify(b.status.data, null, 2) : ''; } else sb.hidden = true;
}
async function act(a){ const r = await api(`/api/bots/${encodeURIComponent(SEL)}/${a}`, {}); if (!r.ok) toast(r.error || 'failed'); poll(); }
async function setPbAuto(enabled){ const r = await api('/api/paperbot/autostart', {enabled}); if (!r.ok) toast(r.error || 'failed'); else toast('Paper bot auto-start ' + (enabled ? 'on' : 'off')); poll(); }
function pbAutoLedger(){   // auto-start lines from the engine go into the Ledger once each
  const pb = BOTS.find(x => x.name === 'paperbot'); if (!pb || !pb.pb_auto) return;
  let seen = 0; try { seen = +localStorage.getItem('bugworks.pbseen') || 0; } catch(e){}
  const fresh = pb.pb_auto.events.filter(e => e.id > seen); if (!fresh.length) return;
  fresh.forEach(e => ledgerAdd(pb, e.text, e.kind === 'alert' ? 'alert' : 'line', e.ts, true));
  try { localStorage.setItem('bugworks.pbseen', String(fresh[fresh.length - 1].id)); } catch(e){}
  ledgerSave(); renderLedger(true); }
async function setOv(level){ const r = await api(`/api/bots/${encodeURIComponent(SEL)}/overseer`, {level}); if (!r.ok) toast(r.error || 'failed'); poll(); }
async function runOv(question){ const r = await api(`/api/bots/${encodeURIComponent(SEL)}/ask`, {question: question || ''}); toast(r.ok ? '◈ A mechanic is on the way…' : (r.error || 'failed')); poll(); }
$('askBtn').onclick = () => { const q = $('ask').value.trim(); if (q){ runOv(q); $('ask').value = ''; } };
$('ask').addEventListener('keydown', e => { if (e.key === 'Enter') $('askBtn').onclick(); });

function openTerm(name, parent){
  if (TERMS[name]) return;
  const el = document.createElement('div'); el.className = 'term'; (parent || $('terms')).appendChild(el);
  const term = new Terminal({fontFamily: '"SF Mono", ui-monospace, Menlo, monospace', fontSize: 12.5, cursorBlink: true, scrollback: 8000,
    theme: {background:'#0b0810', foreground:'#ebe4d2', cursor:'#ff9f1c', selectionBackground:'#ff9f1c44', black:'#242322', brightBlack:'#8f887a', red:'#e5484d', green:'#9bc47a', yellow:'#e0c34a', blue:'#7fb0d6', magenta:'#b78ad9', cyan:'#7cc5c0', white:'#ebe4d2'}});
  const fit = new FitAddon.FitAddon(); term.loadAddon(fit); term.open(el);
  const T = TERMS[name] = {term, fit, el, ws: null};
  const sendResize = () => { if (T.ws && T.ws.readyState === 1) T.ws.send(JSON.stringify({t:'resize', rows: term.rows, cols: term.cols})); };
  const connect = () => { const ws = T.ws = new WebSocket(`ws://${location.host}/ws/${encodeURIComponent(name)}`); ws.binaryType = 'arraybuffer';
    ws.onopen = () => { term.reset(); sendResize(); }; ws.onmessage = e => term.write(new Uint8Array(e.data)); ws.onclose = () => { if (TERMS[name]) setTimeout(connect, 1500); }; };
  term.onData(d => { if (T.ws && T.ws.readyState === 1) T.ws.send(JSON.stringify({t:'in', d})); });
  term.onResize(sendResize);
  new ResizeObserver(() => { if (el.classList.contains('on')) fit.fit(); }).observe($('terms'));
  connect();
}

// ================================================================ builder (the app edits itself)
let BUILD = {running:false, request:'', history:[], queue:[], active:[]}, BHKEY = '', BQKEY = '', BLEDGER = {seen: new Set(), seeded: false};
// the Builder team: Planner -> Editor -> Checks -> Reviewer (-> Retry), each with the model that did it, the plan steps ticking off, and Claude calls saved
const TEAM_KEYS = [['planner', 'PLANNER'], ['editor', 'EDITOR'], ['checks', 'CHECKS'], ['reviewer', 'REVIEW'], ['retry', 'RETRY']];
const teamHtml = t => t ? `<div class="tm">` + TEAM_KEYS.filter(([k]) => t[k] && (k !== 'retry' || t[k].model)).map(([k, l]) => `<span class="tm-${t[k].state}" title="${esc(t[k].model || '')}${t[k].secs ? ' · ' + t[k].secs + 's' : ''}">${l} · ${esc(t[k].model || '—')}</span>`).join('') + `</div>` : '';
const stepsHtml = st => st && st.length ? `<div class="stp">` + st.map(x => `<div class="${x.done ? 'on' : ''}">${x.done ? '☑' : '☐'} ${esc(x.t)}</div>`).join('') + `</div>` : '';
const savedHtml = x => `<div class="sv">Claude calls: ${x.claude_calls | 0} · saved: ${x.saved | 0}</div>`;
function buildLedger(){   // one Ledger line per finished build: which models did the work and how many Claude calls were saved
  if (!BLEDGER.seeded){ BUILD.history.forEach(x => { if (x.status !== 'building') BLEDGER.seen.add(x.id); }); BLEDGER.seeded = true; return; }
  let any = false; BUILD.history.forEach(x => { if (x.status === 'building' || !x.team || BLEDGER.seen.has(x.id)) return; BLEDGER.seen.add(x.id); any = true;
    const t = x.team, m = k => (t[k] && t[k].model) || '-';
    ledgerAdd({name: 'build-usage', label: 'BUILDER', color: '#ff7a1a'}, `${x.status === 'done' ? 'built' : 'failed'} “${String(x.request).slice(0, 40)}” · planner ${m('planner')} · editor ${m('editor')}${t.retry && t.retry.model ? ' → ' + t.retry.model : ''} · review ${m('reviewer')} · Claude calls ${x.claude_calls | 0}, saved ${x.saved | 0}`, x.status === 'done' ? 'line' : 'alert', Date.now() / 1000); });
  if (any){ ledgerSave(); renderLedger(true); } }
const BHOPEN = new Set();   // history items the user expanded
async function pollBuild(){
  const was = BUILD.running; let nb; try { nb = await api('/api/build'); } catch(e){ return; }
  if (!nb || !Array.isArray(nb.history)) return; BUILD = nb; BUILD.queue = BUILD.queue || []; BUILD.active = BUILD.active || [];
  if (!was && BUILD.running) SFX.forge();
  conSync(); buildLedger();
  $('bdstat').textContent = BUILD.running ? (BUILD.active.length > 1 ? `⚒ ${BUILD.active.length} builds running at once for ${ago(BUILD.running_for)}…` : `⚒ building for ${ago(BUILD.running_for)}… you can keep using everything`) : (BUILD.restarting ? 'Restarting the engine to load the change…' : (BUILD.deferred ? BUILD.deferred + ' · the ⟳ Engine button restarts it now (it asks first)' : ''));
  $('bbstop').style.display = BUILD.running ? '' : 'none';
  const qk = JSON.stringify([BUILD.active.map(a => [a.id, a.phase, a.team, a.steps, a.claude_calls, a.saved]), BUILD.queue.map(x => x.id)]);
  if (qk !== BQKEY){ BQKEY = qk;
    $('bdq').innerHTML = BUILD.running || BUILD.queue.length ? `<div class="qh">BUILDING NOW</div>` + (BUILD.running ? BUILD.active.map(a => `<div class="qr now"><span title="${esc(a.request)}">⚒ ${esc(a.request)}</span><em>${esc(a.phase === 'waiting' ? 'waiting for files' : a.phase)}</em></div>${teamHtml(a.team)}${stepsHtml(a.steps)}${savedHtml(a)}`).join('') : '<div class="qr"><span style="color:var(--dim)">starting the next one…</span></div>')
      + (BUILD.queue.length ? `<div class="qh">UP NEXT</div>` + BUILD.queue.map((x, i) => `<div class="qr"><span title="${esc(x.request)}">${i + 1}. ${esc(x.request)}</span><button data-dq="${esc(x.id)}" title="Remove from the queue">✕</button></div>`).join('') : '') : '';
    $('bdq').querySelectorAll('[data-dq]').forEach(el => el.onclick = async () => { await api('/api/build/dequeue', {id: el.dataset.dq}); pollBuild(); }); }
  const key = JSON.stringify(BUILD.history.map(x => [x.id, x.status])); if (key === BHKEY) return; BHKEY = key;
  $('bdhist').innerHTML = BUILD.history.length ? BUILD.history.map(x => { const rq = String(x.request), sh = (rq.length > 80 ? rq.slice(0, 80) + '…' : rq).split('\n').join(' ');
      return `<div class="bh${BHOPEN.has(x.id) ? ' open' : ''}" data-bh="${esc(x.id)}"><div class="r"><span class="chip st-${x.status.split(' ')[0]}">${esc(x.status.toUpperCase())}</span><span class="w">${hms(x.ts)}</span><span class="q" title="Click to expand">${esc(sh)}</span>${x.status === 'done' ? `<button data-undo="${x.id}">Undo</button>` : ''}</div><div class="x"><div class="full">${esc(rq)}</div>${x.summary ? `<div class="s">${esc(x.summary)}</div>` : ''}${x.team ? teamHtml(x.team) + savedHtml(x) : ''}${x.files && x.files.length ? `<div class="f">changed: ${esc(x.files.join(', '))}</div>` : ''}</div></div>`; }).join('')
    : '<div class="bh" style="color:var(--dim)">Nothing built yet. Ideas: “add a Robinhood positions machine”, “show the paper bot P&L in its furnace”, “add a button that runs Bot Status every hour”.</div>';
  $('bdhist').querySelectorAll('[data-bh]').forEach(el => el.onclick = e => { if (e.target.closest('button')) return; const id = el.dataset.bh; if (BHOPEN.has(id)) BHOPEN.delete(id); else BHOPEN.add(id); el.classList.toggle('open'); });
  $('bdhist').querySelectorAll('[data-undo]').forEach(el => el.onclick = async () => { if (!await ask('Undo this change? The app goes back to how it was right before it.', 'Undo')) return; const r = await api('/api/build/undo', {id: el.dataset.undo}); toast(r.ok ? (r.deferred ? 'Undone — ' + r.deferred : 'Undone. Rebuilding the old version…') : (r.error || 'failed')); pollBuild();
    if (r.ok) conUndo(BUILD.history.find(x => x.id === el.dataset.undo), r.changed || [], r.deferred); });
}
$('bbuild').onclick = async () => { const q = $('breq').value.trim(); if (!q) return toast('Describe what to build'); const r = await api('/api/build', {request: q}); if (!r.ok) return toast(r.error || 'failed'); $('breq').value = ''; toast(r.queued ? `⚒ Queued (#${r.position}). It starts when the current build ends` : '⚒ The Builder is on it'); pollBuild(); };
$('breq').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) $('bbuild').onclick(); });
$('bbstop').onclick = async () => { if (await ask('Stop the current build? Anything it already changed gets rolled back.', 'Stop', true)){ await api('/api/build/stop', {}); pollBuild(); } };

// ================================================================ city construction: Builder updates as a building site (no auto reload)
// A running build = scaffolding + crane + ants on the building it touches (or an empty lot for a new building). Finished = "update ready"
// banner, ribbon on the crane, and NOTHING reloads until the owner taps "Open it": then the screen turns into a blueprint, the state is saved
// to sessionStorage, the page reloads and restores it, and the ribbon is cut. If the engine restarts, a "city rebooting" overlay keeps the page up.
const RM = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ENG = {down: false, t0: 0, wentDown: 0, logAt: 0, log: [], failed: false};
const CON = {sites: [], handled: new Set(), init: false, later: false, applying: false, tailed: false};
const CONF = [];
let RIB = null, PEND_FAN = 0, RST = null;
try { RST = JSON.parse(sessionStorage.getItem('bugworks.restore') || 'null'); sessionStorage.removeItem('bugworks.restore'); } catch(e){}
if (RST){ if (RST.sel) SEL = RST.sel; if (RST.view) VIEW = RST.view; setTimeout(fadeBp, 7000); }   // safety: never leave the blueprint up
const hashStr = s => Math.abs([...String(s)].reduce((a, ch) => (a*31 + ch.charCodeAt(0)) | 0, 7));
const oneLine = s => { s = String(s || '').replace(/\s+/g, ' ').trim(); const m = s.match(/^.*?[.!?](\s|$)/); return (m ? m[0].trim() : s).slice(0, 110) || 'the app was updated'; };
const fmtDur = s => { s = Math.max(0, Math.floor(s)); return s >= 60 ? `${Math.floor(s/60)}M ${String(s%60).padStart(2, '0')}S` : `${s}S`; };
const PH_IDX = {planning: 1, editing: 2, checking: 3, done: 4}, PH_LBL = {planning: 'PLANNING', editing: 'EDITING FILES', checking: 'CHECKING', done: 'DONE'};
const NEWB_RE = /\b(new|another|extra)\s+(building|zone|sector|station|lot)\b|\badd\s+(a|an|another)?\s*(new\s+)?(building|zone|sector|station|machine|bot|watcher)\b/i;
function conTarget(req, files){
  req = String(req || '').toLowerCase(); files = files || [];
  if (NEWB_RE.test(req)) return {type: 'lot'};
  for (const z of (G.zones || [])){ const names = (z.hubz ? ['hub'] : [z.g, ...z.bots.map(b => b.label), ...z.bots.map(b => b.name)]).map(s => String(s || '').toLowerCase()).filter(s => s.length > 2);
    if (names.some(n => req.includes(n))) return {type: 'bld', g: z.g}; }
  const fb = BOTS.find(x => x.kind === 'builder'), fg = fb ? fb.group : null;
  const server = files.some(f => /server\.py|Start Engine/.test(f)) || /\b(server|engine|api|backend|endpoint|python|restart|queue)\b/.test(req);
  if (server || !SEL || !zoneOf(SEL)) return fg ? {type: 'bld', g: fg} : {type: 'lot'};
  return {type: 'bld', g: zoneOf(SEL)};
}
function siteRect(s){
  const T = s.target || {};
  if (T.type === 'bld'){ const B = (G.blds || []).find(q => q.z.g === T.g); if (B) return {x: B.bx, y: B.by, w: B.bw, h: B.bh, base: B.base, lot: false}; }
  const h = G.hub; if (!h) return null; const w = 56, hh = 30; let x = h.x + h.w + 22; if (x + w > G.W - 4) x = h.x - 22 - w; x = Math.max(4, x);
  return {x, y: G.plazaY + 6, w, h: hh, base: G.plazaY + 6 + hh, lot: true};
}
function newSite(id, state, target, extra){ return Object.assign({id, state, target, t0: Date.now(), tb: Date.now(), parts: [], hit: {}, seed: hashStr(id), down0: ENG.wentDown, phase: 'planning'}, extra || {}); }
function conSync(){
  const now = Date.now();
  if (!CON.init){ BUILD.history.forEach(x => { if (x.status !== 'building') CON.handled.add(x.id); }); CON.init = true; }
  if (BUILD.restarting && !CON.tailed){ CON.tailed = true; fetchLogTail(); } else if (!BUILD.restarting) CON.tailed = false;
  if (BUILD.running && BUILD.id){
    let s = CON.sites.find(q => q.id === BUILD.id);
    if (!s){ s = newSite(BUILD.id, 'building', conTarget(BUILD.request, BUILD.touched)); CON.sites.push(s); }
    s.tb = now - (BUILD.running_for || 0)*1000; s.phase = BUILD.phase || 'planning'; s.req = BUILD.request;
    if (s.phase === 'planning') s.target = conTarget(BUILD.request, BUILD.touched); else if (BUILD.touched && BUILD.touched.length) s.target = conTarget(BUILD.request, BUILD.touched);
  }
  for (const x of BUILD.history){
    if (x.status === 'building' || CON.handled.has(x.id)) continue; CON.handled.add(x.id);
    const ok = x.status === 'done' && x.files && x.files.length; let s = CON.sites.find(q => q.id === x.id);
    if (!s){ if (!ok) continue; s = newSite(x.id, 'building', null); CON.sites.push(s); }
    if (ok){ Object.assign(s, {state: 'ready', summary: x.summary, files: x.files, took: x.took, target: conTarget(x.request, x.files), restart: !BUILD.deferred && x.files.some(f => /server\.py|Start Engine/.test(f)), deferred: BUILD.deferred || ''}); CON.later = false; SFX.done(); }
    else { Object.assign(s, {state: 'fail', tf: now, parts: [], reason: oneLine(x.summary) || 'no changes were made'}); SFX.stop(); if (x.status === 'failed') toast('Build rolled back: ' + oneLine(x.summary)); }
  }
  conBanner();
}
function conUndo(e, changed, deferred){
  const s = newSite('undo-' + Date.now(), 'reverse', conTarget(e && e.request, (e && e.files) || changed), {restart: !deferred && (changed || []).some(f => /server\.py|Start Engine/.test(f)), deferred: deferred || ''}); CON.sites.push(s);
  setTimeout(() => applyUpdate({reverse: true, site: s}), RM() ? 300 : 1900);
}
function conBanner(){
  const el = $('ubanner'), rs = CON.sites.filter(s => s.state === 'ready'), r = rs[rs.length - 1], on = !!r && !CON.later && !CON.applying;
  if (r) el.querySelector('.t').innerHTML = `<b>Update ready:</b> ${esc(oneLine(r.summary))}` + (r.deferred || BUILD.deferred ? ` <i style="opacity:.8">· ${esc(r.deferred || BUILD.deferred)}</i>` : '') + (CON.autoAt && on ? ` <i style="opacity:.7">· opening in ${Math.max(0, Math.ceil((CON.autoAt - Date.now()) / 1000))}s</i>` : '');
  el.classList.toggle('on', on); conPill(); conAuto(on);
}
// AUTO-OPEN (the owner: 'auto refresh when it's done'): once every running build has finished, open the update by itself after a 6 s countdown.
// Waits while you're typing (input/textarea focused) and never fires after you press Later.
function conAuto(on){ const busy = CON.sites.some(s => s.state === 'building' || s.state === 'reverse'), ae = document.activeElement, typing = ae && /INPUT|TEXTAREA/.test(ae.tagName) && ae.type !== 'checkbox';
  if (!on || CON.later || CON.applying || busy){ CON.autoAt = 0; return; }
  if (!CON.autoAt) CON.autoAt = Date.now() + 6000;
  if (typing){ CON.autoAt = Math.max(CON.autoAt, Date.now() + 3000); return; }
  if (Date.now() >= CON.autoAt){ CON.autoAt = 0; applyUpdate({}); } }
setInterval(() => { if ($('ubanner').classList.contains('on') || CON.autoAt) conBanner(); }, 1000);
function conPill(){
  const el = $('cpill'), b = CON.sites.find(s => s.state === 'building' || s.state === 'reverse'), r = CON.sites.filter(s => s.state === 'ready').pop(); let html = '', cls = '';
  if (r){ cls = 'ready'; html = '✔ UPDATE READY · click to open'; }
  else if (b && VIEW !== 'city'){ const i = b.state === 'reverse' ? 2 : (PH_IDX[b.phase] || 1);
    html = `⚒ BUILDING <span class="seg">${[1, 2, 3, 4].map(k => `<i class="${k <= i ? 'on' : ''} ${k === i ? 'cur' : ''}"></i>`).join('')}</span> ${b.state === 'reverse' ? 'REVERTING' : PH_LBL[b.phase] || ''} · ${fmtDur((Date.now() - b.tb)/1000)}`; }
  el.className = cls; el.style.display = html ? 'flex' : 'none'; if (el._h !== html){ el._h = html; el.innerHTML = html; }
}
setInterval(conPill, 1000);
$('cpill').onclick = () => { if (CON.sites.some(s => s.state === 'ready')){ CON.later = false; conBanner(); } };
$('ubOpen').onclick = () => applyUpdate({});
$('ubLater').onclick = () => { CON.later = true; conBanner(); };

// ---- drawing: the ant (yellow hard hat), scaffolding, barriers, crane, sign
function antDraw(c, x, y, d, step, o){
  o = o || {}; c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(d < 0 ? -1 : 1, 1); const P = (a, b, w, h, col) => px(c, a, b, w, h, col), f = step ? 1 : 0;
  P(-5, 0, 10, 1, 'rgba(0,0,0,.4)'); P(-3 + f, -1, 1, 1, INK); P(0, -1, 1, 1, INK); P(2 - f, -1, 1, 1, INK);
  P(-6, -5, 5, 4, INK); P(-5, -4, 3, 2, '#7a3f2a'); P(-5, -4, 1, 1, '#a85a3a'); P(-2, -5, 4, 4, INK); P(-1, -4, 2, 2, '#7a3f2a');
  P(2, -6, 4, 5, INK); P(3, -5, 2, 3, '#7a3f2a'); P(4, -4, 1, 1, '#fff'); P(2, -9, 5, 3, INK); P(3, -8, 3, 1, '#ffd34a'); P(2, -7, 5, 1, '#ffb627');
  if (o.carry === 'beam'){ P(-5, -13, 12, 3, INK); P(-4, -12, 10, 1, '#d9a84a'); P(-1, -12, 1, 1, '#ff7a1a'); P(3, -12, 1, 1, '#ff7a1a'); }
  if (o.carry === 'tool'){ P(-4, -12, 6, 4, INK); P(-3, -11, 4, 2, '#c0461a'); P(-2, -13, 2, 1, INK); }
  if (o.hammer === 1){ P(6, -14, 1, 6, '#a9753a'); P(5, -15, 4, 3, INK); P(6, -14, 2, 1, '#c9ccd1'); }
  else if (o.hammer === 0){ P(6, -6, 5, 1, '#a9753a'); P(10, -8, 3, 4, INK); P(10, -7, 2, 1, '#c9ccd1'); }
  if (o.barrow){ P(6, -3, 3, 1, INK); P(8, -6, 7, 4, INK); P(9, -5, 5, 1, '#9a5a3a'); P(9, -4, 5, 1, '#c0461a'); P(14, -3, 3, 3, INK); P(15, -2, 1, 1, '#bbb'); }
  c.restore();
}
function scaffold(c, R, H, k){
  // thin scaffolding at the two SIDES only, so the facade, windows and door stay visible
  const x0 = R.x - 3, x1 = R.x + R.w + 2, top = R.base - Math.round(H*k), sw = 5;
  for (const sx of [x0, x1 - sw]){
    px(c, sx - 1, top, 3, R.base - top + 1, INK); px(c, sx, top, 1, R.base - top, '#c8903c'); px(c, sx + sw - 1, top, 3, R.base - top + 1, INK); px(c, sx + sw, top, 1, R.base - top, '#c8903c');
    for (let y = R.base - 9; y >= top; y -= 9){
      for (let j = 0; j < 9; j++) px(c, sx + 1 + (((R.base - y)/9) % 2 ? j*(sw - 1)/9 : (sw - 1) - j*(sw - 1)/9), y + j, 1, 1, '#8a5a1f');
      px(c, sx - 1, y - 1, sw + 4, 3, INK); px(c, sx, y, sw + 2, 1, '#e8c070'); } }
}
function barrier(c, x0, x1, y){
  px(c, x0, y - 1, x1 - x0, 5, INK); for (let x = x0; x < x1; x += 4) px(c, x, y, Math.min(4, x1 - x), 3, ((x - x0) >> 2) & 1 ? '#f4ecd8' : '#ff7a1a');
  px(c, x0, y - 3, 2, 8, INK); px(c, x1 - 2, y - 3, 2, 8, INK); px(c, x0, y - 3, 1, 3, '#ff7a1a'); px(c, x1 - 2, y - 3, 1, 3, '#ff7a1a');
}
function craneDraw(c, s, R, t, rm, alpha){
  const ready = s.state === 'ready', cxB = R.x + R.w/2; let mx = R.x + R.w + 9; if (mx > G.W - 6) mx = R.x - 9; mx = Math.round(Math.max(6, Math.min(G.W - 6, mx)));
  const dir = mx > cxB ? -1 : 1, top = Math.max(8, R.base - (R.lot ? 48 : R.h + 22));
  c.save(); c.globalAlpha = alpha;
  px(c, mx - 2, top, 5, R.base - top + 2, INK); px(c, mx - 1, top, 3, R.base - top + 1, '#ff7a1a');
  for (let y = top; y < R.base; y += 4){ px(c, mx - 1, y, 3, 1, '#f4ecd8'); px(c, mx - 1 + (((y - top)/4) & 1)*2, y + 1, 1, 2, '#c0461a'); }
  const len = ready ? Math.abs(mx - cxB) : (rm ? 18 : 10 + 16*(.5 + .5*Math.sin(t*.55 + s.seed))), jx = Math.round(mx + dir*len), a = mx - dir*8, lo = Math.min(a, jx), hi = Math.max(a, jx);
  px(c, mx - 3, top - 4, 7, 4, INK); px(c, mx - 2, top - 3, 5, 2, '#ffd166'); px(c, lo - 1, top - 1, hi - lo + 3, 3, INK); px(c, lo, top, hi - lo + 1, 1, '#ff7a1a');
  px(c, a - 2, top - 1, 5, 5, INK); px(c, a - 1, top, 3, 3, '#6b6478');
  const cl = ready ? 16 : 12 + (rm ? 0 : Math.round(5*Math.sin(t*1.3 + s.seed))), y = top + 1 + cl; px(c, jx, top + 2, 1, cl, '#e8dcc0');
  if (ready){ const sx = rm ? 0 : Math.round(Math.sin(t*2)); px(c, jx - 12 + sx, y - 1, 24, 6, INK); px(c, jx - 11 + sx, y, 22, 4, '#e53b3b'); px(c, jx - 11 + sx, y, 22, 1, '#ff8a8a');
    px(c, jx - 4 + sx, y + 5, 3, 5, INK); px(c, jx - 3 + sx, y + 5, 1, 4, '#e53b3b'); px(c, jx + 2 + sx, y + 5, 3, 5, INK); px(c, jx + 3 + sx, y + 5, 1, 4, '#e53b3b'); px(c, jx - 1 + sx, y - 3, 3, 4, INK); px(c, jx + sx, y - 2, 1, 2, '#ffd166'); }
  else { px(c, jx - 6, y, 12, 4, INK); px(c, jx - 5, y + 1, 10, 1, '#d9a84a'); px(c, jx - 5, y + 2, 10, 1, '#8a5a1f'); }
  c.restore();
}
function wrapTxt(s, n, max){ const out = []; let cur = ''; for (const w of String(s).toUpperCase().split(/\s+/)){ if ((cur + ' ' + w).trim().length > n){ if (cur) out.push(cur); cur = w.slice(0, n); } else cur = (cur + ' ' + w).trim(); } if (cur) out.push(cur);
  if (out.length > max){ out.length = max; out[max - 1] = out[max - 1].slice(0, Math.max(1, n - 3)) + '...'; } return out; }
// compact hanging sign ABOVE the roof (never over the facade): max ~3 short words; full details on hover / click (CON.signs is read by the mouse handlers below)
const CON_SIGNS = [];
function conSignWords(s){
  const st = s.state; if (st === 'fail') return 'ROLLED BACK'; if (st === 'ready') return 'UPDATE READY'; if (st === 'reverse') return 'REVERTING';
  const sec = Math.max(0, Math.floor((Date.now() - s.tb)/1000)); return 'BUILDING ' + (sec >= 60 ? Math.floor(sec/60) + 'M' : sec + 'S'); }
function conSignInfo(s){
  const st = s.state; if (st === 'fail') return 'Rolled back: ' + (s.reason || 'no changes were made');
  if (st === 'ready') return 'Update ready: ' + oneLine(s.summary || '') + (s.took ? ' (built in ' + fmtDur(s.took) + ')' : '');
  if (st === 'reverse') return 'Reverting to the old version';
  return 'Under construction (' + (PH_LBL[s.phase] || 'PLANNING').toLowerCase() + '): ' + oneLine(s.req || '');
}
function conSign(c, s, R, t, rm){
  const st = s.state, label = conSignWords(s), W = tw(label) + 8, H = 11, cx = R.x + Math.floor(R.w/2), x = Math.round(Math.max(2, Math.min(G.W - W - 2, cx - W/2))),
    y = Math.round(Math.max(HDR + 2, (R.lot ? R.y - 4 : R.y - 16) - H)), blink = rm || Math.floor(t*2) % 2;
  const col = st === 'fail' ? '#ff6b6b' : st === 'ready' ? '#7cf0a0' : (blink ? '#ffd166' : '#c9a24a');
  px(c, x + 3, y + H, 1, 4, INK); px(c, x + W - 4, y + H, 1, 4, INK);          // two short chains hang it from the roofline
  px(c, x - 1, y - 1, W + 2, H + 2, INK); px(c, x, y, W, H, '#241a2c'); px(c, x, y, W, 1, st === 'fail' ? '#ff6b6b' : '#ffd166');
  text(c, label, x + Math.floor(W/2), y + 3, col, 'center', null);
  CON_SIGNS.push({x, y, w: W, h: H + 4, info: conSignInfo(s), ready: st === 'ready'});
}
function conSiteDraw(c, s, R, t, dt, rm){
  const now = Date.now(), st = s.state, fall = st === 'fail' || st === 'cut', f = fall ? (now - s.tf)/1000 : 0, age = (now - s.t0)/1000;
  const rise = (rm || fall) ? 1 : Math.min(1, age/(st === 'reverse' ? 1.4 : 1.6)), H = R.lot ? 26 : Math.max(24, Math.min(R.h + 4, R.base - 20)), cxB = R.x + Math.floor(R.w/2);
  if (!fall || f < 1.5){
    c.save(); if (fall){ c.globalAlpha = Math.max(0, 1 - f/1.5); if (!rm) c.translate(0, Math.round(f*f*22)); } scaffold(c, R, H, rise); c.restore();
    craneDraw(c, s, R, t, rm, fall ? Math.max(0, 1 - f/1.5) : 1); }
  if (R.lot && !(fall && f > 6)){ px(c, R.x, R.base - 2, R.w, 2, '#6b4a3a'); for (let x = R.x; x < R.x + R.w; x += 6) px(c, x, R.base - 4, 3, 1, '#8a6a4a'); }
  if (!fall || f < 1.5) barrier(c, R.x - 4, R.x + R.w + 4, R.base - (R.lot ? 3 : 4));
  // the ants (the sign is drawn after them so its text is never covered)
  const n = 3 + (s.seed % 3), gy = R.base + 3;
  for (let i = 0; i < n; i++){
    if (st === 'ready' && typeof nlNightNow === 'function' && nlNightNow()) continue;   // nobody stands around a finished site at night: the crew is out or home (night.js)
    const role = i % 3; let x, y = gy, d = 1, step = rm ? 0 : Math.floor(t*6) % 2; const o = {};
    if (st === 'fail'){ if (f > 5) continue; x = cxB - 12 + i*7 - f*16; d = -1; o.carry = i % 2 ? 'beam' : 'tool'; }
    else if (st === 'ready' || st === 'cut'){ if (st === 'cut' && f > 4) continue; x = R.x + 6 + (i + .5)*(R.w - 12)/n; y = gy - (rm || Math.floor(t*3 + i) % 2 ? 0 : 2); step = 0; }
    else if (role === 1){ const lvl = 1 + (i % 2); x = R.x + 5 + ((i*13) % Math.max(8, R.w - 10)); if (H*rise >= 9*lvl + 2) y = R.base - 9*lvl; else y = gy; step = 0;
      const hv = rm ? 0 : Math.floor(t*3 + i*.7) % 2; o.hammer = hv; if (!rm && s.hit[i] !== hv){ if (s.hit[i] !== undefined && hv === 0) for (let k = 0; k < 5; k++) s.parts.push({x: x + 11, y: y - 5, vx: 10 + Math.random()*26, vy: -22 - Math.random()*26, g: 90, l: .4 + Math.random()*.4}); s.hit[i] = hv; } }
    else { const p = rm ? .5 : (t*(role === 0 ? .09 : .055) + i*.31) % 1, tri = p < .5 ? p*2 : 2 - p*2; x = R.x - 12 + tri*(R.w + 24); d = p < .5 ? 1 : -1; if (rm) step = 0;
      if (role === 0) o.carry = d > 0 ? 'beam' : null; else o.barrow = true; }
    antDraw(c, x, y, d, step, o);
  }
  // sparks + dust
  if (fall && !rm && !s.dusted && f > .5){ s.dusted = true; for (let k = 0; k < 28; k++) s.parts.push({x: R.x + Math.random()*R.w, y: R.base, vx: (Math.random() - .5)*34, vy: -6 - Math.random()*16, g: -2, l: .9 + Math.random()*.6, l0: 1.4, dust: true}); }
  for (const p of s.parts){ p.l -= dt; p.vy += (p.g === undefined ? 60 : p.g)*dt; p.x += p.vx*dt; p.y += p.vy*dt; }
  s.parts = s.parts.filter(p => p.l > 0).slice(-80);
  for (const p of s.parts){ if (p.dust){ const k = p.l/p.l0, z = k > .5 ? 3 : k > .25 ? 2 : 1; px(c, p.x, p.y, z, z, k > .4 ? '#a89fb8' : '#6a6280'); } else px(c, p.x, p.y, 1, 1, p.l > .2 ? '#fff1a8' : '#ff9f1c'); }
  if (st === 'cut' && !rm && f < 1.6){ const q = f*f*30; px(c, cxB - 12 - f*10, R.y - 4 + q, 11, 3, '#e53b3b'); px(c, cxB + 1 + f*10, R.y - 4 + q, 11, 3, '#e53b3b'); }
  if (st !== 'cut') conSign(c, s, R, t, rm);
}
// hover shows the full sign text (canvas tooltip); click toasts it, a click on UPDATE READY opens the update banner
function conSignAt(e){ if (VIEW !== 'city' || !CON_SIGNS.length) return null; const r = $('mapc').getBoundingClientRect(), x = (e.clientX - r.left)/G.S, y = (e.clientY - r.top)/G.S;
  return CON_SIGNS.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) || null; }
$('mapc').addEventListener('mousemove', e => { const q = conSignAt(e), cv = $('mapc'); if (q){ if (cv.title !== q.info) cv.title = q.info; } else if (cv.title) cv.title = ''; });
$('mapc').addEventListener('click', e => { const q = conSignAt(e); if (!q) return; toast(q.info); if (q.ready){ CON.later = false; conBanner(); } }, true);
const POPC = document.createElement('canvas');
function popRect(c, R, k){ const sx = R.x - 4, sy = R.y - 10, sw = R.w + 8, sh = R.h + 14; POPC.width = sw; POPC.height = sh; POPC.getContext('2d').drawImage(c.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  const dw = sw*k, dh = sh*k; c.drawImage(POPC, Math.round(sx + sw/2 - dw/2), Math.round(sy + sh - dh), Math.round(dw), Math.round(dh)); }
function conDraw(c, t, dt, items){
  const rm = RM(), now = Date.now();
  CON_SIGNS.length = 0;
  CON.sites = CON.sites.filter(s => !(s.state === 'fail' && now - s.tf > 600000) && !(s.state === 'cut' && now - s.tf > 5000));   // ROLLED BACK signs go away after 10 min
  for (const s of CON.sites){ const R = siteRect(s); if (!R) continue;
    items.push({y: R.base + 5, f: () => conSiteDraw(c, s, R, t, dt, rm)});
    if (s.state === 'cut' && !rm && !R.lot){ const p = (now - s.tf)/1000/.9; if (p < 1) items.push({y: 9500, f: () => popRect(c, R, 1 + .13*Math.sin(p*Math.PI)*(1 - p*.3))}); }
    else if (s.state === 'cut' && rm && now - s.tf < 1200) glowAt(c, R.x + R.w/2, R.y + R.h/2, 30, '#ffd166', .25*(1 - (now - s.tf)/1200)); }
}
function confettiBurst(x, y, n){ if (RM()) return; const cols = ['#ff6b6b', '#ffd166', '#7cf0a0', '#7fb0d6', '#b78ad9', '#f4ecd8']; for (let i = 0; i < n; i++) CONF.push({x, y, vx: (Math.random() - .5)*110, vy: -30 - Math.random()*70, l: 2 + Math.random(), col: cols[i % cols.length], ph: Math.random()*6}); }
function confettiDraw(c, dt){ if (!CONF.length) return; for (const p of CONF){ p.l -= dt; p.vy += 80*dt; p.vx *= .99; p.x += p.vx*dt + Math.sin(p.l*6 + p.ph)*.4; p.y += p.vy*dt; if (p.vy > 40) p.vy = 40; }
  for (let i = CONF.length - 1; i >= 0; i--) if (CONF[i].l <= 0 || CONF[i].y > G.H + 4) CONF.splice(i, 1); for (const p of CONF) px(c, p.x, p.y, 2, Math.floor(p.l*5 + p.ph) % 2 ? 2 : 1, p.col); }
function ribbonTick(){
  if (!RIB || RIB.started || !G.ready) return; RIB.started = true; const now = Date.now(); let tg = RIB.target || {type: 'lot'};
  if (tg.type === 'lot'){ const z = (G.zones || []).find(q => !q.hubz && !(RIB.groups || []).includes(q.g)); if (z) tg = {type: 'bld', g: z.g}; }
  const s = newSite('cut-' + now, 'cut', tg, {tf: now}); CON.sites.push(s); const R = siteRect(s);
  confettiBurst(VIEW === 'city' && R ? R.x + R.w/2 : G.W/2, VIEW === 'city' && R ? R.y : 30, RIB.reverse ? 30 : 90); fanfareSafe(RIB.reverse);
}
function fanfareSafe(soft){ actx(); if (SND.ctx && SND.ctx.state === 'running') (soft ? SFX.done : SFX.fanfare)(); else PEND_FAN = soft ? -Date.now() : Date.now(); }
document.addEventListener('pointerdown', () => { const p = PEND_FAN; if (p && Date.now() - Math.abs(p) < 20000){ PEND_FAN = 0; setTimeout(p < 0 ? SFX.done : SFX.fanfare, 60); } }, true);

// ---- apply the update: save the view, blueprint transition, reload, restore
function saveRestore(extra){
  const sc = {}; ['chat', 'bdhist', 'bdlog', 'info', 'ledger', 'hbp'].forEach(id => { const e = $(id); if (e) sc[id] = e.scrollTop; });
  const st = Object.assign({view: VIEW, sel: SEL, fman: FMAN, side: !document.body.classList.contains('sideclosed'), scroll: sc, winY: window.scrollY, music: {step: SND.step, mode: SND.mode}, groups: (G.zones || []).map(z => z.g)}, extra);
  try { sessionStorage.setItem('bugworks.restore', JSON.stringify(st)); localStorage.setItem('bugworks.view', VIEW); } catch(e){}
}
function restoreOnce(){
  if (!RST || RST.done) return; RST.done = true;
  try {
    if (RST.sel && !BOTS.find(b => b.name === RST.sel)) SEL = null;
    if (RST.fman) showForeman(true); else if (SEL) select(SEL);
    setSide(!!RST.side); if (RST.music && RST.music.step) SND.step = RST.music.step;
    layout(); setTimeout(() => { for (const id in (RST.scroll || {})){ const e = $(id); if (e) e.scrollTop = RST.scroll[id]; } window.scrollTo(0, RST.winY || 0); }, 500);
  } catch(e){}
  if (RST.ribbon !== false && (RST.target || RST.reverse !== undefined)) RIB = {target: RST.target, reverse: !!RST.reverse, groups: RST.groups || []};
  setTimeout(fadeBp, 150);
}
function fadeBp(){ const b = $('bp'); if (!b || b.style.display !== 'block') return; b.style.transition = RM() ? 'opacity .3s' : 'opacity .8s'; b.style.opacity = '0'; setTimeout(() => { b.style.display = 'none'; b.querySelectorAll('canvas').forEach(e => e.remove()); }, 900); }
async function blueprint(){
  const bp = $('bp'), rm = RM(); bp.className = rm ? 'plain' : ''; bp.querySelectorAll('canvas').forEach(e => e.remove()); bp.style.display = 'block'; bp.style.transition = 'opacity ' + (rm ? '.35s' : '.5s'); bp.style.opacity = '0';
  if (!rm){   // white outlines of the city (edge detect on the world canvas) on a blue grid
    const W = WORLD.width, H = WORLD.height, im = WORLD.getContext('2d').getImageData(0, 0, W, H), d = im.data, out = new ImageData(W, H), lum = i => d[i]*.3 + d[i + 1]*.59 + d[i + 2]*.11;
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++){ const i = (y*W + x)*4, l = lum(i); if (Math.abs(l - lum(i + 4)) > 26 || Math.abs(l - lum(i + W*4)) > 26){ out.data[i] = out.data[i + 1] = out.data[i + 2] = 255; out.data[i + 3] = 235; } }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').putImageData(out, 0, 0); const r = $('mapc').getBoundingClientRect();
    Object.assign(cv.style, {left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px'}); bp.appendChild(cv); }
  requestAnimationFrame(() => { bp.style.opacity = '1'; });
  if (rm){ await sleep(450); return; }
  const ac = document.createElement('canvas'), S = 3; ac.width = Math.ceil(innerWidth/S); ac.height = Math.ceil(innerHeight/S); Object.assign(ac.style, {left: 0, top: 0, width: '100%', height: '100%'}); bp.appendChild(ac);
  const x0 = performance.now(), g = ac.getContext('2d'); await new Promise(res => { const tick = () => { const k = (performance.now() - x0)/1000; g.clearRect(0, 0, ac.width, ac.height);
    if (k > .35) for (let i = 0; i < 5; i++){ const u = (k - .35 - i*.07)/.9; if (u < 0 || u > 1) continue; antDraw(g, -10 + u*(ac.width + 30), ac.height*(.3 + i*.12), 1, Math.floor(k*10) % 2, {carry: i % 2 ? 'beam' : 'tool'}); }
    if (k < 1.5) requestAnimationFrame(tick); else res(); }; tick(); });
}
async function waitEngine(expectRestart){
  const w0 = ENG.wentDown, t0 = Date.now();
  if (expectRestart) while (ENG.wentDown === w0 && Date.now() - t0 < 8000) await sleep(200);
  while (ENG.down){ if (ENG.failed) return false; await sleep(200); }
  return true;
}
async function applyUpdate(o){
  if (CON.applying) return; CON.applying = true; $('ubanner').classList.remove('on');
  const rs = CON.sites.filter(s => s.state === 'ready'), last = o.site || rs[rs.length - 1], restart = !!(o.site ? o.site.restart : rs.some(s => s.restart)) && !!last && ENG.wentDown === last.down0;
  saveRestore({target: last ? last.target : null, reverse: !!o.reverse});
  await blueprint();
  if (!(await waitEngine(restart))){ sessionStorage.removeItem('bugworks.restore'); fadeBp(); CON.applying = false; return; }
  location.reload();
}

// ---- the engine went away: keep the page up with the "city rebooting" overlay, reconnect with backoff, never draw from a failed fetch
let REBUILT = false;
function showReboot(failed){
  const el = $('reboot'); if (!REBUILT){ REBUILT = true;
    el.querySelector('.stars').innerHTML = Array.from({length: 46}, () => `<i style="left:${Math.random()*100}%;top:${Math.random()*75}%;animation-delay:${(Math.random()*1.6).toFixed(2)}s"></i>`).join('');
    el.querySelector('.sky').innerHTML = Array.from({length: 14}, (_, i) => `<u style="width:${16 + (i*7) % 22}px;height:${24 + (i*29) % 60}px"></u>`).join('');
    const g = $('rbGear').getContext('2d'); for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++){ const dx = x - 11.5, dy = y - 11.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), ro = 7.5 + (Math.cos(a*8) > 0 ? 3 : 0);
      if (r <= ro && r >= 3.5){ g.fillStyle = r > ro - 1.2 ? '#ffd166' : '#c9973a'; g.fillRect(x, y, 1, 1); } } }
  el.classList.add('on'); el.classList.toggle('failed', !!failed);
  $('rbTitle').textContent = failed ? "ENGINE DIDN'T COME BACK" : 'CITY REBOOTING';
  $('rbSub').textContent = failed ? "Press Start engine, or double-click “Start Engine.command” in the botdeck folder. I'll keep trying to reconnect." : 'The engine is restarting. This window stays up and reconnects by itself.';
  if (failed) $('rbLog').textContent = (ENG.log.length ? ENG.log.slice(-20).join('\n') : '(no log lines saved before the engine went away)');
}
function hideReboot(){ $('reboot').classList.remove('on', 'failed'); }
function engineDown(){ if (ENG.down) return; ENG.down = true; ENG.t0 = Date.now(); ENG.failed = false; ENG.wentDown++; fadeBp(); showReboot(false); reconnectLoop(); }
async function reconnectLoop(){
  let d = 500;
  while (ENG.down){
    await sleep(d); d = Math.min(5000, d*2);
    try { const r = await fetchBots(); VER = r.v || VER; BOTS = r.data; POLLFAILS = 0; ENG.down = false; hideReboot(); G.sig = ''; toast('City is back'); return; } catch(e){}
    if (!ENG.failed && Date.now() - ENG.t0 > 60000){ ENG.failed = true; showReboot(true); }
  }
}
async function fetchLogTail(){ ENG.logAt = Date.now(); try { const r = await api('/api/log-tail?n=20'); if (r && Array.isArray(r.lines)) ENG.log = r.lines; } catch(e){} }
$('rbStart').onclick = async () => {
  try { const r = await fetch('/api/restart-engine', {method: 'POST'}); if (!r.ok) throw new Error('http'); ENG.t0 = Date.now(); ENG.failed = false; showReboot(false); }
  catch(e){ $('rbSub').textContent = "The engine is off, so this window can't start it. Double-click “Start Engine.command” in the botdeck folder. I'll reconnect on my own."; }
};

// ================================================================ send bar
function renderTargets(){
  const box = $('targets'), names = BOTS.filter(b => b.running).map(b => b.name);
  for (const n of [...TARGETS]) if (!names.includes(n)) TARGETS.delete(n);
  const key = names.join('|') + '#' + [...TARGETS].join('|'); if (box._key === key) return; box._key = key; box.innerHTML = '';
  for (const b of BOTS.filter(b => b.running)){ const c = document.createElement('span'); c.className = 'chip' + (TARGETS.has(b.name) ? ' on' : ''); c.textContent = b.label;
    if (TARGETS.has(b.name)){ c.style.background = b.color; c.style.borderColor = b.color; }
    c.onclick = () => { TARGETS.has(b.name) ? TARGETS.delete(b.name) : TARGETS.add(b.name); box._key = ''; renderTargets(); }; box.appendChild(c); }
  if (!names.length) box.innerHTML = '<span class="chip">nothing running</span>';
}
async function broadcast(text, enter){ const bots = TARGETS.size ? [...TARGETS] : (SEL ? [SEL] : []); if (!bots.length) return toast('Pick a machine first');
  const r = await api('/api/broadcast', {bots, text, enter}); toast(`Sent to ${r.sent.length ? r.sent.join(', ') : 'nobody (not running)'}`); }
$('cmd').addEventListener('keydown', e => { if (e.key === 'Enter'){ broadcast($('cmd').value, $('enter').checked); $('cmd').value = ''; } });
$('btnCtrlC').onclick = () => broadcast('\x03', false);

// ================================================================ modal + header
function ask(msg, okLabel='OK', danger=false){ return new Promise(res => {
  $('modalbox').innerHTML = `<h3>CONFIRM</h3><p>${esc(msg)}</p><div class="btns"><button id="mNo">Cancel</button><button id="mYes" class="${danger?'danger':'acc'}">${esc(okLabel)}</button></div>`;
  $('modal').classList.add('on'); const done = v => { $('modal').classList.remove('on'); res(v); }; $('mNo').onclick = () => done(false); $('mYes').onclick = () => done(true); }); }
const PRESETS = [{label:'Claude · School', cwd:'~/Documents', color:'#7fb0d6', group:'Claude Lab'}, {label:'Claude · Research', cwd:'~/Documents', color:'#e07b3a', group:'Claude Lab'}];
function newClaude(){ let pick = {...PRESETS[2]};
  const render = () => { $('modalbox').innerHTML = `<h3>+ CLAUDE WORKER</h3><div class="row">${PRESETS.map((p,i) => `<span class="opt" data-p="${i}">${esc(p.label)}</span>`).join('')}</div>
      <label>NAME</label><input type="text" id="mLabel" value="${esc(pick.label)}"><label>PROJECT FOLDER (Claude works inside it)</label><input type="text" id="mCwd" value="${esc(pick.cwd)}">
      <label>ZONE</label><input type="text" id="mGroup" value="${esc(pick.group)}"><label style="display:flex;gap:6px;align-items:center;margin-top:12px;letter-spacing:0;font-weight:500"><input type="checkbox" id="mKeep" checked> Keep it (comes back every time)</label>
      <div class="btns"><button id="mNo">Cancel</button><button id="mYes" class="acc">Add</button></div>`;
    $('modalbox').querySelectorAll('[data-p]').forEach(e => e.onclick = () => { pick = {...PRESETS[+e.dataset.p]}; render(); });
    $('mNo').onclick = () => $('modal').classList.remove('on');
    $('mYes').onclick = async () => { const r = await api('/api/claude', {label: $('mLabel').value, cwd: $('mCwd').value, group: $('mGroup').value, color: pick.color, keep: $('mKeep').checked}); if (!r.ok){ toast(r.error || 'failed'); return; } $('modal').classList.remove('on'); await poll(); show(r.name); }; };
  render(); $('modal').classList.add('on'); }
