// ================================================================ sound: synthesized chiptune robot-funk (French-house / filter-disco), 100% WebAudio, no audio files.
// All the music is DATA (music/music.json, served by /api/music, remixed by the DJ agent); this engine just plays it.
// Scheduling: a 100ms timer queues 16th-note steps ~0.35s ahead on the AudioContext clock. Every musical decision is made on a bar line.
const SND = {mode: 2, ctx: null, next: 0, step: 0, lastTick: 0, S: {}};
const MIXV = {master: .85, music: .8, sfx: .8, mute: false, crackle: false};
try { const m = JSON.parse(localStorage.getItem('bugworks.mixer') || 'null'); if (m) Object.assign(MIXV, m); else if (localStorage.getItem('bugworks.sound') === '0') MIXV.mute = true; } catch(e){}
const mixMode = () => { SND.mode = MIXV.mute ? 0 : (MIXV.music > .01 ? 2 : 1); };
mixMode();
const MUS = {d: null, pend: null, sig: '', view: null, busy: false, name: '', seen: 0};
try { MUS.seen = +localStorage.getItem('bugworks.djseen') || 0; } catch(e){}
const MIXER = {open: false}, BOOTH = {open: false};
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const VOW = {a: [800, 1200, 2500], e: [400, 2000, 2600], i: [300, 2300, 3000], o: [450, 850, 2500], u: [325, 700, 2500]};   // robot vowel formants
const QUAL = {m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], '7': [0, 4, 7, 10], m: [0, 3, 7], maj: [0, 4, 7], sus: [0, 5, 7, 10], m9: [0, 3, 7, 10, 14], '9': [0, 4, 7, 10, 14], dim: [0, 3, 6, 9]};
const BKEYS = ['city', 'finance', 'lab', 'tower', 'workshop', 'hub', 'sky', 'park', 'guild'], BNAME = {city: 'City', finance: 'Finance Center', lab: 'Claude Lab', tower: 'Watchtower', workshop: 'Workshop', hub: 'Hub', sky: 'Sky Deck', park: 'Park', guild: 'Guild Hall'};
const KEYMAP = {vault: 'finance', lab: 'lab', tower: 'tower', workshop: 'workshop', forge: 'workshop', hub: 'hub'};
const PW = {};
function pulseWave(D){ if (PW[D]) return PW[D]; const N = 40, re = new Float32Array(N), im = new Float32Array(N);
  for (let n = 1; n < N; n++){ re[n] = Math.sin(2 * Math.PI * n * D) / (n * Math.PI); im[n] = (1 - Math.cos(2 * Math.PI * n * D)) / (n * Math.PI); }
  return PW[D] = SND.ctx.createPeriodicWave(re, im); }
function setWave(os, type){ if (type === 'pulse12') os.setPeriodicWave(pulseWave(.125)); else if (type === 'pulse25') os.setPeriodicWave(pulseWave(.25)); else os.type = type === 'pulse50' ? 'square' : (type || 'square'); }
function crushCurve(bits){ if (!SND.crush) return; const L = Math.pow(2, clamp(+bits || 8, 8, 12) + 1) / 2, n = 8193, cv = new Float32Array(n);   // light bitcrush: amplitude quantizing
  for (let i = 0; i < n; i++){ const x = i / (n - 1) * 2 - 1; cv[i] = Math.round(x * L) / L; } SND.crushes.forEach(w => { w.curve = cv; }); }
// Sound plays in the Bot Dungeon app window (and a normal browser). Copies of the page opened by Claude's own browser stay silent,
// so test tabs never keep playing after the app is closed. Set localStorage 'bugworks.audioAnywhere' = '1' to allow sound there too.
// MUTE: tuning.json "muted" (polled by bcm.js) + the owner's own toggle (localStorage override). Silent until the file says otherwise.
const BWM = {file: true, ovr: null}; try { localStorage.removeItem('bugworks.muted'); } catch(e){}   // only an explicit click this session overrides the file; old stored values are ignored
function bwMuted(){ return BWM.ovr !== null ? BWM.ovr : BWM.file; }
function bwSetMuted(m){ BWM.ovr = !!m; try { localStorage.setItem('bugworks.muted', m ? '1' : '0'); } catch(e){} }
function bwAudioHere(){ if (bwMuted()) return false; try { if (localStorage.getItem('bugworks.audioAnywhere') === '1') return true; } catch(e){}
  return !!window.pywebview || !/Chrome\/|Chromium|Electron|Claude\/|Firefox|Edg\//.test(navigator.userAgent); }   // app window = WebKit (plays); Chrome / Claude's built-in browser / Firefox copies stay silent
function actx(){ if (!bwAudioHere()) return null;
  if (!SND.ctx){ const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; const c = SND.ctx = new AC();
    const gn = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const bq = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 4; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .12; lim.connect(c.destination);   // master limiter
    const dcHp = bq('highpass', 20, .7, lim);   // 20 Hz highpass before the limiter: removes DC offset
    SND.master = gn(.17, dcHp); SND.sfx = gn(.8, SND.master); SND.mus = gn(0, SND.master);
    SND.an = c.createAnalyser(); SND.an.fftSize = 64; SND.an.smoothingTimeConstant = .55; SND.mus.connect(SND.an);
    SND.tone = bq('lowpass', 16000, .7, SND.mus);
    SND.mix = gn(1, SND.tone);   // master mix stays clean; the light bitcrush lives only on the lead + chord-stab buses
    SND.crushes = [0, 1].map(() => { const w = c.createWaveShaper(); w.oversample = '2x'; return w; }); SND.crush = SND.crushes[0]; crushCurve(MUS.d ? MUS.d.crush : 8);
    const len = Math.floor(c.sampleRate * 1.8), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++){ const dd = ir.getChannelData(ch); for (let i = 0; i < len; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    SND.verb = c.createConvolver(); SND.verb.buffer = ir; SND.wet = gn(.12, SND.mus); SND.tone.connect(SND.verb); SND.verb.connect(SND.wet);
    SND.pump = gn(1, SND.mix); SND.drum = gn(1, SND.mix); SND.fx = gn(1, SND.mix);                 // pump = the sidechain-ducked bus
    SND.cfilt = bq('lowpass', 300, 4, SND.pump); SND.chord = gn(1, SND.cfilt); SND.stab = gn(1, SND.crushes[1]); SND.crushes[1].connect(SND.cfilt);                     // chord stabs through the sweeping low-pass
    SND.bassDry = gn(1, SND.pump); SND.bass = gn(1, SND.bassDry); SND.dist = c.createWaveShaper(); SND.dist.oversample = '2x'; SND.distG = gn(0, SND.pump);
    const dc = new Float32Array(1024); for (let i = 0; i < 1024; i++){ const x = i / 511.5 - 1; dc[i] = Math.tanh(x * 6) * .8; } SND.dist.curve = dc; SND.bass.connect(SND.dist); SND.dist.connect(SND.distG);
    SND.leadBus = gn(1, SND.crushes[0]); SND.crushes[0].connect(SND.pump); SND.leadAlt = gn(1, SND.leadBus); SND.mute = bq('bandpass', 1500, 1.3, SND.leadBus); SND.lead = gn(1);   // leadAlt = lead voices that skip the vowel filters; mute = muted-trumpet band
 SND.formG = gn(1, SND.leadBus); SND.leadDry = gn(0, SND.leadBus); SND.lead.connect(SND.leadDry);
    SND.form = [0, 1, 2].map(i => { const b = bq('bandpass', VOW.a[i], 7, null); SND.lead.connect(b); const g = gn(i === 0 ? 1.6 : i === 1 ? 1.2 : .7, SND.formG); b.connect(g); return b; });   // robot vowel = 3 formant filters on a pulse
    SND.nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = SND.nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const cb = c.createBuffer(1, c.sampleRate * 8, c.sampleRate), cd = cb.getChannelData(0);   // vinyl crackle loop: silence + a few very rare soft pops (no hiss)
    for (let i = 0; i < cd.length; i++) if (Math.random() < .0000045) cd[i] = (Math.random() < .5 ? -1 : 1) * (.3 + Math.random() * .7);
    SND.crackBuf = cb; SND.crack = gn(0, SND.mus); }
  if (SND.ctx.state === 'suspended' && !document.hidden) SND.ctx.resume(); return SND.ctx; }
// ---- sfx bus: one-shot blips (never routed through the music bus)
function crackleSrc(on){ const c = SND.ctx; if (!c || !SND.crackBuf) return;   // the loop only runs while the switch is on (no source idling at zero gain)
  if (on && !SND.cs){ const s = SND.cs = c.createBufferSource(); s.buffer = SND.crackBuf; s.loop = true; s.connect(SND.crack); s.start(); }
  else if (!on && SND.cs && SND.crack.gain.value < .0005){ try { SND.cs.stop(); SND.cs.disconnect(); } catch(e){} SND.cs = null; } }
function tone(f, dur, o = {}){ const c = SND.ctx; if (!c || !SND.mode) return; const t0 = o.at || (c.currentTime + (o.when || 0));
  const os = c.createOscillator(), g = c.createGain(); os.type = o.type || 'square'; os.frequency.setValueAtTime(f, t0);
  if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(30, f * o.slide), t0 + dur);
  g.gain.setValueAtTime(o.vol || .3, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
  os.connect(g); g.connect(SND.sfx); os.start(t0); os.stop(t0 + dur + .02); }
function robotVoice(vows, f, at, dur, vol){ const c = SND.ctx; if (!c || !SND.mode) return; const os = c.createOscillator(), g = c.createGain(), out = c.createGain(); setWave(os, 'pulse25');
  os.frequency.setValueAtTime(f, at); os.frequency.linearRampToValueAtTime(f * .85, at + dur); out.gain.value = 1.6; out.connect(SND.sfx);
  g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + .03); g.gain.setValueAtTime(vol, at + dur * .6); g.gain.exponentialRampToValueAtTime(.0005, at + dur);
  for (let i = 0; i < 3; i++){ const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 7; bp.frequency.setValueAtTime(VOW[vows[0]][i], at); bp.frequency.linearRampToValueAtTime(VOW[vows[vows.length - 1]][i], at + dur * .8); g.connect(bp); bp.connect(out); }
  os.connect(g); os.start(at); os.stop(at + dur + .02); }
const SFX = {
  click: () => tone(880, .05, {vol: .25}),
  enter: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .08, {vol: .25, when: i*.05})),
  exit:  () => [1047, 784, 659, 523].forEach((f, i) => tone(f, .08, {vol: .25, when: i*.05})),
  start: () => [392, 523, 784].forEach((f, i) => tone(f, .1, {type: 'triangle', vol: .45, when: i*.07})),
  stop:  () => tone(330, .3, {vol: .25, slide: .4}),
  alert: () => { tone(90, .3, {type: 'sine', vol: .6, slide: .35}); tone(52, .38, {type: 'triangle', vol: .45, slide: .6}); },   // error: low thud
  forge: () => [0, .14, .28].forEach(w => { tone(180, .09, {vol: .35, when: w, slide: .5}); tone(1400, .05, {type: 'triangle', vol: .2, when: w}); }),
  job:   () => { tone(1319, .08, {type: 'triangle', vol: .22}); tone(1760, .16, {type: 'triangle', vol: .22, when: .09}); },     // a bug finished a job: 2-note chime
  build: () => { const c = SND.ctx; if (c) robotVoice(['e', 'a'], 196, c.currentTime + .5, .42, .16); },   // build finished: robot "yeah"
  fanfare: () => { [523, 523, 659, 784, 1047].forEach((f, i) => tone(f, i === 4 ? .5 : .1, {vol: .3, when: i*.11})); [392, 523].forEach(f => tone(f, .55, {type: 'triangle', vol: .25, when: .44})); [1319, 1568, 2093].forEach((f, i) => tone(f, .08, {type: 'triangle', vol: .15, when: .6 + i*.07})); },   // post published
  chat:  () => [1175, 1568].forEach((f, i) => tone(f, .06, {type: 'triangle', vol: .3, when: i*.06})),
  tick:  () => { const n = performance.now(); if (n - SND.lastTick < 140) return; SND.lastTick = n; tone(1568 + Math.random()*500, .025, {type: 'triangle', vol: .08}); }
};
SFX.done = SFX.job;
// ---- instruments: oscillator voices (square / pulse width / triangle) and noise hits, all with tiny envelopes
function voice(type, f, at, dur, vol, dest, o = {}){ const c = SND.ctx, os = c.createOscillator(), g = c.createGain(); setWave(os, type); os.frequency.setValueAtTime(f, at);
  if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.slide), at + dur);
  const a = o.att || .004, h = at + Math.min(dur * .9, Math.max(a, dur * (o.hold == null ? .55 : o.hold)));
  g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + a); g.gain.setValueAtTime(vol, h); g.gain.exponentialRampToValueAtTime(.0005, at + dur);
  os.connect(g); g.connect(dest); os.start(at); os.stop(at + dur + .02); return os; }
function nz(at, dur, vol, type, freq, q, dest, o = {}){ const c = SND.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.nb; f.type = type; f.frequency.setValueAtTime(freq, at); f.Q.value = q;
  if (o.sweepTo) f.frequency.exponentialRampToValueAtTime(o.sweepTo, at + dur);
  if (o.rise){ g.gain.setValueAtTime(.0005, at); g.gain.linearRampToValueAtTime(vol, at + dur * .95); g.gain.linearRampToValueAtTime(.0005, at + dur); }
  else { g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0005, at + dur); }
  s.connect(f); f.connect(g); g.connect(dest); s.start(at, Math.random() * .5); s.stop(at + dur + .02); }
function kick(at, v, P){ if (P.kickType === 'noise'){ nz(at, .13, .55 * v, 'lowpass', 170, .7, SND.drum); voice('triangle', 60, at, .13, .45 * v, SND.drum, {slide: .6}); }
  else { voice('triangle', 150, at, .24, .95 * v, SND.drum, {slide: .27, att: .001, hold: .05}); nz(at, .02, .1 * v, 'highpass', 2000, .7, SND.drum); } }
function snare(at, v){ nz(at, .16, .22 * v, 'bandpass', 1900, .8, SND.drum); voice('triangle', 200, at, .07, .16 * v, SND.drum, {slide: .6}); }
function clap(at, v){ [0, .012, .024].forEach(o => nz(at + o, .02, .2 * v, 'bandpass', 1500, 1.2, SND.drum)); nz(at + .03, .13, .2 * v, 'bandpass', 1300, 1, SND.drum); }
function hat(at, v, open){ nz(at, open ? .07 : .03, v, 'highpass', 7500, .7, SND.drum); }
function tom(at, f, v){ voice('triangle', f, at, .22, v, SND.drum, {slide: .5}); }
function crash(at, v){ nz(at, .9, .2 * v, 'highpass', 5000, .5, SND.drum); }
function riser(at, dur){ voice('pulse25', 260, at, dur, .05, SND.fx, {slide: 9, hold: .97, att: dur * .8}); nz(at, dur, .07, 'bandpass', 800, 3, SND.fx, {sweepTo: 7000, rise: true}); }
function pump(at, depth, beat){ const g = SND.pump.gain; g.cancelScheduledValues(at); g.setValueAtTime(1 - depth, at); g.linearRampToValueAtTime(1, at + beat * .85); }   // sidechain-style ducking on every kick
// each building's song has its own lead instrument (song.lead.voice): robot / talkbox / vocoder go through the vowel filters, the others are their own chip voices
function leadNote(P, deg, at, st, ff){ const S = SND.S, f = ff || mtof(P.scale(deg)), v = P.lv, dm = P.dm, vb = (P.night ? .06 : .085) * P.mx.lead, A = SND.leadAlt;
  if (v === 'robot' || v === 'talkbox' || v === 'vocoder'){
    const dur = st * 1.9 * dm, vw = P.vowels[(S.vi = (S.vi || 0) + 1) % P.vowels.length], v2 = P.vowels[(S.vi + 1) % P.vowels.length];
    for (let i = 0; i < 3; i++){ const fq = SND.form[i].frequency; fq.cancelScheduledValues(at); fq.setTargetAtTime(VOW[vw][i], at, .015); if (v !== 'robot') fq.setTargetAtTime(VOW[v2][i], at + dur * .45, v === 'vocoder' ? .02 : .04); }
    const os = voice(P.leadType, f, at, dur, vb, SND.lead, {hold: .75, att: .006});
    if (v === 'talkbox'){ os.detune.setValueAtTime(0, at); os.detune.linearRampToValueAtTime(35, at + dur * .5); os.detune.linearRampToValueAtTime(-10, at + dur); }
    else if (v === 'vocoder'){ voice(P.leadType, f, at, dur, vb * .7, SND.lead, {hold: .75, att: .006}).detune.setValueAtTime(14, at); voice('pulse50', f / 2, at, dur, vb * .45, SND.lead, {hold: .75, att: .006}); } }   // vocoder = detuned pair + sub octave
  else if (v === 'trumpet'){ const os = voice(P.leadType, f, at, st * 2.4 * dm, vb * 2.4, SND.mute, {hold: .5, att: .014}); os.frequency.setValueAtTime(f * .94, at); os.frequency.linearRampToValueAtTime(f, at + .05); }   // muted trumpet: pulse through a band filter + a little scoop
  else if (v === 'musicbox'){ voice('triangle', f * 2, at, st * 5 * dm, vb * 1.2, A, {hold: .04, att: .002}); voice('sine', f * 4, at, st * 2.4, vb * .35, A, {hold: .04, att: .002}); }
  else if (v === 'bell'){ voice('sine', f, at, 2.4, vb * 1.5, A, {hold: .02, att: .003}); voice('sine', f * 2.76, at, 1.2, vb * .55, A, {hold: .02, att: .003}); voice('sine', f * 5.4, at, .5, vb * .25, A, {hold: .02, att: .003}); }   // distant lighthouse bell: inharmonic partials
  else if (v === 'piano'){ const C = SND.chord, vel = .7 + Math.random() * .5, ln = f < 300 ? 3.4 : 2.4, g = vb * 1.4 * vel;   // soft warm piano: triangle + quick decay, a detuned twin, a faint hammer tick; sent through the warm filter + reverb
    voice('triangle', f, at, ln, g, C, {att: .006, hold: .015}); voice('triangle', f, at, ln * .8, g * .55, C, {att: .006, hold: .015}).detune.setValueAtTime(8, at);
    voice('sine', f * 2, at, .55, g * .3, C, {att: .003, hold: .01}); nz(at, .03, g * .2, 'bandpass', Math.min(5000, f * 5), 1.5, C); }
  else if (v === 'chip'){ voice(P.leadType, f, at, st * 1.9 * dm, vb * 1.25, A, {hold: .5, att: .002});   // punchy square lead (a bright octave layer joins late in a build)
    if (P.en >= .8) voice('pulse12', f * 2, at, st * 1.2, vb * .35, A, {hold: .4, att: .002}); }
  else { voice('triangle', f, at, st * 3.8 * dm, vb * 1.1, A, {hold: .7, att: .09}); } }   // soft (park)
function floorFx(P, b16, at, st, bar, h){ const k = P.floorL, dst = SND.fx, M = P.mx.fx * P.hv;
  if (k === 'modem'){ if ([0, 1, 2, 5, 6, 9, 10, 12, 13].includes(b16) && rnd(h, 51) < .8) voice('pulse12', mtof(P.tones[(b16 * 3 + bar) % P.tones.length] + 24 + (rnd(h, 52) < .3 ? 12 : 0)), at, st * .7, .028 * M, dst, {hold: .3});   // modem-like arpeggio
    if (b16 === 14 && bar % 4 === 3) voice('square', 1200, at, st * 2, .02 * M, dst, {slide: 2.4}); }
  else if (k === 'ticker'){ if (b16 % 4 === 2 || (b16 % 4 === 3 && rnd(h, 53) < .3)){ nz(at, .015, .05 * M, 'highpass', 6000, 1, dst); voice('square', 1760 + (b16 % 8) * 110, at, .02, .02 * M, dst); } }   // stock-tape ticks
  else if (k === 'swell' && b16 === 0) voice('triangle', mtof(P.tones[0] + 12), at, st * 16, .03 * M, dst, {att: st * 8, hold: .9}); }   // slow shimmer swell
function flavorFx(P, b16, at, st, bar){ const f = P.flavor, L = P.lvl, dst = SND.fx, M = P.mx.fx * P.hv, h = bar * 16 + b16, pc = pat(P, P.dr.perc, b16, bar);
  if (P.floorL && L >= 1 && !P.brk) floorFx(P, b16, at, st, bar, h);
  if (f === 'laidback'){ if (L >= 2 && pc !== '.') nz(at, .03, .06 * M, 'bandpass', 2400, 3, dst); }   // soft rim click
  else if (f === 'cash'){ if (L >= 1 && !P.brk && pc === 'x'){ voice('square', 2093, at, .07, .04 * M, dst); voice('square', 2794, at + .07, .35, .045 * M, dst, {hold: .2}); nz(at, .05, .07 * M, 'highpass', 6000, .7, dst); } }   // cash-register ding on the 4
  else if (f === 'glass'){ if (L >= 1 && !P.brk && !(b16 & 1)){ const k = P.tones.length, a = (b16 >> 1) % (2 * k - 2), ix = a < k ? a : 2 * k - 2 - a; voice(P.pluckType, mtof(P.tones[ix] + 12), at, st * 2.6, .04 * M, SND.chord, {hold: .25}); }   // music-box arpeggio
    if (b16 === 0 && (!P.half || !(bar & 1))) for (const n of P.tones) voice('triangle', mtof(n + 12), at, st * (P.half ? 31 : 15.5), .028 * M, dst, {att: .5, hold: .6});   // glassy pad
    if (L >= 1 && !P.brk && (pc !== '.' || rnd(h, 12) < .04)) for (let i = 0; i < 3; i++) voice('sine', 500 + rnd(h, 11 + i) * 900, at + i * st * .5, .09, .035 * M, dst, {slide: 1.6, hold: .3}); }   // bubbling flask blips
  else if (f === 'sonar'){ if (b16 === 0 && bar % 2 === 0){ voice('sine', mtof(72 + P.pc), at, 1.8, .06 * M, dst, {att: .01, hold: .1}); voice('sine', mtof(72 + P.pc), at + st * 6, 1.4, .02 * M, dst, {att: .01, hold: .1}); } }
  else if (f === 'bubble'){ if (L >= 1 && !P.brk){
      if (rnd(h, 9) < .26){ nz(at, .012, .05 * M, 'highpass', 5000, 1, dst); voice('square', 1500 + rnd(h, 10) * 600, at, .015, .016 * M, dst); }   // typing ticks
      if (pc !== '.'){ const n = P.tones[(h >> 1) % P.tones.length] + 12; voice('triangle', mtof(n), at, st * 1.5, .07 * M, SND.chord, {hold: .12, att: .002}); voice('sine', mtof(n + 24), at, .09, .025 * M, SND.chord, {hold: .1}); } } }   // marimba-like plucks
  else if (f === 'club'){ if (L >= 2 && !P.brk && b16 % 8 === 4) nz(at, .05, .04 * M, 'highpass', 8000, .7, dst); }   // extra open-hat shimmer
  else if (f === 'park'){ if (pc !== '.' || rnd(h, 13) < .06){ const cf = 4200 + rnd(h, 14) * 500; for (let i = 0; i < 3; i++) nz(at + i * .055, .025, .03 * M, 'bandpass', cf, 14, dst); } } }   // crickets
