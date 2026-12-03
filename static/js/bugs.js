// ---- the crew are little bugs: 'beetle' = shelled worker beetle, 'ant' = ant (Claude / Foreman), 'wasp' = flying striped mechanic.
// Head takes the station color, the shell a darker shade of it; facing: 0 up (back), 1 right, 2 down, 3 left.
function skelRows(kind, f, dir){
  const eyes = dir === 0 ? '.kHHHHHHHk.' : dir === 1 ? '.kHHHeHeHk.' : dir === 3 ? '.kHeHeHHHk.' : '.kHeHHHeHk.';
  const feel = dir === 1 ? ['......k..k.', '.......kk..'] : dir === 3 ? ['.k..k......', '..kk.......'] : ['..k.....k..', '...k...k...'];
  const mouth = dir === 0 ? '..kHHHHHk..' : dir === 1 ? '..kHHHmHk..' : dir === 3 ? '..kHmHHHk..' : '..kHHmHHk..';
  const head = feel.concat(['...kkkkk...', '..kHHHHHk..', eyes, mouth, '...kkkkk...']);
  const body = kind === 'ant' ? ['....kSk....', 'k..kSSSk..k', '.kkSSsSSkk.', '..kSSSSSk..', '...kkkkk...']
             : kind === 'wasp' ? ['..kYYYYYk..', '.kkkkkkkkk.', '..kYYYYYk..', '...kkkkk...', '....kYk....']
             : ['.kSSSkSSSk.', 'kSsSSkSSsSk', 'kSSSSkSSSSk', '.kSSSkSSSk.', '..kkkkkkk..'];
  const legs = f ? ['..k.k.k.k..', '.k.......k.'] : ['.k.k...k.k.', 'k.........k'];
  return head.concat(body, legs); }
function bugImg(kind, col, f, dir, mode){
  const key = ['bug',kind,col,f,dir,mode].join('|'); let c = SPC.get(key); if (c) return c;
  let rows = skelRows(kind, mode === 'dead' ? 0 : f, mode === 'dead' ? 2 : dir);
  if (kind === 'wasp'){ const w = f ? [[0,6],[1,6],[0,7]] : [[0,8],[0,9],[1,10]]; rows = setPx(rows, w.concat(w.map(([x,y]) => [10-x,y])), 'W'); }
  if (mode === 'dead') rows = rot(rows, 1);
  const dead = mode === 'dead', hd = dead ? '#6b6478' : col;
  const pal = {k:INK, H:hd, S: dead ? '#4e4858' : shade(col, -.35), s: dead ? '#6b6478' : shade(col, .35), Y: dead ? '#6b6478' : '#ffd166',
               m: dead ? '#241d2c' : shade(col, -.5), W:'#c9dcf7',
               e: mode === 'sleep' ? shade(hd, -.5) : mode === 'busy' ? '#fff1a8' : dead ? '#241d2c' : '#f4ecd8'};
  return sprImg(key, rows, pal); }
const BELL = ["..kkk..",".kRRRk.",".kRlRk.","kRRRRRk","kkkkkkk","...k..."];
const TOMB = ["..kkkkk..",".kGGGGGk.","kGGlGGGGk","kGkGkGkGk","kGGGGGGGk","kGkkGkkGk","kGGGGGGGk","kkkkkkkkk"];

// ---- the crew: everybody works inside their own room (no more walking to READ / EDIT / RUN shrines); the room's work lamp shows what they're doing
function goTo(e, tx, ty){ if (e.gx === tx && e.gy === ty) return; e.gx = tx; e.gy = ty; e.path = [[tx, ty]]; }
function dirOf(dx, dy){ return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); }
function stepE(e, dt, speed){ e.moving = false; let budget = speed*dt;
  while (e.path && e.path.length && budget > 1e-4){ const [tx,ty] = e.path[0], dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx,dy);
    if (d < .5){ e.x = tx; e.y = ty; e.path.shift(); continue; }
    const k = Math.min(1, budget/d); e.x += dx*k; e.y += dy*k; budget -= d*k; e.dir = dirOf(dx, dy); e.moving = true; e.phase = (e.phase || 0) + dt*speed; }
  if (!e.moving && e.rest != null) e.dir = e.rest; }
const MECH = {};
function stepCrew(t, dt){
  for (const n in ST){ const st = ST[n]; if (st.room) chStepStation(st, t, dt); }   // tool spots + routines: see CHARACTERS
  if (!G.exit) return; const door = {x: G.exit.x + Math.floor(G.exit.w/2), y: G.exit.y - 2};   // autopilot mechanics fly in through the front door
  for (const b of BOTS){ const ov = b.overseer, st = ST[b.name]; if (!st || !st.room){ delete MECH[b.name]; continue; }
    if (ov && ov.running && !MECH[b.name]) MECH[b.name] = {x: door.x, y: door.y, dir: 0, seed: Math.random()*9, bot: b.name};
    const m = MECH[b.name]; if (!m) continue;
    if (ov && ov.running){ goTo(m, L(st, MXL() + 16), st.y + 4); m.home = false; } else { goTo(m, door.x, door.y); m.home = true; }
    stepE(m, dt, 60); if (m.home && !m.moving) delete MECH[b.name]; }
  for (const n in MECH) if (!ST[n]) delete MECH[n];
}
function drawBug(c, e, kind, col, t, o){
  const f = e.moving ? Math.floor((e.phase || 0) / 3) % 2 : (o.busy ? Math.floor(t*6) % 2 : 0);
  const mode = o.dead ? 'dead' : o.sleeping ? 'sleep' : o.busy ? 'busy' : 'awake', im = bugImg(kind, col, kind === 'wasp' ? Math.floor(t*14) % 2 : f, e.dir || 0, mode);
  const fly = kind === 'wasp', bob = fly ? Math.round(Math.sin(t*8 + e.seed)) - 4 : (o.busy && !e.moving ? (Math.floor(t*4) % 2 ? -1 : 0) : 0);
  px(c, e.x - 4, e.y + 5, 9, 2, 'rgba(0,0,0,.45)');
  c.drawImage(im, Math.round(e.x - im.width/2), Math.round(e.y - im.height/2 + bob));
  if (o.carry === 'letter'){ px(c, e.x - 3, e.y - 11 + bob, 7, 5, INK); px(c, e.x - 2, e.y - 10 + bob, 5, 3, '#f4ecd8'); px(c, e.x, e.y - 9 + bob, 1, 1, '#c0461a'); }
  if (o.carry === 'glass'){ const gx = e.x + 3, gy = e.y - 11 + bob; px(c, gx - 2, gy - 2, 5, 5, INK); px(c, gx - 1, gy - 1, 3, 3, '#9fd8ff'); px(c, gx - 1, gy - 1, 1, 1, '#fff'); px(c, gx + 2, gy + 2, 2, 2, INK); px(c, gx + 3, gy + 3, 1, 1, '#c9973a'); }
  if (o.carry === 'book'){ px(c, e.x - 4, e.y - 1 + bob, 9, 5, INK); px(c, e.x - 3, e.y + bob, 3, 3, '#f4ecd8'); px(c, e.x + 1, e.y + bob, 3, 3, '#e3d6b8'); px(c, e.x, e.y - 1 + bob, 1, 5, '#7fb0d6'); }
  if (o.carry === 'tool'){ px(c, e.x - 1, e.y - 12 + bob, 3, 5, INK); px(c, e.x, e.y - 11 + bob, 1, 4, '#c9ccd1'); px(c, e.x - 1, e.y - 12 + bob, 3, 1, '#c9ccd1'); }
  if (o.sleeping){ const k = (t*.5 + e.seed) % 1; c.globalAlpha = 1 - k; text(c, 'z', e.x + 5 + Math.round(k*3), e.y - 8 - Math.round(k*8), '#9fc8ff'); c.globalAlpha = 1; }
}
function bubble(c, x, y, s, col){
  s = fit(s, 120); const w = tw(s) + 6, bx = Math.round(Math.min(Math.max(x - w/2, 2), G.W - w - 2)), by = Math.round(y - 19);
  px(c, bx, by, w, 10, INK); px(c, bx + 1, by + 1, w - 2, 8, '#17111f'); px(c, bx + 1, by + 1, w - 2, 1, col);
  px(c, x - 1, by + 10, 3, 1, INK); px(c, x, by + 11, 1, 1, INK); text(c, s, bx + 3, by + 3, '#f4ecd8', 'left', null); }
function tag(c, x, y, s, col){ s = fit(s, 70); const w = tw(s) + 4; px(c, x - w/2, y + 8, w, 7, INK); text(c, s, x - Math.floor(tw(s)/2), y + 9, col, 'left', null); }
// the Foreman (while it's thinking) and outside Claude sessions stand and work here: by the exit in a building, in the park in the city
function visitors(c, t, items, lx, rx, y, ext){
  if (THINKING || hvForeAt()){ const a = ACTS.find(q => q.id === 'commander'), e = {x: lx, y, dir: 2, seed: 3};
    items.push({y, f: () => { Object.assign(CH.fore, e); drawChar(c, CH.fore, 'foreman', t, {pose: a && (a.area === 'plan' || a.area === 'wait') ? 'think' : 'work', col: '#f4ecd8'}); tag(c, e.x, e.y, 'FOREMAN', '#ffd166');
      if (a && a.area === 'web' && Math.floor(t*3) % 2) glowAt(c, e.x + 4, e.y - 10, 7, '#b06cff', .35);
      items.push({y: 9999, f: () => bubble(c, e.x, e.y, (a && a.detail) || 'Working on it', '#ffd166')}); }}); }
  if (!ext) return; const now = Date.now()/1000; let k = 0;
  for (const a of ACTS){ if (!a.id.startsWith('ext:') || !a.area || a.area === 'idle' || now - a.ts > 120) continue; const e = {x: rx + k*16, y, dir: 2, seed: 5 + k}, col = a.color || '#b06cff'; k++;
    items.push({y, f: () => { drawBug(c, e, 'ant', col, t, {busy: true, carry: a.area === 'read' ? 'book' : null}); tag(c, e.x, e.y, a.label || 'CLAUDE', col);
      if (a.detail) items.push({y: 9999, f: () => bubble(c, e.x, e.y, a.detail, col)}); }}); }
}
function drawCrew(c, t){
  const items = [];
  chSpotsDraw(c, t);
  for (const n in ST){ const st = ST[n], e = st.bug; if (!e || !st.room || !hvAtWork(n)) continue; items.push({y: e.y, f: () => chDrawStation(c, st, t, items)}); }   // a bug is only drawn at its machine while HV.p says it is at work (hive.js)
  for (const n in MECH){ const m = MECH[n]; items.push({y: m.y + 30, f: () => { const working = !m.moving && !m.home, a = ACTS.find(x => x.id === 'ap:' + n);
    drawBug(c, m, 'wasp', '#e2b227', t, {busy: working, carry: 'tool'});
    if (working){ if (Math.random() < .4) px(c, m.x - 5 + Math.random()*10, m.y - 12 - Math.random()*5, 1, 1, '#fff1a8'); items.push({y: 9999, f: () => bubble(c, Math.round(m.x), Math.round(m.y - 4), (a && a.detail) || 'Inspecting', '#ffb627')}); }
    else if (m.home) items.push({y: 9999, f: () => bubble(c, Math.round(m.x), Math.round(m.y - 4), 'Done, flying back', '#ffb627')}); }}); }
  hbZoneFx(c, t, items);
  if (G.lobby){ const ex = G.exit.x + Math.floor(G.exit.w/2); visitors(c, t, items, ex - 22, ex + 22, G.lobby.y + Math.floor(G.lobby.h/2) + 1, isLab(VIEW)); }
  items.sort((p, q) => p.y - q.y); for (let i = 0; i < items.length; i++) items[i].f();
}

// ================================================================ CHARACTERS: one shared sprite system for every bug (stations, Hub, Foreman)
// A "look" block (bots.json / Hub agent card) describes species, cloak, mask, accessory, glow. Sprites are 20x20, drawn once per
// (look, pose, frame, facing, tier, blink) into cached canvases; one animation loop drives them all. XP/levels come from /api/bugs.
const CH = {looks: {}, prog: {}, lvSeen: {}, lvInit: false, lc: {}, lc2: {}, walk: [], parts: [], burst: {}, nextW: 0, dt: .03, fore: {x: 0, y: 0, dir: 2, seed: 3}, fly: []};
try { const s = localStorage.getItem('bugworks.lvseen'); if (s){ CH.lvSeen = JSON.parse(s) || {}; CH.lvInit = true; } } catch(e){}
const CHC = new Map();
const CH_TITLES = ['Hatchling', 'Apprentice', 'Journeyman', 'Expert', 'Master'];
const hex2 = n => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
function chGray(c){ const [r, g, b] = hexrgb(c), v = Math.round((r + g + b) / 3 * .75 + 22); return '#' + hex2(v) + hex2(v) + hex2(v + 6); }
const chLum = c => { const [r, g, b] = hexrgb(c); return (r * 3 + g * 6 + b) / 10; };
function genLook(key, sp, col){ col = /^#[0-9a-f]{6}$/i.test(col || '') ? col : '#7fb0d6';
  const hm = {beetle: 'antennae', moth: 'feather', ladybug: 'dome', mantis: 'hood', firefly: 'antennae', snail: 'dome', dragonfly: 'feather', cicada: 'antennae', bee: 'antennae', ant: 'antennae'};
  return {name: String(key).replace(/^./, m => m.toUpperCase()), species: sp || 'beetle', title: 'Worker', shell: col, cloak: '#26335a', trim: shade(col, .2), mask: 'visor', maskc: shade(col, -.2), head: hm[sp] || 'antennae',
    acc: 'none', glow: col, tool: 'quill', body: 'std', personality: 'A new bug, still finding its feet.', quirk: 'Looks around curiously.'}; }
function lookOf(key, sp, col){ let L = CH.lc[key]; if (L) return L; let raw = CH.looks[key];
  if (!raw && HB.data){ const a = HB.data.agents.find(q => q.name.toLowerCase() === key); if (a){ if (a.look && a.look.name) raw = a.look; sp = sp || a.species; col = col || a.color; } }
  L = Object.assign(genLook(key, sp, col), raw || {}); L._k = [key, L.shell, L.cloak, L.glow, L.head, L.acc, L.body, L.mask, L.maskc, L.trim, L.tool].join('|'); if (raw) CH.lc[key] = L; return L; }
const chLvl = key => (CH.prog[key] || {lvl: 1}).lvl || 1;
function chDims(L){ const b = L.body; return b === 'tall' ? {leg: 3, ch: 8, hh: 5, c0: 6, c1: 8, hw: 8} : b === 'big' ? {leg: 2, ch: 7, hh: 5, c0: 8, c1: 12, hw: 10} : b === 'small' ? {leg: 1, ch: 4, hh: 5, c0: 6, c1: 8, hw: 8} : {leg: 2, ch: 6, hh: 5, c0: 6, c1: 10, hw: 8}; }
const CH_ARM = {idle: [[1, 3]], walk: [[1, 3]], work: [[2, 1], [3, -1], [2, -2], [3, 0]], quirk: [[2, 2], [3, 0], [3, -2], [2, 0]], think: [[0, -1]], happy: [[2, -3], [2, -4], [2, -3]], alert: [[3, -2], [3, -3]]};
const CH_N = {idle: 4, quirk: 4, walk: 4, work: 4, think: 3, happy: 3, alert: 2, sleep: 2, dead: 1, ball: 4};
const CH_FPS = {idle: 2, quirk: 6, work: 7, think: 3, happy: 9, alert: 14, sleep: 1.2, dead: 1, ball: 9};
const chGP = (pose, f) => pose === 'think' ? [0, 2, 1][f % 3] : (pose === 'work' || pose === 'quirk') ? 1 + (f & 1) : pose === 'alert' ? 2 : 0;
function chHand(L, pose, f){ const D = chDims(L), A = CH_ARM[pose] || CH_ARM.idle, a = A[f % A.length], cTop = 20 - D.leg - D.ch; return [10 + D.c0 / 2 + a[0], cTop + 1 + a[1]]; }
const GOLD = '#c9a23a';
// held tools: d = body (gets the ink outline), x = glints/sparks drawn after the outline. s = {gp, gl, m: rest|work|quirk, sig}
const TOOLS = {
  abacus: {d: (P, x, y, f, s) => { P(x - 1, y - 3, 5, 4, '#7a5230'); P(x, y - 2, 3, 2, '#2a1a10'); P(x + (f & 1), y - 2, 1, 1, GOLD); P(x + 2 - (f & 1), y - 1, 1, 1, GOLD); },
    x: (P, x, y, f, s) => { if (s.m === 'quirk' || s.sig){ const k = [0, 2, 3, 2][f & 3]; P(x + 1, y - 5 - k, 2, 2, '#ffd166'); P(x + 1, y - 5 - k, 1, 1, '#fff1a8'); } }},
  wire: {d: (P, x, y, f, s) => { P(x - 1, y - 2, 3, 3, '#c9783a'); P(x, y - 1, 1, 1, '#2a1a10'); P(x + 2, y - 1, 1, 1, '#c9783a'); },
    x: (P, x, y, f, s) => { if (s.m !== 'rest' || s.sig){ P(x + 3, y - 2 + (f & 1), 1, 1, '#fff1a8'); P(x + 4, y - 3 - (f & 1), 1, 1, s.gl); } }},
  crystal: {d: (P, x, y, f, s) => { const c = s.gp ? s.gl : shade(s.gl, -.45); P(x, y - 5, 1, 1, c); P(x - 1, y - 4, 3, 2, c); P(x, y - 2, 1, 1, c); },
    x: (P, x, y, f, s) => { if (s.gp) P(x, y - 4, 1, 1, '#fff'); }},
  chalk: {d: (P, x, y, f, s) => { P(x - 1, y - 3, 4, 3, '#f4ecd8'); P(x, y - 3, 1, 3, '#9a8fae'); if (s.m !== 'rest') P(x + 3, y - 5 + (f & 1), 1, 2, '#f4ecd8'); },
    x: (P, x, y, f, s) => { if (s.m === 'work') P(x + 1 + (f & 1), y - 4 - (f >> 1), 1, 1, '#fff'); }},
  lantern: {d: (P, x, y, f, s) => { P(x, y - 5, 1, 1, '#6b5a3c'); P(x - 1, y - 4, 3, 1, '#6b5a3c'); P(x - 1, y - 3, 3, 3, s.gp ? '#ffe9a8' : s.gl); P(x - 1, y, 3, 1, '#6b5a3c'); },
    x: (P, x, y, f, s) => { P(x, y - 2, 1, 1, s.gp > 1 ? '#fff' : '#ffe9a8'); }},
  parcel: {d: (P, x, y, f, s) => { P(x - 1, y - 3, 4, 3, '#f4ecd8'); P(x + 1, y - 3, 1, 3, '#c9973a'); P(x, y - 2, 1, 1, '#c0461a'); }},
  gem: {d: (P, x, y, f, s) => { P(x, y - 3, 2, 2, s.gl); P(x - 1, y - 1, 4, 1, '#f4ecd8'); },
    x: (P, x, y, f, s) => { if (s.m !== 'rest' || s.sig){ const k = f & 3; P(x - 1 + k, y - 4 - (k & 1), 1, 1, '#fff'); P(x + 3 - k, y - 3 + (k & 1), 1, 1, s.gl); } }},
  pick: {d: (P, x, y, f, s) => { P(x, y - 6, 1, 8, '#8a6a40'); P(x - 2, y - 7, 5, 1, '#9aa0aa'); P(x - 2, y - 6, 1, 1, '#9aa0aa'); },
    x: (P, x, y, f, s) => { if (s.m === 'work') for (let i = 0; i < 3; i++) P(x + 2 + ((f + i) & 3), y + 1 - ((f * 2 + i * 2) & 3), 1, 1, '#8a6a50'); }},
  hammer: {d: (P, x, y, f, s) => { P(x, y - 5, 1, 6, '#7a5230'); P(x - 2, y - 8, 5, 3, '#6b7280'); P(x - 2, y - 8, 5, 1, s.m !== 'rest' ? s.gl : '#9aa0aa'); },
    x: (P, x, y, f, s) => { if (s.m !== 'rest') for (let i = 0; i < 3; i++) P(x - 3 + ((f * 3 + i * 3) % 8), y - 9 - ((f + i) & 3), 1, 1, i ? '#ffd166' : '#fff1a8'); }},
  megaphone: {d: (P, x, y, f, s) => { P(x - 1, y - 3, 2, 3, '#b8262b'); P(x + 1, y - 4, 3, 5, '#e5484d'); P(x + 3, y - 5, 1, 7, '#ffd166'); },
    x: (P, x, y, f, s) => { if (s.m !== 'rest'){ P(x + 5, y - 3 + (f & 1), 1, 1, '#fff1a8'); P(x + 6, y - 1 - (f & 1), 1, 1, s.gl); } }},
  bell: {d: (P, x, y, f, s) => { P(x + 1, y - 9, 1, 10, '#8a6a40'); P(x, y - 11, 3, 2, '#e0c050'); },
    x: (P, x, y, f, s) => { if (s.m !== 'rest'){ P(x + 1 + ((f & 1) ? 2 : -2), y - 10, 1, 1, '#fff1a8'); P(x + 4, y - 12 - (f & 1), 1, 1, '#ffd166'); } }},
  lens: {d: (P, x, y, f, s) => { P(x - 1, y - 4, 4, 4, '#c9973a'); P(x, y - 3, 2, 2, '#9fd8ff'); P(x + 2, y, 1, 2, '#c9973a'); },
    x: (P, x, y, f, s) => { if (s.m !== 'rest' && (f & 1)) P(x, y - 3, 1, 1, '#fff'); }},
  quill: {d: (P, x, y, f, s) => { P(x, y - 1, 1, 1, '#f4ecd8'); P(x + 1, y - 2, 1, 1, '#f4ecd8'); P(x + 2, y - 3, 1, 1, '#f4ecd8'); P(x + 3, y - 4, 1, 1, s.gl); },
    x: (P, x, y, f, s) => { if (s.m === 'work') P(x - 1 + (f & 1) * 2, y + 1, 1, 1, '#9a8fae'); }},
  stamp: {d: (P, x, y, f, s) => { const k = s.m !== 'rest' && (f & 1) ? 1 : 0; P(x, y - 3 + k, 2, 3, '#8a5a2a'); P(x - 1, y + k, 4, 2, '#c0461a'); },
    x: (P, x, y, f, s) => { if (s.m === 'work' && (f & 1)) P(x - 1, y + 3, 4, 1, s.gl); }}
};
// ---- one character sprite: cloak, mask, ornament, accessory, held tool, then an automatic 1px ink outline
function chDraw(g, L, pose, f, back, tier, blink){
  const D = chDims(L), cx = 10, dead = pose === 'dead', P = (x, y, w, h, k) => px(g, x, y, w, h, k), sig = tier >= 2;
  const base = v => dead ? chGray(v) : v, cl = base(L.cloak), clD = shade(cl, -.35), clL = shade(cl, .22), sh = base(L.shell), shD = shade(sh, -.35), shL = shade(sh, .3), tr = base(L.trim), gl = base(L.glow), mk = base(L.maskc || L.shell);
  const gp = chGP(pose, f), hoodlike = L.mask === 'hood' || L.mask === 'full' || L.mask === 'visor', s = {gp, gl, m: pose === 'work' ? 'work' : pose === 'quirk' ? 'quirk' : 'rest', sig, f};
  let hnd = null;
  if (pose === 'ball'){
    disc(g, cx, 15, 4, sh); const a = f * Math.PI / 4; for (let k = -3; k <= 3; k++) P(cx + Math.round(Math.cos(a) * k), 15 + Math.round(Math.sin(a) * k), 1, 1, shD);
    for (let k = -3; k <= 3; k++) P(cx + Math.round(Math.cos(a + 1.57) * k * .7), 15 + Math.round(Math.sin(a + 1.57) * k * .7), 1, 1, cl); P(cx - 2, 13, 1, 1, shL);
  } else if (pose === 'sleep' || dead){
    const w = D.hw + 4 + (L.body === 'big' ? 2 : 0), y1 = 19, x0 = cx - w / 2;
    if (dead){ P(x0, y1 - 2, w, 3, cl); P(x0 + 1, y1 - 2, w - 2, 1, clL); P(x0 - 3, y1 - 3, 4, 4, sh); P(x0 - 2, y1 - 2, 1, 1, INK); P(x0 - 1, y1 - 2, 1, 1, INK); P(x0 + w - 3, y1 - 5, 1, 3, shD); P(x0 + w - 1, y1 - 5, 1, 3, shD); }
    else { const h = f ? 5 : 4; for (let r = 0; r < h; r++){ const ww = Math.max(2, w - 2 * Math.max(0, r - 1)), xx = cx - Math.floor(ww / 2); P(xx, y1 - r, ww, 1, r === h - 1 ? clL : cl); P(xx + ww - 1, y1 - r, 1, 1, clD); }
      if (tier >= 1) P(x0, y1 - 1, w, 1, tr); P(x0 - 2, y1 - 3, 5, 4, sh); P(x0 - 2, y1, 5, 1, shD); P(x0 - 1, y1 - 1, 2, 1, INK); P(x0 - 2, y1 - 4, 1, 1, shD); if (L.acc === 'tail') P(x0 + w, y1 - 1, 2, 2, shD); }
  } else {
    const hd = pose === 'idle' ? [0, 1, 1, 0][f] : (pose === 'walk' || pose === 'work' || pose === 'quirk') ? (f & 1) : pose === 'think' ? (f === 1 ? 1 : 0) : 0;
    const csw = pose === 'walk' ? [-1, 0, 1, 0][f] : pose === 'idle' ? [0, 0, 1, 0][f] : pose === 'alert' ? (f ? 1 : -1) : 0, as = [0, 1, 0, -1][f % 4];
    const yF = 20 - D.leg, cTop = yF - D.ch, hTop = cTop - D.hh + 1 + hd, hw = D.hw, eR = hTop + 2, big = L.body === 'big';
    if (L.acc === 'tail'){ P(cx - 9, yF - 3, 3, 3, shD); P(cx - 8, yF - 2, 1, 1, tr); }
    const lf = pose === 'walk' ? f : -1;
    for (const [lx, lift] of [[cx - 3 - (big ? 1 : 0), lf === 1], [cx + 2, lf === 3]]) P(lx, yF + (lift ? 1 : 0), big ? 2 : 1, D.leg - (lift ? 1 : 0), shD);
    for (let i = 0; i < D.ch; i++){ let w = D.c0 + Math.round((D.c1 - D.c0) * i / Math.max(1, D.ch - 1)); w += w % 2; const x0 = cx - w / 2 + (i >= D.ch - 2 ? csw : 0);
      P(x0, cTop + i, w, 1, cl); P(x0 + w - 2, cTop + i, 2, 1, clD); if (i >= 2 && !back) P(cx - 1, cTop + i, 1, 1, clD); if (i === D.ch - 1) P(x0, cTop + i, w, 1, tier >= 1 ? tr : clD); if (i === 1) P(x0, cTop + i, 1, 1, clL); }
    P(cx - D.c0 / 2, cTop, D.c0, 1, tr); if (tier >= 1){ P(cx - D.c0 / 2 - 1, cTop, 1, 2, tr); P(cx + D.c0 / 2, cTop, 1, 2, tr); }
    if (L.acc === 'scarf'){ P(cx - D.c0 / 2 - 1, cTop, D.c0 + 2, 2, tr); P(cx + D.c0 / 2 + (csw > 0 ? 1 : 0), cTop + 2, 1, 3, tr); }
    if (L.acc === 'satchel'){ line(g, cx - 2, cTop + 1, cx + 2, cTop + 3, '#b8864a'); P(cx + 2, cTop + 2, 3, 3, '#8a5a2a'); }
    if (L.acc === 'tail') P(cx - D.c1 / 2 - 2, cTop + D.ch - 3, 3, 3, '#c9783a');
    // head (+ hood), ornament, face
    const hood = L.mask === 'hood', rowsW = [hw - 4, hw - 2, hw, hw, hw - 2];
    for (let r = 0; r < D.hh; r++){ const w = rowsW[r], x0 = cx - w / 2; P(x0, hTop + r, w, 1, hood ? cl : sh); if (r === D.hh - 1) P(x0, hTop + r, w, 1, hood ? clD : shD); else P(x0 + w - 1, hTop + r, 1, 1, hood ? clD : shD); }
    if (!hood) P(cx - hw / 2 + 1, hTop + 1, 1, 1, shL); else { P(cx - 1, hTop - 1, 2, 1, cl); P(cx, hTop - 2, 1, 1, cl); if (!back) P(cx - 2, hTop + 1, 4, D.hh - 2, '#0c1020'); }
    const ant = (n, tipc) => { for (const sd of [-1, 1]){ const bx = sd < 0 ? cx - 3 : cx + 2; for (let i = 0; i < n; i++) P(bx + sd * (i >> 1) + (i >= n - 2 ? as : 0), hTop - 1 - i, 1, 1, i === n - 1 ? tipc : shD); } };
    const hd_ = L.head;
    if (hd_ === 'mandibles'){ for (const [dx, y, h2, k] of [[4, hTop - 1, 3, shD], [3, hTop - 2, 1, shD], [2, hTop - 3, 1, shL]]){ P(cx - 1 - dx, y, 1, h2, k); P(cx + dx, y, 1, h2, k); } }
    else if (hd_ === 'antennae') ant(3, sig ? gl : shL); else if (hd_ === 'stick') ant(5, gl); else if (hd_ === 'feather'){ ant(3, '#fff'); for (const sd of [-1, 1]) P((sd < 0 ? cx - 3 : cx + 2) + sd * 2, hTop - 3, 1, 1, shL); }
    else if (hd_ === 'hood') ant(2, gl);
    else if (hd_ === 'horn'){ P(cx - 1, hTop - 1, 2, 1, shD); P(cx - 1, hTop - 2, 2, 1, shD); P(cx, hTop - 3, 1, 1, shL); P(cx + 1, hTop - 4, 1, 1, shL); }
    else if (hd_ === 'crown'){ P(cx - 3, hTop - 1, 6, 1, tr); P(cx - 3, hTop - 2, 1, 1, tr); P(cx - 1, hTop - 2, 2, 1, tr); P(cx + 2, hTop - 2, 1, 1, tr); P(cx - 3, hTop - 3, 1, 1, '#ff8ad0'); P(cx, hTop - 3, 1, 1, '#7fe0ff'); P(cx + 2, hTop - 3, 1, 1, '#ffd166'); }
    else if (hd_ === 'presshat'){ P(cx - hw / 2 - 1, hTop - 1, hw + 2, 1, '#3a2c20'); P(cx - hw / 2 + 1, hTop - 3, hw - 2, 2, '#8a6a40'); P(cx - hw / 2 + 1, hTop - 2, hw - 2, 1, '#5a4630'); P(cx + 1, hTop - 3, 3, 2, '#f4ecd8'); P(cx + 2, hTop - 2, 1, 1, '#c0392b'); }   // reporter's press hat with a PRESS card
    else if (hd_ === 'dome'){ P(cx - hw / 2 + 1, hTop - 1, hw - 2, 1, shD); P(cx - hw / 2 + 2, hTop - 1, 2, 1, shL); P(cx - 2, hTop, 1, 1, INK); P(cx + 1, hTop, 1, 1, INK); }
    else if (hd_ === 'helmet'){ P(cx - hw / 2, hTop - 1, hw, 2, tr); P(cx - hw / 2 + 1, hTop - 2, hw - 2, 1, tr); if (!back) P(cx - 1, hTop, 2, 1, gl); }
    if (!back){
      const bg = L.mask === 'half' || L.mask === 'round' || L.mask === 'none' ? sh : hood ? '#0c1020' : mk;
      if (L.mask === 'half') P(cx - hw / 2 + 1, hTop + 3, hw - 2, 2, mk); else if (L.mask === 'full'){ P(cx - hw / 2 + 1, hTop + 1, hw - 2, D.hh - 1, mk); P(cx - 1, hTop + 1, 2, 1, shade(mk, .25)); } else if (L.mask === 'visor') P(cx - hw / 2 + 1, eR, hw - 2, 1, mk);
      const rim = gp === 2 ? gl : gp === 1 ? shade(gl, -.4) : null, dark = chLum(bg) < 110, ec = pose === 'alert' ? '#ff4a4a' : dark ? (hoodlike ? (pose === 'think' && !gp ? shade(gl, -.5) : gl) : '#f4ecd8') : INK;
      for (const ex of [cx - 2, cx + 1]){
        if (blink) P(ex, eR, 1, 1, dark ? shade(bg, .2) : INK);
        else if (pose === 'happy'){ P(ex, eR, 1, 1, ec); P(ex - 1, eR + 1, 1, 1, dark ? bg : sh); }
        else if (L.mask === 'round'){ P(ex, eR - 1, 1, 2, '#f4ecd8'); P(ex, eR, 1, 1, INK); } else P(ex, eR, 1, 1, ec); }
      if (pose === 'happy') P(cx - 1, eR + 2, 2, 1, dark ? '#f4ecd8' : INK);
      if (rim && L.mask !== 'round'){ P(cx - hw / 2, eR, 1, 1, rim); P(cx + hw / 2 - 1, eR, 1, 1, rim); }
      if (L.acc === 'monocle'){ for (const [dx, dy] of [[0, -1], [1, -1], [2, -1], [0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 2], [3, 3], [3, 4]]) P(cx + dx, eR + dy, 1, 1, tr); }
      if (L.acc === 'specs'){ P(cx - 3, eR - 1, 6, 1, tr); P(cx - 3, eR + 1, 6, 1, tr); P(cx - 3, eR, 1, 1, tr); P(cx + 2, eR, 1, 1, tr); }
    }
    // arms + held tool
    const sx0 = cx + D.c0 / 2, sy0 = cTop + 1, A = CH_ARM[pose] || CH_ARM.idle, a = A[f % A.length]; hnd = [sx0 + a[0], sy0 + a[1]];
    line(g, sx0 - 1, sy0, hnd[0], hnd[1], cl); P(hnd[0], hnd[1], 1, 1, shL);
    const lx0 = cx - D.c0 / 2; if (pose === 'happy' || pose === 'alert'){ line(g, lx0, sy0, lx0 - 2, sy0 - 3, cl); P(lx0 - 2, sy0 - 3, 1, 1, shL); } else { line(g, lx0, sy0, lx0 - 1, sy0 + 3, cl); P(lx0 - 1, sy0 + 3, 1, 1, shL); }
    const T = TOOLS[L.tool]; if (T) T.d(P, hnd[0], hnd[1], f, s);
  }
  chOutline(g);
  if (hnd){ const T = TOOLS[L.tool]; if (T && T.x) T.x(P, hnd[0], hnd[1], f, s); }
}
function chOutline(g){ const d = g.getImageData(0, 0, 20, 20).data, m = [], n = (x, y) => x >= 0 && y >= 0 && x < 20 && y < 20 && d[(y * 20 + x) * 4 + 3] > 20;
  for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++){ if (d[(y * 20 + x) * 4 + 3] > 20) continue; if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) m.push([x, y]); }
  g.fillStyle = INK; for (const [x, y] of m) g.fillRect(x, y, 1, 1); }
function charImg(L, pose, f, dir, tier, blink){
  const key = [L._k, pose, f, dir, tier, blink ? 1 : 0].join('|'); let c = CHC.get(key); if (c) return c; if (CHC.size > 3000) CHC.clear();
  const a = document.createElement('canvas'); a.width = 20; a.height = 20; chDraw(a.getContext('2d', {willReadFrequently: true}), L, pose, f, dir === 0, tier, blink);
  if (dir === 3){ c = document.createElement('canvas'); c.width = 20; c.height = 20; const x = c.getContext('2d'); x.translate(20, 0); x.scale(-1, 1); x.drawImage(a, 0, 0); } else c = a;
  CHC.set(key, c); return c; }
function chCarry(c, x, y, kind){
  if (kind === 'letter'){ px(c, x - 3, y - 3, 7, 5, INK); px(c, x - 2, y - 2, 5, 3, '#f4ecd8'); px(c, x, y - 1, 1, 1, '#c0461a'); }
  else if (kind === 'glass'){ px(c, x - 2, y - 3, 5, 5, INK); px(c, x - 1, y - 2, 3, 3, '#9fd8ff'); px(c, x - 1, y - 2, 1, 1, '#fff'); }
  else if (kind === 'book'){ px(c, x - 4, y - 3, 9, 5, INK); px(c, x - 3, y - 2, 3, 3, '#f4ecd8'); px(c, x + 1, y - 2, 3, 3, '#e3d6b8'); px(c, x, y - 3, 1, 5, '#7fb0d6'); }
  else if (kind === 'tool'){ px(c, x - 1, y - 4, 3, 6, INK); px(c, x, y - 3, 1, 4, '#c9ccd1'); px(c, x - 1, y - 4, 3, 1, '#c9ccd1'); }
  else if (kind === 'coin'){ px(c, x - 3, y - 2, 6, 4, INK); px(c, x - 2, y - 1, 4, 2, '#ffd166'); px(c, x - 2, y - 1, 1, 1, '#fff1a8'); }
  else if (kind === 'scroll'){ px(c, x - 5, y - 2, 11, 4, INK); px(c, x - 4, y - 1, 9, 2, '#bfe0ff'); px(c, x - 4, y - 1, 1, 2, '#2f6bb0'); px(c, x + 4, y - 1, 1, 2, '#2f6bb0'); }
  else if (kind === 'note'){ px(c, x - 3, y - 4, 6, 8, INK); px(c, x - 2, y - 3, 4, 6, '#ffd166'); px(c, x - 1, y - 1, 2, 1, '#7a6a58'); px(c, x - 1, y + 1, 1, 1, '#7a6a58'); px(c, x, y - 3, 1, 1, '#ff5a5f'); }
  else if (kind === 'gem'){ px(c, x - 2, y - 3, 5, 5, INK); px(c, x - 1, y - 2, 3, 3, '#ff8ad0'); px(c, x - 1, y - 2, 1, 1, '#fff'); } }
// ---- draw a character: pose picks the animation set; level picks the cloak upgrade (tier), glow and aura
function drawChar(c, e, key, t, o){
  let L = lookOf(key, o.sp, o.col), pr = CH.prog[key], lvl = o.lvl || (pr ? pr.lvl : 1), tier = lvl >= 4 ? 2 : lvl >= 3 ? 1 : 0, pose = o.pose || 'idle'; const sd = e.seed || 1;
  if (o.tool && o.tool !== L.tool){ const k2 = L._k + '>' + o.tool; L = CH.lc2[k2] || (CH.lc2[k2] = Object.assign({}, L, {tool: o.tool, _k: k2})); pose = pose === 'idle' ? 'quirk' : pose; }
  if (pose === 'idle' && o.q !== false){ if (e.qn == null) e.qn = t + 3 + Math.random() * 8; if (t > e.qn){ e.qu = t + (L.tool === 'parcel' ? 3.2 : 2.4); e.qn = e.qu + 7 + Math.random() * 9; } if (t < (e.qu || 0)) pose = 'quirk'; }
  const ball = pose === 'quirk' && L.tool === 'parcel'; if (ball) pose = 'ball';
  const n = CH_N[pose], f = pose === 'walk' ? (o.wf != null ? o.wf : Math.floor((e.phase || 0) / 2.6)) % 4 : ball ? Math.floor(t * CH_FPS.ball) % 4 : Math.floor(t * CH_FPS[pose] + sd * 3) % n;
  const blink = (pose === 'idle' || pose === 'walk' || pose === 'think' || pose === 'work') && ((t + sd * 7.3) % 4.1) < .14, dir = e.dir === 0 ? 0 : e.dir === 3 ? 3 : 1, mir = dir === 3;
  const im = charImg(L, pose, f, dir, tier, blink);
  let ox = 0, oy = 0; if (pose === 'happy' && !o.still) oy = -Math.round(Math.abs(Math.sin(t * 9 + sd)) * 4); if (pose === 'alert') ox = Math.floor(t * 20) % 2 ? 1 : -1; if (ball) ox = Math.round(Math.sin(t * 2.4) * 6);
  oy += o.bob || 0; const S_ = o.sc || 1, X = Math.round(e.x + ox), Y = Math.round(e.y + (o.dy || 0) + oy);
  px(c, X - 4 * S_, e.y + (o.dy || 0) + 5 * S_, 9 * S_, 2, 'rgba(0,0,0,.45)'); if (S_ === 1) c.drawImage(im, X - 10, Y - 14); else c.drawImage(im, X - 10 * S_, Y - 14 * S_, 20 * S_, 20 * S_);
  const gl = L.glow, gp = chGP(pose, f), hd = pose === 'sleep' || pose === 'dead' || pose === 'ball' ? null : chHand(L, pose, f), hx = hd ? X + ((mir ? 19 - hd[0] : hd[0]) - 10) * S_ : X, hy = hd ? Y + (hd[1] - 14) * S_ : Y;
  if (pose !== 'dead' && pose !== 'sleep'){
    if (gp || tier >= 2 || /^(lantern|crystal|hammer)$/.test(L.tool)) glowAt(c, hx, hy - 2, (5 + gp * 3 + (tier >= 2 ? 2 : 0)) * S_, gl, (/^(lantern|crystal)$/.test(L.tool) ? .2 : .08) + gp * .1 + (tier >= 2 ? .12 : 0));
    if (L.head === 'helmet' && dir !== 0) glowAt(c, X + (mir ? -1 : 0), Y - 6 * S_, 8 * S_, gl, .22);
    if (L.acc === 'tail'){ const st = o.tail || 'up', col = st === 'down' ? (Math.floor(t * 14) % 3 ? '#ff4a4a' : '#5a1f24') : st === 'off' ? '#3a4a40' : (Math.floor(t * 2) % 2 ? '#9dff6a' : '#3f7a35'), tx = X + (mir ? 6 : -9) * S_;
      px(c, tx, Y + 2 * S_, 2 * S_, 2 * S_, col); if (st !== 'off') glowAt(c, tx + 1, Y + 3 * S_, 7 * S_, col, .3); }
    if (L.head === 'crown' && (pose === 'work' || pose === 'quirk' || pose === 'happy') && Math.random() < .25) px(c, X - 3 + Math.random() * 6, Y - 14 + Math.random() * 3, 1, 1, '#fff');
  }
  if (pose === 'sleep' && o.zzz !== false){ const k = (t * .5 + sd) % 1; c.globalAlpha = 1 - k; text(c, 'z', X + 5 * S_ + Math.round(k * 3), Y - 8 * S_ - Math.round(k * 8), '#9fc8ff'); c.globalAlpha = 1; }
  if (pose === 'dead' && Math.random() < dtRate(.6)) CH.parts.push({x: X + Math.random() * 8 - 4, y: Y + 2, vx: (Math.random() - .5) * 4, vy: -3 - Math.random() * 3, l: 1.2, l0: 1.2, col: '#8a8296'});
  if (o.carry && pose === 'walk') chCarry(c, X, Y - 17 * S_, o.carry); else if (o.carry && o.hold && pose !== 'sleep' && pose !== 'dead') chCarry(c, X + (mir ? -3 : 3) * S_, Y - 5 * S_, o.carry);
  if (CH.burst[key]){ chBurst(X, Y - 8 * S_, gl, 16); delete CH.burst[key]; e.happy = t + 2.4; }
  if (lvl >= 5 && pose !== 'dead' && pose !== 'sleep'){ glowAt(c, X, Y - 6 * S_, 12 * S_, gl, .1 + .04 * Math.sin(t * 3)); if (Math.random() < dtRate(6)) CH.parts.push({x: X + Math.random() * 8 - 4, y: Y + 3, vx: (Math.random() - .5) * 6, vy: -6 - Math.random() * 6, l: 1, l0: 1, col: Math.random() < .5 ? gl : '#fff1a8'}); }
  if (o.badge !== false && pose !== 'dead') chBadge(c, X + 5 * S_, Y - 17 * S_, lvl);
}
const dtRate = r => CH.dt * r;
function chBadge(c, x, y, lvl){ px(c, x, y, 7, 7, INK); px(c, x + 1, y + 1, 5, 5, lvl >= 5 ? '#ffd166' : lvl >= 3 ? '#7fb0d6' : '#6a6080'); text(c, String(lvl), x + 2, y + 1, INK, 'left', null); }
function chBurst(x, y, col, n){ for (let i = 0; i < n; i++){ const a = Math.random() * 6.28, v = 14 + Math.random() * 26; CH.parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, l: .9 + Math.random() * .6, l0: 1.3, col: i % 3 ? col : '#fff1a8'}); } }
function chParts(c, dt){ if (!CH.parts.length) return; if (CH.parts.length > 120) CH.parts.splice(0, CH.parts.length - 120);
  for (let i = CH.parts.length - 1; i >= 0; i--){ const p = CH.parts[i]; p.l -= dt; if (p.l <= 0){ CH.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 22 * dt; c.globalAlpha = Math.min(1, p.l / (p.l0 * .5)); px(c, p.x, p.y, 1, 1, p.col); } c.globalAlpha = 1; }
// ================================================================ LIFE: one scheduler for idle routines, reacting props, meetings (stations + Hub)
// An idle bug picks a weighted-random activity in its OWN room every 6-15s, walks there, does it for 4-10s (own animation + prop reaction + tiny chip sound),
// and chains 2-3 actions at higher levels (take book -> read -> write). A busy station still wins (chStepStation); routines resume afterwards.
const LF = {snd: 0}, lfR = (a, b) => a + Math.random() * (b - a), lfPickW = c => { let s = 0; for (const q of c) s += q.w; let r = Math.random() * s; for (const q of c){ r -= q.w; if (r <= 0) return q; } return c[c.length - 1]; };
const LF_SND = {coin: [1976, 2637], clink: [1568], tap: [2000], thud: [196], book: [660, 784], page: [1200], pour: [520, 640], ping: [2349], beep: [1568, 1175], click: [1100], flame: [330], creak: [440, 392], tick: [1760], yawn: [330, 262], chat: [988], key: [1900]};
SFX.chip = k => { if (VIEW === 'city') return; const n = performance.now(); if (n - LF.snd < 80) return; LF.snd = n; (LF_SND[k] || LF_SND.click).forEach((f, i) => tone(f, .03, {type: 'square', vol: .03, when: i * .035})); };
function lfP(x, y, col, n, v){ for (let i = 0; i < n; i++) CH.parts.push({x, y, vx: (Math.random() - .5) * (v || 20), vy: -4 - Math.random() * (v || 20) * .6, l: .45 + Math.random() * .4, l0: .8, col}); }
const lfM = st => ({x: L(st, MXL(), 32), y: st.y + 9});
const LF_SPOTPOSE = {readdesk: 'think', shelf: 'think', telescope: 'think', globe: 'think', screen: 'think', pedestal: 'think', rack: 'think', maptable: 'think', mailbox: 'think', ticker: 'think'};
// t = target specs (spot:/prop:/decor:/mach:/here/free), pose, d = seconds, w = weight, lvl = unlock level, take/fx/snd/beat, ch = follow-up actions
const LF_ACT = {
  coins: {t: ['prop:coins', 'prop:bag'], pose: 'work', fx: 'coinhop', snd: 'coin', beat: .35, w: 3, ch: ['bars', 'chest']},
  bars: {t: ['prop:bars'], pose: 'work', fx: 'barstack', snd: 'clink', beat: .7, w: 2},
  chest: {t: ['prop:chest'], pose: 'work', fx: 'lid', snd: 'creak', beat: 1.2, w: 2, lvl: 2, take: 'coin', ch: ['coins', 'bars']},
  screens: {t: ['spot:chart', 'spot:screen', 'spot:ticker', 'decor:board'], pose: 'think', fx: 'screen', snd: 'tap', beat: .3, w: 3},
  flip: {t: ['here'], pose: 'quirk', fx: 'flip', d: [3, 5], w: 1},
  feed: {t: ['mach:furnace'], pose: 'work', fx: 'coal', beat: 1.6, w: 2, lvl: 2},
  gauge: {t: ['decor:gauge', 'spot:switch'], pose: 'think', fx: 'needle', snd: 'tick', beat: .25, w: 3},
  cable: {t: ['mach:radar', 'spot:reel'], pose: 'work', fx: 'cable', snd: 'beep', beat: 1.6, w: 3},
  reboot: {t: ['decor:board', 'spot:switch', 'spot:ticker'], pose: 'work', fx: 'reboot', snd: 'beep', beat: 1.2, d: [4, 6], w: 2},
  tail: {t: ['here'], pose: 'idle', fx: 'tail', d: [3, 5], w: 1},
  takebook: {t: ['decor:shelf', 'spot:shelf'], pose: 'work', fx: 'bookfly', snd: 'book', beat: 1, d: [3, 5], take: 'book', w: 3, ch: ['read', 'write']},
  read: {t: ['spot:readdesk', 'prop:books', 'spot:maptable'], pose: 'think', fx: 'page', snd: 'page', beat: 1.2, d: [5, 8], w: 2, ch: ['write']},
  write: {t: ['spot:chalk', 'spot:ledger', 'spot:readdesk'], pose: 'work', fx: 'chalk', snd: 'tap', beat: .3, w: 2, drop: 1},
  stir: {t: ['mach:flask'], pose: 'work', fx: 'stir', snd: 'pour', beat: .6, w: 3},
  polish: {t: ['prop:orb', 'spot:pedestal'], pose: 'work', fx: 'glow', snd: 'ping', beat: 1.1, w: 2},
  candle: {t: ['prop:candles'], pose: 'quirk', fx: 'flare', snd: 'flame', beat: 1, lvl: 2, w: 1},
  runes: {t: ['prop:runes'], pose: 'think', fx: 'runes', snd: 'ping', beat: 1.3, lvl: 3, w: 1},
  scope: {t: ['prop:scope', 'spot:telescope'], pose: 'think', fx: 'scope', snd: 'click', beat: 1.4, w: 3},
  gems: {t: ['spot:tray', 'spot:case'], pose: 'work', fx: 'sparkle', snd: 'ping', beat: .5, w: 3},
  beacon: {t: ['prop:beacon', 'spot:beacon'], pose: 'work', fx: 'beacon', snd: 'flame', beat: .9, lvl: 2, w: 2},
  map: {t: ['prop:maptable', 'spot:maptable'], pose: 'think', fx: 'map', snd: 'page', beat: 1.1, lvl: 2, w: 2},
  tools: {t: ['prop:toolbox', 'spot:toolbox'], pose: 'work', fx: 'lid', snd: 'clink', beat: 1, take: 'tool', w: 3, ch: ['hammer', 'lever']},
  lever: {t: ['spot:lever'], pose: 'work', fx: 'lever', beat: 1.6, w: 2},
  hammer: {t: ['spot:anvil', 'prop:anvil'], pose: 'work', fx: 'hammer', snd: 'thud', beat: .4, w: 3},
  blow: {t: ['mach:forge', 'spot:furnace'], pose: 'work', fx: 'blow', snd: 'flame', beat: .8, w: 2},
  roll: {t: ['spot:blueprint'], pose: 'work', fx: 'roll', snd: 'page', beat: .8, take: 'scroll', w: 2, ch: ['hammer', 'blow']},
  wander: {t: ['free'], pose: 'idle', d: [1.5, 3], w: .7},
  spot: {t: [], pose: 'work', fx: 'spotfx', snd: 'tap', beat: .45, w: 1.6}
};
const LF_ROOM = {paperbot: ['coins', 'bars', 'chest', 'screens', 'flip', 'feed'], opend: ['gauge', 'cable', 'reboot', 'tail'],
  'claude-trading': ['takebook', 'read', 'write', 'stir', 'polish', 'candle', 'screens'], 'claude-school': ['takebook', 'read', 'write', 'stir', 'polish', 'runes', 'candle'],
  'claude-research': ['takebook', 'read', 'write', 'stir', 'polish', 'scope', 'map', 'runes'], 'claude-app': ['takebook', 'read', 'write', 'stir', 'polish', 'candle'],
  chromehearts: ['scope', 'gems', 'beacon', 'map'], shell: ['tools', 'lever', 'hammer', 'feed'], builder: ['hammer', 'blow', 'roll', 'tools', 'feed'],
  _: ['takebook', 'read', 'write', 'polish', 'scope', 'tools', 'coins', 'screens', 'gauge', 'flip']};
function lfTarget(st, specs, sp, nU, mach){
  const rm = st.room, e = st.bug, o = [];
  for (const s of specs){ const [k, n] = s.split(':');
    if (k === 'spot') sp.forEach((q, i) => { if (q.k === n && i < nU) o.push({x: q.sx, y: q.sy, face: 2, kind: 'spot', i, ref: q, ax: q.x, ay: q.y}); });
    else if (k === 'prop'){ for (const p of rm.props || []) if (p.k === n) o.push({x: p.x + 7, y: p.y + 8, face: 2, kind: 'prop', ref: p, ax: p.x + 6, ay: p.y}); }
    else if (k === 'decor'){ for (const d of rm.decor || []) if (d.k === n) o.push({x: d.x, y: st.y + 30, face: 2, kind: 'decor', ref: d, ax: d.x, ay: d.y + 8}); }
    else if (k === 'mach'){ if (mach === n){ const m = spotOf(st, 'console'); o.push({x: m.x, y: m.y - 3, face: 0, kind: 'mach', ref: null, ax: m.x, ay: st.y + 23}); } }
    else if (k === 'here' && e) o.push({x: e.x, y: e.y, face: 2, kind: 'here', ref: null, ax: e.x, ay: e.y});
    else if (k === 'free'){ const x = L(st, lfR(14, MXL() - 10), 0), y = st.y + lfR(30, 50); o.push({x, y, face: 2, kind: 'free', ref: null, ax: x, ay: y}); } }
  return o.length ? o[Math.floor(Math.random() * o.length)] : null;
}
function lfNeighbor(st){ const c = []; for (const rm of G.rooms){ const o = rm.st; if (o && o !== st && rm.y === st.room.y && o.mode === 'idle' && o.lf && !o.lf.soc && o.bug && o.lf.stage !== 1) c.push(o); } return c.length ? c[Math.floor(Math.random() * c.length)] : null; }
function lfMeet(st, B, t){ const lf = st.lf, lb = B.lf, seq = [], item = Math.random() < .4 ? ['book', 'coin', 'scroll', 'gem'][Math.floor(Math.random() * 4)] : null;
  for (let i = 0; i < 4; i++) seq.push(['!', '?', '♪', '...'][Math.floor(Math.random() * 4)]);
  lf.act = null; lf.stage = 0; lf.q = []; lf.carry = item; lb.act = null; lb.stage = 0; lb.q = []; lb.carry = null;
  lf.soc = {m: B, role: 'go', st: 0, t0: t, seq, item}; lb.soc = {m: st, role: 'wait', st: 0, t0: t}; }
// two station bugs on the same floor meet at one door: A walks the hallway to B's door, B steps up to it, they trade emotes (sometimes an item), A walks home
function lfSocSt(st, lf, t, r){
  const s = lf.soc, B = s.m, e = st.bug, ra = st.room, rb = B.room, ok = B.lf && B.lf.soc && B.lf.soc.m === st && B.mode === 'idle', inD = q => ({x: q.door.x, y: q.y + q.h - 9});
  if (s.role === 'wait'){ if (!ok || t - s.t0 > 40){ lf.soc = null; lf.next = t + lfR(2, 5); lf.p = {x: e.x, y: e.y}; r.p = lf.p; return r; }
    const d = inD(ra); lf.p = d; lf.face = 2; r.p = d; r.face = 2; return r; }
  if (!ok || (s.st === 0 && t - s.t0 > 30)){ if (s.st < 2){ s.st = 2; s.t1 = t; } }
  const door = inD(ra), hall = ra.hallY, back = [[ra.door.x, hall], [door.x, door.y]];
  if (s.st === 0){ const p = {x: rb.door.x, y: hall}; r.p = p; r.path = [[ra.door.x, door.y], [ra.door.x, hall], [p.x, p.y]]; r.face = 0; lf.p = p; lf.face = 0;
    const bd = inD(rb), bb = B.bug; if (!e.moving && Math.hypot(e.x - p.x, e.y - p.y) < 2.5 && bb && Math.hypot(bb.x - bd.x, bb.y - bd.y) < 3){ s.st = 1; s.t0 = t; SFX.chip('chat'); } return r; }
  if (s.st === 1){ const u = t - s.t0, idx = Math.floor(u / 1.6), sp = idx % 2 ? B : st, ot = idx % 2 ? st : B; r.p = lf.p; r.face = 0;
    sp.lf.em = {k: s.seq[idx % 4], until: s.t0 + (idx + 1) * 1.6 - .1}; ot.lf.em = null; if (Math.floor(u / 1.6) !== s.lastI){ s.lastI = idx; SFX.chip('chat'); }
    if (s.item && u > 3.2 && !s.gave){ s.gave = 1; lf.carry = null; B.lf.carry = s.item; SFX.chip('coin'); }
    if (u > 6.4){ B.lf.carry = null; B.lf.em = null; lf.em = null; s.st = 2; s.t1 = t; } return r; }
  const p = {x: door.x, y: door.y}; r.p = p; r.path = back; r.face = 2; lf.p = p; lf.carry = null; lf.em = null;
  if (!e.moving && Math.hypot(e.x - p.x, e.y - p.y) < 2.5){ lf.soc = null; lf.next = t + lfR(2, 5); lf.p = {x: e.x, y: e.y}; if (B.lf && B.lf.soc && B.lf.soc.m === st){ B.lf.soc = null; B.lf.next = t + lfR(2, 6); B.lf.p = {x: B.bug.x, y: B.bug.y}; } }
  return r;
}
function lfStation(st, t, sp, lvl){
  const rm = st.room, e = st.bug || {x: sp[0].sx, y: sp[0].sy, moving: false}, nU = Math.min(sp.length, lvl >= 5 ? sp.length : lvl), mach = machineOf(st.bot);
  const lf = st.lf || (st.lf = {act: null, stage: 0, next: t + lfR(1, 4), np: 0, q: [], p: {x: e.x, y: e.y}, face: 2, carry: null, last: '', em: null});
  const r = {p: lf.p, face: lf.face, pose: 'idle', cur: -1, path: null};
  if (lf.soc) return lfSocSt(st, lf, t, r);
  if (!lf.act && t >= lf.next){
    let c = null; while (lf.q.length && !c){ const id = lf.q.shift(), a = LF_ACT[id], tg = a && lfTarget(st, a.t, sp, nU, mach); if (tg) c = {id, a, tg}; }
    if (!c){ const cand = [];
      for (const id of (LF_ROOM[st.bot.name] || LF_ROOM._).concat(['wander'])){ const a = LF_ACT[id]; if (!a || lvl < (a.lvl || 1)) continue; const tg = lfTarget(st, a.t, sp, nU, mach); if (tg) cand.push({id, a, tg, w: a.w || 1}); }
      sp.forEach((q, i) => { if (i < nU) cand.push({id: 'spot', a: Object.assign({}, LF_ACT.spot, {pose: LF_SPOTPOSE[q.k] || 'work'}), tg: {x: q.sx, y: q.sy, face: 2, kind: 'spot', i, ref: q, ax: q.x, ay: q.y}, w: 1.6}); });
      const nb = lfNeighbor(st); if (nb) cand.push({id: 'visit', nb, w: .9});
      const pool = cand.filter(q => q.id !== lf.last || cand.length < 2); c = pool.length ? lfPickW(pool) : null;
      if (c && c.id === 'visit'){ lf.last = 'visit'; lfMeet(st, c.nb, t); lf.np = t + lfR(6, 15); return lfSocSt(st, lf, t, r); }
      if (c){ const mx = lvl >= 4 ? 2 : lvl >= 3 ? 1 : 0; lf.q = []; for (const id of (c.a.ch || [])){ if (lf.q.length >= mx) break; const a2 = LF_ACT[id]; if (a2 && lvl >= (a2.lvl || 1) && lfTarget(st, a2.t, sp, nU, mach)) lf.q.push(id); } lf.np = t + lfR(6, 15); } }
    if (c){ lf.act = c.a; lf.id = c.id; lf.tg = c.tg; lf.stage = 0; lf.p = {x: c.tg.x, y: c.tg.y}; lf.face = c.tg.face; lf.last = c.id; } else lf.next = t + 3;
  }
  if (lf.act){ const A = lf.act, tg = lf.tg;
    if (lf.stage === 0 && !e.moving && Math.hypot(e.x - tg.x, e.y - tg.y) < 2.5){ lf.stage = 1; lf.t0 = t; lf.dur = lfR(...(A.d || [4, 10])); lf.nb = -1; lf.cn = -1; }
    if (lf.stage === 1){ lf.k = t - lf.t0; r.pose = A.pose || 'work'; r.cur = tg.kind === 'spot' ? tg.i : -1; if (A.take && lf.k > .8) lf.carry = A.take;
      const nb = Math.floor(lf.k / (A.beat || .5)); if (nb !== lf.nb){ lf.nb = nb; if (A.snd) SFX.chip(A.snd); }
      if (lf.k >= lf.dur){ if (A.drop) lf.carry = null; lf.act = null; lf.stage = 0; if (!lf.q.length) lf.carry = null; lf.next = lf.q.length ? t : Math.max(t, lf.np); if (Math.random() < .3) lf.em = {k: ['♪', '!', '...'][Math.floor(Math.random() * 3)], until: t + 1.8}; r.pose = 'idle'; r.cur = -1; } } }
  r.p = lf.p; r.face = lf.face; return r;
}
function lfSleep(st, t){ const z = st.zz || (st.zz = {n: t + lfR(15, 40), u: 0}); if (t > z.n){ z.u = t + 3; z.n = t + lfR(25, 60); SFX.chip('yawn'); } }   // sleepers wake now and then to stretch and yawn
// ---- the Hub: desks, plants, the Ledger mailbox, the greenhouse windows, and friends
const LF_HUB = {
  type: {pose: 'work', d: [5, 9], w: 3, snd: 'key', beat: .22, fx: 'desk', ch: ['mail']},
  water: {pose: 'work', d: [5, 8], w: 2, snd: 'pour', beat: .6, fx: 'water', ch: ['window']},
  mail: {pose: 'think', d: [3, 5], w: 2, snd: 'click', beat: 1, fx: 'mail', ch: ['type']},
  window: {pose: 'think', d: [5, 8], w: 2, lvl: 2, snd: 'chat', beat: 2, fx: 'window', ch: ['water']},
  stroll: {pose: 'idle', d: [1.5, 3], w: 1.5},
  chat: {w: 2}
};
const lfPlants = g => [10, g.sw - 10].concat(g.sw > 200 ? [Math.round(g.sw * .3)] : []).map(x => ({x, y: g.y1 + 8}));
function lfHubTg(id, g){
  if (id === 'type'){ const d = g.desks[Math.floor(Math.random() * g.desks.length)]; return d && {x: d.x, y: d.y + 30, f: 1, ref: d}; }
  if (id === 'water'){ const P = lfPlants(g), p = P[Math.floor(Math.random() * P.length)], s = p.x < g.sw / 2 ? 1 : -1; return {x: p.x + s * 14, y: p.y - 2, f: -s, ref: p}; }
  if (id === 'mail') return {x: g.mail.x - 12, y: g.mail.y + 6, f: 1, ref: g.mail};
  if (id === 'window'){ const p = g.panes[Math.floor(Math.random() * g.panes.length)]; return p && {x: p.x + p.w / 2, y: g.y0 - 6, f: Math.random() < .5 ? 1 : -1, ref: p}; }
  return {x: 10 + Math.random() * (g.sw - 20), y: g.y0 + Math.random() * (g.y1 - g.y0), f: 0, ref: null}; }
function lfHubMate(b){ const c = []; for (const n in HB.bugs){ const o = HB.bugs[n]; if (o !== b && o.loc === 'hub' && !o.cur && !(o.active > 0) && !o.leaving && o.lf && !o.lf.soc && o.lfPose !== 'sleep') c.push(o); } return c.length ? c[Math.floor(Math.random() * c.length)] : null; }
function lfSocHub(b, lf, t, dt, g){
  const s = lf.soc, m = s.m, ok = m && m.lf && m.lf.soc && m.lf.soc.m === b && m.loc === 'hub' && !m.cur && !(m.active > 0) && !m.leaving;
  if (!ok){ lf.soc = null; lf.next = t + 2; lf.em = null; b.parcel = null; return; }
  if (s.role === 'wait'){ b.face = m.x > b.x ? 1 : -1; b.lfPose = 'idle'; if (t - s.t0 > 25){ lf.soc = null; lf.next = t + 2; } return; }
  if (s.st === 0){ if (hbMove(b, m.x - (b.x < m.x ? 1 : -1) * 13, m.y, 18, dt)){ s.st = 1; s.t0 = t; b.face = m.x > b.x ? 1 : -1; m.face = -b.face; SFX.chip('chat'); } else if (t - s.t0 > 25){ lf.soc = null; m.lf.soc = null; lf.next = t + 2; } return; }
  const u = t - s.t0, idx = Math.floor(u / 1.5), sp = idx % 2 ? m : b, ot = idx % 2 ? b : m; b.lfPose = m.lfPose = 'idle'; sp.lf.em = {k: s.seq[idx % 4], until: s.t0 + (idx + 1) * 1.5 - .1}; ot.lf.em = null;
  if (idx !== s.li){ s.li = idx; SFX.chip('chat'); } if (s.item && u > 3 && !s.gave){ s.gave = 1; b.parcel = null; m.parcel = b.col; SFX.chip('coin'); }
  if (u > 6){ m.parcel = null; b.parcel = null; lf.em = m.lf.em = null; lf.soc = null; m.lf.soc = null; lf.next = t + lfR(3, 8); m.lf.next = t + lfR(3, 8); } }
function lfHub(b, t, dt, g){
  const lvl = chLvl(b.name.toLowerCase()), night = hbSky().night; if (b.busyAt == null) b.busyAt = t;
  const lf = b.lf || (b.lf = {act: null, stage: 0, next: t + lfR(1, 4), np: 0, q: [], last: '', k: 0}); lf.tick = t; b.mode = 'idle'; b.lfPose = null;
  if (lf.soc) return lfSocHub(b, lf, t, dt, g);
  const idle = t - b.busyAt;
  if (idle > 120 || (night && idle > 15)){   // nothing to do for 2 minutes (or it is night): go to bed; wake now and then to stretch and yawn
    lf.act = null; lf.q = []; if (!lf.bed) lf.bed = {x: Math.round(16 + ((b.seed * 7.3) % 1) * (g.sw - 32)), y: g.y1 + 6}; if (!hbMove(b, lf.bed.x, lf.bed.y, 16, dt)) return;
    b.lfPose = 'sleep'; const z = lf.zz || (lf.zz = {n: t + lfR(15, 40), u: 0}); if (t > z.n){ z.u = t + 3; z.n = t + lfR(25, 60); SFX.chip('yawn'); lf.em = {k: '...', until: t + 3}; } if (z.u > t) b.lfPose = 'happy'; return; }
  lf.zz = null; lf.bed = null;
  if (!lf.act && t >= lf.next){
    let id = null, tg = null; while (lf.q.length && !tg){ id = lf.q.shift(); tg = lfHubTg(id, g); }
    if (!tg){ const c = []; for (const k in LF_HUB){ const a = LF_HUB[k]; if (lvl < (a.lvl || 1)) continue; if (k === 'chat'){ const o = lfHubMate(b); if (o) c.push({k, w: a.w, o}); } else c.push({k, w: a.w}); }
      const pool = c.filter(q => q.k !== lf.last || c.length < 2), p = lfPickW(pool); id = p.k; lf.last = id; lf.np = t + lfR(6, 15);
      if (id === 'chat'){ const o = p.o, seq = [], item = Math.random() < .35; for (let i = 0; i < 4; i++) seq.push(['!', '?', '♪', '...'][Math.floor(Math.random() * 4)]);
        lf.soc = {m: o, role: 'go', st: 0, t0: t, seq, item}; o.lf.soc = {m: b, role: 'wait', st: 0, t0: t}; o.lf.act = null; o.lf.stage = 0; o.lf.q = []; if (item) b.parcel = b.col; return; }
      tg = lfHubTg(id, g); lf.q = (LF_HUB[id].ch || []).slice(0, lvl >= 4 ? 2 : lvl >= 3 ? 1 : 0); }
    if (tg){ lf.act = LF_HUB[id]; lf.id = id; lf.tg = tg; lf.stage = 0; } else lf.next = t + 3; }
  if (lf.act){ const A = lf.act, tg = lf.tg;
    if (lf.stage === 0){ if (hbMove(b, tg.x, tg.y, 16, dt)){ lf.stage = 1; lf.t0 = t; lf.dur = lfR(...A.d); lf.nb = -1; if (tg.f) b.face = tg.f; } }
    else { lf.k = t - lf.t0; b.lfPose = A.pose; const nb = Math.floor(lf.k / (A.beat || .5)); if (nb !== lf.nb){ lf.nb = nb; if (A.snd) SFX.chip(A.snd); } if (A.fx === 'mail') HB.flag = Math.max(HB.flag, t + 1);
      if (lf.k >= lf.dur){ lf.act = null; lf.stage = 0; lf.next = lf.q.length ? t : Math.max(t, lf.np); if (Math.random() < .3) lf.em = {k: ['♪', '!', '...'][Math.floor(Math.random() * 3)], until: t + 1.8}; b.lfPose = null; } } }
}
const LF_HFX = {
  desk: (c, b, lf, t, k, g) => { const d = lf.tg.ref, m = hbModels().find(q => q.id === d.id), col = (m && m.color) || '#7cf0a0'; px(c, d.x - 5, d.y - 14 + Math.floor(k * 7) % 9, 10, 1, rgba(col, .6)); hbGlow(c, d.x, d.y - 9, 16, col, .16);
    if (Math.random() < CH.dt * 9) hbP(b, b.x + b.face * 5, b.y - 20, (Math.random() - .5) * 14, -12 - Math.random() * 10, .5, col, {g: 30}); },
  water: (c, b, lf, t, k, g) => { const p = lf.tg.ref, sw = Math.round(Math.sin(k * 5) * 1.5), cx = b.x + b.face * 11, cy = b.y - 20; disc(c, p.x - 2 + sw, p.y - 9, 2, '#3fb86a'); disc(c, p.x + 2 - sw, p.y - 10, 2, '#4ad07a'); disc(c, p.x + sw, p.y - 12, 2, '#9bffc0');
    px(c, cx - 2, cy - 2, 5, 4, INK); px(c, cx - 1, cy - 1, 3, 2, '#7fb0d6'); px(c, cx + b.face * 3, cy - 3, 1, 3, INK);
    for (let i = 0; i < 3; i++){ const u = (k * 1.6 + i / 3) % 1; px(c, cx + b.face * 4 + (p.x - cx - b.face * 4) * u, cy + (p.y - 14 - cy) * u * u, 1, 2, '#9fd8ff'); } },
  mail: (c, b, lf, t, k, g) => { const m = lf.tg.ref; if (Math.floor(k * 3) % 2) px(c, m.x - 3, m.y - 12, 6, 4, '#f4ecd8'); },
  window: (c, b, lf, t, k, g) => { const p = lf.tg.ref, bx = p.x + (k * 9) % (p.w + 6) - 3, by = p.y + 6 + Math.sin(k * 3) * 2, w = Math.floor(k * 8) % 2; c.save(); c.beginPath(); c.rect(p.x, p.y, p.w, p.h); c.clip(); px(c, bx, by, 2, 1, '#fff'); px(c, bx - 1, by - 1 + w * 2, 1, 1, '#fff'); px(c, bx + 2, by - 1 + w * 2, 1, 1, '#fff'); c.restore(); }
};
function lfHubFx(c, t){ for (const n in HB.bugs){ const b = HB.bugs[n], lf = b.lf; if (b.loc !== 'hub' || !lf || !lf.act || lf.stage !== 1 || lf.soc || t - lf.tick > .3 || !lf.act.fx) continue; const F = LF_HFX[lf.act.fx]; if (F) F(c, b, lf, t, lf.k, null); } }
function lfHubTop(c, t){ for (const n in HB.bugs){ const b = HB.bugs[n], lf = b.lf; if (b.loc === 'hub' && lf && lf.em && lf.em.until > t && t - lf.tick < .5) chEmote(c, Math.round(b.x), Math.round(b.y) - 20, lf.em.k, b.col); } }
function chStepStation(st, t, dt){
  const b = st.bot, s = stateOf(b), act = liveAct(b.name), key = b.name, lvl = chLvl(key), sp = chSpots(st), isB = b.kind === 'builder', on = isB ? true : isOn(b);
  const working = !!act || s === 'working' || !!b.busy_action || (isB && BUILD.running), quiet = b.quiet_for == null ? 9999 : b.quiet_for; let mode, p, face = 2;
  if (s === 'dead'){ mode = 'dead'; p = spotOf(st, 'console'); face = 0; }
  else if (s === 'alert'){ mode = 'alert'; p = spotOf(st, 'alarm'); face = st.side ? 1 : 3; }
  else if (working){ mode = 'work'; const area = act ? act.area : 'run';
    if (!st.rt || st.rt.area !== area || st.rt.lvl !== lvl) st.rt = {area, lvl, list: chRoute(sp, lvl, area), i: 0, until: t + 4};
    const rt = st.rt; if (t > rt.until){ if (rt.list.length > 1){ const prev = sp[rt.list[rt.i]]; rt.i = (rt.i + 1) % rt.list.length; st.carry = lvl < 3 ? null : prev && prev.areas.includes('read') ? 'book' : prev && prev.areas.includes('web') ? 'glass' : prev && prev.areas.includes('edit') ? 'tool' : 'letter'; } rt.until = t + 3.2 + Math.random() * 2.5; }
    const idx = rt.list[rt.i]; p = idx < 0 ? spotOf(st, 'console') : {x: sp[idx].sx, y: sp[idx].sy}; face = idx < 0 ? 0 : 2; st.cur = idx; }
  else if (skdAway(key)){ mode = 'away'; st.carry = null; st.rt = null; p = skdDoorXY(SKD.dn.find(q => q.id === key)); }   // off-duty: walks to its door, then up to the Sky Deck
  else if (typeof HV === 'undefined' && (!on || (!isB && quiet > 120) || (quiet > 15 && hbSky().night))){ mode = 'sleep'; st.carry = null; p = spotOf(st, 'nest'); st.rt = null; lfSleep(st, t); }   // with THE HIVE bugs never nap at the office: an idle bug stands about, then commutes home to sleep (hive.js)
  else { mode = 'idle'; st.rt = null; st.carry = null; const r = lfStation(st, t, sp, lvl); p = r.p; face = r.face; st.cur = r.cur; st.lfPose = r.pose; st.lfPath = r.path; }
  if (st.tq && st.tq.length && (mode === 'idle' || mode === 'work')){ const td = todoStep(st, t); if (td){ mode = 'work'; p = td.p; face = td.face; st.carry = td.carry; st.rt = null; st.lfPath = null; } }   // to-do note: board -> work spot, or pin it under DONE
  if (mode !== 'idle'){ st.lf = null; st.lfPose = null; st.lfPath = null; }
  if (!st.bug) st.bug = {x: p.x, y: p.y, dir: 2, phase: 0, seed: st.seed};
  const e = st.bug; if (working){ if (!st.ws) st.ws = t; } else { if (st.ws && t - st.ws > 2.5 && mode !== 'dead' && mode !== 'alert') e.happy = t + 1.8; st.ws = 0; }
  st.mode = mode; st.want = mode === 'sleep' ? 'nest' : mode === 'alert' ? 'alarm' : 'console'; st.away = act;
  if (e.gx !== p.x || e.gy !== p.y){ e.gx = p.x; e.gy = p.y; e.path = st.lfPath ? st.lfPath.map(q => q.slice()) : chPath(e, p); }
  e.rest = face; stepE(e, dt, mode === 'alert' ? 48 : lvl >= 3 ? 36 : 30);
}
function chDrawStation(c, st, t, items){
  const b = st.bot, e = st.bug, s = stateOf(b), key = b.name, mode = st.mode || 'idle', arrived = !e.moving, away = st.away, kind = {sp: null, col: b.color}; let pose = 'idle';
  if (mode === 'away' && skdGone(key)) return;   // already out of the door
  const tail = b.running ? (/\bDOWN\b|\bOFF\b|error/i.test(b.last_line || '') ? 'down' : 'up') : 'off';
  if (mode === 'dead' && arrived){ c.drawImage(sprImg('tomb', TOMB, {k: INK, G: '#6b6478', l: '#9a92aa'}), Math.round(e.x - 4), Math.round(e.y - 13)); drawChar(c, {x: e.x + 7, y: e.y - 2, dir: 2, seed: e.seed}, key, t, {pose: 'dead', col: b.color}); st.on = false; }
  else { pose = e.moving ? 'walk' : mode === 'alert' ? 'alert' : mode === 'sleep' ? 'sleep' : mode === 'work' ? ((away && (away.area === 'plan' || away.area === 'wait')) ? 'think' : 'work') : 'idle';
    if (!e.moving && mode !== 'alert' && mode !== 'sleep' && (e.happy || 0) > t) pose = 'happy';
    const lf = st.lf, still = mode === 'sleep' && st.zz && st.zz.u > t;
    if (mode === 'idle' && arrived && st.lfPose) pose = st.lfPose; if (still) pose = 'happy';
    const nod = arrived && hvNod(key, t, mode); if (nod) pose = 'sleep';   // night shift: past its bedtime at the machine it nods off
    st.on = arrived && (pose === 'work' || pose === 'think' || pose === 'quirk');
    drawChar(c, e, key, t, {pose, col: b.color, zzz: (mode === 'sleep' && s === 'idle' && !still) || nod, tail: lf && lf.stage === 1 && lf.act && lf.act.fx === 'tail' && Math.floor(t * 9) % 2 ? 'down' : tail, carry: st.carry || (lf && lf.carry), hold: !!(lf && lf.carry), still, sc: 1.5, lvl: chLvl(key), wf: null});
    const em = lf && lf.em && lf.em.until > t ? lf.em.k : still ? '...' : null; if (em) items.push({y: 9999, f: () => chEmote(c, Math.round(e.x), Math.round(e.y - 14), em, lookOf(key).glow)}); }
  if (away){ if (arrived && away.waiting) st.say = ['NEEDS YOUR OK', '#ffb627']; else if (arrived && away.detail) st.say = [away.detail, b.color]; else st.say = null; }
  else if (s === 'alert' && arrived && b.alert_line) st.say = [b.alert_line, '#ff6b6b'];
  else st.say = null;   // autopilot verdicts are written in the LEDGER instead of a speech bubble
  if (st.say) items.push({y: 9999, f: () => bubble(c, Math.round(e.x), Math.round(e.y) - 8, st.say[0], st.say[1])});
}
// ---- the character card: portrait bust, name, title, personality, what it is doing now, today's stats and an XP bar
function chNow(key, kind){
  if (kind === 'hub'){ const b = HB.bugs[Object.keys(HB.bugs).find(n => n.toLowerCase() === key)]; if (!b) return 'RESTING'; return ({work: 'WORKING ON A JOB', think: 'THINKING', walk: 'ON THE MOVE', done: 'JOB DONE', error: 'JOB FAILED', limited: 'RESTING (LIMIT)'})[b.mode] || 'RESTING'; }
  if (key === 'foreman') return THINKING ? 'WORKING ON YOUR REQUEST' : 'WATCHING THE FLOOR';
  const b = BOTS.find(q => q.name === key); if (!b) return 'AWAY'; const a = liveAct(key), s = stateOf(b);
  return a ? (a.detail || a.area).toUpperCase() : s === 'alert' ? 'ALERT: ' + (b.alert_line || 'error') : s === 'dead' ? 'STOPPED' : s === 'working' ? 'WORKING' : isOn(b) ? 'RESTING AT A FAVORITE SPOT' : 'NOT RUNNING'; }
function chCard(key, kind, label){
  const L = lookOf(key), pr = CH.prog[key] || {xp: 0, lvl: 1, title: 'Hatchling', lo: 0, hi: 50, today: {}}, lvl = pr.lvl || 1, tier = lvl >= 4 ? 2 : lvl >= 3 ? 1 : 0, td = pr.today || {};
  const pct = pr.hi ? Math.max(0, Math.min(100, Math.round((pr.xp - pr.lo) / (pr.hi - pr.lo) * 100))) : 100, title = lvl >= 5 ? 'Master ' + L.title : L.title;
  $('modalbox').innerHTML = `<h3>${esc(L.name.toUpperCase())} · ${esc(title.toUpperCase())}</h3><div class="cc"><canvas id="ccP" width="120" height="84"></canvas><div class="ccn"><b>${esc(L.species)}</b>
    <span class="ccl">LV${lvl} ${esc((pr.title || CH_TITLES[lvl - 1]).toUpperCase())}</span><div class="xpb"><i style="width:${pct}%"></i></div><small>XP ${Math.floor(pr.xp)}${pr.hi ? ' / ' + pr.hi : ' · MAX'}</small></div></div>
    <p class="ccq">“${esc(L.personality)}”</p><p><b>NOW</b> ${esc(chNow(key, kind))}</p><p><b>TODAY</b> ${td.jobs || 0} JOBS · ${td.lines || 0} LINES · ${td.mins || 0} MIN</p><p><b>HABIT</b> ${esc(L.quirk)}</p>
    <div class="btns">${kind === 'hub' ? '<button id="ccA">Agent card</button>' : kind === 'station' ? '<button id="ccA">Open station</button>' : ''}${TD.lists[key] ? '<button id="ccT">To-do</button>' : ''}<button id="ccX" class="acc">Close</button></div>`;
  const cv = $('ccP'), x = cv.getContext('2d'); x.imageSmoothingEnabled = false; const D = chDims(L), top = 20 - D.leg - D.ch - D.hh - 3;
  x.fillStyle = '#0f1730'; x.fillRect(0, 0, 120, 84); const gr = x.createRadialGradient(60, 40, 4, 60, 40, 60); gr.addColorStop(0, rgba(L.glow, .35)); gr.addColorStop(1, rgba(L.glow, 0)); x.fillStyle = gr; x.fillRect(0, 0, 120, 84);
  x.drawImage(charImg(L, 'idle', 0, 1, tier, false), 0, Math.max(0, top), 20, 14, 0, 0, 120, 84);
  $('modal').classList.add('on'); $('modal').onclick = e => { if (e.target === $('modal')) hbCloseModal(); }; $('ccX').onclick = hbCloseModal;
  if ($('ccT')) $('ccT').onclick = () => openTodo(key);
  if ($('ccA')) $('ccA').onclick = () => { hbCloseModal(); if (kind === 'hub') hbCard(label); else { setSide(true); select(key); } }; }
function chHit(x, y){
  if (VIEW === 'city'){ for (const w of CH.walk) if (Math.abs(x - w.x) <= 7 && y >= w.y - 15 && y <= w.y + 6) return {key: w.key, kind: 'station'}; return null; }
  for (const n in ST){ const e = ST[n].bug; if (e && ST[n].room && hvAtWork(n) && !(ST[n].mode === 'away' && skdGone(n)) && Math.abs(x - e.x) <= 10 && y >= e.y - 22 && y <= e.y + 8) return {key: n, kind: 'station'}; } return null; }
// ---- progress: poll /api/bugs, detect level-ups (chip jingle + sparkle + one Ledger line)
SFX.levelup = () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .09, {vol: .28, when: i * .07})); [1568, 2093].forEach((f, i) => tone(f, .18, {type: 'triangle', vol: .22, when: .38 + i * .1})); };
async function chPoll(){
  if (document.hidden) return;
  try { const r = await api('/api/bugs'); CH.looks = r.looks || {}; CH.lc = {}; const first = !CH.lvInit;
    for (const k in r.bugs){ const lv = r.bugs[k].lvl; if (!first && lv > (CH.lvSeen[k] || 1)) chLevelUp(k, lv, r); CH.lvSeen[k] = lv; }
    CH.prog = r.bugs; CH.lvInit = true; try { localStorage.setItem('bugworks.lvseen', JSON.stringify(CH.lvSeen)); } catch(e){} } catch(e){} }
function chLevelUp(key, lvl, r){ const L = lookOf(key), nm = L.name, ti = (r.titles || CH_TITLES)[lvl - 1] || ''; SFX.levelup(); CH.burst[key] = 1;
  ledgerAdd({name: 'lv:' + key, label: nm, color: L.glow}, `${nm} reached Lv${lvl} ${ti}`, 'line', Date.now() / 1000); ledgerSave(); renderLedger(true); toast(`${nm} reached Lv${lvl} ${ti}`); }
setInterval(chPoll, 12000); chPoll();
// ---- life in the city: off-duty bugs sometimes stroll out to meet each other, sit on a bench or watch the Hub antenna (max 3 at once)
const CH_EMOTES = {'!': ['.#.', '.#.', '.#.', '...', '.#.'], '?': ['##.', '..#', '.#.', '...', '.#.'], '♪': ['.##', '.#.', '.#.', '##.', '##.'], '...': null};
function chEmote(c, x, y, k, col){ px(c, x - 5, y - 15, 11, 11, INK); px(c, x - 4, y - 14, 9, 9, '#17111f'); px(c, x - 4, y - 14, 9, 1, col); px(c, x, y - 4, 1, 1, INK);
  const g = CH_EMOTES[k]; if (!g){ for (let i = 0; i < 3; i++) if (Math.floor(performance.now() / 300) % 4 > i) px(c, x - 3 + i * 3, y - 8, 1, 2, '#f4ecd8'); return; }
  g.forEach((r, yy) => { for (let xx = 0; xx < 3; xx++) if (r[xx] === '#') px(c, x - 1 + xx, y - 12 + yy, 1, 1, '#f4ecd8'); }); }
function chBenches(){ return (G.blds || []).filter(B => !B.z.hubz && !B.z.hivez).slice(0, 3).map(B => ({x: B.door.x + 15, y: Math.round(B.streetY)})); }
function chWalkable(){ const out = []; if (typeof hvHome === 'function') return out;   // every bug has a Hive home now: no idle street strolls (a bug is only on the street while commuting, hive.js)
  for (const n in ST){ const st = ST[n], b = st.bot; if (!st.zone || b.kind === 'browser' || skdAway(n) || hvHome(n) || CH.walk.some(w => w.key === n)) continue; const s = stateOf(b); if (s === 'idle' && isOn(b) && !liveAct(n) && !b.busy_action) out.push(st); } return out; }
function chSpawn(t){
  const cand = chWalkable(); if (!cand.length || !G.blds || !G.hub) return; const st = cand[Math.floor(Math.random() * cand.length)], B = G.blds.find(q => q.z === st.zone), Hb = G.blds.find(q => q.z.hubz); if (!B) return;
  const door = [[B.door.x, B.door.y - 2], [B.door.x, B.streetY]], opts = ['bench', 'antenna', 'visit'], kind = opts[Math.floor(Math.random() * 3)];
  const mk = (s_, B_, pts, act, emote) => ({key: s_.bot.name, st: s_, x: pts[0][0], y: pts[0][1], dir: 2, phase: 0, seed: s_.seed || Math.random() * 6, pts, d: 0, state: 'out', act, until: 0, emote, moving: true});
  if (kind === 'visit' && cand.length > 1 && CH.walk.length <= 1){ const st2 = cand.find(q => q !== st && q.zone !== st.zone) || null, B2 = st2 && G.blds.find(q => q.z === st2.zone);
    if (B2){ const mx = Math.round((B.door.x + B2.door.x) / 2), y1 = Math.round(B.streetY), grp = {};
      CH.walk.push(Object.assign(mk(st, B, door.concat([[mx - 5, y1]]), 'visit', ['!', '?', '♪']), {grp, face: 1}));
      CH.walk.push(Object.assign(mk(st2, B2, [[B2.door.x, B2.door.y - 2], [B2.door.x, B2.streetY], [mx + 5, B2.streetY], [mx + 5, y1]], 'visit', ['?', '...', '♪']), {grp, face: 3})); return; } }
  if (kind === 'antenna' && Hb && Hb.antenna){ CH.walk.push(Object.assign(mk(st, B, door.concat([[Hb.antenna.x, Math.round(B.streetY)]]), 'antenna', ['?', '♪']), {face: 0})); return; }
  CH.walk.push(Object.assign(mk(st, B, door.concat([[B.door.x + 15, Math.round(B.streetY)]]), 'bench', ['...', '♪']), {face: 2, sit: true}));
}
function chBack(w){ let d = w.d, k = 0; for (let i = 1; i < w.pts.length; i++){ const seg = Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]); if (d <= seg) break; d -= seg; k = i; }
  w.pts = [[w.x, w.y]].concat(w.pts.slice(0, k + 1).reverse()); w.d = 0; w.state = 'back'; w.sit = false; w.moving = true; }
function chCity(c, t, dt, items){
  if (VIEW !== 'city' || !G.blds) return; const night = hbSky().night;
  for (const b of chBenches()){ px(c, b.x - 5, b.y - 5, 11, 1, INK); px(c, b.x - 4, b.y - 6, 9, 1, '#6b5038'); px(c, b.x - 4, b.y - 4, 9, 2, '#8a6a4a'); px(c, b.x - 4, b.y - 2, 1, 3, INK); px(c, b.x + 4, b.y - 2, 1, 3, INK); }
  if (night){ for (let i = 0; i < 9; i++){ const x = (G.W * (.06 + i * .105) + Math.sin(t * .35 + i * 2.1) * 16), y = (G.plazaY || G.H * .7) - 4 + Math.sin(t * .5 + i * 1.7) * 12 - (i % 3) * 6, a = .35 + .65 * Math.max(0, Math.sin(t * 1.7 + i * 1.3));
      c.globalAlpha = a; px(c, x, y, 1, 1, '#e8ff6a'); c.globalAlpha = 1; if (i % 3 === 0) glowAt(c, x, y, 6, '#e8ff6a', .22 * a); } }
  if (!document.hidden && t > CH.nextW){ CH.nextW = t + (WXS.sunny ? 4 : 8) + Math.random() * 12; if (CH.walk.length < (WXS.sunny ? 4 : 3) && !WXS.heavy) chSpawn(t); }   // heavy rain / snow: stay indoors
  for (let i = CH.walk.length - 1; i >= 0; i--){ const w = CH.walk[i], st = w.st, b = st && st.bot;
    if (!b || !ST[w.key] || (w.state !== 'back' && (stateOf(b) !== 'idle' || liveAct(w.key) || b.busy_action))) { if (b && ST[w.key] && w.state !== 'back') chBack(w); if (!b || !ST[w.key]){ CH.walk.splice(i, 1); continue; } }
    const sp = 22 * dt * wxHurry(w); let q = null;
    if (w.state === 'out' || w.state === 'back'){ w.d += sp; q = alongPts(w.pts, w.d);
      if (!q){ if (w.state === 'back'){ CH.walk.splice(i, 1); continue; } w.state = 'wait'; w.until = t + 1; const last = w.pts[w.pts.length - 1]; w.x = last[0]; w.y = last[1]; }
      else { w.dir = dirOf(q[0] - w.x, q[1] - w.y); w.x = q[0]; w.y = q[1]; w.phase += sp; w.moving = true; } }
    if (w.state === 'wait'){ w.moving = false; w.dir = w.face; const mates = w.grp ? CH.walk.filter(o => o.grp === w.grp) : [w]; if (mates.every(o => o.state === 'wait' || o.state === 'stay') && t > w.until){ w.state = 'stay'; w.until = t + 6 + Math.random() * 5; w.at = t; } }
    else if (w.state === 'stay'){ w.moving = false; w.dir = w.face; if (t > w.until || WXS.heavy) chBack(w); }
    const lvl = chLvl(w.key); if (lvl >= 5 && w.state === 'stay') for (const hn in HB.bugs){ const hb = HB.bugs[hn]; if (hb.loc === 'city' && Math.abs(hb.x - w.x) < 40 && Math.abs(hb.y - w.y) < 25 && !(hb.learn && hb.learn.until > t)) hb.learn = {tool: lookOf(w.key).tool, until: t + 7}; }
    items.push({y: w.y, f: () => { const L = lookOf(w.key), pose = w.moving ? 'walk' : 'idle'; drawChar(c, w, w.key, t, {pose, col: w.st.bot.color, lvl, dy: (w.sit && !w.moving ? 2 : 0) + (typeof wxHop === 'function' ? wxHop(c, w, t) : 0), q: w.state === 'stay'});
      if (wxUmb(w)) wxUmbrella(c, Math.round(w.x), Math.round(w.y), Math.floor((w.seed || 0) * 10));
      hvOutfit(c, Math.round(w.x), Math.round(w.y) + (w.sit && !w.moving ? 2 : 0), L, t, {dir: w.dir, key: w.key, moving: w.moving, hd: w.moving ? Math.floor((w.phase || 0) / 2.6) & 1 : 0});   // weather clothes outdoors (hive.js)
      if (night && L.tool === 'lantern') glowAt(c, w.x, w.y - 6, 26, L.glow, .22);
      if (w.state === 'stay' && w.emote){ const k = w.emote[Math.floor((t - w.at) / 1.6) % w.emote.length]; items.push({y: 9999, f: () => chEmote(c, Math.round(w.x), Math.round(w.y - 16), k, L.glow)}); } }});
  }
}
