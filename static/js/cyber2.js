// ================================================================ BUGCITY NOIR: rain, smog and one giant hologram (city view only, visual only).
// Replaces the pass-2 "grimy filler" (too noisy). Mood over clutter: dark megastructures fading into orange smog, teal sky,
// sweeping searchlights, constant rain, flare stacks that burst fire, and LUMA, an original moth-winged hologram idol
// that towers over the bottom-right plot, sways, flaps its wings and glitches. Toggle with localStorage cityFx (cyOn()).
const BR = {grade: null, gk: '', holo: null, gl: {next: 4, until: 0, seed: 1}, flares: [], beams: [0.2, 0.7]};

// ---- static (baked once per layout, in place of cyCity): megastructure + low sprawl silhouettes
function brStatic(c, r){ if (!G.blds || !G.blds.length) return; const W = G.W, H = G.H, hv = G.blds.find(B => B.theme === 'hive'), base = hv ? hv.base + 18 : H - 60;
  BR.flares = [];
  BR.arc = null;   // (the stepped arcology + flare stacks were removed: read as a cake)
  // low sprawl along the bottom, either side of the park: dark roofs, sparse lights
  for (const [a, b] of [[0, 118], [200, W]]) for (let x = a; x < b;){ const w = 6 + Math.floor(r() * 12), h = 8 + Math.floor(r() * 26), y = H - h;
    px(c, x, y, w, h, r() < .5 ? '#0b0910' : '#0e0b14'); px(c, x, y, w, 1, '#1c1724'); if (r() < .6) px(c, x + 1 + Math.floor(r() * (w - 2)), y + 3 + Math.floor(r() * (h - 4)), 1, 1, cyPick(r, ['#ffb35a', '#7fe0ff', '#ff6bd6', '#ffb35a'])); x += w + (r() < .2 ? 1 : 0); }
}
const BR_HX = () => Math.min(G.W - 34, (G.blds.find(B => B.theme === 'guild') || {lx: G.W - 100, lw: 92}).lx + 66);
const BR_HY = () => { const hv = G.blds.find(B => B.theme === 'hive'); return hv ? hv.base + 14 : G.H - 66; };

// ---- ground layer (drawn over the baked city, under labels and bugs): flares + the hologram
function brUnder(c, t){ if (VIEW !== 'city' || !G.blds || !cyOn()) return;
  for (const f of BR.flares){ const k = ((t + f.ph) % 9) / 1.4; if (k > 1) { if (Math.floor(t * 3 + f.ph) % 2) px(c, f.x, f.y, 1, 1, '#ff9a3a'); continue; }   // pilot flame, then a burst every 9 s
    const h = Math.round(Math.sin(k * Math.PI) * 18), w = 2 + Math.round(Math.sin(k * Math.PI) * 3);
    glowAt(c, f.x, f.y - h / 2, 10 + h * 1.4, '#ff7a1a', .22 + .25 * Math.sin(k * Math.PI));
    for (let y = 0; y < h; y++){ const ww = Math.max(1, Math.round(w * (1 - y / h))); px(c, f.x - (ww >> 1) + Math.round(Math.sin(t * 20 + y) * .6), f.y - y, ww, 1, y < h * .3 ? '#fff1a8' : y < h * .65 ? '#ffb627' : '#ff5a1a'); } }
  brHolo(c, t); }

// LUMA, the moth-lady hologram: an original insect idol (feathery antennae, big glossy eyes, fluffy collar, iridescent
// wings, two slender arms + a small folded pair, segmented flowing gown). Slow, graceful dance on a loop of poses.
const LUMA_P = [   // [Lelbow, Lhand, Relbow, Rhand] (local px), lean, head tilt, wing openness
  {a: [[35, 56], [36, 70], [55, 56], [54, 70]], lean: 0, tilt: 0, wing: .5},       // sway
  {a: [[34, 54], [31, 66], [58, 30], [53, 12]], lean: 2, tilt: -.12, wing: .78},   // right arm sweeps up
  {a: [[37, 22], [44, 7], [53, 22], [46, 7]], lean: 0, tilt: .06, wing: 1},        // both arms up, wings wide
  {a: [[32, 30], [37, 11], [56, 54], [59, 66]], lean: -2, tilt: .12, wing: .7},    // turn the other way
  {a: [[38, 50], [44, 49], [60, 46], [76, 55]], lean: 3, tilt: .22, wing: .38}];   // leans out and reaches over the city
const LUMA_SEQ = [0, 1, 2, 3, 0, 4], LUMA_DT = 2.6;
function brPose(t){ const n = LUMA_SEQ.length, u = (t / LUMA_DT) % n, i = Math.floor(u), f = u - i, s = f < .35 ? 0 : (f - .35) / .65, k = s * s * (3 - 2 * s);   // hold, then ease into the next
  const A = LUMA_P[LUMA_SEQ[i]], B = LUMA_P[LUMA_SEQ[(i + 1) % n]], L = (a, b) => a + (b - a) * k;
  return {a: A.a.map((p, j) => [L(p[0], B.a[j][0]), L(p[1], B.a[j][1])]), lean: L(A.lean, B.lean), tilt: L(A.tilt, B.tilt), wing: L(A.wing, B.wing)}; }
// her wardrobe: she changes look every ~18 s (with a glitch), like a hologram ad cycling outfits
const LUMA_LOOKS = [
  {n: 'GALA', g: ['#ffd1f4', '#e08cff', '#ff6fc8', '#9a7bff'], wing: ['rgba(255,170,230,.8)', 'rgba(200,140,255,.7)', 'rgba(255,215,130,.6)'], spot: '#ffd36a', wsc: 1, garment: 'gown', gc: '#e86fd8', hair: 'long', hc: '#ffb8ec', ant: 'feather'},
  {n: 'STREET', g: ['#c8f6ff', '#7fe0ff', '#4fb8ff', '#3a6aff'], wing: ['rgba(120,240,255,.75)', 'rgba(80,170,255,.6)', 'rgba(150,255,220,.5)'], spot: '#e8fdff', wsc: .55, garment: 'jacket', gc: '#19e6ff', pc: '#2a2a5a', hair: 'bob', hc: '#ff5ad0', ant: 'curl'},
  {n: 'NIGHT', g: ['#ffd0c8', '#ff6a6a', '#c0304a', '#5a1a3a'], wing: ['rgba(255,70,90,.8)', 'rgba(60,10,40,.85)', 'rgba(255,140,90,.6)'], spot: '#ffe08a', wsc: 1.15, garment: 'cape', gc: '#e8304a', pc: '#1a1020', hair: 'bun', hc: '#2a1030', ant: 'orb'},
  {n: 'DANCER', g: ['#ffffff', '#e8f4ff', '#bfe4ff', '#9fd0ff'], wing: ['rgba(190,235,255,.8)', 'rgba(220,240,255,.6)', 'rgba(255,220,250,.5)'], spot: '#ff9ee8', wsc: .9, garment: 'tutu', gc: '#ffffff', pc: '#d8ecff', hair: 'long', hc: '#d8c0ff', ant: 'feather'}];
const LUMA_LOOK_DT = 18;
function brFig(t){ const Wd = 92, Hd = 160; let cv = BR.holo; if (!cv || cv.width !== Wd){ cv = BR.holo = document.createElement('canvas'); cv.width = Wd; cv.height = Hd; }
  const li = Math.floor(t / LUMA_LOOK_DT) % LUMA_LOOKS.length, LK = LUMA_LOOKS[li]; if (BR.look !== li){ if (BR.look != null){ BR.gl.until = t + .45; BR.gl.seed = Math.floor(Math.random() * 1e6); } BR.look = li; }
  const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.shadowBlur = 0; x.clearRect(0, 0, Wd, Hd); x.lineCap = 'round'; x.lineJoin = 'round';
  const P = brPose(t), sw = Math.sin(t * .9) * 1.5, lean = P.lean + sw, X = v => v, U = v => v + lean, hx = U(45), hy = 24 + Math.abs(P.tilt) * 4, wo = P.wing * LK.wsc * (.85 + .15 * Math.sin(t * 2.2)), kn = Math.sin(t * 1.1) * 4;
  const G_ = x.createLinearGradient(0, 0, 0, Hd); LK.g.forEach((col, i) => G_.addColorStop(i / 3, col));
  const W_ = x.createLinearGradient(0, 10, 0, 110); W_.addColorStop(0, LK.wing[0]); W_.addColorStop(.5, LK.wing[1]); W_.addColorStop(1, LK.wing[2]);
  x.shadowColor = LK.g[1]; x.shadowBlur = 4;
  // cape behind everything
  if (LK.garment === 'cape'){ x.globalAlpha = .9; x.fillStyle = LK.gc; x.beginPath(); x.moveTo(U(38), 38); x.lineTo(U(52), 38); x.quadraticCurveTo(X(66) + Math.sin(t * 1.3) * 4, 100, X(62) + Math.sin(t * 1.6) * 5, Hd - 8); x.lineTo(X(28) + Math.sin(t * 1.4) * 4, Hd - 8); x.quadraticCurveTo(X(24), 100, U(38), 38); x.fill(); }
  // wings
  for (const s of [-1, 1]){ const bx = U(45 + s * 2), by = 44, up = [[bx, by], [bx + s * 40 * wo, by - 30 - 6 * wo], [bx + s * 44 * wo, by - 8], [bx + s * 30 * wo, by + 16]], lo = [[bx, by + 8], [bx + s * 30 * wo, by + 26], [bx + s * 26 * wo, by + 50], [bx + s * 8, by + 40]];
    for (const pts of [up, lo]){ x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); x.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]); x.closePath(); x.globalAlpha = 1; x.fillStyle = W_; x.fill(); x.globalAlpha = .9; x.strokeStyle = '#ffffff'; x.lineWidth = 1; x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = LK.spot; x.beginPath(); x.arc(bx + s * 28 * wo, by - 12, 3.4 * Math.max(.6, wo), 0, 7); x.fill(); x.fillStyle = '#2a1040'; x.beginPath(); x.arc(bx + s * 28 * wo, by - 12, 1.6 * Math.max(.6, wo), 0, 7); x.fill(); }
  // legs (visible for jacket / cape / tutu)
  if (LK.garment !== 'gown'){ x.globalAlpha = 1; x.strokeStyle = LK.garment === 'tutu' ? '#e8f4ff' : LK.pc; x.lineWidth = 3.2;
    x.beginPath(); x.moveTo(X(42) + lean * .5, 68); x.lineTo(X(40) - kn * .3, 106); x.lineTo(X(41), Hd - 6); x.moveTo(X(48) + lean * .5, 68); x.lineTo(X(52) + kn, 106); x.lineTo(X(50), Hd - 6); x.stroke();
    x.fillStyle = LK.g[2]; x.fillRect(X(39), Hd - 7, 5, 2); x.fillRect(X(48), Hd - 7, 5, 2); }
  // gown / tutu
  x.globalAlpha = 1; x.fillStyle = LK.garment === 'gown' ? G_ : LK.gc;
  if (LK.garment === 'gown'){ x.beginPath(); x.moveTo(U(39), 56);
    for (let y = 56; y <= Hd - 6; y += 6){ const w = 6 + (y - 56) * .17 + Math.sin(t * 1.6 + y * .08) * 1.3; x.lineTo(X(45) + lean * (1 - (y - 56) / 100) - w, y); }
    for (let k = 0; k <= 8; k++){ const xx = X(45) - 6 - (Hd - 62) * .17 + k * ((12 + (Hd - 62) * .34) / 8); x.lineTo(xx, Hd - 6 + Math.sin(t * 2 + k) * 2.5); }
    for (let y = Hd - 6; y >= 56; y -= 6){ const w = 6 + (y - 56) * .17 + Math.sin(t * 1.6 + y * .08 + 1) * 1.3; x.lineTo(X(45) + lean * (1 - (y - 56) / 100) + w, y); }
    x.closePath(); x.fill(); x.globalAlpha = .5; x.strokeStyle = '#ffffff'; x.lineWidth = .7; for (let y = 64; y < Hd - 10; y += 8){ const w = 6 + (y - 56) * .17; x.beginPath(); x.moveTo(X(45) + lean * (1 - (y - 56) / 100) - w + 1, y); x.quadraticCurveTo(X(45), y + 2, X(45) + lean * (1 - (y - 56) / 100) + w - 1, y); x.stroke(); } }
  else if (LK.garment === 'tutu'){ x.beginPath(); x.ellipse(U(45), 64, 17, 5 + Math.sin(t * 3) * .8, 0, 0, 7); x.fill(); x.globalAlpha = .8; x.strokeStyle = '#d8ecff'; x.lineWidth = .8; for (let k = -15; k <= 15; k += 3){ x.beginPath(); x.moveTo(U(45) + k, 62); x.lineTo(U(45) + k * 1.1, 68); x.stroke(); } }
  // torso + collar
  x.globalAlpha = 1; x.fillStyle = G_; x.beginPath(); x.ellipse(U(45), 48, 6.5, 12, 0, 0, 7); x.fill();
  if (LK.garment === 'jacket'){ x.fillStyle = LK.gc; x.beginPath(); x.moveTo(U(37), 38); x.lineTo(U(53), 38); x.lineTo(U(52), 56); x.lineTo(U(38), 56); x.closePath(); x.fill(); x.fillStyle = '#0a2a3a'; x.fillRect(U(44), 40, 2, 15); }
  x.fillStyle = '#fff6fd'; for (let k = 0; k < 9; k++){ const a = Math.PI * (.95 + k * .14); x.beginPath(); x.arc(U(45) + Math.cos(a) * 7, 35 - Math.sin(a) * 2.5 + 3, 2.4, 0, 7); x.fill(); }
  // arms (thicker, readable), sleeves match the jacket
  const sh = [[U(38.5), 40], [U(51.5), 40]];
  for (let j = 0; j < 2; j++){ const e = [U(P.a[j * 2][0]), P.a[j * 2][1]], h = [U(P.a[j * 2 + 1][0]), P.a[j * 2 + 1][1]];
    x.strokeStyle = LK.garment === 'jacket' ? LK.gc : G_; x.lineWidth = 3.2; x.beginPath(); x.moveTo(sh[j][0], sh[j][1]); x.lineTo(e[0], e[1]); x.stroke(); x.strokeStyle = G_; x.lineWidth = 2.4; x.beginPath(); x.moveTo(e[0], e[1]); x.lineTo(h[0], h[1]); x.stroke();
    const ang = Math.atan2(h[1] - e[1], h[0] - e[0]); x.strokeStyle = '#ffffff'; x.lineWidth = .9; for (const d of [-.5, 0, .5]){ x.beginPath(); x.moveTo(h[0], h[1]); x.lineTo(h[0] + Math.cos(ang + d) * 3.8, h[1] + Math.sin(ang + d) * 3.8); x.stroke(); } }
  x.strokeStyle = LK.g[2]; x.lineWidth = 1.4; x.beginPath(); x.moveTo(U(41), 50); x.quadraticCurveTo(U(38), 55, U(44), 57); x.moveTo(U(49), 50); x.quadraticCurveTo(U(52), 55, U(46), 57); x.stroke();   // small folded pair
  // head, hair, eyes, antennae
  x.save(); x.translate(hx, hy); x.rotate(P.tilt);
  if (LK.hair === 'long'){ x.fillStyle = LK.hc; x.beginPath(); x.moveTo(-7, -4); for (let y = -4; y <= 30; y += 3) x.lineTo(-8 - Math.sin(t * 1.7 + y * .2) * 2.5 - y * .05, y); for (let y = 30; y >= -4; y -= 3) x.lineTo(8 + Math.sin(t * 1.7 + y * .2 + 1) * 2.5 + y * .05, y); x.closePath(); x.fill(); }
  x.fillStyle = G_; x.beginPath(); x.ellipse(0, 0, 6.4, 7.8, 0, 0, 7); x.fill();
  if (LK.hair === 'bob'){ x.fillStyle = LK.hc; x.beginPath(); x.ellipse(0, -2, 7.8, 7.4, 0, Math.PI, 0); x.fill(); x.fillRect(-7.8, -2, 3, 8); x.fillRect(4.8, -2, 3, 8); x.fillRect(-5, -7, 10, 3); }
  if (LK.hair === 'bun'){ x.fillStyle = LK.hc; x.beginPath(); x.ellipse(0, -3, 7, 6, 0, Math.PI, 0); x.fill(); x.beginPath(); x.arc(0, -10, 3.6, 0, 7); x.fill(); x.fillStyle = '#ffd36a'; x.fillRect(-1, -14, 2, 2); }
  if (LK.hair === 'long'){ x.fillStyle = LK.hc; x.beginPath(); x.ellipse(0, -3, 7, 5.5, 0, Math.PI, 0); x.fill(); }
  x.shadowBlur = 0; for (const s of [-1, 1]){ x.fillStyle = '#1e0a38'; x.beginPath(); x.ellipse(s * 3, 0, 2.5, 3.2, s * .25, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.fillRect(s * 3 - 1, -2, 1, 1); }
  if (LK.garment === 'jacket'){ x.fillStyle = 'rgba(25,230,255,.85)'; x.fillRect(-6, -1, 12, 2); }   // street look: a visor across the eyes
  x.strokeStyle = '#ffffff'; x.lineWidth = .7; x.beginPath(); x.arc(0, 4, 1.5, .2, Math.PI - .2); x.stroke();
  x.shadowBlur = 4; x.strokeStyle = '#f4fdff'; x.lineWidth = 1;
  for (const s of [-1, 1]){ const tipx = s * (12 + Math.sin(t * 1.8 + s) * 2), tipy = -21 - Math.cos(t * 1.5) * 1.5; x.beginPath(); x.moveTo(s * 2, -7); x.quadraticCurveTo(s * 5, -16, tipx, tipy); x.stroke();
    if (LK.ant === 'feather'){ x.lineWidth = .6; for (let k = 2; k <= 8; k++){ const u = k / 9, px_ = (1 - u) * (1 - u) * s * 2 + 2 * (1 - u) * u * s * 5 + u * u * tipx, py_ = (1 - u) * (1 - u) * -7 + 2 * (1 - u) * u * -16 + u * u * tipy, l = 2.4 * Math.sin(u * Math.PI); x.beginPath(); x.moveTo(px_ - l, py_ + l * .4); x.lineTo(px_ + l, py_ - l * .4); x.stroke(); } x.lineWidth = 1; }
    else if (LK.ant === 'curl'){ x.beginPath(); x.arc(tipx - s * 2, tipy + 2, 2.4, 0, Math.PI * 1.6 * s); x.stroke(); }
    else { x.fillStyle = LK.spot; x.beginPath(); x.arc(tipx, tipy, 2.2 + Math.sin(t * 4) * .4, 0, 7); x.fill(); } }
  x.restore();
  // hologram texture: light scanlines + a slow sweep (kept light so she stays readable)
  x.shadowBlur = 0; x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < Hd; y += 2) x.fillRect(0, y, Wd, 1);
  x.globalCompositeOperation = 'source-atop'; const sy = (t * 34) % (Hd + 40) - 20; x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, sy, Wd, 3);
  x.globalCompositeOperation = 'source-over'; return cv; }
// ---- ADS on the far skyline: picture billboards for made-up bug brands. Each has a small slow animation (no fast flashing):
// a 12x12 picture on the left, the brand on top, a tagline under it that changes every ~9 s. Neon only blinks out very rarely.
const BR_ADS = [['VOLT', 'FEEL NOTHING', '#7fe0ff', '#0a2a3a', 'can'], ['MOLT-X', 'NEW SHELL', '#ff5fb8', '#2a0a26', 'molt'], ['NECTAR', 'SWEETER', '#ffd166', '#2a1a06', 'flower'],
  ['SILKCO', 'SPIN MORE', '#c8b8ff', '#16102a', 'web'], ['HIVE AIR', 'FLY NOW', '#7cf0a0', '#08221a', 'fly'], ['BUG INS', 'WE COVER', '#ff8a5a', '#2a1008', 'shield'],
  ['GLOWWORM', 'LIGHTS UP', '#b6ff5a', '#122008', 'worm'], ['CHITIN+', 'HARDER', '#ff6b6b', '#2a0a0a', 'shell'], ['ANTENNA', '5G FOR BUGS', '#5ab0ff', '#081830', 'radio'], ['DEW', 'DRINK UP', '#9ff0ff', '#06222a', 'drop']];
const BR_STRIP = ['OPEN', 'BAR', 'HOTEL', 'SPA', '24H', 'CLUB'];
function brAdArt(c, x, y, t, k, col){ const P = (dx, dy, w, h, cc) => px(c, x + dx, y + dy, w, h, cc), s = Math.sin(t * 1.6), u = (t * .35) % 1;   // all motion is slow (periods of 2-4 s)
  if (k === 'can'){ P(3, 2, 6, 9, INK); P(4, 3, 4, 7, col); P(4, 3, 4, 1, '#ffffff'); P(5, 5, 2, 1, '#0a2a3a'); P(6, 6, 1, 1, '#0a2a3a'); P(5, 7, 1, 1, '#0a2a3a');   // a can with a bolt
    for (let b = 0; b < 3; b++){ const q = (u + b / 3) % 1; P(9 + (b % 2), Math.round(10 - q * 10), 1, 1, rgba(col, 1 - q)); } }                                         // bubbles rising
  else if (k === 'molt'){ P(4, 4, 4, 6, '#e8dcc0'); P(5, 2, 2, 2, '#e8dcc0'); const o = Math.round((s + 1) * 1.5); P(3 - o, 3, 6, 8, rgba(col, .55)); P(3 - o, 3, 6, 1, col); }   // old shell slides off the bug
  else if (k === 'flower'){ for (const [dx, dy] of [[5, 1], [2, 4], [8, 4], [5, 7]]) P(dx, dy, 2, 2, col); P(5, 4, 2, 2, '#ff8a3a'); P(6, 7, 1, 4, '#5ad08a'); P(6, Math.round(6 + u * 5), 1, 1, '#fff0a0'); }   // a drop of nectar falls
  else if (k === 'web'){ for (let r = 2; r <= 5; r += 3) for (let a = 0; a < 6; a++) P(6 + Math.round(Math.cos(a * 1.05) * r), 5 + Math.round(Math.sin(a * 1.05) * r), 1, 1, rgba(col, .7)); const sy = 4 + Math.round((s + 1) * 2.5); P(6, 0, 1, sy, rgba(col, .5)); P(5, sy, 3, 2, INK); P(6, sy, 1, 1, col); }   // spider on its thread
  else if (k === 'fly'){ P(0, 9, 12, 1, rgba(col, .3)); const fx = Math.round(u * 14) - 2, fy = 4 + Math.round(s); if (fx >= 0 && fx < 11){ P(fx, fy, 3, 2, '#e8dcc0'); P(fx + 1, fy - 1 - (Math.floor(t * 4) % 2), 1, 1, rgba(col, .9)); } }   // a winged bug flies across
  else if (k === 'shield'){ P(3, 2, 7, 6, col); P(4, 8, 5, 1, col); P(5, 9, 3, 1, col); P(6, 10, 1, 1, col); const b = (Math.sin(t * 3) > .6) ? 1 : 0; P(5 - b, 4, 3 + b * 2, 2 + b, '#ff4a6a'); }   // heart beats inside the shield
  else if (k === 'worm'){ for (let i = 0; i < 5; i++) P(1 + i * 2, 7 + Math.round(Math.sin(t * 1.4 + i * .9)), 2, 2, i === 4 ? col : '#8aa060'); glowAt(c, x + 10, y + 8, 6 + 2 * s, col, .18); }   // glowing tail, slow breathing
  else if (k === 'shell'){ P(2, 3, 9, 7, col); P(6, 3, 1, 7, INK); const sx = Math.round(u * 16) - 3; if (sx >= 2 && sx < 11) P(sx, 3, 1, 7, '#ffffff'); }   // a shine sweeps across the shell
  else if (k === 'radio'){ P(5, 4, 1, 7, '#a49ec4'); P(3, 10, 5, 1, '#a49ec4'); P(5, 3, 1, 1, col); for (let r = 0; r < 2; r++){ const q = (u + r * .5) % 1, R = 1 + Math.round(q * 5); P(5 - R, 3, 1, 1, rgba(col, 1 - q)); P(5 + R, 3, 1, 1, rgba(col, 1 - q)); P(5, 3 - Math.min(3, R), 1, 1, rgba(col, (1 - q) * .6)); } }   // waves pulse out
  else if (k === 'drop'){ P(5, 2, 2, 1, col); P(4, 3, 4, 2, col); P(3, 5, 6, 3, col); P(4, 8, 4, 1, col); P(4, 4, 1, 2, '#ffffff'); const R = 1 + Math.round(u * 5); P(6 - R, 11, R * 2, 1, rgba(col, 1 - u)); } }   // ripple under the drop
function brAds(c, t, top, bot, cx){ const W = G.W, H_ = bot - top, BH = Math.min(28, Math.max(18, H_ - 10)), K = BH >= 26 ? 2 : 1, SW = K > 1 ? 80 : 56, P = 14;   // billboards hung in the far skyline; each one LOOPS through the ads
  if (!BR.ads || BR.adsK !== BR.farK + 'v3'){ BR.adsK = BR.farK + 'v3'; BR.ads = []; const r = rng(777); let sk = 0, i = 0;
    for (let x = 4; x < W - 30;){ if (x + SW > W - 4) break; if (x < cx + 26 && x + SW > cx - 26){ x = cx + 26; continue; }   // keep LUMA clear
      BR.ads.push({k: 'b', x, y: top + 3 + (i % 2) * Math.max(0, Math.min(10, H_ - BH - 8)), w: SW, h: BH, base: i * 3, ph: i * 5.3}); i++; x += SW + 12 + Math.floor(r() * 16); }
    for (const b of BR.far){ if (sk > 3) break; if (b.h > 30 && !BR.ads.some(a => b.x + 7 > a.x - 2 && b.x < a.x + a.w + 2) && Math.abs(b.x - cx) > 26 && r() < .5){
      BR.ads.push({k: 's', x: b.x + Math.max(0, (b.w >> 1) - 3), y: bot - b.h + 3, h: b.h - 4, si: sk++, col: ['#ff3bd0', '#ffb627', '#00e5ff', '#ff5a5a'][sk % 4], ph: r() * 40}); } } }
  for (const a of BR.ads){
    if (a.k === 'b'){ const T = t + a.ph, n = Math.floor(T / P), ph = T - n * P, A = BR_ADS[(a.base + n) % BR_ADS.length], col = A[2], h = a.h, ax = a.x + 3, ay = a.y + Math.floor((h - 12 * K) / 2), tag = ph > P / 2;
      for (const sx of [a.x + 4, a.x + a.w - 6]) px(c, sx, a.y + h, 2, Math.max(0, bot - a.y - h), '#0a0816');   // struts down into the skyline
      px(c, a.x - 1, a.y - 1, a.w + 2, h + 2, '#05040a');
      if (ph < .45){ px(c, a.x, a.y, a.w, h, '#0c0a14'); const rr = rng(Math.floor(T * 30)); for (let q = 0; q < a.w * h / 6; q++) px(c, a.x + Math.floor(rr() * a.w), a.y + Math.floor(rr() * h), 1, 1, rr() < .5 ? '#3a3654' : '#8a86a8');   // channel-change static
        const wy = a.y + Math.floor(ph / .45 * h); px(c, a.x, wy, a.w, 1, '#e8e8ff'); continue; }
      px(c, a.x, a.y, a.w, h, A[3]); px(c, a.x, a.y, a.w, 1, col); px(c, a.x, a.y + h - 1, a.w, 1, rgba(col, .5)); px(c, a.x, a.y, 1, h, rgba(col, .5)); px(c, a.x + a.w - 1, a.y, 1, h, rgba(col, .5));
      c.save(); c.beginPath(); c.rect(a.x, a.y, a.w, h); c.clip();
      c.save(); c.translate(ax, ay); c.scale(K, K); brAdArt(c, 0, 0, T, A[4], col); c.restore();
      const tx = a.x + 12 * K + 6, room = a.w - (tx - a.x) - 3, big = K > 1 && tw(A[0]) * 2 <= room && typeof msBigText === 'function';
      if (big) msBigText(c, A[0], tx, a.y + 4, col, 2); else text(c, A[0], tx, a.y + (K > 1 ? 6 : 3), col, 'left', null);
      const ty = a.y + (K > 1 ? 17 : 10); if (tag) text(c, fit(A[1], room), tx, ty, '#f4ecd8', 'left', null); else { const p = (Math.sin(T * 1.2) + 1) / 2; px(c, tx, ty + 2, Math.round(room * p), 1, rgba(col, .7)); }
      c.restore();
      c.globalCompositeOperation = 'lighter'; glowAt(c, a.x + a.w / 2, a.y + h / 2, a.w * .65, col, .16); c.globalCompositeOperation = 'source-over'; }
    else { const T = t + a.ph, S = BR_STRIP[(a.si + Math.floor(T / 12)) % BR_STRIP.length], hh = Math.min(S.length * 6 + 2, a.h), lit = Math.floor(T * 1.2) % (S.length + 3);   // vertical signs loop through their words too
      px(c, a.x - 1, a.y - 1, 7, hh + 2, '#05040a'); c.save(); c.beginPath(); c.rect(a.x, a.y, 6, hh); c.clip();
      for (let i = 0; i < S.length; i++) text(c, S[i], a.x + 1, a.y + 1 + i * 6, i < lit ? a.col : rgba(a.col, .35), 'left', null); c.restore();
      glowAt(c, a.x + 3, a.y + hh / 2, 8, a.col, .1); } } }
function brHolo(c, t){   // LUMA stands IN the far skyline, between the distant towers: towers behind her, and nearer far towers in front covering her hips, legs and one side
  const sk = G.cySky, top = sk ? sk.y0 : HDR, bot = sk ? sk.y1 : HDR + 48, W = G.W, H_ = bot - top; if (H_ < 24) return;
  const cv = brFig(t), fh = Math.round(H_ * 1.3), fw = Math.round(cv.width * fh / cv.height), cx = Math.round(W * .3), x0 = cx - (fw >> 1), y0 = bot - Math.round(fh * .86);
  if (!BR.far || BR.farK !== W + 'x' + top + 'x' + bot + 'v3'){ BR.farK = W + 'x' + top + 'x' + bot + 'v3'; const r = rng(4242), back = [], front = [], win = (w, h) => Array.from({length: 3 + Math.floor(r() * 6)}, () => [1 + Math.floor(r() * Math.max(1, w - 2)), 2 + Math.floor(r() * Math.max(1, h - 4))]);
    for (let xx = 0; xx < W;){ const w = 6 + Math.floor(r() * 11), h = Math.floor(H_ * (.35 + r() * .55)); back.push({x: xx, w, h, a: r() < .35, wins: win(w, h)}); xx += w + (r() < .4 ? 1 : 0); }
    // the nearer far towers around her: a tall one overlapping her left side, a block across her hips, a short one by her right leg
    for (const [dx, w, hf] of [[-15, 10, .78], [-6, 9, .42], [3, 8, .36], [10, 11, .55], [19, 9, .3]]){ const h = Math.floor(H_ * hf); front.push({x: cx + dx, w, h, a: hf > .7, wins: win(w, h)}); }
    BR.far = back; BR.front = front; }
  const tower = (b, sh, lit) => { const y = bot - b.h; px(c, b.x, y, b.w, b.h, sh); px(c, b.x, y, b.w, 1, '#3a3058'); if (b.a){ px(c, b.x + (b.w >> 1), y - 4, 1, 4, sh); if (Math.floor(t * .8 + b.x) % 2) px(c, b.x + (b.w >> 1), y - 4, 1, 1, '#ff3b3b'); }
    for (const [wx, wy] of b.wins) if (wy < b.h) px(c, b.x + wx, y + wy, 1, 1, (wx * 7 + wy) % 4 ? 'rgba(120,190,255,.55)' : 'rgba(255,140,220,.55)');
    if (lit){ const d = Math.abs(b.x + b.w / 2 - cx); if (d < 36) px(c, b.x + (b.x + b.w / 2 < cx ? b.w - 1 : 0), y, 1, b.h, rgba((LUMA_LOOKS[BR.look || 0] || {g: ['#ff8ae0']}).g[1], .55 * (1 - d / 36))); } };   // her light on the towers beside her
  c.save(); c.beginPath(); c.rect(0, top, W, H_); c.clip();
  for (const b of BR.far) tower(b, '#1a1530', true);
  brAds(c, t, top, bot, cx);                                                                                           // fun neon ads on the far towers, behind her
  if (t > BR.gl.next){ BR.gl.until = t + .2 + Math.random() * .3; BR.gl.next = t + 10 + Math.random() * 12; BR.gl.seed = Math.floor(Math.random() * 1e6); }
  const gl = t < BR.gl.until, fl = gl ? (Math.random() < .5 ? .35 : .85) : (.92 + .05 * Math.sin(t * 7) + (Math.random() < .015 ? -.4 : 0)), LK = LUMA_LOOKS[BR.look || 0];
  c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'lighter'; glowAt(c, cx, bot - fh * .45, fh * .7, LK.g[1], .14);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.max(0, fl) * .95;
  if (!gl){ c.drawImage(cv, x0, y0, fw, fh); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .22; c.drawImage(cv, x0, y0, fw, fh); }
  else { const r = rng(BR.gl.seed + Math.floor(t * 20)), k = fh / cv.height; for (let y = 0; y < cv.height;){ const h = 6 + Math.floor(r() * 16), dx = r() < .55 ? Math.round((r() - .5) * 5) : 0; c.drawImage(cv, 0, y, cv.width, h, x0 + dx, y0 + y * k, fw, h * k); y += h; } }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.imageSmoothingEnabled = false;
  for (const b of BR.front) tower(b, '#231d3e', true);                                                                   // nearer far towers, in front of her
  const g = c.createLinearGradient(0, top + H_ * .35, 0, bot); g.addColorStop(0, 'rgba(70,35,90,0)'); g.addColorStop(1, 'rgba(70,35,90,.22)'); c.fillStyle = g; c.fillRect(0, top + H_ * .35, W, H_ * .65);
  c.restore(); }

// ---- top layer: colour grade, smog bands, searchlights, rain (drawn last over the city view)
function brFx(c, t){ if (VIEW !== 'city' || !G.blds || !cyOn()) return; const W = G.W, H = G.H, s = wxSun(), nt = .45 + .55 * s.dark;
  const key = W + 'x' + H; if (BR.gk !== key){ BR.gk = key; const v = document.createElement('canvas'); v.width = W; v.height = H; const x = v.getContext('2d'), g = x.createLinearGradient(0, HDR, 0, H);
    g.addColorStop(0, '#1d8fa6'); g.addColorStop(.42, '#6a2a7a'); g.addColorStop(.78, '#c8582a'); g.addColorStop(1, '#e07a2a'); x.fillStyle = g; x.fillRect(0, 0, W, H); BR.grade = v; }
  c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = .55 + .25 * s.dark; c.drawImage(BR.grade, 0, 0); c.restore();
  // smog: soft orange banks drifting across the street rows
  for (let b = 0; b < 4; b++){ const yy = HDR + 40 + b * 100 + Math.sin(t * .1 + b) * 6;
    for (let k = 0; k < 6; k++){ const xx = ((k * 83 + b * 37 + t * (2 + b)) % (W + 120)) - 60, rr = 34 + (k * 13) % 20, g = c.createRadialGradient(xx, yy, 0, xx, yy, rr);
      g.addColorStop(0, `rgba(${b % 2 ? '255,140,70' : '200,110,160'},${.07 * nt})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(xx - rr, yy - rr, rr * 2, rr * 2); } }
  // searchlights sweeping down from the sky
  c.save(); c.globalCompositeOperation = 'lighter';
  BR.beams.forEach((p, i) => { const ox = W * p + Math.sin(t * .23 + i * 2) * 40, a = Math.sin(t * .35 + i * 1.7) * .55, len = H * 1.1, tx = ox + Math.sin(a) * len, ty = HDR + Math.cos(a) * len, sp = 16;
    const g = c.createLinearGradient(ox, HDR, tx, ty); g.addColorStop(0, `rgba(190,232,255,${.12 * nt})`); g.addColorStop(1, 'rgba(190,232,255,0)'); c.fillStyle = g;
    c.beginPath(); c.moveTo(ox - 1, HDR); c.lineTo(ox + 1, HDR); c.lineTo(tx + sp, ty); c.lineTo(tx - sp, ty); c.closePath(); c.fill(); });
  c.restore();
  // rain: only when the weather card says it is raining
  const n = (WXS.rain || 0) > .05 ? Math.round((40 + s.dark * 60) * (1 + 2 * WXS.rain)) : 0;   // only when the weather says rain
  for (let i = 0; i < n; i++){ const sp = 220 + (i % 7) * 25, x = ((i * 73.7 + t * 30) % (W + 30)) - 15, y = HDR + ((i * 131.3 + t * sp) % (H - HDR));
    px(c, x, y, 1, 2, i % 5 ? 'rgba(170,205,230,.22)' : 'rgba(255,170,220,.25)'); px(c, x - 1, y + 2, 1, 2, 'rgba(170,205,230,.14)'); } }
