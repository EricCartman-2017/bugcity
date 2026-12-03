// ---- frame
let lastT = 0;
// one failing layer is skipped for that frame; each distinct error message is reported at most once a minute
const LAYER_ERR = {};
function layer(name, fn, ...a){
  try { fn(...a); } catch (e){
    const msg = name + ': ' + ((e && e.message) || e), now = Date.now();
    if (!LAYER_ERR[msg] || now - LAYER_ERR[msg] >= 60000){ LAYER_ERR[msg] = now; clkReport(msg, 'main.js', 0, e && e.stack); }
  }
}
function draw(t){
  const dt = Math.min(.1, t - (lastT || t)); lastT = t; const c = WORLD.getContext('2d'); c.imageSmoothingEnabled = false;
  c.drawImage(STATIC, 0, 0);
  CH.dt = dt; wxTick(t, dt); hbTick(t, dt); skyTick(t, dt); skyPanelSync(); hvTick(t, dt); layer('night', nlTick, t, dt);
  if (VIEW === 'city'){ layer('city', drawCity, c, t, dt); layer('weather', wxCityLow, c, t, dt); layer('sky', skyDrawCity, c, t, dt); layer('weather', wxCityHigh, c, t, dt); } else if (VIEW === SKYV) layer('sky', skyDrawInside, c, t, dt); else if (VIEW === HBV) layer('hub', hbDrawInside, c, t, dt); else if (VIEW === GLV) layer('cyber', glDrawInside, c, t, dt); else if (hvIs(VIEW)) layer('hive', hvDrawInside, c, t, dt); else layer('rooms', drawInside, c, t, dt);
  layer('parts', chParts, c, dt); layer('weather', wxFlash, c); layer('ribbon', ribbonTick); layer('confetti', confettiDraw, c, dt);
  const m = $('mapc'), mc = m.getContext('2d'); mc.imageSmoothingEnabled = false; mc.setTransform(1,0,0,1,0,0); mc.drawImage(WORLD, 0, 0, m.width, m.height);
}
// inside a building: every room is one machine with its own crew member, desk, bed and alarm bell
function drawInside(c, t, dt){
  const beat = Math.floor(t * 2);
  for (const rm of G.rooms){ const b = rm.st.bot, s = stateOf(b); if (!(s === 'working' || b.busy_action || s === 'alert')) continue;   // dance floor under a working machine
    const lit = s === 'alert' ? '#ff3b3b' : THEMES[rm.theme].lit, fy = rm.y + WALLH, x1 = rm.x + rm.w - 3, y1 = rm.y + rm.h;
    for (let ty = fy, j = 0; ty < y1; ty += TILE, j++) for (let tx = rm.x + 3, i = 0; tx < x1; tx += TILE, i++)
      if (((i + j + beat) & 1) === 0) px(c, tx, ty, Math.min(TILE - 1, x1 - tx - 1), Math.min(TILE - 1, y1 - ty - 1), rgba(lit, s === 'alert' ? .28 : .22)); }
  for (const rm of G.rooms){ const b = rm.st.bot, on = isOn(b), bad = ['alert','dead'].includes(stateOf(b));
    for (const tx of rm.torches){ const fl = Math.floor(t*8 + tx) % 3; if (on){ px(c, tx - 1, rm.y + 9 + (fl === 1 ? 1 : 0), 3, 4, '#ff5a1f'); px(c, tx, rm.y + 8 + (fl === 2 ? 1 : 0), 1, 4, '#ffd166'); px(c, tx + (fl === 0 ? 1 : -1), rm.y + 10, 1, 1, '#fff1a8'); glowAt(c, tx, rm.y + 12, 22, '#ff8a1c', .16); } }
    for (const f of rm.fires){ const fl = Math.floor(t*9 + f.x*.7) % 3;
      if (f.orb){ glowAt(c, f.x, f.y, on ? 12 : 6, '#b06cff', on ? .22 + .08*Math.sin(t*3 + f.x) : .06); continue; }
      if (!on) continue;
      if (f.big){ px(c, f.x - 3, f.y - 2 + (fl === 1 ? 1 : 0), 6, 3, '#ff5a1f'); px(c, f.x - 2, f.y - 5 + (fl === 2 ? 1 : 0), 4, 4, '#ff9f1c'); px(c, f.x - 1, f.y - 6 + (fl === 0 ? 1 : 0), 2, 3, '#ffd166'); glowAt(c, f.x, f.y - 2, 26, '#ff8a1c', .22); }
      else { px(c, f.x, f.y - 1 - (fl === 1 ? 1 : 0), 1, 2, '#ffd166'); px(c, f.x, f.y, 1, 1, '#ff9f1c'); glowAt(c, f.x, f.y, 7, '#ffb627', .14); } }
    for (const tk of rm.tickers){ let prev = null; for (let i = 0; i < tk.w; i++){ const u = i + t*3, v = Math.sin(u*.55) * 2 + Math.sin(u*.21 + 1) * 1.6, yy = Math.round(tk.y + tk.h/2 - v);
        const up = prev === null || yy <= prev; px(c, tk.x + i, Math.max(tk.y, Math.min(tk.y + tk.h - 1, yy)), 1, 1, on ? (up ? '#7cf0a0' : '#ff6b6b') : '#2a4a34'); prev = yy; } }
    for (const wd of rm.windows){ if (Math.floor(t*1.3 + wd.x) % 5 === 0 && WXS.cloud < .6) px(c, wd.x - 3, wd.y + 2, 1, 1, '#ffffff');
      if (WXS.rain > .1 && Math.floor(t*7 + wd.x) % 2) px(c, wd.x - 2, wd.y + 3 + Math.floor(t*9 + wd.x) % 4, 1, 2, '#9ad0ff');   // rain streaks on the room windows
      else if (WXS.snow > .1 && Math.floor(t*3 + wd.x) % 2) px(c, wd.x - 3 + Math.floor(t*2 + wd.y) % 4, wd.y + 2 + Math.floor(t*4 + wd.x) % 4, 1, 1, '#ffffff'); }
    if (bad && Math.floor(t*2) % 2) px(c, rm.x, rm.y, rm.w, 2, '#ff3b3b'); }
  beatRooms(c);
  for (const rm of G.rooms) drawMachine(c, rm.st, t, dt);
  drawWisps(c, t, dt);
  for (const rm of G.rooms) drawLabels(c, rm.st, t);
  const z = G.zones.find(q => q.g === VIEW);
  if (z){ const bad = z.bots.filter(b => ['alert','dead'].includes(stateOf(b))).length, on = z.bots.filter(isOn).length;
    text(c, fit(zoneTitle(z), G.W - 2*(G.back ? G.back.w : 0) - 70), Math.round(G.W/2), 4, '#ffd166', 'center');
    text(c, bad ? `${bad} NEED${bad > 1 ? '' : 'S'} HELP` : `${on}/${z.bots.length} ON`, G.W - 6, 4, bad ? '#ff6b6b' : '#c9bfd8', 'right'); }
  if (G.back) text(c, '< CITY', G.back.x + 4, G.back.y + 3, hoverBack ? '#ffd166' : '#e8dcc0');
  stepCrew(t, dt); drawCrew(c, t); ldDraw(c, t, dt); nwDraw(c, t, dt); wrDraw(c, t, dt); arFloor(c, t); wmDraw(c, t);
  if (typeof drawTitlePlate === 'function') for (const rm of G.rooms || []) try { drawTitlePlate(c, rm.st); } catch(e){}   // room names always on top
}
// the city: one building per zone, a window per machine; the park sits on the plaza
const BULBS = ['#ff5a4a', '#4fa3ff', '#ffd166', '#7cf0a0', '#e8dcc0', '#b06cff'];
// city power meter (top right): Claude Code tokens this week (rolling 7 days) vs your busiest of the last 4 weeks, + a 7-day bar chart
function drawPower(c, t){ const W = G.W, u = USAGE; if (!u) return; const pct = Math.max(0, Math.min(100, u.pct || 0)), col = pct < 50 ? '#7cf0a0' : pct < 80 ? '#ffd166' : '#ff6b6b';
  const live = THINKING || BOTS.some(b => b.cmd === 'claude' && stateOf(b) === 'working');
  let x = W - 6; const lbl = fmtTok(u.week) + ' TOK/WK'; if (W > 230){ text(c, lbl, x, 4, '#c9bfd8', 'right'); x -= tw(lbl) + 6; }
  const bw = 30; px(c, x - bw - 2, 3, bw + 2, 7, INK); px(c, x - 1, 5, 2, 3, INK); px(c, x - bw - 1, 4, bw, 5, '#120d18');
  const fill = Math.round(bw * pct / 100); for (let i = 0; i < fill; i += 3) px(c, x - bw - 1 + i, 4, Math.min(2, fill - i), 5, i/bw > .8 ? '#ff6b6b' : i/bw > .5 ? '#ffd166' : '#7cf0a0');
  text(c, Math.round(pct) + '%', x - bw/2 - 1, 4, '#fff1a8', 'center'); x -= bw + 6;
  if (W > 190){ const d = u.days || [], mx = Math.max(1, ...d); d.forEach((v, i) => { const hh = Math.max(1, Math.round(9 * v / mx)), bx = x - (d.length - i)*3;
      px(c, bx, 11 - hh, 2, hh, i === d.length - 1 ? col : '#6a6080'); }); x -= d.length*3 + 4; }
  const on = !live || Math.floor(t*6) % 3; px(c, x - 3, 2, 2, 1, on ? '#ffd166' : '#8a6a2a'); px(c, x - 4, 3, 2, 3, on ? '#ffd166' : '#8a6a2a'); px(c, x - 3, 6, 3, 1, on ? '#ffd166' : '#8a6a2a'); px(c, x - 2, 7, 2, 3, on ? '#ffd166' : '#8a6a2a');
  if (live && on) glowAt(c, x - 2, 6, 7, '#ffd166', .3);
  G.powerL = x - 8; if (W > 300){ text(c, 'CLAUDE POWER', x - 8, 4, '#9a8fae', 'right'); G.powerL = x - 8 - tw('CLAUDE POWER'); } }
function drawLights(c, t){ const P = G.poles, h = G.hub; if (!P || P.length < 2 || !h) return; const py = G.plazaY;
  [[P[0], py + 4, P[1], py + 4]].forEach(([x0, y0, x1, y1], s) => { const n = Math.max(2, Math.floor((x1 - x0) / 5));
    for (let i = 0; i <= n; i++){ const f = i / n, x = x0 + (x1 - x0)*f, y = y0 + (y1 - y0)*f + Math.sin(f*Math.PI)*4; px(c, x, y, 1, 1, '#3a3446');
      if (i % 2 === 0 && i && i < n){ const k = BULBS[(i + s*3) % BULBS.length], tw_ = (Math.floor(t*2 + i) % 5) !== 0; px(c, x, y + 1, 1, 2, tw_ ? k : shade(k, -.5)); if (tw_) glowAt(c, x, y + 2, 4, k, .18); } } });
  for (const x of P){ px(c, x - 1, py + 2, 3, 1, '#ffd166'); glowAt(c, x, py + 4, 12, '#ffb627', .2); } }
function drawCity(c, t, dt){
  const items = [];
  wxGround(c, t); beatCity(c); drawLights(c, t); drawPower(c, t);
  for (const B of G.blds){ const z = B.z, bots = z.bots, on = bots.some(isOn), bad = bots.filter(b => ['alert','dead'].includes(stateOf(b))),
      work = bots.some(b => stateOf(b) === 'working' || b.busy_action), hasSel = bots.some(b => b.name === SEL), cx = B.bx + Math.floor(B.bw/2);
    for (const lp of B.lamps){ const off = Math.floor(t*5 + lp.x) % 23 === 0; px(c, lp.x - 1, lp.y, 3, 1, off ? '#8a6a2a' : '#ffd166'); if (!off) glowAt(c, lp.x, lp.y + 3, 12, '#ffb627', .16 * wxLamp()); }
    for (const w of B.wins){ const b = bots.find(x => x.name === w.name); if (!b) continue; const s = stateOf(b), a = liveAct(b.name), run = isOn(b); let col = null;
      if (s === 'alert' || s === 'dead') col = Math.floor(t*4) % 2 ? '#ff3b3b' : '#5a1f24';
      else if (a) col = (AREAS[a.area] || [0, b.color])[1];
      else if (s === 'working' || b.busy_action) col = Math.floor(t*3 + w.x) % 4 ? b.color : shade(b.color, .3);
      else if (run) col = shade(b.color, -.45);
      else if (wxDark() > .45 && (w.x * 7 + w.y * 3) % 4) col = (w.x + w.y) % 3 ? '#b8783a' : '#3a8aa0';   // after sunset: warm amber or cool teal apartment light
      if (col){ if (wxDark() > .25) glowAt(c, w.x + w.w/2, w.y + w.h/2, 8, col, .14 * wxDark());
        px(c, w.x, w.y, w.w, w.h, rgba(col, .85)); px(c, w.x, w.y, w.w, 1, shade(col, .45)); for (let yy = w.y + 2; yy < w.y + w.h; yy += 2) px(c, w.x, yy, w.w, 1, 'rgba(0,0,0,.18)');   // lit glass + blinds
        if (s === 'working' || a || b.busy_action){ const bx = w.x + Math.floor(w.w / 2) - 1 + Math.round(Math.sin(t * 1.5 + w.x) * Math.max(0, w.w / 2 - 3)); px(c, bx, w.y + w.h - 3, 3, 3, 'rgba(10,8,20,.75)'); px(c, bx + 1, w.y + w.h - 4, 1, 1, 'rgba(10,8,20,.75)'); }   // the bug at work, a silhouette
        px(c, w.x + w.w - 2, w.y + w.h - 2, 1, 1, '#e8f8ff');
        if (a || s === 'working' || s === 'alert' || b.busy_action) glowAt(c, w.x + w.w/2, w.y + w.h/2, 9, col, .25); }
      if (w.name === SEL || hover === w.name){ const k = w.name === SEL ? (Math.floor(t*3) % 2 ? '#ffd166' : '#ffb627') : '#e8dcc0';
        px(c, w.x - 2, w.y - 2, w.w + 4, 1, k); px(c, w.x - 2, w.y + w.h + 1, w.w + 4, 1, k); px(c, w.x - 2, w.y - 2, 1, w.h + 4, k); px(c, w.x + w.w + 1, w.y - 2, 1, w.h + 4, k); } }
    const dkD = typeof wxDark === 'function' ? wxDark() : 0;
    for (const w of B.deco || []){ const k = Math.floor(t*2 + w.x*3 + w.y) % 9 === 0 ? '#c99a3a' : dkD > .25 ? '#ffd166' : '#e8c070';   // special floors (war room / newsroom / art studio) have lit windows
      if (typeof glowAt === 'function') glowAt(c, w.x + w.w/2, w.y + w.h/2, 9, '#ffd166', .16 + .12*dkD); px(c, w.x, w.y, w.w, w.h, rgba(k, .8)); px(c, w.x, w.y, w.w, 1, shade(k, .4)); for (let yy = w.y + 2; yy < w.y + w.h; yy += 2) px(c, w.x, yy, w.w, 1, 'rgba(0,0,0,.18)'); }
    ldRoof(c, B, t); nwRoof(c, B, t);
    if (B.beacon && on){ const a = t*2.4, x = B.beacon.x, y = B.beacon.y; px(c, x - 1, y - 1, 3, 2, '#ffd166');
      for (let k = 3; k < 15; k++) px(c, x + Math.cos(a)*k, y + Math.sin(a)*k*.25, 1, 1, rgba('#ffd166', Math.max(0, .7 - k*.045))); glowAt(c, x, y, 14, '#ffd166', .25); }
    if (B.orb){ px(c, B.orb.x - 1, B.orb.y - 1, 3, 3, on ? '#b06cff' : '#4a3a60'); px(c, B.orb.x, B.orb.y - 1, 1, 1, '#e8d7ff'); glowAt(c, B.orb.x, B.orb.y, on ? 12 : 5, '#b06cff', on ? .28 + .1*Math.sin(t*3) : .06); }
    if (B.chimney){ if (work && Math.random() < .35) B.smoke.push({x: B.chimney.x + Math.random()*2 - 1, y: B.chimney.y, l: 1});
      if (on && B.theme === 'forge') glowAt(c, B.chimney.x, B.chimney.y + 1, 8, '#ff7a1a', .3);
      B.smoke = B.smoke.filter(p => (p.l -= dt*.5) > 0); for (const p of B.smoke){ p.y -= dt*9; p.x += dt*4; const s = p.l > .6 ? 2 : 3; px(c, p.x, p.y, s, s, p.l > .5 ? '#8a8198' : '#5a5268'); } }
    if (bad.length){ const sx = B.bx + B.bw - 5, sy = B.by - 2, ring = Math.floor(t*4) % 2; px(c, sx - 1, sy - 3, 4, 4, INK); px(c, sx, sy - 2, 2, 2, ring ? '#ff3b3b' : '#5a1f24');
      if (ring) glowAt(c, sx + 1, sy - 1, 18, '#ff3b3b', .35); const ab = bad.find(b => b.alert_line) || bad[0];
      items.push({y: 9999, f: () => bubble(c, cx, B.by - 4, ab.label + ': ' + (ab.alert_line || 'stopped'), '#ff6b6b')}); }
    bots.forEach((b, k) => { const ov = b.overseer; if (!ov || !ov.running) return; const a = ACTS.find(x => x.id === 'ap:' + b.name), e = {x: Math.round(B.bx - 5 - k*10 + Math.sin(t*2 + k)*3), y: B.by + 8, dir: 1, seed: k*3};
      items.push({y: e.y + 30, f: () => { drawBug(c, e, 'wasp', '#e2b227', t, {busy: true, carry: 'tool'}); items.push({y: 9999, f: () => bubble(c, e.x, e.y - 4, (a && a.detail) || 'Inspecting ' + b.label, '#ffb627')}); }}); });
    const hot = hoverB === z.g || hasSel, mx = B.lx + Math.floor(B.lw/2);
    cyBld(c, B, t, dt); cyTitle(c, B, fit(zoneTitle(z), B.lw - 12), mx, B.ly + B.lh - 15, hot, t);
    const stTxt = z.guildz ? fit(glStatusText(), B.lw - 8) : z.hivez ? hvStatusText() : z.hubz ? hbStatusText() : bad.length ? `${bad.length} NEED${bad.length > 1 ? '' : 'S'} HELP` : hvBldText(bots); cyPlate(c, stTxt, mx, B.ly + B.lh - 8);
    text(c, stTxt, mx, B.ly + B.lh - 8, bad.length ? '#ff6b6b' : (z.hubz && HB.busy ? '#ffb627' : '#9a8fae'), 'center');
    if (z.hubz) hbCityFx(c, B, t, dt, items);
    if (z.hivez) hvCity(c, B, t, dt, items);
    if (bad.length && Math.floor(t*2) % 2){ px(c, B.lx, B.ly, B.lw, 1, '#ff3b3b'); px(c, B.lx, B.ly + B.lh - 1, B.lw, 1, '#ff3b3b'); }
    if (hot){ const col = hoverB === z.g ? '#e8dcc0' : '#ffb627', x0 = B.lx - 2, y0 = B.ly - 2, x1 = B.lx + B.lw + 1, y1 = B.ly + B.lh + 1;
      for (const [xx, yy, sx, sy] of [[x0,y0,1,1],[x1,y0,-1,1],[x0,y1,1,-1],[x1,y1,-1,-1]]){ px(c, sx > 0 ? xx : xx - 4, yy, 5, 1, col); px(c, xx, sy > 0 ? yy : yy - 4, 1, 5, col); } } }
  drawWisps(c, t, dt);
  const h = G.hub;   // the park: lamps glow, and off-duty bugs sit on the benches
  for (const l of (G.parkLamps || [])){ const off = Math.floor(t*5 + l.x) % 29 === 0; px(c, l.x - 1, l.y, 3, 1, off ? '#8a6a2a' : '#ffd166'); if (!off) glowAt(c, l.x, l.y + 3, 12, '#ffb627', .16 * wxLamp()); }
  const rest = [];   // nobody lounges in the park any more: a bug is at work, at home, or commuting (hive.js HV.p)
  rest.forEach((b, i) => { const s = G.parkSeats[i], e = {x: s.x, y: s.y, dir: 2, seed: i*2 + 1}, sl = !isOn(b);
    items.push({y: s.y, f: () => drawBug(c, e, 'ant', b.color, t, {sleeping: sl})}); });
  visitors(c, t, items, h.x - 14, h.x + h.w + 10, h.y + 20, true);
  conDraw(c, t, dt, items); chCity(c, t, dt, items); hvCityWalk(c, t, dt, items); nlCity(c, t, dt, items);
  items.sort((p, q) => p.y - q.y); for (let i = 0; i < items.length; i++) items[i].f();
}
function animate(){ const t = performance.now()/1000; if (G.ready) draw(t); $('clock').textContent = new Date().toLocaleTimeString([], {hour12:false}); setTimeout(() => requestAnimationFrame(animate), 33); }

$('btnClaude').onclick = newClaude;
$('btnHooks').onclick = async () => { if (!await ask('Add the factory hook to your Claude Code settings (~/.claude/settings.json)? After this, any Claude session you open anywhere on this Mac appears in the lab. Only the activity name is sent, locally.', 'Link')) return; const r = await api('/api/hooks/install', {}); toast(r.ok ? 'Linked. New Claude sessions will show up.' : (r.error || 'failed')); };
function setZoom(z){ const was = ZOOM; ZOOM = Math.max(-2, Math.min(4, z)); if (ZOOM === was) return; try { localStorage.setItem('bugworks.zoomstep', ZOOM); } catch(e){} layout(); toast('Pixel size ' + Math.round(G.S * 100) / 100 + '×'); }
$('zoomIn').onclick = () => setZoom(ZOOM + 1); $('zoomOut').onclick = () => setZoom(ZOOM - 1);
// pinch / ctrl+wheel: collect the deltas of one gesture and take ONE zoom step per gesture, so the scale never flickers between levels
let wz = 0, wacc = 0, wlock = 0; $('map').addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey){ e.preventDefault(); const n = performance.now(); if (n < wlock) return; if (n - wz > 350) wacc = 0; wz = n; wacc += e.deltaY;
  if (Math.abs(wacc) >= 40){ setZoom(ZOOM - Math.sign(wacc)); wacc = 0; wlock = n + 500; } } }, {passive: false});
$('btnShell').onclick = async () => { const r = await api('/api/shell', {}); await poll(); show(r.name); };
$('btnReload').onclick = async () => { const r = await api('/api/reload', {}); toast(r.ok ? 'Config reloaded' : 'bots.json error: ' + r.error); poll(); };
$('btnEngine').onclick = async () => { if (!await ask('Restart the engine? Machines it runs restart too (Paper Bot itself keeps running). Reconnects in a few seconds.', 'Restart engine')) return; await api('/api/restart-engine', {}); toast('Engine restarting…'); };
$('btnQuit').onclick = async () => { if (!await ask('Stop every machine the factory started, close the browser and shut down? (Paper Bot itself keeps running; only its log watcher stops.)', 'Quit', true)) return;
  await api('/api/quit', {}); document.body.innerHTML = '<div style="display:flex;height:100vh;align-items:center;justify-content:center;letter-spacing:2px;color:#948c7c">FACTORY SHUT DOWN — you can close this window</div>'; };
document.addEventListener('keydown', e => { if (e.altKey && /^Digit[1-9]$/.test(e.code)){ const b = BOTS[+e.code.slice(5)-1]; if (b){ e.preventDefault(); show(b.name); } } });
window.addEventListener('resize', () => { const T = TERMS[SEL]; if (T) T.fit.fit(); if (BOTS.length) layout(); });
// moving the window to another display (1x <-> 2x) changes devicePixelRatio without a resize: re-pick the integer scale and re-size every canvas
(function dprWatch(){ const mq = matchMedia('(resolution: ' + dprNow() + 'dppx)'); const f = () => { mq.removeEventListener('change', f); if (BOTS.length) layout(); dprWatch(); }; mq.addEventListener('change', f); })();

$('btnSound').onclick = () => { actx(); toggleMixer(); if (SND.mode) SFX.start(); };   // the MUSIC button opens the mixer (master / music / sfx / mute / now playing)
soundLabel();
soundLabel(); pollUsage(); setInterval(pollUsage, 60000);
poll(); setInterval(poll, 1000); pollTodo(); setInterval(pollTodo, 2000); pollChat(); setInterval(pollChat, 1300); pollBuild(); setInterval(pollBuild, 2000); ldPoll(); setInterval(ldPoll, 4000); animate();
