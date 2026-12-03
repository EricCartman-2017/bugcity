// ---- room definition table + placer + per-frame passes (props themselves live in roomkit.js)
// item = [type, layer, f]: layer w = back wall, m = mid (furniture at the back of the floor), f = front (y-sorted with the crew); f = 0..1 along the room.
// Every room also gets a TO-DO board + a sky window automatically. l3 = decorations at Lv3, l5 = centerpiece at Lv5.
const RD_PAL = {shell: {wall: ['#3a2a1e', '#4b3626', '#5e4631'], a: '#3a2c20', b: '#43331f', moss: '#4a5a2a'}};   // Burrow: dirt walls
const RDEF = {
  paperbot: {items: [['chartwall', 'w', .08], ['clock', 'w', .5], ['vaultdoor', 'w', .95], ['safe', 'm', .02], ['tape', 'm', .3], ['counting', 'm', .62], ['ledgers', 'f', .3], ['plant', 'f', .9], ['lamp', 'm', .95]], l3: [['trophy', 'm', .45], ['rug', 'f', .6]], l5: 'fountain'},
  opend: {items: [['rack', 'm', .08], ['rack', 'm', .25], ['satdish', 'w', .15], ['patch', 'w', .55], ['fan', 'w', .9], ['oscope', 'm', .6], ['cables', 'f', .45], ['lamp', 'm', .95]], l3: [['trophy', 'm', .42], ['pennant', 'w', .35]], l5: 'giantserver'},
  'claude-trading': {items: [['starchart', 'w', .1], ['starchart', 'w', .6], ['crystal', 'm', .25], ['bigscope', 'm', .55], ['lamp', 'm', .95], ['plant', 'f', .85]], l3: [['trophy', 'm', .4], ['rug', 'f', .6]], l5: 'orrery'},
  'claude-school': {items: [['tallshelf', 'm', .05], ['tallshelf', 'm', .25], ['ladder', 'm', .38], ['chalkboard', 'w', .6], ['nook', 'f', .5], ['lamp', 'm', .95], ['plant', 'f', .9]], l3: [['trophy', 'm', .5], ['rug', 'f', .7]], l5: 'tome'},
  'claude-research': {items: [['mapw', 'w', .1], ['mapw', 'w', .55], ['jars', 'm', .3], ['lanternrack', 'w', .85], ['lamp', 'm', .95], ['plant', 'f', .9]], l3: [['trophy', 'm', .5], ['rug', 'f', .6]], l5: 'compass'},
  'claude-app': {items: [['pigeon', 'w', .1], ['pigeon', 'w', .55], ['chute', 'm', .4], ['parcelpile', 'f', .3], ['parcelpile', 'f', .7], ['lamp', 'm', .95]], l3: [['trophy', 'm', .6], ['pennant', 'w', .35]], l5: 'goldbox'},
  chromehearts: {items: [['gemcase', 'm', .05], ['gemcase', 'm', .25], ['scopeplat', 'm', .55], ['brazier', 'm', .9], ['lamp', 'm', .4], ['plant', 'f', .9]], l3: [['trophy', 'm', .75], ['pennant', 'w', .4]], l5: 'gemtree'},
  shell: {nowin: 1, items: [['term', 'm', .2], ['toolchest', 'm', .5], ['leverbox', 'w', .7], ['cart', 'f', .35], ['mushroom', 'f', .9], ['lamp', 'm', .95]], l3: [['trophy', 'm', .75], ['pennant', 'w', .35]], l5: 'goldcart'},
  builder: {items: [['furnacew', 'm', .3], ['bptable', 'm', .6], ['hangtools', 'w', .1], ['crane', 'w', .55], ['quench', 'f', .4], ['lamp', 'm', .95]], l3: [['trophy', 'm', .8], ['pennant', 'w', .3]], l5: 'goldanvil'},
  _: {items: [['tallshelf', 'm', .1], ['chalkboard', 'w', .1], ['lamp', 'm', .5], ['plant', 'f', .9]], l3: [['trophy', 'm', .75], ['rug', 'f', .6]], l5: 'statue'}};
const roomT = rm => { const T = THEMES[rm.theme], p = RD_PAL[rm.st.bot.name]; return p ? Object.assign({}, T, p) : T; };
const RDY = {w: rm => rm.y + WALLH - 4, m: rm => rm.y + WALLH + 9, f: rm => rm.st.y + SH - 14};
function rdPlace(rm){   // choose positions once per layout (nudged so props never overlap each other, the tool spots, the machine or the bed)
  const st = rm.st, def = RDEF[st.bot.name] || RDEF._, SW = G.SW, sp = chSpots(st).filter(s => s.wall).map(s => s.x), used = {w: [], m: [], f: []}, lay = [];
  const lo = {w: 5, m: 8, f: 26}, hi = {w: SW - 14, m: SW - 50, f: SW - 46};
  const put = (t, layer, f, lv, force) => { const T_ = RT[t]; if (!T_) return; const hw = (T_.w >> 1) + 1, n = lay.filter(q => q.t === t).length;
    for (const d of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5]){ const lx = lo[layer] + f * (hi[layer] - lo[layer]) + d * 6; if (lx < lo[layer] || lx > hi[layer]) continue; const x = Math.round(L(st, lx, 0));
      if (!force && (used[layer].some(u => Math.abs(u[0] - x) < hw + u[1]) || (layer === 'm' && sp.some(s => Math.abs(s - x) < hw + 9)))) continue;
      used[layer].push([x, hw]); lay.push({t, layer, x, y: Math.round(RDY[layer](rm)), lv, n, flat: !!T_.flat}); return; } };
  [['todo', 'w', .36], ...(def.nowin ? [] : [['win', 'w', .72]]), ...def.items].forEach(([t, ly, f]) => put(t, ly, f, 1));
  (def.l3 || []).forEach(([t, ly, f]) => put(t, ly, f, 3)); if (def.l5) put(def.l5, 'f', .5, 5, true);
  rm.lay = lay; rm.todo = null;
  for (const it of lay){ const T_ = RT[it.t]; if (it.lv > 1 || T_.dec === false) continue; const d = {k: T_.dec || 'gizmo', t: it.t, x: it.x, y: it.y - T_.h}; rm.decor.push(d); if (it.t === 'todo') rm.todo = {x: it.x, y: it.y - T_.h}; } }
function rdSpr(it){   // cached sprite of one static prop (anchor = bottom centre)
  const key = it.t + '|' + it.n, T_ = RT[it.t]; let s = RSP.get(key);
  if (!s){ const cv = document.createElement('canvas'), ox = (T_.w >> 1) + 5, oy = T_.h + 4; cv.width = T_.w + 10; cv.height = T_.h + 8; const cx = cv.getContext('2d'); T_.fn(cx, ox, oy, it); s = {cv, ox, oy}; RSP.set(key, s); }
  return s; }
function rdDraw(c, it, T_){ const s = rdSpr(it); if (it.layer !== 'w') px(c, it.x - (RT[it.t].w >> 1), it.y - 1, RT[it.t].w, 2, 'rgba(0,0,0,.3)'); c.drawImage(s.cv, it.x - s.ox, it.y - s.oy); }
function rdBake(c, rm, T){   // static layers of one room, drawn last in buildStatic's drawRoom
  rdPlace(rm); const fy1 = rm.y + rm.h, dx = rm.door.x;
  px(c, dx - 5, fy1 - 4, 10, 3, '#7a2a38'); px(c, dx - 5, fy1 - 4, 10, 1, '#a8404e'); px(c, dx - 4, fy1 - 2, 8, 1, '#4a1a24');   // doormat in front of the hallway door
  for (const it of rm.lay) if (it.lv === 1 && !(it.layer === 'f' && !it.flat)) rdDraw(c, it); }
function rdDyn(c, rm, t){   // per-frame: sky window, flickers/LEDs/steam, unlocked Lv3 decorations, dust motes
  const sk = hbSky(), b = rm.st.bot, lvl = chLvl(b.name), fy = rm.y + WALLH, o = rm.o || (rm.o = {});
  o.t = t; o.night = sk.night; o.sky = sk; o.on = isOn(b); o.fy = fy; o.lvl = lvl;
  if (o.night) px(c, rm.x + 3, fy, rm.w - 6, rm.h - WALLH, 'rgba(8,10,42,.2)');   // night: the room dims, lamps and screens carry the light
  for (const it of rm.lay){ if (it.lv > lvl) continue; const T_ = RT[it.t], fr = it.layer === 'f' && !it.flat; if (fr) continue;
    if (it.lv > 1) rdDraw(c, it); if (T_.an) T_.an(c, it.x, it.y, t, o, it); }
  for (let i = 0; i < 5; i++){ const x = rm.x + 8 + (i * 47 + t * (3 + i % 3)) % (rm.w - 16), y = fy + 4 + (i * 29 + 10 + Math.sin(t * .6 + i) * 6 + t * 1.5) % (rm.h - WALLH - 8);
    c.globalAlpha = .18 + .12 * Math.sin(t * 2 + i); px(c, x, y, 1, 1, '#f4ecd8'); } c.globalAlpha = 1; }
function rdFront(c, t, items){   // front layer + Lv5 centerpiece go into the crew's y-sort so bugs walk behind/in front of them
  if (VIEW === 'city' || !G.rooms) return;
  for (const rm of G.rooms){ if (!rm.lay || !rm.o) continue; const lvl = chLvl(rm.st.bot.name);
    for (const it of rm.lay){ if (it.lv > lvl || it.layer !== 'f' || it.flat) continue; const T_ = RT[it.t];
      items.push({y: it.y, f: () => { rdDraw(c, it); if (T_.an) T_.an(c, it.x, it.y, t, rm.o, it); }}); } } }
// ---- extra prop effects used by the new routines (todo board, ticker tape, any other prop)
Object.assign(LF_FX, {
  notes: (c, st, lf, t, k, g) => { const x = g.ax - 5 + Math.floor(k * 3) % 10, y = g.ay - 7; px(c, x, y, 4, 4, '#ffd166'); px(c, x + 1, y, 1, 1, '#e5484d'); px(c, x, y + 2, 3, 1, 'rgba(0,0,0,.3)'); if (Math.random() < CH.dt * 3) lfP(x + 2, y, '#ffd166', 1, 6); },
  tapefx: (c, st, lf, t, k, g) => { glowAt(c, g.ax + 4, g.ay - 2, 12, '#7fe0a0', .18); if (Math.random() < CH.dt * 10) lfP(g.ax + 6, g.ay - 4, '#f4ecd8', 1, 8); },
  gizmo: (c, st, lf, t, k, g) => { const p = .5 + .5 * Math.sin(k * 6); glowAt(c, g.ax, g.ay - 2, 12 + p * 4, st.bot.color, .16 + .12 * p); if (Math.random() < CH.dt * 8) lfP(g.ax - 5 + Math.random() * 10, g.ay - 6, st.bot.color, 1, 10); }
});
