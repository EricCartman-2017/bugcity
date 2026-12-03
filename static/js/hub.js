// ================================================================ THE HUB: a local hub of AI workers. Every agent is a bug.
// Server: /api/hub (cards + jobs), /api/hub/run, /api/hub/agent/<name>, /api/hub/test/<model>. Here: the glass-lab building, the bugs
// (one per agent card), the panel with model/agent tiles, and the sounds. One shared animation loop (draw -> hbTick), cached sprites.
const HBV = 'THE HUB';
const HB = {data: null, jobs: {}, rec: {}, bugs: {}, parts: [], at: {}, res: {}, inputs: {}, first: true, busy: 0, geo: null, cityGeo: null, flag: 0, mailN: 0,
  lastPoll: 0, hover: null, sig: '', panelOn: false, nextType: 0, sky: null, skyAt: 0, gq: [], pending: 0,
  map: {}, postDone: {}, padd: {}, postSeen: +(() => { try { return localStorage.getItem('bugworks.postseen') || 0; } catch(e){ return 0; } })()};   // map = city door/street geometry for post trips
const HB_MODELS0 = [['codex','CODEX','#7cf0a0','codex'], ['claude-haiku','HAIKU','#ff9f1c','claude'], ['claude-sonnet','SONNET','#ff9f1c','claude'], ['gemini-flash','GEMINI','#4fa3ff','gemini']];
const HB_SPECIES = ['beetle','moth','ladybug','ant','firefly','mantis','snail','dragonfly','cicada','bee'];
const HB_FLY = {moth: 1, dragonfly: 1, bee: 1, cicada: 1, firefly: 1};
const HB_HEADTOP = {beetle:[17,4], moth:[15,6], ladybug:[17,4], ant:[15,4], firefly:[17,5], mantis:[17,1], snail:[19,7], dragonfly:[19,4], cicada:[16,4], bee:[16,5]};
const HB_EYE = {beetle:[18,6], moth:[16,7], ladybug:[18,6], ant:[16,6], firefly:[17,6], mantis:[17,3], snail:[19,9], dragonfly:[18,5], cicada:[17,6], bee:[17,7]};
const HB_ITEM = {beetle: 'lens', moth: 'quill', ladybug: 'clip'};
const hbModels = () => HB.data ? HB.data.models : HB_MODELS0.map(([id, label, color, provider]) => ({id, label, color, provider, status: 'ready', calls_today: 0, cap: 0, busy: 0}));
const hbShort = m => ({'codex':'CODEX','claude-haiku':'HAIKU','claude-sonnet':'SONNET','gemini-flash':'GEMINI','hf-text':'HF'})[m.id] || String(m.label || m.id).slice(0, 8);
const hbCls = s => s === 'ready' ? 'st-ready' : s === 'busy' ? 'st-busy' : s === 'not set up' ? 'st-off' : 'st-bad';
const hbCol = s => ({'st-ready':'#7cf0a0','st-busy':'#ffb627','st-off':'#6a6080','st-bad':'#ff5a5f'})[hbCls(s)];
function hbPanelPx(){ return Math.max(0, Math.min(340, Math.round($('map').clientWidth * .46))); }
function hbStatusText(){ if (!HB.data) return 'LOADING'; if (HB.busy) return HB.busy + (HB.busy > 1 ? ' JOBS' : ' JOB'); const n = HB.data.models.filter(m => m.status === 'ready').length; return n + ' READY'; }

// ---- geometry of the lab (canvas units); cached until the size changes
function hbGeo(){
  const W = G.W, H = G.H, S = G.S, ms = hbModels(), key = [W, H, S, ms.length, hbPanelPx()].join('|'); if (HB.geo && HB.geo.key === key) return HB.geo;
  const sw = Math.max(120, W - Math.ceil(hbPanelPx() / S)), n = ms.length, dw = Math.floor((sw - 8) / n), deskY = HDR + 48, floorY = HDR + 42;
  const desks = ms.map((m, i) => ({id: m.id, x: 4 + Math.round(dw * (i + .5)), y: deskY, w: Math.max(18, Math.min(30, dw - 3))}));
  const k = Math.max(2, Math.floor((sw - 8) / 36)), pw = Math.floor((sw - 8 - (k - 1) * 3) / k), panes = [];
  for (let i = 0; i < k; i++) panes.push({x: 4 + i * (pw + 3), y: HDR + 4, w: pw, h: 26});
  const y1 = Math.max(deskY + 50, H - 18);
  return HB.geo = {key, sw, desks, panes, floorY, deskY, y0: deskY + 34, y1, mail: {x: sw - 16, y: y1 - 4}, door: {x: Math.round(sw / 2), y: H - 8}};
}
function hbSky(){ return wxSun(); }   // the real sky (weather.js): sunrise / sunset of the current location

// ---- the lab, static layer: glass walls, floor, plants, desk tables, mailbox, door
function hbStatic(c, r){
  const {W, H} = G, g = hbGeo(), sw = g.sw;
  px(c, 0, 0, W, H, '#0a1214');
  for (let y = g.floorY + 8; y < H; y += 8) for (let x = 0, i = 0; x < sw; x += 8, i++){ const v = shade(((i + (y >> 3)) & 1) ? '#1b3436' : '#1f3b3d', (r() - .5) * .08);
    px(c, x, y, 8, 8, v); px(c, x, y, 8, 1, shade(v, .15)); px(c, x, y, 1, 8, shade(v, .08)); if (r() < .04) px(c, x + 2 + r() * 4, y + 2 + r() * 4, 2, 1, '#2c5a40'); }
  px(c, 0, HDR, sw, g.floorY + 8 - HDR, '#142628'); px(c, 0, g.floorY + 6, sw, 2, INK); px(c, 0, g.floorY + 5, sw, 1, '#3d6a6a');
  for (const p of g.panes){ px(c, p.x - 2, p.y - 2, p.w + 4, p.h + 4, INK); px(c, p.x - 1, p.y - 1, p.w + 2, p.h + 2, '#3d6a6a'); px(c, p.x, p.y, p.w, p.h, '#0b1230'); }
  px(c, 0, HDR, sw, 2, '#2c4a4a');
  for (let i = 0; i < 9; i++){ const vx = 6 + Math.floor(r() * (sw - 12)), vl = 4 + Math.floor(r() * 9); px(c, vx, HDR + 2, 1, vl, '#2e8a4a'); px(c, vx + 1, HDR + 2 + vl - 2, 1, 2, '#7cf0a0'); }
  const plant = (x, y) => { px(c, x - 4, y - 5, 9, 5, INK); px(c, x - 3, y - 4, 7, 4, '#8a5a3a'); px(c, x - 3, y - 4, 7, 1, '#a8704a'); disc(c, x - 2, y - 9, 3, INK); disc(c, x + 2, y - 10, 3, INK); disc(c, x, y - 12, 3, INK);
    disc(c, x - 2, y - 9, 2, '#2e8a4a'); disc(c, x + 2, y - 10, 2, '#3aa05a'); disc(c, x, y - 12, 2, '#7cf0a0'); };
  plant(10, g.y1 + 8); plant(sw - 10, g.y1 + 8); if (sw > 200) plant(Math.round(sw * .3), g.y1 + 8);
  for (const d of g.desks){ px(c, d.x - d.w / 2 - 1, d.y - 1, d.w + 2, 10, INK); px(c, d.x - d.w / 2, d.y, d.w, 7, '#6b5038'); px(c, d.x - d.w / 2, d.y, d.w, 1, '#8a6a4a'); px(c, d.x - d.w / 2, d.y + 6, d.w, 1, '#4a3626');
    px(c, d.x - d.w / 2 + 1, d.y + 8, 2, 3, INK); px(c, d.x + d.w / 2 - 3, d.y + 8, 2, 3, INK); }
  const m = g.mail; px(c, m.x - 1, m.y - 3, 3, 8, INK); px(c, m.x, m.y - 2, 1, 7, '#6b5038'); px(c, m.x - 8, m.y - 17, 17, 12, INK); px(c, m.x - 7, m.y - 16, 15, 10, '#2f5d8a'); px(c, m.x - 7, m.y - 16, 15, 1, '#4f8fc8'); px(c, m.x - 4, m.y - 11, 9, 2, INK);
  const dr = g.door; px(c, dr.x - 9, H - 16, 18, 16, INK); px(c, dr.x - 8, H - 15, 16, 15, '#06120f'); px(c, dr.x - 8, H - 15, 16, 2, '#2c5a52'); px(c, dr.x + 5, H - 7, 1, 1, '#c9973a');
  px(c, sw, 0, W - sw, H, '#0a1214'); px(c, sw, HDR, 1, H, INK);
  px(c, 0, 0, W, HDR - 1, '#10201f'); px(c, 0, HDR - 2, W, 1, '#1f3c3a'); px(c, 0, HDR - 1, W, 1, INK);
}

// ---- bug sprites: 22x18, facing right, feet on row 14; cached per (species, color, leg frame, direction, eyes)
function hbEll(g, cx, cy, rx, ry, col){ g.fillStyle = col; for (let y = -ry; y <= ry; y++){ const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + .6)))); g.fillRect(cx - w, cy + y, 2 * w + 1, 1); } }
function hbEllO(g, cx, cy, rx, ry, col){ hbEll(g, cx, cy, rx + 1, ry + 1, INK); hbEll(g, cx, cy, rx, ry, col); }
function hbBugDraw(g, sp, col, f, mode){
  const hi = shade(col, .35), lo = shade(col, -.4), P = (x, y, w, h, k) => px(g, x, y, w, h, k), WING = 'rgba(220,240,255,.8)';
  if (sp !== 'snail') [6, 9, 12].forEach((x, i) => { const ph = (f + i * 2) % 6, up = ph < 3 ? 1 : 0, dx = [-1, 0, 1, 1, 0, -1][ph]; P(x + dx, 11, 1, 4 - up, INK); P(x + dx + (dx > 0 ? 1 : 0), 14 - up, 1, 1, INK); });
  const fl = f % 2;
  if (sp === 'beetle'){ hbEllO(g, 9, 7, 7, 4, col); P(9, 4, 1, 7, lo); P(4, 4, 4, 1, hi); P(11, 4, 3, 1, hi); hbEllO(g, 17, 7, 3, 3, lo); P(19, 6, 2, 2, '#fff1a8'); }
  else if (sp === 'moth'){ const wy = fl ? 4 : 5; hbEllO(g, 7, wy, 5, 3, col); P(5, wy - 1, 2, 2, INK); P(9, wy, 1, 1, INK); P(4, wy + 1, 1, 1, INK); hbEllO(g, 11, wy + 1, 3, 2, shade(col, -.08)); P(11, wy + 1, 1, 1, INK);
    hbEllO(g, 9, 8, 5, 3, '#8a6a4a'); hbEllO(g, 15, 8, 2, 2, '#6a4a30'); }
  else if (sp === 'ladybug'){ hbEllO(g, 9, 7, 7, 4, col); P(9, 3, 1, 9, INK); P(5, 5, 2, 2, INK); P(12, 5, 2, 2, INK); P(5, 8, 2, 2, INK); P(12, 8, 2, 2, INK); hbEllO(g, 17, 7, 3, 3, INK); }
  else if (sp === 'firefly'){ hbEllO(g, 9, 7, 6, 3, '#4a4458'); P(5, 5, 8, 1, '#6a6478'); hbEllO(g, 2, 8, 2, 2, '#e8ff6a'); hbEllO(g, 14, 7, 2, 3, col); hbEllO(g, 17, 7, 2, 2, '#2a2333'); hbEll(g, 8, fl ? 2 : 3, 4, 1, WING); }
  else if (sp === 'mantis'){ hbEllO(g, 8, 8, 7, 2, col); hbEllO(g, 14, 5, 1, 3, col); hbEllO(g, 17, 3, 2, 2, col); line(g, 15, 6, 19, 9, INK); line(g, 15, 5, 19, 8, hi); }
  else if (sp === 'snail'){ hbEllO(g, 11, 12, 8, 1, '#d8c9a6'); hbEllO(g, 8, 6, 5, 5, col); P(7, 5, 3, 1, lo); P(9, 5, 1, 3, lo); P(7, 7, 3, 1, lo); P(6, 6, 1, 1, lo); hbEllO(g, 18, 10, 2, 2, '#d8c9a6'); P(18, 6, 1, 3, '#d8c9a6'); P(20, 6, 1, 3, '#d8c9a6'); P(18, 5, 1, 1, INK); P(20, 5, 1, 1, INK); }
  else if (sp === 'dragonfly'){ hbEllO(g, 10, 7, 7, 1, col); P(2, 7, 2, 1, INK); hbEllO(g, 18, 6, 2, 2, '#4fa3ff'); hbEll(g, 8, fl ? 2 : 4, 4, 1, WING); hbEll(g, 13, fl ? 2 : 4, 4, 1, WING); hbEll(g, 8, fl ? 3 : 5, 3, 1, WING); }
  else if (sp === 'cicada'){ hbEll(g, 8, fl ? 2 : 4, 6, 2, WING); P(3, fl ? 2 : 4, 10, 1, 'rgba(13,10,18,.35)'); hbEllO(g, 10, 7, 5, 3, col); hbEllO(g, 16, 7, 3, 3, lo); P(17, 5, 2, 2, '#e5484d'); P(17, 9, 2, 1, '#e5484d'); }
  else if (sp === 'bee'){ hbEll(g, 9, fl ? 2 : 3, 3, 2, WING); hbEllO(g, 9, 8, 5, 4, col); P(7, 5, 1, 7, INK); P(11, 5, 1, 7, INK); hbEllO(g, 16, 8, 2, 3, INK); P(3, 8, 2, 1, INK); }
  else { hbEllO(g, 4, 8, 3, 3, col); hbEllO(g, 10, 7, 2, 2, col); hbEllO(g, 15, 7, 3, 3, col); P(7, 8, 1, 1, INK); P(12, 7, 1, 1, INK); }
  const e = HB_EYE[sp] || HB_EYE.ant, ex = e[0], ey = e[1];
  if (mode === 'x'){ P(ex - 1, ey - 1, 1, 1, INK); P(ex + 1, ey - 1, 1, 1, INK); P(ex, ey, 1, 1, INK); P(ex - 1, ey + 1, 1, 1, INK); P(ex + 1, ey + 1, 1, 1, INK); if (sp === 'ladybug') P(ex, ey, 1, 1, '#f4ecd8'); }
  else if (mode === 'z') P(ex - 1, ey, 2, 1, sp === 'ladybug' ? '#f4ecd8' : INK);
  else P(ex, ey, 1, 1, sp === 'snail' || sp === 'dragonfly' ? INK : '#f4ecd8');
}
function hbBugImg(sp, col, f, dir, mode){
  const key = ['hb', sp, col, f, dir, mode].join('|'); let c = SPC.get(key); if (c) return c; if (SPC.size > 2000) SPC.clear();
  const a = document.createElement('canvas'); a.width = 22; a.height = 18; hbBugDraw(a.getContext('2d'), sp, col, f, mode);
  if (dir < 0){ c = document.createElement('canvas'); c.width = 22; c.height = 18; const x = c.getContext('2d'); x.translate(22, 0); x.scale(-1, 1); x.drawImage(a, 0, 0); } else c = a;
  SPC.set(key, c); return c; }

// ---- bugs: one per agent card. Jobs arrive as plans: pick up parcel -> desk(s) -> mailbox -> done/error/limited
function hbNewBug(a, t){ const g = hbGeo();
  return {name: a.name, sp: a.species, col: a.color, model: a.model, loc: String(a.name).toLowerCase() === 'architect' ? 'guild' : 'hub', x: g.door.x, y: g.door.y - 2, face: 1, phase: 0, mode: 'idle', modeT: 0, plan: [], cur: null, parcel: null, say: null, stamp: null,
    active: 0, seed: Math.random() * 6, roamAt: (t || 0) + 40 + Math.random() * 80, backAt: 0, wT: 0, tgt: null, moving: false, leaving: false, abs: false}; }
function hbIngest(d){
  HB.data = d; HB.busy = d.running || 0; HB.jobs = {}; d.jobs.forEach(j => { HB.jobs[j.id] = j; });
  const t = performance.now() / 1000;
  d.agents.forEach(a => { let b = HB.bugs[a.name]; if (!b) b = HB.bugs[a.name] = hbNewBug(a, t); b.sp = a.species; b.col = a.color; b.model = a.model; });
  for (const n in HB.bugs) HB.bugs[n].active = 0;
  for (const j of d.jobs){ const b = HB.bugs[j.agent]; let rec = HB.rec[j.id];
    if (!rec){ rec = HB.rec[j.id] = {n: 0, ended: false};
      if (HB.first && j.state !== 'running'){ rec.n = j.path.length; rec.ended = true; continue; }       // old jobs from before this page opened: no replay
      if (b) b.plan.push(j.post ? {k: 'trip', id: j.id, bot: j.post.bot} : {k: 'pick', id: j.id}); }
    if (!b){ rec.ended = true; continue; }
    if (j.post) rec.n = j.path.length; else
    for (; rec.n < j.path.length; rec.n++){ if (rec.n) b.plan.push({k: 'fb', id: j.id}); b.plan.push({k: 'desk', id: j.id, i: rec.n, m: j.path[rec.n].model}); }
    if (j.state !== 'running' && !rec.ended){ rec.ended = true; const last = j.path[j.path.length - 1], pv = j.post ? ((d.posts || []).find(p => p.id === j.id) || {}).verdict : '';
      if (j.ok){ b.plan.push({k: 'mail', id: j.id}); b.plan.push({k: 'end', id: j.id, ok: true, verdict: j.post ? pv : j.verdict, model: j.model, secs: j.secs, post: !!j.post}); }
      else b.plan.push({k: 'end', id: j.id, ok: false, lim: !!last && last.result === 'limit', post: !!j.post}); }
    if (!rec.ended) b.active++; }
  const ids = Object.keys(HB.rec); if (ids.length > 200) ids.filter(i => !HB.jobs[i]).forEach(i => delete HB.rec[i]);
  if (HB.first) for (const p of (d.posts || [])){ if (p.ts > HB.postSeen) hbPostLedger(p); else HB.postDone[p.id] = 1; }   // results that arrived while the page was closed
  hbArchLedger(d.architect); HB.first = false; hbRender(); renderHelpers(); }
// a finished post result goes to the Ledger tagged with the agent and the station (never into a speech bubble)
function hbPostLedger(p){ if (!p || HB.postDone[p.id]) return; HB.postDone[p.id] = 1; const col = ((HB.data && HB.data.agents.find(a => a.name === p.agent)) || {}).color || '#7cf0c8';
  const body = p.ok ? String(p.text || '').replace(/\s*\n+\s*/g, ' · ').replace(/^[-•*]\s*/, '').slice(0, 420) : 'could not run: ' + String(p.text || 'failed').slice(0, 120);
  ledgerAdd({name: 'hub:' + p.agent + ':' + p.bot, label: p.agent.toUpperCase() + ' @ ' + String(p.label || p.bot).toUpperCase(), color: col},
    (p.verdict ? p.verdict + ' · ' : '') + body + (p.escalated === 'autopilot asked' ? ' · autopilot asked' : ''), p.verdict === 'PROBLEM' ? 'alert' : 'ai', p.ts);
  HB.postSeen = Math.max(HB.postSeen, p.ts); try { localStorage.setItem('bugworks.postseen', HB.postSeen); } catch(e){} ledgerSave(); renderLedger(true); }
async function hbPoll(){ HB.lastPoll = performance.now(); try { hbIngest(await api('/api/hub')); } catch(e){} }
setInterval(() => { if (document.hidden) return; const fast = VIEW === HBV || HB.busy > 0 || HB.pending > 0; if (performance.now() - HB.lastPoll > (fast ? 1200 : 10000)) hbPoll(); }, 400);
setTimeout(hbPoll, 700);

function hbSay(b, s, t, dur){ b.say = {txt: String(s).split(/\s+/).slice(0, 4).join(' '), until: t + (dur || 1.6)}; }       // never job contents, max 4 words
function hbP(b, x, y, vx, vy, l, col, o){ if (HB.parts.length > 160) return; HB.parts.push(Object.assign({x, y, vx, vy, l, l0: l, col, loc: b.loc, g: 0, sz: 1}, o || {})); }
function hbMove(b, tx, ty, sp, dt){ const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy); if (d < 1){ b.x = tx; b.y = ty; return true; }
  const s = Math.min(d, sp * dt); b.x += dx / d * s; b.y += dy / d * s; if (Math.abs(dx) > .4) b.face = dx > 0 ? 1 : -1; b.moving = true; b.phase += dt * 11; return false; }
function hbEnter(b, g){ b.loc = 'hub'; b.abs = false; b.x = g.door.x; b.y = g.door.y - 2; b.tgt = null; b.leaving = false; }
function hbHome(b, t, dt, g){ if (b.loc === 'hub') return true; const cg = HB.cityGeo;     // called back from the city: walk to the Hub's door, then step inside
  if (b.abs || !cg){ hbEnter(b, g); return true; }
  if (hbMove(b, cg.doorX, cg.doorY, 30, dt)){ hbEnter(b, g); return true; } return false; }
function hbDone(b){ b.cur = null; }
// ---- POST TRIPS: a bug walks the city streets to a station's building, steps in, helps (read-only), and walks home with its parcel.
// If the job fell back to Claude the way home detours through Claude Lab. Geometry comes from HB.map (filled whenever the city is drawn).
function hbRoute(tz, lab){
  const m = HB.map, H = m[HBV], T = m[tz]; if (!H || !T) return null; const pts = [[H.x, H.base + 2], [H.x, H.sy]]; let pause = -1;
  const go = Z => { const l = pts[pts.length - 1]; if (Math.abs(l[1] - Z.sy) > 1) pts.push([Z.vx, l[1]], [Z.vx, Z.sy]); pts.push([Z.x, Z.sy]); }, LB = lab ? m['Claude Lab'] : null;
  if (LB && LB !== T && LB !== H){ go(LB); pts.push([LB.x, LB.base + 2]); pause = pts.length - 1; pts.push([LB.x, LB.sy]); }
  go(T); pts.push([T.x, T.base + 2]); return {pts, pause}; }
const hbRLen = (pts, to) => { let s = 0; for (let i = 1; i <= Math.min(to, pts.length - 1); i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
function hbWalk(b, pts, st, dt, sp){ st.d += sp * dt; const q = alongPts(pts, st.d); if (!q) return false; b.face = q[0] > b.x + .1 ? 1 : q[0] < b.x - .1 ? -1 : b.face; b.x = q[0]; b.y = q[1]; b.phase += dt * 11; b.moving = true; b.mode = 'walk'; return true; }
function hbTrip(b, st, t, dt, g){
  const job = HB.jobs[st.id], over = !job || job.state !== 'running', ledger = st.bot === 'ledger', tz = ledger ? null : zoneOf(st.bot);
  if (!st.ph){ if (!hbHome(b, t, dt, g)){ b.mode = 'walk'; return; } st.ph = 'leave'; b.parcel = null; hbSay(b, 'ON IT', t, 1.4); SFX.tick(); }
  if (st.ph === 'leave'){
    if (ledger){ st.ph = 'work'; return; }
    if (!hbMove(b, g.door.x, g.door.y - 2, 26, dt)){ b.mode = 'walk'; return; }
    st.R = hbRoute(tz, false); st.d = 0; st.tw = t; b.loc = 'city'; b.hide = false; b.abs = !st.R; if (st.R){ b.x = st.R.pts[0][0]; b.y = st.R.pts[0][1]; } st.ph = 'out'; }
  if (st.ph === 'out'){
    if (st.R ? hbWalk(b, st.R.pts, st, dt, 30) : t - st.tw < 5){ b.mode = 'walk'; return; }
    b.loc = 'post'; b.postBot = st.bot; b.postZone = tz; b.abs = false; st.arr = t; st.ph = 'work'; SFX.tick(); }
  if (st.ph === 'work'){
    if (ledger && !st.arr){ const m = g.mail; if (!hbMove(b, m.x - 10, m.y + 6, 30, dt)){ b.mode = 'walk'; return; } st.arr = t; b.postBot = 'ledger'; }
    b.mode = 'work'; if (!over || t - st.arr < 3.5) return;
    b.parcel = job && job.ok ? b.col : null;
    if (ledger){ b.postBot = ''; return hbDone(b); }
    const claude = !!job && job.path.some(s => (hbModels().find(m => m.id === s.model) || {}).provider === 'claude'), R = hbRoute(tz, claude);
    st.rp = R ? R.pts.slice().reverse() : null; st.pd = R && R.pause >= 0 ? hbRLen(st.rp, st.rp.length - 1 - R.pause) : -1; st.d = 0; st.tw = t; st.paused = 0;
    b.loc = 'city'; b.postBot = ''; b.abs = !R; if (st.rp){ b.x = st.rp[0][0]; b.y = st.rp[0][1]; } b.face = -1; st.ph = 'back'; }
  if (st.ph === 'back'){
    b.mode = 'walk'; if (st.until && t < st.until){ b.hide = true; return; } b.hide = false;
    if (st.rp){ if (st.pd >= 0 && !st.paused && st.d >= st.pd){ st.paused = 1; st.until = t + 1.4; b.hide = true; const LB = HB.map['Claude Lab']; b.labFx = LB ? {x: LB.x, y: LB.base - 6, until: t + 1.4} : null; SFX.tick(); return; }
      if (hbWalk(b, st.rp, st, dt, 30)) return; }
    else if (t - st.tw < 4) return;
    hbEnter(b, g); b.hide = false; return hbDone(b); }
  hbDone(b); }
function hbStep(b, st, t, dt, g){
  if (st.k === 'fb'){ b.say = {icon: 'fb', until: t + 2.2}; return hbDone(b); }
  if (st.k === 'trip') return hbTrip(b, st, t, dt, g);
  if (!hbHome(b, t, dt, g)){ b.mode = 'walk'; return; }
  if (st.k === 'pick'){ if (!st.t0){ st.t0 = t; b.parcel = b.col; hbSay(b, 'ON IT', t, 1.5); SFX.tick(); } b.mode = 'think'; if (t - st.t0 > .8) hbDone(b); return; }
  if (st.k === 'desk'){ const dk = g.desks.find(d => d.id === st.m); if (!dk) return hbDone(b);
    if (!st.arr){ if (!hbMove(b, dk.x, dk.y + 30, 30, dt)){ b.mode = 'walk'; return; } st.arr = t; }
    HB.at[st.m] = t; const job = HB.jobs[st.id], step = job && job.path[st.i], over = !step || step.result !== 'run' || job.state !== 'running', wt = t - st.arr;
    b.mode = wt < .9 ? 'think' : 'work';
    if (b.mode === 'work'){ if (!st.said){ st.said = 1; hbSay(b, 'TYPING', t, 1.2); }
      if (Math.random() < dt * 9){ const mc = (hbModels().find(m => m.id === st.m) || {}).color || '#ffd166'; hbP(b, b.x + b.face * 4, b.y - 12, (Math.random() - .5) * 14, -12 - Math.random() * 10, .5, b.sp === 'moth' ? '#3a5a9a' : mc, {g: 30}); } }
    if (over && wt > 1.4){ if (step && step.result === 'limit') hbSay(b, 'LIMIT HIT', t, 1.6); return hbDone(b); } return; }
  if (st.k === 'mail'){ const m = g.mail; if (!hbMove(b, m.x - 10, m.y + 6, 30, dt)){ b.mode = 'walk'; return; }
    b.parcel = null; HB.flag = t + 3.5; HB.mailN++; SFX.chime(); if (HB.jobs[st.id] && HB.jobs[st.id].post && HB.data) hbPostLedger((HB.data.posts || []).find(p => p.id === st.id)); for (let i = 0; i < 6; i++) hbP(b, m.x, m.y - 10, (Math.random() - .5) * 24, -10 - Math.random() * 12, .6, '#ffd166', {g: 40});
    hbDone(b); return; }
  if (st.k === 'end'){ if (!st.t0){ st.t0 = t; b.modeT = t; b.parcel = null;
      if (st.ok){ hbSay(b, 'ALL DONE', t, 1.8); SFX.chime(); if (st.verdict) b.stamp = {txt: st.verdict, until: t + 2.6};
        for (let i = 0; i < 16; i++) hbP(b, b.x, b.y - 12, (Math.random() - .5) * 40, -18 - Math.random() * 18, 1.1, ['#ff5a5f', '#ffd166', '#7cf0a0', '#4fa3ff', '#b06cff'][i % 5], {g: 60});
        if (!st.post) ledgerAdd({name: 'hub:' + b.name, label: 'HUB · ' + b.name, color: b.col}, 'Result ready' + (st.model ? ' · via ' + st.model + ' · ' + st.secs + 's' : ''), 'line', Date.now() / 1000); }
      else if (st.lim){ hbSay(b, 'ZZZ', t, 2); } else { hbSay(b, 'OOPS', t, 1.4); SFX.stop(); }
      if (st.post && !st.ok && HB.data) hbPostLedger((HB.data.posts || []).find(p => p.id === st.id)); }
    const dur = st.ok ? 1.6 : st.lim ? 5 : 1.2; b.mode = st.ok ? 'done' : st.lim ? 'limited' : 'error';
    if (!st.ok && !st.lim && Math.random() < dt * 14) hbP(b, b.x - 2 + Math.random() * 4, b.y - 14, (Math.random() - .5) * 6, -8, .9, '#8a8198', {sz: 2});
    if (!st.ok && st.lim && Math.random() < dt * 1.4) hbP(b, b.x + b.face * 4, b.y - 14, 3, -7, 1.6, '#9fc8ff', {z: 1});
    if (t - st.t0 > dur){ hbDone(b); b.roamAt = t + 60 + Math.random() * 90; } return; }
  hbDone(b); }
function hbIdle(b, t, dt, g){
  b.mode = b.active > 0 ? 'think' : 'idle';
  if (typeof nlHub === 'function' && nlHub(b, t, dt, g)) return;   // night life (night.js): out for the evening, home (the Hive) at bedtime
  if (b.loc === 'hub'){
    if (b.active > 0){ b.lfPose = null; return; }
    if (b.leaving){ if (hbMove(b, g.door.x, g.door.y - 2, 24, dt)){ const cg = HB.cityGeo; b.loc = 'city'; b.leaving = false; b.backAt = t + 20 + Math.random() * 30; b.tgt = null; b.abs = !cg; if (cg){ b.x = cg.doorX; b.y = cg.doorY; } } return; }
    if (b.name.toLowerCase() === 'architect'){ const q = hbBoard(g); b.roamAt = t + 999; b.lfPose = null; b.lf = null; if (hbMove(b, q.sx, q.sy, 18, dt)){ b.moving = false; b.face = -1; } return; }   // stands at the blueprint board
    if (t > b.roamAt && !(b.lf && b.lf.soc)){ b.leaving = true; b.lfPose = null; b.lf = null; return; }
    lfHub(b, t, dt, g); return; }
  const cg = HB.cityGeo;     // roaming the city streets
  if (b.abs){ if (cg){ b.x = cg.doorX; b.y = cg.doorY; b.abs = false; } else { if (t > b.backAt){ hbEnter(b, g); b.roamAt = t + 60 + Math.random() * 90; } return; } }
  if (!cg) return;
  if (t > b.backAt){ if (hbMove(b, cg.doorX, cg.doorY, 24, dt)){ hbEnter(b, g); b.roamAt = t + 60 + Math.random() * 90; } return; }
  b.x = Math.max(6, Math.min(cg.W - 6, b.x));
  if (!b.tgt || t > b.wT){ b.tgt = {x: 8 + Math.random() * (cg.W - 16), y: cg.streetY}; b.wT = t + 4 + Math.random() * 8; }
  if (hbMove(b, b.tgt.x, b.tgt.y, 16, dt)) b.tgt = null; }
function hbTick(t, dt){
  hbPanelSync(); if (!HB.data) return;
  const g = hbGeo(); let work = 0;
  for (const n in HB.bugs){ const b = HB.bugs[n]; if (b.say && t > b.say.until) b.say = null; if (b.stamp && t > b.stamp.until) b.stamp = null; b.moving = false;
    if (b.loc === 'guild'){ b.plan.length = 0; b.cur = null; b.mode = b.active > 0 || (HB.data && HB.data.architect && HB.data.architect.busy) ? 'work' : 'idle'; continue; }   // the Architect lives in the Guild Hall (guild.js)
    if (b.loc === 'hub'){ b.x = Math.max(4, Math.min(g.sw - 4, b.x)); b.y = Math.max(g.y0 - 20, Math.min(G.H - 6, b.y)); }
    if (!b.cur && b.plan.length){ b.cur = b.plan.shift(); }
    if (b.cur || b.active > 0 || b.plan.length){ b.busyAt = t; b.lfPose = null; if (b.lf){ if (b.lf.soc) b.parcel = null; b.lf = null; } }
    const was = b.mode; if (b.cur) hbStep(b, b.cur, t, dt, g); else hbIdle(b, t, dt, g);
    if (b.moving && b.mode !== 'done' && b.mode !== 'error' && b.mode !== 'limited') b.mode = 'walk';
    if (b.mode !== was) b.modeT = t; if (b.mode === 'work') work++;
    if (b.moving && Math.random() < dt * 5){ if (b.sp === 'moth') hbP(b, b.x - b.face * 5, b.y - 8, (Math.random() - .5) * 8, 4, .9, Math.random() < .5 ? '#fff1a8' : '#fff', {g: 6}); else hbP(b, b.x - b.face * 4, b.y - 1, -b.face * 3, -3, .5, '#6a6080'); } }
  for (let i = HB.parts.length - 1; i >= 0; i--){ const p = HB.parts[i]; p.l -= dt; if (p.l <= 0){ HB.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
  if (work && VIEW === HBV && t > HB.nextType){ HB.nextType = t + .08 + Math.random() * .17; SFX.type(); } }

// ---- drawing a bug (hub or city) with its state animation, held item, glow, parcel, stamp and bubble
const hbGlow = (c, x, y, r, col, a) => { if (VIEW === HBV) HB.gq.push([x, y, r, col, a]); else glowAt(c, x, y, r, col, a); };
function hbDrawBug(c, b, t, hov){
  const flap = HB_FLY[b.sp], mode = b.mode === 'error' && t - b.modeT < 1 ? 'x' : b.mode === 'limited' ? 'n' : 'n';
  const d = b.face;
  let bob = b.mode === 'work' ? (Math.floor(t * 8) % 2 ? -1 : 0) : b.moving ? (Math.floor(b.phase * 2) % 2 ? -1 : 0) : 0;
  if (b.mode === 'done'){ const k = t - b.modeT; if (k < 1.2) bob = -Math.round(Math.abs(Math.sin(k * 8)) * 6); }
  if (flap) bob -= 3 + Math.round(Math.sin(t * 5 + b.seed)); 
  const x = Math.round(b.x), y = Math.round(b.y);
  { const learn = b.learn && t < b.learn.until ? b.learn : null, lp = b.lfPose && !b.moving && b.loc === 'hub' ? b.lfPose : null, pose = lp || b.mode === 'work' ? (lp || 'work') : b.mode === 'think' ? 'think' : (b.moving || b.mode === 'walk') ? 'walk' : b.mode === 'done' ? 'happy' : b.mode === 'error' ? 'alert' : b.mode === 'limited' ? 'think' : 'idle';   // out of model calls: it waits on its feet (no sleeping in the Hub; bugs sleep at home in the Hive)
    b.dir = d > 0 ? 1 : 3; if (learn && Math.random() < dtRate(3)) CH.parts.push({x: x + Math.random() * 8 - 4, y: y - 16, vx: 0, vy: -8, l: .8, l0: .8, col: '#fff1a8'});
    drawChar(c, b, b.name.toLowerCase(), t, {pose, sp: b.sp, col: b.col, dy: -6, bob, wf: Math.floor(b.phase), tool: learn ? learn.tool : null, sc: VIEW === HBV ? 1.5 : 1, still: lp === 'happy'}); }
  const it = (b.loc === 'post' || b.postBot ? 'clip' : null), ix = x + d * 9, iy = y - 9 + bob;
  if (it === 'lens'){ px(c, ix - 3, iy - 3, 5, 5, INK); px(c, ix - 2, iy - 2, 3, 3, '#9fd8ff'); px(c, ix - 2, iy - 2, 1, 1, '#fff'); px(c, ix + (d > 0 ? 1 : -3), iy + 2, 2, 2, '#c9973a'); if (b.mode === 'work' && Math.floor(t * 4) % 2) px(c, ix - 1, iy - 1, 1, 1, '#fff'); }
  if (it === 'quill'){ line(c, ix, iy + 3, ix + d * 3, iy - 5, '#f4ecd8'); px(c, ix + d * 3, iy - 6, 1, 1, '#b8a98a'); px(c, ix, iy + 3, 1, 1, INK); }
  if (it === 'clip'){ px(c, ix - 3, iy - 5, 6, 8, INK); px(c, ix - 2, iy - 4, 4, 6, '#f4ecd8'); px(c, ix - 1, iy - 6, 2, 2, '#c9973a'); px(c, ix - 1, iy - 2, 2, 1, '#9a8fae'); px(c, ix - 1, iy, 2, 1, '#9a8fae'); }
  if (b.name.toLowerCase() === 'architect' && b.loc === 'hub'){      // blueprint roll under one arm, a compass in the other hand
    const rx = x - d * 8, ry = y - 8 + bob, sw_ = b.mode === 'think' || b.mode === 'work' ? Math.round(Math.sin(t * 5) * 2) : 0;
    px(c, rx - 4, ry - 1, 8, 4, INK); px(c, rx - 3, ry, 6, 2, '#e8dcc0'); px(c, rx - 3, ry, 2, 2, '#4f8fc8'); px(c, rx + 2, ry, 1, 2, '#c9a86a');
    px(c, ix, iy - 4, 1, 1, '#ffd166'); line(c, ix, iy - 3, ix - 2, iy + 3, '#c9d4e8'); line(c, ix, iy - 3, ix + 2 + sw_, iy + 3, '#c9d4e8'); }
  const hs = VIEW === HBV ? 8 : 0, top = y - 24 - hs + bob;
  if (b.mode === 'think'){ for (let k = 0; k < 4; k++){ const a = t * 6 + k * Math.PI / 2; px(c, x + Math.cos(a) * 4, top + Math.sin(a) * 2, 1, 1, k === 0 ? '#fff1a8' : '#9a8fae'); } }
  if (b.mode === 'work'){ for (let k = 0; k < 3; k++) px(c, x - 3 + k * 3, top, 1, 1, Math.floor(t * 5) % 3 === k ? '#fff1a8' : '#6a6080'); }
  if (b.parcel){ const px_ = x, py_ = y - 22 - hs + bob; px(c, px_ - 3, py_ - 3, 7, 6, INK); px(c, px_ - 2, py_ - 2, 5, 4, '#ffd166'); px(c, px_, py_ - 2, 1, 4, '#c0461a'); px(c, px_ - 2, py_, 5, 1, '#c0461a'); hbGlow(c, px_, py_, 8, '#ffd166', .3 + .15 * Math.sin(t * 6)); }
  if (b.stamp){ const k = b.stamp.until - t, col = b.stamp.txt === 'APPROVED' || b.stamp.txt === 'OK' ? '#7cf0a0' : '#ff5a5f', w = tw(b.stamp.txt) + 4, yy = y - 31 - hs - (k > 2.3 ? Math.round((k - 2.3) * 14) : 0);
    px(c, x - w / 2 - 1, yy - 1, w + 2, 9, INK); px(c, x - w / 2, yy, w, 7, '#f4ecd8'); px(c, x - w / 2, yy, w, 1, col); px(c, x - w / 2, yy + 6, w, 1, col); text(c, b.stamp.txt, x, yy + 1, col, 'center', null); }
  if (VIEW === HBV || hov) tag(c, x, y - 2, b.name, hov ? '#ffd166' : b.col); }
function hbDrawSay(c, b, t){ if (!b.say) return; const x = Math.round(b.x), y = Math.round(b.y) - 8 - (HB_FLY[b.sp] ? 3 : 0) - (VIEW === HBV ? 8 : 0);
  if (b.say.icon === 'fb'){ const bx = Math.min(Math.max(x - 7, 2), G.W - 18), by = y - 19; px(c, bx, by, 14, 10, INK); px(c, bx + 1, by + 1, 12, 8, '#17111f'); px(c, bx + 1, by + 1, 12, 1, '#ffb627');
    px(c, bx + 3, by + 4, 6, 1, '#f4ecd8'); px(c, bx + 8, by + 3, 1, 3, '#f4ecd8'); px(c, bx + 9, by + 4, 1, 1, '#f4ecd8'); px(c, bx + 3, by + 5, 1, 2, '#f4ecd8'); px(c, bx + 3, by + 7, 4, 1, '#f4ecd8'); px(c, bx + 6, by + 6, 1, 3, '#f4ecd8'); return; }   // the ↪ arrow
  bubble(c, x, y, b.say.txt, b.col); }
function hbHit(x, y){ if (!HB.data) return null; const here = VIEW === HBV ? 'hub' : VIEW === 'city' ? 'city' : null; if (!here) return null;
  for (const n in HB.bugs){ const b = HB.bugs[n]; if (b.loc !== here || b.abs || skyHide(n)) continue; if (Math.abs(x - b.x) <= 9 && y >= b.y - 20 && y <= b.y + 3) return n; } return null; }
$('mapc').addEventListener('mousemove', e => { HB.hover = null; if (!HB.data || (VIEW !== HBV && VIEW !== 'city')) return; const r = $('mapc').getBoundingClientRect(); HB.hover = hbHit((e.clientX - r.left) / G.S, (e.clientY - r.top) / G.S); });

// ---- desks: one per model card (Codex terminal, Claude crystal, Gemini twin-orb, HF hugging-face sign)
function hbDesk(c, d, m, t, lit){
  const x = d.x, y = d.y, col = m.color || '#9a8fae', off = m.status === 'not set up', sc = hbCol(m.status);
  if (lit) px(c, x - d.w / 2, y, d.w, 1, Math.floor(t * 6) % 2 ? col : shade(col, .3));
  if (m.provider === 'codex'){ px(c, x - 8, y - 16, 16, 13, INK); px(c, x - 7, y - 15, 14, 10, '#06150c'); px(c, x - 3, y - 3, 6, 3, INK); px(c, x - 2, y - 3, 4, 1, '#4a4458');
    for (let r_ = 0; r_ < 4; r_++){ const w = 3 + ((r_ * 7 + (lit ? Math.floor(t * 4) : 0)) * 5) % 8; px(c, x - 6, y - 14 + r_ * 2, off ? 2 : w, 1, off ? '#2a3a30' : lit ? '#7cf0a0' : '#2f7a4c'); }
    if (Math.floor(t * 2) % 2) px(c, x - 6, y - 7, 2, 1, off ? '#2a3a30' : '#7cf0a0'); }
  else if (m.provider === 'claude'){ const sz = m.id === 'claude-sonnet' ? 6 : 5, cy = y - 11 + Math.round(Math.sin(t * 2 + x) * 1.5), k = off ? '#4a4458' : col; px(c, x - 4, y - 3, 8, 3, INK); px(c, x - 3, y - 3, 6, 2, '#5a4636');
    for (let r_ = -sz; r_ <= sz; r_++){ const w = sz - Math.abs(r_); px(c, x - w - 1, cy + r_, 2 * w + 3, 1, INK); } for (let r_ = -sz + 1; r_ < sz; r_++){ const w = sz - 1 - Math.abs(r_); px(c, x - w, cy + r_, 2 * w + 1, 1, r_ < 0 ? shade(k, .25) : shade(k, -.15)); }
    px(c, x, cy - sz + 1, 1, 2 * sz - 2, shade(k, .45)); if (lit){ const sx = x - sz + ((t * 9) % (2 * sz)); px(c, sx, cy - 1, 1, 3, '#fff'); } }
  else if (m.provider === 'gemini'){ const sp = lit ? 4 : 1.2, a = t * sp, k1 = off ? '#4a4458' : '#4fa3ff', k2 = off ? '#3a3448' : '#b06cff';
    px(c, x - 4, y - 3, 8, 3, INK); px(c, x - 3, y - 3, 6, 2, '#5a4636');
    for (const [ph, kk] of [[0, k1], [Math.PI, k2]]){ const ox = Math.cos(a + ph) * 5, oy = Math.sin(a + ph) * 2, z = Math.sin(a + ph) > 0; if (z) continue; disc(c, x + ox, y - 11 + oy, 3, INK); disc(c, x + ox, y - 11 + oy, 2, kk); px(c, x + ox - 1, y - 12 + oy, 1, 1, '#fff'); }
    for (const [ph, kk] of [[0, k1], [Math.PI, k2]]){ const ox = Math.cos(a + ph) * 5, oy = Math.sin(a + ph) * 2, z = Math.sin(a + ph) > 0; if (!z) continue; disc(c, x + ox, y - 11 + oy, 3, INK); disc(c, x + ox, y - 11 + oy, 2, kk); px(c, x + ox - 1, y - 12 + oy, 1, 1, '#fff'); } }
  else if (m.provider === 'hf'){ const hop = lit ? -Math.abs(Math.round(Math.sin(t * 8) * 2)) : 0, k = off ? '#6a6050' : '#ffd166'; px(c, x - 1, y - 4, 2, 4, INK);
    disc(c, x, y - 11 + hop, 6, INK); disc(c, x, y - 11 + hop, 5, k); px(c, x - 3, y - 13 + hop, 1, 2, INK); px(c, x + 2, y - 13 + hop, 1, 2, INK); px(c, x - 3, y - 9 + hop, 1, 1, INK); px(c, x - 2, y - 8 + hop, 5, 1, INK); px(c, x + 3, y - 9 + hop, 1, 1, INK);
    px(c, x - 7, y - 8 + hop, 2, 2, off ? '#6a6050' : '#ffb627'); px(c, x + 6, y - 8 + hop, 2, 2, off ? '#6a6050' : '#ffb627'); }
  else { px(c, x - 5, y - 9, 10, 9, INK); px(c, x - 4, y - 8, 8, 7, '#a07a44'); }
  px(c, x - d.w / 2 + 2, y + 2, 3, 3, INK); px(c, x - d.w / 2 + 3, y + 3, 1, 1, sc);
  text(c, fit(hbShort(m), d.w + 6), x, y + 10, off ? '#6a6080' : '#e8dcc0', 'center');
  text(c, (m.calls_today || 0) + (m.cap ? '/' + m.cap : ''), x, y + 17, m.status === 'ready' || m.status === 'busy' ? '#9a8fae' : sc, 'center');
  if (lit) hbGlow(c, x, y - 9, 20, col, .22 + .1 * Math.sin(t * 5)); }

// ---- the lab, live layer
function hbDrawInside(c, t, dt){
  const g = hbGeo(), sw = g.sw, sky = hbSky(), ms = hbModels(); HB.gq.length = 0;
  g.panes.forEach((p, i) => { c.save(); c.beginPath(); c.rect(p.x, p.y, p.w, p.h); c.clip(); px(c, p.x, p.y, p.w, p.h, sky.c); px(c, p.x, p.y + p.h * .6, p.w, p.h * .4, shade(sky.c, sky.night ? .08 : .25));
    if (sky.night){ for (let k = 0; k < 6 && WXS.cloud < .6; k++) if ((Math.floor(t * 1.5) + k + i) % 5) px(c, p.x + ((k * 17 + i * 11) % p.w), p.y + ((k * 7 + i * 5) % 14), 1, 1, '#e8ecff'); disc(c, p.x + p.w - 8, p.y + 8, 3, '#f4ecd8'); disc(c, p.x + p.w - 7, p.y + 7, 2, shade(sky.c, .1)); }
    else { disc(c, p.x + 8, p.y + 8, 3, '#ffe27a'); const cx = p.x + ((t * 1.5 + i * 11) % (p.w + 12)) - 6; px(c, cx, p.y + 12, 8, 2, '#f4ecd8'); px(c, cx + 2, p.y + 10, 4, 2, '#f4ecd8'); }
    wxPane(c, p, t, i);
    px(c, p.x + Math.floor(p.w / 2), p.y, 1, p.h, '#3d6a6a'); px(c, p.x, p.y + 12, p.w, 1, '#3d6a6a'); c.restore(); });
  for (const d of g.desks){ const m = ms.find(q => q.id === d.id); if (m) hbDesk(c, d, m, t, (m.busy || 0) > 0 || (HB.at[m.id] || 0) > t - .4); }
  lfHubFx(c, t);
  const mp = g.mail, up = HB.flag > t; px(c, mp.x + 8, mp.y - 15 - (up ? 4 : 0), 1, 8 + (up ? 4 : 0), INK); px(c, mp.x + 9, mp.y - 15 - (up ? 4 : 0), 4, 3, up ? '#ff5a5f' : '#8a8498');
  text(c, 'LEDGER', mp.x, mp.y - 20, '#e8dcc0', 'center'); if (HB.mailN) text(c, String(HB.mailN), mp.x, mp.y - 11, '#ffd166', 'center');
  todoDrawHub(c, t);
  const items = [];
  for (const n in HB.bugs){ const b = HB.bugs[n]; if (b.loc !== 'hub' || skyHide(n)) continue; items.push({y: b.y, f: () => hbDrawBug(c, b, t, HB.hover === n)}); }
  items.sort((p, q) => p.y - q.y); items.forEach(i => i.f());
  for (const p of HB.parts){ if (p.loc !== 'hub') continue; c.globalAlpha = Math.max(0, Math.min(1, p.l / (p.l0 * .5))); if (p.z) text(c, 'Z', p.x, p.y, p.col, 'left', null); else px(c, p.x, p.y, p.sz, p.sz, p.col); } c.globalAlpha = 1;
  px(c, 0, HDR, sw, G.H - HDR, rgba(sky.tint, sky.a));                                                   // day/night tint follows the real clock
  for (const q of HB.gq) glowAt(c, q[0], q[1], q[2], q[3], q[4]);
  for (const n in HB.bugs){ const b = HB.bugs[n]; if (b.loc === 'hub') hbDrawSay(c, b, t); }
  lfHubTop(c, t);
  text(c, HBV, Math.round(sw / 2), 4, '#7cf0c8', 'center'); text(c, '< CITY', G.back.x + 4, G.back.y + 3, hoverBack ? '#ffd166' : '#e8dcc0');
  if (HB.data){ const tt = HB.data.totals; text(c, 'CALLS ' + tt.total + '/' + tt.max_total, sw - 6, 4, '#9a8fae', 'right'); } }

// ---- the Architect's blueprint board: "what the city changed last night" (easel; the Architect bug stands beside it)
function hbBoard(g){ const w = 50, x = Math.round(g.sw * .6) - w / 2; return {x, y: g.y1 - 40, w, h: 30, sx: x + w / 2 + 8, sy: g.y1 - 2}; }
function hbBoardDraw(c, t){ const A = HB.data && HB.data.architect; if (!A || !HB.bugs.Architect) return; const q = hbBoard(hbGeo());
  px(c, q.x + 4, q.y + q.h, 2, 8, INK); px(c, q.x + q.w - 6, q.y + q.h, 2, 8, INK);
  px(c, q.x - 1, q.y - 1, q.w + 2, q.h + 2, INK); px(c, q.x, q.y, q.w, q.h, '#1d4f8a'); px(c, q.x, q.y, q.w, 1, '#4f8fc8');
  for (let i = 4; i < q.w; i += 6) px(c, q.x + i, q.y + 1, 1, q.h - 2, '#2a64a8'); for (let j = 8; j < q.h; j += 6) px(c, q.x + 1, q.y + j, q.w - 2, 1, '#2a64a8');
  text(c, 'NIGHT PLANS', q.x + 3, q.y + 3, '#cfe8ff', 'left', null);
  const ls = (A.last_change && A.last_change.lines || []).slice(0, 3); if (!ls.length) ls.push(A.busy ? 'DRAWING...' : 'NO PLANS YET');
  ls.forEach((l, i) => text(c, fit(String(l).toUpperCase(), q.w - 6), q.x + 3, q.y + 10 + i * 6, '#e8f2ff', 'left', null));
  if (A.desk && Math.floor(t * 2) % 2){ px(c, q.x + q.w - 8, q.y - 5, 9, 7, INK); px(c, q.x + q.w - 7, q.y - 4, 7, 5, '#ff5a5f'); text(c, String(A.desk), q.x + q.w - 5, q.y - 3, '#fff', 'left', null); } }
function hbArchLedger(A){ const lc = A && A.last_change; if (!lc || !lc.ts) return; let seen = 0; try { seen = +localStorage.getItem('bugworks.archseen') || 0; } catch(e){} if (lc.ts <= seen) return;
  try { localStorage.setItem('bugworks.archseen', lc.ts); } catch(e){}
  ledgerAdd({name: 'hub:architect', label: 'ARCHITECT', color: '#5aa9ff'}, 'Last night: ' + lc.text, 'ai', lc.ts); ledgerSave(); renderLedger(true); }
// ---- helping badge + the bug standing beside the machine it helps (zone view)
function hbBadge(c, x, y, t, col){ const w = tw('HELP') + 4; px(c, x - w / 2 - 1, y - 1, w + 2, 9, INK); px(c, x - w / 2, y, w, 7, '#122427'); px(c, x - w / 2, y, w, 1, Math.floor(t * 3) % 2 ? col : '#7cf0c8'); text(c, 'HELP', x - Math.floor(tw('HELP') / 2), y + 1, '#e8dcc0', 'left', null); }
function hbZoneFx(c, t, items){
  for (const n in HB.bugs){ const b = HB.bugs[n]; if (b.loc !== 'post' || !b.postBot || b.postZone !== VIEW) continue; const st = ST[b.postBot]; if (!st || !st.room) continue;
    const mx = L(st, MXL(), 32), my = st.y + 9; b.x = L(st, MXL() - 12, 0); b.y = my + 29; b.face = st.side ? -1 : 1; b.hide = false;
    items.push({y: b.y, f: () => { const sy = my + 3 + Math.floor((t * 13) % 24); c.globalAlpha = .45; px(c, mx + 2, sy, 28, 1, '#7cf0c8'); c.globalAlpha = 1;   // the helper's scan line sweeps over the machine
      hbDrawBug(c, b, t, false); tag(c, Math.round(b.x), Math.round(b.y) - 2, b.name, b.col); }});
    items.push({y: 9998, f: () => hbBadge(c, mx + 16, my - 8, t, b.col)}); } }

// ---- in the city: antenna that pulses while any job runs, and bugs roaming the street
function hbCityFx(c, B, t, dt, items){
  HB.cityGeo = {doorX: B.door.x, doorY: B.base + 2, streetY: Math.round(B.streetY), W: G.W};
  const A = B.antenna, run = HB.busy > 0;
  if (A){ const on = run ? Math.floor(t * 6) % 2 === 0 : Math.floor(t * 1.2) % 4 === 0; px(c, A.x - 1, A.y - 1, 3, 3, on ? '#7cf0c8' : '#2a5a52'); if (on) glowAt(c, A.x, A.y, run ? 14 : 7, '#7cf0c8', run ? .5 : .25);
    if (run) for (let i = 0; i < 3; i++){ const k = (t * .9 + i / 3) % 1, r_ = Math.round(3 + k * 16); c.globalAlpha = (1 - k) * .8; c.strokeStyle = '#7cf0c8'; c.lineWidth = 1; c.strokeRect(A.x - r_ + .5, A.y - r_ + .5, 2 * r_, 2 * r_); c.globalAlpha = 1; } }
  if (run) glowAt(c, B.bx + B.bw / 2, B.by + B.bh * .6, Math.max(14, B.bw * .7), '#7cf0c8', .13 + .05 * Math.sin(t * 5));
  for (const q of G.blds) HB.map[q.z.g] = {x: q.door.x, base: q.base, sy: Math.round(q.streetY), vx: Math.round(q.lx - STREET / 2), wins: q.wins};
  for (const n in HB.bugs){ const b = HB.bugs[n];
    if (b.labFx && b.labFx.until > t){ glowAt(c, b.labFx.x, b.labFx.y, 12, '#ff9f1c', .5 + .2 * Math.sin(t * 12)); if (Math.floor(t * 8) % 2) px(c, b.labFx.x - 1, b.labFx.y - 8, 3, 3, '#ffd166'); }   // detour through Claude Lab = Claude usage
    if (b.loc === 'post' && b.postBot){ const bm = HB.map[b.postZone], w = bm && bm.wins.find(q => q.name === b.postBot); if (w) items.push({y: 9998, f: () => hbBadge(c, Math.round(w.x + w.w / 2), w.y - 9, t, b.col)}); } }   // tiny "helping" badge on the station's window
  for (const n in HB.bugs){ const b = HB.bugs[n]; if (b.loc !== 'city' || b.abs || b.hide || skyHide(n)) continue; b.x = Math.max(4, Math.min(G.W - 4, b.x)); items.push({y: b.y, f: () => hbDrawBug(c, b, t, HB.hover === n)}); if (b.say) items.push({y: 9999, f: () => hbDrawSay(c, b, t)}); }
  for (const p of HB.parts){ if (p.loc !== 'city') continue; c.globalAlpha = Math.max(0, Math.min(1, p.l / (p.l0 * .5))); px(c, p.x, p.y, p.sz, p.sz, p.col); } c.globalAlpha = 1; }

// ---- camera: entering the Hub zooms in on its building then settles; leaving pulls back
function hbPanPrep(from, to){ if (to !== HBV && from !== HBV) return null; if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const B = to === HBV && G.blds ? G.blds.find(q => q.z.hubz) : null; return {enter: to === HBV, ox: B ? (B.bx + B.bw / 2) * G.S : $('mapc').clientWidth / 2, oy: B ? (B.by + B.bh / 2) * G.S : $('mapc').clientHeight / 2}; }
function hbPanGo(p){ if (!p) return; const m = $('mapc'), mp = $('map'); mp.style.overflow = 'hidden'; m.style.transition = 'none'; m.style.transformOrigin = p.ox + 'px ' + p.oy + 'px'; m.style.transform = p.enter ? 'scale(2.3)' : 'scale(.8)'; m.style.opacity = '.15';
  requestAnimationFrame(() => requestAnimationFrame(() => { m.style.transition = 'transform .75s cubic-bezier(.16,.8,.3,1), opacity .5s'; m.style.transform = 'scale(1)'; m.style.opacity = '1'; }));
  setTimeout(() => { m.style.transition = ''; m.style.transform = ''; m.style.opacity = ''; mp.style.overflow = ''; }, 900); }

// ---- sounds: the Hub's own theme (bright glass-lab loop with key clicks + a chime) and two effects
// (the Hub's theme now lives in music/music.json: building "hub" = bubbly talkbox lead + typing ticks)
SFX.type = () => tone(1700 + Math.random() * 900, .02, {type: 'square', vol: .03});
SFX.chime = () => [1047, 1568].forEach((f, i) => tone(f, .35, {type: 'sine', vol: .12, when: i * .09}));

// ---- the panel: model tiles, agent tiles (model dropdown + run box), recent jobs
let hbPanel = null;
function hbPanelSync(){ const on = VIEW === HBV || VIEW === GLV; if (!hbPanel){ hbPanel = document.createElement('div'); hbPanel.id = 'hbp'; $('map').appendChild(hbPanel); hbBind(); }
  if (on !== HB.panelOn){ HB.panelOn = on; hbPanel.classList.toggle('on', on); if (on){ HB.sig = ''; hbPoll(); } }
  if (on) hbPanel.style.setProperty('--hbw', hbPanelPx() + 'px'); }
function hbRender(){
  if (!hbPanel || !HB.panelOn || !HB.data) return; const d = HB.data;
  if (VIEW === GLV){ const sg = JSON.stringify(['gl', d.architect, d.jobs.filter(j => j.agent === 'Architect').map(j => [j.id, j.state])]); if (sg === HB.sig) return; HB.sig = sg;
    const keepG = hbPanel.scrollTop; hbPanel.innerHTML = `<div class="hbh">ARCHITECT'S OFFICE<span class="sp"></span><small>GUILD HALL</small></div>${hbDeskHtml(d.architect)}<div style="height:10px"></div>`; hbPanel.scrollTop = keepG; return; }
  const sig = JSON.stringify([VIEW, d.models.map(m => [m.id, m.status, m.calls_today, m.cap, m.success_rate, m.avg_sec, m.last_error, m.limited_text]), d.agents, d.jobs.map(j => [j.id, j.state, j.model, j.secs]), d.totals, d.architect, HB.res, d.posts_running, (d.posts || []).map(p => p.id), HB.padd]);
  if (sig === HB.sig) return; HB.sig = sig;
  const keep = hbPanel.scrollTop, act = document.activeElement, focus = act && hbPanel.contains(act) && act.dataset ? [act.className, act.dataset.a] : null;
  const jobsRun = {}; d.jobs.forEach(j => { if (j.state === 'running') jobsRun[j.agent] = 1; });
  const lastBy = {}; d.jobs.forEach(j => { lastBy[j.agent] = j; });
  const mt = d.models.map(m => `<div class="hbt ${hbCls(m.status)}"><div class="hbr"><b>${esc(m.label)}</b><span class="hbtier">${esc(m.tier.toUpperCase())}</span><span class="hbm"></span><span class="hbs2">${m.status === 'limited' ? 'LIMITED UNTIL ' + esc(m.limited_text) : m.status === 'capped' ? 'DAILY CAP' : esc(m.status.toUpperCase())}</span></div>
    <div class="hbr"><span class="hbm" title="${esc(m.last_error || '')}">${m.calls_today}/${m.cap} TODAY · ${m.success_rate === null ? '—' : m.success_rate + '% OK'} · ${m.avg_sec ? m.avg_sec + 's AVG' : '—'}${m.last_error ? ' · ' + esc(m.last_error) : ''}</span><button class="hbtest" data-m="${esc(m.id)}" ${m.status === 'not set up' || m.status === 'busy' ? 'disabled' : ''}>TEST</button></div></div>`).join('');
  const opts = sel => d.models.map(m => `<option value="${esc(m.id)}" ${m.id === sel ? 'selected' : ''}>${esc(m.label)}${m.status === 'not set up' ? ' (not set up)' : ''}</option>`).join('');
  const at = d.agents.filter(a => String(a.name).toLowerCase() !== 'architect').map(a => { const lj = lastBy[a.name], st = jobsRun[a.name] ? 'busy' : lj && lj.state === 'error' ? 'error' : 'ready', r = HB.res[a.name];
    return `<div class="hbt ${hbCls(st)}"><div class="hbr"><canvas class="hbico" width="22" height="18" data-sp="${esc(a.species)}" data-col="${esc(a.color)}"></canvas><b>${esc(a.name.toUpperCase())}</b><span class="hbm" title="${esc(a.role)}">${esc(a.role)}</span><button class="hbedit" data-a="${esc(a.name)}" title="Edit this agent's card">EDIT</button></div>
      <div class="hbr"><select class="hbsel" data-a="${esc(a.name)}">${opts(a.model)}</select><span class="hbs2">${st.toUpperCase()}</span></div>
      <div class="hbr"><input class="hbin" data-a="${esc(a.name)}" placeholder="${esc(a.input || 'Give it a job')}" value="${esc(HB.inputs[a.name] || '')}"><button class="acc hbrun" data-a="${esc(a.name)}" ${r && r.pending ? 'disabled' : ''}>${r && r.pending ? '…' : 'RUN'}</button></div>
      <div class="hbpl">POSTS · READ-ONLY HELP AT STATIONS</div>${hbPostRows(a, d)}
      ${r && !r.pending ? `<pre class="hbout ${r.ok ? '' : 'bad'}">${esc(r.ok ? r.text : r.error || 'failed')}</pre><div class="hbm">${r.ok ? 'via ' + esc(r.model) + ' · ' + r.secs + 's' : ''}</div>` : ''}</div>`; }).join('');
  const jt = d.jobs.slice().reverse().slice(0, 14).map(j => { const jsCheck = String(j.js_check || '').toLowerCase(), jsUnverified = j.agent === 'Architect' && (jsCheck.includes('could not run') || jsCheck.includes('not run') || jsCheck.includes('unavailable') || jsCheck.includes('unverified')); return `<div class="hbjob" data-j="${esc(j.id)}"><span>${hms(j.t0)}</span><b>${esc(j.agent)}</b>${jsUnverified ? '<span class="no">JS CHECK UNVERIFIED</span>' : ''}<span>${esc(j.model || '—')}</span><span class="sp"></span><span>${j.state === 'running' ? '…' : j.secs + 's'}</span><span class="${j.ok ? 'ok' : j.state === 'running' ? '' : 'no'}">${j.state === 'running' ? '●' : j.ok ? '✓' : '✗'}</span></div>`; }).join('') || '<div class="hbm" style="padding:4px 8px">NO JOBS YET</div>';
  hbPanel.innerHTML = `<div class="hbh">THE HUB<span class="sp"></span><small>CLAUDE ${d.totals.claude}/${d.totals.max_claude} · ALL ${d.totals.total}/${d.totals.max_total}</small></div>
    ${d.architect ? `<div class="hbr" style="padding:4px 8px"><button class="hbgoguild" title="The Architect now works in his own office in the Guild Hall">ARCHITECT'S DESK → GUILD HALL${d.architect.desk ? ' · ' + d.architect.desk + ' FOR YOU' : ''}</button></div>` : ''}<div class="hbs">MODELS</div>${mt}<div class="hbs">AGENTS (BUGS)<button class="hbnew" style="float:right">+ NEW</button></div>${at}<div class="hbs">RECENT JOBS</div>${jt}<div style="height:10px"></div>`;
  hbPanel.querySelectorAll('canvas.hbico').forEach(cv => { const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(hbBugImg(cv.dataset.sp, cv.dataset.col, 0, 1, 'n'), 0, 0); });
  hbPanel.scrollTop = keep; if (focus){ const el = hbPanel.querySelector('.' + focus[0].split(' ')[0] + '[data-a="' + (focus[1] || '').replace(/"/g, '') + '"]'); if (el){ el.focus(); try { const n = el.value.length; el.setSelectionRange(n, n); } catch(e){} } } }
// ---- the Architect's desk: proposals (HIGH risk waits for Approve / Dismiss; LOW goes to the Builder at night), auto-apply toggle, changelog
function hbDeskHtml(A){ if (!A) return '';
  const st = {pending: 'WAITING', building: 'BUILDING', queued: 'QUEUED', done: 'BUILT', failed: 'FAILED', undone: 'UNDONE', dismissed: 'DISMISSED'};
  const rows = A.proposals.map(p => { const wait = p.status === 'pending', hi = p.risk === 'high';
    return `<div class="hbt ${wait ? (hi ? 'st-busy' : 'st-ready') : 'st-off'}"><div class="hbr"><b>${esc(p.title)}</b><span class="hbm"></span><span class="hbs2">${hi ? 'HIGH' : 'LOW'} · ${st[p.status] || esc(p.status)}</span></div>
      <div class="hbr"><span class="hbm" style="white-space:normal" title="${esc((p.files || []).join(', '))}">${esc(p.why)}${p.summary ? ' — ' + esc(p.summary) : ''}</span></div>
      ${p.screen ? `<div class="hbr"><span class="hbm" style="white-space:normal;color:${p.screen.v === 'APPROVED' ? '#7cf0a0' : '#ff9f6b'}">CLAUDE LAB: ${esc(p.screen.v)} · ${esc(p.screen.why || '')}</span></div>` : ''}
      ${wait ? `<div class="hbr">${hi ? (/trad|paper ?bot|order|leader|coach|key|token|secret|password|credential|webhook|delet|safety|bots\.json|moomoo|flatten/i.test(p.title + ' ' + p.why + ' ' + (p.files || []).join(' ')) ? `<button class="acc hbaok" data-id="${esc(p.id)}">APPROVE</button><span class="hbm">NEEDS YOU (trading / keys / safety)</span>` : `<span class="hbm">${p.screen && p.screen.v === 'APPROVED' ? 'APPROVED BY CLAUDE LAB · BUILDING SOON' : 'CLAUDE LAB WILL SCREEN IT'}</span>`) : '<span class="hbm">GOES TO THE BUILDER BY ITSELF</span>'}<button class="hbano" data-id="${esc(p.id)}">DISMISS</button></div>` : ''}</div>`; }).join('')
    || '<div class="hbm" style="padding:4px 8px">NO PROPOSALS YET</div>';
  const days = (A.days || []).slice(0, 3).map(dd => `<button class="hbalog" data-day="${esc(dd)}">${esc(dd.slice(5))}</button>`).join('');
  return `<div class="hbs">ARCHITECT'S DESK${A.desk ? ' · ' + A.desk + ' FOR YOU' : ''}<button class="hbarun" style="float:right" ${A.busy ? 'disabled' : ''}>${A.busy ? 'DRAWING…' : 'DRAW NOW'}</button></div>
    <div class="hbt"><div class="hbr"><b>NIGHT AUTO-APPLY</b><span class="hbm">LOW RISK ONLY · 02:30-06:00 · ${A.applied_today}/2 TONIGHT</span><button class="hbaauto ${A.auto ? 'acc' : ''}">${A.auto ? 'ON' : 'OFF'}</button></div>
      <div class="hbr"><span class="hbm">${esc(A.last_msg || 'RUNS DAILY AT 02:30')}</span><span class="sp"></span>${days ? '<span class="hbm">CHANGELOG</span>' + days : ''}</div></div>${rows}`; }
async function hbArch(b){ const cl = b.classList; let r;
  if (cl.contains('hbalog')){ r = await api('/api/architect/changelog?day=' + encodeURIComponent(b.dataset.day)).catch(() => ({ok: false}));
    $('modalbox').innerHTML = `<h3>WHAT THE CITY CHANGED LAST NIGHT</h3><pre class="hbres">${esc(r.ok ? r.text : (r.error || 'not available'))}</pre><div class="btns"><button id="hmX" class="acc">Close</button></div>`; $('modal').classList.add('on'); $('hmX').onclick = hbCloseModal; $('modal').onclick = e => { if (e.target === $('modal')) hbCloseModal(); }; return; }
  if (cl.contains('hbarun')) r = await api('/api/architect/run', {}); else if (cl.contains('hbaauto')) r = await api('/api/architect/auto', {});
  else r = await api('/api/architect/' + (cl.contains('hbaok') ? 'approve' : 'dismiss'), {id: b.dataset.id});
  toast(r.ok ? (cl.contains('hbaok') ? 'Sent to the Builder' : cl.contains('hbarun') ? 'The Architect is drawing…' : cl.contains('hbaauto') ? 'Night auto-apply ' + (r.auto ? 'ON' : 'OFF') : 'Dismissed') : (r.error || 'failed')); HB.sig = ''; hbPoll(); }
// ---- Posts section on an agent card: stations it helps + schedule + Run now (read-only helpers)
const HB_SCH = [['demand', 'on demand'], ['every:1', 'every 1h'], ['every:3', 'every 3h'], ['every:6', 'every 6h'], ['every:12', 'every 12h'], ['every:24', 'every 24h'], ['close', 'after market close'], ['daily:21:00', 'daily at 21:00'], ['alert', 'on alert']];
const hbStations = () => BOTS.filter(x => x.kind !== 'builder').map(x => [x.name, x.label]).concat([['ledger', 'Ledger'], ['*', 'Any station on ALERT']]);
const hbStName = id => id === 'ledger' ? 'Ledger' : id === '*' ? 'Any station' : ((BOTS.find(x => x.name === id) || {}).label || id);
const hbSchOf = p => p.mode === 'every' ? 'every:' + p.hours : p.mode === 'daily' ? 'daily:' + p.at : p.mode;
const hbSchText = p => (HB_SCH.find(s => s[0] === hbSchOf(p)) || [0, p.mode === 'daily' ? 'daily at ' + p.at : p.mode === 'every' ? 'every ' + p.hours + 'h' : p.mode])[1];
function hbPostRows(a, d){ const A = esc(a.name), pa = HB.padd[a.name] || {}, sts = hbStations();
  const rows = (a.posts || []).map((p, i) => { const out = (d.posts_running || []).includes(a.name + '|' + p.bot), lp = [...(d.posts || [])].reverse().find(q => q.agent === a.name && q.bot === p.bot);
    return `<div class="hbr hbpost ${out ? 'out' : ''}"><b>${esc(hbStName(p.bot).toUpperCase())}</b><span class="hbm">${esc(hbSchText(p))}${lp ? ' · <span class="' + (lp.ok ? 'ok' : 'no') + '">' + esc(lp.ok ? (lp.verdict || 'note') : 'failed') + '</span> ' + hms(lp.ts) : ''}</span>`
      + (p.bot === '*' ? '' : `<button class="hbpgo" data-a="${A}" data-b="${esc(p.bot)}" ${out ? 'disabled' : ''}>${out ? 'OUT…' : 'RUN NOW'}</button>`) + `<button class="hbpx hbpdel" data-a="${A}" data-i="${i}" title="Remove this post">×</button></div>`; }).join('') || '<div class="hbm">NO POSTS · stays in the Hub</div>';
  return rows + `<div class="hbr"><select class="hbpbot" data-a="${A}">${sts.map(([v, l]) => `<option value="${esc(v)}" ${v === pa.bot ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><select class="hbpsch" data-a="${A}">${HB_SCH.map(([v, l]) => `<option value="${v}" ${v === (pa.sch || 'demand') ? 'selected' : ''}>${l}</option>`).join('')}</select><button class="hbpadd" data-a="${A}">ADD</button></div>`; }
async function hbPostsSave(name, list){ const r = await api('/api/hub/agent/' + encodeURIComponent(name), {posts: list}).catch(() => ({ok: false, error: 'engine not answering'})); if (!r.ok) toast(r.error || 'failed'); HB.sig = ''; hbPoll(); }
async function hbPostGo(name, bot){ const r = await api('/api/hub/post', {agent: name, bot}).catch(() => ({ok: false, error: 'engine not answering'})); toast(r.ok ? name + ' is heading out to ' + hbStName(bot) : (r.error || 'failed')); HB.sig = ''; HB.pending++; setTimeout(() => { HB.pending--; }, 6000); setTimeout(hbPoll, 250); }
function hbBind(){
  hbPanel.addEventListener('click', e => { const b = e.target.closest('button, .hbjob'); if (!b) return;
    if (/\bhba(?:ok|no|run|auto|log)\b/.test(b.className)) return hbArch(b);
    if (b.classList.contains('hbgoguild')){ SFX.click(); return setView(GLV); }
    if (b.classList.contains('hbpgo')) return hbPostGo(b.dataset.a, b.dataset.b);
    if (b.classList.contains('hbpdel')){ const a = HB.data.agents.find(q => q.name === b.dataset.a); if (a) hbPostsSave(a.name, a.posts.filter((_, i) => i !== +b.dataset.i)); return; }
    if (b.classList.contains('hbpadd')){ const a = HB.data.agents.find(q => q.name === b.dataset.a); if (!a) return; const pa = HB.padd[a.name] || {}, bot = pa.bot || hbStations()[0][0], sch = bot === '*' ? 'alert' : (pa.sch || 'demand'), [m, x, y] = sch.split(':');
      return hbPostsSave(a.name, a.posts.concat([{bot, mode: m, hours: m === 'every' ? +x : 6, at: m === 'daily' ? x + ':' + y : '21:00'}])); }
    if (b.classList.contains('hbtest')) hbTest(b.dataset.m); else if (b.classList.contains('hbrun')) hbRun(b.dataset.a); else if (b.classList.contains('hbedit')) hbCard(b.dataset.a);
    else if (b.classList.contains('hbnew')) hbCard(null); else if (b.classList.contains('hbjob')) hbJob(b.dataset.j); });
  hbPanel.addEventListener('input', e => { if (e.target.classList.contains('hbin')) HB.inputs[e.target.dataset.a] = e.target.value; });
  hbPanel.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('hbin')) hbRun(e.target.dataset.a); e.stopPropagation(); });
  hbPanel.addEventListener('change', async e => { const cl = e.target.classList;
    if (cl.contains('hbpbot') || cl.contains('hbpsch')){ const p = HB.padd[e.target.dataset.a] = HB.padd[e.target.dataset.a] || {}; p[cl.contains('hbpbot') ? 'bot' : 'sch'] = e.target.value; return; }
    if (!cl.contains('hbsel')) return; const r = await api('/api/hub/agent/' + encodeURIComponent(e.target.dataset.a), {model: e.target.value}); toast(r.ok ? e.target.dataset.a + ' → ' + e.target.value : (r.error || 'failed')); HB.sig = ''; hbPoll(); }); }
async function hbTest(id){ toast('Testing ' + id + '…'); HB.pending++; const r = await api('/api/hub/test/' + encodeURIComponent(id), {}).catch(() => ({ok: false, error: 'engine not answering'})); HB.pending--;
  toast(r.ok ? id + ' works (' + r.secs + 's)' : id + ': ' + String(r.error || 'failed').slice(0, 90)); HB.sig = ''; hbPoll(); }
async function hbRun(name){ const text = (HB.inputs[name] || '').trim(); if (!text) return toast('Type a job for ' + name + ' first');
  HB.res[name] = {pending: true}; HB.sig = ''; hbRender(); HB.pending++; hbPoll();
  const r = await api('/api/hub/run', {agent: name, input: text}).catch(() => ({ok: false, error: 'engine not answering'})); HB.pending--;
  HB.res[name] = {ok: !!r.ok, text: r.text || '', error: r.error || '', model: r.model || '', secs: r.secs || 0}; HB.sig = ''; hbPoll(); }
function hbCloseModal(){ $('modal').classList.remove('on'); $('modal').onclick = null; }
function hbJob(id){ const j = HB.jobs[id]; if (!j) return; $('modalbox').innerHTML = `<h3>${esc(j.agent.toUpperCase())} · ${esc(j.model || '—')} · ${j.secs}s ${j.ok ? '✓' : j.state === 'running' ? '…' : '✗'}</h3><pre class="hbres">${esc(j.ok ? j.out : (j.err || (j.state === 'running' ? 'still working…' : 'failed')))}</pre><div class="btns"><button id="hmX" class="acc">Close</button></div>`;
  $('modal').classList.add('on'); $('modal').onclick = e => { if (e.target === $('modal')) hbCloseModal(); }; $('hmX').onclick = hbCloseModal; }
function hbCard(name){
  const d = HB.data; if (!d) return; const a = name ? d.agents.find(q => q.name === name) : {name: '', role: '', input: '', output: '', model: 'codex', fallback: d.chain, species: '', color: '', prompt: '{input}'}; if (!a) return;
  const isNew = !name, sp = HB_SPECIES.concat(d.species.filter(s => !HB_SPECIES.includes(s)));
  $('modalbox').innerHTML = `<h3>${isNew ? 'NEW AGENT' : 'AGENT CARD · ' + esc(a.name.toUpperCase())}</h3><div class="hbf">${isNew ? '' : '<canvas id="hmIco" width="22" height="18"></canvas>'}
    <label>NAME</label><input type="text" id="hmName" value="${esc(a.name)}" ${isNew ? '' : 'disabled'} placeholder="Scout">
    <label>ROLE</label><input type="text" id="hmRole" value="${esc(a.role)}"><label>INPUT</label><input type="text" id="hmIn" value="${esc(a.input)}"><label>OUTPUT FORMAT</label><input type="text" id="hmOut" value="${esc(a.output)}">
    <label>ASSIGNED MODEL</label><select id="hmModel">${d.models.map(m => `<option value="${esc(m.id)}" ${m.id === a.model ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}</select>
    <label>FALLBACK CHAIN (model ids, tried in order)</label><input type="text" id="hmFb" value="${esc((a.fallback || []).join(', '))}">
    ${isNew ? '' : `<label>BUG</label><div class="row"><select id="hmSp" style="width:auto">${sp.map(s => `<option ${s === a.species ? 'selected' : ''}>${s}</option>`).join('')}</select><input type="color" id="hmCol" value="${esc(a.color)}"></div>`}
    <label>PROMPT TEMPLATE ({input} = the job)</label><textarea id="hmPrompt">${esc(a.prompt)}</textarea></div>
    <div class="btns"><button id="hmX">Cancel</button><button id="hmS" class="acc">Save</button></div>`;
  $('modal').classList.add('on'); $('modal').onclick = e => { if (e.target === $('modal')) hbCloseModal(); }; $('hmX').onclick = hbCloseModal;
  if (!isNew){ const cv = $('hmIco'), x = cv.getContext('2d'); const draw = () => { x.clearRect(0, 0, 22, 18); x.drawImage(hbBugImg($('hmSp').value, $('hmCol').value, 0, 1, 'n'), 0, 0); }; draw(); $('hmSp').onchange = draw; $('hmCol').oninput = draw; }
  $('hmS').onclick = async () => { const nm = (isNew ? $('hmName').value : a.name).trim(); if (!nm) return toast('Give the agent a name');
    const body = {role: $('hmRole').value, input: $('hmIn').value, output: $('hmOut').value, model: $('hmModel').value, fallback: $('hmFb').value.split(',').map(s => s.trim()).filter(Boolean), prompt: $('hmPrompt').value};
    if (!isNew){ body.species = $('hmSp').value; body.color = $('hmCol').value; }
    const r = await api('/api/hub/agent/' + encodeURIComponent(nm), body); if (!r.ok) return toast(r.error || 'failed'); hbCloseModal(); toast(isNew ? nm + ' hatched — a new bug in the Hub' : nm + ' saved'); HB.sig = ''; hbPoll(); }; }


