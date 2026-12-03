// ---- THE GUILD HALL: drafting floor, city model, proposals and construction crew
const GLV = '__guild__';
// never show the raw internal id: the Guild Hall is a real place with a real name and a helpful status line
function zoneTitle(z){ return z && z.guildz ? 'GUILD HALL' : z && z.hivez ? 'THE HIVE' : String(z && z.g || ''); }
function glStatusText(){ const A = HB && HB.data && HB.data.architect; if (!A) return 'ARCHITECT · HERE'; if (A.busy) return 'ARCHITECT · DRAWING'; if (glBusyN()) return 'ARCHITECT · BUILDING';
  const n = A.ideas != null ? A.ideas : (A.proposals || []).filter(p => p.status === 'pending').length; return n ? 'ARCHITECT · ' + n + (n > 1 ? ' IDEAS' : ' IDEA') : 'ARCHITECT · RESTING'; }
function glBusyN(){ try { return (BUILD && (BUILD.running || (BUILD.queue || []).length)) ? 1 : 0; } catch(e){ return 0; } }
function glBuilding(c, B, body, cx, fy){
  const bx = B.x, bw = B.w, by = B.y, R = 8;
  for (let i = 0; i < R; i++){ const ww = Math.max(4, Math.round((i + 1) / R * (bw + 2))); px(c, cx - Math.floor(ww/2) - 1, by - R + i, ww + 2, 1, INK); if (ww > 3) px(c, cx - Math.floor(ww/2), by - R + i, ww, 1, i < 2 ? '#d0a8ff' : '#6a3ab0'); }
  px(c, bx - 1, fy - 1, bw + 2, 2, INK); px(c, bx, fy, bw, 1, '#8a7f9e');
  px(c, cx - 4, by - R - 7, 9, 7, INK); px(c, cx - 3, by - R - 6, 7, 5, '#2a3f6a'); px(c, cx, by - R - 6, 1, 5, '#ffd166'); px(c, cx - 3, by - R - 4, 7, 1, '#ffd166');
  if (glBusyN()) px(c, cx + Math.floor(bw/3), by + 3, 2, 2, '#ffe08a');
}
// ---- the CONSTRUCTION CREW: the same ant as the Hive's Ant Colony (bugs.js 'ant' sprite + tiny scarf), as their own group in hard hats
const GL_CREW = [['RIVET', '#e08a3a'], ['GIRDER', '#d0703a'], ['BOLT', '#e0a040'], ['SPANNER', '#c86030']];
function glAnt(c, x, y, t, i, dir, o){ o = o || {}; const A = GL_CREW[i % GL_CREW.length], im = bugImg('ant', A[1], o.walk ? Math.floor(t * 6 + i) % 2 : 0, dir || 1, 'awake'), k = .75,
    w = Math.max(3, Math.round(im.width * k)), h = Math.max(3, Math.round(im.height * k)), X = Math.round(x - w / 2), Y = Math.round(y - h + 1);
  px(c, X + 1, Math.round(y), Math.max(1, w - 2), 1, 'rgba(0,0,0,.35)'); c.drawImage(im, X, Y, w, h);
  const sc = (typeof HV_SCF !== 'undefined' ? HV_SCF : ['#e8695a', '#ffd166', '#7cf0a0', '#ff9fb0'])[i % 4], nx = dir === 3 ? X + 1 : X + w - 3, ny = Y + Math.round(h * .35); px(c, nx, ny, 2, 2, sc); px(c, nx + (dir === 3 ? 1 : 0), ny + 2, 1, 2, sc);   // same tiny scarf
  const hx = dir === 3 ? X : X + w - 5; px(c, hx - 1, Y - 2, 6, 2, INK); px(c, hx, Y - 2, 4, 1, '#ffd166'); px(c, hx - 1, Y - 1, 6, 1, '#c9973a');                 // hard hat
  if (o.carry){ const cx = Math.round(x) - 1; px(c, cx - 2, Y - 6, 5, 4, INK); px(c, cx - 1, Y - 5, 3, 2, '#c9973a'); } }
function glCrewState(){ const AD = HB && HB.data && HB.data.architect || {}, wk = !!(glBusyN() || AD.busy || AD.building || AD.now); return {wk, now: AD.now || (glBusyN() ? 'Builder job' : '')}; }
function glCrewCard(){ const old = document.getElementById('glCrewCard'); if (old){ old.remove(); return; }
  const S = glCrewState(), d = document.createElement('div'); d.id = 'glCrewCard';
  d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;min-width:230px;background:#1c1626;border:2px solid #c9973a;color:#e8dcc0;font:13px monospace;padding:12px 16px;box-shadow:0 4px 18px rgba(0,0,0,.6);cursor:pointer';
  const h = document.createElement('div'); h.textContent = 'CONSTRUCTION CREW'; h.style.cssText = 'color:#ffd166;font-weight:bold;margin-bottom:8px;letter-spacing:1px'; d.appendChild(h);
  GL_CREW.forEach((A, i) => { const r = document.createElement('div'); r.style.cssText = 'display:flex;justify-content:space-between;gap:18px;padding:2px 0'; const a = document.createElement('span'), b = document.createElement('span');
    const on = S.wk || i < 2; a.textContent = 'Construction ant ' + A[0][0] + A[0].slice(1).toLowerCase(); b.textContent = S.wk ? 'ON SITE' + (S.now && i === 0 ? ' · ' + String(S.now).slice(0, 24) : '') : on ? 'ON SHIFT' : 'IN BAY';
    b.style.color = S.wk ? '#ff9f6b' : '#7cf0a0'; r.appendChild(a); r.appendChild(b); d.appendChild(r); });
  const f = document.createElement('div'); f.textContent = 'click to close'; f.style.cssText = 'margin-top:8px;color:#8a7a9a;font-size:11px'; d.appendChild(f); d.onclick = () => d.remove(); document.body.appendChild(d); }
// ---- THE ARCHITECT'S STUDIO: a two-level cyberpunk cutaway (loft + porthole upstairs, desk battle-station + holo city model + ant bay downstairs)
let HOVER_MUTE = false;
function glMuteBox(g){ const tx = Math.floor(g.w * .5) + g.port.r + 10, ty = g.my - 7; return tx + 16 < g.quest.x ? {x: tx - 8, y: ty - 12, w: 38, h: 9} : null; }   // sits just above the DJ turntable
function glGeom(){ const w = Math.min(G.W - 12, Math.ceil(G.W - (typeof hbPanelPx === 'function' ? hbPanelPx()/G.S : 0))), h = G.H, cx = Math.floor(w/2), floor = h - 16, top = HDR + 10, my = Math.round(top + (floor - top) * .46);
  const dw = Math.max(56, Math.min(90, Math.floor(w * .32))), bx = w - 44, mx = 8 + dw + 8;
  return {w, h, cx, floor, top, my, desk: {x: 8, y: floor - 40, w: dw, h: 40}, model: {x: mx, w: Math.max(24, bx - 10 - mx)}, bay: {x: bx, w: 38},
    loft: {x: 6, w: Math.floor(w * .32)}, port: {cx: Math.floor(w * .5), cy: Math.round(top + (my - top) * .46), r: Math.max(12, Math.min(Math.round((my - top) * .36), Math.floor(w * .12)))},
    quest: {x: Math.floor(w * .66), y: top + 8, w: Math.floor(w * .31), h: 42}}; }
function glNeon(c, x, y, w, col, t, k){ const a = .75 + .25 * Math.sin(t * 40 + (k || 0)) * (Math.sin(t * 1.3 + (k || 0)) > .97 ? 1 : 0); px(c, x, y, w, 1, rgba(col, a)); glowAt(c, x + w / 2, y, Math.max(8, w * .55), col, .07); }
function glLabel(c, s, x, y, col){ const w = tw(s) + 4; px(c, x - 1, y - 1, w + 2, 9, INK); px(c, x, y, w, 7, '#0a0812'); text(c, s, x + 2, y + 1, col, 'left', null); return w; }
function glTube(c, x, y, w, t){ px(c, x - 1, y - 1, w + 2, 3, INK); px(c, x, y, w, 1, Math.sin(t * 50 + x) > .985 ? '#8a90a0' : '#f4f8ff'); glowAt(c, x + w / 2, y + 2, w * .7, '#dfe8ff', .09); }
function glPhoto(c, x, y, seed){   // framed family snapshot: the Architect with a partner and two kids, real bug sprites on a sunset backdrop
  const W = 24, H = 18; px(c, x - 2, y - 2, W + 4, H + 4, INK); px(c, x - 1, y - 1, W + 2, H + 2, '#c9973a'); px(c, x - 1, y - 1, W + 2, 1, '#ffe08a');
  const g = c.createLinearGradient(0, y, 0, y + H); g.addColorStop(0, '#ff8a6a'); g.addColorStop(.55, '#b05aa0'); g.addColorStop(1, '#3a2a6a'); c.fillStyle = g; c.fillRect(x, y, W, H);
  disc(c, x + W - 6, y + 6, 3, '#ffe08a'); px(c, x, y + H - 4, W, 4, '#2a4a3a'); px(c, x, y + H - 4, W, 1, '#4a7a4a');
  const fam = [['beetle', '#5aa9ff', .5, 2], ['beetle', '#7cf0a0', .46, 9], ['ant', '#ff8ad0', .32, 15], ['ant', '#ffd166', .28, 20]];
  for (const [k, col, sc, dx] of fam){ let im; try { im = bugImg(k, col, 0, 2, 'awake'); } catch(e){ continue; } const w = Math.max(3, Math.round(im.width * sc)), h = Math.max(3, Math.round(im.height * sc));
    c.drawImage(im, Math.round(x + dx - w / 2 + 2), y + H - 3 - h, w, h); }
  px(c, x + 1, y + 1, 3, 1, 'rgba(255,255,255,.35)'); }   // glass glint
function glPort(c, g, t){ const {cx, cy, r} = g.port;
  disc(c, cx, cy, r + 4, INK); disc(c, cx, cy, r + 3, '#5a5478'); disc(c, cx, cy, r + 1, '#2e2a46');
  c.save(); c.beginPath(); c.arc(cx + .5, cy + .5, r, 0, 7); c.clip();
  const gr = c.createLinearGradient(0, cy - r, 0, cy + r); gr.addColorStop(0, '#120a26'); gr.addColorStop(1, '#3a1840'); c.fillStyle = gr; c.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  const rr = rng(91); for (let x = cx - r; x < cx + r;){ const bw = 3 + Math.floor(rr() * 6), bh = Math.floor(r * (.4 + rr() * .9)); px(c, x, cy + r - bh, bw, bh, '#0c0818');
    for (let k = 0; k < 3; k++) if (rr() < .7) px(c, x + 1 + Math.floor(rr() * Math.max(1, bw - 2)), cy + r - bh + 2 + Math.floor(rr() * Math.max(1, bh - 3)), 1, 1, rr() < .5 ? '#ff5fb8' : '#7fe0ff'); x += bw + 1; }
  if (Math.floor(t * .7) % 5) { px(c, cx - r + 4, cy + 2, 9, 3, '#ff2bd6'); }                                                                       // a far neon sign
  if (typeof wxPane === 'function' && typeof WXS !== 'undefined' && WXS.ok) wxPane(c, {x: cx - r, y: cy - r, w: 2 * r, h: 2 * r}, t, 3);   // the real weather outside (rain/snow/fog/clouds/lightning), only when it is actually happening
  c.restore();
  px(c, cx - r, cy, 2 * r + 1, 2, '#5a5478'); px(c, cx, cy - r, 2, 2 * r + 1, '#5a5478');                                                         // cross bars
  for (let a = 0; a < 8; a++) px(c, Math.round(cx + Math.cos(a * .785) * (r + 2)), Math.round(cy + Math.sin(a * .785) * (r + 2)), 1, 1, '#a49ec4');  // rivets
  glowAt(c, cx, cy + r + 6, r * 1.4, '#7fb2ff', .06); }
function glDrawInside(c,t,dt){ const g = glGeom(), f = g.floor, w = g.w, top = g.top, my = g.my, AD = HB && HB.data && HB.data.architect || {}, wk = !!(glBusyN() || AD.busy || AD.building || AD.now), rk = glRank();
  // shell: dark steel walls, two floors, ceiling tubes
  px(c, 0, 0, g.w, g.h, '#0c0a14'); px(c, 0, top, w, f - top, '#1a1726');
  for (let x = 0; x < w; x += 22){ px(c, x, top, 1, f - top, '#141220'); for (let y = top + 6; y < f; y += 18) px(c, x + 2, y, 1, 1, '#2e2a46'); }   // panel seams + rivets
  for (const [x, col] of [[Math.floor(w * .62), '#3a3454'], [w - 5, '#2e2a46']]){ px(c, x - 1, top, 4, f - top, INK); px(c, x, top, 2, f - top, col); for (let y = top + 10; y < f; y += 26) px(c, x - 1, y, 4, 2, '#5a5478'); }   // vertical pipes
  px(c, 0, top - 2, w, 2, INK);
  // mezzanine: steel deck + rail + magenta neon
  px(c, 0, my, w, 4, INK); px(c, 0, my, w, 2, '#3a3454'); px(c, 0, my + 3, w, 2, '#15121f');
  for (let x = g.loft.w + 4; x < w - 4; x += 8) px(c, x, my - 8, 1, 8, '#4a4468'); px(c, g.loft.w + 2, my - 9, w - g.loft.w - 6, 1, '#5a5478'); glNeon(c, g.loft.w + 2, my - 10, w - g.loft.w - 6, '#ff2bd6', t, 1);
  px(c, 0, my + 5, w, 3, '#221e30'); for (let x = 4; x < w; x += 30) px(c, x, my + 5, 12, 3, '#2e2a46');                                           // duct under the deck
  glTube(c, Math.floor(w * .2), top + 2, 22, t); glTube(c, Math.floor(w * .78), top + 2, 18, t); glTube(c, Math.floor(w * .14), my + 10, 26, t); glTube(c, Math.floor(w * .5) - 12, my + 10, 24, t); glTube(c, Math.floor(w * .84), my + 10, 18, t);
  // ===== UPSTAIRS =====
  // loft (left): the Architect's bed, family photo, plant, poster, ladder down
  const L = g.loft; px(c, L.x + 4, my - 8, 34, 6, INK); px(c, L.x + 5, my - 7, 32, 4, '#3a4a7a'); px(c, L.x + 5, my - 7, 8, 3, '#e8dcc0'); px(c, L.x + 14, my - 6, 22, 3, '#5a3a8a');   // bed + blanket
  glPhoto(c, L.x + 10, my - 34, 4242);
  px(c, L.x + 44, my - 7, 5, 6, '#2a4a3a'); px(c, L.x + 45, my - 12, 1, 5, '#5ad08a'); px(c, L.x + 47, my - 11, 1, 4, '#5ad08a'); px(c, L.x + 43, my - 13, 3, 2, '#5ad08a');   // plant in a jar
  px(c, L.x + 4, top + 6, 18, 22, INK); px(c, L.x + 5, top + 7, 16, 20, '#3a1040'); px(c, L.x + 7, top + 9, 12, 6, '#ff5fb8'); px(c, L.x + 7, top + 18, 12, 1, '#ffd166'); px(c, L.x + 7, top + 21, 8, 1, '#ffd166');   // poster
  glNeon(c, L.x + 2, my - 1, L.w - 4, '#ffb627', t, 3);
  const lx = L.w - 4; for (const xx of [lx, lx + 6]){ px(c, xx, my, 1, f - my, '#6a6490'); } for (let y = my + 6; y < f; y += 6) px(c, lx, y, 7, 1, '#6a6490');   // ladder
  // porthole window (center)
  glPort(c, g, t);
  // bounties holo board (right): live quests, clickable
  const Q = g.quest; px(c, Q.x - 1, Q.y - 1, Q.w + 2, Q.h + 2, INK); px(c, Q.x, Q.y, Q.w, Q.h, '#07141a'); px(c, Q.x, Q.y, Q.w, 1, '#19ffd0'); px(c, Q.x, Q.y + Q.h - 1, Q.w, 1, '#0a5a50');
  for (let y = Q.y + 1; y < Q.y + Q.h; y += 2) px(c, Q.x, y, Q.w, 1, 'rgba(0,0,0,.25)'); text(c, 'BOUNTIES', Q.x + 3, Q.y + 3, '#19ffd0', 'left', null);
  const qs = glQuests(); GLQ.rows = [];
  qs.forEach((q, i) => { const rr = {x: Q.x + 3, y: Q.y + 11 + i * 9, w: Q.w - 6, h: 8, q}; GLQ.rows.push(rr); px(c, rr.x, rr.y, rr.w, rr.h, '#0e2a30'); px(c, rr.x, rr.y, 2, rr.h, q.col); text(c, fit(q.t, rr.w - 8), rr.x + 4, rr.y + 1, '#cfeff0', 'left', null); });
  if (!qs.length) text(c, 'ALL QUIET', Q.x + Q.w / 2, Q.y + 20, '#5aa0a0', 'center', null);
  glowAt(c, Q.x + Q.w / 2, Q.y + Q.h / 2, Q.w * .6, '#19ffd0', .06);
  if (GLQ.flash > 0){ GLQ.flash -= 1/60; text(c, GLQ.msg, Q.x + Q.w / 2, Q.y + Q.h + 3, '#7cf0a0', 'center', null); }
  // rank sign hanging under the bounties board
  { const s = fit('RANK ' + rk.name, Q.w - 4), lw = glLabel(c, s, Q.x + 2, my - 22, '#ffd166'); if (rk.next){ const p = Math.min(1, (rk.xp - rk.base) / (rk.next - rk.base)); px(c, Q.x + 2, my - 13, lw, 1, '#10142c'); px(c, Q.x + 2, my - 13, Math.round(lw * p), 1, '#7cf0a0'); } }
  // ===== DOWNSTAIRS =====
  px(c, 0, f, g.w, g.h - f, '#100e18'); for (let x = 0; x < g.w; x += 14) px(c, x, f, 1, g.h - f, '#1a1726'); px(c, 0, f, g.w, 1, '#3a3454');
  // desk battle-station (left): 3 monitors = IDEAS / NOW / SHIPPED, clickable -> Builder
  const D = g.desk, mw = Math.floor((D.w - 8) / 3), ideas = AD.ideas || 0, shipped = (AD.dayshift_today || 0) + (AD.applied_today || 0);
  for (let i = 0; i < 3; i++){ const mx = D.x + 2 + i * (mw + 2), myy = D.y + 2; px(c, mx - 1, myy - 1, mw + 2, 18, INK); px(c, mx, myy, mw, 16, '#06121a'); px(c, mx + (mw >> 1) - 1, myy + 16, 2, 4, '#3a3454');
    const fl = Math.sin(t * 30 + i * 2) > .97 ? .5 : 1; c.globalAlpha = fl;
    if (i === 0){ text(c, 'IDEA', mx + mw / 2, myy + 2, '#7fb2ff', 'center', null); text(c, String(ideas), mx + mw / 2, myy + 9, ideas ? '#ffd166' : '#4a6080', 'center', null); }
    else if (i === 1){ text(c, wk ? 'WORK' : 'NOW', mx + mw / 2, myy + 2, wk ? '#ffe08a' : '#5a7090', 'center', null); for (let k = 0; k < 3; k++) px(c, mx + 3, myy + 9 + k * 2, wk ? Math.round((mw - 6) * (.3 + .7 * Math.abs(Math.sin(t * 3 + k)))) : 4, 1, '#19ffd0'); }
    else { text(c, 'SHIP', mx + mw / 2, myy + 2, '#7cf0a0', 'center', null); text(c, String(shipped), mx + mw / 2, myy + 9, '#7cf0a0', 'center', null); }
    c.globalAlpha = 1; glowAt(c, mx + mw / 2, myy + 8, mw * .8, '#19ffd0', .05); }
  px(c, D.x - 1, f - 15, D.w + 2, 3, INK); px(c, D.x, f - 14, D.w, 1, '#5a5478'); glNeon(c, D.x, f - 12, D.w, '#19ffd0', t, 5);
  px(c, D.x + 3, f - 12, 2, 12, '#2e2a46'); px(c, D.x + D.w - 5, f - 12, 2, 12, '#2e2a46');
  px(c, D.x + 8, f - 17, 3, 2, '#c9973a'); px(c, D.x + D.w - 14, f - 17, 9, 2, '#4a4468');                                                         // mug + keyboard
  for (let k = 0; k < 4; k++) line(c, D.x + 10 + k * 7, f - 12, D.x + 4 + k * 9, f - 1, ['#ff2bd6', '#19ffd0', '#ffb627', '#5a5478'][k]);          // cable spill
  glLabel(c, 'DESK', D.x, D.y - 11, '#ffb627');
  // holo city model (center): cyan projection, scans while he builds
  const M = g.model; px(c, M.x - 1, f - 9, M.w + 2, 3, INK); px(c, M.x, f - 8, M.w, 1, '#5a5478'); px(c, M.x + 3, f - 6, 2, 6, '#2e2a46'); px(c, M.x + M.w - 5, f - 6, 2, 6, '#2e2a46'); px(c, M.x + 4, f - 10, M.w - 8, 1, '#19ffd0');
  c.globalAlpha = .55 + .1 * Math.sin(t * 8); for (let i = 0; i < 7; i++){ const bx = M.x + 5 + i * Math.floor((M.w - 14) / 7), bh = 5 + ((i * 7) % 13); px(c, bx, f - 10 - bh, 4, bh, 'rgba(90,220,255,.35)'); px(c, bx, f - 10 - bh, 4, 1, '#9ff0ff');
    if (wk && (Math.floor(t * 4) + i) % 3 === 0) px(c, bx + 1, f - 8 - bh, 2, 1, '#ffe08a'); }
  if (wk){ const sy = f - 10 - ((t * 20) % 22); px(c, M.x + 4, Math.round(sy), M.w - 8, 1, 'rgba(255,224,138,.8)'); }
  c.globalAlpha = 1; glowAt(c, M.x + M.w / 2, f - 18, M.w * .6, '#5aa9ff', .1 + (wk ? .06 : 0)); glLabel(c, 'MODEL', M.x + (M.w >> 1) - 11, f - 46, '#7fe0ff');
  // ant bay (right): lockers, hard hats, bunk
  const B = g.bay; for (let i = 0; i < 4; i++){ const x = B.x + i * 9; px(c, x - 1, f - 27, 9, 27, INK); px(c, x, f - 26, 7, 26, i % 2 ? '#3a4652' : '#34404c'); px(c, x + 1, f - 23, 5, 1, '#1a2028'); px(c, x + 5, f - 14, 1, 2, '#a49ec4'); }
  for (let i = 0; i < 3; i++) { px(c, B.x + 2 + i * 10, f - 34, 6, 3, '#ffd166'); px(c, B.x + 4 + i * 10, f - 31, 1, 2, '#6a6490'); }
  glLabel(c, 'CREW', B.x + 8, f - 46, '#ffd166');
  // vent steam by the bay
  for (let k = 0; k < 3; k++){ const s = (t * .6 + k / 3) % 1; c.fillStyle = `rgba(200,200,230,${.18 * (1 - s)})`; c.fillRect(Math.round(w * .66 + Math.sin(t + k) * 2), Math.round(f - 4 - s * 30), 3, 2); }
  // the Architect: hurries desk -> model -> bay when working, hammers at each stop
  const route = [D.x + D.w / 2, M.x + M.w / 2, B.x - 8, M.x + 6], q = (t * (wk ? .7 : .25)) % route.length, ri = Math.floor(q), u = q - ri, mv = Math.min(1, u * (wk ? 2.2 : 1.4)), atW = mv >= 1, ax = route[ri] + (route[(ri + 1) % route.length] - route[ri]) * mv;
  const A = HB && HB.bugs && HB.bugs.Architect;
  if (A && typeof hbDrawBug === 'function'){ const nx = route[(ri + 1) % route.length] - route[ri]; A.x = ax; A.y = f - 2 - (atW && wk ? Math.floor(t * 10) % 2 : 0); A.face = nx < 0 ? -1 : 1; A.moving = !atW; A.phase = (A.phase || 0) + dt * (wk ? 12 : 6); hbDrawBug(c, A, t, false);
    if (atW){ const hx = Math.round(ax) + 4 * A.face, hy = f - 8 + (Math.floor(t * 10) % 2) * 2; px(c, hx, hy, 1, 4, '#9a8fae'); px(c, hx - 1, hy, 3, 1, '#cfd6dd');
      if (wk) for (let k = 0; k < 3; k++){ const s = (t * 7 + k * .37) % 1; px(c, hx + Math.round(Math.sin(k * 2.1 + t * 9) * 4 * s), hy - Math.round(s * 6), 1, 1, k % 2 ? '#ffe08a' : '#ffb627'); } } }
  // ants shuttle between the bay and the model (more and faster while building)
  for (let i = 0; i < 4; i++){ if (!wk && i > 1) continue; if (typeof nlCrewAway === 'function' && nlCrewAway(i)) continue; const loop = (t * (wk ? .32 : .11) + i * .24) % 1, out = loop < .5, p = out ? loop * 2 : (1 - loop) * 2, x = B.x - 4 + (M.x + M.w - 4 - (B.x - 4)) * p; glAnt(c, x, f - 2 + (i % 2), t, i, out ? 3 : 1, {walk: true, carry: wk && out}); }
  for (let i = 0; i < 4; i++) if (!wk && i > 1 && !(typeof nlCrewAway === 'function' && nlCrewAway(i))) glAnt(c, B.x + 6 + (i - 2) * 14, f - 2, t, i, 1, {});   // off-shift crew waiting by the lockers
  // header + ticker
  text(c, fit("THE GUILD HALL · ARCHITECT'S STUDIO", g.w - 2 * G.back.w - 24), g.cx, 4, '#7fb2ff', 'center'); text(c, '< CITY', G.back.x + 4, G.back.y + 3, hoverBack ? '#ffd166' : '#e8dcc0');
  // the DJ's corner (works for the Architect): a little turntable on the deck, spins while he tunes a room
  { const DJ = AD.dj || {}, tx = Math.floor(w * .5) + g.port.r + 10, ty = my - 7; if (tx + 16 < g.quest.x){ px(c, tx - 1, ty - 1, 16, 8, INK); px(c, tx, ty, 14, 6, '#2a2440'); disc(c, tx + 5, ty + 2, 3, '#0a0812');
    const a = t * (DJ.busy ? 9 : 2); px(c, Math.round(tx + 5 + Math.cos(a) * 2), Math.round(ty + 2 + Math.sin(a) * 2), 1, 1, '#ff5fb8'); px(c, tx + 10, ty + 1, 3, 1, DJ.busy && Math.floor(t * 4) % 2 ? '#7cf0a0' : '#5a5478');
    if (DJ.busy) glowAt(c, tx + 7, ty, 14, '#ff5fb8', .12); } }
  { const m = glMuteBox(g); if (m){ const mu = bwMuted(); px(c, m.x - 1, m.y - 1, m.w + 2, m.h + 2, INK); px(c, m.x, m.y, m.w, m.h, HOVER_MUTE ? '#3a3260' : '#241e3c');   // speaker icon + state; click = mute / unmute
    px(c, m.x + 2, m.y + 3, 2, 3, '#e8dcc0'); px(c, m.x + 4, m.y + 2, 1, 5, '#e8dcc0'); px(c, m.x + 5, m.y + 1, 1, 7, '#e8dcc0');
    if (mu){ line(c, m.x + 8, m.y + 2, m.x + 12, m.y + 6, '#ff5a6a'); line(c, m.x + 12, m.y + 2, m.x + 8, m.y + 6, '#ff5a6a'); } else { px(c, m.x + 8, m.y + 3, 1, 3, '#7cf0a0'); px(c, m.x + 10, m.y + 2, 1, 5, '#7cf0a0'); }
    text(c, mu ? 'MUTED' : 'SOUND ON', m.x + 15, m.y + 2, mu ? '#ff9aa6' : '#7cf0a0', 'left'); } }
  { const DJ = AD.dj || {}, dl = (DJ.log || []).filter(x => x.ok).slice(-1)[0], showDj = DJ.busy || (dl && Date.now() / 1000 - dl.ts < 1800 && Math.floor(t / 6) % 2);
    const now = showDj ? (DJ.busy ? 'DJ: TUNING ' + String(DJ.next || '').toUpperCase() + ' MUSIC' : 'DJ TUNED ' + String(dl.room).toUpperCase() + ': ' + dl.note) : AD.now ? ('NOW BUILDING: ' + AD.now) : AD.busy ? 'NOW: DRAWING NEW UPGRADES' : glBusyN() ? 'NOW: BUILDER RUNNING' : (AD.last_msg && /^Claude Lab/.test(AD.last_msg) ? AD.last_msg : AD.last_msg && /skipped/.test(AD.last_msg) ? 'NOTHING NEW: SKIPPED THIS ROUND' : 'NEXT ROUND WITHIN THE HOUR');
    let L0 = 6; try { const b = $('ledgerBtn').getBoundingClientRect(), m = $('mapc').getBoundingClientRect(); if (b.width && b.bottom > m.bottom - 9 * G.S * 2) L0 = Math.max(6, Math.ceil((b.right - m.left) / G.S) + 4); } catch(e){}   // start the ticker right of the INBOX button
    px(c, 0, g.h - 9, g.w, 9, '#07060c'); text(c, fit(now.toUpperCase(), g.w - 64 - L0), L0, g.h - 7, wk && Math.floor(t * 3) % 2 ? '#ffe08a' : '#cfe8ff', 'left', null); text(c, 'SHIPPED ' + shipped, g.w - 6, g.h - 7, '#7cf0a0', 'right', null); }
}
function glOpenProposals(){ const b=BOTS.find(x=>x.kind==='builder'); if(b){ setSide(true); select(b.name); } else toast('No Builder machine in bots.json'); }
// The Architect's desk is the approval station; opening it shows the Builder's live proposal queue/history.
// ---- QUEST BOARD: live bounties made from the real stations; click one to dispatch the crew (restart the station)
const GLQ = {rows: [], done: 0, flash: 0, msg: ''};
try { GLQ.done = +(localStorage.getItem('bugworks.guild.done') || 0) || 0; } catch(e){}
const GL_RANKS = [['RECRUIT',0],['APPRENTICE',3],['JOURNEYMAN',8],['FOREMAN',15],['MASTER',30],['GRANDMASTER',60]];
function glRank(){ let b = 0; try { b = (BUILD.history || []).filter(x => x.status === 'done').length; } catch(e){} const xp = GLQ.done * 3 + b; let i = 0; GL_RANKS.forEach((r, k) => { if (xp >= r[1]) i = k; }); const nx = GL_RANKS[i + 1]; return {name: GL_RANKS[i][0], xp, next: nx ? nx[1] : null, base: GL_RANKS[i][1]}; }
function glQuests(){ const q = [];
  (BOTS || []).forEach(b => { if (b.kind === 'builder') return; if (b.state === 'dead') q.push({t:'RESCUE ' + b.label, col:'#ff5a6a', bot:b.name}); else if (b.state === 'alert') q.push({t:'CHECK ' + b.label, col:'#ffb627', bot:b.name}); });
  const A = HB && HB.data && HB.data.architect, n = A ? (A.ideas != null ? A.ideas : (A.proposals || []).filter(p => p.status === 'pending').length) : 0;
  if (n) q.push({t:'REVIEW ' + n + (n > 1 ? ' IDEAS' : ' IDEA'), col:'#7fb2ff', prop:true});
  return q.slice(0, 3); }
if($('mapc')) $('mapc').addEventListener('click',e=>{ if(VIEW!==GLV)return; const r=$('mapc').getBoundingClientRect(),x=(e.clientX-r.left)/G.S,y=(e.clientY-r.top)/G.S,g=glGeom();
  { const m = glMuteBox(g); if (m && inR(m,x,y)){ const nm = !bwMuted(); bwSetMuted(nm); if (!nm) SFX.click(); toast(nm ? 'Bug City muted' : 'Sound on'); return; } }
  const row = GLQ.rows.find(rr => inR(rr,x,y)); if (row){ SFX.click(); const q = row.q; if (q.prop) return glOpenProposals();
    api('/api/bots/'+encodeURIComponent(q.bot)+'/restart', {}).then(() => { GLQ.done++; try { localStorage.setItem('bugworks.guild.done', GLQ.done); } catch(e){} GLQ.msg = 'CREW DISPATCHED +3 XP'; GLQ.flash = 2.5; toast('Crew dispatched to ' + q.bot); }).catch(() => toast('Dispatch failed')); return; }
  if(inR({x:g.desk.x-3,y:g.desk.y-3,w:g.desk.w+6,h:g.desk.h+10},x,y)){ SFX.click(); glOpenProposals(); return; }
  if(inR({x:g.bay.x-6,y:g.floor-48,w:g.bay.w+8,h:50},x,y)){ SFX.click(); glCrewCard(); } });
$('mapc') && $('mapc').addEventListener('mousemove',e=>{ if(VIEW!==GLV)return; const r=$('mapc').getBoundingClientRect(); { const m = glMuteBox(glGeom()); HOVER_MUTE = !!(m && inR(m,(e.clientX-r.left)/G.S,(e.clientY-r.top)/G.S)); if (HOVER_MUTE) $('mapc').style.cursor='pointer'; } if (GLQ.rows.some(rr=>inR(rr,(e.clientX-r.left)/G.S,(e.clientY-r.top)/G.S))) $('mapc').style.cursor='pointer'; });
