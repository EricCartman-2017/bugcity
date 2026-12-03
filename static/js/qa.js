// ---- VISUAL QA: the page checks its own screen. Every 2 min and after each view change it records the box of every text item drawn on the
// canvas for ONE frame (text() is wrapped while recording), measures the HTML HUD, and POSTs plain geometry findings to /api/client-qa.
// The Architect (server.py) reads them and proposes small fixes. Nothing here changes what is drawn.
const QA = {on: false, want: false, boxes: [], lastView: null, lastSig: '', lastPost: 0, timer: 0};
const QA_RAW = /__|\bUNDEFINED\b|\bNAN\b|\[OBJECT|\bINFINITY\b/;
(function qaHook(){
  const base = text;
  text = function(c, s, x, y, col, align, out){
    if (QA.on){ try { const str = String(s).toUpperCase(), w = tw(str), m = c.getTransform ? c.getTransform() : null, ox = m && m.a === 1 ? m.e : 0, oy = m && m.d === 1 ? m.f : 0,
      dx = align === 'center' ? x - Math.floor(w/2) : align === 'right' ? x - w : x; if (str.trim() && c.canvas === $('mapc')) QA.boxes.push({s: str, x: Math.round(dx) + ox, y: Math.round(y) + oy, w, h: 5}); } catch(e){} }
    return base.apply(this, arguments); };
})();
const qaHit = (a, b, m) => a.x < b.x + b.w - (m || 0) && b.x < a.x + a.w - (m || 0) && a.y < b.y + b.h - (m || 0) && b.y < a.y + a.h - (m || 0);
const qaIn = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const qaView = () => VIEW === 'city' ? 'city' : VIEW === GLV ? 'guild hall' : String(VIEW).toLowerCase().slice(0, 24);
function qaScreen(r){ const cr = $('mapc').getBoundingClientRect(); return {x: cr.left + r.x*G.S, y: cr.top + r.y*G.S, w: r.w*G.S, h: r.h*G.S}; }
function qaRect(el){ if (!el) return null; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (!r.width || !r.height || cs.display === 'none' || cs.visibility === 'hidden') return null; return {x: r.left, y: r.top, w: r.width, h: r.height}; }
function qaAnalyze(){
  const F = [], add = (kind, txt) => { if (F.length < 30) F.push({kind, text: String(txt).slice(0, 190)}); }, W = G.W, H = G.H, now = Date.now();
  const seen = new Set(), bx = QA.boxes.filter(b => { const k = b.s + '@' + b.x + ',' + b.y; if (seen.has(k)) return false; seen.add(k); return true; });
  const at = b => ' at ' + b.x + ',' + b.y;
  // raw internal ids / broken values drawn as labels
  for (const b of bx) if (QA_RAW.test(b.s)) add('raw_id', 'label "' + b.s + '"' + at(b) + ' shows a raw internal id or broken value');
  // text clipped off the canvas
  for (const b of bx) if (b.s.length > 1 && (b.x < 0 || b.y < 0 || b.x + b.w > W || b.y + b.h > H)) add('clipped', 'text "' + b.s + '"' + at(b) + ' runs off-screen (canvas ' + W + 'x' + H + ')');
  // text overlapping other text (different strings only; touching edges are fine)
  let ov = 0; for (let i = 0; i < bx.length && ov < 8; i++) for (let j = i + 1; j < bx.length && ov < 8; j++){ const a = bx[i], b = bx[j]; if (a.s === b.s || a.s.length < 2 || b.s.length < 2) continue;
    if (qaHit(a, b, 1) && !(a.s.includes(b.s) || b.s.includes(a.s))){ ov++; add('text_overlap', '"' + a.s + '"' + at(a) + ' overlaps "' + b.s + '"' + at(b)); } }
  // construction / status signs: must not cover names, counts, doors or the building facade
  const sg = (typeof CON_SIGNS !== 'undefined' ? CON_SIGNS : []);
  for (const q of sg){ const R = {x: q.x, y: q.y, w: q.w, h: q.h};
    for (const b of bx){ if (qaIn(b, R) || !qaHit(b, R, 0)) continue; add('sign_covers', 'status sign "' + String(q.info).slice(0, 50) + '"' + at(q) + ' covers text "' + b.s + '"' + at(b)); }
    if (VIEW === 'city') for (const B of (G.blds || [])){ const body = {x: B.bx, y: B.by, w: B.bw, h: B.bh}, door = {x: B.door.x - 5, y: B.door.y - 11, w: 10, h: 11};
      if (qaHit(R, door, 0)) add('sign_covers', 'status sign' + at(q) + ' covers the door of "' + zoneTitle(B.z) + '"');
      const ix = Math.max(0, Math.min(R.x + R.w, body.x + body.w) - Math.max(R.x, body.x)), iy = Math.max(0, Math.min(R.y + R.h, body.y + body.h) - Math.max(R.y, body.y));
      if (ix*iy > .3*R.w*R.h) add('sign_covers', 'status sign' + at(q) + ' sits on the facade of "' + zoneTitle(B.z) + '"'); } }
  // stale ROLLED BACK signs
  for (const s of (CON.sites || [])) if (s.state === 'fail' && s.tf && now - s.tf > 30*60000) add('stale_sign', 'ROLLED BACK sign is ' + Math.round((now - s.tf)/60000) + ' min old (should expire after 10)');
  // empty buildings / rooms
  if (VIEW === 'city') for (const z of (G.zones || [])){ if (z.hubz || z.guildz || z.hivez || z.sky || z.skyz || z.g === SKYV) continue; if (!z.bots || !z.bots.length) add('empty_building', 'building "' + zoneTitle(z) + '" has 0 stations'); }
  else if (G.zones && !(G.rooms || []).length && G.zones.some(z => z.g === VIEW && !z.hubz && !z.guildz && !z.hivez && !z.skyz && z.g !== SKYV)) add('empty_building', 'view "' + qaView() + '" has 0 rooms');
  // HTML HUD: header buttons, construction badge, update banner, side + Hub panels
  const hd = document.querySelector('header'), hr = qaRect(hd), parts = [];
  if (hd && hr) for (const el of hd.children){ const r = qaRect(el); if (!r) continue; parts.push([el.id || el.tagName, r]); if (r.x + r.w > hr.x + hr.w + 1) add('hud_clipped', 'header item #' + (el.id || el.tagName) + ' is cut off at the right edge (' + Math.round(r.x + r.w - hr.x - hr.w) + 'px)'); }
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (qaHit(parts[i][1], parts[j][1], 2)) add('hud_overlap', 'header items #' + parts[i][0] + ' and #' + parts[j][0] + ' overlap');
  const hud = [['update banner', qaRect($('ubanner')), $('ubanner') && $('ubanner').classList.contains('on')], ['Hub panel', qaRect($('hbp')), true]].filter(h => h[1] && h[2]);
  for (const [nm, r] of hud){ for (const [id, r2] of parts) if (qaHit(r, r2, 2)) add('hud_overlap', nm + ' covers header item #' + id);
    for (const b of bx){ const s = qaScreen(b); if (b.s.length > 1 && qaHit(s, r, 2)) add('hud_covers_text', nm + ' covers canvas text "' + b.s + '"' + at(b)); } }
  const sd = qaRect($('side')); if (sd && sd.x + sd.w > innerWidth + 1) add('hud_clipped', 'side panel runs off the right edge');
  return F;
}
function qaRun(){
  if (document.hidden || !G.ready || typeof draw !== 'function') return;
  QA.want = true; clearTimeout(QA.timer); QA.timer = setTimeout(() => { QA.want = false; }, 1500);   // the wrapped draw() takes the next frame
}
function qaDone(){
  const f = qaAnalyze(), view = qaView(), sig = view + JSON.stringify(f), now = Date.now();
  if (sig === QA.lastSig && now - QA.lastPost < 10*60000) return;   // same result: re-send only every 10 min so it stays "fresh" on the server
  QA.lastSig = sig; QA.lastPost = now; api('/api/client-qa', {view, findings: f}).catch(() => {});
}
(function qaHook(){   // main.js defines draw(); wrap it once it exists
  if (typeof draw !== 'function') return setTimeout(qaHook, 300);
  const base = draw;
  draw = function(t){
    if (!QA.want) return base.apply(this, arguments);
    QA.want = false; QA.on = true; QA.boxes = [];
    try { base.apply(this, arguments); } finally { QA.on = false; }
    try { qaDone(); } catch(e){}
  };
  setInterval(qaRun, 2*60000);
  setInterval(() => { if (VIEW !== QA.lastView){ QA.lastView = VIEW; clearTimeout(QA.vt); QA.vt = setTimeout(qaRun, 900); } }, 400);
})();
