// ================================================================ TO-DO LISTS (client): board props, full list modal, note animations, ledger lines
// The engine (server.py todo_*) owns the lists and the dispatcher; this file polls /api/todo, draws each room's TO-DO BOARD, and plays the note animations.
const TD = {lists: {}, prev: {}, init: false, open: null, hideDone: {}, fly: [], sig: '', drag: null};
const TD_NOTE = ['#f4ecd8', '#e8dcc0', '#d8e6c8'];
const todoRect = st => ({x: L(st, 9, 26), y: st.y + 13, w: 26, h: 11});
function todoHubRect(){ const g = hbGeo(); return {x: g.mail.x - 44, y: g.mail.y - 22, w: 26, h: 11}; }
const todoColor = key => { const b = BOTS.find(x => x.name === key); return b ? b.color : '#ffd166'; };
const todoHubKeys = () => Object.keys(TD.lists).filter(k => TD.lists[k].type === 'agent');

async function pollTodo(){
  if (document.hidden || ENG.down) return;
  try { const r = await api('/api/todo'); if (r && r.lists) todoSync(r.lists); } catch(e){}
}
function todoEvent(key, L, type, it){
  if (L.type === 'agent'){ TD.fly.push({key, kind: type, id: it.id, t0: performance.now() / 1000}); return; }
  const st = ST[key]; if (!st) return; const q = st.tq || (st.tq = []); q.push({type, id: it.id, at: Date.now(), ok: it.status !== 'failed'}); if (q.length > 6) q.splice(0, q.length - 6);
}
function todoSync(lists){
  for (const key in lists){ const L = lists[key], pv = TD.prev[key] || (TD.prev[key] = {});
    for (const it of L.items){ const was = pv[it.id], fin = it.status === 'done' || it.status === 'failed', wasFin = was === 'done' || was === 'failed';
      if (TD.init){
        if (it.status === 'doing' && was !== 'doing') todoEvent(key, L, 'take', it);
        if (fin && !wasFin){ todoEvent(key, L, 'pin', it);
          if (L.type !== 'builder'){ const b = BOTS.find(x => x.name === key);   // the Builder already writes its own Ledger lines
            ledgerAdd({name: 'todo-' + key, label: L.label.toUpperCase(), color: b ? b.color : '#ffd166'}, `${it.status === 'done' ? '✓' : '✗'} ${String(it.text).slice(0, 44)}${it.result ? ' → ' + String(it.result).slice(0, 70) : ''}`, it.status === 'done' ? 'line' : 'alert', it.ended || Date.now() / 1000); } } }
      pv[it.id] = it.status; } }
  TD.init = true; TD.lists = lists;
  for (const k in ST){ const st = ST[k]; if (st.tq) st.tq = st.tq.filter(e => Date.now() - e.at < 25000); }
  if (TD.open){ if ($('tdList') && $('modal').classList.contains('on')) todoRender(false); else TD.open = null; }   // another dialog took the modal: stop refreshing
}

// ---- what a board shows: the next 3 queued notes (+ the one a bug is about to take), and the DONE side
function todoView(scope){
  const keys = scope === '*hub' ? todoHubKeys() : [scope], all = [];
  for (const k of keys){ const L = TD.lists[k]; if (L) for (const it of L.items) all.push({it, k, L}); }
  const pend = x => scope === '*hub' ? TD.fly.some(f => f.kind === 'take' && f.id === x.it.id) : !!(ST[x.k] && ST[x.k].tq && ST[x.k].tq.some(e => e.type === 'take' && e.id === x.it.id && !e.grabbed));
  const q = all.filter(x => x.it.status === 'queued' || (x.it.status === 'doing' && pend(x))).sort((a, b) => (a.it.added || 0) - (b.it.added || 0) || 0);
  const hidden = x => scope === '*hub' ? TD.fly.some(f => f.kind === 'pin' && f.id === x.it.id) : TD.hideDone[x.k] === x.it.id;
  const fin = all.filter(x => (x.it.status === 'done' || x.it.status === 'failed') && !hidden(x)).sort((a, b) => (a.it.ended || 0) - (b.it.ended || 0));
  return {notes: q.slice(0, 3), more: Math.max(0, q.length - 3), done: fin.length ? fin[fin.length - 1].it : null, nDone: fin.length, paused: all.length && keys.every(k => TD.lists[k] && TD.lists[k].paused)};
}
function todoPaint(c, R, V, t){
  const {x, y} = R; px(c, x, y, R.w, R.h, INK); px(c, x + 1, y + 1, R.w - 2, R.h - 2, '#9c6b3e'); px(c, x + 1, y + 1, R.w - 2, 1, '#c08a52'); px(c, x + 1, y + R.h - 2, R.w - 2, 1, '#7a5230');
  V.notes.forEach((n, i) => { const nx = x + 2 + i * 6, ny = y + 2, doing = n.it.status === 'doing';
    px(c, nx, ny, 5, 7, doing ? '#ffd166' : TD_NOTE[i % 3]); px(c, nx + 1, ny + 3, 3, 1, '#7a6a58'); px(c, nx + 1, ny + 5, 2, 1, '#7a6a58'); px(c, nx + 2, ny, 1, 1, '#ff5a5f'); });
  if (!V.notes.length) px(c, x + 8, y + 5, 5, 1, '#7a5230');
  px(c, x + 20, y + 1, 1, R.h - 2, INK); px(c, x + 21, y + 1, 4, R.h - 2, '#2f4a3a');
  if (V.done){ const ok = V.done.status === 'done', col = ok ? '#7cf0a0' : '#ff6b6b';
    px(c, x + 22, y + 2, 3, 3, '#f4ecd8'); px(c, x + 22, y + 3, 3, 1, '#7a6a58');
    if (ok){ px(c, x + 21, y + 7, 1, 1, col); px(c, x + 22, y + 8, 1, 1, col); px(c, x + 23, y + 7, 1, 1, col); px(c, x + 24, y + 6, 1, 1, col); } else { px(c, x + 22, y + 6, 1, 1, col); px(c, x + 24, y + 6, 1, 1, col); px(c, x + 23, y + 7, 1, 1, col); px(c, x + 22, y + 8, 1, 1, col); px(c, x + 24, y + 8, 1, 1, col); } }
  if (V.more) for (let i = 0; i < Math.min(V.more, 5); i++) px(c, x + 2 + i * 3, y + R.h - 2, 2, 1, '#ffd166');
  if (V.paused){ px(c, x + 22, y + 1, 1, 3, '#ffb627'); px(c, x + 24, y + 1, 1, 3, '#ffb627'); }
}
function todoDrawBoard(c, st, t){ if (!TD.lists[st.bot.name]) return; todoPaint(c, todoRect(st), todoView(st.bot.name), t); }
// the Hub has one board for all its agents, and its notes fly between the board and the agent's bug
function todoDrawHub(c, t){
  const R = todoHubRect(); todoPaint(c, R, todoView('*hub'), t);
  TD.fly = TD.fly.filter(f => t - f.t0 < 1.4);
  for (const f of TD.fly){ const nm = Object.keys(HB.bugs).find(n => n.toLowerCase() === f.key), b = nm && HB.bugs[nm]; if (!b || b.loc !== 'hub') continue;
    const k = (t - f.t0) / 1.4, a = f.kind === 'take' ? k : 1 - k, sx = R.x + 10, sy = R.y + 4, nx = sx + (b.x - sx) * a, ny = sy + (b.y - 12 - sy) * a - Math.sin(a * Math.PI) * 8;
    px(c, nx - 2, ny - 3, 5, 7, INK); px(c, nx - 1, ny - 2, 3, 5, f.kind === 'take' ? '#ffd166' : '#f4ecd8'); if (f.kind === 'pin' && k > .75) px(c, nx, ny, 1, 1, '#7cf0a0'); }
}
function todoHit(x, y){
  const hit = R => x >= R.x - 1 && x <= R.x + R.w + 1 && y >= R.y - 1 && y <= R.y + R.h + 1;
  if (VIEW === HBV){ if (!hit(todoHubRect())) return null; const ks = todoHubKeys(); return ks.find(k => TD.lists[k].items.some(i => i.status === 'queued' || i.status === 'doing')) || ks[0] || null; }
  if (VIEW === 'city' || VIEW === SKYV) return null;
  for (const rm of G.rooms) if (TD.lists[rm.st.bot.name] && hit(todoRect(rm.st))) return rm.st.bot.name;
  return null;
}

// ---- the bug walks to the board, takes the note, carries it to its work spot; when a job ends it pins the note on the DONE side
function todoEnd(st, a){ if (a.type === 'pin') delete TD.hideDone[st.bot.name]; st.tq.shift(); }
function todoStep(st, t){
  const q = st.tq; if (!q || !q.length || !st.bug) return null; const a = q[0], e = st.bug, key = st.bot.name, R = todoRect(st), bx = R.x + 13, by = st.y + 31;
  if (a.ph == null){ a.ph = 0; a.t0 = a.t00 = t; if (a.type === 'pin') TD.hideDone[key] = a.id; }
  if (t - a.t00 > 14){ todoEnd(st, a); return null; }
  const at = (x, y) => !e.moving && Math.hypot(e.x - x, e.y - y) < 3, nxt = () => { a.ph++; a.t0 = t; };
  if (a.type === 'take'){ const sp = chSpots(st)[0], w = {x: sp.sx, y: sp.sy};
    if (a.ph === 0){ if (at(bx, by)) nxt(); return {p: {x: bx, y: by}, face: 0, carry: null}; }
    if (a.ph === 1){ a.grabbed = true; if (!a.snd){ a.snd = 1; SFX.chip('click'); } if (t - a.t0 > .7) nxt(); return {p: {x: bx, y: by}, face: 0, carry: t - a.t0 > .3 ? 'note' : null}; }
    if (a.ph === 2){ if (at(w.x, w.y)) nxt(); return {p: w, face: 2, carry: 'note'}; }
    if (t - a.t0 > .8){ todoEnd(st, a); return null; } return {p: w, face: 2, carry: t - a.t0 < .4 ? 'note' : null}; }
  if (a.ph === 0){ if (at(bx, by)){ nxt(); if (a.ok) st.bug.happy = t + 1.4; } return {p: {x: bx, y: by}, face: 0, carry: 'note'}; }
  if (!a.snd){ a.snd = 1; SFX.chip(a.ok ? 'ping' : 'thud'); chBurst(R.x + 23, R.y + 5, a.ok ? '#7cf0a0' : '#ff6b6b', 7); delete TD.hideDone[key]; }
  if (t - a.t0 > .9){ todoEnd(st, a); return null; } return {p: {x: bx, y: by}, face: 0, carry: null};
}

// ---- the full list (click the board, or "To-do" on a bug's card)
function openTodo(key){ if (!TD.lists[key]) return toast('No to-do list yet'); TD.open = key; TD.sig = ''; todoRender(true); $('modal').classList.add('on'); $('modal').onclick = e => { if (e.target === $('modal')) todoClose(); }; }
function todoClose(){ TD.open = null; $('modal').classList.remove('on'); $('modal').onclick = null; }
const TD_ORDER = {builder: 0, claude: 1, shell: 2, agent: 3, dj: 4, action: 5};
async function todoCall(path, body){ const r = await api(path, body); if (r && r.ok === false) toast(r.error || 'Could not do that'); await pollTodo(); return r; }
function todoRender(full){
  const key = TD.open, L = TD.lists[key]; if (!L) return;
  if (full || !$('tdList')){
    const opts = Object.keys(TD.lists).sort((a, b) => (TD_ORDER[TD.lists[a].type] - TD_ORDER[TD.lists[b].type]) || a.localeCompare(b)).map(k => `<option value="${esc(k)}"${k === key ? ' selected' : ''}>${esc(TD.lists[k].label)}${TD.lists[k].bug ? ' · ' + esc(TD.lists[k].bug) : ''}</option>`).join('');
    const add = L.type === 'action' ? (L.choices.length ? `<select id="tdPick">${L.choices.map(c => `<option>${esc(c)}</option>`).join('')}</select>` : `<span class="tdnote">No safe buttons to queue here.</span>`)
      : `<input type="text" id="tdIn" placeholder="${L.type === 'claude' ? 'Message to type when idle…' : L.type === 'shell' ? 'Command to run…' : L.type === 'builder' ? 'Feature to build…' : 'Job to do…'}" maxlength="2000">`;
    $('modalbox').innerHTML = `<div class="tdw"><h3>TO-DO LIST</h3><div class="tdh"><select id="tdSel">${opts}</select><button id="tdPause"></button></div>
      <div class="tdadd">${add}<button id="tdAdd" class="acc"${L.type === 'action' && !L.choices.length ? ' disabled' : ''}>Add</button></div><div id="tdList"></div>
      <div class="btns"><button id="tdClr">Clear done</button><button id="tdX" class="acc">Close</button></div></div>`;
    $('tdSel').onchange = () => openTodo($('tdSel').value); $('tdX').onclick = todoClose;
    $('tdPause').onclick = () => todoCall(`/api/todo/${encodeURIComponent(key)}/pause`, {paused: !TD.lists[key].paused});
    $('tdClr').onclick = () => todoCall(`/api/todo/${encodeURIComponent(key)}/clear-done`, {});
    const go = async () => { const el = $('tdIn') || $('tdPick'), v = el.value.trim(); if (!v) return; const r = await todoCall(`/api/todo/${encodeURIComponent(key)}`, {text: v}); if (r && r.ok && $('tdIn')) $('tdIn').value = ''; };
    $('tdAdd').onclick = go; if ($('tdIn')){ $('tdIn').onkeydown = e => { if (e.key === 'Enter') go(); }; setTimeout(() => $('tdIn') && $('tdIn').focus(), 30); }
    $('tdList').onclick = e => { const b = e.target.closest('[data-op]'); if (!b) return; const id = b.dataset.id, op = b.dataset.op; todoCall(`/api/todo/${encodeURIComponent(key)}/${op === 'rm' ? 'remove' : 'move'}`, op === 'rm' ? {id} : {id, dir: op}); };
    $('tdList').ondragstart = e => { const r = e.target.closest('[data-q]'); if (r){ TD.drag = r.dataset.q; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', TD.drag); } catch(x){} } };
    $('tdList').ondragover = e => { if (TD.drag && e.target.closest('[data-q]')) e.preventDefault(); };
    $('tdList').ondrop = e => { const r = e.target.closest('[data-q]'); if (!r || !TD.drag) return; e.preventDefault(); const id = TD.drag; TD.drag = null; const to = +r.dataset.i; if (id !== r.dataset.q) todoCall(`/api/todo/${encodeURIComponent(key)}/move`, {id, to}); };
    $('tdList').ondragend = () => { TD.drag = null; };
  }
  $('tdPause').textContent = L.paused ? '▶ Resume list' : '❚❚ Pause list'; $('tdPause').className = L.paused ? 'acc' : '';
  const sig = JSON.stringify([key, L.paused, L.items.map(i => [i.id, i.status, i.result, i.text])]); if (sig === TD.sig || TD.drag) return; TD.sig = sig;
  const now = L.items.filter(i => i.status === 'doing'), qd = L.items.filter(i => i.status === 'queued'), dn = L.items.filter(i => i.status === 'done' || i.status === 'failed').sort((a, b) => (b.ended || 0) - (a.ended || 0));
  $('tdList').innerHTML = (L.paused ? '<div class="tdnote">Paused: nothing new will start.</div>' : '')
    + (now.length ? '<div class="qh">DOING</div>' + now.map(i => `<div class="tdr now"><span class="tt">⚙ ${esc(i.text)}</span>${i.result && L.type === 'builder' ? `<em>${esc(i.result)}</em>` : ''}</div>`).join('') : '')
    + '<div class="qh">QUEUED</div>' + (qd.length ? qd.map((i, n) => `<div class="tdr" draggable="true" data-q="${esc(i.id)}" data-i="${n}"><span class="tt">${esc(i.text)}</span>`
      + `<button data-op="up" data-id="${esc(i.id)}" title="Move up">▲</button><button data-op="down" data-id="${esc(i.id)}" title="Move down">▼</button><button data-op="rm" data-id="${esc(i.id)}" title="Remove">✕</button></div>`).join('') : '<div class="tdnote">Nothing waiting.</div>')
    + (dn.length ? '<div class="qh">DONE</div>' + dn.slice(0, 20).map(i => `<div class="tdr ${i.status}"><span class="tt">${i.status === 'done' ? '✓' : '✗'} ${esc(i.text)}</span>${i.result ? `<em>${esc(String(i.result).slice(0, 400))}</em>` : ''}</div>`).join('') : '');
}
