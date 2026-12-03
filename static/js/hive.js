// ================================================================ THE HIVE: the apartment tower where the bugs live (step 1: visual only)
// City: a tall tower with a lit window per unit, a front door, a rooftop with railing, string lights and a water tank.
// Inside: a cutaway dollhouse (lobby + floors of 3 units + laundry + rooftop), each unit decorated in its own style (bots.json "hive").
// Weather outfits are drawn on every bug that is OUTSIDE (hvOutfit); the home <-> work commute is a small state machine (hvTick).
const HIVV = '__hive__';
const hvIs = v => v === HIVV;
THEMES.hive = {a:'#2a2230', b:'#32283a', lit:'#ff4fa8', wall:['#2a2230','#3a2f44','#4c3f58'], moss:'#4a6a3a'};
const HVW = 312, HVFH = 44, HVRF = 44, HVLB = 46, HVTOP = HDR + 4, HVRW = 90, HVSPD = 30;
const HV = {cfg: null, un: [], nF: 5, sig: '', p: {}, el: {y: 0, tgt: 0, nx: 0}, roof: {}, rects: [], hov: null, prints: [], last: {}};
const HV_DEF = {floors: 5, laundry: {floor: 1, slot: 2}, units: [
  {bot: 'paperbot', floor: 1, slot: 0, style: 'ledger'}, {bot: 'opend', floor: 1, slot: 1, style: 'wire'},
  {bot: 'claude-trading', floor: 2, slot: 0, style: 'oracle'}, {bot: 'claude-school', floor: 2, slot: 1, style: 'quill'}, {bot: 'claude-research', floor: 2, slot: 2, style: 'lantern'},
  {bot: 'claude-app', floor: 3, slot: 0, style: 'pip'}, {bot: 'chromehearts', floor: 3, slot: 1, style: 'gleam'}, {bot: 'shell', floor: 3, slot: 2, style: 'burrow'},
  {bot: 'builder', floor: 4, slot: 0, style: 'forge'}, {bot: 'foreman', floor: 4, slot: 1, style: 'warden'}, {interns: ['Sift', 'Inkwing', 'Stamp'], floor: 4, slot: 2, style: 'intern'}]};
const HV_STY = {ledger: ['#4a3626', '#2e2218'], wire: ['#2c3340', '#262b36'], oracle: ['#241838', '#1a1228'], quill: ['#33302a', '#2a2218'], lantern: ['#2e3a3a', '#2a2a22'],
  pip: ['#2a3a4c', '#262e3a'], gleam: ['#3a2a44', '#2a2030'], burrow: ['#4a3524', '#3a2a1c'], forge: ['#30282a', '#2a2220'], warden: ['#2e3a34', '#2a3028'],
  intern: ['#2a3a3a', '#262e2e'], plain: ['#3a3340', '#2c2634'], vacant: ['#35303c', '#2a2630'], laundry: ['#2e3c44', '#262e34'], war: ['#3a1e24', '#2a161a'], colony: ['#5a3a24', '#4a2e1c']};
const hvHash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); };
const hvNight = () => typeof wxDark === 'function' && wxDark() > .5;
const hvAway = n => typeof skdAway === 'function' && !!skdAway(n);
function hvPoll(){ fetch('/api/hive').then(r => r.json()).then(j => { HV.cfg = j && Array.isArray(j.units) ? j : null; HV.sig = ''; }).catch(() => {}); }
hvPoll(); setInterval(hvPoll, 30000);

// ---- who lives where: units from bots.json "hive", new bots take the next free unit
function hvUnits(){
  const cfg = HV.cfg || HV_DEF, sig = BOTS.map(b => b.name).join('|') + '#' + JSON.stringify(cfg); if (sig === HV.sig) return HV.un; HV.sig = sig;
  const lau = cfg.laundry || {floor: 1, slot: 2}, used = new Set([lau.floor + ':' + lau.slot]), out = [];
  for (const u of cfg.units || []){ const f = u && u.floor | 0, s = u && u.slot | 0; if (!u || f < 1 || s < 0 || s > 2 || used.has(f + ':' + s)) continue; used.add(f + ':' + s);
    const iv = Array.isArray(u.interns), an = !!u.ants; out.push({floor: f, slot: s, style: u.style || (an ? 'colony' : 'plain'), key: iv ? 'interns' : an ? 'ants' : String(u.bot || ''), interns: iv ? u.interns.slice(0, 3).map(String) : null, ants: an}); }
  const have = new Set(out.map(u => u.key));
  for (const b of BOTS){ if (b.kind === 'browser' || have.has(b.name)) continue; let f = 1, s = 0; while (used.has(f + ':' + s)){ if (++s > 2){ s = 0; f++; } } used.add(f + ':' + s); out.push({floor: f, slot: s, style: 'plain', key: b.name, interns: null}); }
  HV.nF = Math.min(10, Math.max(cfg.floors | 0 || 5, 3, ...out.map(u => u.floor))); HV.lau = lau; return HV.un = out; }
const hvH = () => { hvUnits(); return HVTOP + HVRF + HV.nF * HVFH + HVLB + 10; };
function hvFit(availW, availH, dpr, s0){   // zoomed in: the biggest whole-pixel scale at which the tower's WIDTH fits; scroll up/down for the other floors (like the Finance Center)
  for (let s = 8; s >= 1; s--) if (availW * dpr / devScale(s) >= HVW + 8) return s; return 1; }
const hvX0 = () => Math.max(4, Math.floor((G.W - HVW) / 2));
const hvFT = f => HVTOP + HVRF + (HV.nF - f) * HVFH;                       // top of floor f (1 = bottom floor)
const hvLvl = f => f >= 1 ? hvFT(f) + 33 : HVTOP + HVRF + HV.nF * HVFH + 35;   // feet line of a bug standing on floor f (0 = lobby)
function hvOcc(u){ if (u.interns) return 'interns'; if (u.ants) return 'ants'; if (BOTS.find(b => b.name === u.key)) return 'bot'; return CH.looks[u.key] || u.key === 'foreman' ? 'look' : null; }
// rune plates instead of written names (enchanting-table style glyphs): each resident has its own 3 runes; click the room to see who it is
const HV_RUNE = ['111100111001111', '101111001001001', '010111010010111', '100110101011001', '111001010100111', '001011101110100', '110001110001011', '011100111100110',
  '101101010101101', '111010010010101', '100101111101001', '010101101111010', '001001111100100', '110100110100011', '011001010001110', '100111001111001'];
function hvRunes(c, x, y, key, col, n = 3){ let h = hvHash(key + '#rune'); for (let i = 0; i < n; i++){ const g = HV_RUNE[(h >>> (i * 4)) & 15]; for (let k = 0; k < 15; k++) if (g[k] === '1') px(c, x + i * 4 + k % 3, y + Math.floor(k / 3), 1, 1, col); } }
function hvName(u){ if (u.interns) return 'INTERN LOFT'; if (u.ants) return 'ANT COLONY'; const b = BOTS.find(q => q.name === u.key); return hvOcc(u) ? String(lookOf(u.key, undefined, b && b.color).name || u.key).toUpperCase() : 'TO LET'; }
const hvWant = b => !!(isOn(b) || botBusy(b) || stateOf(b) === 'alert');   // THE location rule: station process ON (idle, working or alert) = bug is AT WORK; OFF/stopped = HOME
const HV_GRACE = 60;  // seconds a station must stay OFF before its bug commutes home (just debounces a poll glitch)
const hvLoc = n => (HV.p[n] || {loc: 'work'}).loc;   // the ONE place a bug is: work | home | toWork | toHome | party (Sky Deck)
const hvAtWork = n => { const l = hvLoc(n); return l === 'work' || l === 'party'; };   // drawn inside its station building
function hvHome(n){ const p = HV.p[n]; return !!p && p.loc !== 'work'; }
const hvForeAt = () => (typeof THINKING !== 'undefined' && THINKING) || !!(HV.p.foreman && HV.p.foreman.loc === 'work');   // the Foreman stands at the exit while it works (and a short grace after)
// ---- per-bug bedtimes (bots.json hive.sleep, local time "HH:MM")
const HV_SLP = {paperbot: ['22:00', '06:00'], foreman: ['21:30', '05:30'], 'claude-school': ['23:30', '07:00'], shell: ['00:00', '08:00'], opend: ['01:00', '09:00'], 'claude-research': ['01:00', '09:00'],
  chromehearts: ['01:30', '10:00'], 'claude-trading': ['03:00', '11:00'], 'claude-app': ['02:00', '10:00'], builder: ['23:00', '06:30'], interns: ['00:30', '08:30'], ants: ['00:00', '08:00'], leader: ['22:30', '07:30']};
const hvHr = v => { if (typeof v === 'number') return v; const m = /^(\d{1,2})(?::(\d{2}))?/.exec(String(v)); return m ? (+m[1] % 24) + (+(m[2] || 0)) / 60 : 0; };
function hvAsleepT(k){ const cs = HV.cfg && HV.cfg.sleep, a = (cs && cs[k]) || HV_SLP[k] || ['23:00', '07:00'], d = new Date(), h = d.getHours() + d.getMinutes() / 60, s0 = hvHr(a[0]), e0 = hvHr(a[1]); return s0 <= e0 ? h >= s0 && h < e0 : h >= s0 || h < e0; }
function hvNod(key, t, mode){ return hvLoc(key) === 'work' && (mode === 'work' || mode === 'idle') && hvAsleepT(key) && Math.floor(t / 5 + hvHash(key)) % 3 !== 0; }   // night shift: nods off at the machine
function hvInternHome(nm){ const hb = HB.bugs && HB.bugs[nm]; return hvAsleepT('interns') && !(hb && (hb.loc === 'city' || /^(work|think|walk)$/.test(hb.mode || ''))); }
const hvHubAway = n => { const u = HV.un.find(q => q.interns); return !!u && u.interns.includes(n) && hvInternHome(n) && (!HB.bugs[n] || HB.bugs[n].loc === 'hub'); };   // interns asleep upstairs are not in the Hub lab
// every bug that lives in a unit + where it is right now (everything that draws or counts a bug reads this)
function hvBugsOf(u){ if (u.ants) return hvAntList(); if (u.interns) return u.interns.map(nm => ({key: nm.toLowerCase(), nm, home: hvInternHome(nm), sk: 'interns'})); if (!hvOcc(u)) return []; return [{key: u.key, nm: u.key, home: u.key === 'leader' ? (typeof ldOnDuty === 'function' && !ldOnDuty() && !(typeof LD !== 'undefined' && LD.walk)) : hvLoc(u.key) === 'home' && !nlOut(u.key), sk: u.key}]; }   // out at a night-life hangout (night.js) = not in its room
const hvAwake = u => hvBugsOf(u).some(q => q.home && !hvAsleepT(q.sk));   // lit window: someone is home and awake
function hvStatusText(){ hvUnits(); let h = 0, o = 0; for (const u of HV.un) for (const q of hvBugsOf(u)) q.home ? h++ : o++; return h + ' HOME · ' + o + ' OUT'; }
function hvBldText(bots){ let w = 0, h = 0, m = 0; for (const b of bots){ const p = HV.p[b.name]; if (!p) continue; if (p.loc === 'work') w++; else if (p.loc === 'home' && !nlOut(b.name)) h++; else m++; }
  return !w && !m ? (h ? 'ALL HOME' : '') : [w && w + ' AT WORK', m && m + ' OUT', h && h + ' HOME'].filter(Boolean).join(' · '); }

// ---- weather snapshot + outfits (outdoors only)
function hvWx(){ const T = WXS.temp, ok = WXS.ok && T != null, snow = WXS.snow > .15, rain = !snow && WXS.rain > .12;
  const W = {snow, rain, cold: ok && T < 40, cool: ok && T >= 40 && T < 60, hot: ok && T > 80 && !!WXS.sunny && !rain && !snow, wind: WXS.wind > .45, night: hvNight()};
  W.any = snow || rain || W.cold || W.cool || W.hot || W.wind || W.night; return W; }
// ---- weather wardrobe: every bug dresses its own way (cyberpunk street gear), picked by who it is
const HV_WARD = {
  paperbot: {style: 'long', coat: '#b89a6a', hat: 'bowler', hatc: '#2a2420', rain: 'umbrella', umb: '#1c1c26', scarf: '#7a1f2c', shades: 'round'},             // Ledgerling: the accountant's trench + bowler
  opend: {style: 'vest', coat: '#ff8a1a', hat: 'cap', hatc: '#24344f', rain: 'clear', scarf: '#5fd0a0', shades: 'visor'},                                     // Wirewick: hi-vis tech vest
  'claude-trading': {style: 'robe', coat: '#2f4a3a', hat: 'hood', rain: 'umbrella', umb: '#2f6a4a', scarf: '#7fe0c8', shades: 'none'},                         // Oracle Moss: hooded robe
  'claude-school': {style: 'short', coat: '#c8a878', hat: 'beret', hatc: '#7a2a3a', rain: 'slicker', slick: '#e0a458', scarf: '#2a3a63', shades: 'round'},      // Quill: cardigan + beret
  'claude-research': {style: 'long', coat: '#6a5a3a', hat: 'goggles', rain: 'slicker', slick: '#4a6a5a', scarf: '#e8d7a8', shades: 'goggles'},                 // Lantern: explorer coat + goggles
  'claude-app': {style: 'hoodie', coat: '#7487a8', hat: 'hood', rain: 'clear', scarf: '#9fd8ff', shades: 'visor'},                                             // Pip: oversized hoodie
  chromehearts: {style: 'leather', coat: '#17171c', hat: 'none', rain: 'umbrella', umb: '#e87fb6', scarf: '#e87fb6', shades: 'square', chain: true},           // Gleam: designer leather + chain
  shell: {style: 'short', coat: '#8a4a3a', hat: 'beanie', hatc: '#3a5a3a', rain: 'slicker', slick: '#5a6a3a', scarf: '#d8a24a', shades: 'square'},            // Burrow: worn workwear
  builder: {style: 'apron', coat: '#5a4636', hat: 'hardhat', hatc: '#ff8a3c', rain: 'slicker', slick: '#ff8a3c', scarf: '#ff8a3c', shades: 'goggles'},          // Forgemother: welding apron + hard hat
  foreman: {style: 'long', coat: '#2e3a34', hat: 'cap', hatc: '#1c2620', rain: 'umbrella', umb: '#2e3a34', scarf: '#b8946a', shades: 'square'},               // Warden: officer coat
  leader: {style: 'long', coat: '#5a1a24', hat: 'cap', hatc: '#24140f', rain: 'umbrella', umb: '#8a1f2c', scarf: '#ffd166', shades: 'square', epaulet: true},  // the Warlord: greatcoat + epaulettes
  sift: {style: 'poncho', coat: '#d8b070'}, inkwing: {style: 'poncho', coat: '#d8b070'}, stamp: {style: 'poncho', coat: '#d8b070'}};                         // interns: matching cheap ponchos
function hvWard(key, L){ const w = HV_WARD[key]; if (w) return w; const sd = hvHash(key || 'x'), styles = ['short', 'long', 'hoodie', 'leather'], hats = ['beanie', 'cap', 'none', 'hood'];
  return {style: styles[sd % 4], coat: shade(L.cloak || '#4a5a7a', .15), hat: hats[(sd >> 2) % 4], hatc: shade(L.shell || '#3a3a4a', -.2), rain: sd % 3 ? 'umbrella' : 'clear', umb: L.trim || '#ff2bd6', slick: L.trim || '#e0a458', scarf: L.trim || '#e8d7a8', shades: ['square', 'round', 'visor'][sd % 3]}; }
function hvOutfit(c, X, Y, L, t, o){
  const W = hvWx(); if (!W.any || o.dir === 0 && !W.night) return; const D = chDims(L), mir = o.dir === 3 ? -1 : 1, back = o.dir === 0, sd = hvHash(o.key || 'x'), hw = D.hw, WD = hvWard(o.key, L);
  const cTop = Y - 14 + 20 - D.leg - D.ch, hTop = cTop - D.hh + 1 + (o.hd || 0), feet = Y + 6, cw = i => { let w = D.c0 + Math.round((D.c1 - D.c0) * i / Math.max(1, D.ch - 1)); return w + w % 2; };
  const hatOK = !/crown|helmet/.test(L.head || ''), glassOK = !/monocle|goggles/.test(L.acc || '') && !/visor|full|hood/.test(L.mask || ''), tw_ = !!(W.cold || W.snow);
  const coat = (col, puff, style) => { style = style || WD.style;
    for (let i = 1; i < D.ch; i++){ const w = cw(i) + (puff ? 2 : 0) + (style === 'robe' || style === 'poncho' ? 2 : 0); px(c, X - w / 2, cTop + i, w, 1, puff && i % 2 === 0 ? shade(col, -.22) : col); px(c, X - w / 2, cTop + i, 1, 1, shade(col, .3)); }
    if (style === 'long' || style === 'robe'){ const w = cw(D.ch - 1) + (style === 'robe' ? 2 : 0); for (let y = cTop + D.ch; y < feet - (style === 'robe' ? 0 : 1); y++) px(c, X - w / 2, y, w, 1, shade(col, -.1)); }   // coat tails / robe to the feet
    if (style === 'poncho'){ const w = cw(D.ch - 1) + 4; px(c, X - w / 2, cTop + D.ch, w, 2, col); }
    if (!back){ if (style === 'vest'){ px(c, X - cw(2) / 2, cTop + 2, cw(2), 1, '#e8f4ff'); px(c, X - cw(4) / 2, cTop + 4, cw(4), 1, '#e8f4ff'); }   // reflective stripes
      else if (style === 'leather'){ line(c, X - 1, cTop + 1, X + 1, cTop + D.ch - 1, '#8a8a96'); px(c, X - cw(1) / 2, cTop + 1, 2, 1, '#3a3a44'); }   // zipper + collar
      else if (style === 'apron') px(c, X - 2, cTop + 2, 4, D.ch - 1, shade(col, .35));
      else px(c, X, cTop + 1, 1, D.ch - 1, shade(col, -.4)); }
    if (style === 'hoodie' || WD.hat === 'hood'){ px(c, X - hw / 2 - 1, hTop + 1, 1, D.hh, col); px(c, X + hw / 2, hTop + 1, 1, D.hh, col); px(c, X - hw / 2, hTop, hw, 1, col); }
    if (WD.epaulet){ px(c, X - cw(1) / 2 - 1, cTop + 1, 2, 1, '#ffd166'); px(c, X + cw(1) / 2 - 1, cTop + 1, 2, 1, '#ffd166'); }
    if (WD.chain && !back) line(c, X - 2, cTop + D.ch - 2, X + 2, cTop + D.ch - 1, '#c8c8d0');
    if (L.acc === 'satchel'){ line(c, X - 2, cTop + 1, X + 2, cTop + 3, '#b8864a'); px(c, X + 2, cTop + 2, 3, 3, '#8a5a2a'); } };
  const hat = kind => { if (!hatOK && kind !== 'hood') return false; const hc = WD.hatc || '#2a2a34';
    if (kind === 'bowler'){ px(c, X - hw / 2 - 1, hTop + 1, hw + 2, 1, hc); px(c, X - (hw - 4) / 2, hTop - 2, hw - 4, 3, hc); px(c, X - (hw - 4) / 2, hTop - 2, hw - 4, 1, shade(hc, .3)); }
    else if (kind === 'beanie'){ px(c, X - (hw - 2) / 2, hTop - 1, hw - 2, 2, hc); px(c, X - (hw - 2) / 2, hTop + 1, hw - 2, 1, shade(hc, .3)); px(c, X, hTop - 2, 1, 1, '#ffffff'); }
    else if (kind === 'cap'){ px(c, X - (hw - 2) / 2, hTop - 1, hw - 2, 2, hc); px(c, X + mir * (hw / 2 - 1), hTop + 1, 3 * mir > 0 ? 3 : 3, 1, shade(hc, -.2)); }
    else if (kind === 'beret'){ px(c, X - hw / 2, hTop - 1, hw + 1, 2, hc); px(c, X + mir * 2, hTop - 2, 1, 1, hc); }
    else if (kind === 'hardhat'){ px(c, X - (hw - 2) / 2, hTop - 2, hw - 2, 3, hc); px(c, X - hw / 2 - 1, hTop + 1, hw + 2, 1, shade(hc, -.2)); px(c, X - 1, hTop - 2, 2, 1, shade(hc, .35)); }
    else if (kind === 'goggles'){ px(c, X - hw / 2, hTop + 1, hw, 1, '#3a2a1a'); px(c, X - 3, hTop, 2, 2, '#7fd0ff'); px(c, X + 1, hTop, 2, 2, '#7fd0ff'); }
    else return false; return true; };
  const shades = kind => { if (back || !glassOK || kind === 'none') return; const y = hTop + 2;
    if (kind === 'visor') px(c, X - 3, y, 7, 1, '#19e6ff'); else if (kind === 'goggles'){ px(c, X - 3, y, 3, 2, '#ff9a3a'); px(c, X + 1, y, 3, 2, '#ff9a3a'); } else if (kind === 'round'){ px(c, X - 3, y, 2, 2, INK); px(c, X + 1, y, 2, 2, INK); } else { px(c, X - 3, y, 3, 1, INK); px(c, X + 1, y, 3, 1, INK); px(c, X, y, 1, 1, INK); } };
  let hatOn = false;
  if (W.snow){ coat(WD.coat, true); hatOn = hat(WD.hat === 'none' ? 'beanie' : WD.hat); if (!hatOn){ px(c, X - hw / 2 - 1, hTop + 2, 2, 3, '#ff7be8'); px(c, X + hw / 2 - 1, hTop + 2, 2, 3, '#ff7be8'); } }
  else if (W.rain){
    if (WD.rain === 'umbrella'){ coat(WD.coat, false); const uy = hTop - 6, uw = hw + 8; for (let i = 0; i < 4; i++){ const w = uw - (3 - i) * 3; px(c, X - w / 2, uy + i, w, 1, i === 3 ? shade(WD.umb, -.25) : WD.umb); } px(c, X + mir * 1, uy + 4, 1, hTop - uy - 2, '#8a8a96'); if (WD.umb === '#e87fb6' || /^#ff/.test(WD.umb)) glowAt(c, X, uy + 2, 9, WD.umb, .2); }
    else if (WD.rain === 'clear'){ coat('rgba(220,240,255,.35)', false, 'long'); px(c, X - cw(D.ch - 1) / 2, cTop + D.ch, 1, feet - cTop - D.ch - 1, '#19e6ff'); px(c, X + cw(D.ch - 1) / 2 - 1, cTop + D.ch, 1, feet - cTop - D.ch - 1, '#19e6ff'); px(c, X - hw / 2, hTop - 1, hw, 1, 'rgba(220,240,255,.5)'); }   // clear raincoat with LED trim
    else { coat(WD.slick, false, 'long'); for (let i = 2; i < D.ch; i += 2) px(c, X - cw(i) / 2 + 1, cTop + i, 1, 1, '#ffffff'); hat('beanie'); }   // a glossy slicker
    px(c, X - 4, feet - 2, 3, 3, '#26324a'); px(c, X + 1, feet - 2, 3, 3, '#26324a'); }                                                                                              // boots
  else if (W.cold){ coat(WD.coat, WD.style !== 'leather' && WD.style !== 'robe'); hatOn = hat(WD.hat === 'none' ? 'beanie' : WD.hat); if (!hatOn){ px(c, X - hw / 2 - 1, hTop + 2, 2, 3, WD.scarf || '#ff7be8'); px(c, X + hw / 2 - 1, hTop + 2, 2, 3, WD.scarf || '#ff7be8'); }
    px(c, X - D.c0 / 2 - 1, cTop, D.c0 + 2, 2, WD.scarf || '#e8d7a8'); }
  else if (W.cool){ coat(shade(WD.coat, .1), false); px(c, X - D.c0 / 2 - 1, cTop, D.c0 + 2, 2, WD.scarf || '#e8d7a8'); px(c, X - mir * (D.c0 / 2), cTop + 2, 1, 3, WD.scarf || '#e8d7a8'); if (WD.hat === 'bowler' || WD.hat === 'cap' || WD.hat === 'beret' || WD.hat === 'hardhat') hatOn = hat(WD.hat); }
  else if (W.hot){ shades(WD.shades === 'none' ? 'round' : WD.shades); if (WD.hat === 'hardhat' || WD.hat === 'cap') hatOn = hat(WD.hat);
    if ((t + sd) % 9 < 2.5 && !back){ const f = Math.floor(t * 8) % 2; px(c, X + mir * 7, cTop + 1, 1, 3, INK); px(c, X + mir * (f ? 6 : 7) - 1, cTop - 1, 3 + f, 2, WD.scarf || '#ff7be8'); } }
  if (tw_ && ((t + sd % 7) % 4) < 1 && !back){ const k = ((t + sd % 7) % 4); for (let j = 0; j < 3; j++) px(c, X + mir * (hw / 2 + 1 + j), hTop + 4 - Math.floor(k * 3) - (j & 1), 1, 1, rgba('#ffffff', .75 - k * .6)); }   // cold breath
  if (W.wind){ const sc = WD.scarf || '#e8d7a8'; for (let j = 0; j < 5; j++) px(c, X + D.c0 / 2 + j, cTop + 1 + (Math.floor(t * 10 + j) % 2), 1, 1, sc);   // scarf / coat streams sideways
    if (hatOn) px(c, X + mir * (hw / 2), hTop - 1, 2, 1, L.shell || '#7f9c6e'); }                                                                                  // a hand holds the hat
  const glow = L.acc === 'tail' || L.head === 'helmet' || /^(lantern|crystal|hammer)$/.test(L.tool || '');
  if (W.night && !glow){ const lc = WD.style === 'vest' || WD.rain === 'clear' ? '#19e6ff' : WD.chain ? '#e87fb6' : '#ffd166';   // night light in its own colour (tech bugs carry a cyan wand)
    px(c, X + mir * 7, cTop + 1, 2, 1, INK); px(c, X + mir * 7, cTop + 2, 2, 3, lc); glowAt(c, X + mir * 7, cTop + 3, 10, lc, .3); }
  if ((W.snow || WXS.snowAcc > .15) && o.moving){ const lp = HV.last[o.key] || (HV.last[o.key] = {x: X, y: Y}); if (Math.hypot(X - lp.x, Y - lp.y) > 5){ HV.last[o.key] = {x: X, y: Y}; if (HV.prints.length < 60) HV.prints.push({x: X + (HV.prints.length & 1 ? 1 : -2), y: Y + 5, l: 1}); } } }
function hvPrints(c, dt){ for (let i = HV.prints.length - 1; i >= 0; i--){ const f = HV.prints[i]; if ((f.l -= dt / 7) <= 0){ HV.prints.splice(i, 1); continue; } px(c, f.x, f.y, 2, 1, rgba('#8a96b0', f.l * .6)); } }

// ---- the tower in the city
function hvWins(B){ hvUnits(); const nF = HV.nF, wy0 = B.by + B.roofH + 5, wy1 = B.base - 15, fh = (wy1 - wy0 + 3) / nF, gx = 2, ww = Math.max(5, Math.floor((B.bw - 8 - 2 * gx) / 3)), wh = Math.max(4, Math.min(9, Math.floor(fh) - 3)), x00 = B.bx + Math.floor((B.bw - (3 * ww + 2 * gx)) / 2); B.hwins = [];
  for (let f = 1; f <= nF; f++) for (let s = 0; s < 3; s++) B.hwins.push({x: x00 + s * (ww + gx), y: Math.round(wy0 + (nF - f) * fh + (fh - wh) / 2), w: ww, h: wh, f, s}); }
const HV_OC = {ledger: ['#c9973a', '#8a6a2a'], wire: ['#7a4a2a', '#5a3418'], oracle: ['#e8f0ff', '#9fb8e0'], quill: ['#6a2a2a', '#3a1a1a'], lantern: ['#9fd8e8', '#6fa8b8'], pip: ['#f0f0f8', '#a0a0b0'], gleam: ['#6a2a8a', '#3a1a5a'], burrow: ['#c0643a', '#8a4224'],
  forge: ['#9aa0b0', '#6a7080'], warden: ['#b8946a', '#8a6a44'], intern: ['#d8b070', '#a07a3a'], colony: ['#c9a06a', '#7a5a34'], laundry: ['#cfd8dc', '#8a9aa0'], vacant: ['#6a5a4a', '#4a3a2a'], plain: ['#7a5a6a', '#5a3a4a']};
function hvBuilding(c, B, body, cx, fy){
  const {bx, bw, by} = B; B.hv = {l: bx + 3, r: bx + bw - 19, y: fy - 9, tank: bx + bw - 16};
  // the tower is a stack of giant found objects, one per window (each a different size/offset), with ivy between them: it replaces the plain box
  px(c, bx - 1, fy - 1, bw + 2, B.base - fy + 1, INK); px(c, bx, fy, bw, B.base - fy, '#241c2c');
  const us = hvUnits(), rg = rng(77);
  for (const w of (B.hwins || [])){ const u = us.find(q => q.floor === w.f && q.slot === w.s), lau = HV.lau && w.f === HV.lau.floor && w.s === HV.lau.slot, sty = lau ? 'laundry' : u && hvOcc(u) ? u.style : 'vacant', h = hvHash(w.f + ':' + w.s), X = w.x - 1, Y = w.y - 2 + (h % 3) - 1, W = w.w + 2, H = w.h + 3, k = HV_OC[sty] || HV_OC.plain;
    px(c, X, Y, W, H, INK); px(c, X + 1, Y + 1, W - 2, H - 2, k[0]); px(c, X + 1, Y + H - 2, W - 2, 1, k[1]);
    if (sty === 'oracle'){ px(c, X - 1, Y, W + 2, 1, '#e8f0ff'); px(c, X, Y + H - 1, 1, 1, '#241c2c'); px(c, X + W - 1, Y + H - 1, 1, 1, '#241c2c'); }          // saucer roof, rounded cup
    else if (sty === 'quill') for (let i = 0; i < 3; i++) px(c, X + 1 + (i % 2), Y + 2 + i * 3, W - 3, 1, ['#c9503a', '#4a7fb8', '#d8c070'][i]);          // book spines
    else if (sty === 'lantern'){ px(c, X + 1, Y - 1, W - 2, 2, INK); px(c, X + 2, Y - 1, W - 4, 1, '#9aa0a8'); }                                   // jar lid
    else if (sty === 'pip'){ px(c, X + 1, Y + H - 2, W - 2, 1, '#fff'); px(c, X + 1, Y + H - 3, W - 2, 1, '#c9503a'); }                              // sneaker sole
    else if (sty === 'gleam'){ px(c, X + 1, Y - 2, W - 2, 2, '#cfe8ff'); px(c, X + 1, Y - 3, W - 2, 1, INK); }                                      // open lid mirror
    else if (sty === 'burrow'){ px(c, X - 1, Y, W + 2, 2, '#d8805a'); px(c, X + (W >> 1), Y - 2, 1, 2, '#4fbf6a'); }                                // terracotta rim + sprout
    else if (sty === 'forge'){ px(c, X + W - 4, Y - 3, 3, 3, INK); px(c, X + W - 3, Y - 3, 1, 2, '#6a6a72'); }                                       // chimney
    else if (sty === 'warden') px(c, X + (W >> 1) - 1, Y, 3, H, '#d8c070');                                                                          // packing tape
    else if (sty === 'intern') px(c, X + 1, Y + 1, W - 2, 1, '#c9503a'); else if (sty === 'wire') px(c, X + W - 3, Y - 3, 1, 3, '#c9bfa8'); else if (sty === 'ledger') px(c, X + 1, Y + 1, W - 2, 1, '#e8c060'); }
  for (let i = 0; i < 40; i++){ const y = fy + 2 + Math.floor(rg() * (B.base - fy - 18)), x = rg() < .5 ? bx : bx + bw - 1; px(c, x, y, 1, 2 + Math.floor(rg() * 3), '#2e6a3a'); px(c, x + (x === bx ? 1 : -1), y + 1, 1, 1, '#4fbf6a'); }   // ivy
  px(c, bx - 1, B.base - 15, bw + 2, 15, INK); px(c, bx, B.base - 14, bw, 13, '#6a4a2a'); for (const y of [B.base - 10, B.base - 5]) px(c, bx, y, bw, 1, '#3a2614');   // ground floor: a wooden crate on its side
  for (let x = bx + 3; x < bx + bw - 2; x += 9) px(c, x, B.base - 12, 1, 1, '#c8ccd4'); for (const x of [bx + 2, bx + bw - 8]){ px(c, x, B.base - 8, 6, 4, INK); px(c, x + 1, B.base - 7, 4, 2, '#d8b070'); px(c, x + 1, B.base - 6, 4, 1, '#8a2a1a'); }   // matchbox mailboxes
  px(c, bx - 2, fy - 4, bw + 4, 4, INK); px(c, bx - 1, fy - 3, bw + 2, 2, '#b8362a'); px(c, bx - 1, fy - 3, bw + 2, 1, '#e8695a'); for (let x = bx - 1; x < bx + bw + 1; x += 3) px(c, x, fy - 1, 1, 1, '#c8ccd4');   // roof = a bottle cap
  const tx = B.hv.tank; px(c, tx, fy - 13, 12, 9, INK); px(c, tx + 1, fy - 12, 10, 8, '#c8ccd4'); px(c, tx + 1, fy - 12, 2, 8, '#e8ecf4'); px(c, tx + 2, fy - 14, 8, 1, INK); for (const [dx_, dy_] of [[4, -10], [7, -10], [5, -8], [8, -8], [4, -6]]) px(c, tx + dx_, fy + dy_, 1, 1, '#7a8090');   // water tank = a thimble
  px(c, B.hv.l, fy - 9, 1, 8, INK); px(c, B.hv.r, fy - 9, 1, 8, INK);                                                // string-light poles
  const sw = Math.min(bw, 41), sx = cx - Math.floor(sw / 2); px(c, sx, by - 10, sw, 9, INK); px(c, sx + 1, by - 9, sw - 2, 7, '#3a2a14'); px(c, sx + 1, by - 9, sw - 2, 1, '#5a4224');
  text(c, 'THE HIVE', cx, by - 7, '#ffd166', 'center', null);
  for (let k = 0; k < 3; k++){ const hx = sx + 3 + k * 3; px(c, hx, by - 3, 2, 1, '#c9973a'); }
  const dx = B.door.x; px(c, dx - 8, B.base - 15, 16, 4, INK); px(c, dx - 7, B.base - 14, 14, 2, '#c9503a'); px(c, dx - 7, B.base - 14, 14, 1, '#e8795a');   // door awning
}
function hvCity(c, B, t, dt, items){
  if (!B.hwins) return; const us = hvUnits(), dk = typeof wxDark === 'function' ? wxDark() : 0, fy = B.by + B.roofH;
  for (const w of B.hwins){ const u = us.find(q => q.floor === w.f && q.slot === w.s); let col = null;
    if (HV.lau && w.f === HV.lau.floor && w.s === HV.lau.slot) col = Math.floor(t * 2 + w.f) % 5 === 0 ? '#9ad0e8' : '#5a8aa8';
    else if (u && hvAwake(u)){ const b = BOTS.find(q => q.name === u.key); col = b ? shade(b.color, .35) : '#ffd98a'; }
    if (col){ if (dk > .25) glowAt(c, w.x + w.w / 2, w.y + w.h / 2, 8, col, .16 * dk); px(c, w.x, w.y, w.w, w.h, col); px(c, w.x, w.y, w.w, 1, shade(col, .35)); px(c, w.x + Math.floor(w.w / 2), w.y, 1, w.h, 'rgba(0,0,0,.35)'); }
    if (WXS.rain > .1 && Math.floor(t * 7 + w.x) % 2) px(c, w.x + 1 + Math.floor(t * 9 + w.y) % Math.max(1, w.w - 2), w.y + Math.floor(t * 9 + w.x) % Math.max(1, w.h - 1), 1, 2, '#9ad0ff'); }   // rain on the glass
  const h = B.hv; if (h){ const sway = Math.sin(t * (1.5 + WXS.wind * 3)) * (.5 + WXS.wind * 3), n = Math.max(3, Math.floor((h.r - h.l) / 4));   // string lights sway in the wind
    for (let i = 0; i <= n; i++){ const f = i / n, x = h.l + (h.r - h.l) * f, y = h.y + Math.sin(f * Math.PI) * (3 + WXS.wind * 2) + (f * (1 - f)) * sway * 3; px(c, x, y, 1, 1, '#3a3446');
      if (i % 2 === 1){ const k = BULBS[i % BULBS.length], on = Math.floor(t * 2 + i) % 5 !== 0; px(c, x, y + 1, 1, 2, on ? k : shade(k, -.5)); if (on && dk > .3) glowAt(c, x, y + 2, 4, k, .2 * dk); } } }
  if (WXS.snow > .3 || WXS.snowAcc > .12){ px(c, B.bx - 1, fy - 3, B.bw + 2, 2, '#f4f8ff'); px(c, B.hv.tank + 1, fy - 13, 11, 1, '#f4f8ff'); px(c, B.bx + 1, B.by - 11, Math.min(B.bw, 41) - 2, 1, '#f4f8ff'); } }   // snow on the roof
// commuters on the street (city view)
function hvRoute(Bh, Bw){ const hd = Bh.door, wd = Bw.door, hS = Math.round(Bh.streetY), wS = Math.round(Bw.streetY), pts = [[hd.x, hd.y - 2], [hd.x, hS]];
  if (hS !== wS){ const vs = (G.roads && G.roads.vs) || [], vx = vs.length ? vs.reduce((a, v) => Math.abs(v - hd.x) < Math.abs(a - hd.x) ? v : a, vs[0]) : hd.x; pts.push([vx, hS], [vx, wS]); }
  pts.push([wd.x, wS], [wd.x, wd.y - 2]); return pts; }
function hvCityWalk(c, t, dt, items){
  if (!G.blds) return; const Bh = G.blds.find(q => q.z.hivez); if (!Bh) return; hvPrints(c, dt);
  for (const n in HV.p){ const p = HV.p[n]; if (p.loc !== 'toWork' && p.loc !== 'toHome') continue; const st = ST[n], Bw = st && G.blds.find(q => q.z === st.zone); if (!st || !Bw) continue;
    const e = t - p.t0, out = p.loc === 'toWork', f = out ? (e - p.A) / p.B : e / p.B; if (f < 0 || f >= 1) continue;
    let pts = hvRoute(Bh, Bw); if (!out) pts = pts.slice().reverse(); let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const d = f * len, q = alongPts(pts, d), q2 = alongPts(pts, d + 2) || q; if (!q) continue;
    const w = {x: q[0], y: q[1], dir: q2 === q ? 2 : dirOf(q2[0] - q[0], q2[1] - q[1]), phase: d, seed: hvHash(n) % 100 / 10}, L = lookOf(n), b = st.bot;
    items.push({y: w.y, f: () => { drawChar(c, w, n, t, {pose: 'walk', col: b.color, badge: false}); if (wxUmb(w)) wxUmbrella(c, Math.round(w.x), Math.round(w.y), Math.floor(w.seed));
      hvOutfit(c, Math.round(w.x), Math.round(w.y), L, t, {dir: w.dir, key: n, moving: true, hd: Math.floor(w.phase / 2.6) & 1}); }}); } }

// ---- commute: home (Hive unit) <-> work (its station building)
function hvInPath(u){   // inside the Hive, from the unit to the front door (x relative to the building's left edge)
  const f = u.floor, lob = hvLvl(0), ax = 18 + u.slot * HVRW + 50, pts = [{x: ax, y: hvLvl(f)}];
  if (f <= 2){ pts.push({x: 16, y: hvLvl(f)}); for (let k = f; k >= 1; k--){ pts.push({x: 3, y: hvLvl(k - 1)}); if (k > 1) pts.push({x: 16, y: hvLvl(k - 1)}); } }
  else { pts.push({x: HVW - 12, y: hvLvl(f)}); pts[pts.length - 1].ride = true; pts.push({x: HVW - 12, y: lob}); }
  pts.push({x: HVW / 2, y: lob}); return pts; }
function hvRev(pts){ const n = pts.length, r = pts.slice().reverse().map(q => ({x: q.x, y: q.y})); for (let i = 0; i < n - 1; i++) if (pts[i].ride) r[n - 2 - i].ride = true; return r; }
function hvAlong(pts, d){ for (let i = 1; i < pts.length; i++){ const a = pts[i - 1], b = pts[i], seg = Math.hypot(b.x - a.x, b.y - a.y); if (d <= seg){ const k = seg ? d / seg : 0; return {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ride: !!a.ride, dx: b.x - a.x}; } d -= seg; }
  const z = pts[pts.length - 1]; return {x: z.x, y: z.y, ride: false, dx: 0}; }
function hvGo(p, u, kind, t){
  let pts = hvInPath(u); if (kind === 'toHome') pts = hvRev(pts); let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  Object.assign(p, {loc: kind, t0: t, path: pts, A: Math.max(2, len / HVSPD) + (kind === 'toWork' ? .6 : 0), B: 13, idle: 0});   // toWork: the first 0.6 s is the change behind the closet screen
  for (let i = CH.walk.length - 1; i >= 0; i--) if (CH.walk[i].key === u.key) CH.walk.splice(i, 1); }   // no street stroll while commuting
function hvTick(t, dt){
  if (!BOTS.length) return; const us = hvUnits();
  for (const u of us){ const b = BOTS.find(q => q.name === u.key); if (!b) continue; const n = b.name, want = hvWant(b), p = HV.p[n];
    if (!p){ HV.p[n] = {loc: hvAway(n) ? 'party' : want ? 'work' : 'home', t0: 0, idle: 0, A: 3, B: 13}; continue; }   // page load: start where the bug belongs, no walking from a random spot
    if (hvAway(n)){ p.loc = 'party'; continue; }
    if (p.loc === 'party'){ p.loc = 'work'; p.idle = HV_GRACE + 1; }   // back from the Sky Deck: straight home
    if (p.loc === 'home'){ if (want && !nlOut(n)) hvGo(p, u, 'toWork', t); }   // out at a hangout: it walks back to its room first (night.js), then goes to work
    else if (p.loc === 'work'){ p.idle = want ? 0 : p.idle + dt; if (p.idle > nlGrace()) hvGo(p, u, 'toHome', t); }   // at night the grace is short: nobody idles at a station then
    else if (t - p.t0 >= p.A + p.B){ p.loc = p.loc === 'toWork' ? 'work' : 'home'; if (p.loc === 'home') p.hc = t; } }   // hc = arrival time (the 0.6 s change into home clothes)
  if (us.some(u => u.key === 'foreman')){ const fp = HV.p.foreman || (HV.p.foreman = {loc: hvForeAt() ? 'work' : 'home', idle: 0});   // the Foreman has no building: it works at the exit while thinking, else goes home after a grace
    if (typeof THINKING !== 'undefined' && THINKING){ fp.idle = 0; if (fp.loc === 'home'){ if (nlOut('foreman')) fp.chg = null; else { if (fp.chg == null) fp.chg = t; if (t - fp.chg >= .6){ fp.loc = 'work'; fp.chg = null; } } } else fp.loc = 'work'; }
    else { fp.chg = null; if (fp.loc === 'work'){ fp.idle += dt; if (fp.idle > nlGrace()){ fp.loc = 'home'; fp.hc = t; } } } }
  HV.roof = {};
  const el = HV.el; if (!el.y) el.y = el.tgt = hvLvl(0); if (t > el.nx){ el.nx = t + 10 + Math.random() * 14; el.tgt = hvLvl(Math.floor(Math.random() * (HV.nF + 1))); }
  el.y += (el.tgt - el.y) * Math.min(1, dt * 1.6); }

// ---- inside the Hive
function hvHit(x, y){ for (const r of HV.rects) if (inR(r, x, y)) return r.u; return null; }
if ($('mapc')){
  $('mapc').addEventListener('mousemove', e => { if (!hvIs(VIEW)) return; const r = $('mapc').getBoundingClientRect(), u = hvHit((e.clientX - r.left) / G.S, (e.clientY - r.top) / G.S); HV.hov = u; if (u && hvOcc(u)) $('mapc').style.cursor = 'pointer'; });
  $('mapc').addEventListener('click', e => { if (!hvIs(VIEW)) return; const r = $('mapc').getBoundingClientRect(), u = hvHit((e.clientX - r.left) / G.S, (e.clientY - r.top) / G.S), o = u && hvOcc(u); if (!o) return; SFX.click();
    if (o === 'ants') return hvAntCard(); if (o === 'interns'){ chCard(u.interns[0].toLowerCase(), 'hub', u.interns[0]); return hvCardOff(u); } chCard(u.key, o === 'bot' ? 'station' : 'x'); hvCardOff(u); }); }
function hvStatic(c, r){ px(c, 0, 0, G.W, G.H, '#14101c'); px(c, 0, 0, G.W, HDR - 1, '#16111f'); px(c, 0, HDR - 1, G.W, 1, INK); box(c, G.back.x, G.back.y, G.back.w, G.back.h, '#2c2238'); }
const hvP = (c, rx, ry) => (x, y, w, h, k) => px(c, rx + x, ry + y, w, h, k);
function hvBed(c, rx, ry, col){ const P = hvP(c, rx, ry); P(57, 18, 2, 14, '#5a3a22'); P(58, 29, 24, 3, '#6a4a2a'); P(60, 32, 2, 1, INK); P(78, 32, 2, 1, INK); P(59, 26, 22, 3, shade(col, -.1)); P(59, 26, 22, 1, shade(col, .3)); P(59, 24, 6, 2, '#f4ecd8'); }
const HV_ART = {
  colony(c, rx, ry, t, P){   // ant farm cutaway: dirt, tunnels + chambers (food store, hook chamber, shaft, bunk chamber)
    for (let i = 0; i < 70; i++){ const h = hvHash('dirt' + i); P(2 + h % 86, 2 + (h >> 7) % 36, 1, 1, i % 3 ? '#4a2e1c' : '#7a5a3a'); if (i % 9 === 0) P(2 + (h >> 3) % 84, 2 + (h >> 9) % 34, 2, 1, '#8a8a8a'); }   // soil speckles + pebbles
    const T = (x, y, w, h) => { P(x - 1, y - 1, w + 2, h + 2, '#3a2414'); P(x, y, w, h, '#1c120c'); P(x, y + h - 1, w, 1, '#2e1c10'); };
    T(4, 2, 26, 10); T(30, 3, 16, 9); T(46, 2, 26, 10); T(34, 12, 6, 9); T(6, 20, 40, 9); T(46, 18, 26, 11);
    P(20, 11, 6, 1, '#1c120c');   // food store: crumbs, a seed, a sugar cube
    for (const [x, y, k] of [[6, 10, '#e8dcc0'], [8, 10, '#c9973a'], [9, 9, '#e8dcc0'], [11, 10, '#d8a040'], [12, 10, '#e8dcc0'], [14, 10, '#c9973a'], [7, 9, '#c9973a'], [16, 10, '#e8dcc0']]) P(x, y, 1, 1, k);
    P(5, 10, 1, 1, '#a0522d'); P(15, 9, 2, 1, '#a0522d');
    P(20, 6, 7, 6, INK); P(21, 7, 5, 4, '#f4f0e8'); P(21, 7, 5, 1, '#ffffff'); P(25, 7, 1, 4, '#cfc8b8'); P(21, 10, 5, 1, '#cfc8b8'); if (Math.floor(t * 1.5) % 3 === 0){ P(19, 5, 1, 1, '#fff'); P(27, 7, 1, 1, '#fff'); }
    P(50, 9, 9, 3, '#6a5a4a'); P(51, 9, 7, 1, '#8a7a6a');   // pebble seat by the hook
    P(63, 2, 1, 3, '#8a6a3a'); P(63, 5, 1, 1, '#c9ccd1'); P(64, 5, 2, 1, '#c9ccd1'); P(66, 4, 1, 2, '#c9ccd1');   // the satchel hook (the satchel itself hangs on it when the courier is home)
    P(48, 26, 22, 3, INK); P(49, 26, 20, 2, '#4a8a3a'); P(49, 26, 20, 1, '#7acf5a'); P(48, 25, 4, 1, '#c8e0a0');   // bunk: a leaf mattress
    const g = .5 + .5 * Math.sin(t * 1.3); P(70, 19, 2, 2, '#7cf0c8'); glowAt(c, rx + 71, ry + 20, 8, '#7cf0c8', .08 + .06 * g); },   // glow-fungus night light
  war(c, rx, ry, t, P, L, D, T){   // the Warlord's quarters: campaign banner, battle-map table with little flags, P&L chart, megaphone on its stand
    P(5, 3, 13, 19, INK); P(6, 4, 11, 17, '#8a1f2c'); P(6, 4, 11, 1, '#ffd166'); P(6, 19, 11, 1, '#ffd166'); P(10, 8, 3, 6, '#ffd166'); P(9, 10, 5, 2, '#ffd166');   // banner + star
    P(28, 20, 30, 3, INK); P(29, 20, 28, 2, '#5a3a22'); P(30, 23, 2, 9, '#3a2416'); P(54, 23, 2, 9, '#3a2416');   // map table
    P(30, 18, 26, 2, '#c8b88a'); for (let i = 0; i < 5; i++){ const x = 32 + i * 5, up = (i + Math.floor(t * .3)) % 3; P(x, 15, 1, 3, '#e8dcc0'); P(x + 1, 15, 2, 1, up ? '#7cf0a0' : '#ff6b6b'); }   // flags on the map
    P(60, 4, 17, 11, INK); P(61, 5, 15, 9, '#0f0b16'); [3, 5, 4, 7, 6, 8].forEach((h, i) => P(62 + i * 2, 13 - h, 1, h, i === 2 ? '#ff6b6b' : '#7cf0a0'));   // P&L chart
    P(66, 22, 1, 10, '#8a6a40'); P(64, 31, 5, 1, '#8a6a40'); P(65, 19, 4, 3, INK); P(66, 20, 3, 1, '#c9973a'); P(69, 18, 2, 5, '#c9973a'); },   // megaphone stand
  ledger(c, rx, ry, t, P){ for (let x = 0; x < 90; x += 6) P(x, 0, 1, 32, '#3b2a1c'); P(0, 12, 90, 1, '#3b2a1c');
    P(4, 17, 16, 15, INK); P(5, 18, 14, 13, '#5d6770'); P(6, 19, 12, 11, '#7a8791'); P(11, 23, 4, 4, INK); P(12, 24, 2, 2, '#c9973a'); P(16, 28, 2, 1, '#ffd166');   // small safe
    P(34, 3, 11, 11, INK); P(35, 4, 9, 9, '#e8dcc0'); P(39, 5, 1, 4, INK); P(39, 8, 3, 1, INK); P(39 + Math.round(Math.cos(t * 2) * 3), 8 + Math.round(Math.sin(t * 2) * 3), 1, 1, '#ff5a4a');   // ticker clock
    P(24, 16, 26, 3, '#10201a'); for (let i = 0; i < 12; i++) if ((i + Math.floor(t * 4)) % 3 === 0) P(25 + i * 2, 17, 1, 1, '#7cf0a0');
    P(28, 25, 28, 3, '#9a7040'); P(28, 28, 28, 1, '#5a3a20'); P(29, 29, 2, 3, '#5a3a20'); P(53, 29, 2, 3, '#5a3a20'); P(32, 22, 7, 3, '#f4ecd8'); P(33, 23, 5, 1, '#4778a8'); P(48, 17, 1, 8, INK); P(45, 15, 7, 3, '#ffd166'); glowAt(c, rx + 48, ry + 20, 12, '#ffd166', .12); },
  wire(c, rx, ry, t, P, L){ L(0, 6, 20, 14, '#ff5a4a'); L(20, 14, 8, 22, '#ff5a4a'); L(30, 4, 44, 16, '#4fa3ff'); L(44, 16, 34, 26, '#4fa3ff'); L(10, 2, 18, 9, '#7cf0a0'); L(18, 9, 40, 12, '#7cf0a0'); L(50, 20, 56, 8, '#ffd166');
    P(4, 24, 44, 3, '#8a7a5a'); P(4, 27, 44, 1, '#4a3a2c'); P(5, 28, 2, 4, '#4a3a2c'); P(45, 28, 2, 4, '#4a3a2c'); P(10, 21, 8, 3, '#2e8a4a'); P(11, 22, 1, 1, '#ffd166'); P(14, 22, 1, 1, '#ffd166'); L(22, 22, 28, 19, '#c9bfa8'); P(28, 18, 1, 1, '#ff9f1c'); P(36, 20, 5, 4, '#ff9f1c');
    for (let i = 0; i < 12; i++){ const x = 2 + i * 7, y = 3 + Math.round(Math.sin(i * .9) * 1.5); P(x, y, 6, 1, '#3a3446'); const k = BULBS[i % 6], on = Math.floor(t * 2 + i) % 5; P(x + 3, y + 1, 1, 2, on ? k : shade(k, -.5)); } },
  oracle(c, rx, ry, t, P, L, D, T, r){ for (let i = 0; i < 26; i++){ const x = Math.floor(r() * 88), y = Math.floor(r() * 14); P(x, y, 1, 1, (i + Math.floor(t * 2)) % 7 ? '#e8d7ff' : '#7a6aa0'); }
    L(8, 4, 20, 9, '#5a4a90'); L(20, 9, 34, 5, '#5a4a90'); L(34, 5, 52, 11, '#5a4a90'); D(76, 9, 4, '#d8d0f0'); D(77, 8, 3, '#241838');
    P(22, 26, 26, 2, '#7a4a8a'); P(24, 28, 2, 4, '#4a2a5a'); P(44, 28, 2, 4, '#4a2a5a'); P(33, 25, 7, 1, '#c9973a'); D(36, 22, 4, '#8a6af0'); P(34, 20, 2, 1, '#fff'); glowAt(c, rx + 36, ry + 22, 16, '#8a6af0', .26);
    for (const [x, h] of [[8, 10], [14, 6], [50, 8]]){ P(x, 32 - h, 2, h, '#f4ecd8'); P(x, 31 - h - (Math.floor(t * 8 + x) % 3 === 0 ? 1 : 0), 2, 2, '#ffd166'); glowAt(c, rx + x + 1, ry + 31 - h, 8, '#ffb627', .16); } },
  quill(c, rx, ry, t, P, L, D, T, r){ P(0, 0, 34, 32, '#3a2a1e'); for (let y = 0; y < 32; y += 8){ P(1, y + 7, 32, 1, '#5a3a22'); for (let x = 2; x < 32;){ const w = 2 + Math.floor(r() * 2), h = 4 + Math.floor(r() * 3); P(x, y + 7 - h, w, h, ['#c9503a', '#4a7fb8', '#d8c070', '#3f8f6a', '#8a5ab0', '#e8dcc0'][Math.floor(r() * 6)]); x += w; } }
    P(38, 6, 28, 16, '#6a4a2a'); P(39, 7, 26, 14, '#1f3a30'); P(41, 10, 12, 1, '#d8e8dc'); P(41, 13, 18, 1, '#d8e8dc'); P(41, 16, 8, 1, '#d8e8dc'); P(55, 15, 6, 3, '#d8e8dc'); P(39, 22, 26, 1, '#6a4a2a');
    P(54, 14, 1, 18, INK); P(51, 11, 7, 3, '#ffd166'); P(52, 10, 5, 1, '#ffd166'); glowAt(c, rx + 54, ry + 16, 14, '#ffd166', .16); },
  lantern(c, rx, ry, t, P, L, D){ P(4, 4, 16, 12, INK); P(5, 5, 14, 10, '#d9c89a'); L(6, 12, 10, 8, '#a0522d'); L(10, 8, 16, 12, '#a0522d'); P(15, 11, 2, 2, '#c0392b'); P(24, 6, 12, 8, INK); P(25, 7, 10, 6, '#cdb98a'); P(27, 9, 6, 1, '#8a6a3a'); P(27, 11, 4, 1, '#8a6a3a');
    D(48, 11, 6, INK); D(48, 11, 5, '#e8dcc0'); const a = Math.sin(t * .6) * .6; L(48, 11, 48 + Math.round(Math.sin(a) * 4), 11 - Math.round(Math.cos(a) * 4), '#c0392b'); P(48, 6, 1, 1, INK);
    P(6, 24, 22, 8, INK); P(7, 25, 20, 6, '#7a4a2a'); P(12, 25, 2, 6, '#c9973a'); P(22, 25, 2, 6, '#c9973a'); P(17, 27, 2, 2, '#ffd166'); P(9, 27, 3, 2, '#4fa3ff'); P(40, 4, 1, 8, INK); P(38, 12, 5, 6, '#ffb627'); P(39, 13, 3, 4, '#fff1a8'); glowAt(c, rx + 40, ry + 15, 14, '#ffb627', .2); },
  pip(c, rx, ry, t, P){ P(4, 4, 12, 14, INK); P(5, 5, 10, 12, '#ff7be8'); P(9, 9, 2, 2, '#fff1a8'); P(8, 8, 4, 1, '#fff1a8'); P(20, 5, 10, 8, INK); P(21, 6, 8, 6, '#4fa3ff'); P(22, 9, 6, 1, '#e8f4ff');
    P(6, 24, 16, 8, INK); P(7, 23, 14, 8, '#ff9f1c'); P(9, 22, 10, 2, '#ffb050'); P(26, 28, 4, 4, '#ff5a4a'); P(30, 28, 4, 4, '#4fa3ff'); P(28, 24, 4, 4, '#ffd166'); P(36, 29, 4, 3, '#7cf0a0');
    for (let i = 0; i < 14; i++){ const h = Math.floor(i * .6) + 1; P(42 + i, 32 - h, 1, h, '#8a6a4a'); } P(42, 31, 14, 1, '#5a4430'); P(46, 22, 7, 1, '#ff5a4a'); P(46, 23, 1, 1, INK); P(52, 23, 1, 1, INK); },
  gleam(c, rx, ry, t, P){ P(14, 32, 40, 5, '#8a1f3a'); P(16, 33, 36, 1, '#c9973a'); P(16, 35, 36, 1, '#c9973a');
    for (const k of [4, 26]){ P(k, 12, 18, 20, INK); P(k + 1, 13, 16, 18, '#2b3f58'); P(k + 2, 14, 1, 12, '#9fd8ff'); P(k + 1, 22, 16, 1, '#c9bfd8'); P(k + 4, 18, 3, 3, '#ff6b9a'); P(k + 9, 19, 3, 3, '#7cf0c8'); P(k + 6, 27, 4, 3, '#ffd166'); if (Math.floor(t * 3 + k) % 4 === 0) P(k + 5, 17, 1, 1, '#fff'); }
    P(48, 6, 12, 24, INK); P(49, 7, 10, 22, '#c9973a'); P(50, 8, 8, 20, '#9fb4d0'); line(c, rx + 51, ry + 10, rx + 55, ry + 16, '#e8f4ff'); },
  burrow(c, rx, ry, t, P, L, D, T, r){ for (let i = 0; i < 46; i++) P(Math.floor(r() * 89), Math.floor(r() * 32), 1, 1, r() < .5 ? '#5a4330' : '#3a2a1c');
    D(14, 24, 10, '#1a110a'); D(14, 24, 8, '#120a06'); P(26, 28, 14, 4, '#5a4330'); P(29, 26, 8, 2, '#5a4330');
    for (let i = 0; i < 7; i++){ const x = 4 + Math.floor(r() * 50), h = 4 + Math.floor(r() * 8); P(x, 0, 1, h, '#7a5a3a'); P(x + 1, h - 2, 1, 2, '#7a5a3a'); }
    P(45, 6, 1, 4, INK); P(42, 10, 8, 3, '#ffd166'); P(43, 9, 6, 1, '#ffd166'); P(49, 11, 2, 2, '#fff1a8'); glowAt(c, rx + 50, ry + 12, 14, '#ffd166', .22); },
  forge(c, rx, ry, t, P){ for (let y = 0; y < 32; y += 4) for (let x = (y >> 2 & 1) * 5; x < 90; x += 10) P(x, y, 1, 4, '#241c1e'); P(14, 0, 6, 14, '#5a4030');
    P(4, 14, 26, 18, INK); P(5, 15, 24, 16, '#6a4a3a'); P(10, 20, 14, 12, '#1a0f0a'); const fl = Math.floor(t * 9) % 3; P(12, 27 - fl, 4, 5 + fl, '#ff5a1f'); P(16, 25 - (fl === 1 ? 1 : 0), 4, 7, '#ff9f1c'); P(19, 27, 3, 5, '#ffd166'); glowAt(c, rx + 17, ry + 26, 24, '#ff7a1a', .28);
    P(34, 26, 14, 3, INK); P(35, 26, 12, 2, '#8a8fa0'); P(32, 26, 3, 1, '#8a8fa0'); P(38, 29, 6, 3, '#5a5f70');
    P(52, 12, 32, 2, '#7a5a3a'); for (const x of [56, 66, 76]){ P(x, 6, 6, 6, '#2a2228'); P(x + 1, 7, 4, 4, '#3a3036'); } },
  warden(c, rx, ry, t, P, L, D, T){ for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++){ const x = 4 + i * 13, y = 9 + j * 12; P(x, y, 10, 11, '#7a5a3a'); P(x + 1, y + 2, 8, 8, '#e8dcc0'); P(x + 3, y, 4, 2, '#9a8fae'); P(x + 2, y + 4, 6, 1, '#9a8fae'); P(x + 2, y + 6, 5, 1, '#9a8fae'); P(x + 2, y + 8, 1, 1, '#7cf0a0'); }
    P(45, 10, 34, 18, INK); P(46, 11, 32, 16, '#e8dcc0'); T('HOUSE', 62, 13, '#2a1a14', 'center'); T('RULES', 62, 20, '#8a1f1f', 'center'); P(36, 9, 1, 3, INK); P(34, 12, 5, 4, '#ffd166'); P(35, 12, 3, 1, '#fff1a8'); P(36, 16, 1, 1, INK); },
  intern(c, rx, ry, t, P){ P(4, 8, 2, 24, '#6a4a2a'); P(30, 8, 2, 24, '#6a4a2a'); P(4, 14, 28, 2, '#6a4a2a'); P(6, 11, 24, 3, '#7fb0d6'); P(6, 9, 6, 2, '#f4ecd8'); P(4, 26, 28, 2, '#6a4a2a'); P(6, 23, 24, 3, '#7cf0a0'); P(6, 21, 6, 2, '#f4ecd8');
    P(35, 25, 12, 7, INK); P(36, 24, 10, 7, '#ff9f1c'); P(48, 26, 18, 2, '#6a4a2a'); P(50, 23, 14, 3, '#ffb36b'); P(50, 21, 5, 2, '#f4ecd8'); P(49, 28, 1, 4, '#6a4a2a'); P(65, 28, 1, 4, '#6a4a2a');
    P(68, 8, 14, 24, INK); P(69, 9, 12, 22, '#cfd8dc'); P(69, 18, 12, 1, '#8a9aa0'); P(79, 12, 1, 4, '#8a9aa0'); P(71, 11, 3, 3, '#ffd166'); P(75, 12, 3, 3, '#ff7be8'); P(72, 21, 3, 3, '#7cf0a0'); P(76, 22, 3, 3, '#4fa3ff'); },
  plain(c, rx, ry, t, P, L, D, T, r, u){ const b = BOTS.find(q => q.name === u.key), col = b ? b.color : '#9a8fae'; P(8, 6, 10, 12, INK); P(9, 7, 8, 10, col); P(11, 10, 4, 4, shade(col, .4)); P(24, 25, 22, 2, '#8a7a5a'); P(25, 27, 2, 5, '#5a4a38'); P(43, 27, 2, 5, '#5a4a38'); P(30, 21, 8, 4, '#2a2a3a'); P(31, 22, 6, 2, shade(col, -.1)); },
  vacant(c, rx, ry, t, P, L, D, T){ P(26, 10, 34, 12, INK); P(27, 11, 32, 10, '#c9973a'); T('TO LET', 43, 14, '#2a1a10', 'center'); P(8, 28, 12, 4, '#3a343e'); P(60, 26, 6, 6, '#3a343e'); },
  laundry(c, rx, ry, t, P, L, D, T){ T('LAUNDRY', 45, 5, '#9fd8ff', 'center');
    for (let i = 0; i < 3; i++){ const x = 8 + i * 22; P(x, 12, 18, 20, INK); P(x + 1, 13, 16, 18, '#cfd8dc'); P(x + 2, 14, 6, 2, '#4a5560'); P(x + 11, 14, 2, 2, '#ff5a4a'); D(x + 9, 24, 6, INK); D(x + 9, 24, 5, '#2a3a4a'); const a = t * 5 + i * 2; P(x + 9 + Math.round(Math.cos(a) * 3), 24 + Math.round(Math.sin(a) * 3), 2, 2, i === 1 ? '#ff7be8' : '#e8f4ff'); }
    P(72, 26, 14, 6, '#c9bfa8'); P(74, 23, 10, 4, '#ff7be8'); P(77, 22, 5, 2, '#4fa3ff'); } };
const HV_SL = {};   // sleep scenes per bug: declared here (above hvRoom, its first use), filled in further down
function hvRoom(c, u, rx, ry, t){  // static decor of one unit (room is 90 x 38; floor line at y = 32)
  const P = hvP(c, rx, ry), L = (a, b, d, e, k) => line(c, rx + a, ry + b, rx + d, ry + e, k), D = (x, y, r, k) => disc(c, rx + x, ry + y, r, k), T = (s, x, y, k, al) => text(c, s, rx + x, ry + y, k, al, null);
  const sty = u.lau ? 'laundry' : hvOcc(u) ? u.style : 'vacant', S = HV_STY[sty] || HV_STY.plain, art = HV_ART[sty] || HV_ART.plain, b = BOTS.find(q => q.name === u.key);
  P(0, 0, 90, 32, S[0]); P(0, 32, 90, 6, S[1]); P(0, 32, 90, 1, shade(S[1], .3)); art(c, rx, ry, t, P, L, D, T, rng(hvHash(sty) + 3), u);
  const slp = !!HV_SL[sty] && hvBugsOf(u).some(q => q.home && hvAsleepT(q.sk));   // asleep: the bug's own bed/pose is drawn by hvBug instead of the plain bed
  if (hvOcc(u) && sty !== 'intern' && sty !== 'colony' && !slp) hvBed(c, rx, ry, b ? b.color : '#7fb0d6');
  P(82, 14, 7, 18, INK); P(83, 15, 5, 16, '#6a4a2a'); P(84, 24, 1, 1, '#ffd166');                                    // door + brass name plate
  const pw = 15; P(89 - pw, 1, pw, 7, INK); P(90 - pw, 2, pw - 2, 5, '#c9973a'); hvRunes(c, rx + 91 - pw, ry + 2, u.lau ? 'laundry' : hvOcc(u) ? u.key : 'vacant', '#2a1a10');   // rune plate (no written names)
  P(0, 0, 90, 1, INK); P(0, 0, 1, 38, INK); P(89, 0, 1, 38, INK); P(0, 37, 90, 1, INK); (HV_FR[sty] || HV_FR.vacant)(c, rx, ry, t, P, D); }
// ---- each unit is a giant found object: its rim / lid / handle sticks out of the 90x38 room (5 px of headroom above, y = -5..-1) and over its edges
const HV_BG = '#1c1626';
const HV_FR = {
  colony(c, rx, ry, t, P){ P(-1, -2, 92, 3, INK); P(0, -1, 90, 1, '#9fd8e8'); P(0, 0, 90, 1, '#6fa8b8'); P(4, -1, 22, 1, '#ffffff'); P(30, -1, 3, 1, '#ffffff');   // a giant glass jar on its side: glass rim + highlight
    P(-1, 36, 92, 3, INK); P(0, 36, 90, 1, '#6fa8b8'); P(0, 37, 90, 1, '#4a7890');
    P(2, 2, 2, 34, 'rgba(220,245,255,.16)'); P(5, 4, 1, 14, 'rgba(255,255,255,.2)'); P(5, 20, 1, 3, 'rgba(255,255,255,.2)'); P(86, 2, 2, 34, 'rgba(120,180,210,.14)');   // glass sheen
    P(58, -7, 16, 6, INK); P(59, -6, 14, 5, '#c9a06a'); P(59, -6, 14, 1, '#e0bc84'); P(59, -2, 14, 1, '#8a6a3a'); P(62, -4, 1, 1, '#8a6a3a'); P(67, -5, 1, 1, '#8a6a3a'); P(70, -3, 1, 1, '#8a6a3a'); P(60, -2, 12, 2, '#9fd8e8'); },   // cork lid sticking up
  war(c, rx, ry, t, P){ P(-1, -2, 92, 3, INK); P(0, -1, 90, 1, '#6b7a3a'); P(0, 0, 90, 1, '#4a5628'); for (let x = 4; x < 90; x += 10) P(x, -1, 1, 1, '#c9cf9a');   // a giant toy-soldier tin: olive rim with rivets
    P(8, -6, 3, 5, '#4a5628'); P(8, -7, 3, 1, '#c9973a'); P(9, -5, 1, 1, '#f4ecd8'); P(76, -5, 10, 3, INK); P(77, -4, 8, 1, '#8a1f2c'); },   // a toy soldier on the lid + the label
  ledger(c, rx, ry, t, P){ P(-1, -2, 92, 3, INK); P(0, -1, 90, 1, '#e8c060'); P(0, 0, 90, 1, '#c9973a'); P(36, 34, 18, 3, INK); P(37, 34, 16, 1, '#e8c060'); P(37, 35, 16, 1, '#8a6a2a');   // brass-trimmed cash drawer + pull
    P(6, -4, 6, 2, '#ffd166'); P(7, -5, 4, 1, '#ffd166'); P(6, -3, 6, 1, '#c9973a'); P(70, -4, 12, 3, '#7cc88a'); P(70, -4, 12, 1, '#a8e8b0'); },
  wire(c, rx, ry, t, P){ P(0, -1, 90, 1, '#7a4a2a'); P(2, -2, 86, 1, INK); for (let i = 0; i < 4; i++){ const on = Math.floor(t * 1.5 + i) % 6 !== 0; P(10 + i * 7, -4, 4, 3, INK); P(11 + i * 7, -4, 2, 2, on ? '#ff9f1c' : '#6a3a14'); }   // tubes glow through the case
    P(60, 33, 28, 4, INK); P(61, 34, 10, 2, '#e8dcc0'); P(65 + Math.round(Math.sin(t * .4) * 3), 34, 1, 2, '#ff5a4a'); P(74, 34, 4, 3, '#c9973a'); P(81, 34, 4, 3, '#c9973a'); L2(c, rx + 78, ry - 1, rx + 86, ry - 5, '#c9bfa8'); },
  oracle(c, rx, ry, t, P){ P(-4, -3, 98, 3, INK); P(-3, -2, 96, 1, '#e8f0ff'); P(-2, -1, 94, 1, '#9fb8e0'); P(0, 0, 90, 1, '#e8f0ff');   // saucer roof + cup rim
    P(0, 36, 2, 2, HV_BG); P(88, 36, 2, 2, HV_BG); P(0, 35, 1, 1, HV_BG); P(89, 35, 1, 1, HV_BG); P(86, 4, 1, 1, '#e8d7ff'); P(4, 20, 1, 1, '#e8d7ff');
    if (WXS.rain > .1) for (let i = 0; i < 3; i++){ const k = (t * 1.3 + i / 3) % 1; P(18 + i * 30, -1 + Math.round(k * 5), 1, 2, '#9ad0ff'); } },   // rain drips off the rim
  quill(c, rx, ry, t, P){ P(0, -3, 90, 1, '#e8dcc0'); P(0, -2, 90, 1, '#c8bca0'); P(0, -1, 90, 1, '#6a2a2a'); P(-1, -4, 6, 2, '#4a7fb8'); P(30, -4, 5, 2, '#d8c070'); P(60, -4, 8, 2, '#3f8f6a');   // a stack of books: staggered spines
    P(20, 38, 3, 5, '#c9503a'); P(21, 42, 1, 1, INK); P(0, 1, 2, 36, '#5a1f1f'); P(88, 1, 2, 36, '#5a1f1f'); },
  lantern(c, rx, ry, t, P){ P(6, -5, 78, 5, INK); P(7, -4, 76, 3, '#9aa0a8'); P(8, -4, 74, 1, '#c8ccd4'); for (let x = 10; x < 82; x += 4) P(x, -2, 1, 2, '#6a7078');   // glass jar on its side, lid on top
    P(2, 4, 1, 22, 'rgba(255,255,255,.22)'); P(3, 4, 1, 6, 'rgba(255,255,255,.35)'); if (WXS.snow > .3 || WXS.snowAcc > .12) P(7, -5, 76, 1, '#f4f8ff'); },
  pip(c, rx, ry, t, P){ for (let i = 0; i < 6; i++){ P(6 + i * 5, -4, 4, 1, '#f4f4f8'); P(6 + i * 5 + (i & 1 ? 0 : 3), -3, 1, 2, '#f4f4f8'); } P(5, -5, 1, 5, INK); P(35, -5, 1, 5, INK);   // laces
    P(1, 33, 88, 4, '#f0f0f8'); P(1, 35, 88, 1, '#c9503a'); P(1, 36, 88, 1, '#a0a0b0'); P(0, 0, 90, 2, '#3a4a6a'); },
  gleam(c, rx, ry, t, P){ P(10, -5, 70, 5, INK); P(11, -4, 68, 3, '#6a2a8a'); P(14, -4, 62, 2, '#cfe8ff'); P(14, -4, 62, 1, '#fff'); if (Math.floor(t * 1.2) % 4 === 0) P(30 + Math.floor(t * 7) % 30, -4, 2, 1, '#fff');   // open lid with a mirror
    P(0, 1, 90, 2, '#8a1f3a'); P(0, 33, 90, 4, '#4a1a5a'); P(0, 33, 90, 1, '#c9973a'); },
  burrow(c, rx, ry, t, P){ P(-1, -4, 92, 4, INK); P(0, -3, 90, 3, '#b8603a'); P(0, -3, 90, 1, '#d8805a'); P(0, -1, 90, 1, '#8a4224'); P(44, -5, 1, 2, '#3f8f6a'); P(42, -5, 2, 1, '#4fbf6a'); P(45, -4, 3, 1, '#4fbf6a'); if (Math.sin(t * 2) > .3) P(48, -5, 1, 1, '#4fbf6a');   // flowerpot rim + sprout
    P(0, 30, 90, 8, '#8a4224'); P(0, 30, 90, 1, '#b8603a'); },
  forge(c, rx, ry, t, P){ P(-1, -2, 92, 2, '#c8ccd4'); P(0, 0, 90, 1, '#8a90a0'); P(70, -5, 7, 4, INK); P(71, -5, 5, 4, '#6a6a72'); for (let i = 0; i < 3; i++){ const k = (t * .8 + i / 3) % 1; P(72 + Math.round(Math.sin(t + i) * 2), -6 - Math.round(k * 4), 2, 2, rgba('#9a9aa8', .6 - k * .5)); }   // tin can + soldered chimney
    P(0, 12, 90, 1, '#8a90a0'); P(0, 26, 90, 1, '#8a90a0'); for (const [x, y] of [[86, 6], [84, 18], [86, 22]]) P(x, y, 1, 1, Math.floor(t * 6 + x) % 3 ? '#ff9f1c' : '#ffd166'); },   // forge glow through holes
  warden(c, rx, ry, t, P){ P(-1, -3, 46, 3, '#a8845a'); P(0, -3, 44, 1, '#c8a47a'); P(46, -4, 45, 4, '#b8946a'); P(46, -4, 45, 1, '#d8b48a'); P(38, -3, 12, 3, '#d8c070'); P(0, 33, 90, 4, '#a8845a'); P(0, 33, 90, 1, '#8a6a44'); P(28, 35, 34, 1, '#d8c070');   // cardboard flaps + tape
    P(3, 2, 2, 2, '#c8ccd4'); },
  intern(c, rx, ry, t, P){ P(0, -3, 90, 3, INK); P(1, -2, 88, 2, '#c9503a'); for (let x = 3; x < 88; x += 4) P(x, -2, 1, 1, '#6a1a10'); P(0, 12, 90, 1, '#a07a3a'); P(0, 25, 90, 1, '#a07a3a'); },   // matchbox striker strips
  plain(c, rx, ry, t, P){ P(0, -1, 90, 1, '#8a6a3a'); }, vacant(c, rx, ry, t, P){ P(0, -1, 90, 1, '#6a5a4a'); }, laundry(c, rx, ry, t, P){ P(0, -1, 90, 1, '#8a9aa0'); P(0, -2, 90, 1, INK); } };
const L2 = (c, a, b, d, e, k) => line(c, a, b, d, e, k);
// ---- own sleep scene per bug (furniture + pose + animation). Bg(x, y, opts) draws the bug; a 'sleep' pose y is the surface it lies on.
Object.assign(HV_SL, {
  ledger(c, rx, ry, t, P, D, Bg, Z){ P(52, 8, 26, 24, INK); P(53, 9, 24, 23, '#6a2a2a'); P(55, 11, 20, 9, '#7e3636'); Bg(65, 29, {pose: 'idle', q: false}); P(55, 24, 20, 8, '#8a3a3a'); P(52, 20, 4, 12, INK); P(53, 21, 2, 11, '#9a4a4a'); P(74, 20, 4, 12, INK); P(75, 21, 2, 11, '#9a4a4a');   // wingback armchair
    P(60, 12, 10, 9, '#e8dcc0'); P(61, 14 + (Math.floor(t * .6) % 2), 8, 1, '#8a8070'); P(61, 17, 8, 1, '#8a8070'); P(60, 12, 10, 1, '#fff'); P(44, 26, 8, 2, '#6a4a2a'); P(46, 28, 1, 4, '#5a3a20'); P(50, 28, 1, 4, '#5a3a20'); D(47, 24, 2, '#c9973a'); D(47, 24, 1, '#e8f4ff'); Z(62, 10); },   // newspaper over his face, monocle on the side table
  wire(c, rx, ry, t, P, D, Bg, Z){ P(6, 22, 54, 3, INK); P(7, 22, 52, 2, '#8a7a5a'); P(8, 25, 2, 7, '#4a3a2c'); P(56, 25, 2, 7, '#4a3a2c'); Bg(30, 22, {pose: 'sleep', tail: 'off'}); glowAt(c, rx + 38, ry + 20, 9, '#7cf0a0', .1 + .06 * Math.sin(t * .8)); P(37, 19, 2, 2, Math.sin(t * .8) > 0 ? '#5aa07a' : '#2a4a3a'); Z(24, 14); },   // curled on the workbench, tail a dim night-light
  oracle(c, rx, ry, t, P, D, Bg, Z){ const f = Math.sin(t * .9) * 1.5; P(54, 29, 22, 3, INK); P(55, 29, 20, 2, '#7a4a8a'); P(56, 28, 18, 1, '#9a6aaa'); Bg(65, 22 + f, {pose: 'idle', q: false}); D(52, 14, 2, '#8a6af0'); glowAt(c, rx + 52, ry + 14, 10 + Math.round(Math.sin(t * 1.3) * 3), '#8a6af0', .22);
    for (let i = 0; i < 5; i++) P(56 + i * 4, 22 - (t * 3 + i * 5) % 16, 1, 1, '#e8d7ff'); Z(70, 6); },   // floating cross-legged over a cushion, crystal pulsing, stars drifting
  quill(c, rx, ry, t, P, D, Bg, Z){ P(38, 23, 42, 2, INK); P(39, 23, 40, 1, '#8a5a30'); P(40, 25, 2, 7, '#5a3a22'); P(76, 25, 2, 7, '#5a3a22'); P(46, 21, 26, 2, '#e8dcc0'); P(58, 21, 1, 2, INK); Bg(56, 21, {pose: 'sleep'});
    if (Math.floor(t / 3) % 4 === 0) P(60 + Math.round(((t * 2) % 1) * 8), 18, 3, 3, '#f4ecd8'); glowAt(c, rx + 54, ry + 14, 16, '#ffd166', .22); Z(52, 12); },   // face down on an open book, lamp still on, a page flips
  lantern(c, rx, ry, t, P, D, Bg, Z){ const sw = Math.sin(t * .8) * 2; P(4, 8, 2, 24, '#5a3a22'); P(70, 8, 2, 24, '#5a3a22'); for (let x = 6; x <= 70; x++){ const f = (x - 6) / 64; P(x, Math.round(10 + Math.sin(f * Math.PI) * 10), 1, 2, '#c9a46a'); }
    Bg(38 + sw, 19, {pose: 'sleep'}); P(31 + sw, 16, 15, 3, '#d9c89a'); P(34 + sw, 17, 6, 1, '#a0522d'); P(38, 12, 6, 7, 'rgba(10,6,0,.6)'); Z(30 + sw, 10); },   // sways in a hammock, lantern turned low, map for a blanket
  pip(c, rx, ry, t, P, D, Bg, Z, x){ const r = Math.round(Math.sin(t * 1.1)), col = x.col || '#7fb0d6'; P(26, 25, 26, 7, INK); P(27, 25, 24, 6, '#ff9f1c'); P(29, 24, 20, 2, '#ffb050'); D(38 + r, 21, 7, INK); D(38 + r, 21, 6, col); D(38 + r, 19, 3, shade(col, .3)); P(35 + r, 21, 2, 1, INK); P(40 + r, 21, 2, 1, INK); P(36 + r, 13, 1, 2, INK); P(41 + r, 13, 1, 2, INK); Z(46, 12); },   // rolled into a ball on the beanbag, rocking
  gleam(c, rx, ry, t, P, D, Bg, Z){ P(8, 26, 42, 6, INK); P(9, 26, 40, 5, '#8a1f3a'); P(9, 25, 40, 1, '#c9973a'); P(8, 20, 2, 12, '#c9973a'); P(11, 22, 9, 4, '#f4ecd8'); Bg(29, 25, {pose: 'sleep'}); P(22, 21, 6, 2, '#2a2030'); P(21, 21, 1, 2, '#2a2030');
    P(34, 23, 14, 8, '#5a2a7a'); P(34, 23, 14, 1, '#7a4a9a'); P(42, 24, 2, 2, '#7cf0c8'); if (Math.floor(t * 1.5) % 3 === 0){ P(43, 22, 1, 1, '#fff'); P(41, 25, 1, 1, '#fff'); P(45, 25, 1, 1, '#fff'); } Z(24, 10); },   // velvet bed, sleep mask, one gem glinting
  burrow(c, rx, ry, t, P, D, Bg, Z){ const bob = Math.floor(t * 1.2) % 2; P(23, 20, 9, 5, '#e8b830'); P(24, 19, 7, 1, '#e8b830'); P(27, 18, 3, 2, '#fff1a8'); glowAt(c, rx + 28, ry + 19, 10, '#ffd166', .14 + .05 * Math.sin(t * .7)); P(24, 12 + bob, 1, 7, '#2a1a10'); P(31, 12 - bob + 1, 1, 6, '#2a1a10'); P(23, 11 + bob, 2, 1, '#e8c070'); P(31, 11 - bob + 1, 2, 1, '#e8c070');
    P(10, 27, 40, 5, '#5a4330'); P(14, 24, 32, 4, '#5a4330'); P(18, 22, 8, 3, '#5a4330'); P(33, 22, 8, 3, '#5a4330'); for (let i = 0; i < 8; i++) P(12 + i * 4, 25 + (i % 3), 1, 1, '#3a2a1c'); Z(30, 12); },   // buried in the dirt floor: only antennae + helmet lamp stick out
  forge(c, rx, ry, t, P, D, Bg, Z){ Bg(54, 32, {pose: 'sleep'}); for (let i = 0; i < 4; i++){ const k = (t * 1.5 + i / 4) % 1; P(46 + Math.round(k * 9), 27 - Math.round(Math.sin(k * 3.1) * 6), 1, 1, i % 2 ? '#ff9f1c' : '#ffd166'); } Z(50, 20); },   // slumped against the anvil, snoring sparks
  warden(c, rx, ry, t, P, D, Bg, Z){ P(48, 5, 1, 27, '#8a6a3a'); P(46 + (Math.floor(t * 3) % 7 === 0 ? 1 : 0), 4, 5, 3, INK); P(47 + (Math.floor(t * 3) % 7 === 0 ? 1 : 0), 4, 3, 2, '#ffd166'); Bg(42, 31, {pose: 'idle', q: false}); P(47, 15, 3, 3, '#e8c9a0'); Z(44, 10); },   // asleep STANDING, staff in hand, bell twitches
  intern(c, rx, ry, t, P, D, Bg, Z, x){ const i = x.i | 0, col = x.col || '#7fb0d6';
    if (i === 0) Bg(14, 12, {pose: 'sleep'}); else if (i === 1){ Bg(24, 24, {pose: 'sleep'}); P(30, 24, 2, 7, col); P(30, 30, 2, 1, INK); Math.floor(t) % 2 ? P(29, 31, 1, 1, shade(col, .3)) : 0; } else { Bg(58, 22, {pose: 'sleep', dir: 3}); P(52, 22, 14, 2, '#7fb0d6'); P(63, 24, 3, 4, '#f4ecd8'); }
    Z(10 + i * 14, 6); } });   // three stacked bunks, three different poses (one hanging off the edge)
// ---- OFF-WORK CLOTHES: at home a bug swaps its work look (cloak, mask, tool) for casual clothes (day) or pyjamas + nightcap + blanket (asleep). Visual only.
const HV_CLC = [['#8fbf9a', 'GREEN'], ['#9fb8e0', 'BLUE'], ['#e0a8b8', 'PINK'], ['#e8d29a', 'BUTTER'], ['#b8a4d8', 'LILAC'], ['#e0b08a', 'PEACH'], ['#a8c8c8', 'TEAL']];
const HV_CLK = {ledger: ['cardigan', 'robe'], wire: ['hoodie', 'tee'], oracle: ['robe', 'cardigan'], quill: ['cardigan', 'flannel'], lantern: ['flannel', 'hoodie'], pip: ['tee', 'hoodie'], gleam: ['robe', 'cardigan'], burrow: ['flannel', 'hoodie'], forge: ['tracksuit', 'flannel'], warden: ['tracksuit', 'robe']};
const HV_CLN = {hoodie: 'HOODIE', tee: 'OVERSIZED TEE', cardigan: 'CARDIGAN', tracksuit: 'TRACKSUIT', flannel: 'FLANNEL', robe: 'ROBE'};
const HV_SCF = ['#e8695a', '#ffd166', '#7cf0a0', '#ff9fb0'];
function hvHomeFit(key, sty){   // what this bug wears off duty, picked once from its key (and its unit style = its personality)
  const C = HV.hf || (HV.hf = {}), ck = key + '|' + sty; if (C[ck]) return C[ck];
  const h = hvHash(key + '#home'), cc = HV_CLC[h % HV_CLC.length], pj = HV_CLC[(h >> 3) % HV_CLC.length]; let f;
  if (key === 'leader' || sty === 'war') f = {kind: 'robe', col: '#b8262b', name: 'RED SILK ROBE', silk: 1};
  else if (sty === 'intern') f = {kind: 'pjtee', col: '#e8a0a0', name: 'MATCHING PYJAMA TEE'};
  else { const ks = HV_CLK[sty] || Object.keys(HV_CLN), kind = ks[(h >> 9) % ks.length]; f = {kind, col: cc[0], name: cc[1] + ' ' + HV_CLN[kind]}; }
  const pt = f.kind === 'pjtee'; f.pj = pt ? '#e8a0a0' : pj[0]; f.stripe = pt ? '#f4f8ff' : shade(pj[0], -.3); f.pjName = (pt ? 'PINK' : pj[1]) + ' STRIPED PYJAMAS'; f.cap = shade(f.pj, -.12);
  f.bl = HV_CLC[(h >> 6) % HV_CLC.length][0]; f.slip = f.silk ? '#8a2a30' : '#efe4d2'; return C[ck] = f; }
function hvHomeLook(key, sp, col, fit, night){   // the work look with no tool, no visor/half/full mask, no scarf/satchel, and the cloak recoloured as the clothes
  const L = lookOf(key, sp, col), k = L._k + '|H' + (night ? 'n' : 'd') + fit.col + fit.pj, C = HV.hl || (HV.hl = {});
  return C[k] || (C[k] = Object.assign({}, L, {tool: 'none', acc: /^(satchel|scarf)$/.test(L.acc) ? 'none' : L.acc, mask: /^(visor|half|full)$/.test(L.mask) ? 'none' : L.mask, cloak: night ? fit.pj : fit.col, _k: k})); }
function hvHomeChar(c, e, key, t, o, fit, night){   // drawChar in the home look, then the clothes overlay (same chDims fitting + mirror/back handling as hvOutfit)
  const had = Object.prototype.hasOwnProperty.call(CH.lc, key), old = CH.lc[key], L = hvHomeLook(key, o.sp, o.col, fit, night); CH.lc[key] = L;
  try { drawChar(c, e, key, t, o); } finally { if (had) CH.lc[key] = old; else delete CH.lc[key]; }
  const pose = o.pose || 'idle', D = chDims(L), mir = e.dir === 3 ? -1 : 1, back = e.dir === 0, X = Math.round(e.x), Y = Math.round(e.y), sd = e.seed || 1, hw = D.hw, big = L.body === 'big', capOK = !/^(crown|helmet|horn|presshat|dome)$/.test(L.head || '');
  if (pose === 'sleep'){   // lying: sprite-space drawing (20x20 sprite at X-10, Y-14), mirrored when dir 3
    const w = hw + 4 + (big ? 2 : 0), x0 = 10 - w / 2, y1 = 19, h = Math.floor(t * (CH_FPS.sleep || 1) + sd * 3) % (CH_N.sleep || 2) ? 5 : 4, bx = x0 + Math.floor(w / 2) - 1, bl = fit.bl;
    const S = (sx, sy, ww, hh, k) => px(c, X - 10 + (mir < 0 ? 20 - sx - ww : sx), Y - 14 + sy, ww, hh, k);
    for (let r = 0; r < h; r++){ const ww = Math.max(2, w - 2 * Math.max(0, r - 1)), xx = 10 - Math.floor(ww / 2), xs = Math.max(xx, bx);
      for (let sx = xx; sx < xx + ww; sx += 3) if (sx >= x0 + 3 && sx < bx) S(sx, y1 - r, 1, 1, fit.stripe);   // pyjama stripes
      if (xx + ww > xs){ S(xs, y1 - r, xx + ww - xs, 1, r === h - 1 ? shade(bl, .25) : bl); S(xs, y1 - r, 1, 1, shade(bl, -.3)); if (r === 1) for (let sx = xs + 2; sx < xx + ww; sx += 3) S(sx, y1 - r, 1, 1, shade(bl, -.18)); } }   // blanket over the legs
    if (capOK){ S(x0 - 2, y1 - 4, 5, 1, '#f4f8ff'); S(x0 - 2, y1 - 5, 5, 1, fit.cap); S(x0 - 1, y1 - 6, 3, 1, fit.cap); S(x0 + 3, y1 - 5, 2, 1, fit.cap); S(x0 + 5, y1 - 4, 1, 1, fit.cap); S(x0 + 5, y1 - 3, 2, 2, '#fff'); }   // nightcap + pom-pom
    return; }
  const cTop = Y - 14 + 20 - D.leg - D.ch, cw = i => { let w = D.c0 + Math.round((D.c1 - D.c0) * i / Math.max(1, D.ch - 1)); return w + w % 2; }, F = (rel, y, w, h, k) => px(c, X + (mir < 0 ? -rel - w : rel), y, w, h, k);
  if (night){   // asleep standing / floating: striped top + cap
    for (let i = 1; i < D.ch; i += 2) px(c, X - cw(i) / 2, cTop + i, cw(i), 1, fit.stripe);
    if (capOK){ const hT = cTop - D.hh + 1 + (pose === 'idle' ? [0, 1, 1, 0][Math.floor(t * (CH_FPS.idle || 1) + sd * 3) % (CH_N.idle || 4)] : 0);
      px(c, X - (hw - 2) / 2, hT - 1, hw - 2, 1, '#f4f8ff'); px(c, X - (hw - 4) / 2, hT - 2, hw - 4, 1, fit.cap); px(c, X - 1, hT - 3, 2, 1, fit.cap); F(2, hT - 3, 2, 1, fit.cap); F(4, hT - 2, 2, 2, '#fff'); }
    return; }
  const col = fit.col, dk = shade(col, -.25), lt = shade(col, .3), k = fit.kind, wl = cw(D.ch - 1);
  if (k === 'hoodie'){ px(c, X - D.c0 / 2 - 1, cTop, D.c0 + 2, 2, dk); if (!back){ px(c, X - 1, cTop + 2, 1, 2, '#f4ecd8'); px(c, X + 1, cTop + 2, 1, 2, '#f4ecd8'); px(c, X - 3, cTop + D.ch - 3, 6, 2, dk); } }
  else if (k === 'tee' || k === 'pjtee'){ for (let i = 1; i < D.ch; i++){ const w = cw(i) + 2; px(c, X - w / 2, cTop + i, w, 1, i === D.ch - 1 ? dk : col); px(c, X - w / 2 - 1, cTop + i, 1, 1, INK); px(c, X + w / 2, cTop + i, 1, 1, INK); }
    if (!back){ if (k === 'pjtee'){ px(c, X - 1, cTop + 2, 3, 1, '#fff'); px(c, X, cTop + 1, 1, 3, '#fff'); } else px(c, X - 1, cTop + 2, 2, 2, lt); } }
  else if (k === 'cardigan'){ if (!back){ px(c, X - 1, cTop + 1, 2, D.ch - 1, '#f4ecd8'); px(c, X + 1, cTop + 2, 1, 1, dk); if (D.ch > 5) px(c, X + 1, cTop + 4, 1, 1, dk); } px(c, X - wl / 2, cTop + D.ch - 1, wl, 1, dk); }
  else if (k === 'tracksuit'){ for (let i = 1; i < D.ch; i++){ px(c, X - cw(i) / 2 + 1, cTop + i, 1, 1, '#f4f8ff'); px(c, X + cw(i) / 2 - 2, cTop + i, 1, 1, '#f4f8ff'); } if (!back) px(c, X, cTop + 1, 1, D.ch - 1, shade(col, -.45));
    F(-3 - (big ? 1 : 0), Y + 6 - D.leg, big ? 2 : 1, D.leg, dk); F(2, Y + 6 - D.leg, big ? 2 : 1, D.leg, dk); }
  else if (k === 'flannel'){ for (let i = 1; i < D.ch; i++) for (let x = -cw(i) / 2 + (i & 1); x < cw(i) / 2; x += 2) px(c, X + x, cTop + i, 1, 1, dk); px(c, X - D.c0 / 2 - 1, cTop, D.c0 + 2, 1, lt); }
  else if (k === 'robe'){ const sk = D.leg - 1; if (sk > 0){ px(c, X - wl / 2, Y + 6 - D.leg, wl, sk, col); px(c, X - wl / 2 - 1, Y + 6 - D.leg, 1, sk, INK); px(c, X + wl / 2, Y + 6 - D.leg, 1, sk, INK); px(c, X - wl / 2, Y + 5 - D.leg + sk, wl, 1, dk); }
    px(c, X - cw(D.ch - 3) / 2, cTop + D.ch - 3, cw(D.ch - 3), 1, dk); if (!back){ px(c, X - 1, cTop + 1, 2, 1, '#f4ecd8'); px(c, X, cTop + 2, 1, 1, '#f4ecd8'); } if (fit.silk){ px(c, X - cw(2) / 2 + 1, cTop + 2, 1, Math.max(1, D.ch - 4), shade(col, .45)); } }
  px(c, X - 4, Y + 4, 3, 2, fit.slip); px(c, X + 1, Y + 4, 3, 2, fit.slip); px(c, X - 4, Y + 4, 1, 1, '#fff'); px(c, X - 2, Y + 4, 1, 1, '#fff'); px(c, X + 1, Y + 4, 1, 1, '#fff'); px(c, X + 3, Y + 4, 1, 1, '#fff'); }   // fuzzy slippers
function hvChanging(n, t){ const p = HV.p[n]; if (!p) return -1; let e = -1; if (p.loc === 'toWork') e = t - p.t0; else if (p.loc === 'home') e = p.chg != null ? t - p.chg : p.hc != null ? t - p.hc : -1; return e >= 0 && e < .6 ? e / .6 : -1; }
function hvChangeFx(c, rx, ry, k, key, t){   // 0.6 s: a little dressing screen + a puff while the bug swaps clothes behind it
  const sx = rx + 43, sy = ry + 11, P = (x, y, w, h, kk) => px(c, sx + x, sy + y, w, h, kk), fit = hvHomeFit(key, '');
  P(0, 0, 16, 20, INK); for (let i = 0; i < 3; i++){ P(1 + i * 5, 1, 4, 18, i === 1 ? '#8a6a9a' : '#6a4a7a'); P(1 + i * 5, 1, 4, 1, '#a88ab8'); P(2 + i * 5, 6, 2, 1, '#4a3258'); }
  const a = k < .5 ? k * 2 : (1 - k) * 2, r = 3 + Math.round(Math.sin(k * Math.PI) * 4);
  for (const [dx, dy] of [[3, 4], [12, 6], [8, 1], [7, 12]]) disc(c, sx + dx, sy + dy, r, rgba('#f4f8ff', a * .8));
  for (let i = 0; i < 4; i++){ const f = (k * 1.4 + i * .17) % 1; px(c, sx + 2 + i * 3 + Math.round(Math.sin(t * 9 + i) * 2), sy - 1 - Math.round(f * 9), 2, 2, i % 2 ? fit.col : fit.pj); }
  if (k > .35 && k < .75){ px(c, sx + 14, sy + 2, 1, 1, '#fff'); px(c, sx - 1, sy + 9, 1, 1, '#fff'); px(c, sx + 8, sy - 2, 1, 1, '#ffd166'); } }
function hvCardOff(u){   // the Hive bug card: 'off duty' + what it is wearing
  const q = hvBugsOf(u)[0], mb = $('modalbox'); if (!q || !q.home || !mb) return; const fit = hvHomeFit(q.key, u.style), sl = hvAsleepT(q.sk), btn = mb.querySelector('.btns');
  const html = '<p><b>OFF DUTY</b> ' + esc(sl ? fit.pjName + ' · ASLEEP' : fit.name) + '</p>'; if (btn) btn.insertAdjacentHTML('beforebegin', html); else mb.insertAdjacentHTML('beforeend', html); }
function hvBug(c, u, key, rx, ry, t, o){   // a unit's occupant living in the room: asleep in its own pose (its own bedtime), else pottering about
  const sd = hvHash(key) % 100 / 10, b = BOTS.find(q => q.name === key), col = b ? b.color : (o && o.col), sp = o && o.sp, S = HV_SL[u.style], fit = hvHomeFit(key, u.style);
  if (key === 'leader' && !(o && hvAsleepT(o.sk || key))){ px(c, rx + 15, ry + 20, 1, 12, '#6a5a4a'); px(c, rx + 11, ry + 31, 9, 1, '#6a5a4a'); px(c, rx + 10, ry + 17, 3, 4, '#e5484d'); px(c, rx + 13, ry + 16, 2, 6, '#b8262b'); px(c, rx + 15, ry + 15, 1, 8, '#ffd166'); }   // the Warlord's megaphone on its stand
  if (o && hvAsleepT(o.sk || key) && S){ const Bg = (x, y, op) => hvHomeChar(c, {x: rx + x, y: ry + y - (op.pose === 'sleep' ? 5 : 0), dir: op.dir || 1, phase: 0, seed: sd}, key, t, Object.assign({col, sp, badge: false, zzz: false}, op), fit, true),
      Z = (x, y) => { const k = (t * .5 + sd) % 1; c.globalAlpha = 1 - k; text(c, 'z', rx + x + Math.round(k * 3), ry + y - Math.round(k * 8), '#9fc8ff'); c.globalAlpha = 1; };
    S(c, rx, ry, t, hvP(c, rx, ry), (x, y, r, k) => disc(c, rx + x, ry + y, r, k), Bg, Z, {col, i: o.i}); return; }
  const e = {x: rx + 70, y: ry + 21, dir: 1, phase: 0, seed: sd}; let pose = 'idle';
  if (o && hvAsleepT(o.sk || key)){ pose = 'sleep'; if (o.bunk){ e.x = rx + o.bunk[0]; e.y = ry + o.bunk[1]; } }
  else { const k = (t * .1 + sd) % 1, A = 28 + (o && o.ox || 0), Bx = A + 22; e.y = ry + 28; e.x = rx + (k < .4 ? A : k < .5 ? A + (k - .4) * 10 * (Bx - A) : k < .9 ? Bx : Bx - (k - .9) * 10 * (Bx - A)); e.dir = k > .4 && k < .5 ? 1 : k > .9 ? 3 : 1; if ((k > .4 && k < .5) || k > .9){ pose = 'walk'; e.phase = t * 20; } }
  hvHomeChar(c, e, key, t, {pose, col, sp, badge: false}, fit, pose === 'sleep'); }
function hvDrawInside(c, t, dt){
  const W = G.W, us = hvUnits(), x0 = hvX0(), sky = wxSun().c, nF = HV.nF, top = HVTOP, deck = top + HVRF - 6, night = hvNight(), items = [];
  hvTick2(t);
  px(c, 0, HDR, W, G.H - HDR, '#14101c'); px(c, x0 - 40, HDR, HVW + 80, HVRF + 2, sky); if (night) for (let i = 0; i < 30; i++) px(c, x0 - 38 + (i * 53) % (HVW + 76), HDR + 2 + (i * 29) % (HVRF - 10), 1, 1, Math.floor(t * 2 + i) % 6 ? '#e8d7ff' : '#6a6080');
  // roof: deck, railing, water tank, string lights, snow
  px(c, x0 - 4, deck, HVW + 8, 6, INK); px(c, x0 - 3, deck + 1, HVW + 6, 4, '#b8362a'); px(c, x0 - 3, deck + 1, HVW + 6, 1, '#e8695a'); px(c, x0 - 3, deck + 4, HVW + 6, 1, '#8a2418');   // the roof: a bottle cap (crimped edge)
  for (let x = x0 - 3; x < x0 + HVW + 3; x += 4){ px(c, x, deck + 5, 2, 2, INK); px(c, x + 2, deck + 5, 2, 1, '#c8ccd4'); } px(c, x0 + 8, deck - 2, 22, 2, INK); px(c, x0 + 9, deck - 1, 20, 1, '#c8ccd4');
  const tx = x0 + HVW - 44; px(c, tx + 2, deck - 17, 18, 17, INK); px(c, tx + 3, deck - 16, 16, 15, '#c8ccd4'); px(c, tx + 3, deck - 16, 3, 15, '#e8ecf4'); px(c, tx + 14, deck - 16, 2, 15, '#8a90a0'); px(c, tx + 4, deck - 20, 14, 4, INK); px(c, tx + 5, deck - 19, 12, 3, '#b8bcc8'); px(c, tx + 1, deck - 3, 20, 3, '#9aa0b0');   // water tank = a thimble
  for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) px(c, tx + 5 + q * 3 + (r & 1) * 1, deck - 14 + r * 3, 1, 1, '#7a8090');
  const lx = x0 + 10, rx_ = tx - 8, ly = deck - 26; px(c, lx, ly, 1, 26, INK); px(c, rx_, ly, 1, 26, INK); const sway = Math.sin(t * (1.5 + WXS.wind * 3)) * (.5 + WXS.wind * 3), n = Math.floor((rx_ - lx) / 5);
  for (let i = 0; i <= n; i++){ const f = i / n, x = lx + (rx_ - lx) * f, y = ly + 2 + Math.sin(f * Math.PI) * (5 + WXS.wind * 3) + f * (1 - f) * sway * 4; px(c, x, y, 1, 1, '#5a5268'); if (i % 2){ const k = BULBS[i % 6], on = Math.floor(t * 2 + i) % 5 !== 0; px(c, x, y + 1, 1, 2, on ? k : shade(k, -.5)); if (on && night) glowAt(c, x, y + 2, 6, k, .25); } }
  if (WXS.snow > .3 || WXS.snowAcc > .12){ px(c, x0 - 3, deck - 1, HVW + 6, 2, '#f4f8ff'); px(c, x0, deck - 9, HVW, 1, '#f4f8ff'); px(c, tx + 5, deck - 36, 12, 1, '#f4f8ff'); }
  // tower shell
  px(c, x0 - 3, hvFT(nF), HVW + 6, HVFH * nF + HVLB + 2, INK); px(c, x0 - 2, hvFT(nF), HVW + 4, HVFH * nF + HVLB + 1, HV_BG);
  for (let f = nF; f >= 1; f--){ const fy_ = hvFT(f) + 2;   // fairy lights strung between the objects, ivy creeping up both sides
    for (let x = x0 + 18; x < x0 + 18 + 3 * HVRW; x += 6){ const k = BULBS[(x + f) % BULBS.length], on = Math.floor(t * 2 + x / 6 + f) % 5 !== 0, yy = fy_ + Math.round(Math.sin((x - x0) / 14) * 1); px(c, x, yy, 1, 1, '#5a5268'); px(c, x + 3, yy + 1, 1, 1, on ? k : shade(k, -.55)); } }
  for (let y = hvFT(nF), i = 0; y < hvFT(0) + HVLB; y += 3, i++){ const o = (hvHash('iv' + (i % 9)) % 3); px(c, x0 - 2 + o % 2, y, 1, 3, '#2e6a3a'); px(c, x0 - 3 + (i & 1) * 3, y + 1, 2, 1, '#4fbf6a'); px(c, x0 + HVW + 1 - o % 2, y, 1, 3, '#2e6a3a'); px(c, x0 + HVW - 1 + (i & 1) * 2, y + 1, 2, 1, '#4fbf6a'); }
  // left strip: stairs (a flight per floor, landings between)
  for (let f = nF; f >= 1; f--){ const ft = hvFT(f); px(c, x0, ft, 18, HVFH, '#2a2330'); px(c, x0 + 1, ft + 1, 16, 2, '#3a3040'); }
  for (let f = nF; f >= 1; f--){ const ya = hvLvl(f), yb = hvLvl(f - 1); px(c, x0 + 2, yb + 5, 16, 1, '#6a5a52');
    for (let yy = ya + 5; yy < yb + 5; yy += 3){ const x = x0 + 16 - Math.round((yy - ya - 5) / Math.max(1, yb - ya) * 13); px(c, x - 2, yy, 5, 1, '#e8c040'); px(c, x - 2, yy + 1, 5, 1, '#a07a1a'); } line(c, x0 + 17, ya + 3, x0 + 4, yb + 3, '#f4d060'); }   // stairs = a yellow pencil leaning on the side
  px(c, x0 + 2, hvFT(nF), 12, 3, '#ff9fb0'); px(c, x0 + 2, hvFT(nF) + 3, 12, 2, '#c8ccd4'); px(c, x0 + 4, hvFT(0) + HVLB - 6, 8, 3, '#c9a47a'); px(c, x0 + 7, hvFT(0) + HVLB - 4, 3, 2, '#3a3440');   // eraser + ferrule on top, graphite tip at the bottom
  // right strip: elevator shaft + car
  const ex = x0 + HVW - 12; for (let f = nF; f >= 1; f--){ const ft = hvFT(f); px(c, ex - 12, ft, 24, HVFH, '#1b1822'); px(c, ex - 1, ft + 3, 3, 2, Math.abs(HV.el.y - hvLvl(f)) < 4 ? '#ffd166' : '#3a3446'); }
  px(c, ex - 12, hvFT(0), 24, HVLB, '#1b1822'); px(c, ex, hvFT(nF), 1, HVFH * nF, '#3a3446');
  // rooms
  HV.rects = []; const ridden = {}; const slots = {};
  for (const u of us) slots[u.floor + ':' + u.slot] = u; if (HV.lau) slots[HV.lau.floor + ':' + HV.lau.slot] = {floor: HV.lau.floor, slot: HV.lau.slot, lau: true, key: '', style: 'laundry'};
  const roofBugs = [];
  for (let f = nF; f >= 1; f--) for (let s = 0; s < 3; s++){ const u = slots[f + ':' + s], rx = x0 + 18 + s * HVRW, ry = hvFT(f) + 5; if (!u) continue;
    hvRoom(c, u, rx, ry, t); if (beatTick().on) beatFloor(c, rx, ry + 32, 90, 6, 6); HV.rects.push({x: rx, y: ry, w: HVRW, h: 38, u});
    if (u.lau) continue; const o = hvOcc(u), bg = hvBugsOf(u);
    if (o === 'interns'){ u.interns.forEach((nm, i) => { if (!bg[i].home) return; const hb = HB.bugs[nm], ag = HB.data && HB.data.agents.find(q => q.name === nm);
      hvBug(c, u, bg[i].key, rx, ry, t, {sk: 'interns', i, sp: (ag || hb || {}).species, col: (ag || hb || {}).color, bunk: [[18, 6], [18, 18], [57, 18]][i], ox: [-10, 6, 28][i]}); }); }
    else if (o === 'ants') hvAntsDraw(c, rx, ry, t, bg);
    else if (bg.length){ const ck = hvChanging(u.key, t); if (ck >= 0) hvChangeFx(c, rx, ry, ck, u.key, t); else if (bg[0].home) hvBug(c, u, u.key, rx, ry, t, {sk: u.key}); }   // only a bug whose HV.p location is HOME is drawn in its unit (0.6 s change behind the screen on arrival / before leaving)
    const home = bg.filter(q => q.home), awake = home.some(q => !hvAsleepT(q.sk));
    if (o && !awake) px(c, rx, ry, HVRW, 38, home.length ? 'rgba(6,6,28,.5)' : 'rgba(6,6,28,.28)');   // lights off in THIS unit only (asleep, or nobody home)
    else if (o) glowAt(c, rx + 45, ry + 16, 40, '#ffd9a0', .05);
    if (HV.hov === u && o) px(c, rx, ry, HVRW, 1, '#ffd166'); }
  // lobby: mailboxes, plant, front door
  const lt = hvFT(0), cw0 = x0 + 18, cwW = HVW - 36; px(c, cw0, lt, cwW, HVLB - 6, '#6a4a2a'); px(c, cw0, lt + HVLB - 6, cwW, 6, '#4a321c'); px(c, cw0, lt + HVLB - 6, cwW, 1, '#8a6a3a'); px(c, x0, lt, 18, HVLB, '#2a2330');   // lobby = an old wooden crate on its side
  for (const y of [lt + 12, lt + 25]) px(c, cw0, y, cwW, 1, '#3a2614'); for (let x = cw0 + 3; x < cw0 + cwW; x += 17) for (const y of [lt + 2, lt + 15, lt + 28]) px(c, x, y, 1, 1, '#c8ccd4');
  px(c, cw0, lt, cwW, 1, INK); px(c, cw0, lt, 3, HVLB - 6, '#8a6a3a'); px(c, cw0 + cwW - 3, lt, 3, HVLB - 6, '#8a6a3a');
  // (lobby mailboxes removed: decoration only)
  const pxx = x0 + 188; px(c, pxx, lt + 28, 12, 8, INK); px(c, pxx + 1, lt + 29, 10, 6, '#a0522d'); for (const [dx, dy, h] of [[2, 18, 11], [5, 14, 15], [8, 19, 10], [-1, 22, 8], [10, 22, 8]]) px(c, pxx + dx + 1, lt + dy, 2, h, '#2e8a4a'); px(c, pxx + 4, lt + 17, 3, 3, '#4fbf6a');
  const dx = x0 + HVW / 2; px(c, dx - 14, lt + 10, 28, 28, INK); px(c, dx - 13, lt + 11, 26, 27, '#2a2a3e'); px(c, dx - 13, lt + 11, 26, 6, shade('#ffb36b', -.55)); px(c, dx, lt + 11, 1, 27, INK); px(c, dx - 3, lt + 25, 2, 2, '#ffd166'); px(c, dx + 2, lt + 25, 2, 2, '#ffd166');
  // elevator car + riders
  const cy = HV.el.y, tsw = Math.round(Math.sin(t * (1.2 + WXS.wind * 3)) * (WXS.wind * 3 + .6)), bx_ = ex + tsw;   // the elevator is a tea bag hanging from a string pulley (sways in the wind)
  px(c, ex, deck + 2, 1, Math.max(1, cy - 23 - deck - 2), '#e8dcc0'); px(c, ex - 2, deck + 1, 5, 4, INK); px(c, ex - 1, deck + 2, 3, 2, '#a8845a');
  px(c, bx_ - 8, cy - 23, 16, 29, INK); px(c, bx_ - 7, cy - 22, 14, 27, '#d8c8a0'); px(c, bx_ - 7, cy - 22, 14, 3, '#b8a878'); for (let x = bx_ - 6; x < bx_ + 6; x += 2) px(c, x, cy - 21, 1, 1, '#6a5a38'); px(c, bx_ - 7, cy + 4, 14, 1, '#a89868'); px(c, bx_ + 5, cy - 27 + tsw, 5, 6, INK); px(c, bx_ + 6, cy - 26 + tsw, 3, 4, '#c9503a');
  for (const n in HV.p){ const p = HV.p[n]; if (p.loc !== 'toWork' && p.loc !== 'toHome') continue; const out = p.loc === 'toWork', e = t - p.t0, inA = out ? e < p.A : e >= p.B; if (!inA || (out && e < .6)) continue;
    const d = (out ? Math.max(0, Math.min(p.A, e) - .6) : Math.min(p.A, e - p.B)) * HVSPD, q = hvAlong(p.path, d), b = BOTS.find(z => z.name === n); if (!b) continue; if (q.ride){ HV.el.y = q.y; HV.el.tgt = q.y; HV.el.nx = t + 6; }
    const ee = {x: x0 + q.x, y: q.y, dir: q.dx < 0 ? 3 : 1, phase: d, seed: hvHash(n) % 100 / 10}; items.push({y: ee.y, f: () => drawChar(c, ee, n, t, {pose: q.ride ? 'idle' : 'walk', col: b.color, badge: false, q: false})}); }
  // roof bugs (outfits on: they are outside)
  roofBugs.forEach((u, i) => { const b = BOTS.find(z => z.name === u.key), e = {x: x0 + 40 + i * 70 + Math.sin(t * .3 + i) * 12, y: deck - 5, dir: Math.cos(t * .3 + i) > 0 ? 1 : 3, phase: t * 14, seed: i + 2}, mv = true, L = lookOf(u.key, undefined, b && b.color);
    items.push({y: e.y, f: () => { drawChar(c, e, u.key, t, {pose: 'walk', col: b ? b.color : undefined, badge: false}); hvOutfit(c, Math.round(e.x), Math.round(e.y), L, t, {dir: e.dir, key: u.key, moving: mv, hd: Math.floor(e.phase / 2.6) & 1}); }}); });
  items.sort((p, q) => p.y - q.y); for (const it of items) it.f();
  // weather over the roof
  if (WXS.rain > .1) for (let i = 0; i < 40 * WXS.rain + 10; i++){ const x = x0 - 36 + ((i * 37 + t * (50 + WXS.wind * 60)) % (HVW + 72)), y = HDR + ((i * 53 + t * 110) % (HVRF + 2)); px(c, x, y, 1, 3, '#9ad0ff'); }
  if (WXS.snow > .1) for (let i = 0; i < 40 * WXS.snow + 8; i++){ const x = x0 - 36 + ((i * 41 + t * 12 + Math.sin(t + i) * 4) % (HVW + 72)), y = HDR + ((i * 47 + t * 20) % (HVRF + 2)); px(c, x, y, 1, 1, '#ffffff'); }
  px(c, 0, 0, W, HDR - 1, '#16111f'); px(c, 0, HDR - 1, W, 1, INK); box(c, G.back.x, G.back.y, G.back.w, G.back.h, '#2c2238');
  text(c, 'THE HIVE', Math.round(W / 2), 4, '#ffd166', 'center'); text(c, hvStatusText(), W - 6, 4, '#c9bfd8', 'right'); text(c, '< CITY', G.back.x + 4, G.back.y + 3, hoverBack ? '#ffd166' : '#e8dcc0'); }
function hvTick2(t){ /* reserved: step 2 hooks (visits, parties) */ }

// ---- ANT COLONY: the Claude-session ants (ACTS 'ext:*') + the wire courier live here when they are not out working
const HV_ANTC = ['#b06cff', '#9a8cff', '#c58cff', '#8fa0ff'], HV_ANTP = [[10, 11], [37, 11], [37, 28], [64, 28], [37, 28], [10, 28], [37, 28], [37, 11]];   // tunnel loop (feet line of each level)
function hvAntInfo(){   // total = max(2, distinct ext sessions seen today, capped at 4); out = ext activity live in the last 120 s (same rule as bugs.js)
  const now = Date.now() / 1000, d0 = new Date(), day = d0.toDateString(); d0.setHours(0, 0, 0, 0); const mid = d0.getTime() / 1000, A = HV.ants || (HV.ants = {day: '', ids: new Set()});
  if (A.day !== day){ A.day = day; A.ids = new Set(); }
  const live = []; for (const a of (typeof ACTS !== 'undefined' ? ACTS : [])){ const id = String(a && a.id || ''); if (!id.startsWith('ext:')) continue; if (a.ts >= mid) A.ids.add(id); if (a.area && a.area !== 'idle' && now - a.ts <= 120) live.push(a); }
  const total = Math.min(4, Math.max(2, A.ids.size)); return {total, live, homeN: Math.max(0, total - live.length)}; }
function hvCourierOut(){ try { const n = wmNow(); return WM.trips.some(x => { const T = n - x.t0; return T >= 0 && T <= 45; }); } catch(e){ return false; } }   // a wire trip is running
function hvAntList(){ const I = hvAntInfo(), out = [];
  for (let i = 0; i < I.total; i++) out.push({key: 'ant' + i, nm: 'ant' + i, home: i < I.homeN, sk: 'ants', kind: 'claude', i, label: I.live[i - I.homeN] && I.live[i - I.homeN].label || ''});
  out.push({key: 'courier', nm: 'courier', home: !hvCourierOut(), sk: 'ants', kind: 'courier', i: 4}); return out; }
function hvAntSm(c, x, y, col, t, dir, o){   // a small ant (the bugs.js 'ant' sprite at about half size), feet at (x, y)
  const im = bugImg('ant', col, o.walk ? Math.floor(t * 6 + (o.seed || 0)) % 2 : 0, dir, o.sleep ? 'sleep' : 'awake'), w = Math.max(3, Math.round(im.width * .55)), h = Math.max(3, Math.round(im.height * .55)), X = Math.round(x - w / 2), Y = Math.round(y - h + 1);
  px(c, X + 1, Math.round(y), Math.max(1, w - 2), 1, 'rgba(0,0,0,.35)'); c.drawImage(im, X, Y, w, h);
  const sc = HV_SCF[hvHash(col + (o.seed || 0)) % 4], nx = dir === 3 ? X + 1 : X + w - 3, ny = Y + Math.round(h * .35); px(c, nx, ny, 2, 2, sc); px(c, nx + (dir === 3 ? 1 : 0), ny + 2, 1, 2, sc);   // a tiny scarf
  if (o.carry){ const cx = Math.round(x) - 1 + (dir === 3 ? -2 : dir === 1 ? 2 : 0); px(c, cx - 1, Y - 2, 4, 3, INK); px(c, cx, Y - 1, 2, 1, '#e8dcc0'); px(c, cx, Y - 1, 1, 1, '#fff'); } }
function hvPolyAt(pts, d){ let L = 0; const n = pts.length, seg = []; for (let i = 0; i < n; i++){ const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push(l); L += l; }
  d = ((d % L) + L) % L; for (let i = 0; i < n; i++){ if (d <= seg[i]){ const a = pts[i], b = pts[(i + 1) % n], k = seg[i] ? d / seg[i] : 0; return {x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: b[0] - a[0], dy: b[1] - a[1], f: d / L}; } d -= seg[i]; } return {x: pts[0][0], y: pts[0][1], dx: 1, dy: 0, f: 0}; }
function hvAntsDraw(c, rx, ry, t, bg){
  const home = bg.filter(q => q.home), asleep = hvAsleepT('ants'), zz = (x, y, k0) => { const k = (t * .5 + k0) % 1; c.globalAlpha = 1 - k; text(c, 'z', rx + x + Math.round(k * 3), ry + y - Math.round(k * 7), '#9fc8ff'); c.globalAlpha = 1; };
  if (!bg.some(q => q.kind === 'courier' && !q.home)){   // the satchel hangs on the hook while the courier is home
    px(c, rx + 61, ry + 6, 7, 7, INK); px(c, rx + 62, ry + 7, 5, 5, '#a0522d'); px(c, rx + 62, ry + 7, 5, 2, '#7a3a1e'); px(c, rx + 64, ry + 9, 1, 2, '#ffd166'); px(c, rx + 64, ry + 4, 1, 3, '#7a3a1e'); }
  home.forEach((q, n) => { const sd = q.i * 1.7;
    if (asleep){ const bx = [52, 57, 62, 67, 71][q.i] || 60; hvAntSm(c, rx + bx, ry + 26, q.kind === 'courier' ? '#d0583a' : HV_ANTC[q.i % 4], t, 1, {sleep: true}); zz(bx + 2, 18, sd); return; }
    if (q.kind === 'courier'){ hvAntSm(c, rx + 55, ry + 9, '#d0583a', t, 3, {}); if (Math.floor(t * .8) % 6 === 0) px(c, rx + 57, ry + 4, 2, 1, '#fff'); return; }
    const p = hvPolyAt(HV_ANTP, t * 7 + q.i * 49 + hvHash('ant' + q.i) % 20), dir = Math.abs(p.dx) < .01 ? 2 : p.dx > 0 ? 1 : 3;
    hvAntSm(c, rx + p.x, ry + p.y, HV_ANTC[q.i % 4], t, dir, {walk: true, seed: sd, carry: (p.f < .25 || (p.f > .5 && p.f < .75)) && (q.i + Math.floor(t / 28)) % 2 === 0}); }); }
function hvAntCard(){
  const old = document.getElementById('hvAntCard'); if (old){ old.remove(); return; }
  const L = hvAntList(), d = document.createElement('div'); d.id = 'hvAntCard';
  d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;min-width:230px;background:#1c1626;border:2px solid #c9973a;color:#e8dcc0;font:13px monospace;padding:12px 16px;box-shadow:0 4px 18px rgba(0,0,0,.6);cursor:pointer';
  const h = document.createElement('div'); h.textContent = 'ANT COLONY'; h.style.cssText = 'color:#ffd166;font-weight:bold;margin-bottom:8px;letter-spacing:1px'; d.appendChild(h);
  let k = 0; for (const q of L){ const r = document.createElement('div'); r.style.cssText = 'display:flex;justify-content:space-between;gap:18px;padding:2px 0';
    const a = document.createElement('span'), b = document.createElement('span'); a.textContent = q.kind === 'courier' ? 'Courier ant' : 'Claude ant ' + (++k); b.textContent = q.home ? (hvAsleepT('ants') ? 'HOME · asleep' : 'HOME') : 'OUT' + (q.label ? ' · ' + q.label : ''); b.style.color = q.home ? '#7cf0a0' : '#ff9f6b'; r.appendChild(a); r.appendChild(b); d.appendChild(r); }
  const f = document.createElement('div'); f.textContent = 'click to close'; f.style.cssText = 'margin-top:8px;color:#8a7a9a;font-size:11px'; d.appendChild(f);
  d.onclick = () => d.remove(); document.body.appendChild(d); }
