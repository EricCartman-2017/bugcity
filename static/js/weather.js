// ================================================================ WEATHER + REAL DAYLIGHT (loaded after skydeck.js, before the room files)
// Data: GET /api/weather (engine: wx_* in server.py; approx. location from the Mac's public IP, Open-Meteo for the weather). Polled once a minute here.
// The sky follows the REAL sun (sunrise/sunset of the current location): wxSun() is the one place every file asks "is it dark?" (hbSky, isNight, skdNight).
// Weather visuals: wxGround (city, under the bugs: puddles + snow), wxCityLow (tint, sky band, stars, sun/moon, clouds), wxCityHigh (fog, rain, snow, leaves, sign),
// wxPane (inside windows), wxFlash (lightning, every view). Ambient rain/wind/thunder go through the SFX bus (so the mixer sliders + mute apply).
const WXS = {ok: false, name: '', temp: null, code: 0, kind: 'clear', rain: 0, snow: 0, fog: 0, storm: 0, cloud: 0, wind: 0, mph: 0, sr: 6.5, ss: 18.5, off: null, heavy: false, sunny: false, dark: 0,
  ship: (performance.now() / 1000 % 75) / 75, snowAcc: 0, wet: 0, windowFrost: 0, rainReflect: 0, bolt: 0, nextBolt: 0, thunderAt: 0, rainP: [], snowP: [], leafP: [], clouds: null, stars: null, puddles: null, pk: '', first: true, ambAt: 0, fetchAt: 0};
const WXC = {at: 0, o: null};
const wxClamp = (v, a, b) => Math.min(b, Math.max(a, v));
function wxMix(a, b, f){ const A = hexrgb(a), B = hexrgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * f).toString(16).padStart(2, '0')).join(''); }
const wxRainCols = Array.from({length: 9}, (_, i) => rgba('#5ad8ff', .12 + i * .06)), wxFogCols = Array.from({length: 9}, (_, i) => rgba('#cfd6e6', i * .03));

// ---- data
async function pollWx(){ try { const r = await api('/api/weather'); if (r && r.loc) wxApply(r); } catch(e){} }
function wxApply(r){
  WXS.name = String(r.loc.name || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ,.\-]/g, '').trim();
  const w = r.wx; if (!w) return; const hm = s => { const m = /T(\d\d):(\d\d)/.exec(s || ''); return m ? +m[1] + m[2] / 60 : null; }, a = hm(w.sunrise), b = hm(w.sunset);
  WXS.ok = true; WXS.temp = w.temp; WXS.code = w.code | 0; WXS.mph = +w.wind || 0; WXS.cloudPct = +w.cloud || 0; WXS.precip = +w.precip || 0;
  if (a != null && b != null && b > a){ WXS.sr = a; WXS.ss = b; } WXS.off = typeof w.utc_offset === 'number' ? w.utc_offset : WXS.off; WXC.at = 0; wxClassify();
  if (WXS.first){ WXS.first = false; if (WXS.snow > 0) WXS.snowAcc = .3; if (WXS.rain > 0) WXS.wet = .5; } }
function wxClassify(){ const c = WXS.code; let rain = 0, snow = 0, fog = 0, storm = 0;
  if (c >= 51 && c <= 57) rain = .25 + (c - 51) * .03; else if (c >= 61 && c <= 67) rain = c <= 61 ? .45 : c <= 63 ? .7 : 1; else if (c >= 80 && c <= 82) rain = [.5, .75, 1][c - 80];
  else if (c >= 71 && c <= 77) snow = c === 71 ? .4 : c === 73 ? .65 : c === 75 ? .95 : .4; else if (c === 85 || c === 86) snow = c === 85 ? .55 : .9;
  else if (c === 45 || c === 48) fog = c === 45 ? .6 : .85; else if (c >= 95){ rain = c === 95 ? .75 : 1; storm = 1; }
  if (rain && WXS.precip > 2) rain = Math.min(1, rain + .15);
  let cl = wxClamp((WXS.cloudPct || 0) / 100, 0, 1); if (rain || snow || storm) cl = Math.max(cl, .75); if (fog) cl = Math.max(cl, .5);
  Object.assign(WXS, {rain, snow, fog, storm, cloud: cl, wind: wxClamp((WXS.mph - 10) / 22, 0, 1), heavy: rain >= .65 || snow >= .65 || !!storm});
  WXS.kind = storm ? 'storm' : rain ? 'rain' : snow ? 'snow' : fog ? 'fog' : cl > .55 ? 'cloud' : 'clear'; }

// ---- the real sun
function wxHour(){ if (WXS.off != null) return (((Date.now() / 3600000 + WXS.off / 3600) % 24) + 24) % 24; const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; }
function wxSun(){ const n = performance.now(); if (WXC.o && n - WXC.at < 400) return WXC.o; WXC.at = n;
  const h = wxHour(), sr = WXS.sr, ss = WXS.ss, len = Math.max(4, ss - sr); let dark;   // +-30 min of twilight around sunrise / sunset
  if (h < sr - .5) dark = 1; else if (h < sr + .5) dark = 1 - (h - sr + .5); else if (h < ss - .5) dark = 0; else if (h < ss + .5) dark = h - ss + .5; else dark = 1;
  const dawn = Math.max(0, 1 - Math.abs(h - sr) / 1), dusk = Math.max(0, 1 - Math.abs(h - ss) / 1.1), gold = wxClamp(1 - Math.abs(h - (ss - 1)) / .7, 0, 1), warm = Math.max(dawn, dusk), cl = WXS.cloud;
  let sc = wxMix(wxMix('#d98a6a', '#1a0f3a', dark), '#ff6a9a', warm * .5 * (1 - cl * .5)); sc = wxMix(sc, dark > .5 ? '#161c2e' : '#8a93a6', wxClamp(cl * .55 + WXS.fog * .3, 0, .8));
  const dayP = wxClamp((h - sr) / len, 0, 1), nightP = h >= ss ? (h - ss) / (24 - len) : (h + 24 - ss) / (24 - len), wm = warm > .25;
  return WXC.o = {h, sr, ss, dark, dawn, dusk, gold, warm, night: dark > .55, c: sc, tint: wm ? '#ff7a4c' : '#12062e', a: wm ? .14 * warm + .2 * dark : .42 * dark, dayP, nightP: wxClamp(nightP, 0, 1)}; }
const wxDark = () => wxSun().dark, wxNight = () => wxSun().night;
const wxLamp = () => wxClamp(.2 + .8 * wxSun().dark + .3 * WXS.cloud * (1 - wxSun().dark), 0, 1);   // street lamps + windows glow after sunset (a bit in gloomy weather)

// ---- per-frame state (all views)
function wxTick(t, dt){ const s = wxSun(); WXS.dark = s.dark;
  WXS.sunny = WXS.ok && WXS.code <= 1 && s.dark < .3 && WXS.cloud < .45 && (WXS.temp == null || (WXS.temp > 48 && WXS.temp < 96));
  WXS.wet = wxClamp(WXS.wet + (WXS.rain ? dt * WXS.rain / 40 : -dt / 300), 0, 1);
  WXS.rainReflect = wxClamp(WXS.rainReflect + ((WXS.rain > .03 ? 1 : 0) - WXS.rainReflect) * Math.min(1, dt / 2.5), 0, 1);
  WXS.snowAcc = wxClamp(WXS.snowAcc + (WXS.snow ? dt * WXS.snow / 150 : -dt / (WXS.temp != null && WXS.temp > 38 ? 120 : 400)), 0, 1);
  const frostWant = s.night && WXS.ok && ((WXS.temp != null && WXS.temp <= 40) || WXS.snow > .05) ? 1 : 0;
  WXS.windowFrost = wxClamp(WXS.windowFrost + (frostWant > WXS.windowFrost ? dt / 150 : -dt / 90), 0, 1);
  if (WXS.storm){ if (!WXS.nextBolt) WXS.nextBolt = t + 3 + Math.random() * 6;
    if (t > WXS.nextBolt){ WXS.bolt = 1; WXS.boltX = Math.random(); WXS.reAt = t + .12 + Math.random() * .1; WXS.nextBolt = t + 6 + Math.random() * 12; WXS.thunderAt = t + .4 + Math.random() * 1.8; }
    if (WXS.reAt && t > WXS.reAt){ WXS.reAt = 0; WXS.bolt = Math.max(WXS.bolt, .8); } } else WXS.nextBolt = 0;
  if (WXS.thunderAt && t > WXS.thunderAt){ WXS.thunderAt = 0; wxThunder(); }
  WXS.bolt = Math.max(0, WXS.bolt - dt * 3.5);
  try { wxRnTick(t, dt); } catch(e){}
  if (t - WXS.ambAt > .25){ WXS.ambAt = t; wxAmbient(); }
  if (Date.now() - WXS.fetchAt > (WXS.ok && WXS.temp != null ? 60000 : 8000)){   // retry fast while there is no reading (e.g. right after an engine restart)
    WXS.fetchAt = Date.now(); pollWx(); } }

// ---- ambient sound (rain hiss, wind, thunder) on the SFX bus, quiet; indoors it is muffled
const WXA = {ok: false};
function wxAmbient(){ const c = SND.ctx; if (!c || !SND.nb || !SND.sfx || c.state !== 'running') return;
  if (!WXA.ok){ WXA.ok = true; const src = () => { const s = c.createBufferSource(); s.buffer = SND.nb; s.loop = true; s.playbackRate.value = .9 + Math.random() * .2; return s; };
    const mk = (type, f, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, gn = v => { const g = c.createGain(); g.gain.value = v; return g; };
    WXA.rainLp = mk('lowpass', 6500, .5); WXA.rainG = gn(0); const rh = mk('highpass', 1100, .6), rs = src(); rs.connect(rh); rh.connect(WXA.rainLp); WXA.rainLp.connect(WXA.rainG); WXA.rainG.connect(SND.sfx); rs.start();
    WXA.windBp = mk('bandpass', 420, .9); WXA.windG = gn(0); const wm = gn(.6), lfo = c.createOscillator(), ld = gn(.4), ws = src(); lfo.frequency.value = .17; lfo.connect(ld); ld.connect(wm.gain);
    ws.connect(WXA.windBp); WXA.windBp.connect(wm); wm.connect(WXA.windG); WXA.windG.connect(SND.sfx); ws.start(); lfo.start(); }
  const now = c.currentTime, inn = VIEW === 'city' ? 1 : .45, on = 0;   // weather wind / rain hiss ambience turned off (the owner: no blowing noise)
  WXA.rainG.gain.setTargetAtTime(on * inn * WXS.rain * .4 + on * inn * WXS.snow * .02, now, .8); WXA.rainLp.frequency.setTargetAtTime(VIEW === 'city' ? 6500 : 2600, now, .5);
  WXA.windG.gain.setTargetAtTime(on * inn * (WXS.wind * .55 + WXS.storm * .12 + WXS.snow * .05), now, 1.2); WXA.windBp.frequency.setTargetAtTime(300 + WXS.wind * 500, now, 1); }
function wxThunder(){ const c = SND.ctx; if (!c || !SND.mode || !SND.nb || !SND.sfx || c.state !== 'running') return; const t0 = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), k = VIEW === 'city' ? 1 : .6;
  s.buffer = SND.nb; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(500, t0); f.frequency.exponentialRampToValueAtTime(60, t0 + 2.8);
  g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(.6 * k, t0 + .06); g.gain.setTargetAtTime(.0001, t0 + .2, .8); for (let i = 1; i < 5; i++) g.gain.linearRampToValueAtTime((.15 + Math.random() * .25) * k, t0 + .35 * i);   // the rolling rumble
  g.gain.setTargetAtTime(.0001, t0 + 1.7, .6); s.connect(f); f.connect(g); g.connect(SND.sfx); s.start(t0); s.stop(t0 + 4); }

// ---- city: ground effects UNDER the bugs (called at the start of drawCity)
function wxPuddleSet(){ const key = G.W + 'x' + G.H; if (WXS.pk === key && WXS.puddles) return WXS.puddles; WXS.pk = key; const r = rng(31), out = [], ys = ((G.roads && G.roads.hs) || []).map(y => y + 6); if (G.plazaY) ys.push(G.plazaY + 7, G.plazaY + 17);
  for (const y of ys) for (let i = 0; i < 4; i++) out.push({x: 8 + Math.floor(r() * (G.W - 16)), y, w: 5 + Math.floor(r() * 5), ph: r() * 6});
  return WXS.puddles = out; }
function wxGround(c, t){ cyUnder(c, t, 1 / 60); if (WXS.wet > .05 && VIEW === 'city'){ const a = WXS.wet * .42;
    for (const p of wxPuddleSet()){ const col = rgba('#2bd0ff', a); px(c, p.x - p.w / 2 + 1, p.y, p.w - 2, 1, col); px(c, p.x - p.w / 2, p.y + 1, p.w, 1, col); px(c, p.x - p.w / 2 + 1, p.y + 2, p.w - 2, 1, col); px(c, p.x - p.w / 2 + 2, p.y + 1, 1, 1, rgba('#e8f4ff', a * .8));
      if (WXS.rain > .2 && Math.floor(t * 3 + p.ph) % 3 === 0){ const k = Math.floor((t * 3 + p.ph) % 1 * 3), w2 = 2 + k * 2; px(c, p.x - w2 / 2, p.y + 1, 1, 1, rgba('#e8f4ff', a)); px(c, p.x + w2 / 2, p.y + 1, 1, 1, rgba('#e8f4ff', a)); } } }
  try { if (WXS.wet > .05 && wxRnOn()) wxRnPuddles(c, t); } catch(e){}
  const A = WXS.snowAcc; if (A > .03 && VIEW === 'city' && G.blds){ const hh = Math.max(1, Math.round(A * 3));
    for (const B of G.blds){ px(c, B.bx, B.by - 1, B.bw, hh, '#f2f6ff'); px(c, B.bx + 1, B.by - 1 - Math.round(A), B.bw - 2, 1, '#ffffff'); px(c, B.bx, B.by - 1 + hh, B.bw, 1, 'rgba(160,185,230,.5)'); for (let x = B.bx + 2; x < B.bx + B.bw - 2; x += 9) px(c, x, B.by - 2 - hh + 1, 3, 1, '#ffffff'); }
    px(c, 0, G.plazaY + 1, G.W, G.H - G.plazaY, rgba('#ffffff', .16 * A)); const h = G.hub; if (h) px(c, h.x + 1, h.y + 1, h.w - 2, h.h - 2, rgba('#ffffff', .3 * A)); } }

// ---- city: tint + sky band + stars + sun/moon + clouds (over the city, under the airship)
function wxStarSet(){ if (WXS.stars) return WXS.stars; const r = rng(77); return WXS.stars = Array.from({length: 90}, () => ({x: r(), y: r(), p: r() * 9, b: r() < .2})); }
function wxCityLow(c, t, dt){ const s = wxSun(), W = G.W, H = G.H, n = 12;
  if (s.dark > .01 || s.a > .01) px(c, 0, HDR, W, H - HDR, rgba(s.tint, wxClamp(s.a * .75, 0, .5)));   // the whole city dims after sunset / warms at dawn+dusk
  if (!s.night && s.dark < .01 && WXS.cloud > .5) px(c, 0, HDR, W, H - HDR, rgba('#4a5268', .1 * WXS.cloud * (WXS.storm ? 2 : 1)));
  const A = s.night ? .5 : s.warm > .25 ? .4 : .26;   // sky band along the top: real sky colour fading downwards in steps
  for (let i = 0; i < n; i++) px(c, 0, HDR + i * 5, W, 5, rgba(s.c, A * Math.pow(1 - i / n, 1.4)));
  const vis = s.dark * (1 - wxClamp(WXS.cloud * 1.15 + WXS.fog * .5, 0, 1));
  if (vis > .05){ for (const st of wxStarSet()){ const a = vis * (.35 + .65 * Math.max(0, Math.sin(t * 1.6 + st.p))); if (a < .08) continue; const x = st.x * W, y = HDR + 2 + st.y * 52; px(c, x, y, 1, 1, rgba('#e8ecff', a));
      if (st.b && a > .6){ px(c, x - 1, y, 1, 1, rgba('#e8ecff', a * .5)); px(c, x + 1, y, 1, 1, rgba('#e8ecff', a * .5)); px(c, x, y - 1, 1, 1, rgba('#e8ecff', a * .5)); px(c, x, y + 1, 1, 1, rgba('#e8ecff', a * .5)); } } }
  const fade = 1 - wxClamp((WXS.cloud - .55) * 2.2, 0, 1);   // sun / moon ride an arc along the sky band; heavy cloud hides them
  if (s.dark < .9 && fade > .05){ const x = W * (.07 + .86 * s.dayP), y = HDR + 36 - 27 * Math.sin(Math.PI * s.dayP), col = s.warm > .3 ? '#ff9a4a' : '#ffe27a', e = Math.max(s.dawn, s.dusk) * (1 - s.dark);
    c.globalAlpha = fade * (1 - s.dark); disc(c, x, y, 3 + (e > .4 ? 1 : 0), col); px(c, x - 1, y - 2, 2, 1, '#fff6c8'); c.globalAlpha = 1; glowAt(c, x, y, 16 + e * 10, col, .3 * fade * (1 - s.dark)); }
  if (s.dark > .15 && fade > .05){ const x = W * (.07 + .86 * s.nightP), y = HDR + 36 - 27 * Math.sin(Math.PI * s.nightP);
    c.globalAlpha = fade * s.dark; disc(c, x, y, 3, '#f4ecd8'); disc(c, x + 2, y - 1, 3, wxMix('#0b1230', s.c, .5)); px(c, x - 3, y + 1, 1, 1, '#c9c0a8'); c.globalAlpha = 1; glowAt(c, x, y, 14, '#bcd0ff', .18 * fade * s.dark); }
  wxClouds(c, t, dt, s); }
function wxClouds(c, t, dt, s){ const W = G.W; if (!WXS.clouds){ const r = rng(5); WXS.clouds = Array.from({length: 9}, () => ({x: r() * 400, y: 4 + r() * 48, w: 20 + Math.floor(r() * 26), v: 2.5 + r() * 4})); }
  const n = Math.round(1 + WXS.cloud * 8), dark = WXS.storm || WXS.rain > .5 || WXS.snow > .6, col = s.night ? '#2a3350' : dark ? '#4a5262' : '#f4f8ff', al = s.night ? .34 : dark ? .38 : .26, sp = 1 + WXS.wind * 2.5;
  for (let i = 0; i < n; i++){ const k = WXS.clouds[i], x = Math.round((k.x + t * k.v * sp) % (W + k.w * 2) - k.w), y = HDR + k.y, w = k.w, a = rgba(col, al * (.5 + .5 * Math.min(1, WXS.cloud + .3))), b = rgba(shade(col, s.night ? .15 : -.3), al * .8);
    px(c, x + 5, y, w - 10, 2, a); px(c, x + 2, y + 2, w - 4, 2, a); px(c, x, y + 4, w, 2, a); px(c, x + 3, y + 6, w - 6, 1, b); } }

// ---- city: weather in front (fog, rain, snow, leaves, lightning, sign) - called after the airship
function wxCityHigh(c, t, dt){ const W = G.W, H = G.H, s = wxSun();
  const fg = Math.max(WXS.fog, WXS.rain * .22, WXS.snow * .18); if (fg > .03){ for (let L = 0; L < 3; L++){ const yb = HDR + 26 + L * ((H - HDR - 50) / 3), dir = L % 2 ? -1 : 1;
      for (let x = 0; x < W; x += 4){ const v = Math.sin(x * .045 + t * (.25 + L * .1) * dir + L * 2) * .5 + .5, q = Math.round(fg * v * 8 * (1.1 - L * .1)); if (q > 0) px(c, x, yb + Math.sin(x * .02 + t * .3 + L) * 4, 4, 14 + L * 5, wxFogCols[Math.min(8, q)]); } } }
  if (WXS.rain > .02) wxRainDraw(c, t, dt, W, H); if (WXS.snow > .02) wxSnowDraw(c, t, dt, W, H); if (WXS.wind > .25) wxLeaves(c, t, dt, W, H);
  wxTrees(c, t); cyFx(c, t); wxWindowFrost(c); wxRainReflections(c, t); try { wxRnDraw(c, t); } catch(e){} try { wxRainAnts(c, t); } catch(e){} try { wxFrost(c, t); } catch(e){} try { wxGlowfly(c, t); } catch(e){} try { wxMoths(c, t); } catch(e){} try { wxLampMoths(c, t); } catch(e){} try { wxShootStar(c, t); } catch(e){} try { wxRoofBugs(c, t); } catch(e){} try { wxWinterLanternBugs(c, t); } catch(e){} try { wxPlazaWinterBugs(c, t); } catch(e){} try { wxChromeSpot(c, t); } catch(e){} try { wxNoodle(c, t); } catch(e){} }   // (the old weather card is gone: the weather lives on the city megascreens)
function wxWindowFrost(c){ if (typeof G === 'undefined' || !G || typeof WXS === 'undefined' || !WXS) return; const a = WXS.windowFrost; if (VIEW !== 'city' || !(a >= .02) || !G.blds || !G.blds.length || document.hidden) return;
  c.save();
  for (let i = 0; i < G.blds.length; i++){ const B = G.blds[i]; if ((i * 7 + 3) % 4 === 0 || !B.bw) continue;
    const x = Math.round(B.bx + B.bw * ((i % 2) ? .72 : .28)), y = Math.round(B.by + 13 + (i % 3) * 5), f = a * (.45 + (i % 3) * .08);
    // Thin icy crescents hug a few facade portholes; the upper nameplate area stays clear.
    c.globalAlpha = f * .55; px(c, x - 2, y - 1, 1, 2, '#d8efff'); px(c, x + 2, y - 1, 1, 2, '#d8efff');
    c.globalAlpha = f * .3; px(c, x - 1, y - 2, 1, 1, '#f2f8ff'); px(c, x + 1, y + 1, 1, 1, '#f2f8ff');
  }
  c.restore(); }
function wxRainReflections(c, t){ const a = WXS.rainReflect; if (VIEW !== 'city' || a < .01 || !G.blds || !G.blds.length || document.hidden) return;
  c.save();
  for (let i = 0; i < G.blds.length; i++){ const B = G.blds[i]; if (i % 4 !== 1 || !B.bw) continue;
    const x = Math.round(B.bx + B.bw * .5) + Math.round(Math.sin(t * .42 + i) * 1), y = Math.round(B.by + 13 + (i % 3) * 5);
    // A low-contrast glint stays within the facade window, clear of the nameplate above.
    c.globalAlpha = a * .16; px(c, x - 1, y, 3, 1, '#b9dfff');
    c.globalAlpha = a * .1; px(c, x, y + 1, 1, 1, '#e3f2ff');
  }
  c.restore(); }
function wxRainDraw(c, t, dt, W, H){ const want = Math.min(260, Math.floor(W * H / 1500 * WXS.rain)), P = WXS.rainP, slant = 6 + WXS.wind * 34;
  while (P.length < want) P.push({x: Math.random() * (W + 40), y: HDR + Math.random() * (H - HDR), v: 120 + Math.random() * 50, gy: HDR + 10 + Math.random() * (H - HDR - 12), sp: 0});
  if (P.length > want) P.length = want;
  for (const d of P){ if (d.sp > 0){ d.sp -= dt; const a = d.sp > .1 ? 1 : .5; c.globalAlpha = a; px(c, d.x - 1, d.y, 1, 1, '#cfe6ff'); px(c, d.x + 1, d.y, 1, 1, '#cfe6ff'); if (d.sp > .12) px(c, d.x, d.y - 1, 1, 1, '#e8f4ff'); c.globalAlpha = 1; if (d.sp <= 0){ d.x = Math.random() * (W + 40); d.y = HDR - Math.random() * 30; d.gy = HDR + 10 + Math.random() * (H - HDR - 12); } continue; }
    d.y += d.v * dt; d.x += slant * dt; if (d.y >= d.gy){ d.sp = .22; d.y = d.gy; continue; }
    px(c, d.x, d.y, 1, 2, wxRainCols[5]); px(c, d.x - (slant > 14 ? 1 : 0), d.y - 1, 1, 1, wxRainCols[3]); } }
function wxSnowDraw(c, t, dt, W, H){ const want = Math.min(200, Math.floor(W * H / 1100 * WXS.snow)), P = WXS.snowP;
  while (P.length < want) P.push({x: Math.random() * W, y: HDR + Math.random() * (H - HDR), v: 12 + Math.random() * 14, ph: Math.random() * 6, big: Math.random() < .25});
  if (P.length > want) P.length = want;
  for (const d of P){ d.y += d.v * dt; d.x += (Math.sin(t * 1.3 + d.ph) * 6 + WXS.wind * 22) * dt; if (d.y > H){ d.y = HDR - 2; d.x = Math.random() * W; } if (d.x > W + 4) d.x = -3;
    px(c, d.x, d.y, d.big ? 2 : 1, d.big ? 2 : 1, d.big ? '#ffffff' : '#dfe9ff'); } }
function wxLeaves(c, t, dt, W, H){ const want = Math.floor(3 + WXS.wind * 9), P = WXS.leafP, cols = ['#6a8a3a', '#c98a3a', '#a65a2a', '#e8dcc0', '#f4ecd8'];
  while (P.length < want) P.push({x: -5 - Math.random() * W, y: HDR + 10 + Math.random() * (H - HDR - 20), v: 40 + Math.random() * 40, ph: Math.random() * 6, col: cols[P.length % cols.length], paper: P.length % 4 === 3});
  if (P.length > want) P.length = want;
  for (const d of P){ d.x += d.v * (.6 + WXS.wind) * dt; d.y += Math.sin(t * 3 + d.ph) * 14 * dt; if (d.x > W + 6){ d.x = -6; d.y = HDR + 10 + Math.random() * (H - HDR - 20); }
    if (d.paper){ const f = Math.floor(t * 6 + d.ph) % 2; px(c, d.x, d.y, f ? 3 : 2, f ? 2 : 3, d.col); } else { px(c, d.x, d.y, 2, 1, d.col); if (Math.floor(t * 5 + d.ph) % 2) px(c, d.x + 1, d.y + 1, 1, 1, d.col); } } }
function wxTrees(c, t){ if (WXS.wind < .15 || !G.blds) return; const sw = Math.round(Math.sin(t * (2 + WXS.wind * 2)) * (1 + WXS.wind * 1.5)), tops = [];   // wind: treetops shimmer + sway
  for (const B of G.blds) if (B.bx - B.lx >= 14) tops.push([B.lx + 8, B.base - 10], [B.lx + B.lw - 8, B.base - 10]); const h = G.hub; if (h) tops.push([h.x + 11, h.y + 6], [h.x + h.w - 11, h.y + 6]);
  for (const [x, y] of tops){ px(c, x - 5 + sw, y - 1, 2, 1, '#4a6a3a'); px(c, x + 4 + sw, y + 1, 2, 1, '#4a6a3a'); px(c, x - 2 + sw, y - 4, 3, 1, '#4a6a3a'); px(c, x + 4 - sw, y - 3, 1, 1, '#2e4a2e'); px(c, x - 5 - sw, y + 2, 1, 1, '#2e4a2e'); } }

// ---- lightning: white flash over any view + a jagged bolt in the city
function wxFlash(c){ if (WXS.bolt <= .02) return; c.globalAlpha = Math.min(.55, WXS.bolt * .5); px(c, 0, HDR, G.W, G.H - HDR, '#e8f0ff'); c.globalAlpha = 1;
  if (VIEW === 'city' && WXS.bolt > .45){ let x = Math.round((.1 + WXS.boltX * .8) * G.W), y = HDR; const r = rng(Math.floor(WXS.boltX * 9999)), end = HDR + 60 + r() * (G.H - HDR - 90);
    while (y < end){ const nx = x + Math.round((r() - .5) * 9), ny = y + 4 + Math.floor(r() * 5); line(c, x, y, nx, ny, '#fff7c0'); line(c, x + 1, y, nx + 1, ny, 'rgba(255,247,192,.5)'); x = nx; y = ny; } } }

// ---- inside windows: rain streaks, snow, fog, clouds, lightning (call inside the pane's clip). p = {x, y, w, h}
function wxPane(c, p, t, i){ const s = wxSun();
  if (WXS.cloud > .35){ const k = Math.round(2 + WXS.cloud * 3), col = s.night ? 'rgba(40,50,80,.55)' : WXS.rain || WXS.storm ? 'rgba(80,90,110,.6)' : 'rgba(244,248,255,.5)';
    for (let q = 0; q < Math.min(3, Math.ceil(WXS.cloud * 3)); q++){ const x = Math.round((q * 19 + i * 7 + t * (3 + q + WXS.wind * 6)) % (p.w + 16) - 8); px(c, p.x + x, p.y + 2 + q * 4, k + 6, 2, col); px(c, p.x + x + 2, p.y + 4 + q * 4, k + 2, 1, col); } }
  if (WXS.rain > .03){ const n = Math.ceil(p.w * WXS.rain / 3.5); for (let k = 0; k < n; k++){ const x = (k * 7 + i * 3) % p.w, y = (t * (70 + (k % 3) * 18) + k * 13) % (p.h + 3) - 3; px(c, p.x + x + Math.floor(y * WXS.wind * .2), p.y + y, 1, 2, wxRainCols[5]); } }
  if (WXS.snow > .03){ const n = Math.ceil(p.w * WXS.snow / 3); for (let k = 0; k < n; k++){ const y = (t * (10 + (k % 3) * 5) + k * 11) % p.h, x = (k * 9 + i * 5 + Math.sin(t + k) * 2 + p.w) % p.w; px(c, p.x + x, p.y + y, 1, 1, '#ffffff'); } if (WXS.snowAcc > .1) px(c, p.x, p.y + p.h - Math.ceil(WXS.snowAcc * 2), p.w, Math.ceil(WXS.snowAcc * 2), '#f2f6ff'); }
  if (WXS.fog > .03) px(c, p.x, p.y, p.w, p.h, rgba('#cfd6e6', WXS.fog * .35));
  if (WXS.bolt > .1) px(c, p.x, p.y, p.w, p.h, rgba('#ffffff', Math.min(.8, WXS.bolt * .8))); }

// ---- the weather sign (icon, temp in F, city name): a wooden plaque on the plaza, or text in the header when the plaza is full
function wxIcon(c, x, y, kind, night){ const cloud = col => { px(c, x + 2, y + 1, 5, 1, col); px(c, x + 1, y + 2, 7, 2, col); px(c, x, y + 3, 9, 1, col); px(c, x + 1, y + 4, 7, 1, shade(col, -.2)); };
  if (kind === 'clear'){ if (night){ disc(c, x + 4, y + 3, 3, '#f4ecd8'); disc(c, x + 6, y + 2, 2, '#4a3524'); } else { disc(c, x + 4, y + 3, 2, '#ffd166'); for (const [a, b] of [[4, 0], [4, 6], [0, 3], [8, 3], [1, 0], [7, 0], [1, 6], [7, 6]]) px(c, x + a, y + b, 1, 1, '#ffb627'); } }
  else if (kind === 'cloud') cloud('#d8dcea'); else if (kind === 'fog'){ for (let k = 0; k < 4; k++) px(c, x + (k % 2), y + k * 2, 8 - (k % 2), 1, '#b8bfd0'); }
  else if (kind === 'rain'){ cloud('#9aa4bc'); for (const a of [1, 4, 7]) px(c, x + a, y + 5 + (Math.floor(performance.now() / 200 + a) % 2), 1, 2, '#6ab0ff'); }
  else if (kind === 'snow'){ cloud('#c8d0e0'); for (const a of [1, 4, 7]) px(c, x + a, y + 5 + (Math.floor(performance.now() / 300 + a) % 2), 1, 1, '#ffffff'); }
  else { cloud('#6a7088'); px(c, x + 4, y + 4, 2, 1, '#ffd166'); px(c, x + 3, y + 5, 2, 1, '#ffd166'); px(c, x + 4, y + 6, 1, 1, '#ffd166'); } }
function wxSign(c, t){ if (!WXS.ok || VIEW !== 'city' || !G.hub) return; const tmp = (WXS.temp == null ? '--' : Math.round(WXS.temp)) + 'F', night = wxNight(), h = G.hub, W = G.W, H = G.H;
  const nm = WXS.name ? fit(WXS.name, 84) : '', w = Math.max(tw(tmp) + 18, tw(nm) + 8), sh = nm ? 19 : 12, x = W - w - 4, y = (G.tick ? G.tick.y - 3 : H - 5) - sh;   // sit above the news strip, never on it
  if (x > h.x + h.w + 6 && W > 330){ box(c, x, y, w, sh, '#5a4030'); wxIcon(c, x + 3, y + 3, WXS.kind, night); text(c, tmp, x + 15, y + 3, '#ffe9a8'); if (nm) text(c, nm, x + Math.floor(w / 2), y + 12, '#e8dcc0', 'center'); }
  else { const hx = 6 + tw('IRONHAVEN') + 10; const room = (G.powerL || W - 150) - 8 - (hx + 12); let lbl = tmp + (nm ? ' ' + nm : ''); if (tw(lbl) > room) lbl = tmp; if (tw(lbl) <= room){ wxIcon(c, hx, 2, WXS.kind, night); text(c, lbl, hx + 12, 4, '#c9bfd8'); } } }
// ---- rainy-night city mood (visual only): neon puddle reflections, leaf umbrellas, awning bugs, rooftop lightning + a waving bug. Cheap + guarded.
const WXRN = {bugs: [], blds: null, nextFl: 0, fl: 0, flAt: 0, wave: null};
function wxRnOn(){ return typeof WXS !== 'undefined' && (WXS.rain > .12 || WXS.wet > .12) && typeof wxNight === 'function' && wxNight() && VIEW === 'city' && !!G.blds && !document.hidden; }
function wxRnNeon(B){ try { return typeof cyNeon === 'function' ? cyNeon(B) : '#00e5ff'; } catch(e){ return '#00e5ff'; } }
function wxRnPuddles(c, t){   // reflect the nearest building sign: blurred, vertically flipped colour streaks + a small ripple ring
  const P = wxPuddleSet(); if (!P || !G.blds || !G.blds.length) return; const a = Math.min(.55, WXS.wet * .6 + .15), n = Math.min(24, P.length);
  for (let i = 0; i < n; i++){ const p = P[i];
    if (p.rb !== G.blds){ let best = null, bd = 1e9; for (const B of G.blds){ const d = Math.abs(p.x - (B.lx + B.lw / 2)) + (B.ly > p.y ? 80 : 0); if (d < bd){ bd = d; best = B; } } p.rb = G.blds; p.rn = best ? wxRnNeon(best) : '#00e5ff'; }
    const x0 = Math.round(p.x - p.w / 2) + 1, w = p.w - 2, col = p.rn;
    for (let k = 0; k < w; k++){ const f = (k + Math.floor(p.ph * 3)) % 3, len = f === 0 ? 3 : f === 1 ? 2 : 1, sh = .6 + .4 * Math.sin(t * 3 + k + p.ph);   // flipped, shimmering streaks
      px(c, x0 + k, p.y, 1, len, rgba(col, a * .7 * sh)); if (f === 0) px(c, x0 + k, p.y + 3, 1, 1, rgba(col, a * .3 * sh)); }
    const ph = (t * .8 + p.ph) % 2.4; if (ph < 1){ const r = Math.floor(ph * 3) + 1, rc = rgba('#e8f4ff', a * (1 - ph) * .9), cx = Math.round(p.x + Math.sin(p.ph * 9) * p.w * .2), cy = p.y + 1;   // tiny ripple ring
      px(c, cx - r, cy, 1, 1, rc); px(c, cx + r, cy, 1, 1, rc); if (r > 1){ px(c, cx - r + 1, cy - 1, r * 2 - 1, 1, rgba('#e8f4ff', a * (1 - ph) * .4)); } } } }
function wxRnTick(t, dt){
  if (!wxRnOn()){ WXRN.fl = 0; WXRN.wave = null; if (WXRN.bugs.length) WXRN.bugs.length = 0; return; }
  const bl = G.blds; if (WXRN.blds !== bl){ WXRN.blds = bl; WXRN.bugs = []; WXRN.wave = null; }
  const scene = WXS.rain > .12 && t % 100 > 72 && t % 100 < 90, want = scene ? Math.min(3, Math.max(2, Math.floor(bl.length * .3))) : 0;
  if (WXRN.bugs.length > 3) WXRN.bugs.length = 3;   // hard cap, whatever happens
  while (scene && WXRN.bugs.length < want && WXRN.bugs.length < 3 && bl.length > 1){ const i = (Math.floor(t / 100) + WXRN.bugs.length * 3) % Math.min(bl.length, 10), B = bl[i]; WXRN.bugs.push({x: B.door.x, y: B.base - 5, to: i, st: 'gather', u: false, col: ['#ffd166', '#7cf0a0', '#ff9ab0'][WXRN.bugs.length % 3], ph: Math.random() * 6}); }
  for (const b of WXRN.bugs){ const T = bl[b.to]; if (!T){ b.to = 0; continue; }
    if (!scene && b.st !== 'leave') b.st = 'leave';
    if (b.st === 'leave'){ const dx = T.door.x - b.x, dy = T.base + 3 - b.y; if (Math.abs(dx) < 1.5 && Math.abs(dy) < 1.5) b.gone = true; else { b.x += Math.sign(dx) * 24 * dt; b.y += Math.sign(dy) * 24 * dt; } }
    else { const side = WXRN.bugs.indexOf(b) % 2 ? 1 : -1, tx = T.door.x + side * 3; b.x += (tx - b.x) * Math.min(1, dt * 2); b.y += (T.base - 5 - b.y) * Math.min(1, dt * 2); } }
  WXRN.bugs = WXRN.bugs.filter(b => !b.gone);
  if (!WXRN.nextFl) WXRN.nextFl = t + 6 + Math.random() * 10;
  if (t > WXRN.nextFl){ WXRN.nextFl = t + 14 + Math.random() * 18; WXRN.fl = 1; WXRN.flAt = t; const B = bl[Math.floor(Math.random() * bl.length)]; if (B) WXRN.wave = {B, x: B.bx + 4 + Math.floor(Math.random() * Math.max(1, B.bw - 8)), until: t + 2.6}; }
  WXRN.fl = Math.max(0, WXRN.fl - dt * 3); if (WXRN.wave && t > WXRN.wave.until) WXRN.wave = null; }
function wxRnDraw(c, t){
  if (!wxRnOn()) return; const bl = G.blds;
  for (const B of bl.slice(0, 10)){ const x = B.door.x - 6, y = B.base - 10, col = wxRnNeon(B); px(c, x, y, 13, 1, INK); for (let k = 0; k < 6; k++) px(c, x + 1 + k * 2, y + 1, 1, 2, k % 2 ? '#e8e0d0' : col); px(c, x + 1, y + 1, 11, 1, rgba(col, .9)); px(c, x, y + 3, 13, 1, INK); }   // door awnings
  for (const b of WXRN.bugs){ const x = Math.round(b.x), y = Math.round(b.y), step = b.st === 'leave' ? Math.floor(t * 7 + b.ph) & 1 : 0;
    px(c, x - 1, y - 4, 3, 3, INK); px(c, x, y - 3, 1, 2, b.col); px(c, x - 1, y - 5, 3, 1, INK); px(c, x - 2, y - 1 + step, 1, 1, INK); px(c, x + 2, y - 2 - step, 1, 1, INK);   // tiny street bug
    if (b.u && b.st === 'leave') wxRnLeaf(c, x, y - 4); }
  if (WXRN.fl > .02){ c.globalAlpha = Math.min(.28, WXRN.fl * .28); px(c, 0, HDR, G.W, Math.max(0, (G.plazaY || G.H) - HDR), '#cfe0ff'); c.globalAlpha = 1;   // the skyline lights up
    for (const B of bl){ c.globalAlpha = Math.min(.9, WXRN.fl); px(c, B.bx, B.by, B.bw, 1, '#e8f0ff'); px(c, B.bx, B.by, 1, 4, '#e8f0ff'); px(c, B.bx + B.bw - 1, B.by, 1, 4, '#e8f0ff'); c.globalAlpha = 1; } }
  const w = WXRN.wave; if (w && w.B){ const x = w.x, y = w.B.by, up = Math.floor(t * 5) & 1;   // a small bug silhouette waving from a rooftop
    px(c, x - 1, y - 5, 3, 5, '#07050f'); px(c, x - 2, y - 4, 1, 2, '#07050f'); px(c, x - 1, y - 7, 1, 2, '#07050f'); px(c, x + 1, y - 7, 1, 2, '#07050f');
    px(c, x + 2, y - (up ? 7 : 5), 1, 3, '#07050f'); px(c, x + 3, y - (up ? 8 : 6), 1, 1, '#07050f'); if (WXRN.fl > .1) px(c, x - 2, y - 5, 1, 5, '#8aa0d0'); } }
function wxRainAnts(c, t){
  if (typeof WXS === 'undefined' || !WXS || typeof G === 'undefined' || !G || VIEW !== 'city' || !(WXS.rain > .12) || !G.blds || !G.blds.length || document.hidden) return;
  const B = G.blds[0]; if (!B || !B.door) return;
  const left = B.door.x - 6, y = B.base - 7, phase = ((t / 32) % 2 + 2) % 2, travel = phase < 1 ? phase : 2 - phase;
  const x = left + 2 + Math.round(travel * 5);   // slow, continuous walk along the existing door awning
  px(c, x, y, 3, 1, '#f2b84b'); px(c, x + 1, y + 1, 1, 1, '#dce8ed');   // small repair patch between the workers
  for (const ax of [x - 2, x + 3]){ px(c, ax, y, 2, 1, INK); px(c, ax, y + 1, 1, 1, '#d98a35'); px(c, ax + 1, y + 1, 1, 1, '#f2b84b'); px(c, ax, y - 1, 1, 1, INK); }
}
function wxRnLeaf(c, x, y){ px(c, x, y - 8, 1, 7, INK); px(c, x - 1, y - 11, 3, 1, INK); px(c, x - 3, y - 10, 7, 1, INK); px(c, x - 2, y - 11, 5, 1, '#7cc65a'); px(c, x - 2, y - 10, 5, 1, '#4fae4a'); px(c, x, y - 11, 1, 2, '#2f7a3a'); px(c, x - 3, y - 9, 7, 1, INK); px(c, x - 3, y - 9, 1, 1, '#3f8f3f'); }
function wxRnLeafBig(c, x, y, k){ const g = ['#4fae4a', '#7cc65a', '#3f8f3f'][k % 3]; px(c, x - 2, y - 19, 5, 1, INK); px(c, x - 4, y - 18, 9, 1, INK); px(c, x - 3, y - 18, 7, 1, g); px(c, x - 1, y - 18, 1, 1, '#2f7a3a'); px(c, x - 4, y - 17, 9, 1, shade(g, -.3)); px(c, x, y - 16, 1, 6, INK); px(c, x + 4, y - 17, 1, 1, INK); }
// walkers: about a third carry a tiny leaf umbrella in rain (colour umbrella in snow) and walk a bit faster; they hop puddles; umbrellas fold away when the rain stops and a few bugs shake off.
// State lives on each walker (w.um 0..1 open amount, w.shk, w.hop, w.spl), advanced from the frame draw calls: no timers. Everything null-guarded.
const WXU = {w: null};
function wxUmbWant(w){ return !!w && (WXS.rain > .12 || WXS.snow > .35) && Math.floor((w.seed || 0) * 10) % 3 === 0; }
function wxUmb(w){ try { if (!w) return false; const n = performance.now() / 1000, dt = w.umT ? Math.min(.25, Math.max(0, n - w.umT)) : 0; w.umT = n;
    if (dt > 0){ const want = wxUmbWant(w) ? 1 : 0, um = w.um || 0;
      w.um = want > um ? Math.min(1, um + dt * 4) : Math.max(0, um - dt * 3);
      if (w.um >= 1) w.umFull = true;
      if (w.um <= 0 && w.umFull){ w.umFull = false; if (Math.floor((w.seed || 0) * 10) % 2 === 0) w.shk = n + .9; } }   // umbrella closed: some bugs shake off
    WXU.w = w; return (w.um || 0) > 0 || (w.shk || 0) > n; } catch(e){ return false; } }
const wxHurry = w => WXS.rain > .12 ? (wxUmbWant(w) ? 1.25 : 1.1) : 1;
function wxUmbrella(c, x, y, k){ const w = WXU.w, n = performance.now() / 1000, um = w && w.um != null ? w.um : 1, rainy = WXS.rain > .12 || (w && (w.um || 0) > 0 && WXS.snow <= .35);
  if (w && um <= 0){ if ((w.shk || 0) > n){ const f = Math.floor(n * 14) & 1; c.globalAlpha = Math.min(1, (w.shk - n) * 3);   // shake-off: droplets flick off both sides
      px(c, x - 4 - f, y - 9, 1, 1, '#9fe8ff'); px(c, x + 4 + f, y - 9, 1, 1, '#9fe8ff'); px(c, x - 3 + f, y - 6, 1, 1, '#e8f4ff'); px(c, x + 3 - f, y - 12, 1, 1, '#e8f4ff'); c.globalAlpha = 1; } return; }
  if (rainy && um < 1){ const g = ['#4fae4a', '#7cc65a', '#3f8f3f'][k % 3];   // folding: narrower leaf, then a furled stick
    if (um > .5){ px(c, x - 1, y - 19, 3, 1, INK); px(c, x - 2, y - 18, 5, 1, INK); px(c, x - 1, y - 18, 3, 1, g); px(c, x - 2, y - 17, 5, 1, shade(g, -.3)); px(c, x, y - 16, 1, 6, INK); }
    else { px(c, x - 1, y - 17, 1, 5, INK); px(c, x - 2, y - 18, 1, 1, g); px(c, x - 1, y - 12, 1, 1, INK); } return; }
  if (rainy) return wxRnLeafBig(c, x, y, k);
  const col = ['#ff6b6b', '#ffd166', '#4fa3ff', '#7cf0a0', '#ff7be8'][k % 5]; px(c, x - 2, y - 19, 5, 1, INK); px(c, x - 4, y - 18, 9, 1, INK); px(c, x - 3, y - 18, 7, 1, col); px(c, x - 4, y - 17, 9, 1, shade(col, -.3)); px(c, x, y - 16, 1, 6, INK); }
// puddle hop: returns the dy for drawChar (negative = up) and draws the tiny landing splash; now and then, only on wet city streets
function wxHop(c, w, t){ try { if (!w || VIEW !== 'city') return 0; const n = performance.now() / 1000;
    if (w.spl){ const q = (n - w.spl.t0) / .4; if (q >= 1) w.spl = null; else { c.globalAlpha = 1 - q; const r = Math.floor(q * 4) + 1, u = Math.floor(q * 3); px(c, w.spl.x - r, w.spl.y, 1, 1, '#9fe8ff'); px(c, w.spl.x + r, w.spl.y, 1, 1, '#9fe8ff'); px(c, w.spl.x - 1, w.spl.y - 1 - u, 1, 1, '#e8f4ff'); px(c, w.spl.x + 1, w.spl.y - 1 - u, 1, 1, '#e8f4ff'); c.globalAlpha = 1; } }
    if (w.hop){ const p = (n - w.hop) / .4; if (p >= 1){ w.hop = 0; w.spl = {x: Math.round(w.x), y: Math.round(w.y), t0: n}; return 0; } return -Math.round(Math.sin(p * Math.PI) * 4); }
    if (WXS.wet < .25 || WXS.rain < .1 || !w.moving) return 0;
    if (!w.hopAt) w.hopAt = n + 3 + Math.random() * 10; if (n < w.hopAt) return 0; w.hopAt = n + 8 + Math.random() * 16;
    for (const p of wxPuddleSet() || []) if (Math.abs(p.x - w.x) < p.w / 2 + 3 && Math.abs(p.y - w.y) < 7){ w.hop = n; break; }
    return 0; } catch(e){ return 0; } }

// ---- Frost Lantern Festival (visual only, real date Dec 1 - Jan 2, city at night): <= 40 blinking neon lanterns on strings between rooftops + along the main street,
// a few pixel snowflakes that melt on puddles, and a few bugs that pause under the lanterns in clear/snowy weather. Layout: frostLayout() in city.js. No state, no timers: all from t.
const WX_FROST = ['#ff4fd8', '#2fe6ff', '#ffb627'], WX_FROST_BUGS = ['#ff7be8', '#7cf0ff', '#ffd166'];
function wxFrost(c, t){ if (VIEW !== 'city' || !G.blds || !G.blds.length || document.hidden || !frostOn()) return; const s = wxSun(); if (!s.night) return;
  const F = frostLayout(), fade = wxClamp((s.dark - .55) * 4, 0, 1); if (fade <= 0) return; c.save(); c.globalAlpha = fade;
  for (const p of F.posts) px(c, p[0], p[1], 1, p[2] - p[1], INK);
  for (const w of F.wires) for (let i = 0; i + 1 < w.length; i++) line(c, w[i][0], w[i][1], w[i + 1][0], w[i + 1][1], '#1a1426');
  for (const l of F.lights){ const col = WX_FROST[l.c], on = Math.floor(t * 2.2 + l.ph) % 4 !== 0, cc = on ? col : shade(col, -.55);   // blink
    if (on) px(c, l.x - 2, l.y - 1, 5, 5, rgba(col, .13));
    px(c, l.x, l.y - 1, 1, 1, INK); px(c, l.x - 1, l.y, 3, 3, INK); px(c, l.x, l.y + 1, 1, 1, on ? '#ffffff' : cc); px(c, l.x - 1, l.y, 1, 1, cc); px(c, l.x + 1, l.y, 1, 1, cc); px(c, l.x - 1, l.y + 2, 1, 1, cc); px(c, l.x + 1, l.y + 2, 1, 1, cc); }
  const pd = WXS.rain < .3 ? wxPuddleSet().slice(0, 8) : [];   // snowflakes fall onto puddles and melt into a little ripple
  pd.forEach((p, i) => { const T = 3, u = ((t + i * 1.9) % (T + .6)) / (T + .6), fall = T / (T + .6);
    if (u < fall){ const v = u / fall; px(c, p.x + Math.round(Math.sin(t * 1.3 + i * 2) * 2), p.y - 26 + Math.round(26 * v), 1, 1, i % 3 ? '#e8f4ff' : '#bcd8ff'); }
    else { const m = (u - fall) / (1 - fall), a = 1 - m; px(c, p.x - 1, p.y + 1, 3, 1, rgba('#9fe8ff', .6 * a)); px(c, p.x - 1 - Math.round(m * 2), p.y + 1, 1, 1, rgba('#e8f4ff', .5 * a)); px(c, p.x + 1 + Math.round(m * 2), p.y + 1, 1, 1, rgba('#e8f4ff', .5 * a)); } });
  // (the old-design lantern strollers were removed: only Hive bugs walk the street)
  c.restore(); }

// ---- Glowfly migration (visual only, clear nights in the city): 15-25 tiny yellow-green pixel fireflies drift in slow sine paths across the sky and between rooftops, each blinking softly.
// Once per night a bigger lantern-moth crosses the moon, leaving a faint fading glow trail. Nothing is drawn in rain / snow / daytime / hidden tab. Fireflies are all computed from t.
const WXGF = {start: -1, done: false};
const WXGF_COLS = ['#c8ff4a', '#e4ff7a', '#a8e83a'];
function wxGlowfly(c, t){ if (VIEW !== 'city' || !G.blds || document.hidden) return;
  const s = wxSun(); if (!s.night){ WXGF.start = -1; WXGF.done = false; return; }
  if (WXS.rain > .05 || WXS.snow > .05 || WXS.storm || WXS.fog > .6) return;
  const W = G.W, H = G.H, vis = wxClamp((s.dark - .55) * 4, 0, 1) * (1 - wxClamp((WXS.cloud - .4) * 1.6, 0, 1)); if (vis <= .02) return;
  const n = wxClamp(Math.round(W / 55), 15, 25), top = HDR + 8, span = Math.max(30, (H - HDR) * .5); c.save();
  for (let i = 0; i < n; i++){ const k = i * 1.618, sp = 1.6 + (i % 5) * .7, x = ((i * 97.3 + t * sp) % (W + 20)) - 10, y = top + ((i * 53.7) % span) + Math.sin(t * (.35 + (i % 4) * .12) + k) * (5 + i % 4 * 2) + Math.sin(t * .9 + k * 2) * 1.5;
    const b = Math.sin(t * (.8 + (i % 3) * .3) + k * 3), a = b > 0 ? b * b : 0; if (a < .06) continue; const col = WXGF_COLS[i % 3];
    c.globalAlpha = vis * a * .25; px(c, Math.round(x) - 1, Math.round(y) - 1, 3, 3, col); c.globalAlpha = vis * (.35 + .65 * a); px(c, Math.round(x), Math.round(y), 1, 1, a > .7 ? '#f6ffc0' : col); }
  if (!WXGF.done && WXGF.start < 0) WXGF.start = t + 8 + Math.random() * 40;   // the moth sets off a little after dusk (or after the tab is opened)
  const D = 45, p = (t - WXGF.start) / D;
  if (WXGF.start >= 0 && p >= 0 && p <= 1 && s.dark > .3){ const mx = W * (.07 + .86 * s.nightP), my = HDR + 36 - 27 * Math.sin(Math.PI * s.nightP), pos = q => ({x: mx - 45 + 90 * q, y: my + Math.sin(q * 9) * 5 - 2});
    for (let j = 9; j >= 1; j--){ const q = p - j * .012; if (q < 0) continue; const o = pos(q); c.globalAlpha = vis * .3 * (1 - j / 10); px(c, Math.round(o.x), Math.round(o.y), 2, 1, '#ffd98a'); if (j < 5) px(c, Math.round(o.x), Math.round(o.y) + 1, 1, 1, '#ffb050'); }
    const o = pos(p), x = Math.round(o.x), y = Math.round(o.y), f = Math.floor(t * 5) % 2, e = Math.min(1, p * 8, (1 - p) * 8);
    c.globalAlpha = vis * e; glowAt(c, x, y, 8, '#ffd98a', .22);
    c.globalAlpha = vis * e; px(c, x - 3, y - 2 + f, 7, 3, INK); px(c, x - 2, y - 1 + f, 2, 1, '#ffe9a8'); px(c, x + 1, y - 1 + f, 2, 1, '#ffe9a8'); px(c, x, y - 1, 1, 3, INK); px(c, x, y, 1, 1, '#ffb050'); px(c, x - 1, y + 1, 1, 1, '#ffd98a'); px(c, x + 1, y + 1, 1, 1, '#ffd98a'); }
  else if (WXGF.start >= 0 && p > 1){ WXGF.done = true; WXGF.start = -1; }
  c.restore(); }

// ---- Night moths (visual only, city at night): 1-3 tiny pixel moths circle each bright neon sign + megascreen in slow, jittery loops (max 30 in all),
// each casting a faint flickering glow on the wall. Rain hides them, lightning scatters them for ~1s, nothing is drawn zoomed far out. Click a moth: it drops a pixel dust sparkle.
const WXM = {key: null, list: [], pos: [], dust: [], scat: -9, lastBolt: 0};
function wxMothSrc(){ const out = [], F = G.cyF;   // bright things: megascreens first, then neon signs
  if (G.ms && G.ms.list) for (const s of G.ms.list) out.push({x: s.S.x, y: s.S.y, w: s.S.w, h: s.S.h, col: s.kind === 'news' ? '#ff9a4a' : s.kind === 'stocks' ? '#39ff88' : '#7ff3ff'});
  if (F && F.sign) for (const s of F.sign) out.push({x: s.x, y: s.y, w: s.str.length * 4, h: 5, col: s.n || '#ff2bd6'});
  return out; }
function wxMothBuild(){ const key = (G.sig || '') + '|' + (G.ms && G.ms.list ? G.ms.list.length : 0) + '|' + (G.cyF && G.cyF.sign ? G.cyF.sign.length : 0); if (WXM.key === key) return; WXM.key = key; WXM.list = [];
  const src = wxMothSrc(); let left = 30;
  for (let i = 0; i < src.length && left > 0; i++){ const n = Math.min(left, 1 + (i * 7 + Math.floor(src[i].x)) % 3); left -= n;
    for (let k = 0; k < n; k++) WXM.list.push({s: src[i], ph: i * 2.1 + k * 2.4, sp: .5 + ((i + k * 3) % 4) * .12, dir: (i + k) % 2 ? 1 : -1, rx: src[i].w / 2 + 3 + k * 2, ry: src[i].h / 2 + 3 + k, id: WXM.list.length}); } }
function wxMothDust(c, t){ if (!WXM.dust.length) return; WXM.dust = WXM.dust.filter(d => t - d.t0 < 1.3);
  for (const d of WXM.dust){ const a = (t - d.t0) / 1.3; for (let i = 0; i < 6; i++){ const ang = i * 1.05 + d.t0, r = 1 + a * (3 + i % 3), x = Math.round(d.x + Math.cos(ang) * r), y = Math.round(d.y + Math.sin(ang) * r * .7 + a * 5);
    c.globalAlpha = (1 - a) * (Math.floor(t * 12 + i) % 3 ? 1 : .4); px(c, x, y, 1, 1, i % 2 ? '#ffe9a8' : '#c9b6ff'); } c.globalAlpha = 1; } }
function wxMoths(c, t){ WXM.pos.length = 0; if (VIEW !== 'city' || !G.blds || document.hidden) return; wxMothDust(c, t);
  if (WXS.bolt > .1 && t - WXM.lastBolt > 2){ WXM.lastBolt = t; WXM.scat = t; }   // lightning: scatter for a second
  const s = wxSun(); if (!s.night || G.S < 2 || ZOOM <= -2) return;
  const vis = wxClamp((s.dark - .55) * 4, 0, 1) * (1 - wxClamp(WXS.rain / .12, 0, 1)) * (1 - wxClamp(WXS.snow / .3, 0, 1)); if (vis <= .02) return;
  wxMothBuild(); const sc = t - WXM.scat, scat = sc >= 0 && sc < 1 ? Math.sin(sc * Math.PI) : 0; c.save();
  for (const m of WXM.list){ const S = m.s, cx = S.x + S.w / 2, cy = S.y + S.h / 2, st = Math.floor(t * 5), j = ((st * 31 + m.id * 17) % 7 - 3) * .12;   // jitter steps ~5x/s
    const a = m.ph + m.dir * t * m.sp + j + Math.sin(t * 1.7 + m.ph) * .25, fx = scat * (18 + m.id % 5 * 4) * (m.id % 2 ? 1 : -1), fy = -scat * (10 + m.id % 3 * 4);
    const x = Math.round(cx + Math.cos(a) * m.rx + fx), y = Math.round(cy + Math.sin(a) * m.ry + fy), flap = Math.floor(t * 9 + m.id) % 2;
    const fl = .5 + .5 * Math.sin(t * 13 + m.id * 5) * Math.sin(t * 5.3 + m.ph);   // wall flicker
    c.globalAlpha = vis * (1 - scat * .4) * .16 * fl; px(c, Math.round(cx + (x - cx) * .3) - 2, Math.round(cy + (y - cy) * .3) - 1, 5, 3, S.col);   // faint light on the wall
    c.globalAlpha = vis * (1 - scat * .3); px(c, x - 1, y - (flap ? 1 : 0), 1, 1, '#d8d2e8'); px(c, x + 1, y - (flap ? 1 : 0), 1, 1, '#d8d2e8'); px(c, x, y, 1, 1, '#4a3a5a');
    WXM.pos.push({x, y}); }
  c.restore(); }
// ---- Lamp moths (visual only, city at night): 3 tiny pixel moths circle street lamps in slow smooth loops (fixed pool, no per-frame allocation). Fade out at dawn and in heavy rain.
const WXL = {blds: null, m: [{lp: null, ph: 0, sp: .55, r: 5}, {lp: null, ph: 2.1, sp: -.45, r: 6}, {lp: null, ph: 4.2, sp: .5, r: 5}], fade: 0};
function wxLampMoths(c, t){
  if (typeof G === 'undefined' || !G || typeof WXS === 'undefined' || !WXS || VIEW !== 'city' || !G.blds || document.hidden) return;
  const tgt = wxClamp((wxDark() - .55) * 4, 0, 1) * (1 - wxClamp((WXS.rain - .15) / .2, 0, 1)) * (1 - wxClamp(WXS.snow / .4, 0, 1));
  WXL.fade += (tgt - WXL.fade) * .05; if (WXL.fade < .02 || G.S < 2 || ZOOM <= -2) return;   // smooth fade (dawn / heavy rain)
  if (WXL.blds !== G.blds){ WXL.blds = G.blds; let n = 0, k = 0;   // pick 3 lamps spread over the city (no arrays made)
    for (const B of G.blds) if (B.lamps) n += B.lamps.length;
    const step = Math.max(1, Math.floor(n / 3)); for (const m of WXL.m) m.lp = null;
    for (const B of G.blds){ if (!B.lamps) continue; for (const lp of B.lamps){ if (k % step === 0 && (k / step) < 3 && lp && isFinite(lp.x) && isFinite(lp.y)) WXL.m[Math.floor(k / step)].lp = lp; k++; } } }
  c.save();
  for (const m of WXL.m){ const lp = m.lp; if (!lp || (lp.lw != null && lp.lw < .5)) continue;
    const a = m.ph + t * m.sp, x = Math.round(lp.x + Math.cos(a) * m.r), y = Math.round(lp.y + 1 + Math.sin(a * .8) * (m.r * .6)), w = Math.sin(t * 2.2 + m.ph) > 0 ? 1 : 0;   // slow wing beat (~0.35 Hz), not a flicker
    c.globalAlpha = WXL.fade * .85; px(c, x - 1, y - w, 1, 1, '#d8d2e8'); px(c, x + 1, y - w, 1, 1, '#d8d2e8'); px(c, x, y, 1, 1, '#4a3a5a'); }
  c.restore(); }
// ---- Shooting star (visual only, clear nights in the city): every 40-90 s one pixel star streaks across the sky with a short fading trail and a faint glow on the rooftops.
// Hidden easter egg: click it while it is visible -> a tiny "* wish made" floats up and fades + sparkles burst over the nearest bug. Never runs in rain / snow / storm / fog / cloud / daytime. Fully try/catch-wrapped.
const WXSS = {s: null, next: 0, pos: null, wish: null};
function wxShootStar(c, t){ try {
  const W = G.W, s = wxSun(), clear = VIEW === 'city' && G.blds && !document.hidden && s.dark > .6 && WXS.rain < .05 && WXS.snow < .05 && !WXS.storm && WXS.fog < .3 && WXS.cloud < .5;
  if (WXSS.wish){ const q = (t - WXSS.wish.t0) / 1.6; if (q >= 1 || VIEW !== 'city') WXSS.wish = null; else { c.globalAlpha = 1 - q; text(c, '★ WISH MADE', Math.round(WXSS.wish.x), Math.round(WXSS.wish.y - q * 14), '#ffe9a8', 'center'); c.globalAlpha = 1; } }
  WXSS.pos = null; if (!clear){ WXSS.s = null; WXSS.next = 0; return; }
  if (!WXSS.next) WXSS.next = t + 40 + Math.random() * 50;
  if (!WXSS.s && t >= WXSS.next){ const dir = Math.random() < .5 ? 1 : -1, len = 70 + Math.random() * 50; WXSS.next = t + 40 + Math.random() * 50;
    WXSS.s = {t0: t, dur: 1.2 + Math.random() * .5, x0: dir > 0 ? W * (.05 + Math.random() * .4) : W * (.55 + Math.random() * .4), y0: HDR + 4 + Math.random() * 14, dx: dir * len, dy: 22 + Math.random() * 18}; }
  const k = WXSS.s; if (!k) return; const p = (t - k.t0) / k.dur; if (p >= 1){ WXSS.s = null; return; }
  const fade = Math.min(1, p * 8, (1 - p) * 4), pt = q => ({x: Math.round(k.x0 + k.dx * q), y: Math.round(k.y0 + k.dy * q * q * .6 + k.dy * q * .4)});
  c.save();
  for (let j = 6; j >= 1; j--){ const q = p - j * .02; if (q < 0) continue; const o = pt(q); c.globalAlpha = fade * .6 * (1 - j / 7); px(c, o.x, o.y, 1, 1, j < 3 ? '#e8f0ff' : '#9fb4e8'); }
  const h = pt(p); c.globalAlpha = fade; px(c, h.x, h.y, 2, 1, '#ffffff'); px(c, h.x, h.y - 1, 1, 1, '#cfe0ff'); glowAt(c, h.x, h.y, 6, '#cfe0ff', .2 * fade);
  c.globalAlpha = Math.sin(Math.PI * p) * .3; for (const B of G.blds){ px(c, B.bx, B.by, B.bw, 1, '#e8f0ff'); px(c, B.bx, B.by, 1, 2, '#cfe0ff'); px(c, B.bx + B.bw - 1, B.by, 1, 2, '#cfe0ff'); }   // faint rooftop glow
  c.restore(); WXSS.pos = {x: h.x, y: h.y, star: true};
} catch(e){ WXSS.s = null; WXSS.pos = null; c.globalAlpha = 1; } }
function wxStarClick(p){ try { const t = performance.now() / 1000; WXSS.s = null; WXSS.pos = null; WXSS.wish = {x: p.x, y: p.y, t0: t};
  let best = null, bd = 1e9; const cand = []; if (typeof CH !== 'undefined' && CH.walk) for (const w of CH.walk) cand.push(w); if (typeof HB !== 'undefined' && HB.bugs) for (const n in HB.bugs){ const b = HB.bugs[n]; if (b && b.loc === 'city') cand.push(b); }
  for (const b of cand){ const d = Math.abs(b.x - p.x) + Math.abs(b.y - p.y); if (d < bd){ bd = d; best = b; } }
  const bx = best ? best.x : p.x, by = best ? best.y - 8 : p.y; for (let i = 0; i < 3; i++) WXM.dust.push({x: bx + (i - 1) * 3, y: by - i, t0: t - i * .05}); while (WXM.dust.length > 8) WXM.dust.shift(); } catch(e){} }
function wxMothHit(x, y){ const s = WXSS.pos; if (s && Math.abs(s.x - x) <= 6 && Math.abs(s.y - y) <= 6) return s; for (const p of WXM.pos) if (Math.abs(p.x - x) <= 3 && Math.abs(p.y - y) <= 3) return p; return null; }
function wxMothClick(p){ if (p && p.star) return wxStarClick(p); WXM.dust.push({x: p.x, y: p.y, t0: performance.now() / 1000}); if (WXM.dust.length > 8) WXM.dust.shift(); }
// ---- Noodle stand (visual only, city view): a tiny cart on the sidewalk beside the OpenD + Tunnel building's door (the tunnel mouth), below the facade so it never covers building name signs.
// From dusk through night: warm glow, a pixel-bowl neon sign (no words), a steaming pot and 3 bugs slowly slurping. In rain a striped awning drops over it. Everything eases slowly.
const WXN = {a: 0, aw: 0, t: 0, B: null, blds: null};
function wxNoodleBld(){ if (WXN.blds === G.blds && WXN.B) return WXN.B; WXN.blds = G.blds; WXN.B = G.blds.find(B => B.z && /tunnel|opend/i.test(String(B.z.g))) || G.blds[G.blds.length - 1] || null; return WXN.B; }
function wxNoodle(c, t){
  if (typeof G === 'undefined' || !G || typeof WXS === 'undefined' || !WXS || VIEW !== 'city' || !G.blds || !G.blds.length || document.hidden) return;
  const dt = WXN.t ? Math.min(.1, Math.max(0, t - WXN.t)) : 0; WXN.t = t;
  const B = wxNoodleBld(), s = wxSun(), rainy = WXS.rain > .12 || WXS.wet > .12;
  WXN.a += (((B && s.dark > .12) ? 1 : 0) - WXN.a) * Math.min(1, dt * .5);
  WXN.aw += ((rainy ? 1 : 0) - WXN.aw) * Math.min(1, dt * .7);
  if (!B || WXN.a < .03) return;
  const A = WXN.a, aw = WXN.aw, x = Math.max(B.bx + 9, Math.min(B.bx + B.bw - 9, B.door.x + 14)), gy = B.ly + B.lh - 2, prev = c.globalAlpha;
  glowAt(c, x, gy - 4, 14, '#ffb84a', .1 * A); glowAt(c, x + 5, gy - 17, 8, '#ff9a4a', .16 * A * (.92 + .08 * Math.sin(t * .6)));
  c.globalAlpha = A;
  px(c, x - 6, gy - 7, 13, 5, INK); px(c, x - 5, gy - 6, 11, 3, '#8a5a3a'); px(c, x - 5, gy - 6, 11, 1, '#c98a5a');   // cart body + counter
  px(c, x - 5, gy - 2, 2, 2, INK); px(c, x + 3, gy - 2, 2, 2, INK);   // wheels
  px(c, x - 5, gy - 10, 5, 3, INK); px(c, x - 4, gy - 9, 3, 1, '#b8bcc8'); px(c, x - 4, gy - 8, 3, 1, '#7a7f90');   // pot
  px(c, x + 5, gy - 14, 1, 7, INK);   // sign post
  px(c, x + 2, gy - 20, 7, 6, INK); px(c, x + 3, gy - 19, 5, 4, '#2a1424');   // neon sign box: pixel bowl icon, no words
  c.globalAlpha = A * (.8 + .2 * Math.sin(t * .7)); px(c, x + 3, gy - 18, 5, 1, '#ffe08a'); px(c, x + 3, gy - 17, 5, 1, '#ff7a3a'); px(c, x + 4, gy - 16, 3, 1, '#ff7a3a');
  c.globalAlpha = A * (.45 + .3 * Math.sin(t * .5)); px(c, x + 5, gy - 19, 1, 1, '#f4ecd8');
  for (let k = 0; k < 3; k++){   // steam rises gently from the pot
    const p = (t * .22 + k / 3) % 1; c.globalAlpha = A * (1 - p) * .55;
    px(c, x - 3 + Math.round(Math.sin(t * .7 + k * 2.1) * 1.2), gy - 11 - Math.round(p * 9), 1, 1, '#f4ecd8'); }
  c.globalAlpha = A;
  if (aw > .03){   // rain awning drops over the cart
    const oy = Math.round((1 - aw) * 6); c.globalAlpha = A * Math.min(1, aw * 1.5);
    px(c, x - 8, gy - 14 - oy, 17, 3, INK);
    for (let i = 0; i < 15; i++) px(c, x - 7 + i, gy - 13 - oy, 1, 1, i % 4 < 2 ? '#e0584a' : '#f4ecd8');
    for (let i = 0; i < 15; i += 2) px(c, x - 7 + i, gy - 12 - oy, 1, 1, '#c8483a');
    c.globalAlpha = A; }
  const cols = ['#d8a45c', '#c98a8a', '#9ac28a'];
  for (let i = 0; i < 3; i++){   // three bugs perched on stools in front, slowly slurping (head dips every few seconds)
    const bx = x - 9 + i * 7, by = gy + 3, dip = Math.sin(t * .6 + i * 2.3) > .55 ? 1 : 0;
    px(c, bx - 1, by - 1, 3, 1, INK); px(c, bx, by - 1, 1, 1, '#8a5a3a');   // stool
    px(c, bx - 1, by - 4 + dip, 3, 3, INK); px(c, bx - 1, by - 4 + dip, 3, 2, cols[i]); px(c, bx, by - 5 + dip, 1, 1, '#f4d98c');
    if (dip){ c.globalAlpha = A * .8; px(c, bx + 2, by - 4, 1, 2, '#ffe08a'); c.globalAlpha = A; } }
  c.globalAlpha = prev;
}
// ---- Chrome Hearts rooftop spot (city view only): on the Watchtower's top ring platform, two slow-sweeping spotlight beams and a few tiny gem glints
// at dusk / night, and the Chrome Hearts bug stands there in the evening. Everything eases slowly (no fast flicker); it sits above the platform, clear of the weather screen + signs.
const WXCH = {a: 0, b: 0, t: 0};
function wxChromeSpot(c, t){
  if (typeof G === 'undefined' || !G || typeof WXS === 'undefined' || !WXS || VIEW !== 'city' || !G.blds || document.hidden || typeof MG === 'undefined' || !MG.ndl || !MG.ndl.rings || !MG.ndl.rings.length) return;
  const dt = WXCH.t ? Math.min(.1, Math.max(0, t - WXCH.t)) : 0; WXCH.t = t;
  const s = wxSun(), h = wxHour(), calm = !(WXS.rain > .03 || WXS.snow > .03 || WXS.storm);
  const evening = WXS.ok && h > WXS.ss - .6 && h < WXS.ss + 3.5 && calm;
  WXCH.a += (((s.dark > .12 && calm) ? 1 : 0) - WXCH.a) * Math.min(1, dt * .5);
  WXCH.b += ((evening ? 1 : 0) - WXCH.b) * Math.min(1, dt * .5);
  if (WXCH.a < .03 && WXCH.b < .03) return;
  const cx = MG.ndl.cx, rg = MG.ndl.rings[0], gy = rg.y - 3, x0 = cx - (rg.w >> 1), x1 = cx + (rg.w >> 1), prev = c.globalAlpha;   // gy = top face of the platform
  if (WXCH.a >= .03){
    const A = WXCH.a, lamps = [x0 + 3, x1 - 3];
    c.globalAlpha = A; for (const lx of lamps){ px(c, lx - 1, gy - 2, 3, 2, INK); px(c, lx, gy - 2, 1, 1, '#ffe9a8'); }
    for (let i = 0; i < 2; i++){   // two beams fanning out and up, sweeping slowly in opposite phase
      const lx = lamps[i], ang = -Math.PI / 2 + Math.sin(t * .18 + i * 3.1) * .75, dx = Math.cos(ang), dy = Math.sin(ang);
      for (let r = 3; r < 26; r++){ const w = 1 + Math.floor(r / 7), x = lx + dx * r, y = gy - 2 + dy * r; c.globalAlpha = A * .13 * (1 - r / 30);
        px(c, Math.round(x - w / 2), Math.round(y), w, 1, '#ffeec0'); } }
    const gems = ['#9ff0ff', '#ff9ae8', '#f4ecd8', '#b8a0ff'];
    for (let k = 0; k < 5; k++){   // tiny gem glints along the platform edge: slow swell, never a flash
      const gx = x0 + 2 + Math.round((rg.w - 5) * ((k * .381 + .1) % 1)), v = Math.sin(t * .5 + k * 1.9), p = Math.max(0, v - .35) / .65;
      if (p > .04){ c.globalAlpha = A * p; px(c, gx, gy - 1, 1, 1, gems[k % 4]); c.globalAlpha = A * p * .5; px(c, gx, gy - 3, 1, 1, '#f4ecd8'); px(c, gx - 1, gy - 2, 3, 1, '#f4ecd8'); px(c, gx, gy - 1, 1, 1, gems[k % 4]); } }
    c.globalAlpha = prev; glowAt(c, cx, gy - 3, 14, '#ffe9a8', .06 * A); }
  if (WXCH.b >= .03){   // the Chrome Hearts bug: silver body with a small pink heart, standing at the right end, gently bobbing
    const A = WXCH.b, bx = x1 - 8, by = gy, bob = Math.sin(t * .9) > .6 ? 1 : 0;
    c.globalAlpha = A; px(c, bx - 1, by - 4 - bob, 4, 4, INK); px(c, bx, by - 4 - bob, 2, 3, '#c9ccd8'); px(c, bx, by - 4 - bob, 2, 1, '#eef0f8'); px(c, bx + 1, by - 3 - bob, 1, 1, '#ff7aa8'); px(c, bx, by - 5 - bob, 1, 1, '#9ff0ff'); px(c, bx + 1, by - 1, 1, 1, INK); }
  c.globalAlpha = prev;
}
// ---- Hive rooftop evening bugs (visual only, city view): at dusk / early night with no rain, up to 3 tiny bugs sit or slowly stroll on THE HIVE roof
// beside its planters, with a faint warm bench lamp. They fade out when rain / snow / storm starts or at deep night. Roof only: never the Finance Center or name plates.
const WXRB = {a: 0, t: 0};
function wxRoofBugs(c, t){
  if (typeof G === 'undefined' || !G || typeof WXS === 'undefined' || !WXS || VIEW !== 'city' || !G.blds || document.hidden) return;
  const dt = WXRB.t ? Math.min(.1, Math.max(0, t - WXRB.t)) : 0; WXRB.t = t;
  const B = typeof rgRoof === 'function' ? rgRoof() : null, h = typeof wxHour === 'function' ? wxHour() : 12;
  const evening = !!B && WXS.ok && h > WXS.ss - .6 && h < WXS.ss + 3.5 && !(WXS.rain > .03 || WXS.snow > .03 || WXS.storm);
  WXRB.a += ((evening ? 1 : 0) - WXRB.a) * Math.min(1, dt * .6); if (!B || WXRB.a < .03) return;
  const gy = B.by + B.roofH - 4, a = B.hv.l + 4, b = B.hv.r - 4; if (b - a < 14) return;
  const prev = c.globalAlpha, A = WXRB.a, lx = a - 2, cols = ['#d8a45c', '#c98a8a', '#9ac28a'];
  c.globalAlpha = A; px(c, lx, gy - 5, 1, 5, INK); px(c, lx, gy - 6, 1, 1, '#ffd98a'); px(c, lx - 1, gy - 1, 3, 1, INK);   // bench lamp post + bulb
  c.globalAlpha = prev; glowAt(c, lx, gy - 6, 7, '#ffb84a', .14 * A * (.9 + .1 * Math.sin(t * .5)));
  c.globalAlpha = A;
  for (let i = 0; i < 3; i++){
    const sit = i === 0, mid = (a + b) / 2, x = Math.round(sit ? lx + 4 : mid + Math.sin(t * (.12 + i * .03) + i * 2.1) * (b - a - 8) * .5), step = sit ? 0 : Math.floor(t * 1.2 + i) % 2;
    px(c, x - 1, gy - 3, 3, 3, INK); px(c, x - 1, gy - 3, 3, 2, cols[i]); px(c, x, gy - 4, 1, 1, '#f4d98c');
    if (!sit){ px(c, x - 1 + step, gy, 1, 1, INK); px(c, x + 1 - step, gy, 1, 1, INK); } }
  c.globalAlpha = prev;
}
// ---- Winter night walk (visual only): three tiny bugs carry dim lanterns along the Hive rooftop path.
// Kept below the nameplate, on the existing roof walk; positions come from t so motion stays smooth.
function wxWinterLanternBugs(c, t){
  if (typeof G === 'undefined' || !G || typeof WXS === 'undefined' || !WXS || VIEW !== 'city' || !G.blds || document.hidden) return;
  const B = typeof rgRoof === 'function' ? rgRoof() : null, s = wxSun();
  if (!B || !WXS.ok || !s.night || WXS.temp == null || WXS.temp > 40 || WXS.kind !== 'clear' || WXS.cloud > .35 || WXS.rain > .02 || WXS.snow > .02 || WXS.fog > .02 || WXS.storm) return;
  const a = B.hv.l + 5, b = B.hv.r - 5; if (b - a < 16) return;
  const gy = B.by + B.roofH - 4, prev = c.globalAlpha, fade = wxClamp((s.dark - .5) * 3, 0, .72);
  if (fade <= .01) return;
  c.globalAlpha = fade;
  for (let i = 0; i < 3; i++){
    const q = ((t / 34 + i / 3) % 1 + 1) % 1, x = Math.round(a + q * (b - a)), bob = Math.round(Math.sin(t * .8 + i * 2) * .35), y = gy + bob, lx = x + 2;
    glowAt(c, lx, y - 5, 5, '#ffc96b', .12 * fade);
    px(c, x - 1, y - 3, 3, 3, INK); px(c, x - 1, y - 3, 3, 2, i === 1 ? '#8ab89a' : '#9da9c8');
    px(c, x, y - 4, 1, 1, '#e8d8b8'); px(c, x - 1, y, 1, 1, INK); px(c, x + 1, y, 1, 1, INK);
    px(c, lx, y - 5, 1, 1, INK); px(c, lx - 1, y - 4, 3, 2, INK); px(c, lx, y - 4, 1, 1, '#ffd98a');
  }
  c.globalAlpha = prev;
}
// ---- Winter plaza gathering (visual only): a steady shared light and three bugs easing in around it.
// Anchored below the plaza skyline so it stays clear of every building nameplate.
let wxWinterT0 = null; // time the current cold-night scene began; gathering counts from here
function wxPlazaWinterBugs(c, t){
  if (typeof G === 'undefined' || !G || typeof WXS === 'undefined' || !WXS || VIEW !== 'city' || !WXS.ok || WXS.temp == null || WXS.temp > 40 || !G.blds || !G.blds.length || !G.plazaY || document.hidden){ wxWinterT0 = null; return; }
  const s = wxSun(); if (!s.night){ wxWinterT0 = null; return; }
  const cx = Math.round(G.W * .5), cy = Math.min(G.H - 5, G.plazaY + 12), fade = wxClamp((s.dark - .45) * 2.4, 0, .68);
  if (fade <= .01){ wxWinterT0 = null; return; }
  if (wxWinterT0 == null) wxWinterT0 = t;
  const prev = c.globalAlpha; c.globalAlpha = fade;
  glowAt(c, cx, cy - 2, 9, '#ffd98a', .18); // fixed strength: the shared light does not flicker
  px(c, cx - 2, cy - 1, 5, 2, INK); px(c, cx - 1, cy - 2, 3, 1, '#9a7048'); px(c, cx, cy - 2, 1, 1, '#ffe2a0');
  const gather = wxClamp((t - wxWinterT0) / 32, 0, 1); // slow, smooth approach over roughly half a minute
  for (let i = 0; i < 3; i++){
    const phase = t * .22 + i * (Math.PI * 2 / 3), radius = 13 - gather * 8 + Math.sin(phase * .5) * .7;
    const x = Math.round(cx + Math.cos(phase) * radius), y = cy + Math.round(Math.sin(phase) * radius * .35);
    px(c, x - 1, y - 2, 3, 2, INK); px(c, x - 1, y - 2, 3, 1, i === 1 ? '#9db9a0' : '#aeb5d0');
    px(c, x, y - 3, 1, 1, '#f2dca8'); px(c, x - 1, y, 1, 1, INK); px(c, x + 1, y, 1, 1, INK);
  }
  c.globalAlpha = prev;
}
