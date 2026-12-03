// ================================================================ basics
function glIs(v){ return typeof GLV !== 'undefined' && v === GLV; }   // Guild Hall view check; safe even if guild.js is missing (shared by city.js / music.js)
let BOTS = [], SEL = null, VER = null, ACTS = [], THINKING = false;
const TERMS = {}, TARGETS = new Set();
let prevState = {}, prevRun = {};
const $ = id => document.getElementById(id);
const api = (path, body) => fetch(path, {method: body === undefined ? 'GET' : 'POST',
  headers: {'Content-Type': 'application/json'}, body: body === undefined ? undefined : JSON.stringify(body)}).then(r => r.json());
function toast(msg){ const t=$('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove('show'),2600); }
function ago(s){ if(s==null) return '—'; if(s<60) return s+'s'; if(s<3600) return Math.floor(s/60)+'m'; return Math.floor(s/3600)+'h'+String(Math.floor(s%3600/60)).padStart(2,'0'); }
function esc(s){ return String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function hms(ts){ return new Date(ts*1000).toLocaleTimeString([], {hour12:false}); }
const ERR_RE = /\b(error|exception|traceback|failed|rejected|fatal|refused)\b/i;
// ---- the Architect's eyes: page errors and simple local click counters (counts only, never what you typed)
const CLK = {n: {}, dirty: false, errs: 0};
try { CLK.n = JSON.parse(localStorage.getItem('bugworks.clicks') || '{}') || {}; } catch(e){}
function clkKey(el){ const id = el.id || (el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : '') || el.tagName.toLowerCase();
  return (id + (el.id ? '' : ':' + (el.textContent || '').trim().slice(0, 14))).replace(/[^\w.:# -]/g, '').slice(0, 40); }
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('button, a, [role=button], .hbjob'); if (!el) return;
  const k = clkKey(el); if (!k) return; CLK.n[k] = (CLK.n[k] || 0) + 1; CLK.dirty = true; }, true);
setTimeout(() => { document.querySelectorAll('button[id]').forEach(b => { const k = clkKey(b); if (k && !(k in CLK.n)) CLK.n[k] = 0; }); CLK.dirty = true; }, 4000);   // so never-clicked buttons show up as 0
setInterval(() => { if (!CLK.dirty) return; CLK.dirty = false; try { localStorage.setItem('bugworks.clicks', JSON.stringify(CLK.n)); } catch(e){}
  fetch('/api/client-clicks', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({counts: CLK.n})}).catch(() => {}); }, 60000);
function clkReport(msg, src, line, stack){ if (CLK.errs++ >= 8) return;
  fetch('/api/client-errors', {method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({msg: String(msg).slice(0, 200), src: String(src || '').replace(/^https?:\/\/[^/]+/, '').slice(0, 80), line: line | 0, stack: String(stack || '').slice(0, 300)})}).catch(() => {}); }
window.addEventListener('error', e => clkReport(e.message, e.filename, e.lineno, e.error && e.error.stack));
window.addEventListener('unhandledrejection', e => clkReport('promise: ' + ((e.reason && e.reason.message) || e.reason), '', 0, e.reason && e.reason.stack));
function stateOf(b){ return b.state; }

// ================================================================ PIXEL WORLD
// Original chunky pixel art: everything is drawn at low resolution (1 unit = 1 art pixel) with 1px ink outlines,
// then scaled up by a whole number so pixels stay crisp. Dance-floor tiles light up under machines that are working.
const INK = '#0d0a12';
const MEMO = new Map();
function hexrgb(hex){ const n=parseInt(hex.slice(1),16); return [n>>16, n>>8&255, n&255]; }
function rgba(hex, a){ const [r,g,b]=hexrgb(hex); return `rgba(${r},${g},${b},${a})`; }
function shade(hex, f){ const k = hex+'|'+f; let v = MEMO.get(k); if (v) return v; let [r,g,b]=hexrgb(hex); const m=f<0?0:255, a=Math.abs(f);
  r=Math.round(r+(m-r)*a); g=Math.round(g+(m-g)*a); b=Math.round(b+(m-b)*a); v='#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1); if (MEMO.size > 6000) MEMO.clear(); MEMO.set(k,v); return v; }
function rng(seed){ let a = seed>>>0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function px(c,x,y,w,h,col){ c.fillStyle=col; c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
function box(c,x,y,w,h,base){ x=Math.round(x); y=Math.round(y); px(c,x,y,w,h,INK); px(c,x+1,y+1,w-2,h-2,base); px(c,x+1,y+1,w-2,1,shade(base,.32)); px(c,x+1,y+2,1,h-4,shade(base,.14));
  px(c,x+w-2,y+2,1,h-3,shade(base,-.22)); px(c,x+1,y+h-2,w-2,1,shade(base,-.4)); }
function disc(c,cx,cy,r,col){ c.fillStyle=col; for (let y=-r;y<=r;y++){ const w=Math.floor(Math.sqrt(Math.max(0,r*r-y*y+r*.7))); c.fillRect(Math.round(cx-w),Math.round(cy+y),2*w+1,1); } }
function line(c,x0,y0,x1,y1,col){ x0=Math.round(x0); y0=Math.round(y0); x1=Math.round(x1); y1=Math.round(y1); c.fillStyle=col;
  const dx=Math.abs(x1-x0), dy=-Math.abs(y1-y0), sx=x0<x1?1:-1, sy=y0<y1?1:-1; let e=dx+dy;
  for (let i=0;i<200;i++){ c.fillRect(x0,y0,1,1); if (x0===x1 && y0===y1) break; const e2=2*e; if (e2>=dy){ e+=dy; x0+=sx; } if (e2<=dx){ e+=dx; y0+=sy; } } }
function glowAt(c,x,y,r,col,a){ c.save(); c.globalCompositeOperation='lighter'; const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,rgba(col,a)); g.addColorStop(1,rgba(col,0)); c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r); c.restore(); }

// ---- 3x5 pixel font, outlined
const GL = {A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',
H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',
P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',
X:'101101010101101',Y:'101101010010010',Z:'111001010100111','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110',
'4':'101101111001001','5':'111100110001110','6':'011100110101010','7':'111001010010010','8':'010101010101010','9':'010101011001110','.':'000000000000010',
',':'000000000010100',':':'000010000010000','-':'000000111000000','+':'000010111010000','/':'001001010100100','!':'010010010000010','?':'110001010000010',
"'":'010010000000000','"':'101101000000000','(':'001010010010001',')':'100010010010100','%':'101001010100101','#':'101111101111101','_':'000000000000111',
'=':'000111000111000','>':'100010001010100','<':'001010100010001','[':'011010010010011',']':'110010010010110','*':'000101010101000','&':'010101010101011',
'·':'000000010000000','@':'010101111100011','$':'011110010011110','~':'000011110000000','…':'000000000000101','|':'010010010010010','^':'010101000000000'};
const TXC = new Map();
function textImg(s, col, out){ const key = s+'|'+col+'|'+out; let c = TXC.get(key); if (c) return c; if (TXC.size > 900) TXC.clear();
  c = document.createElement('canvas'); c.width = s.length*4+2; c.height = 7; const x = c.getContext('2d'), pts = [];
  [...s].forEach((ch,i) => { const g = GL[ch] || (ch === ' ' ? null : GL['?']); if (!g) return; for (let k=0;k<15;k++) if (g[k]==='1') pts.push([1+i*4+k%3, 1+Math.floor(k/3)]); });
  if (out){ x.fillStyle = out; for (const [a,b] of pts) x.fillRect(a-1,b-1,3,3); }
  x.fillStyle = col; for (const [a,b] of pts) x.fillRect(a,b,1,1); TXC.set(key, c); return c; }
// English-only pixel font: Chinese / Japanese / Korean characters are dropped (no more "????"), full-width punctuation becomes ASCII
const ASC_MAP = {'【': '[', '】': ']', '（': '(', '）': ')', '，': ',', '。': '.', '：': ':', '；': ';', '！': '!', '？': '?', '、': ',', '《': '"', '》': '"', '“': '"', '”': '"', '‘': "'", '’': "'", '—': '-', '–': '-', '％': '%', '＋': '+', '－': '-', '／': '/'};
function asc(s){ s = String(s); if (!/[^\x00-\x7f·…]/.test(s)) return s;
  return s.replace(/[【】（），。：；！？、《》“”‘’—–％＋－／]/g, ch => ASC_MAP[ch]).replace(/[\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF\u3000-\u303F]+/g, ' ').replace(/ {2,}/g, ' ').replace(/\( *\)|\[ *\]/g, '').replace(/^[\s:;,.]+|[\s:;,]+$/g, ''); }
function tw(s){ return Math.max(0, asc(s).length*4-1); }
function text(c, s, x, y, col, align, out){ s = asc(s).toUpperCase(); const im = textImg(s, col, out === undefined ? INK : out);
  const dx = align === 'center' ? x - Math.floor(tw(s)/2) : align === 'right' ? x - tw(s) : x; c.drawImage(im, Math.round(dx)-1, Math.round(y)-1); }
function fit(s, maxw){ s = asc(s).toUpperCase().replace(/\s+/g,' ').trim(); const n = Math.max(1, Math.floor((maxw+1)/4)); return s.length <= n ? s : n > 4 ? s.slice(0, n-3) + '...' : s.slice(0, n); }
// ---- crisp canvases: backing store = art size x an INTEGER number of device pixels per art pixel; CSS size = backing / DPR exactly (no CSS scaling, no smoothing)
const dprNow = () => Math.max(1, window.devicePixelRatio || 1);
function devScale(css){ return Math.max(1, Math.round(css * dprNow())); }   // wanted CSS px per art px -> whole device px per art px
function crispCanvas(cv, aw, ah, sd){ const w = Math.round(aw * sd), h = Math.round(ah * sd), d = dprNow(); if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h;
  cv.style.width = (w / d) + 'px'; cv.style.height = (h / d) + 'px'; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; return x; }

// ---- sprites
const SPC = new Map();
function sprImg(key, rows, pal){ let c = SPC.get(key); if (c) return c; if (SPC.size > 2000) SPC.clear();
  c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const x = c.getContext('2d');
  rows.forEach((r,yy) => { for (let xx=0; xx<r.length; xx++){ const ch = r[xx]; if (ch === '.' || !pal[ch]) continue; x.fillStyle = pal[ch]; x.fillRect(xx,yy,1,1); } }); SPC.set(key, c); return c; }
function rot(rows, q){ let r = rows; for (let i=0;i<q;i++){ const h = r.length, w = r[0].length, o = []; for (let x=0;x<w;x++){ let s=''; for (let y=h-1;y>=0;y--) s += r[y][x]; o.push(s); } r = o; } return r; }
function setPx(rows, pts, ch){ const a = rows.map(r => r.split('')); for (const [x,y] of pts) if (a[y] && a[y][x] === '.') a[y][x] = ch; return a.map(r => r.join('')); }
