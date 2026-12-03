// ---- world layout: a little bit-city. VIEW 'city' = every zone is its own building on a street grid;
// VIEW <zone name> = you're inside that building: one room per machine, and each crew member works in its own room.
let ZOOM = 0; try { ZOOM = parseInt(localStorage.getItem('bugworks.zoomstep')) || 0; } catch(e){}
let VIEW = 'city'; try { VIEW = localStorage.getItem('bugworks.view') || 'city'; } catch(e){}
const MARG = 6, WALLH = 24, SH = 64, TILE = 8, HDR = 14, HALL = 9, LOBBY = 24, RGAP = 8, STREET = 10, PLAZA = 44;
const SKYB = 48, TICK = 11;   // city lanes with their own space: a sky band under the header for the airship, a news strip along the very bottom
const G = {W:0, H:0, S:3, SD:3, SW:100, zones:[], rooms:[], blds:[], hub:null, lobby:null, exit:null, back:null, shell:null, plazaY:0, sig:'', ready:false};
const ST = {};
const WORLD = document.createElement('canvas'), STATIC = document.createElement('canvas');
function isLab(g){ return /claude|lab|library/i.test(g); }
function machineOf(b){ const m = {assembler:'furnace'}[b.machine] || b.machine; if (m) return m; if (b.kind === 'builder') return 'forge';
  if (b.cmd === 'claude') return 'flask'; if (/opend|tunnel|watch|hearts|monitor|app/i.test(b.name+' '+b.label)) return 'radar'; return 'furnace'; }
const THEMES = {
  vault:    {a:'#3a3128', b:'#443a2e', lit:'#39ff88', wall:['#2f2a2c','#3f3839','#524a49'], moss:'#4a5a2a'},
  lab:      {a:'#2b2638', b:'#332d42', lit:'#00e5ff', wall:['#29243a','#37304b','#48405e'], moss:'#3e4e5e'},
  tower:    {a:'#252b34', b:'#2c333d', lit:'#ff2bd6', wall:['#242832','#313744','#424a58'], moss:'#365a4a'},
  workshop: {a:'#362a2c', b:'#3f3234', lit:'#ff9a1a', wall:['#2f2529','#3e3237','#504248'], moss:'#4a5230'},
  forge:    {a:'#352b22', b:'#3e3328', lit:'#ff7a1a', wall:['#30282a','#403536','#544645'], moss:'#5a4a22'},
  hub:      {a:'#1b3436', b:'#1f3b3d', lit:'#19ffd0', wall:['#142628','#1d3a3c','#2c4a4a'], moss:'#2e8a4a'},
  guild:    {a:'#1d2438', b:'#232c45', lit:'#b06cff', wall:['#161c2e','#222b46','#34405f'], moss:'#3a5a6a'}};
function themeOf(g){ if (g === HBV) return 'hub'; if (glIs(g)) return 'guild'; const s = g.toLowerCase(); if (/trad|vault|stock|money|paper|financ|bank/.test(s)) return 'vault'; if (isLab(g) || /research|school/.test(s)) return 'lab';
  if (/watch|tower|monitor|chrome/.test(s)) return 'tower'; if (/forge|build/.test(s)) return 'forge'; return 'workshop'; }
function L(st, lx, w){ return st.side ? st.x + G.SW - lx - (w||0) : st.x + lx; }
const MXL = () => G.SW - 42;                   // machine left edge (local)
function spotOf(st, k){ if (k === 'nest') return {x: L(st,14), y: st.y+47}; if (k === 'alarm') return {x: L(st,15), y: st.y+24}; return {x: L(st, MXL()+16), y: st.y+51}; }
const AREAS = {read:['READ','#7fb0d6'], edit:['EDIT','#ffd166'], run:['RUN','#ff9f1c'], web:['WEB','#b06cff'], plan:['PLAN','#e8d7a8'], wait:['WAIT','#ffb627']};
function liveAct(id){ const now = Date.now()/1000; return ACTS.find(a => a.id === id && a.area && a.area !== 'idle' && now - a.ts < 120) || null; }
function isOn(b){ return b.running; }
function zoneOf(name){ const st = ST[name]; return st && st.zone ? st.zone.g : null; }
// floors: a building has floors when its bots carry a "floor" or bots.json lists "buildings": {"<zone>": {"floors": [...]}} (floor 1 = bottom).
// Bots without a floor go on floor 1; floor names not in the list are stacked on top. Returns [{name, n, bots}] bottom-first, or null.
function floorsOf(z){ const named = (z.bots.find(b => b.floors && b.floors.length) || {}).floors || [];
  if (!named.length && !z.bots.some(b => b.floor)) return null;
  const order = named.slice(); z.bots.forEach(b => { if (b.floor && !order.includes(b.floor)) order.push(b.floor); });
  return order.map((name, i) => ({name, n: i + 1, bots: z.bots.filter(b => (b.floor || order[0]) === name)})); }

// building interior geometry for a given world width W (rooms per row, row list, total content height)
function intDims(bots, FL, W){
  const n = bots.length, FLH = 9, EMH = 22, ARTH = 78, WARH = 66, NEWH = 118, WIRH = 146, isWire = f => /wire room/i.test(f.name), isArt = f => /\barena\b/i.test(f.name), isWar = f => /war room/i.test(f.name), isNews = f => /newsroom/i.test(f.name);
  const maxCols = Math.max(1, Math.floor((W - 2*MARG + RGAP) / (96 + RGAP))); let cols; const rowsL = [];
  if (FL){ cols = Math.max(1, Math.min(maxCols, ...FL.map(f => f.bots.length)));   // one row of rooms per floor, top floor first, floor 1 by the lobby
    for (let i = FL.length - 1; i >= 0; i--){ const f = FL[i]; if (!f.bots.length){ rowsL.push({bots: [], tag: f, empty: true, art: isArt(f), war: isWar(f), news: isNews(f), wire: isWire(f)}); continue; }
      for (let k = 0; k < f.bots.length; k += cols) rowsL.push({bots: f.bots.slice(k, k + cols), tag: k ? null : f}); } }
  else { const rows = Math.ceil(n / Math.min(n, maxCols)); cols = Math.ceil(n / rows); for (let k = 0; k < n; k += cols) rowsL.push({bots: bots.slice(k, k + cols)}); }
  const rw = Math.min(220, Math.floor((W - 2*MARG - (cols-1)*RGAP) / cols)), rh = WALLH + SH;
  const blockW = cols*rw + (cols-1)*RGAP, x0 = Math.floor((W - blockW)/2), step = rh + 5 + HALL;
  const contentH = HDR + 8 + rowsL.reduce((a, r) => a + (r.tag ? FLH : 0) + (r.empty ? (r.wire ? WIRH : r.news ? NEWH : r.war ? WARH : r.art ? ARTH : EMH) + HALL : step), 0) - HALL + LOBBY + 14;
  return {FLH, EMH, ARTH, WARH, NEWH, WIRH, cols, rowsL, rw, rh, blockW, x0, step, contentH}; }
// auto-fit: biggest integer pixel scale at which the whole interior fits the map area (0 = a tall building: keep the normal scale, fit the width and scroll down)
function fitScale(bots, FL, availW, availH){ const d = dprNow();
  for (let s = 8; s >= 1; s--){ const sd = devScale(s), W = Math.min(800, Math.ceil(availW * d / sd)); if (W < 200) continue;
    if (intDims(bots, FL, W).contentH * sd / d <= availH) return s; }
  return 0; }

function layout(){
  const order = [], groups = {};
  BOTS.forEach(b => { const g = b.group || 'Workshop'; if (!groups[g]){ groups[g] = []; order.push(g); } groups[g].push(b); });
  if (VIEW !== 'city' && VIEW !== HBV && VIEW !== SKYV && !glIs(VIEW) && !hvIs(VIEW) && !groups[VIEW]) VIEW = 'city';
  const mp = $('map'), dpr = dprNow(), availW = Math.max(240, mp.clientWidth), availH = Math.max(200, mp.clientHeight);
  let s0 = availW >= 820 ? 3 : 2;   // one scale per resize: normal size, bigger only when a small building fits whole; a tall one keeps this size and scrolls
  if (VIEW !== 'city' && VIEW !== HBV && VIEW !== SKYV && !glIs(VIEW) && !hvIs(VIEW) && groups[VIEW]){ const fs = fitScale(groups[VIEW], floorsOf({bots: groups[VIEW]}), availW, availH); if (fs > s0) s0 = fs; }
  if (hvIs(VIEW)) s0 = hvFit(availW, availH, dpr, s0);   // THE HIVE: biggest whole-pixel scale at which the whole tower fits (hive.js)
  s0 = Math.max(1, Math.min(8, s0 + ZOOM));
  const SD = devScale(s0), S = SD / dpr;   // SD = whole device pixels per art pixel; S = CSS px per art pixel
  const W = Math.max(200, Math.min(800, Math.floor(availW / S + 1e-6))), H0 = Math.max(150, Math.floor(availH / S));
  for (const n in ST) if (!BOTS.find(b => b.name === n)) delete ST[n];
  const sig = JSON.stringify([VIEW, W, H0, SD, dpr, VIEW === HBV ? hbPanelPx() : 0, BOTS.map(b => [b.name, b.group, b.color, b.label, machineOf(b), b.floor || '', (b.floors || []).join('|')])]);
  if (sig === G.sig){ G.zones.forEach(z => { z.bots = groups[z.g] || z.bots; }); BOTS.forEach(b => { if (ST[b.name]) ST[b.name].bot = b; }); return; }
  const zones = order.map(g => ({g, bots: groups[g], theme: themeOf(g)})); zones.forEach(z => { z.floors = floorsOf(z); });
  zones.push({g: HBV, bots: [], theme: 'hub', hubz: true, floors: null});   // THE HUB: a building with no machines, only AI-worker bugs
  if (typeof GLV !== 'undefined') zones.push({g: GLV, bots: [], theme: 'guild', guildz: true, floors: null});   // THE GUILD HALL: home of the Architect and the construction ants (guild.js)
  for (const z of zones) for (const b of z.bots){ const st = ST[b.name] || (ST[b.name] = {seed: Math.random()*100, spin: Math.random()*6, smoke: [], bub: [], sparks: [], lastTs: Date.now()/1000});
    Object.assign(st, {bot: b, zone: z, room: null}); }
  zones.push({g: HIVV, bots: [], theme: 'hive', hivez: true, floors: null});   // THE HIVE: the bugs' apartment tower (hive.js); placed after the grid so nothing else moves
  let H = H0, SW = 100, hub = null, lobby = null, exit = null, back = null, shell = null, plazaY = 0; const rooms = [], blds = [];
  if (VIEW === 'city'){
    const n = zones.filter(q => !q.hivez).length, gridH = H - HDR - SKYB - PLAZA - TICK;   // the Hive is not part of the grid: it takes a free slot at its edge
    let cols = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * W / Math.max(80, gridH))))); const rows = Math.ceil(n / cols); cols = Math.ceil(n / rows);
    const lotW = Math.max(60, Math.min(230, Math.floor((W - STREET*(cols+1)) / cols))), lotH = Math.max(90, Math.min(230, Math.floor((gridH - STREET*rows) / rows)));
    const gx0 = Math.floor((W - (cols*lotW + (cols+1)*STREET)) / 2), usedH = rows*(lotH + STREET), gy0 = HDR + SKYB + Math.max(0, Math.floor((gridH - usedH) / 2));
    zones.forEach((z, i) => {
      let cx = i % cols, ry = Math.floor(i / cols), inRow = Math.min(cols, n - ry*cols);
      if (z.hivez){ const last = n - (rows - 1)*cols; if (cols - last >= 2){ ry = rows - 1; cx = last; inRow = last; } else { ry = rows; cx = 0; inRow = 1; } }   // free slot beside the last row, else a new row under it
      const off = Math.floor((cols - inRow) * (lotW + STREET) / 2);
      const lx = gx0 + STREET + off + cx*(lotW + STREET), ly = gy0 + ry*(lotH + STREET), base = ly + lotH - 18, avH = lotH - 26, th = z.theme;
      let bw, bh;
      if (th === 'hive'){ bw = Math.max(44, Math.min(70, lotW - 16)); bh = Math.max(60, avH - 12); }
      else if (th === 'hub'){ bw = Math.max(34, Math.min(58, Math.round(lotW*.5))); bh = avH; }
      else if (th === 'guild'){ bw = Math.max(40, lotW - 16); bh = Math.round(avH*.66); }
      else if (th === 'tower'){ bw = Math.max(28, Math.min(52, Math.round(lotW*.42))); bh = avH; }
      else if (th === 'vault'){ bw = lotW - 16; bh = Math.round(avH*.62); }
      else if (th === 'lab'){ bw = lotW - 20; bh = Math.round(avH*.8); }
      else { bw = lotW - 12; bh = Math.round(avH*.58); }
      if (z.floors){ bw = Math.min(lotW - 16, Math.max(40, bw)); bh = avH; }   // a building with floors is a tall tower
      bh = Math.min(avH, Math.max(48, bh));
      const bx = lx + Math.floor((lotW - bw)/2), by = base - bh;
      const roofH = th === 'hive' ? 12 : th === 'hub' || th === 'guild' ? 8 : th === 'tower' ? 6 : th === 'vault' ? Math.max(8, Math.min(14, Math.round(bw/6))) : th === 'lab' ? Math.max(8, Math.min(16, Math.floor(bw/4))) : 10;
      const B = {z, theme: th, lx, ly, lw: lotW, lh: lotH, bx, by, bw, bh, roofH, base, door: {x: bx + Math.floor(bw/2), y: base}, wins: [], lamps: [], smoke: [], streetY: ly + lotH + STREET/2};
      const nb = z.bots.length, ww = Math.max(8, Math.min(18, Math.round(bw * .085))), wh = Math.max(7, Math.round(ww * .85)), wh0 = wh, gx = Math.max(4, Math.round(ww * .5)), wy0 = by + roofH + 5, wy1 = base - 15;   // one lit window per machine; windows grow with the building (zoom)
      const maxc = Math.max(1, Math.floor((bw - 12 + gx) / (ww + gx))), wc = th === 'tower' ? 1 : Math.max(1, Math.min(maxc, Math.ceil(Math.sqrt(nb)))), wr = Math.ceil(nb / wc);
      if (z.floors){   // one band per floor (floor 1 at the bottom), that floor's machines lit in its band; empty floors get dark windows
        const nf = z.floors.length, fh = (wy1 - wy0 + 4) / nf; B.floors = []; B.deco = [];
        z.floors.forEach((f, i) => { const top = Math.round(wy0 - 2 + (nf - 1 - i)*fh), h = Math.round(wy0 - 2 + (nf - i)*fh) - top; B.floors.push({name: f.name, n: f.n, y: top, h});
          const fb = f.bots.length ? f.bots : [null], k_ = fb.length, fc = Math.max(1, Math.min(maxc, k_)), fr = Math.ceil(k_ / fc), wh = Math.max(4, Math.min(wh0, Math.floor((h - 2 - (fr - 1)*2) / fr))), y0f = top + Math.max(1, Math.floor((h - fr*wh - (fr - 1)*2) / 2));
          fb.forEach((b, k) => { const r_ = Math.floor(k / fc), c_ = k % fc, inR = Math.min(fc, k_ - r_*fc), rowW = inR*ww + (inR - 1)*gx;
            const w = {x: bx + Math.floor((bw - rowW)/2) + c_*(ww + gx), y: y0f + r_*(wh + 2), w: ww, h: wh}; if (b){ w.name = b.name; B.wins.push(w); } else B.deco.push(w); }); });
      } else {
      const wh = Math.max(4, Math.min(wh0, Math.floor((wy1 - wy0 - (wr - 1)*2) / wr))), gapY = Math.max(2, Math.min(10, Math.floor((wy1 - wy0 - wr*wh) / (wr + 1)))), totH = wr*wh + (wr - 1)*gapY, y0w = wy0 + Math.max(0, Math.floor((wy1 - wy0 - totH) / 2));
      z.bots.forEach((b, k) => { const r_ = Math.floor(k / wc), c_ = k % wc, inR = Math.min(wc, nb - r_*wc), rowW = inR*ww + (inR - 1)*gx;
        B.wins.push({name: b.name, x: bx + Math.floor((bw - rowW)/2) + c_*(ww + gx), y: y0w + r_*(wh + gapY), w: ww, h: wh}); }); }
      if (z.hivez) hvWins(B);
      blds.push(B); });
    const hvRow = cols - (n - (rows - 1)*cols) < 2 ? lotH + STREET : 0;   // the Hive needed a new row: the city grows taller instead of squeezing anything
    H = Math.max(H, gy0 + usedH + hvRow + PLAZA + TICK); plazaY = H - PLAZA - TICK; hub = {x: Math.round(W/2) - 34, y: plazaY + 6, w: 68, h: 30};
  } else if (VIEW === SKYV){
    back = {x: 3, y: 1, w: tw('< CITY') + 8, h: 11}; G.ftags = []; G.art = null; G.skyW = Math.max(150, W - Math.ceil(SKYPW / S));
  } else if (hvIs(VIEW)){
    back = {x: 3, y: 1, w: tw('< CITY') + 8, h: 11}; G.ftags = []; G.art = G.war = G.news = G.wire = null; H = Math.max(H, hvH());
  } else if (glIs(VIEW)){
    back = {x: 3, y: 1, w: tw('< CITY') + 8, h: 11}; G.ftags = []; G.art = null;
  } else if (VIEW === HBV){
    back = {x: 3, y: 1, w: tw('< CITY') + 8, h: 11}; G.ftags = []; G.art = null;
  } else {
    const z = zones.find(q => q.g === VIEW), FL = z.floors, {FLH, EMH, ARTH, WARH, NEWH, WIRH, cols, rowsL, rw, rh, blockW, x0, step, contentH} = intDims(z.bots, FL, W); SW = rw - 10;
    H = Math.max(H, contentH); const top = HDR + 8 + Math.max(0, Math.floor((H - contentH)/2)); let yy = top; G.ftags = []; G.art = null; G.war = null; G.news = null; G.wire = null;
    rowsL.forEach((r, ry) => {
      if (r.tag){ G.ftags.push({name: r.tag.name, n: r.tag.n, y: yy}); yy += FLH; }
      if (r.empty){ const eh = r.wire ? WIRH : r.news ? NEWH : r.war ? WARH : r.art ? ARTH : EMH, e = {x: x0, y: yy, w: blockW, h: eh, art: r.art, war: r.war, news: r.news, wire: r.wire}; G.ftags[G.ftags.length - 1].empty = e; if (r.art) G.art = e; if (r.war) G.war = e; if (r.news) G.news = e; if (r.wire) G.wire = e; yy += eh + HALL; return; }
      const inRow = r.bots.length, off = Math.floor((cols - inRow)*(rw + RGAP)/2);
      r.bots.forEach((b, cx) => { const st = ST[b.name];
        const rm = {x: x0 + off + cx*(rw + RGAP), y: yy, w: rw, h: rh, st, theme: machineOf(b) === 'forge' ? 'forge' : z.theme, torches: [], fires: [], tickers: [], windows: []};
        rm.door = {x: rm.x + Math.floor(rw/2), y: rm.y + rh + 5}; rm.hallY = rm.y + rh + 5 + (ry === rowsL.length - 1 ? 7 : Math.floor(HALL/2));
        st.room = rm; st.x = rm.x + 5; st.y = rm.y + WALLH - 2; st.side = cx % 2; rooms.push(rm); });
      yy += step; });
    const ly = yy - HALL; lobby = {x: x0 - 3, y: ly, w: blockW + 6, h: LOBBY};
    exit = {x: Math.round(W/2) - 9, y: ly + LOBBY - 2, w: 18, h: 6}; back = {x: 3, y: 1, w: tw('< CITY') + 8, h: 11};
    shell = {x: x0 - 6, y: top - 6, w: blockW + 12, h: ly + LOBBY + 3 - (top - 6)};
  }
  Object.assign(G, {W, H, S, SD, SW, zones, rooms, blds, hub, lobby, exit, back, shell, plazaY, sig, ready: true});
  WORLD.width = W; WORLD.height = H;
  const c = $('mapc'); crispCanvas(c, W, H, SD);   // backing = art x whole device px, CSS = backing / DPR: never scaled by CSS
  c.style.marginLeft = Math.max(0, Math.floor((mp.clientWidth - W*S) * dpr / 2) / dpr) + 'px';
  G.tick = VIEW === 'city' ? (() => { const bw = ($('ledgerBtn') || {}).offsetWidth || 90, x = Math.ceil((bw + 20) / S); return {x, y: H - TICK + 1, w: Math.max(0, W - x - 6), h: 7}; })() : null;   // news strip, clear of the ledger note
  buildStatic();
}
let hover = null, hoverB = null, hoverBack = false;
function inR(o, x, y){ return !!o && x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h; }
function hit(e){ const r = $('mapc').getBoundingClientRect(), x = (e.clientX - r.left) / G.S, y = (e.clientY - r.top) / G.S;
  if (VIEW === 'city' && SKY.rect && inR(SKY.rect, x, y)) return {sky: true};
  { const wm = wmHit(x, y); if (wm) return {wmsg: wm}; }   // the wire messenger bug (rooms only)
  { const hb = hbHit(x, y); if (hb) return {hubbug: hb}; }
  { const cb = chHit(x, y); if (cb) return {chbug: cb}; }
  { const tk = todoHit(x, y); if (tk) return {todo: tk}; }
  if (VIEW === 'city'){ { const mo = typeof wxMothHit === 'function' ? wxMothHit(x, y) : null; if (mo) return {moth: mo}; } { const m = msHit(x, y); if (m) return {msj: m}; }
    { const nv = typeof nlHit === 'function' ? nlHit(x, y) : null; if (nv) return {nlv: nv}; }   // night life hangouts (night.js), right of the Hive's lot so no lot/label is covered
    for (const B of G.blds){ for (const w of B.wins) if (inR({x: w.x - 2, y: w.y - 2, w: w.w + 4, h: w.h + 4}, x, y)) return {bld: B, bot: w.name};
      if (inR({x: B.lx, y: B.ly, w: B.lw, h: B.lh}, x, y)) return {bld: B}; } return null; }
  if (inR(G.back, x, y) || (G.exit && inR({x: G.exit.x - 4, y: G.lobby.y + 8, w: G.exit.w + 8, h: LOBBY + 10}, x, y))) return {city: true};
  if (G.war && inR(sgdRect(G.war), x, y)) return {sig: true};
  if (G.art && inR(G.art, x, y)) return {art: true};
  if (G.news && inR(G.news, x, y)) return {news: true};
  if (G.wire && inR(G.wire, x, y)) return {wire: true};
  for (const rm of G.rooms) if (inR({x: rm.x, y: rm.y, w: rm.w, h: rm.h + 5}, x, y)) return {bot: rm.st.bot.name};
  return null; }
$('mapc').addEventListener('click', e => { const h = hit(e); if (!h) return; if (h.moth){ wxMothClick(h.moth); return; } if (h.nlv){ SFX.click(); return nlOpen(h.nlv); } if (h.wmsg){ SFX.click(); return wmOpen(h.wmsg); } if (h.hubbug){ SFX.click(); return chCard(h.hubbug.toLowerCase(), 'hub', h.hubbug); } if (h.chbug){ SFX.click(); return chCard(h.chbug.key, h.chbug.kind); } if (h.todo){ SFX.click(); return openTodo(h.todo); } if (h.msj){ SFX.click(); return msJump(h.msj); } if (h.city) return setView('city'); if (h.sky){ SFX.click(); return setView(SKYV); } if (h.sig){ SFX.click(); return sgdOpen(); } if (h.art){ SFX.click(); return arOpen(); } if (h.news){ SFX.click(); return nwOpen(); } if (h.wire){ SFX.click(); return wrOpen(); }
  if (h.bld){ setView(h.bld.z.g); if (h.bot){ setSide(true); select(h.bot); } return; } if (h.bot){ SFX.click(); setSide(true); select(h.bot); } });
// open / close panels: the machine panel on the right (terminal + logs) and the activity log under the Foreman
function setSide(open){ const was = !document.body.classList.contains('sideclosed'); $('btnLogs').classList.toggle('on', open); if (was === open) return;
  document.body.classList.toggle('sideclosed', !open);
  try { localStorage.setItem('bugworks.side', open ? '1' : '0'); } catch(e){}
  setTimeout(() => { if (BOTS.length) layout(); const T = TERMS[SEL]; if (open && T) T.fit.fit(); }, 30); }
$('btnLogs').onclick = () => setSide(document.body.classList.contains('sideclosed'));
try { if (localStorage.getItem('bugworks.side') === '0'){ document.body.classList.add('sideclosed'); $('btnLogs').classList.remove('on'); } } catch(e){}
$('mapc').addEventListener('mousemove', e => { const h = hit(e); hover = h && h.bot ? h.bot : null; hoverB = h && h.bld ? h.bld.z.g : null; hoverBack = !!(h && h.city); $('mapc').style.cursor = h ? 'pointer' : 'default'; });
$('mapc').addEventListener('mouseleave', () => { hover = hoverB = null; hoverBack = false; });
// walk into a building / back out to the street (Esc also goes back out when you're not typing somewhere)
function setView(v){ if (v === VIEW) return; const pan = hbPanPrep(VIEW, v); VIEW = v; (v === 'city' ? SFX.exit : SFX.enter)(); try { localStorage.setItem('bugworks.view', v); } catch(e){} G.sig = '';
  for (const n in ST) delete ST[n].bug; for (const n in MECH) delete MECH[n]; if (BOTS.length) layout(); hbPanGo(pan); }
function show(name){ const z = zoneOf(name); if (z) setView(z); select(name); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && VIEW !== 'city' && (!document.activeElement || document.activeElement === document.body)) setView('city'); });

// ---- the city: asphalt streets, one lot per zone with its own building, and the plaza park
function buildCity(c, r){
  const {W, H} = G;
  px(c, 0, 0, W, H, '#0c0914'); for (let i = 0; i < W*H/60; i++) px(c, r()*W, r()*H, 1, 1, r() < .5 ? '#130e1d' : '#08060f');
  ncBuild(c, r); msBake(c, r);   // megascreens (megascreens.js) bolted onto the baked towers
  // neo-noir towers, streets, alleys + the bizarre set (neonoir.js)
  cyCables(c, r);
  px(c, 0, 0, W, HDR - 1, '#0e0a18'); px(c, 0, HDR - 2, W, 1, '#2a2236'); px(c, 0, HDR - 1, W, 1, INK);
  text(c, 'IRONHAVEN', 6, 4, '#ff7be8');
  const py = G.plazaY; px(c, 0, py, W, 1, INK); px(c, 0, py + 1, W, H - py - 1, '#120d1c');
  for (let yy = py + 2, j = 0; yy < H; yy += 6, j++) for (let xx = (j & 1) * 3; xx < W; xx += 6) px(c, xx, yy, 5, 5, (j + Math.floor(xx/6)) % 3 ? '#171024' : '#1b1429');
  const h = G.hub, hx = h.x + Math.floor(h.w/2);
  if (h.x - 22 > tw('CLICK A BUILDING TO GO IN') + 8) text(c, 'CLICK A BUILDING TO GO IN', 6, py + 8, '#6a6080');
  G.poles = [];   // plaza lantern poles with a string of lights between them
  for (const x of [Math.max(4, h.x - 50), Math.min(W - 5, h.x + h.w + 50)]){ px(c, x, py + 4, 1, 22, INK); px(c, x - 1, py + 3, 3, 2, '#4e4560'); px(c, x - 2, py + 25, 5, 2, INK); G.poles.push(x); }
  // the park: a lawn with trees, two benches and two lamps; off-duty bugs sit here (see drawCity)
  px(c, h.x, h.y, h.w, h.h, INK); px(c, h.x + 1, h.y + 1, h.w - 2, h.h - 2, '#1b2420');
  for (let i = 0; i < h.w*h.h/22; i++) px(c, h.x + 2 + r()*(h.w - 5), h.y + 2 + r()*(h.h - 5), 1, 1, r() < .5 ? '#22302a' : '#16201b');
  px(c, h.x + 1, h.y + h.h - 5, h.w - 2, 3, '#3a3446');   // gravel path along the front
  const tree = (x, y) => { px(c, x, y - 5, 2, 5, '#4a3524'); disc(c, x + 1, y - 9, 5, INK); disc(c, x + 1, y - 9, 4, '#2e4a2e'); px(c, x - 1, y - 12, 2, 1, '#4a6a3a'); px(c, x + 3, y - 8, 1, 1, '#4a6a3a'); };
  tree(h.x + 10, h.y + 15); tree(h.x + h.w - 12, h.y + 15);
  G.parkSeats = []; G.parkLamps = [];
  for (const bx of [hx - 20, hx + 6]){ const by = h.y + 20; px(c, bx, by, 15, 3, INK); px(c, bx + 1, by + 1, 13, 1, '#8a5a3a'); px(c, bx, by - 3, 15, 1, INK); px(c, bx + 1, by - 2, 13, 1, '#6b4a3a');
    px(c, bx + 1, by + 3, 2, 2, INK); px(c, bx + 12, by + 3, 2, 2, INK); G.parkSeats.push({x: bx + 4, y: by - 2}, {x: bx + 11, y: by - 2}); }
  for (const x of [hx - 1, h.x + 3]) if (x > h.x + 1 && x < h.x + h.w - 2){ px(c, x, h.y + 6, 1, 12, INK); px(c, x - 1, h.y + 5, 3, 2, '#3a3446'); G.parkLamps.push({x, y: h.y + 5}); }
  px(c, h.x + h.w - 4, h.y + 6, 1, 12, INK); px(c, h.x + h.w - 5, h.y + 5, 3, 2, '#3a3446'); G.parkLamps.push({x: h.x + h.w - 4, y: h.y + 5});
  brStatic(c, r);   // noir pass: megastructure, flare stacks, sprawl, hologram pad (cyber2.js) - replaces the pass-2 grimy filler (cyCity)
  if (typeof nlBuild === 'function') nlBuild(c, r);   // night life: noodle bar, neon bar, arcade in the lot right of the Hive (night.js)
}
// drawLot / drawBuilding (neo-noir towers, pavement, lamps) now live in neonoir.js
// ---- Frost Lantern Festival (visual only): real date Dec 1 - Jan 2. This is the layout (<= 40 lanterns, cached per city size); weather.js draws it at night (wxFrost).
function frostOn(){ const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 2); }
// Rooftop frost follows the existing winter calendar and eases with the current wet-weather state.
const RF = {amount: 0};
function rooftopFrost(c, dt){
  const wet = typeof WXS !== 'undefined' ? Math.max(WXS.rain || 0, WXS.storm || 0) : 0;
  const target = frostOn() && wet < .3 ? 1 : 0, step = Math.min(dt || 0, .1);
  RF.amount += (target - RF.amount) * Math.min(1, step * .18);
  if (RF.amount < .02 || VIEW !== 'city') return;
  const bs = (G.blds || []).filter(b => b && b.bw >= 30 && isFinite(b.by)).slice().sort((a, b) => a.bx - b.bx);
  if (!bs.length) return;
  const prevAlpha = c.globalAlpha;
  c.globalAlpha = RF.amount * .72;
  for (let i = 0; i < Math.min(3, bs.length); i++){
    const b = bs[Math.floor((i + 1) * bs.length / (Math.min(3, bs.length) + 1))], x = Math.round(b.bx + b.bw * (i + 1) / 4), y = Math.round(b.by - 2);
    // Small iced vent cap, tucked along the roofline.
    px(c, x, y - 2, 4, 2, '#211f2d'); px(c, x + 1, y - 3, 2, 1, '#71879a');
    px(c, x, y - 4, 1, 1, '#d7e8ed'); px(c, x + 2, y - 4, 2, 1, '#d7e8ed');
    px(c, x + 1, y - 5, 1, 1, '#b8d0da');
  }
  c.globalAlpha = prevAlpha;
}
function frostLayout(){ const key = G.W + 'x' + G.H + '/' + G.blds.length; if (G.frost && G.frost.key === key) return G.frost;
  const F = {key, wires: [], lights: [], posts: [], spots: []}, add = (x0, y0, x1, y1, n, sag) => { const pts = []; for (let i = 0; i <= 8; i++){ const u = i / 8; pts.push([Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u))]); }
    F.wires.push(pts); for (let i = 1; i <= n; i++){ const u = i / (n + 1); F.lights.push({x: Math.round(x0 + (x1 - x0) * u), y: Math.round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u)) + 1, c: F.lights.length % 3, ph: F.lights.length * 1.7}); } };
  const bs = G.blds.slice().sort((a, b) => a.bx - b.bx), roofs = [];   // strings between neighbouring rooftops
  for (let i = 0; i + 1 < bs.length && roofs.length < 4; i++){ const A = bs[i], B = bs[i + 1], x0 = A.bx + A.bw - 2, x1 = B.bx + 1; if (Math.abs(A.by - B.by) > 8 || x1 - x0 < 8 || x1 - x0 > 90) continue; roofs.push([x0, A.by - 2, x1, B.by - 2]); }
  for (const r of roofs) add(r[0], r[1], r[2], r[3], 3, 3);
  const hs = (G.roads && G.roads.hs) || [];   // the main street: strings between posts
  if (hs.length){ const y = hs[0], ys = y - 9, k = Math.max(1, Math.min(Math.round(G.W / 70), Math.floor((40 - F.lights.length) / 4))), sw = (G.W - 8) / k;
    for (let j = 0; j < k; j++){ const x0 = 4 + sw * j, x1 = x0 + sw; add(x0, ys, x1, ys, 4, 3); F.posts.push([Math.round(x0), ys, y + 1]); }
    F.posts.push([Math.round(G.W - 4), ys, y + 1]);
    F.lights.slice(roofs.length * 3).forEach((l, i) => { if (i % 2 === 0 && F.spots.length < 8) F.spots.push({x: l.x, y: y + 1}); }); }
  F.lights.length = Math.min(40, F.lights.length); return G.frost = F; }
function icon(c, id, x, y, col){
  if (id === 'read'){ px(c,x,y+1,8,6,INK); px(c,x+1,y+2,3,4,'#f4ecd8'); px(c,x+4,y+2,3,4,'#e3d6b8'); px(c,x+4,y+1,1,6,col); px(c,x+2,y+3,1,1,'#9a8fae'); px(c,x+5,y+4,1,1,'#9a8fae'); }
  if (id === 'edit'){ line(c,x+1,y+7,x+7,y+1,'#f4ecd8'); line(c,x+2,y+7,x+7,y+2,col); px(c,x,y+7,2,1,INK); }
  if (id === 'run'){ px(c,x,y,8,8,'#2a2333'); px(c,x+1,y+2,1,1,col); px(c,x+2,y+3,1,1,col); px(c,x+1,y+4,1,1,col); px(c,x+4,y+5,3,1,col); }
  if (id === 'web'){ disc(c,x+4,y+4,4,INK); disc(c,x+4,y+4,3,col); px(c,x+1,y+4,7,1,shade(col,-.4)); px(c,x+4,y+1,1,7,shade(col,-.4)); px(c,x+2,y+2,1,1,'#fff'); }
  if (id === 'plan'){ px(c,x,y,8,8,INK); px(c,x+1,y+1,6,6,col); px(c,x+2,y+2,4,1,'#6b5a3c'); px(c,x+2,y+4,3,1,'#6b5a3c'); px(c,x+2,y+6,4,1,'#6b5a3c'); }
}

// ---- log wisps: every new log line rises off its machine as a glowing wisp that drifts out the building's front door
const ITEMS = [];
function spawnItems(){
  for (const n in ST){ const st = ST[n], b = st.bot; let k = 0;
    for (const [ts, line_] of (b.feed||[])){ if (ts <= st.lastTs) continue; st.lastTs = ts; if (k++ >= 4 || ITEMS.length > 160) continue;
      const col = line_.startsWith('◈') ? '#ffb627' : (ERR_RE.test(line_) ? '#ff3b3b' : b.color);
      ITEMS.push({name: n, d: -k*9, seed: Math.random()*6, color: col}); if (realMsg(st, line_)) ledgerAdd(b, line_, line_.startsWith('◈') ? 'ai' : (ERR_RE.test(line_) ? 'alert' : 'line'), ts); } }
}
// only real messages go to the LEDGER: skip routine idle/heartbeat chatter, bare numbers/progress, and repeats of the same message
// (same text with only the numbers/time changed). Errors and autopilot findings always count unless they're repeats.
function realMsg(st, line_){ const t = String(line_).replace(/\x1b\[[0-9;]*m/g, '').trim(), key = normLine(t);
  if (!key || key === st.lastMsg) return false; st.lastMsg = key;
  if (t.startsWith('◈') || ERR_RE.test(t)) return true;
  return !QUIET_RE.test(t) && (t.match(/[a-z]/gi) || []).length >= 4; }
function wispPath(it){ const st = ST[it.name]; if (!st) return null;
  if (VIEW === 'city') return null;
  const rm = st.room; if (!rm || !G.exit) return null; const ex = G.exit.x + Math.floor(G.exit.w/2);
  return [[L(st, MXL() + 16), st.y + 14], [rm.door.x, rm.door.y - 3], [rm.door.x, rm.hallY], [ex, rm.hallY], [ex, G.exit.y + 2]]; }
function alongPts(pts, d){ for (let i=1;i<pts.length;i++){ const dx = pts[i][0]-pts[i-1][0], dy = pts[i][1]-pts[i-1][1], seg = Math.hypot(dx,dy); if (d <= seg) return [pts[i-1][0]+dx*(d/seg||0), pts[i-1][1]+dy*(d/seg||0)]; d -= seg; } return null; }
// ---- Lamplighter (visual only): at dusk a tiny bug with a pole walks the street lighting each lamp (dark -> flickering amber); at dawn it walks back and they go out.
// Driven by the existing day/night hook wxDark(); runs inside the main loop (no timers). The only extra sprite is the walker.
const LL = {night: null, x: 0, dir: 0, y: 0, ws: false};
function llDraw(c, t, dt){ try {
  if (typeof wxDark !== 'function') return;
  const lamps = []; for (const B of (G.blds || [])) for (const lp of (B.lamps || [])) lamps.push(lp); for (const lp of (G.parkLamps || [])) lamps.push(lp);
  const ls = lamps.filter(lp => lp && isFinite(lp.x) && isFinite(lp.y)).sort((a, b) => a.x - b.x); if (!ls.length) return;
  const x0 = ls[0].x - 8, x1 = ls[ls.length - 1].x + 8, want = wxDark() > .5;
  if (LL.night === null) LL.night = want;                                   // first frame: just show the current state
  if (!LL.dir && want !== LL.night){ LL.dir = want ? 1 : -1; LL.x = want ? x0 : x1; LL.ws = false; }   // dusk: walk out; dawn: walk back
  if (LL.dir){ LL.x += LL.dir * 16 * Math.min(dt || 0, .1); if (LL.x > x1 + 2 || LL.x < x0 - 2){ LL.night = LL.dir > 0; LL.dir = 0; } }
  let near = ls[0]; for (const lp of ls) if (Math.abs(lp.x - LL.x) < Math.abs(near.x - LL.x)) near = lp;
  for (let i = 0; i < ls.length; i++){ const lp = ls[i], on = LL.dir ? lp.x <= LL.x : LL.night;
    lp.lw = (lp.lw == null) ? (on ? 1 : 0) : lp.lw + ((on ? 1 : 0) - lp.lw) * Math.min(1, (dt || 0) * 2.5);   // warm up / cool down
    if (lp.lw < .98){ c.globalAlpha = 1 - lp.lw; px(c, lp.x - 1, lp.y, 3, 1, '#3a3446'); c.globalAlpha = 1; }   // dark lamp head until it warms
    if (lp.lw > .03){ const fl = .75 + .25 * Math.sin(t * 17 + i * 2.3) * Math.sin(t * 7.3 + i); glowAt(c, lp.x, lp.y + 3, 12, '#ff9a2a', .2 * lp.lw * fl); } }
  if (LL.dir){ const fy = near.y + 16; LL.y = LL.ws ? LL.y + (fy - LL.y) * Math.min(1, (dt || 0) * 4) : fy; LL.ws = true;
    const x = Math.round(LL.x), y = Math.round(LL.y), st = Math.floor(t * 5) % 2, d = LL.dir;
    px(c, x - 1, y - 3, 3, 3, INK); px(c, x - 1, y - 3, 3, 2, '#e2b227'); px(c, x, y - 4, 1, 1, '#ffe08a');   // little bug body + head
    px(c, x - 1 + st, y, 1, 1, INK); px(c, x + 1 - st, y, 1, 1, INK);                                          // legs
    const pxx = x + d * 2; px(c, pxx, y - 12, 1, 11, '#6a4a2a'); px(c, pxx, y - 13, 1, 1, '#ffb627'); glowAt(c, pxx, y - 13, 4, '#ffb627', .3); } }   // the pixel pole + its small flame
  catch(e){ c.globalAlpha = 1; } }
// ---- Winter rooftop lantern walk: a few bugs make a slow out-and-back stroll after dark.
const RL = {phase: 0};
function rooftopRain(c, x, y, t, strength){
  if (!strength) return;
  c.globalAlpha = Math.min(.55, .2 + strength * .3);
  for (let i = 0; i < 3; i++){
    const phase = (t * .7 + i * .37) % 1, rx = x + ((i * 7) % 11) - 5, ry = y - 10 + phase * 12;
    px(c, rx, ry, 1, 2, '#8ab4d8');
  }
  c.globalAlpha = 1;
}
function rooftopWalk(c, t, dt){ try {
  if (!frostOn() || typeof wxDark !== 'function' || wxDark() <= .5 || VIEW !== 'city') return;
  const bs = (G.blds || []).slice().sort((a, b) => a.bx - b.bx), routes = [];
  for (let i = 0; i + 1 < bs.length && routes.length < 3; i++){
    const a = bs[i], b = bs[i + 1], x0 = a.bx + Math.max(3, a.bw - 5), x1 = b.bx + 4;
    if (x1 - x0 < 10 || x1 - x0 > 100 || Math.abs(a.by - b.by) > 18) continue;
    routes.push({x0, y0: a.by - 3, x1, y1: b.by - 3});
  }
  if (!routes.length) return;
  RL.phase = (RL.phase + Math.min(dt || 0, .1) * .075) % 1;
  for (let i = 0; i < routes.length; i++){
    const r = routes[i], q = (RL.phase + i / routes.length) % 1, trip = q < .5 ? q * 2 : (1 - q) * 2;
    const x = Math.round(r.x0 + (r.x1 - r.x0) * trip), y = Math.round(r.y0 + (r.y1 - r.y0) * trip), step = Math.floor(t * 2 + i) % 2;
    // Tiny amber bug and a steady, low glow; no blinking or rapid color changes.
    px(c, x - 1, y - 4, 3, 3, INK); px(c, x - 1, y - 4, 3, 2, i % 2 ? '#d8a45c' : '#d5b36a');
    px(c, x, y - 5, 1, 1, '#f4d98c'); px(c, x - 1 + step, y - 1, 1, 1, INK); px(c, x + 1 - step, y - 1, 1, 1, INK);
    const lx = x + 3; px(c, lx, y - 5, 2, 2, INK); px(c, lx + 1, y - 4, 1, 1, '#ffbd58');
    glowAt(c, lx + 1, y - 4, 7, '#ffb84a', .16);
    const rain = typeof WXS !== 'undefined' ? Math.max(WXS.rain || 0, WXS.storm || 0) : 0;
    rooftopRain(c, x, y, t, rain > .08 ? rain : 0);
  }
} catch(e){ c.globalAlpha = 1; } }
// ---- Winter string lights (visual only): in the winter calendar (frostOn), warm + teal strands between rooftops and along a few rooflines.
// Fade in at dusk / out at dawn with the existing wxDark(); slow sine pulses only. Skipped when rooftop positions are missing.
const SL = {a: 0};
function slDraw(c, t, dt){ try {
  if (VIEW !== 'city' || typeof wxDark !== 'function') return;
  const target = frostOn() ? Math.max(0, Math.min(1, (wxDark() - .3) / .5)) : 0;
  SL.a += (target - SL.a) * Math.min(1, Math.min(dt || 0, .1) * .8);
  if (SL.a < .02) return;
  const bs = (G.blds || []).filter(b => b && isFinite(b.bx) && isFinite(b.by) && isFinite(b.bw) && b.bw >= 20).sort((a, b) => a.bx - b.bx);
  if (bs.length < 2) return;
  const strands = [];   // [x0, y0, x1, y1, sag]
  for (let i = 0; i + 1 < bs.length && strands.length < 3; i++){ const A = bs[i], B = bs[i + 1], x0 = A.bx + A.bw - 2, x1 = B.bx + 2;
    if (x1 - x0 < 8 || x1 - x0 > 90 || Math.abs(A.by - B.by) > 12) continue; strands.push([x0, A.by - 1, x1, B.by - 1, 3]); }
  for (let i = 0, n = 0; i < bs.length && n < 3; i += 2, n++){ const B = bs[i]; strands.push([B.bx + 2, B.by - 1, B.bx + B.bw - 3, B.by - 1, 2]); }   // along a few roof edges
  const cols = ['#ffb84a', '#4fd6c8'], prev = c.globalAlpha; let k = 0;
  for (const s of strands){ const w = Math.round(s[2] - s[0]); if (w < 6) continue;
    for (let i = 0; i <= w; i += 2){ const u = i / w, x = Math.round(s[0] + w * u), y = Math.round(s[1] + (s[3] - s[1]) * u + s[4] * 4 * u * (1 - u)); c.globalAlpha = .45 * SL.a; px(c, x, y, 1, 1, '#2a2333'); }
    const n = Math.max(2, Math.round(w / 6));
    for (let i = 1; i <= n; i++, k++){ const u = i / (n + 1), x = Math.round(s[0] + w * u), y = Math.round(s[1] + (s[3] - s[1]) * u + s[4] * 4 * u * (1 - u)) + 1, col = cols[k % 2];
      const p = .7 + .3 * Math.sin(t * .6 + k * 1.3);   // slow pulse
      c.globalAlpha = SL.a * p; px(c, x, y, 1, 1, col); c.globalAlpha = prev; glowAt(c, x, y, 4, col, .12 * SL.a * p); } }
  c.globalAlpha = prev;
} catch(e){ c.globalAlpha = 1; } }
// ---- Rooftop plants (visual only): up to 3 tiny planters on THE HIVE's flat roof, between its string-light poles and left of the water tank.
// Never drawn on any other building (Finance Center etc.); skipped if there is no room. Hit-testing is untouched.
function rgRoof(){ const B = (G.blds || []).find(q => q && q.theme === 'hive'); return B && B.hv && isFinite(B.by) ? B : null; }   // plants live ONLY on the Hive roof
function rgPlanter(c, x, gy, i){   // tiny 5px planter, 4px tall: low box + one flower
  px(c, x, gy - 3, 5, 3, INK); px(c, x + 1, gy - 2, 3, 2, '#6b4a3a'); px(c, x + 1, gy - 3, 3, 1, '#3b2a1e');
  px(c, x + 2, gy - 4, 1, 1, i % 2 ? '#ffd166' : '#e87fb6'); }
function rgDraw(c, t, dt){ try {
  if (VIEW !== 'city') return;
  const B = rgRoof(); if (!B) return;
  const gy = B.by + B.roofH - 4, a = B.hv.l + 4, b = B.hv.r - 4, n = Math.min(3, Math.floor((b - a + 3) / 8));   // gy = top face of the bottle-cap roof, between the light poles
  for (let i = 0; i < n; i++) rgPlanter(c, Math.round(n > 1 ? a + (b - a - 5) * i / (n - 1) : (a + b - 5) / 2), gy, i);
} catch(e){ c.globalAlpha = 1; } }
function drawWisps(c, t, dt){ if (VIEW === 'city') rooftopFrost(c, dt); ncLife(c, t, dt); msDraw(c, t, dt);
  if (VIEW === 'city') llDraw(c, t, dt);
  if (VIEW === 'city') rooftopWalk(c, t, dt);
  if (VIEW === 'city') rgDraw(c, t, dt);
  if (VIEW === 'city') slDraw(c, t, dt);
  if (VIEW === 'city'){ ITEMS.length = 0; return; }   // in the city the couriers carry the logs
  for (let i = ITEMS.length-1; i >= 0; i--){ const it = ITEMS[i]; it.d += 46*dt; if (it.d < 0) continue; const pts = wispPath(it), p = pts ? alongPts(pts, it.d) : (it.d > 160 ? null : 0);
    if (p === null){ ITEMS.splice(i,1); continue; } if (!p) continue;
    const x = p[0] + Math.sin(it.d*.18 + it.seed)*2.5, y = p[1] + Math.cos(it.d*.13 + it.seed)*1.5;
    glowAt(c, x, y, 8, it.color, .3); px(c, x - Math.sin(it.d*.18 + it.seed)*2 - 1, y - 3, 1, 1, rgba(it.color, .45)); px(c, x - 1, y - 1, 3, 3, it.color); px(c, x, y, 1, 1, shade(it.color, .7)); }
}

// ================================================================ SKY DECK: the DJ's cyberpunk airship.
// City: a zeppelin drifts across the sky (75s per crossing), its ticker reads the music.json name, beams pulse on the kick. Click it = enter the SKY DECK
// (its own place: neon booth + the DJ panel). The cricket DJ flies up from the Hub when a remix starts and then stays aboard.
const SKYV = 'SKY DECK', SKYPW = 250, MAG = '#ff2bd6', CYA = '#00e5ff';
const SKY = {aboard: false, fly: null, wasBusy: false, glow: .35, rect: null, ship: {x: -99, y: 30}, panelOn: false};
try { SKY.aboard = localStorage.getItem('bugworks.djaboard') === '1'; } catch(e){}
const skyHide = n => ((SKY.aboard || !!SKY.fly) && /^dj$/i.test(n)) || skdAway('hub:' + n) || hvHubAway(n) || (typeof nlHide === 'function' && nlHide(n));   // interns asleep upstairs are not in the Hub (hive.js); the DJ bug leaves the Hub once it lives on the airship
function skyKick(t){ return Math.pow(1 - SKD.ph, 2); }   // the shared beat clock (skydeck.js): audio bar clock, or 120 bpm when silent
function skyBoard(){ SKY.aboard = true; SKY.fly = null; try { localStorage.setItem('bugworks.djaboard', '1'); } catch(e){} }
function skyTick(t, dt){ WXS.ship = (WXS.ship + dt / 75 * (1 + WXS.wind * 1.8 + WXS.storm * .6)) % 1; skdTick(t, dt); SKY.glow += ((MUS.busy ? 1 : .35) - SKY.glow) * Math.min(1, dt * 3);
  if (MUS.busy && !SKY.wasBusy && !SKY.aboard && !SKY.fly){ const B = VIEW === 'city' && G.blds && G.blds.find(q => q.z.hubz); if (B) SKY.fly = {t0: t, x0: B.door.x, y0: B.door.y - 4}; else skyBoard(); }
  SKY.wasBusy = !!MUS.busy; if (SKY.fly && (t - SKY.fly.t0 > 5 || VIEW !== 'city')) skyBoard(); }
function skyTicker(c, str, x, y, w, t, col){ const n = tw(str); c.save(); c.beginPath(); c.rect(x, y - 1, w, 7); c.clip();
  if (n <= w) text(c, str, x + Math.floor((w - n) / 2), y, col, 'left', null); else text(c, str, Math.round(x + w - ((t * 16) % (n + w + 6))), y, col, 'left', null); c.restore(); }
function skyLabel(){ return MUS.busy ? 'REMIXING...' : 'NOW PLAYING: ' + (MUS.name || '-'); }
function skyBeam(c, x0, y0, a, L, w, col, al){ const ex = x0 + Math.sin(a) * L, ey = y0 + Math.cos(a) * L, nx = Math.cos(a), ny = -Math.sin(a), gr = c.createLinearGradient(x0, y0, ex, ey);
  gr.addColorStop(0, rgba(col, al * 1.6)); gr.addColorStop(1, rgba(col, 0)); c.fillStyle = gr; c.beginPath(); c.moveTo(x0 - nx, y0 - ny); c.lineTo(ex - nx * w, ey - ny * w); c.lineTo(ex + nx * w, ey + ny * w); c.lineTo(x0 + nx, y0 + ny); c.closePath(); c.fill(); }
// the cricket (pink shell, headphones). x = centre, y = feet, k = pixel scale
function skyCricket(c, x, y, k, t, bob){ const sh = '#ff5fb8', yy = y + (bob ? k : 0);
  px(c, x - 4*k, y - 8*k, 8*k, 8*k, INK); px(c, x - 3*k, y - 7*k, 6*k, 6*k, '#2a2a50'); px(c, x - 4*k, y - k, 2*k, k, INK); px(c, x + 2*k, y - k, 2*k, k, INK);
  px(c, x - 4*k, yy - 15*k, 8*k, 7*k, INK); px(c, x - 3*k, yy - 14*k, 6*k, 5*k, sh); px(c, x - 2*k, yy - 12*k, k, k, '#fff'); px(c, x + k, yy - 12*k, k, k, '#fff');
  px(c, x - 3*k, yy - 16*k, 6*k, k, '#aab4d0'); px(c, x - 5*k, yy - 13*k, 2*k, 4*k, INK); px(c, x + 3*k, yy - 13*k, 2*k, 4*k, INK); px(c, x - 5*k, yy - 12*k, k, 2*k, CYA); px(c, x + 4*k, yy - 12*k, k, 2*k, MAG);
  px(c, x - 2*k, yy - 19*k, k, 3*k, sh); px(c, x + k, yy - 19*k, k, 3*k, sh); }
function skyShip(c, cx, cy, t, o){ const g = o.glow, k = o.kick, rowHW = (dy, a, b) => { const f = 1 - (dy / b) * (dy / b); return f <= 0 ? -1 : Math.round(a * Math.sqrt(f)); };
  glowAt(c, cx, cy + 2, 46, MAG, .06 + .2 * g + .07 * k); glowAt(c, cx + 8, cy + 6, 30, CYA, .04 + .12 * g);
  px(c, cx - 32, cy - 15, 6, 9, INK); px(c, cx - 31, cy - 14, 3, 7, MAG); px(c, cx - 32, cy + 6, 6, 9, INK); px(c, cx - 31, cy + 7, 3, 7, CYA);          // tail fins
  px(c, cx - 35, cy - 3, 2, 7, INK); px(c, cx - 34, cy + 1 - (Math.floor(t * 20) % 2 ? 3 : 1), 1, Math.floor(t * 20) % 2 ? 7 : 3, '#cfd8ff');               // propeller
  for (let dy = -10; dy <= 10; dy++){ const hw = rowHW(dy, 30, 10.6); if (hw >= 0) px(c, cx - hw, cy + dy, hw * 2 + 1, 1, INK); }
  for (let dy = -9; dy <= 9; dy++){ const hw = rowHW(dy, 29, 9.6); if (hw < 0) continue; px(c, cx - hw, cy + dy, hw * 2 + 1, 1, shade(dy < -4 ? '#4a3a78' : dy < 3 ? '#3a2c60' : '#2a1f48', g * .22)); }
  px(c, cx - rowHW(-2, 29, 9.6), cy - 2, rowHW(-2, 29, 9.6) * 2 + 1, 1, g > .6 ? '#ff7be8' : MAG); px(c, cx - rowHW(7, 29, 9.6), cy + 7, rowHW(7, 29, 9.6) * 2 + 1, 1, g > .6 ? '#7ff3ff' : CYA);   // neon trim
  for (let i = 0; i < 8; i++){ const wx = cx - 20 + Math.round(i * 5.7), off = (i * 7 + Math.floor(t * 1.3)) % 6 === 0; px(c, wx, cy - 7, 2, 2, off ? '#5a4a30' : i % 2 ? '#ffd166' : '#7ff3ff'); }   // glowing windows
  px(c, cx - 20, cy - 1, 41, 7, INK); px(c, cx - 19, cy, 39, 5, '#06030d'); skyTicker(c, o.label, cx - 19, cy, 39, t, o.busy ? '#ff7be8' : '#7cf0a0');          // LED ticker
  px(c, cx - 12, cy + 8, 25, 10, INK); px(c, cx - 11, cy + 9, 23, 8, '#2b2046'); px(c, cx - 11, cy + 16, 23, 1, Math.floor(t * 3) % 2 ? MAG : CYA);              // gondola
  px(c, cx - 10, cy + 9, 12, 7, INK); px(c, cx - 9, cy + 10, 10, 5, shade('#ff9ad8', -.45 + g * .3));
  if (o.cricket){ c.save(); c.beginPath(); c.rect(cx - 9, cy + 10, 10, 5); c.clip(); skyCricket(c, cx - 4, cy + 23, 1, t, skdBob(t, o.busy)); c.restore(); }
  if (!skdWin(c, cx, cy, t, k)){ px(c, cx + 3, cy + 10, 9, 5, INK); for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 3; gy++) px(c, cx + 4 + gx * 2, cy + 10 + gy * 2, 1, 1, k > .5 ? '#ff6ad5' : '#7a2a6a'); }   // speaker grille
  px(c, cx + 6, cy - 14, 1, 5, INK); px(c, cx + 6, cy - 15, 1, 1, Math.floor(t * 2) % 2 ? '#ff3b3b' : '#5a1a1a'); px(c, cx - 28, cy - 18, 1, 4, INK); px(c, cx - 28, cy - 19, 1, 1, Math.floor(t * 2 + 1) % 2 ? CYA : '#0a4a55');
  px(c, cx + 31, cy, 1, 1, Math.floor(t * 3) % 2 ? '#fff' : '#555'); glowAt(c, cx + 6, cy - 15, 5, '#ff3b3b', Math.floor(t * 2) % 2 ? .35 : .05);
  if (o.busy){ c.save(); const hy = cy + 19; for (let r = 0; r < 24; r++){ c.globalAlpha = .1 * (1 - r / 28); px(c, cx - 3 - r * .55, hy + r, 6 + r * 1.1, 1, CYA); }                    // hologram projector cone
    c.globalAlpha = .85; for (let i = -10; i <= 10; i += 2){ const h = 1 + Math.round(Math.abs(Math.sin(t * 8 + i * .7)) * 7); px(c, cx + i, hy + 16 - h / 2, 1, h, i % 4 ? CYA : MAG); } px(c, cx - 11, hy + 16, 22, 1, rgba(CYA, .6)); c.restore(); } }
function skyDrawCity(c, t, dt){ ncVhs(c, t); const W = G.W, cx = Math.round(-40 + WXS.ship * (W + 80)), cy = Math.round(HDR + 24 + Math.sin(t * .9) * 2), k = skyKick(t), g = SKY.glow, busy = !!MUS.busy;
  SKY.rect = {x: cx - 36, y: cy - 20, w: 72, h: 42}; SKY.ship = {x: cx, y: cy};
  c.save(); c.globalCompositeOperation = 'lighter'; const al = .06 + .1 * k + .08 * g;
  skyBeam(c, cx - 3, cy + 16, Math.sin(t * .55) * .55 - .15, 110, 12, MAG, al); skyBeam(c, cx + 3, cy + 16, Math.sin(t * .55 + 2.1) * .55 + .15, 110, 12, CYA, al); c.restore();
  skyShip(c, cx, cy, t, {glow: g, kick: k, busy, label: skyLabel(), cricket: SKY.aboard}); skdCity(c, t, dt);
  const f = SKY.fly; if (f){ const pos = p => { const e = p * p * (3 - 2 * p); return [f.x0 + (SKY.ship.x - f.x0) * e + Math.sin(t * 6) * 1.5 * (1 - e), f.y0 + (SKY.ship.y + 14 - f.y0) * e - Math.sin(Math.PI * p) * 18]; };
    const p = Math.min(1, (t - f.t0) / 5); for (let i = 1; i <= 5; i++){ const q = pos(Math.max(0, p - .035 * i)); px(c, q[0] + (i % 2 ? 2 : -2), q[1] - 4, 1, 1, i % 2 ? MAG : CYA); }
    const q = pos(p), fl = Math.floor(t * 14) % 2; px(c, q[0] - 8, q[1] - 11 - fl * 2, 4, 2, '#9de8ff'); px(c, q[0] + 5, q[1] - 11 - fl * 2, 4, 2, '#9de8ff'); skyCricket(c, q[0], q[1], 1, t, 0); } }
// ---- inside the Sky Deck
function skyStatic(c, r){ const {W, H} = G, sw = G.skyW, fy = HDR + Math.floor((H - HDR) * .56); G.skyFy = fy;
  px(c, 0, 0, W, H, '#07040d'); px(c, 0, HDR, sw, fy - HDR, '#170e2c'); for (let x = 6; x < sw; x += 14) px(c, x, HDR + 1, 1, fy - HDR - 3, '#20123d');
  px(c, 0, HDR, sw, 1, MAG); px(c, 0, HDR + 1, sw, 1, shade(MAG, -.6)); px(c, 0, fy - 2, sw, 2, '#0d0818'); px(c, 0, fy - 1, sw, 1, CYA);
  const n = Math.max(2, Math.floor(sw / 78)), ww = 40, wy = HDR + 9, wh = Math.min(34, fy - HDR - 28); G.skyWin = [];
  for (let i = 0; i < n; i++){ const wx = Math.round((i + .5) * sw / n - ww / 2); G.skyWin.push({x: wx, y: wy, w: ww, h: wh});
    px(c, wx - 2, wy - 2, ww + 4, wh + 4, INK); px(c, wx - 1, wy - 1, ww + 2, wh + 2, i % 2 ? MAG : CYA); px(c, wx, wy, ww, wh, '#0b0f2e'); px(c, wx, wy + wh * .55, ww, wh * .45, '#1a1040');
    for (let s = 0; s < 8; s++) px(c, wx + r() * ww, wy + r() * wh * .5, 1, 1, '#9aa8ff');
    for (let b = 0; b < ww - 3; b += 5){ const bh = 3 + Math.floor(r() * (wh * .45)); px(c, wx + b, wy + wh - bh, 4, bh, '#120a26'); for (let q = 0; q < 3; q++) if (r() < .6) px(c, wx + b + 1 + (q % 2) * 2, wy + wh - bh + 1 + q * 3, 1, 1, r() < .5 ? '#ffd166' : CYA); }
    px(c, wx + ww / 2, wy, 1, wh, INK); }
  px(c, 0, fy, sw, H - fy, '#10091f'); for (let k = 0; k < 9; k++) px(c, 0, fy + 3 + k * k * 1.4, sw, 1, '#2a1650');
  for (let i = -9; i <= 9; i++) for (let y = fy + 1; y < H; y++) px(c, sw / 2 + i * (4 + (y - fy) * .32), y, 1, 1, '#2a1650'); }
function skyDrawInside(c, t, dt){ const sw = G.skyW, fy = G.skyFy, k = skyKick(t), g = SKY.glow, busy = !!MUS.busy, cx = Math.floor(sw / 2), H = G.H;
  G.skyWin.forEach((w, i) => { px(c, w.x + (Math.floor(t * 2) * 7 + i * 13) % w.w, w.y + (Math.floor(t * 3) * 5 + i * 3) % Math.max(4, w.h >> 1), 1, 1, '#fff');
    c.save(); c.beginPath(); c.rect(w.x, w.y, w.w, w.h); c.clip(); wxPane(c, w, t, i); c.restore(); });   // storm: rain + lightning on the gondola windows, the party is already inside
  c.save(); c.globalCompositeOperation = 'lighter'; [[cx - 34, MAG, 0], [cx, CYA, 2], [cx + 34, MAG, 4]].forEach(([x, col, ph]) => skyBeam(c, x, HDR + 6, Math.sin(t * .8 + ph) * .7, fy - HDR + 40, 7, col, .05 + .1 * k + .05 * g)); c.restore();
  disc(c, cx, HDR + 9, 4, '#cfd8ff'); px(c, cx, HDR + 2, 1, 4, INK); for (let i = 0; i < 4; i++){ const a = t * 1.5 + i * 1.6; px(c, cx + Math.cos(a) * 3, HDR + 9 + Math.sin(a) * 3, 1, 1, i % 2 ? MAG : '#fff'); } glowAt(c, cx, HDR + 9, 16, CYA, .1 + .1 * k);
  const sg = G.skyWin[0], sy0 = sg.y + sg.h + 5, sgw = Math.min(116, sw - 70), lbl = skyLabel();
  px(c, cx - sgw / 2 - 2, sy0 - 2, sgw + 4, 9, INK); px(c, cx - sgw / 2 - 1, sy0 - 1, sgw + 2, 7, busy ? MAG : CYA); px(c, cx - sgw / 2, sy0, sgw, 5, '#06030d'); skyTicker(c, lbl, cx - sgw / 2, sy0, sgw, t, busy ? '#ff7be8' : '#7cf0a0'); glowAt(c, cx, sy0 + 2, sgw * .6, busy ? MAG : CYA, .08 + .06 * g);
  const cw = Math.max(70, Math.min(124, sw - 72)), tx = cx - Math.floor(cw / 2), ty = fy + 10, ck = H >= 175 ? 2 : 1;
  if (busy){ c.save(); for (let i = 0; i < 17; i++){ const h = 2 + Math.round(Math.abs(Math.sin(t * 8 + i * .8)) * 12); c.globalAlpha = .8; px(c, cx - 34 + i * 4, ty - 24 - h / 2, 2, h, i % 2 ? CYA : MAG); } c.restore(); }   // holographic waveform while remixing
  skyCricket(c, cx, ty + 6, ck, t, skdBob(t, busy));
  for (const sx of [8, sw - 28]){ px(c, sx, fy - 8, 20, 36, INK); px(c, sx + 1, fy - 7, 18, 34, '#1d1330'); px(c, sx + 1, fy - 7, 18, 1, CYA);
    disc(c, sx + 10, fy + 4, 5 + (k > .5 ? 1 : 0), INK); disc(c, sx + 10, fy + 4, 3, '#2c1d4a'); px(c, sx + 9, fy + 3, 2, 2, k > .4 ? MAG : '#7a2a6a'); disc(c, sx + 10, fy + 19, 3, INK); px(c, sx + 9, fy + 18, 2, 2, k > .4 ? CYA : '#0a4a55'); glowAt(c, sx + 10, fy + 4, 16, MAG, .05 + .12 * k); }
  px(c, tx - 1, ty - 1, cw + 2, 18, INK); px(c, tx, ty, cw, 16, '#2b1d44'); px(c, tx, ty, cw, 1, CYA); px(c, tx, ty + 15, cw, 1, MAG);
  [[tx + 4, MAG], [tx + cw - 34, CYA]].forEach(([dx, col], d) => { px(c, dx, ty + 2, 30, 12, '#1a1230'); const px0 = dx + 15, py0 = ty + 8, a = t * (busy ? 4.5 : 3.3) * (d ? -1 : 1);
    disc(c, px0, py0, 5, INK); disc(c, px0, py0, 2, col); px(c, px0 + Math.cos(a) * 4, py0 + Math.sin(a) * 4, 1, 1, '#fff'); px(c, dx + 26, ty + 3, 1, 7, '#aab4d0'); px(c, dx + 25, ty + 9, 2, 1, '#aab4d0'); });
  px(c, cx - 8, ty + 2, 16, 12, '#120b22'); for (let i = 0; i < 3; i++) px(c, cx - 6 + i * 5, ty + 4 + Math.floor(Math.abs(Math.sin(t * 1.3 + i * 2)) * 5), 2, 2, '#ffd166'); for (let i = 0; i < 5; i++) px(c, cx - 6 + i * 3, ty + 3, 2, 1, k * 5 > i ? '#7cf0a0' : '#1d4a30');
  const hx = Math.round(Math.sin(t * 6) * 3); px(c, tx + 19 + hx, ty + 4, 3, 2, '#ff5fb8'); px(c, tx + cw - 22 - hx, ty + 4, 3, 2, '#ff5fb8'); skdInside(c, t, dt);                    // hands on the decks
  for (const [x, ph] of [[34, 0], [sw - 62, 1.7]]){ const y = H - 27; px(c, x - 1, y - 2, 28, 20, INK); const recs = [MAG, CYA, '#ffd166', '#7cf0a0'];
    for (let i = 0; i < 10; i++) px(c, x + 1 + Math.floor(i * 2.5), y - 1 + (i % 3), 2, 8, recs[i % 4]); px(c, x, y + 6, 26, 11, '#3a2a1c'); px(c, x, y + 6, 26, 1, '#5a4430'); px(c, x + 11, y + 10, 4, 2, '#caa24a'); glowAt(c, x + 13, y + 2, 20, recs[Math.floor(t * .7 + ph) % 4], .12 + .08 * Math.sin(t * 2 + ph)); }
  text(c, SKYV, Math.round(sw / 2), 4, MAG, 'center'); text(c, '< CITY', G.back.x + 4, G.back.y + 3, hoverBack ? '#ffd166' : '#e8dcc0'); text(c, 'DJ VINYL', sw - 6, 4, '#9a8fae', 'right'); }
// ---- the DJ panel (docked right): now playing, remix / keep / undo, auto, the mixer sliders and the vinyl-crackle switch
let skyPanel = null;
function skyPanelSync(){ const on = VIEW === SKYV;
  if (!skyPanel){ skyPanel = document.createElement('div'); skyPanel.id = 'skyp'; skyPanel.style.width = SKYPW + 'px';
    skyPanel.innerHTML = `<div class="skh">♪ SKY DECK<span class="sp"></span><button id="skBack">‹ CITY</button></div><div class="skb"><div class="sks">NOW PLAYING</div><div id="skName">—</div><div id="skState" class="skd"></div>
      <div class="skr"><button id="skRemix">REMIX NOW</button><button id="skPin">☆ KEEP THIS ONE</button><button id="skUndo">UNDO</button></div>
      <label>AUTO<select id="skAuto"><option value="off">off</option><option value="daily">daily at 6 AM</option><option value="6h">every 6h</option></select></label>
      <div class="sks">MIXER</div><label>MASTER<input type="range" id="skMaster" min="0" max="100"></label><label>MUSIC<input type="range" id="skMusic" min="0" max="100"></label><label>SFX<input type="range" id="skSfx" min="0" max="100"></label>
      <label class="chk"><input type="checkbox" id="skMute"> MUTE ALL</label><label class="chk"><input type="checkbox" id="skCrackle"> Vinyl crackle</label><div class="sks">VERSIONS</div><div id="skHist"></div></div>`;
    $('map').appendChild(skyPanel);
    for (const [id, k] of [['skMaster', 'master'], ['skMusic', 'music'], ['skSfx', 'sfx']]) $(id).oninput = e => { MIXV[k] = e.target.value / 100; mixMode(); mixerSave(); soundLabel(); };
    $('skCrackle').onchange = e => { MIXV.crackle = e.target.checked; mixerSave(); }; $('skMute').onchange = e => { MIXV.mute = e.target.checked; mixMode(); mixerSave(); soundLabel(); };
    $('skRemix').onclick = () => { if (typeof BCM !== 'undefined' && BCM.remixNow){ BCM.remixNow(); toast('The DJ is flipping a new beat…'); } else djDo('/api/music/remix', {}, 'The DJ is mixing a new version…'); };   // the Beat Lab remix (the old music.json remix is retired) $('skPin').onclick = () => djDo('/api/music/pin', {pinned: !(MUS.view && MUS.view.pinned)});
    $('skUndo').onclick = () => djDo('/api/music/undo', {}, 'Back to the previous version'); $('skAuto').onchange = e => djDo('/api/music/auto', {mode: e.target.value}); $('skBack').onclick = () => setView('city'); }
  if (on !== SKY.panelOn){ SKY.panelOn = on; skyPanel.classList.toggle('on', on); if (on){ $('skMaster').value = MIXV.master * 100; $('skMusic').value = MIXV.music * 100; $('skSfx').value = MIXV.sfx * 100; $('skMute').checked = MIXV.mute; $('skCrackle').checked = !!MIXV.crackle; pollMusic(); renderSky(); } } }
function renderSky(){ const v = MUS.view; if (!skyPanel || VIEW !== SKYV || !v) return; $('skName').textContent = v.name || '—';
  $('skState').textContent = v.busy ? 'THE DJ IS MIXING…' : v.pinned ? 'PINNED: auto-remix leaves this one alone' : 'auto: ' + ({off: 'off', daily: 'daily at 6 AM', '6h': 'every 6h'})[v.auto];
  $('skPin').textContent = v.pinned ? '★ PINNED' : '☆ KEEP THIS ONE'; $('skPin').classList.toggle('on', !!v.pinned); if (document.activeElement !== $('skAuto')) $('skAuto').value = v.auto; $('skRemix').disabled = !!v.busy; $('skUndo').disabled = !!v.busy;
  $('skHist').innerHTML = (v.history || []).slice().reverse().map(h => `<div class="${h.file === v.file ? 'cur' : ''}"><span>${esc(h.name)}</span><i>${hms(h.ts).slice(0, 5)}</i></div>`).join(''); }

