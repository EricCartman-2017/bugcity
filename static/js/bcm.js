// ================================================================ BCM: BUGCITY MUSIC
// One musical universe (the "Something About Us" feeling + a dusty, soulful boom-bap side), played live from STEMS.
// - Library: static/music/library/<id>.json — every song is stored as stems (drums, bass, chords, pad, lead, counter, texture)
//   + metadata (bpm, key, time signature, progression, sections, length, instruments, mood, energy). Originals are never edited.
// - Outside (city / park): the song for the real weather (weather.js) — rain, storm, snow, fog, wind, sun, golden hour, night, clouds.
// - Inside a building: the REMIX ENGINE combines the building's song (harmony + melody) with the outside weather song
//   (texture, rhythm, bass, counter-melodies, answering phrases), synced to one tempo and key, phrase by phrase.
// - Weather / room changes are musical events: stems swap one by one on phrase boundaries, with a pivot chord into the new key.
// - The DJ cricket's REMIX NOW makes a new arrangement of what's playing inside + outside and saves it as a NEW library song.
const BCM = (() => {
  const PC = {C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11};
  const PCN = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const SCALE = {major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11]};
  const MODE_OFF = {major: 0, dorian: 2, phrygian: 4, lydian: 5, mixolydian: 7, minor: 9};   // tonic above its parent major key
  const Q = {maj: [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], m11: [0, 3, 7, 10, 14, 17],
    '7': [0, 4, 7, 10], '9': [0, 4, 7, 10, 14], '9sus': [0, 5, 7, 10, 14], sus2: [0, 2, 7], add9: [0, 4, 7, 14], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9]};
  const ROM = {I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11};
  const SLOTS = ['drums', 'bass', 'chords', 'pad', 'lead', 'counter', 'riff', 'sample'];
  const DEF_LV = {drums: 1, bass: 1, chords: 1, pad: .8, lead: 1, counter: .8, riff: .8, sample: 1, tex: 1};
  // building -> its own song (inside). Anything not listed uses the foundation song.
  const INSIDE = {hub: 'warm-signal', lab: 'polaroid-static', workshop: 'iron-ring', finance: 'skyline-drift', tower: 'three-am-streetlight', guild: 'circuit-heart'};
  // the DJ's per-room tuning (server: /api/dj/tuning, written by the DJ who works for the Architect): song picks + lead / bpm / tone / swing per room
  const TUNE = {rooms: {}, stamp: ''};
  async function loadTune(){ try { const r = await fetch('/api/dj/tuning', {cache: 'no-store'}); if (r.ok){ const d = await r.json(); const st = JSON.stringify(d.rooms || {}); if (st !== TUNE.stamp){ TUNE.rooms = d.rooms || {}; TUNE.stamp = st; TUNE.k = String(Math.max(0, ...Object.values(TUNE.rooms).map(x => x.ts || 0))); } } } catch(e){} setTimeout(loadTune, 60000); }
  const SND_TIP = $('btnSound').title;
  function showMuted(){ const b = $('btnSound'); b.classList.toggle('fmuted', !!BWM.file); b.title = BWM.file ? 'Muted by tuning.json' : SND_TIP; }   // crossed-out speaker + dim + tooltip while tuning.json says muted (display only; audio untouched)
  async function loadMute(){ try { const r = await fetch('/static/music/tuning.json', {cache: 'no-store'}); if (r.ok){ const d = await r.json(); BWM.file = d.muted !== false; showMuted(); } } catch(e){} }   // "muted" lives in tuning.json (default muted); a failed read keeps the last value
  loadMute(); setInterval(loadMute, 60000);   // checked right at page load, then every minute
  setTimeout(loadTune, 1500);
  const tuneOf = vk => (TUNE.rooms && TUNE.rooms[vk]) || null;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mod = (a, n) => ((a % n) + n) % n;
  function hash(s){ let h = 2166136261; for (const ch of String(s)){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed){ let a = seed >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const pick = (R, arr) => arr[Math.floor(R() * arr.length) % arr.length];

  // ---------------------------------------------------------------- parsing + expansion (song file -> bars)
  function parseChord(s){ if (s && typeof s === 'object') return {r: mod(s.r, 12), q: s.q};
    const m = /^(b|#)?(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(.*)$/.exec(s); if (!m) throw new Error('bad chord ' + s);
    const r = mod(ROM[m[2].toUpperCase()] + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0), 12), low = m[2] === m[2].toLowerCase(), q = m[3] || (low ? 'm' : 'maj');
    if (!Q[q]) throw new Error('bad chord quality ' + s); return {r, q}; }
  function parseMel(s){ if (!s) return null; if (Array.isArray(s)) return s; const out = []; let t = 0;
    for (const x of String(s).trim().split(/\s+/)){ const [n, l] = x.split(':'), len = +l; if (n !== 'r') out.push({s: t, len, rel: +n}); t += len; } return out; }
  function melStr(notes){ let t = 0; const o = []; for (const n of notes.slice().sort((a, b) => a.s - b.s)){ if (n.s > t) o.push('r:' + (n.s - t)); o.push(n.rel + ':' + n.len); t = n.s + n.len; } if (t < 16) o.push('r:' + (16 - t)); return o.join(' '); }
  const chordName = (pc, c) => PCN[mod(pc + c.r, 12)] + (c.q === 'maj' ? '' : c.q);
  const EXP = new Map();
  function expand(t){ if (EXP.has(t.id) && EXP.get(t.id).t === t) return EXP.get(t.id);
    const pc = PC[t.key.tonic], mode = SCALE[t.key.mode] ? t.key.mode : 'major', base = 60 + pc - (pc > 6 ? 12 : 0), bars = [];
    if (Array.isArray(t.bars)) for (const b of t.bars) bars.push({chord: parseChord(b.chord), mel: parseMel(b.mel), sec: b.sec || '', lv: Object.assign({}, DEF_LV, b.lv), leadInst: b.leadInst || null, fade: b.fade || 0, comp: b.comp || null, chops: b.chops || null});
    else for (const S of t.form){ const prog = t.progressions[S.prog].map(parseChord), n = prog.length;
      for (let k = 0; k < S.bars; k++){ const pass = Math.floor(k / n), mk = S.mel ? S.mel[pass % S.mel.length] : null;
        bars.push({chord: prog[k % n], mel: mk ? parseMel(t.melodies[mk][k % n]) : null, sec: S.sec, lv: Object.assign({}, DEF_LV, S.lv), leadInst: null, fade: S.fade && k === 0 ? S.bars : 0}); } }
    const x = {t, id: t.id, title: t.title, pc, mode, base, scale: SCALE[mode], bpm: t.bpm, energy: t.energy == null ? .5 : t.energy, stems: t.stems || {}, bars};
    EXP.set(t.id, x); return x; }
  const texOf = st => [st.texture, st.texture2].filter(Boolean).map(x => ({type: x.type, level: x.level == null ? .5 : x.level}));
  // a playable plan: absolute pitches, one set of stem definitions, a list of bars
  function planFromTrack(x){ const lead = (x.stems.lead || {}).inst || 'robot';
    return {key: 'trk:' + x.id, title: x.title, ids: [x.id], bpm: x.bpm, pc: x.pc, mode: x.mode, base: x.base, energy: x.energy, track: x.t, fx: x.t.fx || null, lab: x.t.lab || null,
      defs: {drums: x.stems.drums || null, bass: x.stems.bass || null, chords: x.stems.chords || null, pad: x.stems.pad || null, counter: x.stems.counter || null, riff: x.stems.riff || null, sample: x.stems.sample || null, tex: texOf(x.stems)},
      bars: x.bars.map(b => ({chord: b.chord, lead: b.mel ? b.mel.map(n => ({s: n.s, len: n.len, m: x.base + n.rel})) : null, leadInst: b.leadInst || lead, lv: b.lv, sec: b.sec, fade: b.fade, comp: b.comp, chops: b.chops}))}; }

  // ---------------------------------------------------------------- the REMIX ENGINE
  function keyShift(O, F){ const pf = mod(F.pc - MODE_OFF[F.mode], 12), po = mod(O.pc - MODE_OFF[O.mode], 12); let d = mod(pf - po, 12); if (d > 6) d -= 12; return d; }   // align the parent keys: every O note lands in F's scale
  const family = m => (m === 'major' || m === 'lydian' || m === 'mixolydian') ? 'major' : 'minor';
  function nearest(m, pcs){ if (pcs.includes(mod(m, 12))) return m; for (let d = 1; d <= 6; d++){ if (pcs.includes(mod(m - d, 12))) return m - d; if (pcs.includes(mod(m + d, 12))) return m + d; } return m; }
  function chordPcs(pc, c){ return Q[c.q].map(i => mod(pc + c.r + i, 12)); }
  function snap(m, cps, sps, strong){ const p = mod(m, 12);
    if (strong && !cps.includes(p) && cps.some(c => mod(p - c, 12) === 1 || mod(c - p, 12) === 1)) return nearest(m, cps);   // a semitone rub on a strong beat -> nearest chord tone
    if (!sps.includes(p) && !cps.includes(p)) return nearest(m, cps.concat(sps)); return m; }
  const median = a => { if (!a.length) return 72; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
  // what a weather song likes to lend to the room it plays into
  const LEND = {rain: {drums: .55, counter: .55, pad: .35, lead: .35, bass: .2, riff: .45}, storm: {bass: .8, drums: .7, pad: .8, lead: .2, riff: .4},
    snow: {counter: .8, pad: .65, lead: .5, drums: .1, riff: .55}, fog: {pad: .9, bass: .45, lead: .3, riff: .35}, windy: {counter: .85, drums: .5, pad: .3, lead: .3, riff: .7},
    sunny: {counter: .75, drums: .5, lead: .4, bass: .3, riff: .6}, cloudy: {pad: .7, drums: .55, lead: .3, riff: .4}, golden: {pad: .8, counter: .55, lead: .5, riff: .6},
    night: {lead: .6, drums: .4, pad: .45, riff: .5}, _: {drums: .5, bass: .4, counter: .5, pad: .5, lead: .5, riff: .5}};
  function stretchDrums(d, f){ if (!d) return d; const o = Object.assign({}, d), keys = ['k', 's', 'h', 'oh', 'p', 'sh'];
    for (const k of keys){ const s = d[k] || ''; if (!s) continue; let n = '';
      for (let i = 0; i < 16; i++) n += f < 1 ? (i % 2 ? '.' : s[i >> 1]) : ((s[(i * 2) % 16] !== '.' ? s[(i * 2) % 16] : s[(i * 2 + 1) % 16]) || '.');
      o[k] = n; } o.groove = (d.groove || '') + (f < 1 ? '-half' : '-double'); return o; }
  // F = the host song (harmony, form), O = the guest song (outside / weather). Same inputs + same seed = same remix; a new seed = a new arrangement.
  function remix(F, O, seed){ const R = rng(hash(F.id + '|' + O.id + '|' + seed));
    const ratio = O.bpm / F.bpm, tOK = Math.abs(Math.log2(ratio)) < .2, hOK = !tOK && Math.min(Math.abs(Math.log2(ratio * 2)), Math.abs(Math.log2(ratio / 2))) < .2;
    const score = (tOK ? 1 : hOK ? .65 : .35) * (family(F.mode) === family(O.mode) ? 1 : .85) * (1 - Math.abs(F.energy - O.energy) * .6), compatible = score >= .45;
    const shift = keyShift(O, F), wcat = (O.t.weather && O.t.weather[0]) || '_', lend = LEND[wcat] || LEND._, take = {}, notes = [];
    for (const s of ['drums', 'bass', 'pad', 'counter', 'lead', 'riff']) take[s] = !!(O.stems[s] || (s === 'lead' && O.bars.some(b => b.mel))) && R() < (lend[s] || 0);
    if (!Object.values(take).some(Boolean)){ const best = Object.keys(lend).filter(s => s !== '_' && (O.stems[s] || s === 'lead')).sort((a, b) => lend[b] - lend[a])[0]; if (best) take[best] = true; }
    if (!compatible){ take.lead = take.drums = take.bass = false; notes.push('songs too different: only atmosphere, pad and counter-lines cross over'); if (O.stems.pad) take.pad = true; }
    let oDrums = O.stems.drums || null; if (take.drums && !tOK){ if (hOK){ oDrums = stretchDrums(oDrums, ratio < 1 ? .5 : 2); notes.push('guest groove re-timed to fit the tempo'); } else take.drums = false; }
    if (take.drums && oDrums && !(oDrums.k || oDrums.s)) take.drums = false;   // a groove with no kick or snare can't carry a room
    const oMel = O.bars.filter(b => b.mel && b.mel.length).map(b => b.mel); if (!oMel.length) take.lead = false;
    const leadMode = take.lead ? pick(R, ['call', 'guest', 'call', 'echo']) : 'host';
    const fLead = []; for (const b of F.bars) if (b.mel) for (const n of b.mel) fLead.push(F.base + n.rel);
    const oLead = []; for (const m of oMel) for (const n of m) oLead.push(O.base + n.rel + shift);
    const oct = Math.round((median(fLead) - median(oLead)) / 12) * 12, fScale = F.scale.map(i => mod(F.pc + i, 12));
    const defs = {drums: take.drums ? oDrums : F.stems.drums || null, bass: take.bass ? O.stems.bass : F.stems.bass, chords: F.stems.chords,
      pad: take.pad ? O.stems.pad : F.stems.pad || null, counter: take.counter ? O.stems.counter : (F.stems.counter || null), riff: take.riff ? O.stems.riff : (F.stems.riff || null),
      tex: texOf(O.stems).map(x => ({type: x.type, level: Math.min(1, x.level * 1.15)})).concat(texOf(F.stems).map(x => ({type: x.type, level: x.level * .55})))};
    if (!defs.pad && O.stems.pad && R() < .5) defs.pad = O.stems.pad;
    // arrangement: F's form, with seeded variations
    const bars = [], secs = [...new Set(F.bars.map(b => b.sec))], strip = R() < .45 ? pick(R, secs.filter(s => !/intro|outro/.test(s))) : null;
    if (R() < .5) for (let i = 0; i < 2; i++) bars.push({chord: F.bars[0].chord, lead: null, leadInst: null, sec: 'arrival', fade: i === 0 ? 2 : 0,
      lv: Object.assign({}, DEF_LV, {drums: 0, bass: 0, lead: 0, counter: defs.counter ? .9 : 0, pad: 1, chords: .7})});
    let j = Math.floor(R() * oMel.length), melBar = 0, prevSec = '';
    const hostInst = (F.stems.lead || {}).inst || 'robot', guestInst = (O.stems.lead || {}).inst || hostInst;
    for (const b of F.bars){ if (b.sec !== prevSec){ prevSec = b.sec; melBar = 0; }
      const lv = Object.assign({}, b.lv); if (b.sec === strip){ lv.drums = 0; lv.bass = Math.min(lv.bass, .5); }
      let lead = null, inst = hostInst, cps = chordPcs(F.pc, b.chord);
      if (b.mel){ let guest = false;
        if (leadMode === 'call') guest = Math.floor(melBar / 4) % 2 === 1;
        else if (leadMode === 'guest') guest = /theme|bridge|rise|open/.test(b.sec);
        else if (leadMode === 'echo') guest = melBar % 2 === 1;
        if (guest){ const src = oMel[j++ % oMel.length]; inst = guestInst;
          lead = src.map(n => { let m = O.base + n.rel + shift + oct; m = snap(m, cps, fScale, n.s % 4 === 0 && n.len >= 2); while (m < 60) m += 12; while (m > 88) m -= 12; return {s: n.s, len: n.len, m}; }); }
        else lead = b.mel.map(n => ({s: n.s, len: n.len, m: F.base + n.rel}));
        melBar++; }
      bars.push({chord: b.chord, lead, leadInst: inst, lv, sec: b.sec, fade: b.fade}); }
    const from = {drums: take.drums ? O.id : F.id, bass: take.bass ? O.id : F.id, chords: F.id, pad: defs.pad === O.stems.pad && O.stems.pad ? O.id : F.id,
      counter: defs.counter ? (take.counter ? O.id : F.id) : null, riff: defs.riff ? (take.riff ? O.id : F.id) : null, lead: leadMode === 'host' ? F.id : F.id + ' + ' + O.id, texture: O.id + ' + ' + F.id, harmony: F.id};
    return {key: 'mix:' + F.id + ':' + O.id + ':' + seed, title: mixTitle(F, O, R), ids: [F.id, O.id], bpm: F.bpm, pc: F.pc, mode: F.mode, base: F.base,
      energy: Math.round((F.energy * .65 + O.energy * .35) * 100) / 100, defs, bars,
      recipe: {seed, host: F.id, guest: O.id, compatibility: Math.round(score * 100) / 100, key_shift: shift, lead_mode: leadMode, stems_from: from, stripped_section: strip, notes}}; }
  const WORDS = ['Afterglow', 'Signal', 'Static', 'Neon', 'Memory', 'Circuit', 'Echo', 'Satellite', 'Lights', 'Frequency', 'Heart', 'Midnight', 'Drift', 'Window', 'Wire', 'Glow', 'Tape', 'Rooftop', 'Antenna', 'Pulse'];
  function mixTitle(F, O, R){ const w = s => s.split(/\s+/).filter(x => !/^(the|a|of|in|three|a\.m\.)$/i.test(x)); const a = w(F.title), b = w(O.title), taken = new Set(LIB.tracks.map(t => t.title));
    const opts = () => [a[0] + ' ' + b[b.length - 1], b[0] + ' ' + a[a.length - 1], a[a.length - 1] + ' / ' + b[b.length - 1], a[0] + ' ' + pick(R, WORDS), pick(R, WORDS) + ' ' + b[b.length - 1], b[0] + ' ' + pick(R, WORDS)];
    for (let i = 0; i < 12; i++){ const t = pick(R, opts()); if (!taken.has(t) && !(C.plan && C.plan.title === t)) return t; }
    let t = a[0] + ' ' + b[b.length - 1], n = 2; while (taken.has(t + ' ' + n)) n++; return t + ' ' + n; }
  // a remix (or any plan) as a NEW library song: stems + bars + metadata + where it came from
  function planToTrack(p){ const id = ((p.lab ? 'beat-' : 'remix-') + p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + (p.recipe ? p.recipe.seed : Date.now()) % 100000).replace(/-+/g, '-');
    const parents = (p.ids || []).map(i => LIB.byId[i]).filter(Boolean), mood = [...new Set([].concat(...parents.map(t => t.mood || [])))].slice(0, 5);
    const stems = {drums: p.defs.drums, bass: p.defs.bass, chords: p.defs.chords, pad: p.defs.pad, counter: p.defs.counter, riff: p.defs.riff, sample: p.defs.sample, lead: {inst: (p.bars.find(b => b.lead) || {}).leadInst || 'robot'}};
    p.defs.tex.forEach((x, i) => { stems[i ? 'texture' + (i + 1) : 'texture'] = x; }); for (const k of Object.keys(stems)) if (!stems[k]) delete stems[k];
    const t = {id, title: p.title, collection: 'remix', version: 1, original: false, weather: null, place: 'any', bpm: p.bpm, key: {tonic: PCN[p.pc], mode: p.mode}, timeSig: '4/4',
      energy: p.energy, mood, character: 'A BugCity remix of ' + parents.map(t => t.title).join(' and ') + '.', parents: p.ids, recipe: p.recipe, stems,
      progression_names: [...new Set(p.bars.map(b => chordName(p.pc, b.chord)))],
      bars: p.bars.map(b => Object.assign({chord: {r: b.chord.r, q: b.chord.q}, mel: b.lead ? melStr(b.lead.map(n => ({s: n.s, len: n.len, rel: n.m - p.base}))) : null, leadInst: b.lead ? b.leadInst : null, lv: b.lv, sec: b.sec, fade: b.fade || 0},
        b.comp ? {comp: b.comp} : {}, b.chops ? {chops: b.chops} : {})),
      created: Math.round(Date.now() / 1000)};
    if (p.fx) t.fx = p.fx; if (p.lab){ t.lab = p.lab; t.collection = 'beats'; t.character = 'A Beat Lab flip (' + p.lab.style + ') of ' + (p.lab.srcTitle || 'a sample') + ', after ' + p.lab.round + ' rounds of chopping.'; t.parents = p.lab.parents || p.ids; }
    t.bars_total = t.bars.length; t.duration_sec = Math.round(t.bars_total * 240 / p.bpm * 10) / 10;
    t.instrumentation = Object.fromEntries(Object.entries(stems).map(([k, v]) => [k, v.inst || v.kit || v.type]));
    return t; }

  // ---------------------------------------------------------------- the library
  const LIB = {ready: false, tracks: [], byId: {}, loading: false};
  async function loadLib(){ if (LIB.loading) return; LIB.loading = true;
    try { let list = null;
      try { const r = await fetch('/api/lib', {cache: 'no-store'}); if (r.ok){ const d = await r.json(); if (d && Array.isArray(d.tracks) && d.tracks.length && d.tracks[0].stems) list = d.tracks; } } catch(e){}
      if (!list){ const ix = await (await fetch('/static/music/library/index.json?t=' + Date.now(), {cache: 'no-store'})).json();
        list = (await Promise.all(ix.tracks.map(x => fetch('/static/music/library/' + (x.file || x.id + '.json') + '?t=' + Date.now(), {cache: 'no-store'}).then(r => r.ok ? r.json() : null).catch(() => null)))).filter(Boolean); }
      setLib(list); } catch(e){ console.warn('[music] library failed to load', e); setTimeout(() => { LIB.loading = false; loadLib(); }, 8000); return; }
    LIB.loading = false; }
  function setLib(list){ const ok = []; for (const t of list){ try { expand(t); ok.push(t); } catch(e){ console.warn('[music] skipped', t && t.id, e.message); } }
    LIB.tracks = ok; LIB.byId = Object.fromEntries(ok.map(t => [t.id, t])); LIB.ready = ok.length > 0; PLANS.clear(); }

  // ---------------------------------------------------------------- what should be playing now
  function weatherCat(){ const W = typeof WXS !== 'undefined' ? WXS : null, sun = typeof wxSun === 'function' ? wxSun() : {night: false, warm: 0, dark: 0};
    if (!W || !W.ok) return sun.night ? 'night' : 'sunny';
    if (W.storm || W.rain >= .8) return 'storm'; if (W.rain > 0) return 'rain'; if (W.snow > 0) return 'snow'; if (W.fog > 0) return 'fog';
    if (sun.warm > .45 && sun.dark < .8) return 'golden'; if (sun.night) return 'night'; if (W.wind > .5) return 'windy'; if (W.cloud > .55) return 'cloudy'; return 'sunny'; }
  const hourNow = () => typeof wxHour === 'function' ? wxHour() : new Date().getHours();
  const dayKey = () => { const t = new Date(); return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate(); };
  function outsideTrack(cat){ const late = hourNow() >= 1 && hourNow() < 5;
    let c = LIB.tracks.filter(t => t.original !== false && (t.weather || []).includes(cat) && (cat !== 'night' || !!t.late_night === late));
    if (!c.length) c = LIB.tracks.filter(t => (t.weather || []).includes(cat)); if (!c.length) c = [LIB.byId['midnight-frequency'] || LIB.tracks[0]];
    c.sort((a, b) => a.id < b.id ? -1 : 1); return c[hash(dayKey() + ':' + cat + ':' + Math.floor(hourNow() / 4)) % c.length]; }
  const ST = {pin: null, over: null, undo: [], auto: 'daily', variant: {}, lastInside: 'warm-signal', E: .4, label: '', lastLog: '', work: {}};
  try { const s = JSON.parse(localStorage.getItem('bugworks.bcm') || '{}'); Object.assign(ST, {pin: s.pin || null, auto: s.auto || 'daily', variant: s.variant || {}, dark: s.dark !== false}); } catch(e){}
  const saveST = () => { try { localStorage.setItem('bugworks.bcm', JSON.stringify({pin: ST.pin, auto: ST.auto, variant: ST.variant, dark: ST.dark})); } catch(e){} };
  const autoSeed = () => ST.auto === 'off' ? 0 : ST.auto === '6h' ? dayKey() * 10 + Math.floor(new Date().getHours() / 6) : dayKey();
  const PLANS = new Map();
  function cached(key, make){ if (PLANS.has(key)) return PLANS.get(key); const p = make(); p.key = key; PLANS.set(key, p); if (PLANS.size > 40) PLANS.delete(PLANS.keys().next().value); return p; }
  function viewKey(){ try { if (typeof HIVV !== 'undefined' && typeof VIEW !== 'undefined' && VIEW === HIVV) return 'home'; if (typeof SKYV !== 'undefined' && typeof VIEW !== 'undefined' && VIEW === SKYV) return 'sky'; return typeof musicKey === 'function' ? musicKey() : 'city'; } catch(e){ return 'city'; } }
  function desire(){ const p = desire0(); if (!p || p.lab || p.hard || p.calm || ST.dark === false) return p; const vk = viewKey(), out = /^(city|park)$/.test(vk);   // NecroDancer-style everywhere
    const zone = out ? 'wx:' + (p.cat || weatherCat()) : vk, working = !out && !!p.working;
    return cached(p.key + ':mega:' + zone + (working ? ':work' : '') + ':' + (TUNE.k || ''), () => mega(p, zone, working)); }   // Megalobox city sound, day and night (the weather picks the lead + tempo outside)
  function desire0(){ const cat = weatherCat(), out = outsideTrack(cat), vk = viewKey();
    if (vk === 'home'){ const ids = HOME_SONGS.filter(i => LIB.byId[i]), id = ids.length ? ids[hash(dayKey() + ':home') % ids.length] : out.id, sl = homeSleep() >= .5;   // home: the calm theme, lighter while the bugs sleep
      if (lofiTime()) return cached('home:' + id + ':lofi:' + (sl ? 'sleep' : 'awake'), () => lofi(planFromTrack(expand(LIB.byId[id] || out)), false, sl, 'home'));
      return cached('home:' + id + ':' + out.id + ':' + (sl ? 'sleep' : 'awake'), () => flynn(planFromTrack(expand(LIB.byId[id] || out)), out, sl)); }
    if (ST.pin && LIB.byId[ST.pin]){ const t = LIB.byId[ST.pin]; return cached('pin:' + t.id, () => planFromTrack(expand(t))); }
    if (ST.over && ST.over.view === vk) return ST.over.plan; ST.over = null;
    if (vk === 'city' || vk === 'park'){ return cached('out:' + out.id, () => Object.assign(planFromTrack(expand(out)), {cat})); }
    if (vk === 'sky'){ if (LAB.plan) return LAB.plan; if (!LAB.busy) labBuild();
      const mixes = LIB.tracks.filter(t => t.collection === 'remix').sort((a, b) => (b.created || 0) - (a.created || 0));
      if (mixes[0]) return cached('trk:' + mixes[0].id, () => planFromTrack(expand(mixes[0])));
      if (LIB.byId['quiet-equation']) return cached('trk:quiet-equation', () => planFromTrack(expand(LIB.byId['quiet-equation'])));
      const F = expand(LIB.byId[ST.lastInside] || LIB.byId['warm-signal'] || LIB.tracks[0]), O = expand(out), sd = autoSeed() + 7;
      return cached('mix:' + F.id + ':' + O.id + ':' + sd, () => remix(F, O, sd)); }
    const T = tuneOf(vk), wsId = (T && T.work && LIB.byId[T.work]) ? T.work : WORK_SONG[vk], isId = (T && T.inside && LIB.byId[T.inside]) ? T.inside : INSIDE[vk];   // the DJ's picks win when set
    const wk = wsId && LIB.byId[wsId] && workingNow(vk);   // bugs working here = the building's working song
    const inId = wk ? wsId : LIB.byId[isId] ? isId : 'warm-signal'; if (!wk) ST.lastInside = inId;
    const F = expand(LIB.byId[inId] || LIB.tracks[0]), O = expand(out), sd = autoSeed() + (ST.variant[vk] || 0) * 1009;
    return cached('trk:' + F.id + (wk ? ':work' : '') + ':' + (TUNE.k || ''), () => Object.assign(planFromTrack(F), {working: !!wk})); }   // inside: the building's own song, played as written (no automatic mash-up)

  // ---------------------------------------------------------------- audio: one bus per stem (so stems can be faded, swapped and mixed live)
  let A = null;
  function nodes(){ if (A) return A; const c = SND.ctx, g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    A = {c}; A.out = c.createBiquadFilter(); A.out.type = 'lowpass'; A.out.frequency.value = 16000; A.out.Q.value = .8; A.out.connect(SND.mix);
    A.master = g(1); A.soft = c.createBiquadFilter(); A.soft.type = 'lowpass'; A.soft.frequency.value = 16000; A.soft.Q.value = .5; A.master.connect(A.soft); A.soft.connect(A.out);   // soft = takes the edge off in calm mode
    A.pumpG = g(1); A.pumpG.connect(A.master);   // sidechain-style pumping: keys, pads and riffs breathe with the kick
    for (const [k, send, hp, pumped] of [['drums', .8, 30], ['bass', .15, 28], ['chords', 2, 140, 1], ['pad', 3.2, 180, 1], ['lead', 2.6, 220], ['counter', 2.4, 320, 1], ['riff', 2.2, 200, 1], ['sample', 1.1, 40, 1], ['tex', 1.5, 60]]){
      const b = g(1), f = c.createBiquadFilter(), lp = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; lp.type = 'lowpass'; lp.frequency.value = 16000; lp.Q.value = .7; b.connect(f); f.connect(lp); lp.connect(pumped ? A.pumpG : A.master); const s = g(send); lp.connect(s); s.connect(SND.verb); A[k] = b; (A.lp = A.lp || {})[k] = lp; }
    A.sampleIn = g(1); A.sampleLP = c.createBiquadFilter(); A.sampleLP.type = 'lowpass'; A.sampleLP.frequency.value = 16000; A.sampleLP.Q.value = .7; A.sampleIn.connect(A.sampleLP); A.sampleLP.connect(A.sample);
    A.gritIn = g(1); A.gritSh = c.createWaveShaper(); A.gritSh.oversample = '2x'; { const n = 1024, cv = new Float32Array(n); for (let i = 0; i < n; i++){ const x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(x * 5) / Math.tanh(5); } A.gritSh.curve = cv; } A.gritIn.connect(A.gritSh); A.gritSh.connect(A.bass);
    A.drumIn = g(1); A.sat = c.createWaveShaper(); A.sat.oversample = '2x'; A.drumIn.connect(A.sat); A.sat.connect(A.drums); A.satK = -1; setSat(0);
    A.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = A.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const cb = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), cd = cb.getChannelData(0); for (let i = 0; i < cd.length; i++) cd[i] = Math.random() < .00012 ? (Math.random() * 2 - 1) * (.2 + Math.random() * .6) : 0; A.crackle = cb;
    A.dlyIn = g(1); A.dly = c.createDelay(1.5); A.dly.delayTime.value = .3; { const fb = g(.3), dw = g(.45), dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2400; A.dlyIn.connect(A.dly); A.dly.connect(dl); dl.connect(fb); fb.connect(A.dly); dl.connect(dw); dw.connect(A.master); }   // dotted-8th echo for the guitar + voice chops
    A.room = g(.5); A.room.connect(SND.verb);   // short room send for the snare
    A.beds = {}; return A; }
  function setSat(k){ if (A.satK === k) return; A.satK = k; const n = 1024, cv = new Float32Array(n); for (let i = 0; i < n; i++){ const x = i / (n - 1) * 2 - 1; cv[i] = k ? Math.tanh(x * (1 + k * 3)) / Math.tanh(1 + k * 3) : x; } A.sat.curve = cv; }
  const f2 = m => 440 * Math.pow(2, (m - 69) / 12);
  function osc(type, fr, at, end, to, det){ const o = A.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(fr, at); if (det) o.detune.setValueAtTime(det, at); if (to) o.connect(to); o.start(at); o.stop(end + .05); return o; }
  function amp(dest, at, a, peak, hold, rel){ const g = A.c.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(Math.max(.0002, peak), at + a); g.gain.setValueAtTime(Math.max(.0002, peak), at + Math.max(a, hold)); g.gain.exponentialRampToValueAtTime(.0001, at + Math.max(a, hold) + rel); g.connect(dest); return g; }
  function lpf(fr, q, to){ const f = A.c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fr; f.Q.value = q || .7; f.connect(to); return f; }
  function noise(at, dur, vol, type, fr, q, dest){ const s = A.c.createBufferSource(), f = A.c.createBiquadFilter(), g = A.c.createGain(); s.buffer = A.nb; f.type = type; f.frequency.value = fr; f.Q.value = q;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0005, at + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(at, Math.random() * 1.5); s.stop(at + dur + .02); }
  function vib(o, at, end, fr, depth, delay){ const l = A.c.createOscillator(), g = A.c.createGain(); l.frequency.value = 5.2; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0, at + delay); g.gain.linearRampToValueAtTime(fr * depth, at + delay + .25); l.connect(g); for (const x of o) g.connect(x.frequency); l.start(at); l.stop(end + .05); }
  // little sends: a delay (dotted 8th, set per bar) and the room reverb; used by the Megalobox guitar and voice chops
  function fxSend(g, dly, rev){ if (dly){ const s = A.c.createGain(); s.gain.value = dly; g.connect(s); s.connect(A.dlyIn); } if (rev){ const r = A.c.createGain(); r.gain.value = rev; g.connect(r); r.connect(SND.verb); } }
  // voice chop: a saw through two bandpass "mouths"; ah = 800 Hz (Q7) + 1150 Hz (Q6), oo = 350 Hz (Q8) + 800 Hz (Q6); 1.5-3 sixteenths long; ah / oo alternate
  function megaChop(m, at, dur, v, dest){ const st = C.rb ? C.rb.st : .15, len = clamp(dur, st * 1.5, st * 3), end = at + len + .2, A_ = (A.oo = !A.oo) ? [[350, 8, 1.5], [800, 6, 1]] : [[800, 7, 1.5], [1150, 6, 1]];
    const g = amp(dest, at, .018, .085 * v, len * .8, .16), src = A.c.createGain(); src.gain.value = .6; osc('sawtooth', f2(m), at, end, src); osc('sawtooth', f2(m), at, end, src, 9);
    for (const [fc, q, k] of A_){ const b = A.c.createBiquadFilter(), kg = A.c.createGain(); b.type = 'bandpass'; b.frequency.value = fc; b.Q.value = q; kg.gain.value = k; src.connect(b); b.connect(kg); kg.connect(g); }
    fxSend(g, .3, .5); }
  // wah stab: chord tones (saw) through a bandpass (Q 4) that sweeps 450 -> 2200 Hz in about 1.2 sixteenths
  function megaWah(ms, at, st, v, dest){ const g = amp(dest, at, .004, .03 * v, .02, st * 2.6), bp = A.c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4; bp.frequency.setValueAtTime(450, at); bp.frequency.exponentialRampToValueAtTime(2200, at + st * 1.2); bp.connect(g);
    for (const m of ms) osc('sawtooth', f2(m), at, at + st * 3, bp); }
  // sliding sub: a sine (with a small glide from the last note), plus a short saw blip an octave up
  function megaSub(m, at, dur, v, from, saw){ const g = amp(A.bass, at, .01, .3 * v, dur * .85, .08), o = osc('sine', f2(from || m), at, at + dur + .1, g); if (from && from !== m) o.frequency.exponentialRampToValueAtTime(f2(m), at + .06);
    if (saw) osc('sawtooth', f2(m), at, at + dur + .06, lpf(800, 1, amp(A.bass, at, .004, .05 * v, dur * .5, .05))); }
  // ---- keys / chords instruments
  const KEYS = {
    rhodes(m, at, dur, v, dest){ const fr = f2(m), end = at + dur + 1.1, g = A.c.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(.042 * v, at + .006); g.gain.exponentialRampToValueAtTime(.02 * v, at + .35); g.gain.setValueAtTime(.02 * v, at + Math.max(.36, dur)); g.gain.exponentialRampToValueAtTime(.0003, end); g.connect(dest);
      const car = osc('sine', fr, at, end, g), mo = osc('sine', fr, at, end, null), mg = A.c.createGain(); mg.gain.setValueAtTime(fr * 1.5, at); mg.gain.exponentialRampToValueAtTime(fr * .12, at + .6); mo.connect(mg); mg.connect(car.frequency);
      osc('sine', fr, at, end, g, 6); const tg = amp(dest, at, .002, .01 * v, .01, .22); osc('sine', fr * 7, at, at + .25, tg); },
    glass(m, at, dur, v, dest){ KEYS.epiano(m, at, dur, v, dest); },   // the bell is retired: any old song that still asks for it gets the electric piano
    // MEGALOBOX palette: electric piano (sine chord + quiet octave triangle) and the muted jazz-guitar pluck (saw through a closing lowpass, a little delay)
    epiano(m, at, dur, v, dest){ const fr = f2(m), end = at + dur + .7, g = A.c.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(.034 * v, at + .008); g.gain.exponentialRampToValueAtTime(.017 * v, at + .4); g.gain.setValueAtTime(.017 * v, at + Math.max(.41, dur)); g.gain.exponentialRampToValueAtTime(.0003, end); g.connect(dest);
      osc('sine', fr, at, end, g); osc('sine', fr, at, end, g, 5); osc('triangle', fr * 2, at, at + .5, amp(dest, at, .004, .007 * v, .01, .35)); },
    mguitar(m, at, dur, v, dest){ const g = amp(dest, at, .003, .06 * v, .02, .3), f = A.c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(2600, at); f.frequency.exponentialRampToValueAtTime(380, at + .32); f.connect(g);
      osc('sawtooth', f2(m), at, at + .4, f); osc('triangle', f2(m + 12), at, at + .08, amp(dest, at, .002, .011 * v, .005, .05)); fxSend(g, .32, 0); },
    pluck(m, at, dur, v, dest){ const g = amp(dest, at, .004, .05 * v, .01, .55), f = A.c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(3400, at); f.frequency.exponentialRampToValueAtTime(480, at + .3); f.connect(g); osc('sawtooth', f2(m), at, at + .6, f); osc('triangle', f2(m + 12), at, at + .3, g); },
    organ(m, at, dur, v, dest){ const fr = f2(m), g = amp(dest, at, .012, .022 * v, dur * .92, .08), f = lpf(2600, .7, g); osc('sine', fr, at, at + dur + .1, f); osc('sine', fr * 2, at, at + dur + .1, f); osc('sine', fr * 3, at, at + dur + .1, f, 4); osc('square', fr / 2, at, at + dur + .1, lpf(500, .7, f)); },
    arp(m, at, dur, v, dest){ const g = amp(dest, at, .003, .028 * v, dur * .5, .12), f = lpf(2200, 1, g); osc('square', f2(m), at, at + dur + .2, f); },
    harpsi(m, at, dur, v, dest){ const fr = f2(m), g = amp(dest, at, .002, .034 * v, .01, Math.min(.5, .18 + dur)), f = A.c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(5200, at); f.frequency.exponentialRampToValueAtTime(1300, at + .22); f.connect(g);
      osc('sawtooth', fr, at, at + .6, f, -7); osc('sawtooth', fr, at, at + .6, f, 7); const g2 = amp(dest, at, .002, .008 * v, .01, .15); osc('square', fr * 2, at, at + .2, g2); },
    guitar(m, at, dur, v, dest){ const fr = f2(m), g = amp(dest, at, .003, .055 * v, Math.min(dur * .5, .25), .3), hp = A.c.createBiquadFilter(), f = A.c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 280; f.type = 'lowpass'; f.Q.value = 1.1;
      f.frequency.setValueAtTime(3400, at); f.frequency.exponentialRampToValueAtTime(1500, at + .16); hp.connect(f); f.connect(g); const o = osc('sawtooth', fr * .992, at, at + dur + .5, hp); o.frequency.exponentialRampToValueAtTime(fr, at + .02); osc('triangle', fr, at, at + dur + .5, hp, 5); noise(at, .015, .02 * v, 'bandpass', 3000, 2, dest); },
    brass(m, at, dur, v, dest){ const g = amp(dest, at, .045, .03 * v, Math.max(.05, dur * .8), .3), f = A.c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.6;   // synth brass: swells open, then settles
      f.frequency.setValueAtTime(450, at); f.frequency.exponentialRampToValueAtTime(2800, at + .09); f.frequency.exponentialRampToValueAtTime(1300, at + .45); f.connect(g); for (const d of [-9, 0, 9]) osc('sawtooth', f2(m), at, at + dur + .4, f, d); },
    clav(m, at, dur, v, dest){ const g = amp(dest, at, .002, .04 * v, .02, Math.min(.3, dur + .05)), bp = A.c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 2.5; bp.connect(g); osc('square', f2(m), at, at + dur + .3, bp); osc('sawtooth', f2(m + 12), at, at + dur + .3, bp, 4); },
    piano(m, at, dur, v, dest){ const fr = f2(m), ln = fr < 300 ? 2.6 : 1.9, g = amp(dest, at, .005, .05 * v, .012, ln); osc('triangle', fr, at, at + ln + .1, g); osc('triangle', fr, at, at + ln + .1, g, 7); const g2 = amp(dest, at, .003, .014 * v, .01, .5); osc('sine', fr * 2, at, at + .6, g2); noise(at, .02, .012 * v, 'bandpass', Math.min(5000, fr * 5), 1.5, dest); },
  };
  const PADS = {
    strings(ms, at, dur, v, dest){ const g = amp(dest, at, dur * .35, .014 * v, dur, .5), f = lpf(1150, .6, g); for (const m of ms){ osc('sawtooth', f2(m), at, at + dur + .6, f, -8); osc('sawtooth', f2(m), at, at + dur + .6, f, 8); } },
    dark(ms, at, dur, v, dest){ const g = amp(dest, at, dur * .4, .016 * v, dur, .6), f = lpf(620, 1.1, g); for (const m of ms){ osc('sawtooth', f2(m - 12), at, at + dur + .7, f, -10); osc('sawtooth', f2(m), at, at + dur + .7, f, 9); } },
    synthstr(ms, at, dur, v, dest){ const g = amp(dest, at, Math.min(1.2, dur * .3), .011 * v, dur, .7), f = A.c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .9; f.frequency.setValueAtTime(900, at); f.frequency.linearRampToValueAtTime(2200, at + dur * .6); f.frequency.linearRampToValueAtTime(1300, at + dur + .6); f.connect(g);
      for (const m of ms){ for (const d of [-11, 0, 12]) osc('sawtooth', f2(m), at, at + dur + .8, f, d); } },
    air(ms, at, dur, v, dest){ const g = amp(dest, at, dur * .45, .02 * v, dur, .7), f = lpf(2400, .5, g); for (const m of ms){ osc('triangle', f2(m + 12), at, at + dur + .8, f, -5); osc('sine', f2(m), at, at + dur + .8, f, 5); } },
  };
  const LEADS = {
    robot(m, at, dur, v, dest, prev){ const fr = f2(m), end = at + dur + .25, out = amp(dest, at, .06, .068 * v, Math.max(.07, dur - .05), .2), src = A.c.createGain(), from = prev && Math.abs(prev - m) <= 7 ? f2(prev) : fr;
      const s1 = osc('sawtooth', from, at, end, src), s2 = osc('sawtooth', from, at, end, src, 9); for (const o of [s1, s2]) o.frequency.exponentialRampToValueAtTime(fr, at + .07); vib([s1, s2], at, end, fr, .01, .25);
      [[325, 450, 800], [700, 850, 1200], [2500, 2500, 2500]].forEach((F, i) => { const b = A.c.createBiquadFilter(), bg = A.c.createGain(); b.type = 'bandpass'; b.Q.value = 8; b.frequency.setValueAtTime(F[0], at); b.frequency.linearRampToValueAtTime(dur > .5 ? F[2] : F[1], at + Math.min(dur, .6)); bg.gain.value = [1.8, 1.2, .5][i]; src.connect(b); b.connect(bg); bg.connect(out); });
      const dg = A.c.createGain(); dg.gain.value = .25; dg.connect(out); src.connect(lpf(900, .7, dg)); },
    synth(m, at, dur, v, dest){ const fr = f2(m), end = at + dur + .12, g = amp(dest, at, .025, .062 * v, Math.max(.03, dur - .05), .12), f = lpf(2300, .7, g); const a = osc('sawtooth', fr, at, end, f), b = osc('square', fr, at, end, f, 6); if (dur > .3) vib([a, b], at, end, fr, .011, .18); },
    glass(m, at, dur, v, dest){ KEYS.epiano(m, at, dur, v * 1.5, dest); },
    epiano(m, at, dur, v, dest){ KEYS.epiano(m, at, dur, v * 1.5, dest); },
    mguitar(m, at, dur, v, dest){ KEYS.mguitar(m, at, dur, v * 1.25, dest); },
    voice(m, at, dur, v, dest){ megaChop(m, at, dur, v, dest); },
    pluck(m, at, dur, v, dest){ KEYS.pluck(m, at, dur, v * 1.3, dest); },
    solo(m, at, dur, v, dest, prev){ const fr = f2(m), end = at + dur + .15, from = prev && Math.abs(prev - m) <= 9 ? f2(prev) : fr, g = amp(dest, at, .02, .058 * v, Math.max(.04, dur - .04), .15), f = lpf(2900, 1.4, g);   // gliding mono synth solo
      const a = osc('sawtooth', from, at, end, f), b = osc('square', from, at, end, f, 8); for (const o of [a, b]) o.frequency.exponentialRampToValueAtTime(fr, at + .06); if (dur > .25) vib([a, b], at, end, fr, .013, .16); },
    guitar(m, at, dur, v, dest){ KEYS.guitar(m, at, dur, v * 1.25, dest); },
    clean(m, at, dur, v, dest){ const fr = f2(m), end = at + dur + .1, g = amp(dest, at, .008, .055 * v, Math.max(.03, dur - .04), .1), f = A.c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.2;   // punchy synth lead: no glide, no vibrato
      f.frequency.setValueAtTime(4200, at); f.frequency.exponentialRampToValueAtTime(1700, at + .25); f.connect(g); osc('sawtooth', fr, at, end, f, -6); osc('sawtooth', fr, at, end, f, 6); osc('square', fr * 2, at, end, amp(f, at, .008, .25, Math.max(.03, dur - .04), .1)); },
    brass(m, at, dur, v, dest){ KEYS.brass(m, at, dur, v * 2.2, dest); KEYS.brass(m - 12, at, dur, v * 1.2, dest); },
    sax(m, at, dur, v, dest, prev){ const fr = f2(m), end = at + dur + .15, g = amp(dest, at, .05, .07 * v, Math.max(.05, dur - .06), .14), bp = A.c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = .9;   // breathy tenor-ish sax
      const f = lpf(2700, .8, g); bp.connect(f); const from = prev && Math.abs(prev - m) <= 4 ? f2(prev) : fr * .97, a = osc('sawtooth', from, at, end, bp), b = osc('square', from, at, end, bp, -5);
      for (const o of [a, b]) o.frequency.exponentialRampToValueAtTime(fr, at + .07); if (dur > .3) vib([a, b], at, end, fr, .012, .22); noise(at, Math.min(dur, .6), .02 * v, 'bandpass', 1600, 1.2, g); },
    piano(m, at, dur, v, dest){ KEYS.piano(m, at, dur, v * 1.2, dest); },
    horn(m, at, dur, v, dest){ const fr = f2(m), end = at + dur + .1, g = amp(dest, at, .03, .075 * v, Math.max(.04, dur - .06), .09), bp = A.c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1250; bp.Q.value = 1.3; const f = lpf(2600, .7, g); bp.connect(f);
      const o = osc('sawtooth', fr * .945, at, end, bp); o.frequency.exponentialRampToValueAtTime(fr, at + .06); if (dur > .3) vib([o], at, end, fr, .009, .2); noise(at, .05, .012 * v, 'bandpass', 2400, 2, g); },
  };
  const BASSES = {
    round(m, at, dur, v, dest){ const g = amp(dest, at, .012, .22 * v, dur * .85, .07); const a = osc('triangle', f2(m) * .97, at, at + dur + .1, g), b = osc('sine', f2(m - 12) * .97, at, at + dur + .1, g); a.frequency.exponentialRampToValueAtTime(f2(m), at + .05); b.frequency.exponentialRampToValueAtTime(f2(m - 12), at + .05); },
    sub(m, at, dur, v, dest){ const g = amp(dest, at, .02, .3 * v, dur * .9, .1); osc('sine', f2(m - 12), at, at + dur + .15, g); const g2 = amp(dest, at, .01, .05 * v, dur * .6, .08); osc('triangle', f2(m), at, at + dur, g2); },
    synth(m, at, dur, v, dest){ const g = amp(dest, at, .005, .13 * v, dur * .8, .06), f = A.c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(900, at); f.frequency.exponentialRampToValueAtTime(260, at + .18); f.connect(g); osc('sawtooth', f2(m), at, at + dur + .1, f); osc('sine', f2(m - 12), at, at + dur + .1, g); },
    moog(m, at, dur, v, dest){ const fr = f2(m), from = A.prevBass && Math.abs(A.prevBass - m) <= 12 && A.prevBassEnd > at - .02 ? f2(A.prevBass) : fr, g = amp(dest, at, .006, .16 * v, dur * .85, .07), f = A.c.createBiquadFilter();   // gliding analog bass
      f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(1500, at); f.frequency.exponentialRampToValueAtTime(380, at + .25); f.connect(g);
      for (const [type, det] of [['sawtooth', 0], ['square', -6]]){ const o = osc(type, from, at, at + dur + .1, f, det); o.frequency.exponentialRampToValueAtTime(fr, at + .045); } osc('sine', f2(m - 12), at, at + dur + .1, amp(dest, at, .006, .08 * v, dur * .85, .06)); },
    grit(m, at, dur, v){ const g = amp(A.gritIn, at, .004, .11 * v, dur * .85, .05), f = A.c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2.5; f.frequency.setValueAtTime(2200, at); f.frequency.exponentialRampToValueAtTime(520, at + .18); f.connect(g);   // distorted detuned industrial bass
      osc('sawtooth', f2(m), at, at + dur + .1, f, -14); osc('sawtooth', f2(m), at, at + dur + .1, f, 14); osc('square', f2(m - 12), at, at + dur + .1, f); },
    '808'(m, at, dur, v, dest){ const fr = f2(m), from = A.prevBass && A.prevBassEnd > at - .02 && Math.abs(A.prevBass - m) <= 12 ? f2(A.prevBass) : fr * 1.5, g = amp(dest, at, .004, .34 * v, Math.max(.05, dur * .9), .3);
      const o = osc('sine', from, at, at + dur + .4, g); o.frequency.exponentialRampToValueAtTime(fr, at + .07); const g2 = amp(dest, at, .003, .05 * v, dur * .6, .2); osc('triangle', fr * 2, at, at + dur + .3, g2); },
    upright(m, at, dur, v, dest){ const g = amp(dest, at, .004, .3 * v, .05, Math.min(.9, dur + .2)); const o = osc('sine', f2(m) * 1.02, at, at + dur + .3, g); o.frequency.exponentialRampToValueAtTime(f2(m), at + .04); const g2 = amp(dest, at, .002, .06 * v, .02, .12); osc('triangle', f2(m + 12), at, at + .2, g2); },
  };
  LEADS.robot = LEADS.clean; LEADS.solo = LEADS.clean;
  LEADS.flute = (m, at, dur, v, dest) => { const fr = f2(m), end = at + dur + .2, g = amp(dest, at, .06, .06 * v, Math.max(.06, dur - .05), .18), f = lpf(3200, .5, g);   // soft flute-like lead
    osc('sine', fr, at, end, f); osc('triangle', fr, at, end, amp(f, at, .06, .45, Math.max(.06, dur - .05), .18), 3); noise(at, Math.min(.25, dur), .006 * v, 'bandpass', fr * 2, 1.5, g); };
  KEYS.harp = (m, at, dur, v, dest) => { const fr = f2(m), g = amp(dest, at, .003, .045 * v, .01, Math.min(1.4, .6 + dur)), f = lpf(2600, .5, g); osc('triangle', fr, at, at + 1.6, f); osc('sine', fr * 2, at, at + .8, amp(f, at, .003, .3, .01, .4)); };
  LEADS.harp = (m, at, dur, v, dest) => KEYS.harp(m, at, dur, v * 1.3, dest);
  LEADS.chip = (m, at, dur, v, dest) => { const fr = f2(m), end = at + dur + .06, g = amp(dest, at, .004, .05 * v, Math.max(.03, dur * .85), .06), f = lpf(5200, .7, g);   // bright chiptune lead (square + a little saw)
    osc('square', fr, at, end, f); osc('sawtooth', fr, at, end, amp(f, at, .004, .35, Math.max(.03, dur * .85), .06), 5); };
  KEYS.chip = (m, at, dur, v, dest) => LEADS.chip(m, at, Math.min(dur, .18), v * .55, dest);   // the vocoder robot and the gliding solo are retired: they read as a robot crying
  // ---- drum kits
  function kick(at, v, kit){ const o = A.c.createOscillator(), g = A.c.createGain(), K = {soft: [110, 45, .32, .5], deep: [90, 34, .55, .65], punch: [150, 48, .22, .6], dusty: [100, 46, .3, .62], brush: [90, 45, .25, .35], trap: [170, 44, .24, .6], ares: [140, 36, .36, .8], mega: [130, 42, .38, .62]}[kit] || [110, 45, .3, .5];
    o.frequency.setValueAtTime(K[0], at); o.frequency.exponentialRampToValueAtTime(K[1], at + .12); g.gain.setValueAtTime(K[3] * v, at); g.gain.exponentialRampToValueAtTime(.001, at + K[2]); o.connect(g); g.connect(A.drumIn); o.start(at); o.stop(at + K[2] + .02);
    if (kit === 'punch' || kit === 'dusty' || kit === 'ares') noise(at, .02, (kit === 'ares' ? .14 : .08) * v, 'lowpass', 2800, .7, A.drumIn); }
  function snare(at, v, kit){ if (kit === 'ares'){ noise(at, .22, .2 * v, 'bandpass', 1400, .7, A.drumIn); noise(at, .09, .08 * v, 'highpass', 6000, .7, A.drumIn);   // metallic industrial snare
      for (const fr of [331, 474, 612]){ const gg = amp(A.drumIn, at, .001, .03 * v, .005, .09); osc('square', fr, at, at + .12, gg); } return; }
    if (kit === 'trap'){ noise(at, .13, .16 * v, 'bandpass', 2300, .8, A.drumIn); clap(at + .004, v * .8); return; }
    if (kit === 'brush'){ noise(at, .18, .07 * v, 'bandpass', 2600, .5, A.drumIn); return; }
    if (kit === 'mega'){ if (v < .3 && Math.random() < .5) return;   // ghost snare: only sometimes
      noise(at, .17, .17 * v, 'bandpass', 1900, .9, A.drumIn); noise(at, .24, .07 * v, 'bandpass', 1900, .9, A.room); const gb = amp(A.drumIn, at, .002, .1 * v, .01, .09); osc('triangle', 190, at, at + .12, gb); return; }
    const d = kit === 'dusty'; noise(at, d ? .17 : .22, (d ? .17 : .12) * v, 'bandpass', d ? 2000 : 1600, d ? .9 : .6, A.drumIn); noise(at, .07, .05 * v, 'highpass', 5000, .7, A.drumIn);
    const g = amp(A.drumIn, at, .002, .09 * v, .01, .08); osc('triangle', kit === 'deep' ? 160 : 190, at, at + .1, g); if (kit === 'deep') noise(at, .6, .05 * v, 'bandpass', 900, .5, A.drumIn); }
  const hat = (at, v, open) => noise(at, open ? .16 : .035, (open ? .032 : .04) * v, 'highpass', 8000, .7, A.drumIn);
  function perc(at, v, kit){ if (kit === 'punch'){ [0, .011, .022].forEach(o => noise(at + o, .02, .1 * v, 'bandpass', 1500, 1.2, A.drumIn)); noise(at + .03, .12, .1 * v, 'bandpass', 1300, 1, A.drumIn); }
    else noise(at, .03, .09 * v, 'bandpass', 1800, 4, A.drumIn); }
  const shaker = (at, v) => noise(at, .05, .03 * v, 'highpass', 6500, .8, A.drumIn);
  function clap(at, v){ [0, .011, .023].forEach(o => noise(at + o, .018, .09 * v, 'bandpass', 1500, 1.4, A.drumIn)); noise(at + .03, .16, .085 * v, 'bandpass', 1250, 1, A.drumIn); }
  function tamb(at, v){ noise(at, .07, .035 * v, 'bandpass', 9000, 1.2, A.drumIn); noise(at + .008, .05, .02 * v, 'highpass', 11000, .7, A.drumIn); }
  function pump(at, depth, beat){ const g = A.pumpG.gain; g.cancelScheduledValues(at); g.setValueAtTime(1 - depth, at); g.linearRampToValueAtTime(1, at + beat * .8); }
  function tom(at, fr, v){ const g = amp(A.drumIn, at, .002, .28 * v, .01, .28); const o = osc('sine', fr, at, at + .32, g); o.frequency.exponentialRampToValueAtTime(fr * .55, at + .25); }
  const hitV = ch => ch === 'x' ? 1 : ch === 'o' ? .45 : ch === 'g' ? .2 : 0;
  // riff / bass patterns: 16 tokens = chord degrees (1 3 5 7 9 8 10 12 14, 4 6), 'a' = approach the next chord, '-' = hold, '.' = rest; a trailing ' (e.g. 5') = softer
  const SEQ = new Map();
  function seq(s){ if (SEQ.has(s)) return SEQ.get(s); const tk = String(s).trim().split(/\s+/), out = [];
    tk.forEach((x, i) => { if (x === '.' || x === '-') { if (x === '-' && out.length && out[out.length - 1].s + out[out.length - 1].len === i) out[out.length - 1].len++; return; }
      out.push({s: i, len: 1, d: x.replace("'", ''), g: x.endsWith("'") ? .55 : 1}); }); SEQ.set(s, out); return out; }
  function degIv(q, d){ const iv = Q[q] || Q.maj, third = iv.find(i => i === 3 || i === 4), fifth = iv.find(i => i === 7 || i === 6) || 7, sev = iv.find(i => i === 10 || i === 11 || i === 9), sus = iv.includes(5) && third == null;
    const T = third != null ? third : (sus ? 5 : 2), S7 = sev != null ? sev : 12;
    return ({'1': 0, '3': T, '5': fifth, '7': S7, '9': 14, '8': 12, '10': T + 12, '12': fifth + 12, '14': S7 + 12, '4': 5, '6': T === 3 ? 8 : 9, '2': 2, '15': 24})[d] ?? 0; }
  function approach(base, rb){ let n = base + mod(rb.nextRootPc - rb.rootPc, 12); if (n - base > 6) n -= 12; return n === base ? base - 2 : n - 1; }
  // ---- textures (continuous beds + little events), all on the texture stem
  const TEXDEF = {vinyl: ['crackle', 0], tape: ['bandpass', 3500, .4, .012], rain: ['bandpass', 2800, .35, .06], storm: ['bandpass', 1800, .3, .09], snow: ['highpass', 7000, .7, .01],
    fog: ['lowpass', 380, .8, .07], wind: ['bandpass', 500, .9, .06], birds: null, air: ['highpass', 5500, .7, .008], static: ['bandpass', 3000, 3, .012], radio: ['bandpass', 1800, 2.5, .016], machine: null};
  function texBed(type){ if (A.beds[type] !== undefined) return A.beds[type]; const D = TEXDEF[type]; if (!D){ A.beds[type] = null; return null; } const c = A.c, g = c.createGain(); g.gain.value = 0; g.connect(A.tex);
    const s = c.createBufferSource(); s.loop = true;
    if (D[0] === 'crackle'){ s.buffer = A.crackle; s.connect(g); const h = c.createBufferSource(); h.buffer = A.nb; h.loop = true; const hf = c.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 6000; const hg = c.createGain(); hg.gain.value = .02; h.connect(hf); hf.connect(hg); hg.connect(g); h.start(); g.base = 1.4; }
    else { s.buffer = A.nb; const f = c.createBiquadFilter(); f.type = D[0]; f.frequency.value = D[1]; f.Q.value = D[2]; s.connect(f); f.connect(g); g.base = D[3] / .05;
      if (type === 'wind'){ const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .11; lg.gain.value = 320; l.connect(lg); lg.connect(f.frequency); l.start(); }
      if (type === 'storm'){ const r = c.createBufferSource(); r.buffer = A.nb; r.loop = true; const rf = c.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 140; const rg = c.createGain(); rg.gain.value = 1.6; r.connect(rf); rf.connect(rg); rg.connect(g); r.start(); }
      if (type === 'fog'){ g.drone = [osc('sine', 55, c.currentTime, c.currentTime + 1e5, g), osc('sine', 82.4, c.currentTime, c.currentTime + 1e5, g)]; } }
    s.start(); A.beds[type] = g; return g; }
  function texLevels(list, at, k){ const want = {}; for (const x of list) want[x.type] = Math.max(want[x.type] || 0, x.level * k);
    for (const type of Object.keys(A.beds || {})){ const g = A.beds[type]; if (g) g.gain.setTargetAtTime(0, at, .3); }   // no continuous noise beds (air / wind / hiss) any more
    delete want.air; delete want.wind; delete want.fog; delete want.tape; return want; }
  function texEvents(want, at, st, b16, bar){ const R = Math.random;
    if (want.rain || want.storm){ const w = (want.rain || 0) + (want.storm || 0); if (R() < .35 * w){ const g = amp(A.tex, at + R() * st, .002, .02 * w, .005, .05); osc('sine', 1700 + R() * 2200, at, at + .1, g); } }
    if (want.storm && b16 === 0 && R() < .14 * want.storm){ const t = at + R() * 2, s = A.c.createBufferSource(), f = A.c.createBiquadFilter(), g = A.c.createGain(); s.buffer = A.nb; f.type = 'lowpass'; f.frequency.value = 170; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.5 * want.storm, t + .25); g.gain.exponentialRampToValueAtTime(.001, t + 3.5); s.connect(f); f.connect(g); g.connect(A.tex); s.start(t); s.stop(t + 3.6); }
    if (want.snow && R() < .05 * want.snow){ const g = amp(A.tex, at, .003, .012 * want.snow, .01, 1.2); osc('sine', 2400 + R() * 2400, at, at + 1.3, g); }
    if (want.birds && R() < .035 * want.birds){ for (let i = 0; i < 2 + (R() * 3 | 0); i++){ const t = at + i * .09, g = amp(A.tex, t, .004, .02 * want.birds, .03, .04), o = osc('sine', 2600 + R() * 900, t, t + .1, g); o.frequency.exponentialRampToValueAtTime(3600 + R() * 900, t + .07); } }
    if (want.machine && R() < .18 * want.machine) noise(at, .012, .05 * want.machine, 'highpass', 5000, .7, A.tex);
    if (want.radio && b16 === 8 && bar % 4 === 3 && R() < .6){ for (let i = 0; i < 3; i++){ const g = amp(A.tex, at + i * .12, .002, .012 * want.radio, .05, .02); osc('sine', 1320, at + i * .12, at + i * .12 + .1, g); } }
    if (want.static && R() < .03 * want.static){ const g = amp(A.tex, at, .001, .01 * want.static, .02, .02); osc('square', 900 + R() * 1400, at, at + .06, g); } }

  // ---------------------------------------------------------------- the conductor: bars, transitions, energy
  const C = {plan: null, bar: 0, b16: 0, trans: null, pend: null, rb: null, vox: null, prevLead: null, keyNow: '', fadeUntil: 0};
  const ORDER = {weather: ['tex', 'pad', 'drums', 'riff', 'counter', 'bass', 'chords', 'lead'], remix: ['tex', 'drums', 'riff', 'counter', 'pad', 'bass', 'chords', 'lead'], view: ['tex', 'pad', 'riff', 'chords', 'drums', 'bass', 'counter', 'lead']};
  const themeIdx = p => { const i = p.bars.findIndex(b => b.lead && b.lead.length); return i < 0 ? 0 : i; };
  function energyNow(){ let act = 0; try { act = typeof activity === 'function' ? activity() : 0; } catch(e){} ST.E += (clamp(.22 + act * .2, .22, 1) - ST.E) * .35; return ST.E; }
  function gate(slot, E){ return {drums: .45 + .55 * E, bass: .7 + .3 * E, chords: 1, pad: 1.1 - .3 * E, lead: 1, counter: .35 + .65 * E, riff: .65 + .35 * E}[slot] || 1; }
  function voicing(rootPc, q){ const iv = Q[q], use = iv.length >= 4 ? iv.slice(1) : iv, base = 48 + rootPc; const t = use.map(i => { let m = base + i; while (m < 53) m += 12; while (m > 76) m -= 12; return m; }); return [...new Set(t)].sort((a, b) => a - b); }
  function barStart(at){ const p0 = C.plan;
    // 1. what should be playing? (weather / room / pin / remix)
    const want = desire(); if (want && (!C.plan || want.key !== C.keyNow)){ C.keyNow = want.key;
      if (!C.plan){ C.plan = want; C.bar = 0; }
      else { const vk = viewKey(), kind = C.forceKind || (vk !== C.vk ? 'view' : 'weather'); C.pend = {plan: want, kind}; C.forceKind = null; }
      C.vk = viewKey(); }
    if (C.pend && !C.trans){ const k = C.pend.kind, onPhrase = k === 'view' || C.bar % 4 === 0 || (C.pend.wait = (C.pend.wait || 0) + 1) > 4;
      if (onPhrase){ const L = k === 'view' ? 2 : k === 'remix' ? 4 : 8; C.trans = {from: C.plan, fromBar: C.bar, to: C.pend.plan, L, i: 0, kind: k}; C.pend = null; logNow(C.trans.to, k); } }
    const T = C.trans, p = T ? T.from : C.plan, n = p.bars.length, pb = p.bars[(T ? T.fromBar + T.i : C.bar) % n], E = Math.max(energyNow(), (p.hard || (T && T.to.hard)) ? .9 : 0);
    let chord = pb.chord, pcHarm = p.pc, lead = pb.lead, leadInst = pb.leadInst, st = 60 / p.bpm / 4, pivot = false;
    const srcs = []; let texList = [];
    if (!T){ for (const s of SLOTS) if (s !== 'lead' && p.defs[s]) srcs.push({slot: s, def: p.defs[s], bar: pb, g0: pb.lv[s] * gate(s, E), g1: pb.lv[s] * gate(s, E)}); texList = p.defs.tex.map(x => ({type: x.type, level: x.level * (pb.lv.tex == null ? 1 : pb.lv.tex)})); }
    else { const q = T.to, qb = q.bars[T.kind === 'view' ? 0 : themeIdx(q)], ord = ORDER[T.kind], L = T.L, span = Math.max(1, L / 3);
      const xAt = (slot, t) => clamp((t - ord.indexOf(slot) * (L - 1) / ord.length) / span, 0, 1);
      for (const s of SLOTS){ if (s === 'lead') continue; const x0 = xAt(s, T.i), x1 = xAt(s, T.i + 1);
        if (p.defs[s]) srcs.push({slot: s, def: p.defs[s], bar: pb, g0: (1 - x0) * pb.lv[s] * gate(s, E), g1: (1 - x1) * pb.lv[s] * gate(s, E)});
        if (q.defs[s] && x1 > 0) srcs.push({slot: s, def: q.defs[s], bar: qb, g0: x0 * Math.max(.6, qb.lv[s]) * gate(s, E), g1: x1 * Math.max(.6, qb.lv[s]) * gate(s, E)}); }
      const xt = xAt('tex', T.i + .5); texList = p.defs.tex.map(x => ({type: x.type, level: x.level * (1 - xt)})).concat(q.defs.tex.map(x => ({type: x.type, level: x.level * xt})));
      pivot = T.i === L - 1 && (q.pc !== p.pc || q.mode !== p.mode || T.kind !== 'view');
      if (pivot){ pcHarm = q.pc; chord = {r: 7, q: '9sus'}; lead = null; }   // pivot: the new key's dominant, then we land in it
      if (T.i >= L - 2 && q.bpm !== p.bpm){ const f = (T.i - (L - 2) + 1) / 2; st = 60 / (p.bpm + (q.bpm - p.bpm) * f) / 4; }
      if (T.i >= L - 2) lead = T.i === L - 2 && lead ? lead.filter(x => x.s < 8) : null; }   // the old melody lets go before the new key
    const rootPc = mod(pcHarm + chord.r, 12);
    const nb = T ? (T.i + 1 >= T.L ? T.to.bars[T.kind === 'view' ? 0 : themeIdx(T.to)] : (T.i + 1 === T.L - 1 ? null : p.bars[(T.fromBar + T.i + 1) % n])) : p.bars[(C.bar + 1) % n];
    const nextRootPc = nb ? mod((T && T.i + 1 >= T.L ? T.to.pc : p.pc) + nb.chord.r, 12) : mod((T ? T.to.pc : p.pc) + 7, 12);
    C.rb = {st, srcs, lead: lead && pb.lv.lead > 0 ? lead : null, leadInst, leadV: pb.lv.lead * gate('lead', E), rootPc, q: chord.q, vox: voicing(rootPc, chord.q), pcs: chordPcs(pcHarm, chord), pivot, nextRootPc};
    // 2. bar-level effects: intro filter opening, pivot sweep, textures, dusty saturation, beat sync for the dancing bugs
    if (A && A.out){ const o = A.out.frequency; if (pb.fade && !T){ o.cancelScheduledValues(at); o.setValueAtTime(700, at); o.exponentialRampToValueAtTime(16000, at + st * 16 * pb.fade); C.fadeUntil = at + st * 16 * pb.fade; }
    else if (pivot){ o.cancelScheduledValues(at); o.setValueAtTime(o.value || 16000, at); o.exponentialRampToValueAtTime(900, at + st * 10); o.exponentialRampToValueAtTime(16000, at + st * 16 + st * 8); noise(at + st * 8, st * 8, .05, 'bandpass', 800, 2, A.tex); }
    else if (at > C.fadeUntil && o.value < 15000){ o.cancelScheduledValues(at); o.setTargetAtTime(16000, at, .4); } }
    const dusty = srcs.some(s => s.slot === 'drums' && ['dusty', 'trap', 'ares', 'deep', 'mega'].includes(s.def.kit) && s.g1 > .2); setSat(dusty ? 1 : 0);
    const lpNow = (T && T.i >= T.L / 2 ? T.to : p).fx; A.sampleLP.frequency.setTargetAtTime(lpNow && lpNow.lp ? lpNow.lp : 16000, at, .3);
    for (const k of ['chords', 'lead', 'riff', 'pad']) A.lp[k].frequency.setTargetAtTime(lpNow && lpNow.keysLp ? lpNow.keysLp : 16000, at, .3);   // a flipped song sits behind a lo-fi filter like a sample
    if (lpNow && lpNow.lp && !T && at > C.fadeUntil){ /* the chopped sample sits behind a lo-fi filter; drums and bass stay crisp */ }
    const P2 = (T && T.i >= T.L / 2 ? T.to : p); A.master.gain.setTargetAtTime(P2.sleepy ? .55 : 1, at, 1.5); A.soft.frequency.setTargetAtTime(P2.lofi ? (P2.sleepy ? 3200 : 4200) : P2.sleepy ? 5000 : P2.working && P2.soft ? (P2.tone ? Math.min(12000, P2.tone + 2500) : 9500) : P2.soft || P2.calm ? (P2.tone || 6500) : 16000, at, .8);   // working sounds a bit brighter   // sleeping Hive = about half volume
    if (A.dly) A.dly.delayTime.setTargetAtTime(Math.min(1.4, st * 3), at, .05);
    C.want = texLevels(texList, at, 1); SND.S.barT = at; SND.S.beatLen = st * 4;
    if (C.vk === 'sky' && ST.auto !== 'off' && LAB.plan && !LAB.busy && performance.now() - LAB.at > (ST.auto === '6h' ? 6 : 3) * 60000) labNext();   // the cricket keeps flipping on its own
    if (T){ T.i++; if (T.i >= T.L){ C.plan = T.to; C.bar = T.kind === 'view' ? 0 : themeIdx(T.to); C.trans = null; } } else C.bar = (C.bar + 1) % n;
    if (p0 !== C.plan) MUS.name = C.plan.title; }
  function playStep(b16, at){ const rb = C.rb, st = rb.st, x = b16 / 16;
    for (const s of rb.srcs){ const g = s.g0 + (s.g1 - s.g0) * x; if (g < .02) continue; const d = s.def, sw = (b16 & 1) ? (d.swing || 0) * st : 0; let t = at + sw;
      if (s.slot === 'drums'){ const kit = d.kit || 'soft', K = c => (d[c] || '')[b16] || '.', t0 = t; if (d.hum) t += (Math.random() - .5) * d.hum;
        if (K('h') === 'r') for (let i = 0; i < 3; i++) hat(t0 + i * st / 3, (.5 + i * .2) * g, false);
        let v; if ((v = hitV(K('k')))){ kick(t, v * g, kit); if (d.pump && g > .3) pump(t, d.pump * Math.min(1, g), st * 4); }
        if ((v = hitV(K('c')))) clap(t, v * g); if ((v = hitV(K('t')))) tamb(t, v * g); if ((v = hitV(K('s')))) snare(t, v * g, kit); const hq = kit === 'mega' ? .6 : 1; if ((v = hitV(K('h')))) hat(t, v * g * hq, false); if ((v = hitV(K('oh')))) hat(t, v * g * hq, true);
        if ((v = hitV(K('p')))) perc(t, v * g, kit); if ((v = hitV(K('sh')))) shaker(t, v * g);
        if ((rb.pivot || (d.fills && C.bar % 8 === 0)) && b16 >= 12) tom(t, [210, 175, 145, 120][b16 - 12], .8 * g); }
      else if (s.slot === 'bass'){ const bb = 36 + rb.rootPc - (36 + rb.rootPc > 43 ? 12 : 0);
        if (d.mega){ const rt = bb, w = A.prevBass && A.prevBassEnd > t - .3 && Math.abs(A.prevBass - rt) <= 12 ? A.prevBass : null;   // sliding sub: root 6 steps, saw blip on 7, fifth 4 steps from 10
          if (b16 === 0){ megaSub(rt, t, 6 * st, g, w, false); A.prevBass = rt; A.prevBassEnd = t + 6 * st; } else if (b16 === 7) megaSub(rt + 12, t, 1.5 * st, g * .55, null, true); else if (b16 === 10){ megaSub(rt + 7, t, 4 * st, g * .9, rt, false); A.prevBass = rt + 7; A.prevBassEnd = t + 4 * st; } }
        else if (d.notes){ for (const e of seq(d.notes)) if (e.s === b16){ let m = e.d === 'a' ? approach(bb, rb) : bb + degIv(rb.q, e.d); while (m > 55) m -= 12; while (m < 28) m += 12;
            (BASSES[d.inst] || BASSES.round)(m, t, e.len * st, g * (e.g || 1), A.bass); A.prevBass = m; A.prevBassEnd = t + e.len * st; } }
        else for (const [s0, len, iv] of d.pat) if (s0 === b16){ const m = bb + iv; (BASSES[d.inst] || BASSES.round)(m, t, len * st, g, A.bass); A.prevBass = m; A.prevBassEnd = t + len * st; } }
      else if (s.slot === 'riff' && d.mega){ megaRiff(s, d, rb, b16, t, st, g); }
      else if (s.slot === 'riff' && d.pat){ const rr = 60 + rb.rootPc - (rb.rootPc > 6 ? 12 : 0) + (d.oct || 0);
        for (const e of seq(d.pat)) if (e.s === b16){ const m = e.d === 'a' ? approach(rr, rb) : rr + degIv(rb.q, e.d), busy = rb.lead && rb.lead.some(nt => b16 >= nt.s && b16 < nt.s + nt.len);
          (KEYS[d.inst] || LEADS[d.inst] || KEYS.harpsi)(m, t, e.len * st * .92, g * (e.g || 1) * (busy ? .6 : 1), A.riff, C.prevRiff); C.prevRiff = m; } }
      else if (s.slot === 'chords'){ const pats = d.comp, pat = (s.bar && s.bar.comp && !rb.pivot) ? s.bar.comp : pats[(C.bar + (rb.pivot ? 1 : 0)) % pats.length]; for (const [s0, len, vel] of pat) if (s0 === b16) for (const m of rb.vox) (KEYS[d.inst] || KEYS.rhodes)(m, t, len * st, vel * g, A.chords); }
      else if (s.slot === 'sample'){ const ch = s.bar && s.bar.chops, buf = AUD.get(d.file); if (!ch || !buf || !buf.duration) continue;
        const slotLen = 16 / ch.length, j = Math.floor(b16 / slotLen), off = b16 - j * slotLen, c = ch[j]; if (!c || c.drop) continue;
        if (off === 0 || (c.stut && off === slotLen / 2)){ const srcLen = d.slice * (c.stut ? .5 : 1), o0 = d.start + c.i * d.slice;
          if (o0 + srcLen <= buf.duration){ const src = A.c.createBufferSource(), gg = A.c.createGain(), dur = srcLen / d.rate; src.buffer = buf; src.playbackRate.value = d.rate;
            gg.gain.setValueAtTime(.0001, t); gg.gain.linearRampToValueAtTime(g * (d.gain || .9), t + .006); gg.gain.setValueAtTime(g * (d.gain || .9), t + Math.max(.01, dur - .012)); gg.gain.linearRampToValueAtTime(.0001, t + dur);
            src.connect(gg); gg.connect(A.sampleIn); src.start(t, o0, srcLen + .01); } } }
      else if (s.slot === 'pad'){ if (b16 === 0) (PADS[d.inst] || PADS.strings)(rb.vox.slice(0, 4), t, st * 16, g, A.pad); }
      else if (s.slot === 'counter'){ if (d.wah){ if (b16 === 2 || b16 === 10) megaWah(rb.vox.slice(-3), t, st, g, A.counter); continue; }
        const rate = d.rate || 8; if (b16 % (16 / rate)) continue; const tones = rb.vox.map(m => m + 12).filter(m => m <= 90), k = (b16 / (16 / rate)) | 0, L = tones.length;
        const P = Math.max(1, 2 * L - 2), r = k % P, idx = d.pat === 'updown' ? (r < L ? r : P - r) : k % L, busy = rb.lead && rb.lead.some(nt => b16 >= nt.s && b16 < nt.s + nt.len);
        (KEYS[d.inst] || KEYS.arp)(tones[clamp(idx, 0, L - 1)], t, st * (16 / rate) * .9, g * (busy ? .5 : 1), A.counter); } }
    if (rb.lead) for (const nt of rb.lead) if (nt.s === b16){ (LEADS[rb.leadInst] || LEADS.synth)(nt.m, at, nt.len * st * .95, rb.leadV, A.lead, C.prevLead); C.prevLead = nt.m; }
    if (C.want) texEvents(C.want, at, st, b16, C.bar); }
  // Megalobox riff slot. 'chops' = voice answer phrasing (steps 3, 6, 11 on even bars; 3, 6, 14 on odd bars; ah/oo alternate; d.odd = another instrument that answers on odd bars)
  // 'hook' = the Sky Deck's catchy high riff on chord tones on muted guitar, one loop per bar, climbing on every 4th bar; silent while the bar's riff level is 0 (the first 4 bars)
  const CHOP_EVEN = {3: '5', 6: '8', 11: '10'}, CHOP_ODD = {3: '8', 6: '10', 14: '12'}, HOOK = "10 . . 12 . . 10 . 8 . . 10 . 8' . 5'", HOOK_UP = '10 . 12 . 14 . 12 . 10 . 12 . 15 . 14 .';
  function megaRiff(s, d, rb, b16, t, st, g){ if (!s.bar || s.bar.lv.riff <= 0) return; const odd = C.bar % 2, rr = 60 + rb.rootPc - (rb.rootPc > 6 ? 12 : 0), busy = rb.lead && rb.lead.some(nt => b16 >= nt.s && b16 < nt.s + nt.len), gv = g * (busy ? .6 : 1);
    if (d.mega === 'chops'){ const e = (odd ? CHOP_ODD : CHOP_EVEN)[b16]; if (e == null) return; const m = rr + degIv(rb.q, e); if (odd && d.odd) KEYS[d.odd](m, t, 2 * st, gv * 1.2, A.riff); else megaChop(m, t, (b16 === 14 ? 3 : 2) * st, gv, A.riff); return; }
    for (const e of seq(C.bar % 4 === 3 ? HOOK_UP : HOOK)) if (e.s === b16) KEYS.mguitar(rr + degIv(rb.q, e.d), t, e.len * st, gv * (e.g || 1) * 1.25, A.riff); }
  // called by music.js once per 16th note; returns the length of that 16th
  function step(at){ if (!SND.ctx) return .15; if (bwMuted()) return .15; /* muted: no notes get scheduled */ nodes(); if (!LIB.ready){ if (!LIB.loading) loadLib(); return .15; }
    if (C.b16 === 0) barStart(at); playStep(C.b16, at); const st = C.rb.st; C.b16 = (C.b16 + 1) % 16; return st; }



  // ---------------------------------------------------------------- DARK MODE: every song re-voiced darker and harder
  // GRID = the Tron-style orchestral electro build (pulsing 16th bass, synth brass, huge dark strings, arps, tom fills)
  // ARES = industrial (distorted detuned bass, hard saturated kick, metallic snare, offbeat brass stabs)
  // No holding back: no muffled intros or slow fade-ins, full drums from bar one, minor keys, ~124-128 BPM.
  const DQ = {maj: 'm', maj7: 'm7', maj9: 'm9', add9: 'm', '6': 'm6', sus2: 'sus2', m: 'm', m7: 'm7', m9: 'm9', m11: 'm11', '7': '7', '9': '9sus', '9sus': '9sus', m6: 'm6'};
  function minorize(p, mode){ const sc = SCALE[mode].map(i => mod(p.pc + i, 12));
    return p.bars.map(b => { let r = b.chord.r; if (!sc.includes(mod(p.pc + r, 12))) r = mod(r - 1, 12); const chord = {r, q: DQ[b.chord.q] || 'm7'}, cps = chordPcs(p.pc, chord);
      const lead = b.lead ? b.lead.map(n => { let m = snap(n.m, cps, sc, n.s % 4 === 0); while (m > 79) m -= 12; return {s: n.s, len: n.len, m}; }) : null;
      return Object.assign({}, b, {chord, lead}); }); }
  const DARKDEF = {
    grid: {bpm: 124, mode: 'minor', lead: 'brass', bass: {inst: 'moog', notes: '1 1 8 1 1 8 1 1 8 1 1 8 1 8 1 a'}, chords: {inst: 'brass', comp: [[[0, 8, 1], [8, 8, .8]], [[0, 6, 1], [6, 2, .7], [8, 8, .85]]]},
      pad: {inst: 'dark'}, riff: {inst: 'harpsi', pat: '8 5 8 3 8 5 8 3 8 5 8 3 8 5 8 7', oct: 12}, kits: [
        {kit: 'deep', swing: 0, k: 'x...x...x...x...', c: '....x.......x...', h: '..x...x...x...x.', fills: 1, pump: .5},
        {kit: 'punch', swing: 0, k: 'x...x...x...x..x', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', oh: '..x...x...x...x.', fills: 1, pump: .55}]},
    ares: {bpm: 128, mode: 'phrygian', lead: 'clean', bass: {inst: 'grit', notes: "1 . 1 1 . 1 1 . 1 . 1 1 . 1 a ."}, chords: {inst: 'brass', comp: [[[2, 2, .9], [6, 2, .7], [10, 2, .9], [14, 2, .7]], [[0, 3, 1], [6, 2, .8], [10, 3, .9]]]},
      pad: {inst: 'dark'}, riff: {inst: 'arp', pat: "8 8' . 8 . 7 . 5 8 8' . 8 . 10 . 7", oct: 0}, kits: [
        {kit: 'ares', swing: 0, k: 'x..x..x...x..x..', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', fills: 1, pump: .45},
        {kit: 'ares', swing: 0, k: 'x...x...x...x...', s: '....x..x....x...', h: 'xxxxxxxxxxxxxxxx', p: '..x...x...x...x.', fills: 1, pump: .5}]},
  };
  function darken(p, flavor){ const D = DARKDEF[flavor], R = rng(hash(p.key + ':' + flavor)), mode = D.mode, bars = minorize(p, mode)
      .map(b => Object.assign({}, b, {fade: 0, leadInst: D.lead, lv: Object.assign({}, b.lv, /break/.test(b.sec) ? {} : {drums: Math.max(.85, b.lv.drums), bass: Math.max(.9, b.lv.bass), riff: Math.max(.7, b.lv.riff || 0)})}));
    return Object.assign({}, p, {key: p.key + ':' + flavor, title: p.title + (flavor === 'ares' ? ' · ARES' : ' · GRID'), mode, bpm: D.bpm, bars, hard: true, dark: flavor,
      defs: {drums: D.kits[Math.floor(R() * D.kits.length)], bass: D.bass, chords: D.chords, pad: D.pad, riff: D.riff, counter: null, sample: null,
        tex: (p.defs.tex || []).map(x => ({type: x.type, level: x.level * .55}))}}); }



  // ---------------------------------------------------------------- NECRO MODE (the owner: everything in a Crypt of the NecroDancer-style sound, Home stays calm)
  // fast, catchy, always on the beat: four-on-the-floor + backbeat, driving bass, bright chiptune lead, fast arps. Every song keeps its own melody
  // and chords (so it still makes sense); long held notes become punchy repeated hits. Each area is its own "zone" with its own style.
  const ZONES = {
    city:     {name: 'DISCO', bpm: 128, lead: 'chip', bass: {inst: 'moog', notes: '1 . 8 . 1 . 8 . 1 . 8 . 1 . 8 a'}, chords: {inst: 'pluck', comp: [[[2, 2, .8], [6, 2, .7], [10, 2, .8], [14, 2, .7]]]},
      riff: {inst: 'arp', pat: '1 5 8 5 10 8 5 8 1 5 8 5 12 10 8 5', oct: 12}, kit: {kit: 'punch', k: 'x...x...x...x...', c: '....x.......x...', h: 'o.o.o.o.o.o.o.o.', oh: '..x...x...x...x.', pump: .35}},
    hub:      {name: 'FUNK', bpm: 120, lead: 'chip', bass: {inst: 'moog', notes: "1 - . 1' . 8 - . 5 . 7 . 8 . a ."}, chords: {inst: 'clav', comp: [[[0, 1, .9], [3, 1, .6], [6, 1, .8], [10, 1, .7], [12, 2, .6]]]},
      riff: {inst: 'guitar', pat: ". . 10 . 8 . 5 - . . 8 7 5 . 3 -", oct: 12}, kit: {kit: 'punch', swing: .08, k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', t: '..o...o...o...o.', pump: .2}},
    lab:      {name: 'ELECTRO', bpm: 132, lead: 'chip', bass: {inst: 'moog', notes: '1 1 8 1 1 8 1 1 8 1 1 8 1 8 1 a'}, chords: {inst: 'chip', comp: [[[0, 2, .8], [3, 2, .6], [6, 2, .8], [10, 2, .7]]]},
      riff: {inst: 'arp', pat: '8 5 8 3 8 5 8 3 8 5 8 3 8 5 8 7', oct: 12}, kit: {kit: 'punch', k: 'x...x...x...x...', c: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', pump: .45}},
    workshop: {name: 'ROCK', bpm: 140, lead: 'chip', bass: {inst: 'grit', notes: '1 1 1 1 1 1 1 1 5 5 5 5 8 8 a a'}, chords: {inst: 'brass', comp: [[[0, 3, 1], [3, 3, .8], [6, 2, .9], [8, 8, .8]]]},
      riff: null, kit: {kit: 'dusty', k: 'x.....x.x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', oh: '..............x.', fills: 1}},
    finance:  {name: 'LATIN', bpm: 124, lead: 'chip', bass: {inst: 'round', notes: '1 - - 5 - - 8 - . . 5 - 1 - - .'}, chords: {inst: 'piano', comp: [[[0, 1, .9], [3, 1, .7], [6, 1, .8], [8, 1, .6], [10, 1, .8], [12, 1, .6], [14, 1, .7]]]},
      riff: {inst: 'pluck', pat: '1 . 5 8 . 5 1 . 10 . 8 . 5 . 3 .', oct: 12}, kit: {kit: 'punch', k: 'x...x...x...x...', c: '...x..x...x.x...', h: '', sh: 'oxoxoxoxoxoxoxox', p: '..x..x....x..x..', pump: .2}},
    tower:    {name: 'SPOOKY', bpm: 118, lead: 'chip', bass: {inst: 'moog', notes: '1 - 5 - 8 - 5 - 1 - 5 - 7 - a -'}, chords: {inst: 'organ', comp: [[[0, 8, .8], [8, 8, .7]]]},
      riff: {inst: 'harpsi', pat: '1 3 5 3 8 5 3 5 1 3 5 3 8 5 3 5', oct: 12}, kit: {kit: 'deep', k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', pump: .2}},
    guild:    {name: 'MARCH', bpm: 130, lead: 'chip', bass: {inst: 'moog', notes: '1 . 1 . 5 . 5 . 8 . 8 . 5 . a .'}, chords: {inst: 'brass', comp: [[[0, 2, 1], [4, 2, .8], [8, 2, 1], [12, 1, .8], [13, 1, .8], [14, 2, .9]]]},
      riff: {inst: 'arp', pat: '8 . 8 8 10 . 8 . 12 . 10 . 8 . 7 .', oct: 12}, kit: {kit: 'deep', k: 'x...x...x...x...', s: '....x.......x.xx', h: 'x.x.x.x.x.x.x.x.', fills: 1}},
  };
  ZONES.park = ZONES.city; ZONES.sky = ZONES.lab;
  // every weather is its own zone outside (same NecroDancer-style energy, its own flavour)
  const Kb = (k, x) => Object.assign({kit: 'punch', k: 'x...x...x...x...', c: '....x.......x...', h: 'o.o.o.o.o.o.o.o.', oh: '..x...x...x...x.', pump: .3}, x || {});
  const WZONES = {
    sunny:  {name: 'SUNNY', bpm: 128, lead: 'chip', bass: {inst: 'moog', notes: '1 . 8 . 1 . 8 . 1 . 8 . 1 . 8 a'}, chords: {inst: 'pluck', comp: [[[2, 2, .8], [6, 2, .7], [10, 2, .8], [14, 2, .7]]]}, riff: {inst: 'arp', pat: '1 5 8 5 10 8 5 8 1 5 8 5 12 10 8 5', oct: 12}, kit: Kb()},
    cloudy: {name: 'CLOUDY', bpm: 116, lead: 'chip', bass: {inst: 'round', notes: '1 - - 1 . . 5 - . . 1 - 7 - a -'}, chords: {inst: 'rhodes', comp: [[[0, 6, .8], [8, 6, .7]]]}, riff: {inst: 'epiano', pat: '8 . . . 5 . . . 10 . . . 7 . . .', oct: 12}, kit: Kb(0, {c: '', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', oh: '', pump: .15})},
    rain:   {name: 'RAIN', bpm: 112, lead: 'chip', bass: {inst: 'round', notes: '1 - - . . 5 - 1 . . 7 - 8 . a .'}, chords: {inst: 'piano', comp: [[[0, 3, .8], [4, 3, .6], [8, 3, .8], [12, 3, .6]]]}, riff: {inst: 'epiano', pat: '8 . 5 . 10 . 8 . 12 . 10 . 8 . 5 .', oct: 12}, kit: Kb(0, {c: '', s: '....x.......x...', h: '', sh: 'oxoxoxoxoxoxoxox', oh: '', pump: .15})},
    storm:  {name: 'STORM', bpm: 140, lead: 'chip', bass: {inst: 'grit', notes: '1 1 1 1 1 1 1 1 5 5 5 5 8 8 a a'}, chords: {inst: 'brass', comp: [[[0, 3, 1], [3, 3, .8], [6, 2, .9], [8, 8, .8]]]}, riff: {inst: 'harpsi', pat: '8 5 8 3 8 5 8 3 8 5 8 3 8 5 8 7', oct: 12}, kit: Kb(0, {kit: 'deep', c: '', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', oh: '', fills: 1, pump: .3})},
    snow:   {name: 'SNOW', bpm: 120, lead: 'chip', bass: {inst: 'round', notes: '1 - - - 5 - - - 8 - - - 5 - a -'}, chords: {inst: 'epiano', comp: [[[0, 4, .7], [8, 4, .6]]]}, riff: {inst: 'epiano', pat: '1 5 8 12 8 5 1 5 10 12 10 5 1 5 8 5', oct: 12}, kit: Kb(0, {c: '', s: '', p: '....x.......x...', h: '..o...o...o...o.', oh: '', sh: 'o.o.o.o.o.o.o.o.', pump: .1})},
    fog:    {name: 'FOG', bpm: 110, lead: 'chip', bass: {inst: 'moog', notes: '1 - 5 - 8 - 5 - 1 - 5 - 7 - a -'}, chords: {inst: 'organ', comp: [[[0, 8, .7], [8, 8, .6]]]}, riff: {inst: 'harpsi', pat: '1 3 5 3 8 5 3 5 1 3 5 3 8 5 3 5', oct: 12}, kit: Kb(0, {kit: 'deep', c: '', s: '....x.......x...', h: '..x...x...x...x.', oh: '', pump: .15})},
    windy:  {name: 'WIND', bpm: 136, lead: 'chip', bass: {inst: 'moog', notes: '1 1 8 1 1 8 1 1 8 1 1 8 1 8 1 a'}, chords: {inst: 'chip', comp: [[[0, 2, .8], [3, 2, .6], [6, 2, .8], [10, 2, .7]]]}, riff: {inst: 'pluck', pat: '1 3 5 8 10 12 10 8 5 3 1 3 5 8 5 3', oct: 12}, kit: Kb(0, {h: 'xxxxxxxxxxxxxxxx', pump: .4})},
    golden: {name: 'GOLDEN', bpm: 124, lead: 'chip', bass: {inst: 'moog', notes: "1 - - 8' . 1 - 5 . . 7 - 5 . a -"}, chords: {inst: 'rhodes', comp: [[[0, 7, 1], [7, 3, .7], [10, 6, .8]]]}, riff: {inst: 'guitar', pat: '. . 10 . 8 . 5 - . . 8 7 5 . 3 -', oct: 12}, kit: Kb(0, {t: '..o...o...o...o.', pump: .25})},
    night:  {name: 'NIGHT', bpm: 118, lead: 'chip', bass: {inst: 'moog', notes: '1 . 1 8 . 1 . 8 1 . 1 8 . 1 a .'}, chords: {inst: 'brass', comp: [[[0, 8, .6], [8, 8, .5]]]}, riff: {inst: 'arp', pat: '1 5 8 5 1 5 8 5 1 5 10 5 1 5 8 5', oct: 12}, kit: Kb(0, {kit: 'deep', pump: .3})},
  };
  // the WORKING song of each building (a different song from its own, in the same zone style, faster and fuller)
  const WORK_SONG = {hub: 'silk-signal', lab: 'quiet-equation', workshop: 'diamond-tide', finance: 'velvet-hour', tower: 'final-broadcast', guild: 'slow-coast'};
  function workingNow(vk){ let n = 0; try { n = typeof zoneBusyN === 'function' ? zoneBusyN(vk) : 0; } catch(e){} const w = ST.work[vk] || (ST.work[vk] = {on: false, idle: 0});
    if (n > 0){ if (!w.on) C.forceKind = 'view'; w.on = true; w.idle = 0; } else if (w.on && ++w.idle > 24){ w.on = false; C.forceKind = 'remix'; }   // work starts: switch within ~2 bars   // stays in the working song ~30 s after the work stops
    return w.on; }

  function punchy(lead){ if (!lead) return lead; const out = []; for (const n of lead){ if (n.len >= 8){ out.push({s: n.s, len: 2, m: n.m}, {s: n.s + 2, len: 2, m: n.m}, {s: n.s + 4, len: n.len - 4, m: n.m}); } else out.push(n); } return out; }
  function necro(p, zone, working){ let Z = zone.startsWith('wx:') ? (WZONES[zone.slice(3)] || ZONES.city) : (ZONES[zone] || ZONES.city);
    if (working) Z = Object.assign({}, Z, {name: Z.name + ' · WORKING', bpm: Z.bpm + 8, kit: Object.assign({}, Z.kit, {h: 'xxxxxxxxxxxxxxxx', fills: 1, pump: Math.max(.35, Z.kit.pump || 0)})});
    const bars = p.bars.map(b => Object.assign({}, b, {fade: 0, leadInst: Z.lead, lead: punchy(b.lead),
      lv: Object.assign({}, b.lv, /break/.test(b.sec) ? {} : {drums: Math.max(.9, b.lv.drums), bass: Math.max(.9, b.lv.bass)}, {riff: Z.riff ? (b.lead ? (working ? .7 : .5) : .9) : 0})}));
    return Object.assign({}, p, {key: p.key + ':necro:' + zone + (working ? ':work' : ''), title: p.title + ' · ' + Z.name, bpm: Z.bpm, bars, hard: true, necro: zone,
      defs: {drums: Object.assign({swing: 0, s: '', h: '', oh: '', p: '', sh: '', c: '', t: ''}, Z.kit), bass: Z.bass, chords: Z.chords, pad: null, riff: Z.riff, counter: null, sample: null,
        tex: (p.defs.tex || []).map(x => ({type: x.type, level: x.level * .5}))}}); }


  // ---------------------------------------------------------------- CALM MODE (the owner: calm and cool like Terraria's calm tracks, nothing that hurts the ears)
  // Every song keeps its own melody and chords. Soft instruments only: piano, harp, flute-like lead, glass bells, warm strings, round bass,
  // gentle drums. A soft tone filter takes the edge off. Each area and each weather has its own lead and tempo; working = same song family, a bit more pulse.
  const CALM_AREA = {hub: ['flute', 96], lab: ['epiano', 94], workshop: ['harp', 92], finance: ['piano', 94], tower: ['epiano', 88], guild: ['flute', 98], sky: ['piano', 96], city: ['flute', 96], park: ['flute', 92]};
  const CALM_WX = {sunny: ['flute', 100], cloudy: ['piano', 92], rain: ['piano', 88], storm: ['piano', 96], snow: ['epiano', 84], fog: ['epiano', 84], windy: ['flute', 100], golden: ['flute', 96], night: ['piano', 90]};
  function terra(p, zone, working){ const W = zone.startsWith('wx:') ? (CALM_WX[zone.slice(3)] || CALM_AREA.city) : (CALM_AREA[zone] || CALM_AREA.city), TU = zone.startsWith('wx:') ? tuneOf('city') : tuneOf(zone),
      lead = (!zone.startsWith('wx:') && TU && TU.lead) || W[0], bpm = ((!zone.startsWith('wx:') && TU && TU.bpm) || W[1]) + (working ? 16 : 4), tone = TU && TU.tone ? TU.tone : 0, sw = TU && typeof TU.swing === 'number' ? TU.swing : null;   // working is clearly faster; the DJ's tuning shapes lead / tempo / tone / swing
    const alt = lead === 'piano' ? 'flute' : 'piano';   // a second voice takes the melody in the bridge, so the song changes colour as it goes
    const bars = p.bars.map(b => { const bridge = /bridge|open/.test(b.sec), brk = /break/.test(b.sec), late = /reprise|peak/.test(b.sec);
      return Object.assign({}, b, {fade: 0, leadInst: bridge ? alt : brk ? 'epiano' : lead,
        lv: Object.assign({}, b.lv, {drums: brk ? 0 : working ? .85 : Math.min(.55, Math.max(.4, b.lv.drums)), bass: Math.min(.85, Math.max(.6, b.lv.bass)), chords: .5, pad: bridge ? .9 : .7,
          riff: b.lead ? .45 : .8, lead: Math.min(.85, b.lv.lead), counter: bridge || late ? .4 : 0})}); });   // the bridge and the last return add a bell counter-line
    const tex = (p.defs.tex || []).filter(x => /rain|storm|snow|birds/.test(x.type)).map(x => ({type: x.type, level: x.level * .5}));
    return Object.assign({}, p, {key: p.key + ':calm:' + zone + (working ? ':work' : ''), title: p.title + (working ? ' · working' : ''), bpm, bars, calm: true, soft: true, tone,
      defs: {drums: working ? {kit: 'soft', swing: sw != null ? sw * .5 : .04, k: 'x...x...x...x...', s: '', c: '....x.......x...', h: 'o.o.o.o.o.o.o.o.', oh: '..o...o...o...o.', p: '', sh: 'oooooooooooooooo', t: '', pump: .15, fills: 1}   // working: a light four-on-the-floor groove
                         : {kit: 'soft', swing: sw != null ? sw : .08, k: 'x.......x.......', s: '', h: '', oh: '', p: '....x.......x...', sh: '..o...o...o...o.', c: '', t: '', pump: 0, fills: 1},
        bass: {inst: 'round', notes: working ? '1 . 8 . 1 . 8 . 1 . 8 . 1 . 8 a' : "1 - - 8' . 1 - 5 . . 7 - 5 . a -"}, chords: {inst: lead === 'piano' ? 'rhodes' : 'piano', comp: [[[0, 7, .6], [7, 3, .45], [10, 6, .5]], [[0, 5, .6], [6, 2, .4], [8, 8, .5]]]},
        pad: {inst: 'strings'}, riff: {inst: 'harp', pat: working ? '1 5 8 5 10 8 5 8 1 5 8 5 12 10 8 5' : '1 - 5 - 8 - 10 - 12 - 10 - 8 - 5 -', oct: 0}, counter: {inst: 'epiano', rate: 8, pat: 'updown'}, sample: null, tex}, working: !!working}); }


  // ---------------------------------------------------------------- MEGALOBOX CITY SOUND (the owner Dec 2): dusty boom-bap kit, sliding sub, wah stabs, muted jazz guitar, voice chops, electric piano
  // ORIGINAL music, only the feel is borrowed. Every song keeps its own chords and melody; this swaps the instrument + drum palette per place.
  // Outside = vocal-chop cyber (weather sets the lead + tempo); inside = jazz-guitar lo-fi (working = +6 BPM, wah stabs, kick variation); Sky Deck = the 'mega' Beat Lab style; Home = calm, electric piano.
  const MEGA_K = 'x......x.x......', MEGA_KV = 'x......x.xx.....';   // dusty kick on steps 0, 7, 9 (the variation adds 10)
  const megaDrums = (x, kv) => Object.assign({kit: 'mega', swing: .12, k: kv ? MEGA_KV : MEGA_K, s: '....x..g....x..g', h: 'xoxoxoxoxoxoxoxo', oh: '', p: '', sh: '', c: '', t: '', pump: .12, fills: 0}, x || {});
  const MEGA_LEAD = {guitar: 'mguitar', voice: 'voice', epiano: 'epiano', piano: 'piano', glass: 'voice', flute: 'mguitar', harp: 'mguitar'};   // DJ tuner picks (old glass = voice)
  const MEGA_WX = {sunny: ['guitar', 94], cloudy: ['voice', 90], rain: ['voice', 88, {odd: 'mguitar'}], storm: ['voice', 94, {kv: 1}], snow: ['guitar', 86, {sparse: 1}], fog: ['voice', 86], windy: ['guitar', 94], golden: ['guitar', 92], night: ['voice', 88]};
  function mega(p, zone, working){ const wx = zone.startsWith('wx:'), W = wx ? (MEGA_WX[zone.slice(3)] || MEGA_WX.sunny) : null, TU = wx ? null : tuneOf(zone), opt = (W && W[2]) || {}, work = !wx && !!working;
    const lead = wx ? W[0] : (TU && MEGA_LEAD[TU.lead] ? TU.lead : 'guitar'), leadInst = MEGA_LEAD[lead], bpm = wx ? W[1] : ((TU && TU.bpm) || (CALM_AREA[zone] || CALM_AREA.city)[1] - 8) + (work ? 6 : 0), tone = clamp((TU && TU.tone) || 6200, 6000, 6500);
    const kv = !!opt.kv || work, drums = opt.sparse ? megaDrums({k: 'x......x........', s: '............x...', h: 'x.o.x.o.x.o.x.o.'}) : megaDrums(wx ? null : {h: 'x.x.x.x.x.x.x.x.', s: '....x.......x...'}, kv);
    const bars = p.bars.map(b => { const brk = /break/.test(b.sec);
      return Object.assign({}, b, {fade: 0, leadInst, lv: Object.assign({}, b.lv, {drums: brk ? .3 : opt.sparse ? .75 : wx ? 1 : work ? .85 : .6, bass: .9, chords: .75, pad: 0, counter: wx || work ? .6 : 0, riff: wx ? (b.lead ? .5 : .9) : 0, lead: Math.min(.85, b.lv.lead)})}); });
    return Object.assign({}, p, {key: p.key + ':mega:' + zone + (work ? ':work' : ''), title: p.title + ' · megalobox' + (work ? ' · working' : ''), bpm, bars, calm: true, soft: true, tone, mega: true, working: work,
      defs: {drums, bass: {mega: 1}, chords: {inst: 'epiano', comp: [[[0, 7, .8], [7, 1, .55]]]}, pad: null, riff: wx ? {mega: 'chops', odd: opt.odd || null} : null, counter: wx || work ? {wah: 1} : null, sample: null, tex: []}}); }


  // ---------------------------------------------------------------- LOFI NIGHTS (the owner: lofi every night from 10 PM until 7:30 AM; no crackle / vinyl / tape)
  // lazy swung drums, warm Rhodes with jazzy 9th chords, the song's own melody on soft piano, round bass, a warm filter. Working = a little busier.
  const lofiTime = () => { const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return h >= 22 || h < 7.5; };
  const LQ = {maj: 'maj9', maj7: 'maj9', maj9: 'maj9', add9: 'maj9', '6': 'maj9', m: 'm9', m7: 'm9', m9: 'm9', m11: 'm11', m6: 'm9', '7': '9', '9': '9', '9sus': '9sus', sus2: 'sus2'};
  // every area (and every weather outside) has its own lofi version: [lead, chord keys, bpm, kick pattern, riff or null]
  const LOFI_STY = {
    hub:      ['piano', 'rhodes', 82, 'x......x..x.....', {inst: 'guitar', pat: '. . 10 . 8 . 5 - . . 8 7 5 . 3 -', oct: 0}],
    lab:      ['epiano', 'rhodes', 78, 'x.......x.x.....', {inst: 'harp', pat: '8 . . . 5 . . . 10 . . . 7 . . .', oct: 0}],
    workshop: ['guitar', 'piano', 84, 'x.....x...x..x..', null],
    finance:  ['flute', 'rhodes', 80, 'x......x..x.....', {inst: 'pluck', pat: '1 . . 5 . . 8 . . . 10 . 8 . . .', oct: 0}],
    tower:    ['epiano', 'organ', 76, 'x.......x.......', {inst: 'harp', pat: '1 - 5 - 8 - 5 - 1 - 5 - 7 - 5 -', oct: 0}],
    guild:    ['piano', 'piano', 84, 'x......x..x..x..', {inst: 'pluck', pat: '8 . 5 . 10 . 8 . 12 . 10 . 8 . 5 .', oct: 0}],
    sky:      ['piano', 'rhodes', 82, 'x......x..x.....', null],
    home:     ['epiano', 'rhodes', 76, 'x.......x.......', {inst: 'harp', pat: '1 - 5 - 8 - 10 - 12 - 10 - 8 - 5 -', oct: 0}],
    'wx:sunny':  ['flute', 'rhodes', 84, 'x......x..x.....', {inst: 'pluck', pat: '1 . 5 . 8 . 5 . 10 . 8 . 5 . 3 .', oct: 0}],
    'wx:cloudy': ['piano', 'rhodes', 80, 'x.......x.x.....', null],
    'wx:rain':   ['piano', 'piano', 76, 'x.......x.......', {inst: 'epiano', pat: '8 . . . 5 . . . 10 . . . 7 . . .', oct: 0}],
    'wx:storm':  ['piano', 'organ', 78, 'x..x....x.x.....', null],
    'wx:snow':   ['epiano', 'piano', 74, 'x.......x.......', {inst: 'harp', pat: '. . . . 12 - - - . . . . 10 - - -', oct: 0}],
    'wx:fog':    ['epiano', 'organ', 74, 'x.......x.......', null],
    'wx:windy':  ['flute', 'rhodes', 84, 'x......x..x..x..', {inst: 'harp', pat: '1 5 8 5 10 8 5 8 1 5 8 5 12 10 8 5', oct: 0}],
    'wx:golden': ['flute', 'rhodes', 82, 'x......x..x.....', {inst: 'guitar', pat: '. . 10 . 8 . 5 - . . 8 7 5 . 3 -', oct: 0}],
    'wx:night':  ['guitar', 'rhodes', 80, 'x......x..x.....', null],
  };
  function lofi(p, working, sleepy, zone){ const Z = LOFI_STY[zone] || LOFI_STY.hub; const bars = p.bars.map(b => { const lv = Object.assign({}, b.lv, {drums: /break/.test(b.sec) ? 0 : working ? .8 : .65, bass: .8, chords: .75, pad: .5, riff: Z[4] ? (b.lead ? .35 : .6) : 0, counter: 0, lead: Math.min(.7, b.lv.lead)});
      if (sleepy) Object.assign(lv, {drums: .35, lead: .35, pad: .7, bass: .55});
      return Object.assign({}, b, {chord: {r: b.chord.r, q: LQ[b.chord.q] || b.chord.q}, fade: 0, leadInst: Z[0], lv}); });
    return Object.assign({}, p, {key: (p.key || 'p') + ':lofi:' + zone + (working ? ':work' : '') + (sleepy ? ':sleep' : ''), title: p.title.replace(/^(Home|Lights Out) · /, '') + ' · lofi' + (working ? ' · working' : '') + (sleepy ? ' · sleepy' : ''),
      bpm: Z[2] + (working ? 6 : 0), bars, lofi: true, soft: true, sleepy: !!sleepy, working: !!working, calm: true, hard: false,
      defs: {drums: {kit: 'dusty', swing: .22, hum: .012, k: working ? 'x......x..x..x..' : Z[3], s: '....x.......x...', h: working ? 'x.x.x.x.x.x.x.x.' : 'x.o.x.o.x.o.x.o.', oh: '', p: '', sh: working ? '..o...o...o...o.' : '', c: '', t: '', pump: .1},
        bass: {inst: 'round', notes: '1 - - - . . 1 - . . 5 - . . a -'}, chords: {inst: Z[1], comp: [[[0, 7, .8], [7, 3, .55], [10, 6, .7]], [[0, 5, .8], [6, 2, .5], [8, 8, .7]]]},
        pad: {inst: 'strings'}, riff: Z[4], counter: null, sample: null, tex: []}}); }

  // ---------------------------------------------------------------- HOME (the Hive): a calm theme in the mood of the Tron "Son of Flynn" cue (original)
  // soft pulsing 16th arpeggio, warm analog strings, a slow gliding bass, a gentle solo line, a heartbeat kick. Lighter + quieter while the bugs sleep.
  const HOME_SONGS = ['quiet-equation', 'polaroid-static', 'final-broadcast', 'slow-coast'];
  function homeSleep(){ try { if (typeof hvUnits !== 'function' || typeof HV === 'undefined') return 0; hvUnits(); let home = 0, asleep = 0;
      for (const u of HV.un) for (const q of hvBugsOf(u)) if (q.home){ home++; if (hvAsleepT(q.sk)) asleep++; } return home ? asleep / home : 0; } catch(e){ return 0; } }
  function flynn(p, out, sleepy){ const bars = minorize(p, 'minor').map(b => { const lv = Object.assign({}, b.lv);
      if (sleepy) Object.assign(lv, {drums: 0, bass: .4, riff: .45, lead: 0, chords: .25, pad: 1, counter: 0});
      else Object.assign(lv, {drums: Math.min(.5, lv.drums), bass: Math.min(.8, lv.bass), riff: .75, lead: Math.min(.75, lv.lead), chords: .4, pad: 1});
      return Object.assign({}, b, {lv, fade: 0, leadInst: 'epiano'}); });
    const tex = texOf(out.stems || {}).map(x => ({type: x.type, level: x.level * .4}));
    return Object.assign({}, p, {title: (sleepy ? 'Lights Out' : 'Home') + ' · ' + p.title, mode: 'minor', bpm: 100, bars, calm: true, sleepy: !!sleepy,
      defs: {drums: {kit: 'soft', swing: 0, k: 'x.......x.......', s: '', h: '', oh: '', p: '', sh: '', pump: .2}, bass: {inst: 'moog', notes: '1 - - - - - - - 5 - - - 8 - 7 -'},
        chords: {inst: 'rhodes', comp: [[[0, 16, .5]]]}, pad: {inst: 'strings'}, riff: {inst: 'harp', pat: '1 5 8 5 10 8 5 8 1 5 8 5 12 10 8 5', oct: 0}, counter: null, sample: null, tex}}); }

  // ---------------------------------------------------------------- BEAT LAB (the Sky Deck): dig a sample, chop it, put a beat under it,
  // flip it again on every REMIX NOW, and after the 5th flip save the beat as a new song and start a new one from the next record in the crate.
  // The crate = the owner's own audio files in static/music/crate/ (chopped from the real recording) + the Velvet songs (chopped from their stems).
  const STY = {
    ares: {bpm: [126, 130], lp: 9000, dark: 'ares', intro: {drums: .9, bass: 1, riff: 1, lead: 0}, pad: {inst: 'dark'}, chordsInst: 'brass',
      bass: {inst: 'grit', notes: "1 . 1 1 . 1 1 . 1 . 1 1 . 1 a ."}, riff: {inst: 'arp', pat: "8 8' . 8 . 7 . 5 8 8' . 8 . 10 . 7", oct: 0}, tex: [['air', .3]], kits: [
      {kit: 'ares', swing: 0, k: 'x..x..x...x..x..', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', fills: 1, pump: .45},
      {kit: 'ares', swing: 0, k: 'x...x...x...x...', s: '....x..x....x...', h: 'xxxxxxxxxxxxxxxx', p: '..x...x...x...x.', fills: 1, pump: .5}]},
    chip: {bpm: [128, 140], lp: 9000, intro: {drums: .9, bass: 1, riff: 1, lead: 0}, chordsInst: 'pluck', lead: 'chip',
      bass: {inst: 'moog', notes: '1 . 8 . 1 . 8 . 1 . 8 . 1 . 8 a'}, riff: {inst: 'arp', pat: '1 5 8 5 10 8 5 8 1 5 8 5 12 10 8 5', oct: 12}, tex: [], kits: [
      {kit: 'punch', swing: 0, k: 'x...x...x...x...', c: '....x.......x...', h: 'o.o.o.o.o.o.o.o.', oh: '..x...x...x...x.', pump: .35},
      {kit: 'punch', swing: 0, k: 'x...x...x...x..x', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', pump: .4}]},
    grid: {bpm: [122, 126], lp: 9000, dark: 'grid', intro: {drums: .8, bass: 1, riff: 1, lead: 0}, pad: {inst: 'dark'}, chordsInst: 'brass',   // dark Tron-style electro: pulsing 16th bass, arps, pumping kick, slow filter builds
      bass: {inst: 'moog', notes: '1 1 8 1 1 8 1 1 8 1 1 8 1 8 1 a'}, riff: {inst: 'harpsi', pat: '8 5 8 3 8 5 8 3 8 5 8 3 8 5 8 7', oct: 12}, tex: [['air', .35]], kits: [
      {kit: 'deep', swing: 0, k: 'x...x...x...x...', c: '....x.......x...', h: '..x...x...x...x.', oh: '', fills: 1, pump: .55},
      {kit: 'punch', swing: 0, k: 'x...x...x...x...', c: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', oh: '..x...x...x...x.', pump: .6},
      {kit: 'deep', swing: 0, k: 'x...x...x...x..x', s: '....x.......x...', h: '..x...x...x...xx', pump: .5}]},
    boombap: {bpm: [86, 94], lp: 5200, bass: {inst: 'upright', notes: '1 - - - . . 1 - . . 5 - . . a -'}, tex: [['vinyl', .6], ['tape', .35]], kits: [
      {kit: 'dusty', swing: .2, k: 'x.....x...x..x..', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', pump: .15},
      {kit: 'dusty', swing: .22, k: 'x..x......x.....', s: '....x..o....x...', h: 'x.xox.x.x.xox.x.', pump: .15},
      {kit: 'dusty', swing: .18, k: 'x.....xx..x.....', s: '....x.......x..o', h: 'xxx.xxx.xxx.xxx.', pump: .15}]},
    dilla: {bpm: [84, 90], lp: 4400, bass: {inst: 'moog', notes: '1 - - . . 1 - 5 . . 8 - 7 . a -'}, tex: [['vinyl', .5]], kits: [
      {kit: 'dusty', swing: .3, hum: .024, k: 'x......x..x.....', s: '....x.......x...', h: 'x.xxx.x.x.xxx.x.'},
      {kit: 'soft', swing: .32, hum: .02, k: 'x.....x..x......', s: '....x.......x.o.', h: 'x.x.xxx.x.x.xxx.', sh: 'o.o.o.o.o.o.o.o.'}]},
    trap: {bpm: [68, 74], lp: 7000, bass: {inst: '808', notes: '1 - - - - - - - . . 1 - 8 - a -'}, tex: [['air', .3]], kits: [
      {kit: 'trap', swing: 0, k: 'x.........x.....', s: '........x.......', h: 'x.x.x.x.x.r.x.xr'},
      {kit: 'trap', swing: 0, k: 'x......x..x.....', s: '........x.......', h: 'xxx.x.r.x.x.r.xx'},
      {kit: 'trap', swing: .04, k: 'x.....x...x...x.', s: '........x.......', h: 'x.r.x.x.x.r.x.x.', oh: '..............x.'}]},
    house: {bpm: [118, 124], lp: 8000, bass: {inst: 'moog', notes: '1 . 8 . 1 . 8 . 1 . 8 . 1 . 8 a'}, tex: [['vinyl', .25]], kits: [
      {kit: 'punch', swing: .04, k: 'x...x...x...x...', c: '....x.......x...', h: 'o.o.o.o.o.o.o.o.', oh: '..x...x...x...x.', pump: .45},
      {kit: 'punch', swing: .06, k: 'x...x...x...x...', c: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', oh: '..x...x...x...x.', t: '..o...o...o...o.', pump: .5}]},
    lofi: {bpm: [78, 84], lp: 3000, bass: {inst: 'round', notes: '1 - - - - - - - 5 - - - a - - -'}, tex: [['vinyl', .7], ['rain', .25]], kits: [
      {kit: 'dusty', swing: .24, k: 'x......x..x.....', s: '....x.......x...', h: 'x.o.x.o.x.o.x.o.', sh: '..o...o...o...o.'}]},
    // Sky Deck party: Megalobox grit + a high hook. Heavier kit (clap on the backbeat), sliding sub, wah stabs, muted-guitar riff that enters after bar 4.
    mega: {bpm: [92, 98], lp: 8500, soft: true, tone: 8200, mega: true, lead: 'mguitar', chordsInst: 'epiano', comp: [[[0, 7, .8], [7, 1, .55]]], bass: {mega: 1}, riff: {mega: 'hook'}, counter: {wah: 1}, tex: [], kits: [
      megaDrums({c: '....x.......x...', pump: .2}), megaDrums({c: '....x.......x...', oh: '..............x.', pump: .22}, 1)]},
  };
  delete STY.ares; const STYLE_NAMES = Object.keys(STY);
  // the chop map: 16 slots (4 bars x 4 beats); each round mutates it more, like a producer re-chopping on the pads
  function chopMap(R, nChops, round){ const m = []; for (let i = 0; i < 16; i++) m.push({i: i % nChops});
    for (let k = 0; k < 2 + round * 2; k++){ const j = 1 + Math.floor(R() * 15), r = R();
      if (r < .28){ const j2 = (j & ~3) + Math.floor(R() * 4); const x = m[j]; m[j] = m[j2]; m[j2] = x; }       // swap two chops inside a bar
      else if (r < .5) m[j] = Object.assign({}, m[j - 1]);                                                        // repeat the last chop
      else if (r < .68) m[j] = Object.assign({}, m[j], {stut: true});                                             // stutter
      else if (r < .8 && j % 4) m[j] = {i: m[j].i, drop: true};                                                   // leave a hole (never on the 1)
      else m[j] = {i: Math.floor(R() * nChops)}; }                                                                // grab any chop
    return m; }
  function beatForm(loop, mk, S){ const out = [], add = (sec, n, lv, fade) => { for (let k = 0; k < n; k++) out.push(mk(loop[k % 4], sec, Object.assign({}, DEF_LV, lv), fade && k === 0 ? n : 0)); };
    if (S && S.intro){ add('intro', 8, S.intro, 0); add('drop', 8, {lead: .8}); add('break', 4, {drums: 0, bass: .6, riff: 1, lead: 0}); add('drop 2', 8, {riff: 1}); add('outro', 4, {drums: .5, bass: 1, lead: 0, riff: .6}); return out; }   // the build: pulse alone, filter opening, then the drop
    if (S && S.mega){ add('intro', 4, {riff: 0, lead: 0}); add('beat', 8, {riff: 1}); add('switch', 4, {drums: .6, riff: 1, lead: .5}); add('beat 2', 8, {riff: 1}); add('outro', 4, {drums: .5, riff: .6, lead: .5}); return out; }   // the hook only comes in after the first 4 bars
    add('intro', 4, {drums: 0, bass: 0}, 1); add('beat', 8, {}); add('switch', 4, {drums: .55, bass: 0}); add('beat 2', 8, {}); add('outro', 4, {drums: 0, bass: .5, lead: .7});
    return out; }
  function labDrums(R, S, round, prev){ const base = round > 1 && prev && R() < .55 ? prev : S.kits[Math.floor(R() * S.kits.length)], d = Object.assign({}, base);
    if (round > 1 && R() < .6){ const k = d.k.split(''); const j = [3, 7, 11, 13, 14, 15][Math.floor(R() * 6)]; k[j] = k[j] === '.' ? 'x' : '.'; d.k = k.join(''); }   // a new kick here and there
    if (round > 2 && d.h && R() < .5) d.h = d.h.replace(/x\.(?=x)/, 'xr');
    d.groove = 'lab'; return d; }
  function flipTrack(x, seed, round, style, prevDrums){ const R = rng(hash(x.id + ':flip:' + seed + ':' + round)), S = STY[style], bpm = Math.round(S.bpm[0] + R() * (S.bpm[1] - S.bpm[0]));
    const L = R() < .5 ? 2 : 4, melIdx = x.bars.map((b, i) => i).filter(i => x.bars[i].mel && x.bars[i].mel.length && i + L <= x.bars.length);
    let s0 = melIdx.length ? melIdx[Math.floor(R() * melIdx.length)] : 0; s0 -= s0 % L; const sample = x.bars.slice(s0, s0 + L);
    const chops = []; sample.forEach(b => { for (let c = 0; c < 4; c++) chops.push({chord: b.chord, notes: (b.mel || []).filter(n => n.s >= 4 * c && n.s < 4 * c + 4).map(n => ({s: n.s - 4 * c, len: Math.min(n.len, 4 * c + 4 - n.s), rel: n.rel}))}); });
    const ps = pick(R, [0, 0, 0, -2, -1, 1, 2, -3]), pc = mod(x.pc + ps, 12), base = x.base + ps, sc = x.scale.map(i => mod(pc + i, 12)), map = chopMap(R, chops.length, round);
    const loop = [0, 1, 2, 3].map(k => { const sl = map.slice(4 * k, 4 * k + 4), head = sl.find(c => !c.drop) || sl[0], chord = chops[head.i].chord, cps = chordPcs(pc, chord), lead = [], comp = [];
      sl.forEach((c, j) => { if (c.drop) return; const ns = chops[c.i].notes.filter(n => !c.stut || n.s < 2);
        for (const n of ns){ const m = snap(base + n.rel, cps, sc, n.s === 0); lead.push({s: 4 * j + n.s, len: c.stut ? Math.min(2, n.len) : n.len, m}); if (c.stut) lead.push({s: 4 * j + 2 + n.s, len: Math.min(2, n.len), m}); }
        if (c.stut) comp.push([4 * j, 2, j ? .8 : 1], [4 * j + 2, 2, .7]); else comp.push([4 * j, 4, j ? .8 : 1]); });
      return {chord, lead: lead.sort((a, b) => a.s - b.s), comp}; });
    const inst = (x.stems.lead || {}).inst || 'sax';
    const bars = beatForm(loop, (lb, sec, lv, fade) => ({chord: lb.chord, lead: lb.lead.length ? lb.lead : null, leadInst: inst, comp: S.comp ? null : lb.comp, lv, sec, fade}), S);
    return {title: x.title + ' (' + style + ' flip)', ids: [x.id], bpm, pc, mode: x.mode, base, energy: .6, fx: {lp: S.lp, keysLp: S.lp + 1500}, soft: !!S.soft, tone: S.tone,
      defs: {drums: labDrums(R, S, round, prevDrums), bass: S.bass, chords: {inst: S.chordsInst || (x.stems.chords || {}).inst || 'rhodes', comp: S.comp || [[[0, 4, 1]]]}, pad: S.pad || null, counter: S.counter || null, riff: S.riff || null, sample: null, tex: S.tex.map(([type, level]) => ({type, level}))},
      bars: S.dark ? minorize({pc, bars}, DARKDEF[S.dark].mode).map(b => Object.assign(b, {leadInst: DARKDEF[S.dark].lead})) : S.lead ? bars.map(b => Object.assign(b, {leadInst: S.lead, lead: punchy(b.lead)})) : bars, mode: S.dark ? DARKDEF[S.dark].mode : x.mode, hard: !!S.dark, lab: {style, round, src: x.id, srcTitle: x.title, bars: L, from_bar: s0, pitch: ps, chops: map, parents: [x.id]}}; }
  // ---- the user's own audio files: decode, find the key, chop the real recording
  const AUD = new Map(), AUDKEY = new Map();
  async function loadAudio(file){ if (AUD.has(file)) return AUD.get(file); const r = await fetch('/static/music/crate/' + encodeURIComponent(file)); if (!r.ok) throw new Error('missing ' + file);
    const buf = await SND.ctx.decodeAudioData(await r.arrayBuffer()); AUD.set(file, buf); return buf; }
  const KP = {major: [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], minor: [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]};
  function findKey(buf, t0, dur){ const ch = buf.getChannelData(0), sr = buf.sampleRate, dec = Math.max(1, Math.floor(sr / 8000)), fs = sr / dec, a = Math.floor(t0 * sr), n = Math.min(Math.floor(dur * fs), Math.floor((ch.length - a) / dec)), x = new Float32Array(n);
    for (let i = 0; i < n; i++) x[i] = ch[a + i * dec]; const chroma = new Array(12).fill(0);
    for (let m = 40; m < 84; m++){ const w = 2 * Math.PI * 440 * Math.pow(2, (m - 69) / 12) / fs, cw = 2 * Math.cos(w); let s1 = 0, s2 = 0; for (let i = 0; i < n; i++){ const s = x[i] + cw * s1 - s2; s2 = s1; s1 = s; } chroma[m % 12] += s1 * s1 + s2 * s2 - cw * s1 * s2; }   // Goertzel per note
    const mx = Math.max(...chroma) || 1, c = chroma.map(v => v / mx); let best = {pc: 0, mode: 'minor', r: -9};
    for (const mode of ['major', 'minor']) for (let k = 0; k < 12; k++){ const prof = KP[mode].map((_, i) => KP[mode][mod(i - k, 12)]), mc = c.reduce((s, v) => s + v, 0) / 12, mp = prof.reduce((s, v) => s + v, 0) / 12;
      let num = 0, da = 0, db = 0; for (let i = 0; i < 12; i++){ num += (c[i] - mc) * (prof[i] - mp); da += (c[i] - mc) ** 2; db += (prof[i] - mp) ** 2; } const r = num / Math.sqrt(da * db || 1); if (r > best.r) best = {pc: k, mode, r}; }
    return best; }
  function flipAudio(file, buf, seed, round, style, prevDrums){ const R = rng(hash(file + ':flip:' + seed + ':' + round)), S = STY[style], bpm = Math.round(S.bpm[0] + R() * (S.bpm[1] - S.bpm[0]));
    const L = R() < .5 ? 2 : 4, ps = pick(R, [0, 0, -1, -2, 1, -3]), rate = Math.pow(2, ps / 12), beat = 60 / bpm, slice = beat * rate, need = slice * 4 * L;
    const start = Math.max(0, (.12 + R() * .6) * Math.max(0, buf.duration - need)); const kk = file + ':' + Math.round(start);
    if (!AUDKEY.has(kk)) AUDKEY.set(kk, findKey(buf, start, Math.min(need, 12))); const key = AUDKEY.get(kk), pc = mod(key.pc + ps, 12), mode = key.mode;
    const map = chopMap(R, 4 * L, round), chord = {r: 0, q: mode === 'minor' ? 'm7' : 'maj7'};
    const loop = [0, 1, 2, 3].map(k => map.slice(4 * k, 4 * k + 4));
    const bars = beatForm(loop, (ch, sec, lv, fade) => ({chord, lead: null, leadInst: null, chops: ch, lv, sec, fade}), S);
    const title = file.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').slice(0, 40);
    return {title: title + ' (' + style + ' flip)', ids: [], bpm, pc, mode, base: 60 + pc - (pc > 6 ? 12 : 0), energy: .6, fx: {lp: S.lp}, soft: !!S.soft, tone: S.tone,
      defs: {drums: labDrums(R, S, round, prevDrums), bass: S.bass, chords: S.comp ? {inst: S.chordsInst, comp: S.comp} : null, pad: S.pad || null, counter: S.counter || null, riff: S.riff || null, sample: {file, start: Math.round(start * 1000) / 1000, slice, rate, gain: .9}, tex: S.tex.map(([type, level]) => ({type, level}))},
      bars, lab: {style, round, src: 'file:' + file, srcTitle: title, bars: L, sample_start_sec: Math.round(start * 10) / 10, pitch: ps, key: PCN[pc] + ' ' + mode, chops: map, parents: []}}; }
  const LAB = {src: null, round: 1, seed: 1, style: null, plan: null, at: 0, busy: false, files: [], filesAt: -1e9};
  try { const s = JSON.parse(localStorage.getItem('bugworks.beatlab') || '{}'); Object.assign(LAB, {src: s.src || null, round: s.round || 1, seed: s.seed || 1, style: s.style || null}); } catch(e){}
  const saveLab = () => { try { localStorage.setItem('bugworks.beatlab', JSON.stringify({src: LAB.src, round: LAB.round, seed: LAB.seed, style: LAB.style})); } catch(e){} };
  async function crateFiles(){ if (performance.now() - LAB.filesAt < 20000) return LAB.files; LAB.filesAt = performance.now();
    try { const r = await fetch('/api/crate', {cache: 'no-store'}); if (r.ok){ const d = await r.json(); LAB.files = (d.files || []).map(f => f.name); } } catch(e){} return LAB.files; }
  function crate(){ const v = LIB.tracks.filter(t => t.original !== false && !['beats', 'remix'].includes(t.collection)).map(t => t.id).sort(); return LAB.files.map(f => 'file:' + f).concat(v); }
  async function labBuild(){ if (LAB.busy) return; LAB.busy = true;
    try { await crateFiles(); const cr = crate(); if (!LAB.src || (!LAB.src.startsWith('file:') && !LIB.byId[LAB.src]) || (LAB.src.startsWith('file:') && !LAB.files.includes(LAB.src.slice(5)))) LAB.src = cr[0];
      const R = rng(hash(LAB.src + ':' + LAB.seed + ':' + LAB.round)); if (!LAB.style || LAB.round === 1 || R() < .2){ const r = R(); LAB.style = r < .55 ? 'mega' : r < .72 ? 'lofi' : r < .88 ? 'boombap' : 'dilla'; }   // calm styles only; the Megalobox party style comes up most
      const prev = LAB.plan && LAB.plan.defs.drums; let plan;
      if (LAB.src.startsWith('file:')){ const f = LAB.src.slice(5); try { plan = flipAudio(f, await loadAudio(f), LAB.seed, LAB.round, LAB.style, prev); } catch(e){ console.warn('[beat lab] could not open ' + f, e); LAB.files = LAB.files.filter(x => x !== f); LAB.src = null; LAB.busy = false; return labBuild(); } }
      else plan = flipTrack(expand(LIB.byId[LAB.src]), LAB.seed, LAB.round, LAB.style, prev);
      plan.key = 'lab:' + LAB.src + ':' + LAB.seed + ':' + LAB.round; plan.title += ' · round ' + LAB.round + '/5'; LAB.plan = plan; LAB.at = performance.now(); C.forceKind = 'remix'; saveLab(); }
    finally { LAB.busy = false; } syncView(); }
  async function labNext(){ if (!LAB.plan) return labBuild();
    if (LAB.round >= 5){ const p = Object.assign({}, LAB.plan, {title: LAB.plan.title.replace(/ · round \d\/5$/, '')}), t = planToTrack(p), id = await saveTrack(t);   // 5 flips done: keep the beat, dig the next record
      if (id){ t.id = id; LIB.tracks.push(t); LIB.byId[id] = t; expand(t); if (typeof toast === 'function') toast('Beat saved to the library: ' + t.title); }
      logNow({title: 'beat finished: ' + t.title}, 'beat'); const cr = crate(); LAB.src = cr[(cr.indexOf(LAB.src) + 1) % cr.length]; LAB.round = 1; LAB.seed = (Date.now() % 1e9) | 0; LAB.style = null; }
    else LAB.round++;
    MUS.busy = true; syncView(); await labBuild(); MUS.busy = false; logNow(LAB.plan, 'beat'); syncView(); }
  function labPick(src){ LAB.src = src; LAB.round = 1; LAB.seed = (Date.now() % 1e9) | 0; LAB.style = null; LAB.plan = null; labBuild(); }

  // ---------------------------------------------------------------- the DJ cricket (remix bug) + panels
  function logNow(plan, kind){ const msg = (kind === 'weather' ? 'the weather changed: ' : kind === 'view' ? '' : 'new mix: ') + plan.title + (plan.recipe ? ' (' + plan.ids.map(i => (LIB.byId[i] || {}).title || i).join(' × ') + ')' : '');
    if (kind !== 'view' && msg !== ST.lastLog && typeof ledgerAdd === 'function'){ ST.lastLog = msg; try { ledgerAdd({name: 'djbooth', label: 'Sky Deck', color: '#ff8fb1'}, msg, 'line', Date.now() / 1000); ledgerSave(); renderLedger(true); } catch(e){} } }
  async function saveTrack(t){ try { const r = await fetch('/api/lib', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(t)}); const d = await r.json(); if (!d.ok) throw new Error(d.error || 'save failed'); t.id = d.id; return d.id; }
    catch(e){ console.warn('[music] remix not saved', e); return null; } }
  function remixNotReady(){ if (typeof toast === 'function') setTimeout(() => toast('Remix not ready, try again in a minute'), 60); }   // slight delay so it lands after the button's own "flipping a new beat" toast
  async function remixNow(){ if (!LIB.ready) return remixNotReady(); if (viewKey() === 'sky') return labNext(); const vk = viewKey(), out = outsideTrack(weatherCat()), inside = !/^(city|park|sky)$/.test(vk);
    const fId = inside ? (INSIDE[vk] || 'warm-signal') : (out && out.id), oId = inside ? (out && out.id) : (ST.lastInside === (out && out.id) ? 'warm-signal' : ST.lastInside);
    if (!LIB.byId[fId] || !(LIB.byId[oId] || LIB.byId['warm-signal'])) return remixNotReady();   // no workshop song to remix: say so once, don't retry
    let F, O, plan, seed = (Date.now() % 1e9) | 0;
    try { F = expand(LIB.byId[fId]); O = expand(LIB.byId[oId] || LIB.byId['warm-signal']); plan = remix(F, O, seed); } catch(e){ plan = null; }
    if (!plan || !plan.title) return remixNotReady();   // invalid remix reply
    plan.key = 'mix:' + F.id + ':' + O.id + ':' + seed; ST.undo.push({pin: ST.pin, over: ST.over}); ST.pin = null; ST.over = {view: vk, plan}; C.forceKind = 'remix'; MUS.busy = true; syncView();
    const t = planToTrack(plan), id = await saveTrack(t); MUS.busy = false;
    if (id){ t.id = id; LIB.tracks.push(t); LIB.byId[id] = t; expand(t); if (typeof toast === 'function') toast('New mix saved to the library: ' + t.title); }
    else if (typeof toast === 'function') toast('Playing the new mix (restart the engine to save mixes to the library)');
    saveST(); syncView(); }
  function pinToggle(){ ST.undo.push({pin: ST.pin, over: ST.over}); if (ST.pin) ST.pin = null; else { const p = C.plan; let id = p && p.track ? p.track.id : null;
      if (!id && p && p.recipe){ const t = planToTrack(p); id = t.id; LIB.tracks.push(t); LIB.byId[id] = t; expand(t); saveTrack(t).then(nid => { if (nid && nid !== id){ LIB.byId[nid] = Object.assign(t, {id: nid}); ST.pin = nid; saveST(); syncView(); } }); }
      ST.pin = id; } C.forceKind = 'remix'; saveST(); syncView(); }
  function playTrack(id){ if (!LIB.byId[id]) return; ST.undo.push({pin: ST.pin, over: ST.over}); ST.pin = id; C.forceKind = 'remix'; saveST(); syncView(); }
  function undo(){ const u = ST.undo.pop(); if (!u){ ST.pin = null; ST.over = null; } else { ST.pin = u.pin; ST.over = u.over; } C.forceKind = 'remix'; saveST(); syncView(); }
  function setAuto(m){ ST.auto = ['off', 'daily', '6h'].includes(m) ? m : 'daily'; saveST(); syncView(); }
  function label(){ const p = C.plan; if (!LIB.ready) return 'loading the music library…'; if (!p) return '—'; return (p.lab ? 'BEAT LAB: ' : '') + p.title + (p.recipe ? ' · remix' : '') + (p.cat ? ' · ' + p.cat : ''); }
  function view(){ if (viewKey() === 'sky'){ crateFiles();   // on the Sky Deck the list is the crate: click a record to make a beat from it
      const hist = LAB.files.map(f => ({id: 'file:' + f, name: '♫ ' + f, ts: 0, file: 'file:' + f})).concat(LIB.tracks.filter(t => t.collection === 'velvet').map(t => ({id: t.id, name: '♪ ' + t.title, ts: 0, file: t.id})),
        LIB.tracks.filter(t => t.collection === 'beats').sort((a, b) => (a.created || 0) - (b.created || 0)).map(t => ({id: t.id, name: '● ' + t.title, ts: t.created || 0, file: t.id})),
        LIB.tracks.filter(t => !['velvet', 'beats'].includes(t.collection)).map(t => ({id: t.id, name: (t.collection === 'remix' ? '◆ ' : '') + t.title, ts: 0, file: t.id})));
      VIEWMAP = Object.fromEntries(hist.map(h => [h.name, h.id])); return {name: label(), busy: !!MUS.busy || LAB.busy, pinned: !!ST.pin, auto: ST.auto, history: hist, file: LAB.src || ''}; }
    const hist = LIB.tracks.slice().sort((a, b) => (a.collection === 'remix') - (b.collection === 'remix') || (a.created || 0) - (b.created || 0))
      .map(t => ({id: t.id, name: (t.collection === 'remix' ? '◆ ' : '') + t.title, ts: t.created || 0, file: t.id}));
    VIEWMAP = Object.fromEntries(hist.map(h => [h.name, h.id])); return {name: label(), busy: !!MUS.busy, pinned: !!ST.pin, auto: ST.auto, history: hist, file: ST.pin || (C.plan && C.plan.track && C.plan.track.id) || ''}; }
  let VIEWMAP = {};
  function syncView(){ MUS.view = view(); MUS.name = label(); try { if (typeof renderSky === 'function') renderSky(); if (typeof renderBooth === 'function') renderBooth(); } catch(e){} }
  function install(){   // take over the DJ booth / Sky Deck buttons (the old server-side DJ no longer drives the music)
    window.djDo = (path, body) => { if (/remix$/.test(path)) remixNow(); else if (/pin$/.test(path)) pinToggle(); else if (/undo$/.test(path)) undo(); else if (/auto$/.test(path)) setAuto(body && body.mode); };
    window.pollMusic = () => { clearTimeout(MUS.timer); syncView(); MUS.timer = setTimeout(window.pollMusic, document.hidden ? 60000 : 3000); };
    document.addEventListener('click', e => { const row = e.target.closest && e.target.closest('#skHist > div, #bthHist > div'); if (!row) return; const nm = row.querySelector('span') ? row.querySelector('span').textContent : '';
      const id = VIEWMAP[nm]; if (!id) return;
      if (viewKey() === 'sky' && !/^●/.test(nm)){ labPick(id); if (typeof toast === 'function') toast('The DJ is digging into ' + nm.replace(/^[♫♪◆] /, '') + ' for a new beat'); return; }
      const t = LIB.byId[id]; if (t){ playTrack(t.id); if (typeof toast === 'function') toast('Playing ' + t.title + ' everywhere (KEEP is on; press it again to go back to the weather)'); } });
    window.addEventListener('pagehide', () => { try { if (SND.ctx && SND.ctx.state !== 'closed') SND.ctx.close(); } catch(e){} });   // closing the app = silence, right away
    loadLib().then(syncView); setTimeout(window.pollMusic, 1500); }
  if (typeof window !== 'undefined' && typeof document !== 'undefined') window.addEventListener('load', install);
  function setDark(on){ ST.dark = !!on; PLANS.clear(); C.forceKind = 'remix'; saveST(); }
  return {step, labNext, darken, setDark, flynn, homeSleep, necro, terra, lofi, lofiTime, ZONES, WZONES, WORK_SONG, labPick, flipTrack, flipAudio, findKey, LAB, STY, remixNow, pinToggle, playTrack, undo, setAuto, label, view, weatherCat, outsideTrack, loadLib, setLib, expand, remix, planFromTrack, planToTrack, keyShift, chordPcs, LIB, ST, C, INSIDE, Q, SCALE, PCN};
})();
