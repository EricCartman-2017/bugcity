// ---- two-mode buildings (songs.<building> = {idle, working}): how busy is this building right now?
function mktOpen(){ const d = new Date(new Date().toLocaleString('en-US', {timeZone: 'America/New_York'})), wd = d.getDay(), m = d.getHours() * 60 + d.getMinutes(); return wd > 0 && wd < 6 && m >= 570 && m < 960; }   // NYSE regular hours 9:30-16:00 ET
function mktBusy(b){ return mktOpen() && b && b.running && (b.name === 'paperbot' || b.name === 'opend'); }   // during the session a running trading station counts as working
// Guild Hall guards: guild.js loads after this file and may be missing; never throw if GLV / glBusyN aren't there
function glBusySafe(){ try{ return typeof glBusyN === 'function' ? glBusyN() : 0; }catch(e){ return 0; } }
function zoneBusyN(key){ const ex = (THINKING ? 1 : 0) + (MUS.busy ? 1 : 0);   // Claude thinking / the DJ remixing count as busy everywhere
  if (VIEW === SKYV) return ex + skdN();   // Sky Deck: 2+ dancers = party (WORKING) mode; the deck has no stations of its own
  if (glIs(VIEW)) return ex + glBusySafe();   // Guild Hall: the Architect drawing or a build under way = busy chip mode
  if (VIEW === 'city' || !G.zones) return BOTS.filter(b => botBusy(b) || mktBusy(b)).length + (HB.busy > 0 ? 1 : 0) + ex;   // city = anything working
  const z = G.zones.find(q => q.g === VIEW); if (!z) return 0;
  return ex + (z.hubz ? (HB.busy > 0 ? 1 : 0) : z.bots.filter(b => botBusy(b) || mktBusy(b)).length) + (key === 'workshop' && typeof BUILD !== 'undefined' && BUILD.running && !(z.bots || []).some(b => b.kind === 'builder') ? 1 : 0); }
function workEnergy(key){ const n = zoneBusyN(key), eb = typeof BUILD !== 'undefined' && BUILD.running ? clamp((BUILD.running_for || 0) / 150, 0, 1) : 0;   // a build ramps up over ~2.5 min, more layers near the end
  return clamp(Math.max(eb, .3 + .15 * Math.max(0, n - 1)), 0, 1); }
// calm piece: soft room tone + occasional cricket (used between pieces and under them)
function air(at, dur, vol, freq){ const c = SND.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.nb; s.loop = true; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + dur * .4); g.gain.linearRampToValueAtTime(.0001, at + dur); s.connect(f); f.connect(g); g.connect(SND.fx); s.start(at, Math.random() * .5); s.stop(at + dur + .02); }
function rnd(a, b){ let t = ((SND.S.seed | 0) ^ Math.imul(a + 1, 0x9E3779B1) ^ Math.imul(b + 7, 0x85EBCA6B)) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }   // seeded per day
const dayKey = () => { const t = new Date(); return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate(); };
const isNight = () => false;   // night music off (the owner hates it) — was: wxNight(); backup in music.js.pre-nonight
function busyNow(){ return THINKING || (typeof BUILD !== 'undefined' && BUILD.running) || BOTS.some(b => b.busy_action || stateOf(b) === 'working' || (b.overseer && b.overseer.running)); }
function botBusy(b){ return b.busy_action || stateOf(b) === 'working' || !!liveAct(b.name) || (b.overseer && b.overseer.running) || (b.kind === 'builder' && typeof BUILD !== 'undefined' && BUILD.running); }   // a live activity (lit window) counts as working too
function musicKey(){ if (glIs(VIEW)) return 'guild';
 if (VIEW === SKYV) return 'sky';   // the Sky Deck always plays the club mix (even when nobody is dancing)   // anyone dancing = the club mix   // 2+ dancers (or a remix) = club mix, 0-1 = chill
 if (VIEW === 'city' || !G.zones) return 'city'; const z = G.zones.find(q => q.g === VIEW); if (z && /sky\s*deck|airship/i.test(z.g)) return 'sky'; return z ? (KEYMAP[z.theme] || 'workshop') : 'city'; }   // a building called Sky Deck / Airship plays the club mix
function activity(){ let n = skdAct() + BOTS.filter(botBusy).length + (HB.busy > 0 ? 1 : 0) + (THINKING ? 1 : 0) + (MUS.busy ? 1 : 0);
  if (VIEW !== 'city' && G.zones){ const z = G.zones.find(q => q.g === VIEW); if (z) n += z.hubz ? (HB.busy > 0 ? 1 : 0) : z.bots.filter(botBusy).length; } return n; }
const alertNow = () => BOTS.some(b => b.state === 'alert');
// ---- the bar planner: runs once per bar (on the bar line) and decides layers, filter, fills, variations, transitions
function planBar(bar, t0){
  const S = SND.S, c = SND.ctx; if (MUS.pend){ MUS.d = MUS.pend; MUS.pend = null; crushCurve(MUS.d.crush); }   // a changed music.json is picked up here, on the bar
  const d = MUS.d, act = activity(); S.seed = dayKey();
  // the park: after a quiet spell at night the city theme thins into its ambient park version (with a little hysteresis so it never flickers)
  S.quiet = act === 0 ? (S.quiet || 0) + 1 : 0; S.busyN = act > 0 ? (S.busyN || 0) + 1 : 0;
  if (!S.parkOn && S.quiet >= 8) S.parkOn = true; else if (S.parkOn && S.busyN >= 2) S.parkOn = false;
  const W = {key: musicKey(), night: isNight()}; if (W.key === 'city' && W.night && d.songs.blues) W.key = 'blues';   // night city = the slow lo-fi 12-bar blues (idle / working modes)
  else if (W.key === 'city' && W.night && S.parkOn && d.songs.park) W.key = 'park';
  let sweep = 0;   // 1 = old theme leaving (filter sweeps down + riser + fill), -1 = new theme arriving (fades in, filter opens)
  if (!S.cur){ S.cur = W; sweep = -1; S.since = bar; }
  else if (S.trans){ S.trans = false; S.cur = W; sweep = -1; S.since = bar; }
  else if (W.key !== S.cur.key || W.night !== S.cur.night){ S.trans = true; sweep = 1; }
  const cur = S.cur, night = cur.night, bi = Math.max(0, BKEYS.indexOf(cur.key)), SG0 = d.songs[cur.key] || (cur.key === 'guild' && d.songs.hub ? guildSong(d) : d.songs.city);   // SG0 = this building's own song (or its idle + working pair)
  // two-mode building: idle = calm piece / silence / piece; working = bouncy tune. idle -> working = 1-bar pickup on the next bar; working -> idle = finish the 4-bar phrase, then fade
  let md = '';
  if (SG0.idle && SG0.working){ const wk = zoneBusyN(cur.key) > 0; S.wkOff = wk ? 0 : (S.wkOff || 0) + 1;
    if (S.mdKey !== cur.key || !S.md){ S.mdKey = cur.key; S.md = wk ? 'working' : 'idle'; S.wb0 = bar; S.ip = null; S.idleFade = wk ? 0 : 2; }
    else if (S.md === 'idle' && wk){ S.md = 'working'; S.wb0 = bar + 1; S.ip = null; }
    else if (S.md === 'working' && S.wkOff >= 2 && bar >= S.wb0 && (bar - S.wb0) % 4 === 0){ S.md = 'idle'; S.ip = null; S.idleFade = 2; }
    md = S.md; } else S.mdKey = '';
  const SG = md ? SG0[md] : SG0, FE = SG.feel, wbI = md === 'working' ? bar - S.wb0 : 0, pick = md === 'working' && wbI < 0, en = md === 'working' ? workEnergy(cur.key) : 0;
  const half = FE.time === 'half', dbl = FE.time === 'double', dm = half ? 2 : 1, club = SG.flavor === 'club';
  const bpm = clamp(d.bpm - (night ? 6 : 0), 110, 128), st = 60 / bpm / 4, barDur = st * 16;   // every song shares this one tempo grid
  // layers follow the city: 0 quiet (muffled chords + soft kick), 1 hats+claps, 2 bass, 3 lead (motif), 4 full drop (after a filter build + snare roll)
  const tgt = md ? (md === 'working' ? 3 : 0) : Math.max(cur.key === 'city' ? 3 : 0, act <= 0 ? 0 : act === 1 ? 1 : act === 2 ? 2 : act < 5 ? 3 : 4);   // city: the full tune (lead + bass + drums) always plays
  if (tgt >= 4){ if (!S.drop){ S.drop = 1; S.buildN = S.buildLeft = clamp((FE.build_bars || d.filter.build_bars) | 0 || 2, 1, 8); } } else S.drop = 0;
  let build = 0, dropBar = false;
  if (S.drop === 1){ if (S.buildLeft > 0) build = S.buildLeft--; else { S.drop = 2; dropBar = true; } }
  let lvl = S.drop === 2 ? 4 : S.drop === 1 ? Math.max(S.lvl || 0, 2) : tgt;
  if (S.drop !== 2 && S.drop !== 1 && lvl < (S.lvl || 0)) lvl = Math.max(lvl, S.lvl - 1);   // layers fall away one per bar
  S.lvl = lvl;
  // occasional breakdowns (seeded per day)
  let brk = false, brkEnd = false;
  if (S.brk > 0){ brk = true; S.brk--; brkEnd = S.brk === 0; }
  else if (!md && bar % 8 === 0 && lvl >= 2 && !S.drop && !S.alert && !sweep && rnd(bar >> 3, 3) < Math.min(.6, (d.breakdown.chance || .1) * 1.5)){ const n = clamp(d.breakdown.bars | 0 || 2, 1, 4); brk = true; S.brk = n - 1; brkEnd = n === 1; }
  // alerts: tense minor stinger + filter sweep; when it clears, a resolving chord
  const al = alertNow(), stinger = al && !S.alert, resolve = !al && !!S.alert; S.alert = al;
  // harmony + patterns
  const pg = SG.progression, cb = md === 'working' ? wbI : half ? bar >> 1 : bar, PA = pg.a, PB = pg.b || pg.a, PT = PA.length + PB.length;   // one chord per bar (per 2 bars in half-time): the a-loop, then the b-loop
  const chordAt = n => { n += 720720; return al && pg.alert ? pg.alert[n % pg.alert.length] : (n % PT < PA.length ? PA[n % PT] : PB[n % PT - PA.length]); };   // (+720720 keeps the pickup bar's index -1 positive)
  const cd = chordAt(cb), nx = half && !(bar & 1) ? cd : chordAt(cb + 1), rootP = d.root + (FE.transpose || 0);
  const pc = (((rootP + cd.r) % 12) + 12) % 12, npc = (((rootP + nx.r) % 12) + 12) % 12, qn = QUAL[cd.q] || QUAL.m7, tones = qn.map(i => { const n = 60 + pc + i; return n > 72 ? n - 12 : n; });
  const bf = SG.bass.patterns; let bassPat = md === 'working' ? bf[(wbI % bf.length + bf.length) % bf.length] : bf[Math.floor(rnd(bar >> 2, 21) * bf.length)];   // working: the walking-bass patterns rotate bar by bar
  if (rnd(bar, 22) < .3){ const a = bassPat.split(''); for (let k = 0; k < 2; k++){ const i = Math.floor(rnd(bar, 23 + k) * 16); if (a[i] === '.' && i % 4) a[i] = 'g'; else if (a[i] === 'g') a[i] = '.'; } bassPat = a.join(''); }   // bass variation
  const stabs = SG.stabs, stabPat = stabs[Math.floor(rnd((bar >> 3) + (bar % 4 === 3 ? 1 : 0), 31) * stabs.length)];
  const phr = SG.lead.phrases, ph = phr[(Math.floor(rnd(bar >> 3, 41) * phr.length) + bi) % phr.length];   // a new lead phrase every 8 bars
  const root = (rootP + 120) % 12, sc = FE.scale, up = bar % 8 === 7 && rnd(bar >> 3, 44) < .5;
  // the building's signature 2-bar motif plays on bars 0-1 of every 4; the phrases fill bars 2-3
  let leadStr = bar % 4 < 2 ? SG.motif.notes[bar % 4] : ph[bar % ph.length]; if (up && bar % 4 >= 2) leadStr = leadStr.replace(/[0-9]/g, m => String(Math.min(9, +m + 2)));
  if (md === 'working'){   // the 4-bar hook loops; every 16th bar group (bars 12-15) it is replaced by the variation
    const hk = SG.motif.notes, vr = SG.motif.variation || hk, w16 = ((wbI % 16) + 16) % 16;
    leadStr = wbI < 0 ? '.'.repeat(16) : w16 >= 12 ? (vr[(w16 - 12) % vr.length] || hk[wbI % hk.length]) : hk[wbI % hk.length]; }
  const clubB = club && lvl >= 2 && !brk && !sweep && !build && !S.drop && !al, dip = clubB && bar % 8 === 7, rise = clubB && bar % 8 === 0 && bar > 0;   // sky deck: every 8 bars the filter closes, a riser + snare roll, then it slams open
  const fills = SG.fills; let fill = bar % 4 === 3 && lvl >= 1 && !brk && !sweep && !build && !dip && rnd(bar, 5) < .6 ? fills[Math.floor(rnd(bar, 6) * fills.length)] : null;
  if (md === 'working') fill = pick ? fills[fills.length - 1] : wbI % 4 === 3 ? (wbI % 16 === 15 ? fills[fills.length - 1] : fills[Math.floor(rnd(bar, 6) * Math.max(1, fills.length - 1))]) : null;   // working: a drum fill every 4 bars, the big one every 16 + in the pickup
  const cn = SG.counter, cntSet = cn && md === 'working' && wbI >= 0 && en >= .3 ? cn.phrases[(wbI >> 3) % cn.phrases.length] : null, cntStr = cntSet ? cntSet[wbI % cntSet.length] : null;   // counter-melody joins as the energy rises
  const crashNow = md === 'working' && wbI >= 0 && wbI % (en >= .8 ? 4 : 16) === 0;
  const ins = SG.inst, bright = t => night ? (t === 'pulse12' || t === 'pulse25' ? 'pulse50' : t) : (t === 'pulse50' || t === 'square' ? 'pulse25' : t);
  const floorL = floorLayerNow(SG);
  // filter: closed when quiet / at night, opens with every working bug, and breathes slowly over minutes (building speed = its filter factor)
  const F = o => d.filter.closed * Math.pow(d.filter.open / d.filter.closed, clamp(o, 0, 1)), fm = FE.filter || 1, sb = Math.max(8, d.filter.sweep_bars || 48), ph2 = ((bar - (S.since || 0)) * fm / sb) % 2, tri = ph2 < 1 ? ph2 : 2 - ph2;
  let fo = (night ? .05 : .12) + lvl * .13 + tri * .3; if (night) fo *= .6; if (brk) fo *= .4; if (al) fo *= .5; if (S.drop === 2) fo = Math.max(fo, .95); if (md === 'idle') fo = night ? .5 : .62; else if (md === 'working') fo += en * .15; fo = clamp(fo, 0, 1);   // idle: a fixed warm filter
  const fr = SND.cfilt.frequency; fr.cancelScheduledValues(t0); const from = S.f0 == null ? F(0) : S.f0; let fEnd = F(fo);
  fr.setValueAtTime(from, t0);
  if (sweep === 1){ fEnd = F(0); fr.exponentialRampToValueAtTime(fEnd, t0 + barDur * .95); }
  else if (sweep === -1){ fr.setValueAtTime(F(0), t0); fr.exponentialRampToValueAtTime(fEnd, t0 + barDur * .9); }
  else if (build){ fEnd = F(.35 + .65 * (S.buildN - build + 1) / S.buildN); fr.exponentialRampToValueAtTime(fEnd, t0 + barDur * .98); }
  else if (dropBar){ fr.setValueAtTime(F(1), t0); fr.exponentialRampToValueAtTime(fEnd, t0 + barDur * .9); }
  else if (stinger){ fr.setValueAtTime(F(.9), t0); fr.exponentialRampToValueAtTime(fEnd, t0 + barDur * .8); }
  else if (resolve){ fEnd = F(Math.min(1, fo + .25)); fr.setValueAtTime(F(.15), t0); fr.exponentialRampToValueAtTime(fEnd, t0 + barDur * .8); }
  else if (dip){ fEnd = F(.08); fr.exponentialRampToValueAtTime(fEnd, t0 + barDur * .95); }
  else if (rise){ fr.setValueAtTime(F(.08), t0); fr.exponentialRampToValueAtTime(fEnd, t0 + barDur * .5); }
  else fr.exponentialRampToValueAtTime(fEnd, t0 + barDur * .5);
  S.f0 = fEnd; SND.cfilt.Q.setTargetAtTime(md === 'idle' ? .8 : d.filter.q * (build ? 1.7 : 1), t0, .1);
  // day/night colour, transition fades, per-building drive + lead style
  SND.wet.gain.setTargetAtTime(md === 'idle' ? (night ? .55 : .42) : night ? .45 : .12, t0, .8);   // idle = roomy { const ck = night && MIXV.crackle; crackleSrc(ck); SND.crack.gain.setTargetAtTime(ck ? .03 : 0, t0, 1.2); } SND.tone.frequency.setTargetAtTime(night ? 6000 : 16000, t0, .8);
  SND.distG.gain.setTargetAtTime((FE.drive || 0) * .55, t0, .2); SND.bassDry.gain.setTargetAtTime(1 - (FE.drive || 0) * .35, t0, .2);
  const mg = SND.mix.gain; mg.cancelScheduledValues(t0);
  if (sweep === 1){ mg.setValueAtTime(1, t0); mg.linearRampToValueAtTime(.6, t0 + barDur); } else if (sweep === -1){ mg.setValueAtTime(.25, t0); mg.linearRampToValueAtTime(1, t0 + barDur * .8); } else if (md === 'working' && S.wkOff >= 2){ const k = S.wkOff - 1; mg.setValueAtTime(Math.max(.4, 1 - .2 * (k - 1)), t0); mg.linearRampToValueAtTime(Math.max(.4, 1 - .2 * k), t0 + barDur); }   // working -> idle: the last phrase fades, no zip
  else if (md === 'idle' && S.idleFade > 0){ const k = S.idleFade--; mg.setValueAtTime(k === 2 ? .4 : .7, t0); mg.linearRampToValueAtTime(k === 2 ? .7 : 1, t0 + barDur); }   // the calm mode fades in over 2 bars
  else mg.setTargetAtTime(1, t0, .01);
  // idle mode: a 30-60 s piece (one of the song's phrase sets, ending on its signature motif), then 20-60 s of near-silence, then the next piece
  let idl = null;
  if (md === 'idle'){ const G = FE.gaps || {}, pl = G.play || [30, 60], rs = G.rest || [20, 60], sec = r => r[0] + Math.random() * (r[1] - r[0]), sets = SG.lead.phrases; let ip = S.ip;
    if (!ip || ip.i >= ip.n){
      if (!ip || ip.kind === 'rest'){ let k = Math.floor(Math.random() * sets.length); if (sets.length > 1 && k === S.ipLast) k = (k + 1 + Math.floor(Math.random() * (sets.length - 1))) % sets.length; S.ipLast = k; ip = S.ip = {kind: 'play', set: k, n: Math.max(6, Math.round(sec(pl) / barDur)), i: 0}; }
      else ip = S.ip = {kind: 'rest', n: Math.max(4, Math.round(sec(rs) / barDur)), i: 0}; }
    const ib = ip.i++, left = ip.n - ib, mn = SG.motif.notes; let str = '.'.repeat(16);
    if (ip.kind === 'play') str = left <= 2 ? mn[(2 - left) % mn.length] : sets[ip.set][ib % sets[ip.set].length];
    idl = {kind: ip.kind, ib, str}; }
  S.barT = t0; S.beatLen = st * 4;
  const mx = Object.assign({drums: 1, bass: 1, stab: 1, lead: 1, fx: 1}, FE.mix || {});
  S.plan = {d, SG, flavor: SG.flavor, dr: SG.drums, lv: SG.lead.voice, half, dbl, dm, mx, level: FE.level || 1, floorL, dip, rise, npc,
    md, idl, rub: FE.rubato || 0, pick, en, crashNow, work: md === 'working', cntStr, cntType: cn ? cn.wave : 'pulse12',
    bar, st, swing: FE.swing || 0, lvl, brk, brkEnd, build, buildN: S.buildN || 0, dropBar, stinger, resolve, sweep, night, fill, pc, tones, depth: clamp(FE.sidechain, 0, .9), hv: night ? .6 : 1,
    third: qn[1], appr: ((npc - pc + 12) % 12 || 12) - 1, kickType: ins.kick,
    bassPat, stabPat, leadStr, bassRoot: 36 + pc, bassType: SG.bass.wave, stabType: night ? 'triangle' : bright(ins.stab), padType: ins.pad, leadType: bright(SG.lead.wave), pluckType: ins.pluck,
    vowels: SG.lead.vowels, perc: SG.drums.perc, scale: deg => 60 + root + sc[deg % sc.length] + 12 * Math.floor(deg / sc.length)};
}
// which floor of a multi-floor building is "active" (the selected machine's floor, else the first floor with a working machine) and the layer its floor adds to the building's song
function floorLayerNow(SG){ if (!SG.floors || VIEW === 'city' || !G.zones) return null; const z = G.zones.find(q => q.g === VIEW); if (!z || !z.floors) return null;
  const sel = BOTS.find(b => b.name === SEL), want = fl => (fl.bots.some(botBusy) ? 2 : 0) + (sel && fl.bots.includes(sel) ? 1 : 0);
  let best = null, bs = 0; for (const fl of z.floors){ const s = want(fl); if (s > bs){ bs = s; best = fl; } }
  if (!best) return null; const nm = String(best.name || '').toLowerCase(); for (const k of Object.keys(SG.floors)) if (nm.includes(k)) return SG.floors[k]; return null; }
// pattern lookup: half-time reads a 16-char pattern over TWO bars (one char per 8th note); normal/double read one char per 16th (double-time patterns repeat every half bar)
function pat(P, s, b16, bar){ return P.half ? (b16 & 1 ? '.' : s[(b16 + 16 * (bar & 1)) >> 1]) : s[b16]; }
function playStep(P, b16, at, st, bar){
  if (P.idl){ playIdle(P, b16, at, st); stingers(P, b16, at, st); return; }
  if (P.pick){ playPick(P, b16, at, st); stingers(P, b16, at, st); return; }
  const dr = P.dr, L = P.lvl, brk = P.brk, beat = st * 4, fc = P.fill ? P.fill[b16] : '.', cut = (P.build === 1 || P.dip) && b16 >= 12, M = P.mx, dm = P.dm;
  let kv = 0; const kc = pat(P, dr.kick, b16, bar);
  if (!brk && !cut) kv = L === 0 ? (kc === 'x' ? .36 : kc === 'o' ? .2 : 0) : kc === 'x' ? 1 : kc === 'o' ? .5 : 0;   // quiet = the song's own soft kick only (a heartbeat in the tower)
  if ((P.dropBar || P.rise || P.crashNow) && b16 === 0){ kv = 1; crash(at, 1); }
  if (fc === 'k') kv = Math.max(kv, .8);
  kv = Math.min(1.1, kv * M.drums);
  if (kv){ kick(at, kv, P); pump(at, P.depth * (L === 0 ? .5 : 1) * Math.min(1, kv + .3), beat); }
  if (P.build){ const bi = P.buildN - P.build, dens = P.build === 1 ? 1 : 2; if (b16 % dens === 0) snare(at, .1 + .4 * ((bi * 16 + b16) / (P.buildN * 16))); }   // snare roll
  if ((P.sweep === 1 || P.dip) && b16 >= 12) snare(at, .15 + (b16 - 12) * .08);
  if (P.brkEnd && b16 >= 12) snare(at, .12 + (b16 - 12) * .08);
  if (fc === 's') snare(at, .45 * M.drums); else if (fc === 'c') clap(at, .6 * M.drums); else if (fc === 'h') hat(at, .08 * P.hv); else if (fc === 't') tom(at, [260, 210, 170, 140][(b16 >> 1) & 3], .45 * M.drums); else if (fc === 'x') crash(at, .6);
  if (L >= 1 && !brk && fc === '.'){ const cl = pat(P, dr.clap, b16, bar); if (cl !== '.') clap(at, (cl === 'x' ? .5 : .25) * M.drums);
    const h = pat(P, dr.hat, b16, bar), h2 = pat(P, dr.hat2, b16, bar); if (h !== '.') hat(at, (h === 'x' ? .075 : .04) * P.hv * M.drums, h === 'x'); else if (L >= 3 && h2 !== '.') hat(at, .02 * P.hv * M.drums);
    if (P.dbl && L >= 3 && h !== '.') hat(at + st * .5, .022 * P.hv * M.drums); }   // double-time: ghost hats on the 32nds
  if (L >= 2 && !brk && !cut){ const bc = pat(P, P.bassPat, b16, bar); if (bc !== '.'){ const g = bc === 'g', iv = bc === 't' ? P.third : bc === 'a' ? P.appr : ({x: 0, o: 12, f: 7, s: 10, g: 0})[bc];
    voice(P.bassType, mtof(P.bassRoot + iv), at, st * (g ? .9 : 1.9) * (P.half ? 2 : P.dbl ? .65 : 1), (g ? .2 : .48) * M.bass, SND.bass, {hold: .7, att: .003}); } }   // funky / walking bass
  if (L === 0 || brk){ if (b16 === 0 || (!P.half && b16 === 8)) for (const n of P.tones) voice(P.padType, mtof(n), at, st * (P.half ? 15 : 7.6), .045, SND.chord, {att: .08, hold: .8}); }   // muffled sustained chords
  else { const sc = P.stabPat[b16]; if (sc !== '.') for (const n of P.tones) voice(P.stabType, mtof(n), at, st * 1.7 * dm, (sc === 'x' ? .05 : .028) * M.stab, SND.stab, {hold: .4}); }   // chopped stabs
  if (L >= 3 && !cut){ const lc = P.leadStr[b16]; if (lc !== '.') leadNote(P, +lc, at, st); }
  if (P.work && !cut){   // counter-melody on a thin pulse (joins as a build gets going) + 16th hats near the end of a build
    const cc = P.cntStr ? P.cntStr[b16] : '.'; if (cc !== '.') voice(P.cntType, mtof(P.scale(+cc)), at, st * 1.4, .04 * M.lead, SND.leadAlt, {hold: .45, att: .002});
    if (P.en >= .55 && (b16 & 1) && fc === '.') hat(at, .02 * P.hv * M.drums); }
  flavorFx(P, b16, at, st, bar);
  stingers(P, b16, at, st);
}
function stingers(P, b16, at, st){ if (b16 !== 0) return;
  if (P.stinger){ for (const iv of [0, 3, 6, 9, 13]) voice('pulse25', mtof(48 + P.pc + iv), at, st * 14, .05, SND.fx, {att: .02, hold: .5}); voice('triangle', mtof(24 + P.pc), at, .6, .5, SND.fx, {slide: .6}); }   // tense minor stinger
  if (P.resolve){ for (const iv of [0, 4, 7, 11, 14]) voice('triangle', mtof(48 + P.pc + iv), at, st * 14, .06, SND.fx, {att: .03, hold: .6}); voice('pulse25', mtof(72 + P.pc), at, st * 8, .035, SND.fx, {att: .02}); } }   // resolving chord
// idle mode: long warm pads, a slow rubato piano phrase, soft room tone; in the gaps only room tone + the odd cricket. No drums, no bass.
function playIdle(P, b16, at, st){ const I = P.idl, C = SND.chord, even = !(I.ib & 1), M = P.mx;
  if (b16 === 0 && even) air(at, st * 48, .02 * M.fx, 360);   // room tone (always there)
  if (I.kind === 'play'){
    if (b16 === 0 && even){ for (const n of P.tones){ const f = mtof(n - 12); voice('triangle', f, at, st * 32, .026, C, {att: 1, hold: .55}); voice('triangle', f, at, st * 30, .016, C, {att: 1.2, hold: .5}).detune.setValueAtTime(7, at); }
      leadNote(P, 0, at, st, mtof(P.bassRoot + 12)); }   // pad + a low root note under the chord
    const lc = I.str[b16]; if (lc !== '.' && Math.random() > .06){ const dl = (Math.random() * .1 + (Math.random() < .2 ? Math.random() * .12 : 0)) * P.rub; leadNote(P, +lc, at + dl, st); } }   // rubato = small random note delays
  else if (!(b16 & 1) && Math.random() < .03){ const cf = 4200 + Math.random() * 600; for (let i = 0; i < 3; i++) nz(at + i * .06, .025, .022 * M.fx, 'bandpass', cf, 14, SND.fx); } }   // soft crickets
// the 1-bar pickup into working mode: a short rising bass walk, snare roll into the hook
function playPick(P, b16, at, st){ const M = P.mx;
  if (b16 >= 8 && !(b16 & 1) && b16 !== 8 && b16 !== 12) hat(at, .06 * P.hv * M.drums, false);
  if (b16 === 8 || b16 === 12){ kick(at, .9 * M.drums, P); pump(at, P.depth, st * 4); }
  if (b16 >= 8 && !(b16 & 1)) voice(P.bassType, mtof(P.bassRoot + [0, P.third, 7, P.appr][(b16 - 8) >> 1]), at, st * 1.8, .46 * M.bass, SND.bass, {hold: .7, att: .003});
  if (b16 >= 10 && b16 !== 11) snare(at, (.15 + (b16 - 10) * .06) * M.drums);
  if (b16 === 14) for (const n of P.tones) voice(P.stabType, mtof(n), at, st * 1.7, .05 * M.stab, SND.stab, {hold: .4}); }
function schedStep(){ const S = SND.S, s = SND.step, b16 = s & 15;
  if (typeof BCM !== 'undefined'){ SND.next += BCM.step(SND.next); SND.step++; return; }   // BugCity music (bcm.js): stems, weather songs, inside/outside remix   // redesign in progress: every area plays the composed song (terra.js); the old loop songs were removed
  if (b16 === 0) planBar(s >> 4, SND.next);
  const P = S.plan; if (S.cur && S.cur.key === 'city' && typeof TERRA !== 'undefined'){ S.tStep = (S.tStep || 0); const tst = TERRA.step(S.tStep++, SND.next); SND.step++; SND.next += tst; return; }   // city = the composed Terraria-style song (terra.js)
  S.tStep = 0; const st = P.st; playStep(P, b16, SND.next + ((b16 & 1) ? P.swing * st : 0), st, s >> 4); SND.step++; SND.next += st; }
// ---- mixer: master / music / sfx sliders, mute, now-playing + pixel equalizer. Panels duck the music a little instead of stopping it.
function duckLevel(){ return 1; }   // never hold the music: no ducking for panels or the side bar
function duckLevelOld(){ const n = performance.now(), side = !document.body.classList.contains('sideclosed'); if (SND.lastSide !== side){ if (SND.lastSide !== undefined) SND.dipUntil = n + 900; SND.lastSide = side; }
  return SND.dipUntil > n ? .5 : (LEDGER.open || MIXER.open || BOOTH.open ? .72 : 1); }
function musicTick(){ const c = SND.ctx; if (!c) return; if (c.state === 'suspended' && SND.mode === 2) c.resume(); if (c.state !== 'running') return; const now = c.currentTime, S = SND.S;   // keeps playing in the background too
  const want = !bwMuted() && SND.mode === 2 && (!!MUS.d || typeof BCM !== 'undefined'); SND.master.gain.setTargetAtTime(bwMuted() ? 0 : .17 * MIXV.master, now, .05); SND.sfx.gain.setTargetAtTime(.8 * MIXV.sfx, now, .05);
  SND.mus.gain.setTargetAtTime(want ? MIXV.music * duckLevel() * 1.15 * ((S.plan && S.plan.level) || 1) : 0, now, .3);   // each song has its own loudness (the Sky Deck club mix is the loudest)   // pausing fades out over ~1s, resuming fades in
  if (!want){ if (SND.mus.gain.value < .005){ SND.cold = true; SND.next = 0; } return; }
  if (SND.cold){ SND.cold = false; S.cur = null; S.trans = false; S.drop = 0; SND.step = Math.ceil(SND.step / 16) * 16; SND.next = now + .05; }
  if (!SND.next || SND.next < now - .25){ SND.step = Math.ceil(SND.step / 16) * 16; SND.next = now + .05; }
  const ahead = document.hidden ? 2.5 : .35; while (SND.next < now + ahead) schedStep(); }   // background tabs tick slowly, so schedule further ahead there
function musicBeat(){ const c = SND.ctx, S = SND.S; if (!c || c.state !== 'running' || SND.mode !== 2 || !S.barT || !S.beatLen) return -1; const p = ((c.currentTime - S.barT) / S.beatLen) % 1; return p < 0 ? p + 1 : p; }
function nowLabel(){ const S = SND.S; if (typeof BCM !== 'undefined') return BCM.label(); if (!MUS.name) return 'no music file yet'; if (!S.cur) return MUS.name; return MUS.name + ' · ' + (BNAME[S.cur.key] || 'City blues') + ' · ' + (S.cur.night ? 'night' : 'day') + (S.plan && S.plan.md ? ' · ' + S.plan.md : '') + ' · L' + (S.lvl || 0); }
function soundLabel(){ $('btnSound').textContent = ['♪ OFF', '♪ SFX', '♪ MUSIC'][SND.mode]; $('btnSound').style.opacity = SND.mode ? 1 : .55; }
function mixerSave(){ try { localStorage.setItem('bugworks.mixer', JSON.stringify(MIXV)); localStorage.setItem('bugworks.sound', SND.mode); } catch(e){} }
function placePop(el, beside){ const r = $('btnSound').getBoundingClientRect(), w = el.offsetWidth || 240; let x = r.right - w; if (beside) x = beside.getBoundingClientRect().left - w - 8; el.style.left = Math.max(6, x) + 'px'; el.style.top = (r.bottom + 6) + 'px'; }
function toggleMixer(on){ MIXER.open = on === undefined ? !MIXER.open : on; $('mixer').classList.toggle('on', MIXER.open);
  if (MIXER.open){ $('mxMaster').value = MIXV.master * 100; $('mxMusic').value = MIXV.music * 100; $('mxSfx').value = MIXV.sfx * 100; $('mxMute').checked = MIXV.mute; $('mxCrackle').checked = !!MIXV.crackle; placePop($('mixer')); eqLoop(); }
  if (BOOTH.open) placePop($('booth'), MIXER.open ? $('mixer') : null); }
function toggleBooth(on){ BOOTH.open = on === undefined ? !BOOTH.open : on; $('booth').classList.toggle('on', BOOTH.open); if (BOOTH.open){ placePop($('booth'), MIXER.open ? $('mixer') : null); renderBooth(); pollMusic(); } }
let EQT = 0;
function eqLoop(){ if (!MIXER.open || document.hidden) return; const n = performance.now();
  if (n - EQT > 70){ EQT = n; const cv = $('mxEq'), x = cv.getContext('2d'), a = new Uint8Array(32); x.clearRect(0, 0, cv.width, cv.height);
    if (SND.an && SND.mode === 2) SND.an.getByteFrequencyData(a);
    for (let i = 0; i < 8; i++){ const v = (a[i * 2] + a[i * 2 + 1]) / 510, h = Math.round(v * 10); for (let k = 0; k < h; k++){ x.fillStyle = k > 7 ? '#ff6b6b' : k > 4 ? '#ffb627' : '#7cf0a0'; x.fillRect(i * 4, 11 - k - 1, 3, 1); } }
    $('mxNowT').textContent = nowLabel(); }
  requestAnimationFrame(eqLoop); }
for (const [id, k] of [['mxMaster', 'master'], ['mxMusic', 'music'], ['mxSfx', 'sfx']]) $(id).oninput = e => { MIXV[k] = e.target.value / 100; mixMode(); mixerSave(); soundLabel(); };
$('mxCrackle').onchange = e => { MIXV.crackle = e.target.checked; mixerSave(); };
$('mxMute').onchange = e => { MIXV.mute = e.target.checked; mixMode(); mixerSave(); soundLabel(); };
$('mixClose').onclick = () => toggleMixer(false); $('bthClose').onclick = () => toggleBooth(false); $('mxBooth').onclick = () => { toggleMixer(false); setView(SKYV); };
// ---- DJ booth panel + polling music.json (the DJ agent rewrites it; a changed file is swapped in on the next bar)
function renderBooth(){ const v = MUS.view; if (!BOOTH.open || !v) return; $('bthName').textContent = v.name || '—';
  $('bthState').textContent = v.busy ? 'THE DJ IS MIXING…' : v.pinned ? 'PINNED: auto-remix leaves this one alone' : 'auto: ' + ({off: 'off', daily: 'daily at 6 AM', '6h': 'every 6h'})[v.auto];
  $('bthPin').textContent = v.pinned ? '★ PINNED' : '☆ KEEP THIS ONE'; $('bthPin').classList.toggle('on', !!v.pinned); $('bthAuto').value = v.auto; $('bthRemix').disabled = !!v.busy; $('bthUndo').disabled = !!v.busy;
  $('bthHist').innerHTML = (v.history || []).slice().reverse().map(h => `<div class="${h.file === v.file ? 'cur' : ''}"><span>${esc(h.name)}</span><i>${hms(h.ts).slice(0, 5)}</i></div>`).join(''); }
async function pollMusic(){ clearTimeout(MUS.timer); let d; try { d = await api('/api/music'); } catch(e){ d = null; }
  if (d && d.music){ MUS.view = d; MUS.busy = !!d.busy; MUS.name = d.name || ''; const sig = JSON.stringify(d.music);
    if (sig !== MUS.sig){ MUS.sig = sig; if (!MUS.d){ MUS.d = d.music; if (SND.crush) crushCurve(MUS.d.crush); } else MUS.pend = d.music; }
    let any = false; for (const e of (d.log || [])) if (e.ts > MUS.seen){ MUS.seen = Math.max(MUS.seen, e.ts); any = true;   // every remix goes in the ledger
      ledgerAdd({name: 'djbooth', label: 'Sky Deck', color: '#ff8fb1'}, e.ok ? `now playing "${e.name}" (${e.why}${e.by ? ' via ' + e.by : ''})` : `remix rejected: ${e.note || e.why}`, e.ok ? 'line' : 'alert', e.ts); }
    if (any){ try { localStorage.setItem('bugworks.djseen', MUS.seen); } catch(e){} ledgerSave(); renderLedger(true); }
    renderBooth(); renderSky(); }
  MUS.timer = setTimeout(pollMusic, document.hidden ? 60000 : (MUS.busy || BOOTH.open || VIEW === SKYV) ? 2500 : 15000); }
async function djDo(path, body, msg){ try { const r = await api(path, body || {}); if (r && r.ok === false) toast(r.error || 'DJ says no'); else if (msg) toast(msg); } catch(e){ toast('The engine did not answer'); } pollMusic(); }
$('bthRemix').onclick = () => { if (typeof BCM !== 'undefined' && BCM.remixNow){ BCM.remixNow(); toast('The DJ is mixing a new version…'); } else djDo('/api/music/remix', {}, 'The DJ is mixing a new version…'); };
$('bthPin').onclick = () => djDo('/api/music/pin', {pinned: !(MUS.view && MUS.view.pinned)});
$('bthUndo').onclick = () => djDo('/api/music/undo', {}, 'Back to the previous version');
$('bthAuto').onchange = e => djDo('/api/music/auto', {mode: e.target.value});
setTimeout(pollMusic, 700);
document.addEventListener('visibilitychange', () => { const c = SND.ctx; if (!c) return; clearTimeout(SND.susp);
  if (document.hidden){ /* keep playing when the window is in the background (closing the app still stops it) */ }
  else { if (c.state === 'suspended') c.resume(); if (MIXER.open) eqLoop(); pollMusic(); } });
document.addEventListener('pointerdown', e => { actx(); if (e.target.closest && e.target.closest('button,.chip,.opt')) SFX.click(); }, true);
/* ---- the previous fixed-song engine, kept here disabled for reference (safe to delete) ----
// mode 2 = music + effects, 1 = effects only, 0 = off. Audio starts on the first click (browsers require a gesture).
const SND = {mode: 2, ctx: null, master: null, mus: null, next: 0, step: 0, lastTick: 0};
try { const m = localStorage.getItem('bugworks.sound'); if (m !== null) SND.mode = +m; } catch(e){}
function actx(){ if (!bwAudioHere()) return null; if (!SND.ctx){ const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    SND.ctx = new AC(); SND.master = SND.ctx.createGain(); SND.master.gain.value = .16; SND.master.connect(SND.ctx.destination);
    SND.mus = SND.ctx.createGain(); SND.mus.gain.value = 0; SND.mus.connect(SND.master); }
  if (SND.ctx.state === 'suspended') SND.ctx.resume(); return SND.ctx; }
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function tone(f, dur, o = {}){ const c = SND.ctx; if (!c || (!o.music && !SND.mode)) return; const t0 = o.at || (c.currentTime + (o.when || 0));
  const os = c.createOscillator(), g = c.createGain(); os.type = o.type || 'square'; os.frequency.setValueAtTime(f, t0);
  if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(30, f * o.slide), t0 + dur);
  g.gain.setValueAtTime(o.vol || .3, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
  os.connect(g); g.connect(o.music ? (SND.seg || SND.mus) : SND.master); os.start(t0); os.stop(t0 + dur + .02); }
let NOISE = null;
function hat(at, vol){ const c = SND.ctx; if (!NOISE){ NOISE = c.createBuffer(1, c.sampleRate * .05, c.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1; }
  const s = c.createBufferSource(), g = c.createGain(), hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000; s.buffer = NOISE;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + .04); s.connect(hp); hp.connect(g); g.connect(SND.seg || SND.mus); s.start(at); }
const SFX = {
  click: () => tone(880, .05, {vol: .25}),
  enter: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .08, {vol: .25, when: i*.05})),
  exit:  () => [1047, 784, 659, 523].forEach((f, i) => tone(f, .08, {vol: .25, when: i*.05})),
  start: () => [392, 523, 784].forEach((f, i) => tone(f, .1, {type: 'triangle', vol: .45, when: i*.07})),
  stop:  () => tone(330, .3, {vol: .25, slide: .4}),
  alert: () => [0, .2].forEach(w => { tone(988, .1, {vol: .3, when: w}); tone(740, .1, {vol: .3, when: w + .1}); }),
  forge: () => [0, .14, .28].forEach(w => { tone(180, .09, {vol: .35, when: w, slide: .5}); tone(1400, .05, {type: 'triangle', vol: .2, when: w}); }),
  done:  () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? .3 : .09, {vol: .25, when: i*.09})),
  fanfare: () => { [523, 523, 659, 784, 1047].forEach((f, i) => tone(f, i === 4 ? .5 : .1, {vol: .3, when: i*.11})); [392, 523].forEach(f => tone(f, .55, {type: 'triangle', vol: .25, when: .44})); [1319, 1568, 2093].forEach((f, i) => tone(f, .08, {type: 'triangle', vol: .15, when: .6 + i*.07})); },
  chat:  () => [1175, 1568].forEach((f, i) => tone(f, .06, {type: 'triangle', vol: .3, when: i*.06})),
  tick:  () => { const n = performance.now(); if (n - SND.lastTick < 140) return; SND.lastTick = n; tone(1568 + Math.random()*500, .025, {type: 'triangle', vol: .08}); }
};
// the loop: a cinematic minor theme (Am-F-Dm-E) — string pad + low bass in a big reverb, kick/snare/tom drums, soft hats
// and a slow triangle melody. Drives harder (faster, tom fills every bar) while the Builder is forging.
const PROG = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], ARP = [0, 1, 2, 1, 2, 0, 1, 2];
let VERB = null, NOISE2 = null;
function verbBus(){ const c = SND.ctx; if (VERB) return VERB; const len = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++){ const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random()*2 - 1) * Math.pow(1 - i/len, 3); }
  const cv = c.createConvolver(), wet = c.createGain(); cv.buffer = ir; wet.gain.value = .45; SND.mus.connect(cv); cv.connect(wet); wet.connect(SND.master); VERB = SND.mus; return VERB; }
function kick(at, vol){ const c = SND.ctx, os = c.createOscillator(), g = c.createGain(); os.type = 'sine';
  os.frequency.setValueAtTime(140, at); os.frequency.exponentialRampToValueAtTime(38, at + .28);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + .4); os.connect(g); g.connect(SND.seg || SND.mus); os.start(at); os.stop(at + .42); }
function snare(at, vol){ const c = SND.ctx; if (!NOISE2){ NOISE2 = c.createBuffer(1, Math.floor(c.sampleRate * .4), c.sampleRate); const d = NOISE2.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1; }
  const s = c.createBufferSource(), g = c.createGain(), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = .7; s.buffer = NOISE2;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + .22); s.connect(bp); bp.connect(g); g.connect(SND.seg || SND.mus); s.start(at); s.stop(at + .3);
  tone(190, .09, {type: 'triangle', vol: vol * .8, at, music: true}); }
function tom(at, f, vol){ const c = SND.ctx, os = c.createOscillator(), g = c.createGain(); os.type = 'sine';
  os.frequency.setValueAtTime(f, at); os.frequency.exponentialRampToValueAtTime(f * .55, at + .3);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + .35); os.connect(g); g.connect(SND.seg || SND.mus); os.start(at); os.stop(at + .37); }
function pad(notes, at, dur, vol){ const c = SND.ctx, lp = c.createBiquadFilter(), g = c.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, at); lp.frequency.linearRampToValueAtTime(1400, at + dur * .5);
  g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + dur * .3); g.gain.setValueAtTime(vol, at + dur * .75); g.gain.linearRampToValueAtTime(.0001, at + dur + .2);
  lp.connect(g); g.connect(SND.seg || SND.mus);
  for (const n of notes) for (const det of [-7, 7]){ const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = mtof(n); os.detune.value = det; os.connect(lp); os.start(at); os.stop(at + dur + .25); } }
// (busyNow / botBusy live at the top of this file)
// songs: the city has one slow general theme (Am-F-Dm-E, always the calm arrangement). Every building loops its OWN theme —
// its own chords, tempo, instruments and a job sound: vault = jazzy ii-V money groove + cash-register ding, lab = bright music-box
// study tune + bubbling flasks, tower = tense minor watch with sonar pings, workshop = machine shuffle, forge = heavy march.
// 16-step patterns: k kick, s snare, h hat ('x' loud, 'o' soft), b bass ('x' root, 'o' octave up, 'f' fifth), l lead (0-2 chord tone, 3 = root an octave up)
// p = the theme's own 4-bar chord loop, sw = swing, fx = the job sound
const SONGS = {
  city:     {st:.155, k:'x...x...x...x...', s:'....x.......x...', h:'o.x.o.x.o.x.o.x.', b:'x.o.x.o.x.o.x.of', bt:'square',   l:'0.2.1.2.3.2.1...', lt:'triangle', lo:12, p: PROG},
  vault:    {st:.15,  k:'x......x..x.....', s:'....x.......x...', h:'x.o.x.o.x.o.x.oo', b:'x...o...f...o.f.', bt:'triangle', l:'3..2..1.0...2.3.', lt:'triangle', lo:0,  sw:.3, fx:'cash',
             p: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 61, 64, 67]]},          // Dm7-G7-Cmaj7-A7
  lab:      {st:.125, k:'x...x...x...x...', s:'........x.......', h:'.o.o.x.o.o.o.x.o', b:'x...f...x...o...', bt:'triangle', l:'0120312031203120', lt:'sine',     lo:12, fx:'bubble',
             p: [[65, 69, 72, 76], [64, 67, 71, 74], [62, 65, 69, 72], [60, 64, 67, 71]]},          // Fmaj7-Em7-Dm7-Cmaj7
  tower:    {st:.16,  k:'x.....x...x.....', s:'....x.......x..o', h:'o...o...o...o.o.', b:'x...x...x...f...', bt:'triangle', l:'3.......2...1...', lt:'sine',     lo:12, fx:'sonar',
             p: [[64, 67, 71], [60, 64, 67], [64, 67, 71], [59, 63, 66]]},                          // Em-C-Em-B
  workshop: {st:.135, k:'x.x...x.x.x...x.', s:'....x..o....x...', h:'x.x.x.x.x.x.x.x.', b:'x.x.f.x.x.x.f.o.', bt:'square',   l:'0.0.2.1...0.2.3.', lt:'square',   lo:0,  toms:1, fx:'',
             p: [[67, 70, 74], [63, 67, 70], [65, 69, 72], [62, 66, 69]]},                          // Gm-Eb-F-D
  forge:    {st:.12,  k:'x...x.x.x...x.x.', s:'....x.......x.x.', h:'oxoxoxoxoxoxoxox', b:'xoxoxoxofofofofo', bt:'sawtooth', l:'0.1.2.3.2.1.0.2.', lt:'square',   lo:12, toms:1, fx:'',
             p: [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]]}};                         // Dm-Bb-C-A
// the job sound of each building (quieter when its machines are idle)
function jobFx(fx, b16, bar, ch, at, st, hot){ const v = hot ? 1 : .55, m = o => Object.assign({at, music: true}, o);
  if (fx === 'cash' && b16 === 0 && (hot || bar % 2 === 0)){ tone(mtof(96), .12, m({type: 'square', vol: .03 * v})); tone(mtof(100), .5, m({type: 'sine', vol: .1 * v, at: at + .07})); }
  if (fx === 'bubble' && (b16 === 6 || (hot && b16 === 13))) tone(mtof(ch[1] + 24), .14, m({type: 'sine', vol: .1 * v, slide: 2.2}));
  if (fx === 'sonar' && b16 === 0){ tone(mtof(ch[0] + 24), 1.6, m({type: 'sine', vol: .11 * v})); tone(mtof(ch[0] + 24), 1.2, m({type: 'sine', vol: .04 * v, at: at + st * 6})); }
  if (fx === 'hub'){ if (hot && (b16 % 4 === 1 || b16 === 10)) tone(mtof(ch[1] + 36), .03, m({type: 'square', vol: .022 * v}));   // keys clicking
    if (b16 === 0 && bar % 2 === 0) tone(mtof(ch[2] + 24), .6, m({type: 'sine', vol: .07 * v})); } }                                // glass chime
function musicSong(){ if (VIEW === 'city' || !G.zones) return {key: 'city', song: SONGS.city, hot: false};   // the city: only the slow general theme
  const z = G.zones.find(q => q.g === VIEW), th = z ? z.theme : 'workshop', bots = z ? z.bots : [];
  return {key: VIEW, song: SONGS[th] || SONGS.workshop, hot: z && z.hubz ? HB.busy > 0 : bots.some(botBusy)}; }
// switching songs (entering a building / going back to the city) crossfades: the old song's bus fades out over ~2s while
// the new theme fades in, and every place remembers where its song was, so coming back resumes it instead of restarting
function newSeg(key, oldKey){ const c = SND.ctx, now = c.currentTime; SND.pos = SND.pos || {};
  if (oldKey) SND.pos[oldKey] = SND.step;
  if (SND.seg){ const o = SND.seg; o.gain.cancelScheduledValues(now); o.gain.setValueAtTime(o.gain.value, now); o.gain.linearRampToValueAtTime(0, now + 2); setTimeout(() => { try { o.disconnect(); } catch(e){} }, 5000); }
  SND.seg = c.createGain(); SND.seg.gain.setValueAtTime(0, now); SND.seg.gain.linearRampToValueAtTime(1, now + 1.6); SND.seg.connect(SND.mus);
  SND.step = Math.ceil((SND.pos[key] || 0) / 16) * 16; SND.st = 0; SND.next = now + .06; }
function musicTick(){ const c = SND.ctx; if (!c) return; const want = SND.mode === 2;
  SND.mus.gain.setTargetAtTime(want ? .5 : 0, c.currentTime, want ? .6 : 1.2);
  if (!want && SND.mus.gain.value < .01){ SND.next = 0; return; }
  const want_ = musicSong();
  // entering/leaving a building swaps to that place's own theme right away (newSeg); a machine starting/stopping inside the
  // same building waits for the next bar line and the tempo glides instead of jumping
  verbBus();
  if (!SND.cur || !SND.seg || want_.key !== SND.cur.key){ const old = SND.cur && SND.cur.key; SND.cur = want_; newSeg(want_.key, old); }
  if (SND.next < c.currentTime) SND.next = c.currentTime + .05;
  while (SND.next < c.currentTime + .3){ const s = SND.step, b16 = s % 16;
    if (b16 === 0) SND.cur = musicSong();   // same building, machines started/stopped: change groove on the bar line
    const {key, song: S, hot} = SND.cur, city = key === 'city', tgt = hot ? S.st : S.st * 1.35;  // not working = the same tune, slowed into a chill version
    const st = SND.st = SND.st ? SND.st + (tgt - SND.st) * .25 : tgt;
    SND.step++; const bar = Math.floor(s / 16), P = S.p || PROG, ch = P[bar % P.length], at = SND.next + (S.sw && (b16 & 1) ? st * S.sw : 0);
    const K = S.k[b16], Sn = S.s[b16], Hh = S.h[b16], Bs = S.b[b16], Ld = S.l[b16];
    if (b16 === 0) pad(ch.concat([ch[0] - 12]), at, st * 16, (hot ? .04 : .06) * (ch.length > 3 ? .8 : 1));
    if (S.fx) jobFx(S.fx, b16, bar, ch, at, st, hot);
    if (hot){
      // working: the full beat
      if (K === 'x') kick(at, b16 === 0 ? 1 : .75);
      if (Sn !== '.') snare(at, Sn === 'x' ? .36 : .18);
      if (Hh !== '.') hat(at, Hh === 'x' ? .07 : .035);
      if (Bs !== '.') tone(mtof(ch[0] - 24 + (Bs === 'o' ? 12 : Bs === 'f' ? 7 : 0)), st * 1.6, {type: S.bt, vol: S.bt === 'triangle' ? .45 : .09, at, music: true});
      if (Ld !== '.'){ const n = +Ld; tone(mtof((n === 3 ? ch[0] + 12 : ch[n]) + S.lo), st * 1.8, {type: S.lt, vol: S.lt === 'square' ? .045 : .13, at, music: true}); }
      if ((S.toms || bar % 4 === 3) && b16 >= 12 && bar % 2 === 1) tom(at, [220, 180, 140, 110][b16 - 12], .5);
    } else {
      // not working: sleepy version — soft heartbeat kick, long low bass, half the melody on a mellow triangle
      if (b16 === 0) kick(at, .45);
      if (b16 === 0 || b16 === 8) tone(mtof(ch[0] - 24), st * 7, {type: 'triangle', vol: .32, at, music: true});
      if (Hh === 'x' && b16 % 4 === 2) hat(at, .02);
      // the city's general theme plays its whole melody slowly; buildings at rest play half of theirs
      if (Ld !== '.' && (city || b16 % 4 === 0)){ const n = +Ld; tone(mtof((n === 3 ? ch[0] + 12 : ch[n]) + 12), st * 3.5, {type: 'triangle', vol: city ? .075 : .09, at, music: true}); }
    }
    if (b16 === 14 && THINKING && !city) tone(mtof(ch[2] + 24), st * 3, {type: 'triangle', vol: .12, at, music: true});
    SND.next += st; } }
---- end of the disabled old engine ---- */
// The Guild Hall's own theme (derived from the Hub's song so music.json and the DJ stay untouched): idle = slow thoughtful lo-fi 8-bit (minor 7ths, long gaps,
// soft marimba), working = busy upbeat chip with a hammer-tick percussion line. Rebuilt only when the music file changes.
let GUILD_SONG = null, GUILD_SRC = null;
function guildSong(d){ if (!d || !d.songs || !d.songs.hub) return (d && d.songs && d.songs.city) || null; if (GUILD_SRC === d.songs.hub && GUILD_SONG) return GUILD_SONG; const src = d.songs.hub, js = o => JSON.parse(JSON.stringify(o)), base = src.idle ? src : {idle: src, working: src};
  const idle = js(base.idle), work = js(base.working || base.idle), prog = {a: [{r: 9, q: 'm7'}, {r: 2, q: 'm7'}, {r: 7, q: '7'}, {r: 0, q: 'maj7'}], b: [{r: 5, q: 'maj7'}, {r: 4, q: 'm7'}, {r: 9, q: 'm7'}, {r: 7, q: '7'}], alert: [{r: 9, q: 'm'}, {r: 5, q: 'maj7'}, {r: 4, q: '7'}, {r: 9, q: 'm7'}]};
  idle.flavor = 'lofi'; idle.feel = Object.assign({}, idle.feel, {time: 'half', swing: .22, shuffle: .6, filter: .55, level: .8, rubato: .35, gaps: {play: [20, 40], rest: [10, 20]}}); idle.progression = prog;
  idle.drums = {kick: 'x.......x.......', clap: '........x.......', hat: 'x...x...x...x...', hat2: '................', perc: '................'};
  work.flavor = 'chip'; work.feel = Object.assign({}, work.feel, {time: 'double', swing: .05, filter: 1, level: .95, sidechain: .3}); work.progression = prog;
  work.drums = {kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'xoxoxoxoxoxoxoxo', hat2: '..x...x...x...x.', perc: 'x.x.x.x.x.x.x.x.'};   // perc = the hammer ticks
  GUILD_SRC = src; GUILD_SONG = {idle, working: work}; return GUILD_SONG; }
setInterval(musicTick, 100);

