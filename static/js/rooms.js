// ---- static layer: void, themed 3/4-view rooms (floors, walls, decor, props), the great hall, burrows, shrines, gate
function buildStatic(){
  const {W, H} = G; STATIC.width = W; STATIC.height = H; const c = STATIC.getContext('2d'), r = rng(7);
  if (VIEW === SKYV) return skyStatic(c, r);
  if (VIEW === HBV) return hbStatic(c, r);
  if (hvIs(VIEW)) return hvStatic(c, r);
  // the void: dark cave rock with boulders and the odd stalagmite
  px(c,0,0,W,H,'#0a0710');
  for (let i=0;i<W*H/90;i++){ const x = r()*W, y = r()*H, s = r() < .2 ? 2 : 1; px(c,x,y,s,s, r() < .5 ? '#140f1c' : '#1a1324'); }
  for (let i=0;i<W*H/1400;i++){ const x = r()*W, y = r()*H, s = 2 + Math.floor(r()*4); px(c,x,y,s,s-1,'#120d19'); px(c,x,y,s,1,'#1f1829'); px(c,x+s-1,y+1,1,s-2,'#0c0812'); }
  for (let i=0;i<W*H/5000;i++){ const x = Math.round(r()*W), y = Math.round(r()*H); px(c,x,y,3,1,'#1c1526'); px(c,x+1,y-2,1,2,'#241c30'); px(c,x+1,y-3,1,1,'#2e2539'); }
  /* OLD DUNGEON ART (bones, brick, wood, torches), superseded by the noir kit below; kept only as a reference, it is not executed
  // dungeon decor helpers (all drawn on the floor before machines, so machines sit on top)
  const bone = (x, y) => { px(c,x,y,5,1,'#d8cfb8'); px(c,x-1,y-1,1,1,'#d8cfb8'); px(c,x-1,y+1,1,1,'#d8cfb8'); px(c,x+5,y-1,1,1,'#d8cfb8'); px(c,x+5,y+1,1,1,'#d8cfb8'); px(c,x,y+1,5,1,'rgba(0,0,0,.35)'); };
  const skull = (x, y) => { px(c,x,y,5,4,INK); px(c,x+1,y,3,3,'#e3dac4'); px(c,x,y+1,5,2,'#e3dac4'); px(c,x+1,y+1,1,1,INK); px(c,x+3,y+1,1,1,INK); px(c,x+1,y+3,3,1,'#b8ae96'); px(c,x+2,y+3,1,1,INK); };
  const puddle = (x, y) => { px(c,x+1,y,7,1,'#162236'); px(c,x,y+1,9,2,'#162236'); px(c,x+1,y+3,7,1,'#162236'); px(c,x+2,y+1,3,1,'#3a5a80'); px(c,x+6,y+2,1,1,'#2a4060'); };
  const rubble = (x, y, T) => { for (let k=0;k<4;k++){ const rx = x + Math.floor(r()*7), ry = y + Math.floor(r()*4), s = r() < .4 ? 2 : 1; px(c,rx,ry,s,s,shade(T.wall[2], .1)); px(c,rx,ry+s,s,1,INK); } };
  const web = (x, y, flip) => { const d = flip ? -1 : 1; for (let k=0;k<6;k++){ px(c,x+d*k,y,1,1,'rgba(220,220,235,.35)'); px(c,x,y+k,1,1,'rgba(220,220,235,.35)'); }
    for (let k=0;k<5;k++) px(c,x+d*k,y+4-k,1,1,'rgba(220,220,235,.45)'); for (let k=0;k<3;k++) px(c,x+d*k,y+2-k,1,1,'rgba(220,220,235,.3)'); };
  // ---- 3/4-view helpers: everything that stands on the floor gets a top face, a front face and a contact shadow
  const shadowAt = (x, y, w) => { px(c, x + 1, y - 1, w, 2, 'rgba(0,0,0,.42)'); px(c, x + w, y - 3, 2, 3, 'rgba(0,0,0,.25)'); };
  let curZ = null;
  const PROP = {
    crate(x, y){ shadowAt(x, y, 12); px(c,x,y-12,12,12,INK); px(c,x+1,y-11,10,2,'#a07a44'); px(c,x+1,y-9,10,1,INK); px(c,x+1,y-8,10,7,'#7a5530'); px(c,x+1,y-8,10,1,'#8f6a3c'); px(c,x+1,y-5,10,1,'#5a3d22'); line(c,x+2,y-2,x+9,y-7,'#5a3d22'); },
    barrel(x, y){ shadowAt(x, y, 10); px(c,x+1,y-13,8,1,INK); px(c,x,y-12,10,12,INK); px(c,x+1,y-12,8,2,'#9a7448'); px(c,x+1,y-10,8,9,'#6b4a2e'); px(c,x+2,y-10,1,9,'#7f5a38'); px(c,x+1,y-8,8,1,'#8a8496'); px(c,x+1,y-3,8,1,'#8a8496'); },
    toolbox(x, y){ shadowAt(x, y, 12); px(c,x+4,y-9,4,3,INK); px(c,x+5,y-8,2,1,'#3a3446'); px(c,x,y-7,12,7,INK); px(c,x+1,y-6,10,2,'#e5484d'); px(c,x+1,y-4,10,3,'#b8262b'); px(c,x+5,y-4,2,1,'#c9ccd1'); },
    anvil(x, y){ shadowAt(x, y, 12); px(c,x-2,y-10,14,3,INK); px(c,x-1,y-9,12,1,'#b8bec8'); px(c,x+3,y-7,6,4,INK); px(c,x+4,y-7,4,3,'#5d6472'); px(c,x+1,y-4,10,4,INK); px(c,x+2,y-3,8,2,'#6b7280'); },
    coins(x, y){ shadowAt(x, y, 12); [[0,12],[2,8],[4,4]].forEach(([o,w],i) => { const yy = y - 1 - i*3; px(c,x+o,yy-2,w,3,INK); px(c,x+o+1,yy-1,w-2,1,'#ffb627'); px(c,x+o+1,yy,w-2,1,'#c9973a'); });
      px(c,x+5,y-9,1,1,'#fff1a8'); px(c,x+13,y-1,2,1,'#c9973a'); px(c,x-2,y-2,2,1,'#ffb627'); },
    bag(x, y){ shadowAt(x, y, 10); px(c,x+3,y-12,4,2,INK); px(c,x+1,y-10,8,10,INK); px(c,x,y-7,10,6,INK); px(c,x+2,y-9,6,8,'#b08a5a'); px(c,x+1,y-6,8,4,'#b08a5a'); px(c,x+2,y-10,6,1,'#c9973a'); px(c,x+2,y-8,1,5,'#c9a478'); text(c,'$',x+5,y-7,'#5a3d22','center',null); },
    bars(x, y){ shadowAt(x, y, 12); const bar = (bx, by) => { px(c,bx,by-4,7,4,INK); px(c,bx+1,by-3,5,1,'#ffe08a'); px(c,bx+1,by-2,5,1,'#ffb627'); }; bar(x, y); bar(x + 6, y); bar(x + 3, y - 3); },
    chest(x, y){ shadowAt(x, y, 13); px(c,x,y-11,13,11,INK); px(c,x+1,y-11,11,1,'#ffb627'); px(c,x+1,y-10,11,3,'#8a5a30'); px(c,x+1,y-7,11,1,INK); px(c,x+1,y-6,11,5,'#6b4426');
      px(c,x+2,y-10,1,9,'#c9973a'); px(c,x+10,y-10,1,9,'#c9973a'); px(c,x+5,y-6,3,2,'#ffd166'); },
    books(x, y){ shadowAt(x, y, 11); [[0,11,'#b06cff'],[1,9,'#7fb0d6'],[0,10,'#e5484d'],[2,7,'#ffd166']].forEach(([o,w,col],i) => { const yy = y - i*3; px(c,x+o,yy-3,w,3,INK); px(c,x+o+1,yy-2,w-2,1,col); px(c,x+o+w-2,yy-2,1,1,'#f4ecd8'); }); },
    candles(x, y){ shadowAt(x, y, 11); px(c,x,y-1,11,1,'#c9bfa8'); [[1,7],[5,5],[8,6]].forEach(([o,h]) => { px(c,x+o-1,y-h-1,3,h+1,INK); px(c,x+o,y-h,1,h,'#ece3cc'); curZ.fires.push({x: x+o, y: y-h-1, small: true}); }); },
    orb(x, y){ shadowAt(x, y, 12); px(c,x+2,y-4,8,4,INK); px(c,x+3,y-3,6,2,'#5a4636'); disc(c,x+6,y-9,5,INK); disc(c,x+6,y-9,4,'#5a3a90'); disc(c,x+6,y-9,2,'#8a5ad0'); px(c,x+4,y-11,2,1,'#e8d7ff'); curZ.fires.push({x: x+6, y: y-9, orb: true}); },
    runes(x, y){ const cx = x + 7, cy = y - 4; for (let a = 0; a < 6.28; a += .35) px(c, cx + Math.cos(a)*7, cy + Math.sin(a)*3.5, 1, 1, 'rgba(176,108,255,.55)');
      for (let a = 0; a < 6.28; a += 1.05) px(c, cx + Math.cos(a)*4, cy + Math.sin(a)*2, 1, 1, '#b06cff'); px(c, cx, cy, 1, 1, '#e8d7ff'); },
    scope(x, y){ shadowAt(x, y, 12); line(c,x+2,y,x+6,y-6,INK); line(c,x+10,y,x+6,y-6,INK); line(c,x+6,y,x+6,y-6,'#5a3d22');
      line(c,x,y-12,x+12,y-6,INK); line(c,x,y-11,x+12,y-5,'#c9973a'); line(c,x+1,y-10,x+12,y-4,INK); px(c,x+11,y-7,2,3,'#7fb0d6'); px(c,x,y-12,2,2,'#8a6a2a'); },
    beacon(x, y){ shadowAt(x, y, 12); px(c,x+1,y-7,10,7,INK); px(c,x+2,y-6,8,1,'#8a8496'); px(c,x+2,y-5,8,4,'#4a4458'); px(c,x,y-10,12,4,INK); px(c,x+1,y-9,10,1,'#b8bec8'); px(c,x+2,y-10,8,1,'#5a1f0f');
      curZ.fires.push({x: x+6, y: y-11, big: true}); },
    maptable(x, y){ shadowAt(x, y, 14); px(c,x,y-10,14,6,INK); px(c,x+1,y-9,12,4,'#e8d7a8'); line(c,x+2,y-8,x+7,y-6,'#7a5230'); px(c,x+10,y-8,1,1,'#e5484d'); px(c,x+9,y-7,3,1,'#e5484d');
      px(c,x,y-4,14,2,INK); px(c,x+1,y-4,12,1,'#5a3d22'); px(c,x+1,y-2,2,2,INK); px(c,x+11,y-2,2,2,INK); }};
  const PROPS = {vault: ['coins','chest','bag','bars'], lab: ['books','candles','orb','runes'], tower: ['scope','beacon','maptable','crate'],
                 workshop: ['crate','toolbox','barrel','anvil'], forge: ['anvil','barrel','crate','toolbox']};
  // per-theme floor: vault = polished checker marble, lab = wood planks, tower = round cobbles, workshop/forge = riveted plates
  const floorTile = (theme, T, tx, ty, w_, h_, i, j) => {
    if (theme === 'vault'){ const v = shade((i + j) & 1 ? '#2c251d' : '#4a3e2c', (r() - .5) * .06); px(c,tx,ty,w_,h_,v); px(c,tx,ty,w_,1,shade(v,.18)); px(c,tx,ty,1,h_,shade(v,.1));
      if ((i + j) % 4 === 0 && r() < .6) px(c, tx + w_, ty + h_, 1, 1, '#8a6a2a'); return; }
    if (theme === 'lab'){ const v = shade(j & 1 ? '#3a2c34' : '#34282f', (r() - .5) * .1); px(c,tx,ty,w_ + 1,h_,v); px(c,tx,ty+3,w_ + 1,1,shade(v,-.3)); px(c,tx,ty,w_ + 1,1,shade(v,.12));
      if ((i + j) % 3 === 0) px(c, tx + 4, ty, 1, 3, shade(v,-.3)); else px(c, tx + 1, ty + 4, 1, 3, shade(v,-.3)); if (r() < .3) px(c, tx + 2 + r()*4, ty + 1 + (r() < .5 ? 0 : 4), 2, 1, shade(v,.08)); return; }
    if (theme === 'tower'){ const v = shade(r() < .5 ? T.a : T.b, (r() - .5) * .2 + .05); px(c,tx+1,ty,w_-2,h_,v); px(c,tx,ty+1,w_,h_-2,v); px(c,tx+1,ty+1,2,1,shade(v,.3)); px(c,tx+1,ty+h_-1,w_-2,1,shade(v,-.25));
      if (r() < .07){ px(c, tx, ty + h_ - 2, 2, 2, T.moss); } return; }
    if (theme === 'workshop' || theme === 'forge'){ const v = shade((i + j) & 1 ? T.a : T.b, (r() - .5) * .08); px(c,tx,ty,w_,h_,v); px(c,tx,ty,w_,1,shade(v,.16)); px(c,tx,ty+h_-1,w_,1,shade(v,-.22));
      if (((i + j) & 1) === 0){ px(c,tx+1,ty+1,1,1,'#7a7088'); px(c,tx+w_-2,ty+1,1,1,'#7a7088'); px(c,tx+1,ty+h_-2,1,1,'#5a5268'); px(c,tx+w_-2,ty+h_-2,1,1,'#5a5268'); }
      if (r() < .05) px(c, tx + 2, ty + 3, 3, 2, 'rgba(0,0,0,.35)'); return; }
    const v = shade(r() < .5 ? T.a : T.b, (r() - .5) * .18); px(c,tx,ty,w_,h_,v); px(c,tx,ty,w_,1,shade(v,.14)); px(c,tx,ty+h_-1,w_,1,shade(v,-.2)); };
  // wall decorations, one 20px slot each: this is what makes a room recognisable without reading its name
  const wallDecor = (z, T, x, wy, k) => { const cx = x + 10;
    (z.decor || (z.decor = [])).push({k: z.theme === 'tower' ? (k % 4 === 2 ? 'banner' : 'window') : z.theme === 'vault' ? (k % 2 ? 'board' : 'gauge') : z.theme === 'lab' ? (k % 3 === 2 ? 'potion' : 'shelf') : (k % 2 ? 'gear' : 'pegboard'), x: cx, y: wy});
    if (z.theme === 'tower'){
      if (k % 4 === 2){ px(c,cx-5,wy,11,15,INK); px(c,cx-4,wy,9,12,'#2f5a8a'); px(c,cx-4,wy,9,1,'#4fa3ff'); px(c,cx-4,wy+12,4,1,'#2f5a8a'); px(c,cx+1,wy+12,4,1,'#2f5a8a');
        px(c,cx-3,wy+5,7,3,'#f4ecd8'); px(c,cx-2,wy+4,5,1,'#f4ecd8'); px(c,cx-2,wy+8,5,1,'#f4ecd8'); px(c,cx-1,wy+5,3,3,'#4fa3ff'); px(c,cx,wy+6,1,1,INK); return; }   // banner with the all-seeing eye
      px(c,cx-6,wy+1,13,15,INK); px(c,cx-5,wy+3,11,12,'#17234a'); px(c,cx-4,wy+2,9,1,'#17234a'); px(c,cx-5,wy+10,11,5,'#22366a'); px(c,cx-5,wy+13,11,2,'#0e1630');
      px(c,cx-3,wy+5,1,1,'#e8ecff'); px(c,cx+3,wy+8,1,1,'#c9d4ff'); px(c,cx-1,wy+9,1,1,'#9fb0e0');
      if (k % 2){ px(c,cx+1,wy+4,3,3,'#f4ecd8'); px(c,cx+1,wy+4,1,1,'#17234a'); }
      z.windows.push({x: cx, y: wy + 3}); px(c,cx,wy+2,1,13,'#2a2333'); px(c,cx-5,wy+8,11,1,'#2a2333');
      px(c,cx-7,wy+15,15,2,shade(T.wall[2],.25)); px(c,cx-7,wy+17,15,1,INK); return; }      // arched window onto the night sky
    if (z.theme === 'vault'){
      if (k % 2){ px(c,x+1,wy+1,19,13,'#c9973a'); px(c,x+2,wy+2,17,11,INK); px(c,x+3,wy+3,15,9,'#08130e'); px(c,x+3,wy+7,15,1,'#0f2418');
        z.tickers.push({x: x+3, y: wy+3, w: 15, h: 9}); px(c,x+6,wy+14,2,3,INK); px(c,x+13,wy+14,2,3,INK); return; }   // live price board
      disc(c,cx,wy+8,8,INK); disc(c,cx,wy+8,7,'#7d7590'); disc(c,cx,wy+8,5,'#5e5868'); for (let a = 0; a < 6.28; a += 1.57) line(c,cx,wy+8,cx+Math.cos(a)*5,wy+8+Math.sin(a)*5,'#a7adbb');
      disc(c,cx,wy+8,1,'#ffd166'); px(c,cx-6,wy+4,1,2,'#c9ccd1'); px(c,cx-6,wy+11,1,2,'#c9ccd1'); return; }       // round vault door
    if (z.theme === 'lab'){
      if (k % 3 === 2){ px(c,x+1,wy+11,18,2,INK); px(c,x+2,wy+11,16,1,'#6b4a2e'); [['#7cf0a0',3],['#b06cff',8],['#ff9f1c',13]].forEach(([col,o]) => { px(c,x+o,wy+4,5,7,INK); px(c,x+o+1,wy+6,3,4,col); px(c,x+o+1,wy+6,1,1,'#fff'); px(c,x+o+2,wy+3,1,2,INK); }); return; }   // potion shelf
      px(c,x+1,wy,18,17,INK); px(c,x+2,wy+1,16,15,'#4a3428'); const spine = ['#b06cff','#7fb0d6','#e5484d','#ffd166','#7cf0a0','#e8d7a8','#c9973a'];   // bookshelf
      for (let row = 0; row < 3; row++){ const by = wy + 1 + row*5; px(c,x+2,by+4,16,1,'#2a1d14'); for (let bx = x + 2; bx < x + 17; ){ const bw = 1 + (r() < .4 ? 1 : 0), h = 3 + (r() < .5 ? 1 : 0); px(c,bx,by+4-h,bw,h,spine[Math.floor(r()*spine.length)]); bx += bw + (r() < .15 ? 1 : 0); } } return; }
    // workshop / forge: pegboard of tools, or a big gear
    if (k % 2){ disc(c,cx,wy+8,8,INK); disc(c,cx,wy+8,7,'#8a7f6a'); for (let a = 0; a < 6.28; a += .785) px(c,cx+Math.cos(a)*7-1,wy+8+Math.sin(a)*7-1,3,3,'#8a7f6a'); disc(c,cx,wy+8,3,'#5a5040'); disc(c,cx,wy+8,1,INK); return; }
    px(c,x+1,wy+1,18,15,INK); px(c,x+2,wy+2,16,13,'#5a4636'); for (let yy = wy + 3; yy < wy + 15; yy += 3) for (let xx = x + 3; xx < x + 18; xx += 3) px(c,xx,yy,1,1,'#3a2c22');
    line(c,x+4,wy+12,x+8,wy+4,'#b8bec8'); px(c,x+7,wy+3,3,2,'#b8bec8'); px(c,x+11,wy+4,1,9,'#7a5230'); px(c,x+10,wy+3,3,3,'#8a909c'); px(c,x+15,wy+4,2,8,'#c0461a'); px(c,x+15,wy+11,2,2,'#8a909c'); };
  END OF OLD DUNGEON ART */
  // ---- NOIR kit: dark steel, tinted glass, cable trays, LED strips. Static art only; the live lights are drawn per frame by ciFx() below
  const SD = '#262c3a', SM = '#3a4254', SH = '#566079';   // steel dark / mid / highlight
  const slab = (x, y, w, h, col) => { px(c,x,y,w,h,INK); px(c,x+1,y+1,w-2,h-2,col); px(c,x+1,y+1,w-2,1,shade(col,.3)); };
  const cableRun = (x, y, len, col) => { px(c,x,y,len,2,'#0b0a12'); px(c,x,y,len,1,'#1c2030'); for (let k = 1; k < len; k += 5) px(c,x+k,y,1,1,col); };
  const ventGrate = (x, y) => { px(c,x,y,10,6,INK); px(c,x+1,y+1,8,4,'#171c28'); for (let k = 0; k < 3; k++) px(c,x+1,y+1+k*2,8,1,'#0a0c14'); px(c,x+1,y+5,8,1,'#2c3446'); };
  const puddle = (x, y, T) => { px(c,x+1,y,7,1,'#10182a'); px(c,x,y+1,9,2,'#10182a'); px(c,x+1,y+3,7,1,'#10182a'); px(c,x+2,y+1,3,1,shade(T.lit,-.35)); px(c,x+6,y+2,1,1,shade(T.lit,-.55)); };
  // ---- 3/4-view helpers: everything that stands on the floor gets a top face, a front face and a contact shadow
  const shadowAt = (x, y, w) => { px(c, x + 1, y - 1, w, 2, 'rgba(0,0,0,.42)'); px(c, x + w, y - 3, 2, 3, 'rgba(0,0,0,.25)'); };
  let curZ = null;
  const PROP = {   // each prop has a job (Finance: money kit; Lab: servers + holo; Watchtower: radar kit; Workshop: tools); lights animate in ciFx()
    crate(x, y){ shadowAt(x, y, 12); slab(x,y-12,12,12,SM); px(c,x+1,y-7,10,2,'#c9973a'); for (let k = 0; k < 5; k++) px(c,x+2+k*2,y-7,1,2,INK); px(c,x+9,y-10,2,1,curZ.acc); },
    barrel(x, y){ shadowAt(x, y, 10); slab(x,y-13,10,13,SM); px(c,x+1,y-11,8,1,SH); px(c,x+3,y-9,4,6,'#071018'); px(c,x+4,y-6,2,3,curZ.acc); px(c,x+1,y-2,8,1,SD); },
    toolbox(x, y){ shadowAt(x, y, 12); slab(x,y-10,12,10,SD); px(c,x+1,y-6,10,1,INK); px(c,x+1,y-3,10,1,INK); px(c,x+4,y-8,4,1,SH); px(c,x+4,y-5,4,1,SH); px(c,x+4,y-2,4,1,SH); px(c,x+10,y-9,1,1,curZ.acc); },
    anvil(x, y){ shadowAt(x, y, 12); slab(x+1,y-4,10,4,SD); slab(x+4,y-10,4,6,SM); slab(x-1,y-12,13,3,SM); px(c,x+5,y-8,2,1,curZ.acc); },
    coins(x, y){ shadowAt(x, y, 12); [[0,12],[2,8],[4,4]].forEach(([o,w],i) => { const yy = y - 1 - i*3; px(c,x+o,yy-2,w,3,INK); px(c,x+o+1,yy-1,w-2,1,'#ffb627'); px(c,x+o+1,yy,w-2,1,'#2a2f40'); });
      px(c,x+5,y-9,1,1,'#fff1a8'); px(c,x-2,y-2,2,1,'#2a2f40'); },
    chest(x, y){ shadowAt(x, y, 13); slab(x,y-11,13,11,SD); px(c,x+1,y-11,11,1,'#ffb627'); px(c,x+2,y-8,6,5,'#0a0e18'); px(c,x+3,y-7,4,1,'#2f6a5a'); px(c,x+9,y-8,3,5,INK); px(c,x+10,y-6,1,1,'#ffb627'); },
    bag(x, y){ shadowAt(x, y, 10); slab(x+1,y-12,8,12,SM); px(c,x+2,y-10,6,1,SH); text(c,'$',x+5,y-7,curZ.acc,'center',null); },
    bars(x, y){ shadowAt(x, y, 12); const bar = (bx, by) => { px(c,bx,by-4,7,4,INK); px(c,bx+1,by-3,5,1,'#ffb627'); px(c,bx+1,by-2,5,2,'#6a4a1a'); }; bar(x, y); bar(x + 6, y); bar(x + 3, y - 3); },
    books(x, y){ shadowAt(x, y, 11); [[0,11],[1,9],[0,10],[2,7]].forEach(([o,w],i) => { const yy = y - i*3; slab(x+o,yy-3,w,3,SD); px(c,x+o+1,yy-2,w-5,1,'#0a0e18'); }); },
    candles(x, y){ shadowAt(x, y, 11); px(c,x,y-1,11,1,SD); [[1,7],[5,5],[8,6]].forEach(([o,h]) => { px(c,x+o,y-h,1,h,SH); px(c,x+o-1,y-h-2,3,2,INK); px(c,x+o,y-h-1,1,1,SM); }); },
    orb(x, y){ shadowAt(x, y, 12); slab(x+2,y-4,8,4,SD); disc(c,x+6,y-9,5,INK); disc(c,x+6,y-9,4,'#14243a'); disc(c,x+6,y-9,2,curZ.acc); px(c,x+4,y-11,2,1,'#e8ffff'); curZ.fires.push({x: x+6, y: y-9, orb: true}); },
    runes(x, y){ const cx = x + 7, cy = y - 4; for (let a = 0; a < 6.28; a += .35) px(c, cx + Math.cos(a)*7, cy + Math.sin(a)*3.5, 1, 1, shade(curZ.acc, -.55));
      for (let a = 0; a < 6.28; a += 1.05) px(c, cx + Math.cos(a)*4, cy + Math.sin(a)*2, 1, 1, curZ.acc); px(c, cx, cy, 1, 1, '#e8ffff'); },
    scope(x, y){ shadowAt(x, y, 12); line(c,x+2,y,x+6,y-6,INK); line(c,x+10,y,x+6,y-6,INK); line(c,x+6,y,x+6,y-6,SH);
      disc(c,x+6,y-10,5,INK); disc(c,x+6,y-10,4,SM); disc(c,x+6,y-10,2,'#0a1018'); px(c,x+6,y-10,1,1,curZ.acc); line(c,x+6,y-10,x+11,y-14,SH); },
    beacon(x, y){ shadowAt(x, y, 12); slab(x+1,y-7,10,7,SD); px(c,x+2,y-5,8,1,shade(curZ.acc,-.4)); px(c,x+5,y-14,2,8,SH); px(c,x+4,y-16,4,2,INK); px(c,x+5,y-15,2,1,'#5a1f24'); },
    maptable(x, y){ shadowAt(x, y, 14); slab(x,y-4,14,4,SD); px(c,x,y-10,14,6,INK); px(c,x+1,y-9,12,4,'#0a2230'); for (let k = 3; k < 13; k += 3) px(c,x+k-1,y-9,1,4,'#1c5a6a'); px(c,x+1,y-7,12,1,'#1c5a6a'); px(c,x+10,y-8,1,1,'#ff3b6b'); }};
  // ---- CYBERPUNK JOB KIT: furniture for what each station actually does (static art; tiny live bits are in ciFx by prop key)
  const NP = '#ff2bd6', NC = '#00e5ff', NA = '#ffb627', NG = '#39ff88', NR = '#ff3b4a';
  Object.assign(PROP, {
    candlewall(x, y){ shadowAt(x, y, 14); slab(x,y-19,14,19,'#050d14'); px(c,x+1,y-8,12,1,'#0e2a36'); px(c,x+1,y-13,12,1,'#0e2a36'); [5,8,6,11,7,12].forEach((h, i) => { const col = i % 3 === 1 ? NR : NG; px(c,x+2+i*2,y-3-h,1,h,col); px(c,x+2+i*2,y-4-h,1,1,shade(col,.3)); });
      px(c,x+1,y-17,5,1,NC); px(c,x+1,y-2,12,1,'#12303c'); },
    tripterm(x, y){ shadowAt(x, y, 16); slab(x,y-5,16,5,SD); [[0,'#06241a',NG],[5,'#06161f',NC],[10,'#1f0a1a',NP]].forEach(([o,bg,fg],i) => { px(c,x+o,y-13,6,8,INK); px(c,x+o+1,y-12,4,5,bg); px(c,x+o+1,y-11,3,1,fg); px(c,x+o+1,y-9,2,1,shade(fg,-.4)); px(c,x+o+2,y-5,2,1,SM); }); px(c,x+3,y-3,10,1,'#10151f'); },
    tape(x, y){ shadowAt(x, y, 12); slab(x+1,y-7,10,7,SM); px(c,x+2,y-6,8,1,SH); px(c,x+3,y-5,6,1,'#05100c'); px(c,x+9,y-4,1,1,NG);
      px(c,x+4,y-14,5,7,'#d9d6c8'); px(c,x+4,y-14,5,1,'#fff'); for (let k = 0; k < 3; k++) px(c,x+5,y-12+k*2,3,1,k === 1 ? NR : '#7a8a7e'); px(c,x+8,y+1,3,1,'#d9d6c8'); px(c,x+10,y+2,2,1,'#b9b6a8'); },
    pnl(x, y){ shadowAt(x, y, 8); px(c,x+3,y-14,2,14,INK); px(c,x+3,y-14,1,13,SH); slab(x-3,y-21,16,8,'#02080a'); px(c,x-2,y-20,14,1,'#0b2a1c'); for (let k = 0; k < 4; k++) px(c,x-1+k*3,y-18,2,3,k & 1 ? NR : NG); px(c,x-1,y-15,13,1,shade(NG,-.5)); },
    stacks(x, y){ shadowAt(x, y, 13); for (let k = 0; k < 4; k++){ slab(x,y-6-k*6,13,6,k & 1 ? SD : SM); px(c,x+2,y-4-k*6,7,1,'#05080e'); px(c,x+10,y-4-k*6,1,1,[NC,NP,NA,NG][k]); } px(c,x+1,y-26,11,2,'#a89a78'); px(c,x+3,y-27,6,1,'#d8cba8'); px(c,x-2,y-3,2,2,INK); px(c,x-3,y-1,3,1,'#0b0a12'); },
    magnify(x, y){ shadowAt(x, y, 12); slab(x+1,y-3,8,3,SD); line(c,x+4,y-3,x+4,y-12,SH); line(c,x+4,y-12,x+9,y-14,SH); disc(c,x+9,y-9,5,INK); disc(c,x+9,y-9,4,'#0b2630'); disc(c,x+9,y-9,2,'#124a5a'); px(c,x+7,y-11,2,1,'#e8ffff'); px(c,x+2,y-6,3,2,'#d8cba8'); },
    drawers(x, y){ shadowAt(x, y, 13); slab(x,y-18,13,18,'#232b36'); for (let k = 0; k < 4; k++){ px(c,x+1,y-17+k*4,11,3,INK); px(c,x+2,y-16+k*4,9,1,SM); px(c,x+5,y-15+k*4,3,1,'#d8cba8'); px(c,x+6,y-16+k*4,1,1,k % 2 ? NA : NC); } px(c,x+9,y-9,3,1,'#b8b098'); },
    strings(x, y){ shadowAt(x, y, 15); slab(x,y-17,15,17,'#2a1d18'); px(c,x+1,y-16,13,15,'#4a3326'); [[2,-14,'#e8e0b8'],[9,-15,'#ffd0e8'],[5,-9,'#b8e8ff'],[10,-8,'#e8e0b8'],[2,-5,'#c8ffd0']].forEach(([a,b,col]) => { px(c,x+a,y+b,4,3,col); px(c,x+a+1,y+b-1,1,1,NR); });
      line(c,x+3,y-13,x+10,y-13,NR); line(c,x+10,y-13,x+6,y-8,NR); line(c,x+6,y-8,x+11,y-7,NR); line(c,x+6,y-8,x+3,y-4,NR); },
    bench(x, y){ shadowAt(x, y, 16); slab(x,y-6,16,6,SM); px(c,x+1,y-7,14,1,SH); px(c,x+2,y-14,5,7,INK); px(c,x+3,y-13,3,5,'#102a22'); px(c,x+4,y-12,1,3,NG); px(c,x+9,y-9,5,2,'#9aa4b4'); px(c,x+12,y-11,1,2,'#9aa4b4'); px(c,x+1,y-4,3,1,INK); px(c,x+13,y-4,2,1,NA); },
    stamps(x, y){ shadowAt(x, y, 12); slab(x,y-3,12,3,'#1a1018'); px(c,x+1,y-2,10,1,'#6a1a2a'); [[1,NR],[5,NG],[9,NA]].forEach(([o,col]) => { px(c,x+o,y-8,3,5,INK); px(c,x+o,y-9,3,2,'#6a4a2e'); px(c,x+o+1,y-6,1,2,col); px(c,x+o+1,y-10,1,1,'#8a6a42'); }); },
    rejbin(x, y){ shadowAt(x, y, 12); px(c,x,y-11,12,11,INK); px(c,x+1,y-10,10,9,'#4a1018'); px(c,x+1,y-10,10,1,NR); px(c,x+1,y-1,10,1,'#2a0a10'); text(c,'REJ',x+6,y-7,'#ffd0d0','center',null); for (const [dx, dy] of [[1,-13],[5,-14],[8,-12]]){ px(c,x+dx,y+dy,3,3,'#d9d6c8'); px(c,x+dx+1,y+dy+1,1,1,NR); } px(c,x+11,y-4,2,3,INK); px(c,x+12,y-3,1,1,NR); },
    typewriter(x, y){ shadowAt(x, y, 13); slab(x,y-6,13,6,SD); slab(x+2,y-9,9,3,SM); for (let k = 0; k < 4; k++) px(c,x+2+k*2,y-4,1,1,SH); px(c,x+3,y-17,7,9,'#e4dfc8'); px(c,x+3,y-17,7,1,'#fff'); for (let k = 0; k < 3; k++) px(c,x+4,y-15+k*2,5,1,k === 2 ? '#8a8576' : '#4a4a58'); px(c,x+11,y-9,2,1,NA); },
    paperdrift(x, y){ for (let k = 0; k < 7; k++){ const sx = x + (k * 5) % 14, sy = y - (k * 3) % 7; px(c,sx,sy,4,3,'rgba(0,0,0,.35)'); px(c,sx,sy-1,4,2,k % 3 ? '#d9d6c8' : '#b8b2a0'); px(c,sx+1,sy-1,2,1,'#6a6a78'); } px(c,x+3,y-10,3,2,'#d9d6c8'); px(c,x+8,y-7,2,2,'#e8e4d0'); },
    decks(x, y){ shadowAt(x, y, 16); slab(x,y-5,16,5,SD); [[1,NC],[10,NP]].forEach(([o,col]) => { disc(c,x+o+2,y-9,3,INK); disc(c,x+o+2,y-9,2,'#14181f'); px(c,x+o+2,y-9,1,1,col); }); px(c,x+7,y-10,3,5,INK); px(c,x+8,y-9,1,3,NA); px(c,x+1,y-3,14,1,'#0b0a12'); },
    speaker(x, y){ shadowAt(x, y, 11); slab(x,y-18,11,18,'#1a1d28'); disc(c,x+5,y-13,3,INK); disc(c,x+5,y-13,2,SM); px(c,x+5,y-13,1,1,SH); disc(c,x+5,y-5,4,INK); disc(c,x+5,y-5,3,SD); disc(c,x+5,y-5,1,SM); px(c,x+1,y-17,2,1,NP); },
    spaghetti(x, y){ const cols = [NC, NP, NA, NG, '#8a8fa0']; for (let k = 0; k < 5; k++){ const oy = y - k * 2; line(c,x,oy,x+5,oy-3,'#0b0a12'); line(c,x+5,oy-3,x+10,oy+1,cols[k]); line(c,x+10,oy+1,x+14,oy-2,'#0b0a12'); } px(c,x+14,y-8,3,2,SM); px(c,x-2,y-1,3,2,INK); },
    blueprint(x, y){ shadowAt(x, y, 16); slab(x+1,y-4,3,4,SD); slab(x+12,y-4,3,4,SD); px(c,x,y-11,16,7,INK); px(c,x+1,y-10,14,5,'#0e3a6a'); for (let k = 2; k < 15; k += 3) px(c,x+k,y-10,1,5,'#1a5a98'); px(c,x+1,y-8,14,1,'#1a5a98'); px(c,x+4,y-9,7,3,'#6ac0ff'); px(c,x+5,y-8,5,1,'#0e3a6a'); },
    toolrack(x, y){ shadowAt(x, y, 14); slab(x,y-18,14,18,SD); px(c,x+1,y-12,12,1,INK); px(c,x+1,y-6,12,1,INK); line(c,x+3,y-16,x+3,y-9,SH); px(c,x+2,y-17,3,2,SH); px(c,x+6,y-16,2,7,'#c0461a'); px(c,x+9,y-16,1,6,SH); px(c,x+8,y-10,3,2,SH); px(c,x+2,y-10,4,3,NA); px(c,x+8,y-4,4,2,SH); px(c,x+2,y-4,5,1,SH); },
    model(x, y){ shadowAt(x, y, 14); slab(x,y-3,14,3,'#1a1d28'); for (let k = 0; k < 3; k++) px(c,x+2+k*4,y-14,1,11,'#8a909c'); px(c,x+2,y-14,9,1,'#8a909c'); px(c,x+2,y-9,9,1,'#8a909c'); slab(x+3,y-8,4,5,'#3a4a5a'); px(c,x+4,y-6,1,1,NA); px(c,x+9,y-17,3,3,NA); line(c,x+10,y-14,x+10,y-10,'#6a4a1a'); },
    radar(x, y){ shadowAt(x, y, 14); slab(x+3,y-4,8,4,SD); px(c,x+6,y-9,2,5,SH); disc(c,x+7,y-14,7,INK); disc(c,x+7,y-14,6,'#06161c'); disc(c,x+7,y-14,4,'#0a2a34'); disc(c,x+7,y-14,2,'#0a2a34'); px(c,x+1,y-14,13,1,'#0f4350'); px(c,x+7,y-20,1,13,'#0f4350'); },
    antfeed(x, y){ shadowAt(x, y, 10); px(c,x+4,y-24,2,24,INK); px(c,x+4,y-24,1,23,SH); [[-2,-22,6],[0,-17,10],[1,-12,8]].forEach(([o,yy,w]) => { px(c,x+4-w/2+o,y+yy,w,1,SH); px(c,x+4-w/2+o,y+yy-1,1,2,SH); px(c,x+3+w/2+o,y+yy-1,1,2,SH); }); slab(x,y-6,10,6,SD); px(c,x+2,y-4,2,1,NC); px(c,x+6,y-4,2,1,NP); px(c,x+4,y-25,2,1,NR); },
    patchbay(x, y){ shadowAt(x, y, 16); slab(x,y-14,16,14,SD); for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 6; cc++){ px(c,x+2+cc*2,y-12+rr*4,1,1,'#05080e'); } [[3,-12,NC],[7,-8,NP],[5,-4,NA],[11,-12,NG]].forEach(([a,b,col]) => { line(c,x+a,y+b,x+a+3,y+b+4,col); }); px(c,x+13,y-12,2,1,NG); px(c,x+13,y-8,2,1,NR); },
    case(x, y){ shadowAt(x, y, 14); slab(x,y-4,14,4,SD); px(c,x,y-16,14,12,INK); px(c,x+1,y-15,12,10,'rgba(0,229,255,.16)'); px(c,x+1,y-15,12,1,'rgba(220,255,255,.5)'); px(c,x+1,y-15,1,10,'rgba(220,255,255,.3)'); px(c,x+3,y-12,3,2,'#c9ccd8'); px(c,x+2,y-11,5,2,'#c9ccd8'); px(c,x+3,y-9,3,1,'#c9ccd8'); px(c,x+9,y-9,3,3,NP); px(c,x+10,y-12,2,1,NA); px(c,x+2,y-6,10,1,SM); },
    pricescreen(x, y){ shadowAt(x, y, 14); slab(x,y-16,14,16,SD); px(c,x+1,y-15,12,11,'#05100e'); px(c,x+2,y-14,8,1,NC); text(c,'$',x+3,y-11,NG,'left',null); px(c,x+7,y-11,5,1,NG); px(c,x+7,y-9,3,1,shade(NG,-.4)); px(c,x+9,y-7,3,1,NR); line(c,x+2,y-5,x+5,y-7,NR); px(c,x+5,y-2,4,1,NA); },
    holo(x, y){ shadowAt(x, y, 14); slab(x+2,y-3,10,3,SD); px(c,x+4,y-4,6,1,curZ.acc); const nm = curZ.st.bot.name, a = curZ.acc; px(c,x+1,y-20,12,15,rgba(a,.1)); px(c,x,y-21,14,1,rgba(a,.5)); px(c,x,y-6,14,1,rgba(a,.5));
      if (/trad/.test(nm)){ [3,7,5,10,8].forEach((h, i) => { px(c,x+2+i*2,y-6-h,1,h,i % 2 ? NR : NG); }); line(c,x+2,y-9,x+12,y-18,a); }
      else if (/school/.test(nm)){ px(c,x+2,y-17,10,9,rgba('#e8e0b8',.55)); px(c,x+7,y-17,1,9,rgba(a,.8)); for (let k = 0; k < 3; k++){ px(c,x+3,y-15+k*2,3,1,rgba(a,.7)); px(c,x+8,y-15+k*2,3,1,rgba(a,.7)); } }
      else { px(c,x+3,y-18,8,11,rgba('#e8e0b8',.5)); px(c,x+4,y-16,6,1,rgba(a,.8)); for (let k = 0; k < 4; k++) px(c,x+4,y-14+k*2,k === 3 ? 3 : 6,1,rgba(a,.55)); px(c,x+8,y-9,2,2,rgba(NP,.8)); } },
    crt(x, y){ shadowAt(x, y, 13); slab(x,y-13,13,13,'#8a8070'); px(c,x+1,y-12,11,9,INK); px(c,x+2,y-11,9,7,'#06200f'); px(c,x+3,y-10,5,1,NG); px(c,x+3,y-8,3,1,shade(NG,-.35)); px(c,x+3,y-6,6,1,shade(NG,-.5)); px(c,x+10,y-2,2,1,NR); px(c,x+1,y-2,6,1,'#5a5242'); px(c,x+11,y-14,1,2,SH); },
    rackmini(x, y){ shadowAt(x, y, 11); slab(x,y-20,11,20,SD); for (let k = 0; k < 5; k++){ px(c,x+1,y-18+k*4,9,3,INK); px(c,x+2,y-17+k*4,2,1,[NG,NC,NA,NP,NG][k]); px(c,x+5,y-17+k*4,4,1,'#18202c'); } px(c,x-2,y-2,3,1,'#0b0a12'); px(c,x-3,y-3,1,2,NP); px(c,x+11,y-8,3,1,'#0b0a12'); px(c,x+13,y-12,1,5,NC); } });
  const PROPS = {vault: ['coins','chest','bag','bars'], lab: ['books','candles','orb','runes'], tower: ['scope','beacon','maptable','crate'],
                 workshop: ['crate','toolbox','barrel','anvil'], forge: ['anvil','barrel','crate','toolbox']};
  const JOBS = [[/chrome|hearts|gleam/, ['case','pricescreen','case','case']], [/paperbot|paper bot|trade-?bot|ledger/, ['candlewall','tripterm','tape','pnl']], [/opend|tunnel|wire|tower/, ['radar','antfeed','patchbay','crate']], [/coach|check|inspect|qa|warden/, ['bench','stamps','rejbin','books']],
    [/claude-trad/, ['holo','tripterm','pnl','candles']], [/claude-school|school/, ['holo','books','stacks','candles']], [/claude-research|research|archiv|lantern/, ['stacks','magnify','drawers','strings']], [/writ|quill|scribe|news|report/, ['typewriter','paperdrift','books','drawers']],
    [/vinyl|dj|music|deck|synth/, ['decks','speaker','spaghetti','speaker']], [/build|forge|architect|claude-app|app|pip/, ['blueprint','toolrack','model','anvil']], [/chrome|hearts|gleam/, ['case','pricescreen','case','case']], [/shell|burrow/, ['crt','rackmini','spaghetti','rackmini']]];
  const jobList = b => { const s = (b.name + ' ' + (b.label || '')).toLowerCase(), j = JOBS.find(q => q[0].test(s)); return j ? j[1] : null; };
  // per-theme floor: vault = dark glass, lab = cold grating, tower = perforated plate, workshop/forge = diamond plate (all with a dim accent seam)
  const floorTile = (theme, T, tx, ty, w_, h_, i, j) => {
    const v = shade((i + j) & 1 ? T.a : T.b, -.22 + (r() - .5) * .06); px(c,tx,ty,w_,h_,v); px(c,tx,ty,w_,1,shade(v,.16));
    if (theme === 'vault'){ if ((i + j) % 5 === 0) px(c, tx + w_ - 3, ty + 1, 2, 1, shade(T.lit, -.65)); if ((i + j) % 4 === 0) px(c, tx, ty + h_ - 1, w_, 1, shade(T.lit, -.78)); return; }
    if (theme === 'lab'){ px(c,tx+1,ty+2,w_-2,1,'#0a0c14'); px(c,tx+1,ty+5,w_-2,1,'#0a0c14'); px(c,tx+1,ty+3,w_-2,1,shade(T.lit,-.8)); return; }
    if (theme === 'tower'){ for (const [ox, oy] of [[2,2],[5,2],[2,5],[5,5]]) px(c,tx+ox,ty+oy,1,1,'#0a0c14'); return; }
    if (theme === 'workshop' || theme === 'forge'){ px(c,tx+1,ty+h_-2,3,1,shade(v,.12)); px(c,tx+4,ty+2,3,1,shade(v,.12)); if (((i + j) & 1) === 0){ px(c,tx+1,ty+1,1,1,SH); px(c,tx+w_-2,ty+h_-2,1,1,SH); } return; }
    px(c,tx,ty+h_-1,w_,1,shade(v,-.2)); if ((i * 3 + j) % 6 === 0) px(c, tx + 2, ty + h_ - 2, w_ - 4, 1, shade(T.lit, -.7)); };
  // wall decorations, one 20px slot each: every one has a job (its live part is registered in z.cy and drawn by ciFx)
  const wallDecor = (z, T, x, wy, k) => { const cx = x + 10, bn = z.st.bot.name;
    (z.decor || (z.decor = [])).push({k: z.theme === 'tower' ? (k % 4 === 2 ? 'banner' : 'window') : z.theme === 'vault' ? (k % 2 ? 'board' : 'gauge') : z.theme === 'lab' ? (k % 3 === 2 ? 'potion' : 'shelf') : (k % 2 ? 'gear' : 'pegboard'), x: cx, y: wy});
    if (z.theme === 'tower'){
      if (k % 4 === 2){ slab(cx-6,wy+1,13,13,'#0a1018'); disc(c,cx,wy+8,5,INK); disc(c,cx,wy+8,4,'#08202a'); px(c,cx-4,wy+8,9,1,'#144a58'); px(c,cx,wy+4,1,9,'#144a58'); px(c,cx-6,wy+14,13,2,SD); z.cy.push({t: 'scope', x: cx, y: wy + 8}); return; }   // radar scope (sweeps while the watcher runs)
      px(c,cx-6,wy+1,13,15,INK); px(c,cx-5,wy+2,11,13,'#0e1830'); for (const [bx, bh] of [[-5,5],[-3,8],[-1,4],[1,7],[3,5]]){ px(c,cx+bx,wy+14-bh,2,bh,'#131f3e'); px(c,cx+bx,wy+15-bh,1,1,'#ffb627'); }
      z.windows.push({x: cx, y: wy + 3}); px(c,cx,wy+2,1,13,SD); px(c,cx-5,wy+8,11,1,SD); px(c,cx-7,wy+15,15,2,SM); px(c,cx-7,wy+17,15,1,INK); return; }      // tinted glass onto the night skyline
    if (z.theme === 'vault'){
      if (k % 2){ px(c,x+1,wy+1,19,13,SH); px(c,x+2,wy+2,17,11,INK); px(c,x+3,wy+3,15,9,'#05120c'); px(c,x+3,wy+7,15,1,'#0f2418');
        z.tickers.push({x: x+3, y: wy+3, w: 15, h: 9}); px(c,x+6,wy+14,2,3,INK); px(c,x+13,wy+14,2,3,INK); return; }   // live price board
      if (bn === 'opend'){ slab(x+2,wy+1,16,15,SD); for (let rr = 0; rr < 4; rr++){ px(c,x+3,wy+2+rr*3,14,2,INK); px(c,x+3,wy+3+rr*3,14,1,'#10151f'); } z.cy.push({t: 'rack', port: 1, x: x + 4, y: wy + 3, rows: 4, cols: 5, dy: 3}); return; }   // router rack: ports go red when OpenD is down
      disc(c,cx,wy+8,8,INK); disc(c,cx,wy+8,7,SM); disc(c,cx,wy+8,5,SD); for (let a = 0; a < 6.28; a += 1.57) line(c,cx,wy+8,cx+Math.cos(a)*5,wy+8+Math.sin(a)*5,SH);
      disc(c,cx,wy+8,1,'#ffb627'); px(c,cx-6,wy+4,1,2,SH); px(c,cx-6,wy+11,1,2,SH); return; }       // hex-ring vault hatch
    if (z.theme === 'lab'){
      if (k % 3 === 2){ px(c,x+1,wy+12,18,3,INK); px(c,x+2,wy+12,16,1,SM); [[3,T.lit],[8,'#ff2bd6'],[13,'#4fa3ff']].forEach(([o,col]) => { px(c,x+o,wy+2,5,10,INK); px(c,x+o+1,wy+4,3,7,shade(col,-.45)); px(c,x+o+1,wy+4,1,7,shade(col,-.1)); px(c,x+o+2,wy+1,1,2,SH); }); return; }   // coolant tubes
      slab(x+2,wy,16,17,SD); for (let rr = 0; rr < 4; rr++){ px(c,x+3,wy+1+rr*4,14,3,INK); px(c,x+3,wy+3+rr*4,14,1,'#10151f'); } z.cy.push({t: 'rack', x: x + 4, y: wy + 2, rows: 4, cols: 5, dy: 4}); return; }   // server rack (lights blink faster while the session works)
    if (z.theme === 'hub'){ px(c,cx-6,wy+1,13,15,INK); px(c,cx-5,wy+2,11,13,SM); px(c,cx-4,wy+4,9,7,'#06181c'); px(c,cx-4,wy+12,9,2,SD); z.cy.push({t: 'pod', x: cx - 4, y: wy + 4, w: 9, h: 7}); return; }   // capsule pod: lit while the agent is busy
    if (z.theme === 'guild'){ slab(x+1,wy+7,18,9,SD); for (let i = 0; i < 6; i++){ px(c,x+3+i*3,wy+9,1,5,INK); px(c,x+2+i*3,wy+10+(i % 3),3,1,SH); } px(c,cx-7,wy,15,5,INK); px(c,cx-6,wy+1,13,3,'#2a0a10'); z.cy.push({t: 'onair', x: cx - 6, y: wy + 1, w: 13, h: 3}); return; }   // mixing desk + ON AIR light
    // workshop / forge: robotic arm over the bench, or a tool wall
    if (k % 2){ slab(cx-6,wy+12,13,4,SD); line(c,cx-3,wy+12,cx+1,wy+5,SH); line(c,cx+1,wy+5,cx+5,wy+9,SH); disc(c,cx+1,wy+5,2,INK); disc(c,cx+1,wy+5,1,SM); px(c,cx+4,wy+9,3,3,INK); px(c,cx+5,wy+10,1,1,'#ff9f1c'); z.cy.push({t: 'arm', x: cx + 5, y: wy + 12}); return; }
    slab(x+1,wy+1,18,15,SD); for (let yy = wy + 3; yy < wy + 15; yy += 3) for (let xx = x + 3; xx < x + 18; xx += 3) px(c,xx,yy,1,1,'#10151f');
    line(c,x+4,wy+12,x+8,wy+4,SH); px(c,x+7,wy+3,3,2,SH); px(c,x+11,wy+4,1,9,SM); px(c,x+10,wy+3,3,3,SH); px(c,x+15,wy+4,2,8,'#c0461a'); px(c,x+15,wy+11,2,2,SH); };
  // wide wall panels (take two slots): the Lab terminal wall and the paper bot's trade monitors
  const wideDecor = (z, T, x, wy, k, avail) => { const bn = z.st.bot.name;
    if (z.theme === 'lab' && !z.wide && avail >= 40){ z.wide = 1; slab(x,wy+1,38,15,SD); px(c,x+2,wy+3,34,11,'#06121a'); z.cy.push({t: 'term', x: x + 2, y: wy + 3, w: 34, h: 11}); z.decor.push({k: 'shelf', x: x + 19, y: wy}); return 40; }
    if (z.theme === 'vault' && bn === 'paperbot' && !z.wide && avail >= 50){ z.wide = 1; slab(x,wy+1,24,14,SD); slab(x+25,wy+1,24,14,SD); z.cy.push({t: 'trade', x: x + 1, y: wy + 3}); z.decor.push({k: 'board', x: x + 24, y: wy}); return 52; }
    return 0; };
  if (VIEW === 'city') return buildCity(c, r);
  // ---- one room per machine: themed floor, back wall with decor, a name plaque, a work lamp, side walls and a front door onto the hallway
  const drawRoom = rm => {
    const T = THEMES[rm.theme], st = rm.st, x0 = rm.x, w = rm.w, fy = rm.y + WALLH, fy1 = rm.y + rm.h;
    rm.torches = []; rm.fires = []; rm.tickers = []; rm.windows = []; rm.decor = []; rm.props = []; rm.cy = []; rm.wide = 0; rm.acc = T.lit; curZ = rm;
    px(c, x0 + 3, fy, w - 6, fy1 - fy, shade(T.a, -.5));
    for (let ty = fy, j = 0; ty < fy1; ty += TILE, j++) for (let tx = x0 + 3, i = 0; tx < x0 + w - 3; tx += TILE, i++){
      const tw_ = Math.min(TILE, x0 + w - 3 - tx) - 1, th = Math.min(TILE, fy1 - ty) - 1; if (tw_ < 1 || th < 1) continue; floorTile(rm.theme, T, tx, ty, tw_, th, i, j); }
    if (rm.theme !== 'vault'){ const nd = Math.max(1, Math.floor(w * (fy1 - fy) / 5200));   // floor clutter with a job: cable runs, vent grates, coolant spills (the vault floor stays clean)
      for (let k = 0; k < nd; k++){ const dx = Math.round(x0 + 6 + r()*(w - 18)), dy = Math.round(fy + 4 + r()*Math.max(1, fy1 - fy - 10)), kind = r();
        if (kind < .45) cableRun(dx, dy, 10 + Math.floor(r()*14), T.lit); else if (kind < .7) ventGrate(dx, dy); else puddle(dx, dy, T); } }
    for (let k = 0; k < 6; k++) px(c, x0 + 3, fy + k*2, w - 6, 2, `rgba(0,0,0,${(.5 - k*.08).toFixed(2)})`);
    for (let k = 0; k < 4; k++){ const a = (.4 - k*.09).toFixed(2); px(c, x0 + 3 + k*2, fy, 2, fy1 - fy, `rgba(0,0,0,${a})`); px(c, x0 + w - 5 - k*2, fy, 2, fy1 - fy, `rgba(0,0,0,${a})`); }
    glowAt(c, x0 + Math.round(w/2), Math.round((fy + fy1)/2), Math.round(Math.max(w, fy1 - fy)/1.6), T.lit, .07);
    px(c, x0 + 3, fy, w - 6, 3, '#0b0a12'); px(c, x0 + 3, fy, w - 6, 1, '#1c2030'); for (let sx = x0 + 6; sx < x0 + w - 8; sx += 6) px(c, sx, fy + 1, 2, 1, (sx >> 2) & 1 ? shade(T.lit, -.4) : '#2a3040');   // cable tray along the back wall
    if (rm.theme === 'forge' || rm.theme === 'workshop'){ px(c, x0 + 3, fy + 3, w - 6, 2, INK); px(c, x0 + 4, fy + 3, w - 8, 1, '#5a2410'); rm.cy.push({t: 'molten', x: x0 + 4, y: fy + 3, w: w - 8}); }   // molten channel (glows while the station works)
    nrFloor(c, rm, T, r);
    { const job = jobList(st.bot), list = job || PROPS[rm.theme] || PROPS.workshop, max = MXL() - 6;
      for (let lx = 28, k = 0; lx + 14 <= max; lx += 22, k++){ const pk = list[(k + (job ? 0 : st.bot.name.length)) % list.length], pxx = L(st, lx, 14), pyy = st.y + 33 + (k % 2 ? 8 : 0); PROP[pk](pxx, pyy); rm.props.push({k: pk, x: pxx, y: pyy}); } }
    px(c, x0, rm.y, w, WALLH, INK);
    px(c, x0 + 1, rm.y + 1, w - 2, 3, SM); px(c, x0 + 1, rm.y + 1, w - 2, 1, SH); px(c, x0 + 1, rm.y + 2, w - 2, 1, shade(T.lit, -.8)); px(c, x0 + 1, rm.y + 4, w - 2, 1, INK);   // ceiling cap with the LED slot (ciFx lights it from the station's state)
    px(c, x0 + 1, rm.y + 5, w - 2, WALLH - 8, shade(T.wall[0], -.15));
    for (let sx = x0 + 13; sx < x0 + w - 2; sx += 24){ px(c, sx, rm.y + 5, 1, WALLH - 8, INK); px(c, sx + 1, rm.y + 5, 1, WALLH - 8, shade(T.wall[1], -.1)); px(c, sx - 1, rm.y + 6, 1, 1, SH); px(c, sx - 1, rm.y + WALLH - 5, 1, 1, SH); }   // steel panel seams + rivets
    px(c, x0, rm.y + WALLH - 3, w, 2, '#161a26'); for (let sx = x0 + 4; sx < x0 + w - 3; sx += 7) px(c, sx, rm.y + WALLH - 3, 1, 1, shade(T.lit, -.35)); px(c, x0, rm.y + WALLH - 1, w, 1, INK);
    if (rm.theme === 'tower') for (let mx = x0 + 9; mx < x0 + w - 7; mx += 20){ px(c, mx, rm.y - 5, 1, 6, SH); px(c, mx - 1, rm.y - 6, 3, 1, INK); rm.cy.push({t: 'ant', x: mx, y: rm.y - 6}); }   // antennas through the ceiling
    const nameW = tw(fit(st.bot.label, w - 44)) + 8; px(c, x0 + 5, rm.y + 6, nameW, 9, INK); px(c, x0 + 6, rm.y + 7, nameW - 2, 7, shade(T.wall[0], -.35)); px(c, x0 + 6, rm.y + 7, nameW - 2, 1, shade(T.lit, -.45)); px(c, x0 + 6, rm.y + 13, nameW - 2, 1, shade(T.lit, -.6));
    const lampX = x0 + w - 23; px(c, lampX, rm.y + 5, 16, 14, INK); px(c, lampX + 1, rm.y + 6, 14, 12, '#140f1c');
    for (let sx = x0 + 9 + nameW, k = 0, ex = lampX - 3; sx + 8 <= ex; ){
      if (k % 3 === 0){ const tx = sx + 4; rm.cy.push({t: 'lamp', x: tx}); px(c, tx - 1, rm.y + 12, 3, 4, INK); px(c, tx, rm.y + 13, 1, 2, SD); px(c, tx, rm.y + 12, 1, 1, shade(T.lit, -.5)); sx += 10; k++; continue; }
      if (sx + 20 > ex) break; const wd_ = wideDecor(rm, T, sx, rm.y + 5, k, ex - sx); if (wd_){ sx += wd_; k++; continue; } wallDecor(rm, T, sx, rm.y + 5, k); sx += 22; k++; }
    for (const sx of [x0, x0 + w - 3]){ px(c, sx, rm.y, 3, rm.h + 5, INK); px(c, sx + 1, rm.y + 1, 1, rm.h + 3, shade(T.wall[2], .2)); }
    px(c, x0 + 2, fy, 1, fy1 - fy, T.wall[0]); px(c, x0 + w - 3, fy, 1, fy1 - fy, T.wall[0]);
    px(c, x0, fy1, w, 5, INK); px(c, x0 + 1, fy1 + 1, w - 2, 1, shade(T.wall[2], .2)); px(c, x0 + 1, fy1 + 2, w - 2, 2, T.wall[1]);
    for (let sx = x0 + 4; sx < x0 + w - 2; sx += 7) px(c, sx, fy1 + 2, 1, 2, T.wall[0]);
    const dx = rm.door.x; px(c, dx - 6, fy1, 12, 5, '#10141e'); px(c, dx - 5, fy1 + 1, 10, 1, shade(T.lit, -.6));
    for (const jx of [dx - 9, dx + 6]){ px(c, jx, fy1 - 3, 3, 8, INK); px(c, jx + 1, fy1 - 2, 1, 6, shade(T.wall[2], .25)); }
    const n2 = spotOf(st, 'nest'); for (let dy = -5; dy <= 5; dy++){ const ww = Math.round(8 * Math.sqrt(Math.max(0, 1 - (dy/5.6)**2))); px(c, n2.x - ww, n2.y + dy, 2*ww + 1, 1, Math.abs(dy) > 3 || ww < 3 ? '#2a3550' : '#0b0d16'); }
    px(c, n2.x - 6, n2.y - 5, 12, 1, shade(T.lit, -.4)); px(c, n2.x - 4, n2.y + 5, 8, 1, '#10141e');
    const bp = L(st, 6, 2); px(c, bp, st.y + 16, 2, 14, INK); px(c, bp, st.y + 16, 1, 13, SH); px(c, bp + 2, st.y + 28, 2, 2, 'rgba(0,0,0,.4)');
    nrWall(c, rm, T, st, n2, nameW);
  };
  // ---- the building shell: plank hallways between the rooms, a lobby with a runner carpet, and the exit back to the city
  const sh = G.shell, zn = G.zones && G.zones.find(z => z.g === VIEW);
  if (!sh) return;   // no shell shadow: skip shell-dependent drawing
  if (!zn || !G.back || !G.exit) return;   // layout not built yet: skip this frame
  const zT = THEMES[zn.theme];
  px(c, sh.x, sh.y, sh.w, sh.h, INK);
  for (let yy = sh.y + 3; yy < sh.y + sh.h - 3; yy += 4){ px(c, sh.x + 3, yy, sh.w - 6, Math.min(4, sh.y + sh.h - 3 - yy), (yy >> 2) & 1 ? '#1a1f2c' : '#171b27'); px(c, sh.x + 3, yy + 3, sh.w - 6, 1, '#10131c'); }
  for (const k of [0, sh.w - 3]){ px(c, sh.x + k, sh.y, 3, sh.h, INK); px(c, sh.x + k + 1, sh.y + 1, 1, sh.h - 2, shade(zT.wall[2], .2)); }
  px(c, sh.x + 1, sh.y + 1, sh.w - 2, 1, shade(zT.wall[2], .2)); px(c, sh.x, sh.y + sh.h - 3, sh.w, 3, INK); px(c, sh.x + 1, sh.y + sh.h - 2, sh.w - 2, 1, shade(zT.wall[2], .2));
  const lb = G.lobby, ry = lb.y + Math.floor(lb.h/2) - 3;
  px(c, lb.x + 4, ry, lb.w - 8, 7, '#0c1018'); px(c, lb.x + 4, ry, lb.w - 8, 1, shade(zT.lit, -.3)); px(c, lb.x + 4, ry + 6, lb.w - 8, 1, shade(zT.lit, -.3));   // LED runner in the lobby
  for (let xx = lb.x + 9; xx < lb.x + lb.w - 9; xx += 9){ px(c, xx, ry + 3, 3, 1, shade(zT.lit, -.45)); px(c, xx + 1, ry + 2, 1, 3, shade(zT.lit, -.45)); }
  const ex = G.exit, eb = sh.y + sh.h - 3; px(c, ex.x, eb, ex.w, 3, '#06040a'); px(c, ex.x + 2, eb - 3, ex.w - 4, 3, '#4a3a2a'); px(c, ex.x - 2, eb - 2, 2, 5, shade(zT.wall[2], .3)); px(c, ex.x + ex.w, eb - 2, 2, 5, shade(zT.wall[2], .3));
  text(c, '< TO CITY', ex.x + Math.floor(ex.w/2), sh.y + sh.h + 2, '#7cf0a0', 'center');
  px(c, 0, 0, G.W, HDR - 1, '#16111f'); px(c, 0, HDR - 1, G.W, 1, INK); box(c, G.back.x, G.back.y, G.back.w, G.back.h, '#2c2238');
  for (const f of G.ftags || []){   // floor signs: "NETWORK ROOM" on a little plaque with a rail running across the floor
    const s = fit(f.name, sh.w - 20), pw = tw(s) + 6, fx = sh.x + 5;
    px(c, fx + pw, f.y + 4, sh.w - 10 - pw, 1, shade(zT.wall[2], .1)); box(c, fx, f.y, pw, 8, '#2c2238'); text(c, s, fx + 3, f.y + 2, zT.lit);
    if (f.empty && f.empty.art) drawStudio(c, f.empty);
    else if (f.empty && f.empty.war) ldStatic(c, f.empty);
    else if (f.empty && f.empty.news) nwStatic(c, f.empty);
    else if (f.empty && f.empty.wire) wrStatic(c, f.empty);
    else if (f.empty){ const e = f.empty; px(c, e.x, e.y, e.w, e.h, INK); px(c, e.x + 1, e.y + 1, e.w - 2, e.h - 2, '#16111f');
      for (let xx = e.x + 4; xx < e.x + e.w - 4; xx += 6) px(c, xx, e.y + e.h - 4, 3, 1, '#2a2236');
      text(c, 'EMPTY FLOOR', e.x + Math.floor(e.w/2), e.y + Math.floor(e.h/2) - 3, '#6a6080', 'center'); } }
  for (const rm of G.rooms) drawRoom(rm);
}
// ---- CYBERPUNK NOIR dressing (static, baked once per room): grime + oil + litter on the floor, then neon, pipes, rain windows, light pools, family photo, keepsakes
const rmWet = () => typeof WXS !== 'undefined' && Math.max(WXS.rain || 0, WXS.storm || 0) > .08;   // same rain/storm test the city uses: porthole rain streaks only draw while it is raining
const NR_NEON = ['#ff2bd6', '#00e5ff', '#ffb627'], NR_WING = /moth|butterfly|bee|wasp|fly|dragon|lace|mosquito|ladybug|firefly/i, NR_LONG = /cricket|mantis|spider|cranefly|grasshopper|walking/i;
const nrHash = n => typeof hashStr === 'function' ? hashStr(n) : [...String(n)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7) >>> 0;
function nrFloor(c, rm, T, r){
  const fy = rm.y + WALLH, fy1 = rm.y + rm.h, x0 = rm.x, w = rm.w, fh = fy1 - fy, h = Math.abs(nrHash(rm.st.bot.name)), neon = NR_NEON[h % 3];
  for (let k = 0, n = Math.max(3, Math.floor(w * fh / 1500)); k < n; k++){ const sx = Math.round(x0 + 6 + r() * (w - 20)), sy = Math.round(fy + 5 + r() * Math.max(1, fh - 12)), q = r();   // stains, oil rainbows, litter
    if (q < .45){ px(c, sx, sy, 6, 2, 'rgba(0,0,0,.34)'); px(c, sx + 1, sy - 1, 4, 1, 'rgba(0,0,0,.26)'); px(c, sx + 2, sy + 2, 3, 1, 'rgba(0,0,0,.2)'); }
    else if (q < .7){ px(c, sx, sy, 8, 2, 'rgba(8,10,20,.7)'); px(c, sx + 1, sy, 3, 1, rgba(neon, .35)); px(c, sx + 4, sy + 1, 3, 1, rgba(NR_NEON[(h + 1) % 3], .3)); }
    else if (q < .85){ px(c, sx, sy, 2, 3, '#6a7080'); px(c, sx, sy, 2, 1, '#b8bec8'); px(c, sx + 3, sy + 2, 1, 1, '#d9d6c8'); }
    else { px(c, sx, sy, 3, 2, '#c9c4b0'); px(c, sx + 1, sy, 1, 1, '#7a7a88'); px(c, sx + 4, sy + 1, 2, 1, '#a8a38e'); } }
  const dx = rm.door.x; for (let k = 0; k < 16; k += 2){ px(c, dx - 8 + k, fy1 - 2, 1, 2, '#c8921a'); px(c, dx - 7 + k, fy1 - 2, 1, 2, '#0b0a12'); }   // hazard stripe at the door
}
function nrBug(c, x, y, col, sp, big){   // tiny pixel bug of a species: 3x3 parent / 2x2 kid (+ wings, stripes or long legs by species)
  const hi = shade(col, .3), lo = shade(col, -.35), s = String(sp || '');
  if (big){ px(c, x + 1, y, 1, 1, hi); px(c, x, y + 1, 3, 2, col); px(c, x, y + 2, 3, 1, lo); px(c, x + 1, y + 1, 1, 1, '#06040a');
    if (NR_WING.test(s)){ px(c, x - 1, y + 1, 1, 1, '#cfe8ff'); px(c, x + 3, y + 1, 1, 1, '#cfe8ff'); } else if (NR_LONG.test(s)){ px(c, x - 1, y + 3, 1, 1, lo); px(c, x + 3, y + 3, 1, 1, lo); } else { px(c, x, y + 3, 1, 1, lo); px(c, x + 2, y + 3, 1, 1, lo); }
    if (/bee|wasp/i.test(s)) px(c, x + 1, y + 2, 1, 1, '#1a1208'); if (/ant|beetle|ladybug/i.test(s)) px(c, x + 1, y - 1, 1, 1, lo); }
  else { px(c, x, y, 2, 2, col); px(c, x, y, 1, 1, hi); px(c, x + 1, y + 1, 1, 1, lo); if (NR_WING.test(s)) px(c, x + 2, y, 1, 1, '#cfe8ff'); else px(c, x, y + 2, 1, 1, lo); }
}
function nrKeep(c, x, y, k, acc){   // keepsake standing on a surface at (x, y = its bottom)
  if (k === 0){ px(c, x, y - 4, 4, 4, INK); px(c, x + 1, y - 3, 2, 2, '#e8e0b8'); px(c, x + 1, y - 3, 2, 1, acc); px(c, x + 4, y - 3, 1, 2, INK); }                          // mug
  else if (k === 1){ px(c, x, y - 5, 5, 5, INK); px(c, x + 1, y - 4, 3, 3, 'rgba(160,255,230,.5)'); px(c, x + 1, y - 2, 3, 1, '#4a3a2a'); px(c, x + 2, y - 8, 1, 4, '#39ff88'); px(c, x + 1, y - 7, 1, 1, '#39ff88'); px(c, x + 3, y - 6, 1, 1, '#7cf0a0'); }   // plant in a jar
  else if (k === 2){ px(c, x, y - 2, 5, 2, '#8a4a2a'); px(c, x + 1, y - 6, 2, 4, '#39ff88'); px(c, x + 3, y - 4, 1, 2, '#39ff88'); px(c, x + 1, y - 7, 1, 1, '#ff2bd6'); }   // cactus
  else if (k === 3){ px(c, x, y - 3, 3, 3, INK); px(c, x + 1, y - 2, 1, 1, '#fff'); px(c, x + 3, y - 2, 3, 3, INK); px(c, x + 4, y - 1, 1, 1, '#ff3b4a'); }                    // lucky dice
  else { px(c, x, y - 5, 4, 5, INK); px(c, x + 1, y - 4, 2, 2, '#c9ccd8'); px(c, x + 1, y - 4, 1, 1, '#00e5ff'); px(c, x + 2, y - 4, 1, 1, '#00e5ff'); px(c, x + 1, y - 1, 2, 1, '#ffb627'); px(c, x + 1, y - 6, 1, 1, '#8a909c'); }   // toy robot
}
function nrWall(c, rm, T, st, n2, nameW){
  const x0 = rm.x, w = rm.w, fy = rm.y + WALLH, name = st.bot.name, h = Math.abs(nrHash(name)), rr = rng(h + 11), c1 = NR_NEON[h % 3], c2 = NR_NEON[(h + 1) % 3], c3 = NR_NEON[(h + 2) % 3];
  // neon tube along the wall base (two colours, a dead segment or two) + its coloured glow on the floor
  for (let sx = x0 + 4; sx < x0 + w - 4; sx++){ const seg = Math.floor((sx - x0) / 17), dead = (seg * 7 + h) % 9 === 0 && (sx - x0) % 17 > 11; if (!dead) px(c, sx, fy, 1, 1, (sx - x0) < w * .6 ? c1 : c2); }
  for (let k = 0; k < 4; k++) px(c, x0 + 4, fy + 1 + k, w - 8, 1, rgba(c1, [.16, .1, .06, .03][k]));
  glowAt(c, x0 + Math.round(w * .3), fy + 3, 18, c1, .12); glowAt(c, x0 + Math.round(w * .78), fy + 3, 16, c2, .1);
  // exposed conduit on the ceiling cap, side pipes with joints and a steam vent, a drooping cable bundle
  for (let sx = x0 + 6, k = 0; sx < x0 + w - 10; sx += 18, k++){ const len = 10 + (k * 5 + h) % 6; px(c, sx, rm.y + 3, len, 1, '#8a5a30'); px(c, sx, rm.y + 3, len, 1, k & 1 ? '#8a5a30' : '#6a7a8a'); px(c, sx - 1, rm.y + 2, 1, 3, INK); px(c, sx + len, rm.y + 2, 1, 3, INK); }
  for (const [px0, col] of [[x0 + 3, '#6a7a8a'], [x0 + w - 6, '#8a5a30']]){ px(c, px0, rm.y + 5, 2, fy - rm.y - 5, INK); px(c, px0, rm.y + 5, 1, fy - rm.y - 6, col); for (let yy = rm.y + 8; yy < fy - 2; yy += 7) px(c, px0 - 1, yy, 4, 1, INK); }
  rm.cy.push({t: 'steam', x: x0 + w - 5, y: rm.y + 11});
  for (let k = 0; k < 3; k++){ const cx0 = x0 + w - 10 - k, col = [c1, c2, c3][k]; for (let yy = rm.y + 5; yy < fy - 4; yy++) px(c, cx0 + Math.round(Math.sin((yy + k * 3) / 4) * 1), yy, 1, 1, k === 1 ? '#0b0a12' : shade(col, -.5)); }
  // grime: drips and rust on the wall
  for (let k = 0, n = Math.max(3, Math.floor(w / 14)); k < n; k++){ const gx = Math.round(x0 + 8 + rr() * (w - 24)), gy = rm.y + 6 + Math.floor(rr() * 5); px(c, gx, gy, 1, 4 + Math.floor(rr() * 8), 'rgba(0,0,0,.28)'); if (rr() < .4) px(c, gx + 1, gy + 2, 1, 5, 'rgba(140,70,20,.22)'); }
  // rain-streaked glass over any window (city neon glowing behind it)
  for (const wd of rm.windows || []){ const wx = wd.x, wy = wd.y; px(c, wx - 4, wy + 6, 3, 6, rgba(c1, .55)); px(c, wx + 1, wy + 4, 4, 8, rgba(c2, .5)); px(c, wx - 1, wy, 2, 3, rgba(c3, .55)); px(c, wx - 4, wy + 11, 9, 1, rgba(c1, .35));
    for (let k = 0; k < 6; k++){ const sx = wx - 4 + k * 2 + (k & 1), sy = wy - 1 + (k * 3) % 5; line(c, sx, sy, sx + 1, sy + 4, 'rgba(190,225,255,.45)'); px(c, sx + 1, sy + 5, 1, 1, 'rgba(190,225,255,.25)'); } glowAt(c, wx, fy + 6, 14, c1, .08); }
  // dim colour pool under every lamp
  for (const e of rm.cy) if (e.t === 'lamp'){ glowAt(c, e.x, fy + 9, 15, c3, .13); px(c, e.x - 3, fy + 5, 7, 1, rgba(c3, .1)); }
  // lived-in corner: side table by the nest with a seeded family photo + a keepsake, and a lucky charm hanging by the name plate
  let sp = 'beetle', col = st.bot.color || '#9ad06a'; try { const lk = lookOf(name); if (lk){ sp = lk.species || sp; col = lk.shell || col; } } catch (e) {}
  const dir = st.side ? -1 : 1, tx = n2.x + dir * 19, ty = n2.y + 6;
  px(c, tx - 12, ty - 6, 24, 1, INK); px(c, tx - 11, ty - 5, 22, 2, '#2a2f40'); px(c, tx - 11, ty - 5, 22, 1, '#4a5268'); px(c, tx - 12, ty - 3, 1, 5, INK); px(c, tx + 11, ty - 3, 1, 5, INK); px(c, tx - 11, ty - 3, 22, 1, '#10141e'); px(c, tx - 10, ty + 2, 20, 1, 'rgba(0,0,0,.4)');
  const fx = tx - 11, fyy = ty - 16, r2 = rng(h + 5), bgc = ['#3a2a40', '#243a4a', '#4a3a2a', '#2a4a3a'][h % 4];
  px(c, fx, fyy, 13, 10, INK); px(c, fx + 1, fyy + 1, 11, 8, '#c9a45a'); px(c, fx + 2, fyy + 2, 9, 6, bgc); px(c, fx + 2, fyy + 2, 9, 1, shade(bgc, .2)); px(c, fx + 3, fyy + 9, 7, 1, 'rgba(0,0,0,.4)');   // framed photo
  const np = 1 + Math.floor(r2() * 2), nk = 1 + Math.floor(r2() * 3); let bx = fx + 3; const parts = [];
  for (let k = 0; k < np; k++) parts.push([3, true, shade(col, k ? .15 : 0)]); for (let k = 0; k < nk; k++) parts.push([2, false, shade(col, r2() * .3 - .1)]);
  const tot = parts.reduce((a, q) => a + q[0] + 1, -1); bx = fx + 2 + Math.floor((9 - Math.min(9, tot)) / 2);
  for (const [bw, big, bc] of parts){ if (bx + bw > fx + 11) break; nrBug(c, bx, big ? fyy + 4 : fyy + 5, bc, sp, big); bx += bw + 1; }
  px(c, fx + 5, fyy + 10, 3, 1, INK);   // easel foot
  nrKeep(c, tx + 3, ty - 6, h % 5, c1);
  const wx = x0 + 8 + nameW, kind = (h >> 3) % 4;   // hanging charm under the plate: clover / star / heart / horseshoe
  if (wx + 6 < x0 + w - 30){ px(c, wx + 2, rm.y + 16, 1, 1, '#8a8fa0'); if (kind === 0){ px(c, wx + 1, rm.y + 17, 3, 1, '#39ff88'); px(c, wx + 2, rm.y + 18, 1, 2, '#39ff88'); px(c, wx + 2, rm.y + 16, 1, 1, '#39ff88'); }
    else if (kind === 1){ px(c, wx + 1, rm.y + 18, 3, 1, '#ffd166'); px(c, wx + 2, rm.y + 17, 1, 3, '#ffd166'); } else if (kind === 2){ px(c, wx + 1, rm.y + 17, 1, 1, '#ff2bd6'); px(c, wx + 3, rm.y + 17, 1, 1, '#ff2bd6'); px(c, wx + 1, rm.y + 18, 3, 1, '#ff2bd6'); px(c, wx + 2, rm.y + 19, 1, 1, '#ff2bd6'); }
    else { px(c, wx + 1, rm.y + 17, 1, 3, '#c9ccd8'); px(c, wx + 3, rm.y + 17, 1, 3, '#c9ccd8'); px(c, wx + 2, rm.y + 19, 1, 1, '#c9ccd8'); } }
}
// ---- floors pulse to the beat (visual only): BT is refreshed by beatTick() once per view draw; cached alpha strings = no per-frame allocations
const BT = {on: false, par: 0, a: '', chk: 'rgba(255,255,255,.035)'}, BT_OV = []; for (let i = 0; i <= 20; i++) BT_OV.push(`rgba(255,240,215,${(i * .005).toFixed(3)})`);
function beatTick(){ const p = typeof musicBeat === 'function' ? musicBeat() : -1; if (p < 0 || !SND.ctx || !SND.S.beatLen){ BT.on = false; return BT; }
  const n = Math.floor((SND.ctx.currentTime - SND.S.barT) / SND.S.beatLen), bar = ((n % 4) + 4) % 4, f = (1 - p) * (1 - p);
  BT.on = true; BT.par = ((n % 2) + 2) % 2; BT.a = BT_OV[Math.max(0, Math.min(20, Math.round(f * (bar === 0 ? 20 : 14))))]; return BT; }   // max alpha .10 on beat 1, .07 on the others
function beatFloor(c, x, y, w, h, T){   // overlay + checkerboard tiles (T = tile size) on one floor rect
  if (!BT.on) return; px(c, x, y, w, h, BT.a);
  for (let ty = y, j = 0; ty < y + h; ty += T, j++) for (let tx = x, i = 0; tx < x + w; tx += T, i++) if (((i + j + BT.par) & 1) === 0) px(c, tx, ty, Math.min(T - 1, x + w - tx), Math.min(T - 1, y + h - ty), BT.chk); }
function beatRooms(c){ if (!beatTick().on) return; for (const rm of G.rooms) beatFloor(c, rm.x + 3, rm.y + WALLH, rm.w - 6, rm.h - WALLH, TILE); }
function beatCity(c){ if (!beatTick().on) return; const W = G.W, py = G.plazaY, r = G.roads;
  if (r){ for (const y of r.hs) px(c, 0, y - STREET / 2, W, STREET, BT.a); for (const x of r.vs) px(c, x - STREET / 2, HDR, STREET, py - HDR, BT.a); }
  px(c, 0, py + 1, W, G.H - py - 1, BT.a);
  for (let yy = py + 2, j = 0; yy < G.H; yy += 6, j++) for (let xx = (j & 1) * 3, i = 0; xx < W; xx += 6, i++) if (((i + j + BT.par) & 1) === 0) px(c, xx, yy, 5, Math.min(5, G.H - yy), BT.chk); }
// ---- Arena floor (Finance Center): a wall-sized trading screen; the live chart is drawn every frame by arFloor() in arena.js; click = open the Arena
function drawStudio(c, e){
  px(c, e.x, e.y, e.w, e.h, INK); px(c, e.x + 1, e.y + 1, e.w - 2, e.h - 2, '#1c1626');
  for (let yy = e.y + 2; yy < e.y + e.h - 6; yy += 4) for (let xx = e.x + 1 + (yy >> 2 & 1) * 4; xx < e.x + e.w - 2; xx += 9) px(c, xx, yy, 8, 3, (xx >> 3 & 1) ? '#231b2e' : '#201828');
  for (let xx = e.x + 1; xx < e.x + e.w - 1; xx += 7){ const ww = Math.min(6, e.x + e.w - 1 - xx); px(c, xx, e.y + e.h - 5, ww, 4, (xx >> 3) & 1 ? '#3a2a40' : '#43304a'); }
  const s = e.scr = {x: e.x + 6, y: e.y + 3, w: e.w - 12, h: e.h - 11};
  px(c, s.x - 2, s.y - 2, s.w + 4, s.h + 4, INK); px(c, s.x - 1, s.y - 1, s.w + 2, s.h + 2, '#4a4258'); px(c, s.x - 1, s.y - 1, s.w + 2, 1, '#6a607a');
  px(c, s.x + Math.floor(s.w / 2) - 6, s.y + s.h + 1, 12, 2, INK); px(c, s.x, s.y, s.w, s.h, '#0b0f24');
}
// ---- machines
function drawMachine(c, st, t, dt){
  const b = st.bot, s = stateOf(b), m = machineOf(b), run = b.running, working = s === 'working' || !!b.busy_action, bad = s === 'alert' || s === 'dead';
  const x = L(st, MXL(), 32), y = st.y + 9;
  st.spin += dt * (working ? 3 : (run ? .5 : 0));
  px(c, x + 2, y + 29, 33, 3, 'rgba(0,0,0,.4)'); px(c, x + 32, y + 4, 3, 26, 'rgba(0,0,0,.25)');   // drop shadow so the machine stands on the floor
  if (m === 'furnace'){
    box(c, x + 4, y - 5, 7, 9, '#4e4258'); px(c, x + 5, y - 5, 5, 1, '#2a2333');
    box(c, x, y + 2, 32, 28, '#5e5170');
    for (let r = 0; r < 4; r++){ const yy = y + 9 + r*5; px(c, x + 2, yy, 28, 1, '#43394f'); for (let k = 0; k < 4; k++) px(c, x + 3 + (r % 2 ? 4 : 0) + k*8, yy - 4, 1, 4, '#43394f'); }
    px(c, x + 1, y + 3, 30, 3, b.color); px(c, x + 1, y + 3, 30, 1, shade(b.color, .4));
    const mx = x + 10, my = y + 15; px(c, mx, my + 2, 12, 11, INK); px(c, mx + 2, my, 8, 2, INK); px(c, mx + 1, my + 1, 10, 1, INK);
    if (working){ for (let i = 0; i < 16; i++) px(c, mx + 1 + Math.floor(Math.random()*10), my + 4 + Math.floor(Math.random()*8), 1, 1, ['#ff3d1f','#ff8a1c','#ffd166','#fff1a8'][Math.floor(Math.random()*4)]);
      glowAt(c, mx + 6, my + 8, 26, '#ff7a1a', .32); if (Math.random() < .3) st.smoke.push({x: x + 7, y: y - 6, l: 1}); }
    else if (run){ px(c, mx + 2, my + 9, 8, 3, '#5a1f0f'); px(c, mx + 4, my + 10, 4, 1, Math.floor(t*2) % 2 ? '#c0461a' : '#8a2a10'); }
  } else if (m === 'radar'){
    box(c, x + 3, y + 19, 26, 11, '#4e4560'); px(c, x + 4, y + 21, 24, 2, b.color); px(c, x + 14, y + 13, 4, 7, INK); px(c, x + 15, y + 13, 2, 6, '#6a6478');
    const cx = x + 16, cy = y + 10; disc(c, cx, cy, 10, INK); disc(c, cx, cy, 9, run ? '#cfd3dc' : '#7d7590'); disc(c, cx, cy, 7, run ? '#a7adbb' : '#6a6478'); disc(c, cx + 1, cy + 1, 3, run ? '#7f8696' : '#554f63');
    const a = st.spin; if (run && working) for (let k = 1; k < 4; k++){ const aa = a - k*.25; line(c, cx, cy, cx + Math.cos(aa)*8, cy + Math.sin(aa)*8, rgba(b.color, .5 - k*.12)); }
    line(c, cx, cy, cx + Math.cos(a)*8, cy + Math.sin(a)*8, '#2a2333'); px(c, cx + Math.cos(a)*8 - 1, cy + Math.sin(a)*8 - 1, 2, 2, run && Math.floor(t*3) % 2 ? b.color : '#3a3446');
    if (working) glowAt(c, cx, cy, 20, b.color, .22);
  } else if (m === 'flask'){
    box(c, x + 3, y + 23, 26, 7, '#4e4258'); px(c, x + 4, y + 24, 24, 1, b.color);
    const cx = x + 16, cy = y + 12; disc(c, cx, cy, 11, INK); disc(c, cx, cy, 10, '#241c35');
    const lvl = cy - 1 + (working ? Math.round(Math.sin(t*3)) : 0);
    for (let yy = -10; yy <= 10; yy++){ const w = Math.floor(Math.sqrt(Math.max(0, 100 - yy*yy + 7))); if (cy + yy >= lvl) px(c, cx - w, cy + yy, 2*w + 1, 1, run ? (cy + yy === lvl ? shade(b.color, .45) : (cy + yy > cy + 6 ? shade(b.color, -.25) : b.color)) : '#3d3550'); }
    px(c, cx - 3, y - 4, 7, 6, INK); px(c, cx - 2, y - 3, 5, 5, '#241c35'); px(c, cx - 4, y - 5, 9, 2, INK); px(c, cx - 3, y - 5, 7, 1, '#8a7f9e');
    px(c, cx - 7, cy - 6, 2, 4, 'rgba(255,255,255,.55)'); px(c, cx - 8, cy - 1, 1, 2, 'rgba(255,255,255,.3)');
    if (working && Math.random() < .5) st.bub.push({x: cx - 6 + Math.random()*12, y: cy + 8, l: 1});
    st.bub = st.bub.filter(p => (p.y -= dt*14) > lvl - (p.l > .5 ? 0 : 30) && (p.l -= dt*.5) > 0);
    for (const p of st.bub) px(c, p.x, p.y, p.l > .6 ? 2 : 1, p.l > .6 ? 2 : 1, shade(run ? b.color : '#6a6478', .6));
    if (run) glowAt(c, cx, cy, working ? 26 : 16, b.color, working ? .3 + .1*Math.sin(t*5) : .12);
  } else if (m === 'monitor'){
    box(c, x, y, 32, 25, '#4a4458'); px(c, x + 3, y + 3, 26, 17, INK);
    for (let i = 0; i < 40; i++) px(c, x + 3 + Math.random()*26, y + 3 + Math.random()*17, 1, 1, Math.random() < .5 ? '#2a2333' : '#3a3446');
    px(c, x + 3, y + 3, 26, 1, 'rgba(255,255,255,.12)'); box(c, x + 11, y + 25, 10, 5, '#3a3446'); px(c, x + 26, y + 21, 2, 2, run ? '#7cf0a0' : '#5a2a33');
  } else if (m === 'forge'){
    box(c, x, y + 1, 32, 17, '#6b4a3a'); for (let k = 0; k < 4; k++) px(c, x + 2 + k*8, y + 6, 1, 4, '#4e3328');
    px(c, x + 5, y + 6, 22, 8, INK); const heat = working ? .6 + .4*Math.sin(t*9) : (run ? .25 : 0);
    for (let i = 0; i < 11; i++) px(c, x + 6 + i*2, y + 10 + (i % 2), 2, 3, heat > .2 ? (Math.random() < heat ? '#ff9f1c' : '#c0461a') : '#3a2a24');
    if (heat > .2) glowAt(c, x + 16, y + 10, 24, '#ff7a1a', .3*heat);
    px(c, x + 6, y + 21, 19, 3, INK); px(c, x + 7, y + 21, 17, 1, '#b8bec8'); px(c, x + 7, y + 22, 17, 1, '#8a909c'); px(c, x + 2, y + 21, 5, 2, INK); px(c, x + 3, y + 21, 4, 1, '#8a909c');
    px(c, x + 11, y + 24, 9, 3, INK); px(c, x + 12, y + 24, 7, 2, '#5d6472'); px(c, x + 8, y + 27, 15, 3, INK); px(c, x + 9, y + 27, 13, 2, '#6b7280');
    if (working && Math.floor(t*4) % 2 === 0) for (let i = 0; i < 3; i++) st.sparks.push({x: x + 15, y: y + 20, vx: (Math.random() - .5)*40, vy: -Math.random()*40 - 10, l: .5});
  }
  st.smoke = st.smoke.filter(p => (p.l -= dt*.6) > 0); for (const p of st.smoke){ p.y -= dt*10; p.x -= dt*3; const s = p.l > .6 ? 2 : (p.l > .3 ? 3 : 2); px(c, p.x, p.y, s, s, p.l > .5 ? '#8a8198' : '#5a5268'); }
  st.sparks = st.sparks.filter(p => (p.l -= dt) > 0); for (const p of st.sparks){ p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 140*dt; px(c, p.x, p.y, 1, 1, p.l > .25 ? '#fff1a8' : '#ff8a1c'); }
  // console in front of the machine
  const cx = L(st, MXL() + 16), cy = st.y + 40; px(c, cx - 8, cy, 16, 5, INK); px(c, cx - 7, cy + 1, 14, 3, '#3a3446');
  px(c, cx - 6, cy + 1, 7, 2, working ? '#ffb627' : (run ? '#2f5a6a' : '#241c2c')); px(c, cx + 3, cy + 1, 2, 2, bad ? (Math.floor(t*4) % 2 ? '#ff3b3b' : '#5a1f24') : (working ? '#ffd166' : (run ? '#4fa3ff' : '#2a2333')));
  // alarm bell
  const bx = L(st, 4, 7), by = st.y + 11, ring = bad && Math.floor(t*4) % 2;
  c.drawImage(sprImg('bell|' + (bad ? (ring ? 'hi' : 'lo') : 'off'), BELL, {k:INK, R: bad ? (ring ? '#ff3b3b' : '#b8262b') : '#5a2a33', l: bad ? '#ffb3b3' : '#7a4048'}), Math.round(bx + (ring ? (st.side ? -1 : 1) : 0)), by);
  if (bad){ glowAt(c, bx + 3, by + 3, 18, '#ff3b3b', ring ? .4 : .15); if (ring) text(c, '!', bx + 3, by - 7, '#ff3b3b', 'center'); }
}
// the room's name plate, drawn LAST each frame (after every prop, upgrade and bug) on its own dark plate, so no room upgrade can ever cover it
function drawTitlePlate(c, st){ const b = st && st.bot, rm = st && st.room; if (!b || !rm) return; const s = stateOf(b), run = isOn(b), sel = b.name === SEL, lab = fit(b.label, rm.w - 44), w = tw(lab) + 6;
  px(c, rm.x + 6, rm.y + 6, w + 2, 10, INK); px(c, rm.x + 7, rm.y + 7, w, 8, '#0c0a14'); px(c, rm.x + 7, rm.y + 14, w, 1, rgba((THEMES[rm.theme] || {lit: '#7fb2ff'}).lit, .6));
  text(c, lab, rm.x + 9, rm.y + 8, sel ? '#ffd166' : (run || s === 'dead' || s === 'alert' ? '#f4ecd8' : '#8a7f9e'), 'left', null); }
function drawLabels(c, st, t){
  const b = st.bot, rm = st.room, s = stateOf(b), run = isOn(b), sel = b.name === SEL;
  text(c, fit(b.label, rm.w - 44), rm.x + 9, rm.y + 8, sel ? '#ffd166' : (run || s === 'dead' || s === 'alert' ? '#f4ecd8' : '#8a7f9e'));
  const isBld = b.kind === 'builder', bOn = isBld && BUILD.running;   // the Forge: just READY / BUILDING, no OFF tag and no request text on the map
  const tg = isBld ? (bOn ? 'BUILDING' : 'READY') : b.busy_action ? 'RUNNING' : skdAway(b.name) ? 'AWAY - SKY DECK' : s.toUpperCase(), tcol = isBld ? (bOn ? '#ffb627' : '#7fb0d6') : s === 'alert' || s === 'dead' ? '#ff6b6b' : (s === 'working' || b.busy_action ? '#ffb627' : (run ? (skdAway(b.name) ? '#ff7be8' : '#7fb0d6') : '#6a6080'));
  let ln = isBld ? '' : (b.alert_line || (run ? '' : 'NOT RUNNING'));   // normal status lines go to the LEDGER note, not the map
  text(c, tg, st.x + 1, st.y + SH - 6, tcol); if (ln) text(c, fit(ln, G.SW - tw(tg) - 6), st.x + tw(tg) + 5, st.y + SH - 6, b.alert_line ? '#ff9a9a' : (run ? '#c9bfd8' : '#6a6080'));
  // the room's work lamp: what this crew member is doing right now, at their own desk
  const a = liveAct(b.name), sx = rm.x + rm.w - 23, sy = rm.y + 5;
  if (a){ const col = (AREAS[a.area] || [0, b.color])[1]; glowAt(c, sx + 8, sy + 7, 16, col, .25 + .08*Math.sin(t*6)); px(c, sx + 1, sy + 1, 14, 1, col); px(c, sx + 1, sy + 12, 14, 1, col); icon(c, a.area === 'wait' ? 'plan' : a.area, sx + 4, sy + 3, col); }
  else px(c, sx + 7, sy + 6, 2, 2, run ? '#2f5a6a' : '#241c2c');
  if (sel || hover === b.name){ const col = sel ? (Math.floor(t*3) % 2 ? '#ffd166' : '#ffb627') : '#e8dcc0', x0 = rm.x - 2, y0 = rm.y - 2, x1 = rm.x + rm.w + 1, y1 = rm.y + rm.h + 6;
    for (const [xx, yy, sx_, sy_] of [[x0,y0,1,1],[x1,y0,-1,1],[x0,y1,1,-1],[x1,y1,-1,-1]]){ px(c, sx_ > 0 ? xx : xx - 4, yy, 5, 1, col); px(c, xx, sy_ > 0 ? yy : yy - 4, 1, 5, col); } }
}

// ---- tool spots: each station room has 3-5 spots that match its job; the bug uses more of them as it levels up
const chS = (k, fx, row, areas) => ({k, fx, row, areas});
const CH_SPOTS = {
  paperbot: [chS('abacus', .3, 'f', ['edit', 'plan']), chS('chart', .15, 'w', ['read']), chS('vault', .95, 'f', ['run']), chS('ticker', .7, 'w', ['web'])],
  opend: [chS('reel', .35, 'f', ['run', 'edit']), chS('switch', .2, 'w', ['read']), chS('beacon', .7, 'w', ['web', 'plan'])],
  'claude-trading': [chS('screen', .2, 'w', ['read', 'plan']), chS('pedestal', .4, 'f', ['plan', 'wait']), chS('ledger', .95, 'f', ['edit']), chS('telescope', .7, 'w', ['web'])],
  'claude-school': [chS('readdesk', .3, 'f', ['read', 'edit']), chS('shelf', .15, 'w', ['read']), chS('chalk', .7, 'w', ['edit', 'plan']), chS('globe', .95, 'f', ['web'])],
  'claude-research': [chS('rack', .2, 'w', ['plan']), chS('maptable', .4, 'f', ['read']), chS('telescope', .7, 'w', ['web']), chS('crate', .95, 'f', ['edit', 'run'])],
  'claude-app': [chS('parcels', .35, 'f', ['run', 'edit']), chS('mailbox', .2, 'w', ['read', 'web']), chS('crate', .95, 'f', ['plan'])],
  chromehearts: [chS('tray', .35, 'f', ['edit', 'run']), chS('case', .2, 'w', ['read']), chS('wheel', .95, 'f', ['plan', 'web'])],
  shell: [chS('dig', .35, 'f', ['run', 'edit']), chS('toolbox', .95, 'f', ['edit']), chS('lever', .2, 'w', ['run', 'read'])],
  builder: [chS('anvil', .35, 'f', ['edit', 'run']), chS('furnace', .2, 'w', ['run']), chS('blueprint', .95, 'f', ['read', 'plan'])],
  djbooth: [chS('turntable', .35, 'f', ['run']), chS('speaker', .2, 'w', ['read']), chS('crate', .95, 'f', ['edit'])],
  _: [chS('readdesk', .35, 'f', ['read', 'edit', 'run']), chS('shelf', .2, 'w', ['read']), chS('telescope', .7, 'w', ['web'])]
};
function chSpots(st){ const def = CH_SPOTS[st.bot.name] || CH_SPOTS._, sw = Math.max(30, G.SW - 78);
  return def.map((d, i) => { const lx = 18 + Math.round(d.fx * sw), wall = d.row === 'w', y = st.y + (wall ? 23 : 41), x = L(st, lx, 0); return {k: d.k, areas: d.areas, i, wall, x, y, sx: x, sy: y + (wall ? 8 : 6)}; }); }
function chRoute(sp, lvl, area){ const nU = Math.min(sp.length, lvl >= 5 ? sp.length : lvl), idx = [...Array(nU).keys()]; let prim = idx.find(i => sp[i].areas.includes(area)); if (prim == null) prim = 0;
  const o = idx.filter(i => i !== prim); if (lvl < 2 || !o.length) return [prim]; if (lvl === 2) return [prim, o[0]]; if (lvl === 3) return [prim].concat(o.slice(0, 2)); if (lvl === 4) return [prim, o[0], -1]; return [prim].concat(o, [-1]); }
function chPath(e, p){ return Math.abs(p.x - e.x) > 2 && Math.abs(p.y - e.y) > 2 ? [[e.x, p.y], [p.x, p.y]] : [[p.x, p.y]]; }
// ---- what the props do while a bug uses them (drawn over the baked room art, under the bugs)
const lfLid = (c, x, y, w, o, glow) => { if (o < .15) return; px(c, x, y, w, 5, INK); px(c, x + 1, y + 1, w - 2, 3, '#1a0f08'); for (let i = 0; i < 3; i++) px(c, x + 2 + (i * 4 + Math.floor(performance.now() / 160)) % (w - 4), y + 1 + (i & 1), 1, 1, '#ffd166');
  const ly = y - 2 - Math.round(o * 3); px(c, x, ly - 1, w, 4, INK); px(c, x + 1, ly, w - 2, 1, '#ffb627'); px(c, x + 1, ly + 1, w - 2, 2, '#8a5a30'); if (glow) glowAt(c, x + w / 2, y, 12, '#ffd166', .3 * o); };
const LF_FX = {
  coinhop: (c, st, lf, t, k, g) => { const A = g.ref; if (!A) return;for (let i = 0; i < 3; i++){ const h = Math.abs(Math.sin(k * 6 + i * 2.1)) * 8, x = A.x + 2 + i * 4, y = A.y - 14 - h; px(c, x, y, 3, 2, INK); px(c, x, y, 2, 1, '#ffd166'); } },
  barstack: (c, st, lf, t, k, g) => { if (!g.ref) return; const A = g.ref,u = (k * .7) % 1, bx = A.x + 3 + Math.round((1 - u) * 11), by = A.y - 11 - Math.round(Math.sin(u * 3.14) * 6); px(c, bx, by, 7, 4, INK); px(c, bx + 1, by + 1, 5, 1, '#ffe08a'); px(c, bx + 1, by + 2, 5, 1, '#ffb627'); if (u > .85) glowAt(c, A.x + 6, A.y - 8, 10, '#ffd166', .3); },
  lid: (c, st, lf, t, k, g) => { if (!g.ref) return; const A = g.ref,o = Math.max(0, Math.min(1, k * 2.5, (lf.dur - k) * 2.5)), isP = g.kind === 'prop', isC = isP && A.k === 'chest'; lfLid(c, isP ? A.x : A.x - 6, A.y - (isC ? 11 : 7), isC ? 13 : isP ? 12 : 13, o, isC); },
  screen: (c, st, lf, t, k, g) => { if (g.kind === 'decor' && !g.ref) return; const a = g.kind === 'decor' ? [g.ref.x - 7, g.ref.y + 3, 15, 9] : [g.ax - 7, g.ay - 14, 15, 11]; if (Math.floor(k * 12) % 4 === 0) px(c, a[0], a[1] + Math.floor(k * 40) % a[3], a[2], 1, 'rgba(255,255,255,.55)'); if (Math.floor(k * 3) % 5 === 4) px(c, a[0], a[1], a[2], a[3], 'rgba(10,20,10,.7)'); },
  flip: (c, st, lf, t, k, g, e) => { const u = (k * .9) % 1, y = e.y - 18 - Math.sin(u * 3.14) * 16, x = e.x + 7, w = Math.floor(k * 16) % 2; px(c, x, y, w ? 3 : 1, 2, INK); px(c, x, y, w ? 2 : 1, 1, '#ffd166'); const n = Math.floor(k * .9); if (n !== lf.cn){ lf.cn = n; SFX.chip('ping'); } },
  coal: (c, st, lf, t, k, g, e) => { const M = lfM(st), mx = M.x + 10, my = M.y + 15, u = (k % 1.6) / 1.6, n = Math.floor(k / 1.6);
    if (u < .6){ const f = u / .6, x = e.x + 4 + (mx + 6 - e.x - 4) * f, y = e.y - 12 + (my + 4 - e.y + 12) * f - Math.sin(f * 3.14) * 8; px(c, x - 1, y - 1, 3, 3, INK); px(c, x, y, 1, 1, '#6a6a7a'); }
    if (n !== lf.cn && u > .6){ lf.cn = n; for (let i = 0; i < 5; i++) st.sparks.push({x: mx + 6, y: my + 4, vx: (Math.random() - .5) * 40, vy: -Math.random() * 40 - 10, l: .5}); }
    if (u > .6 && u < .9) glowAt(c, mx + 6, my + 8, 22, '#ff7a1a', .3); },
  needle: (c, st, lf, t, k, g) => { const x = g.ax, y = g.kind === 'decor' ? g.ay : g.ay - 8, a = -2.4 + (.5 + .5 * Math.sin(k * 4 + Math.sin(k * 17) * 1.5)) * 3.8; disc(c, x, y, 5, INK); disc(c, x, y, 4, '#cfd3dc'); for (let i = 0; i < 5; i++) px(c, x - 3 + i * 1.5, y - 3 + (i === 0 || i === 4 ? 1 : 0), 1, 1, '#5a6070'); line(c, x, y, x + Math.cos(a) * 4, y + Math.sin(a) * 4, '#c0261a'); px(c, x, y, 1, 1, INK); },
  cable: (c, st, lf, t, k, g, e) => { const mach = g.kind === 'mach', M = lfM(st), sx = mach ? M.x + 16 : g.ax, sy = mach ? M.y + 25 : g.ay - 4, u = (k % 3.2) / 3.2, ex = e.x + 4, ey = e.y - 9, reach = u < .35 ? u / .35 : u < .6 ? 1 : 1 - (u - .6) / .4;
    const tx = ex + (sx - ex) * reach, ty = ey + (sy - ey) * reach; for (let i = 0; i <= 10; i++){ const f = i / 10; px(c, ex + (tx - ex) * f, ey + (ty - ey) * f + Math.sin(f * 3.14) * 4 * (1 - reach * .6), 1, 1, i % 2 ? '#ffb35a' : '#c9783a'); }
    px(c, tx - 1, ty - 1, 3, 3, INK); px(c, tx, ty, 1, 1, '#c9ccd1');
    if (reach > .98){ px(c, sx - 1, sy - 1, 3, 2, Math.floor(t * 8) % 2 ? '#9dff6a' : '#335a2a'); glowAt(c, sx, sy, 9, '#9dff6a', .3); if (Math.random() < .3) lfP(sx, sy, '#fff1a8', 2, 14); } else if (u > .6 && reach < .2) px(c, sx - 1, sy - 1, 3, 2, '#ff4a4a'); },
  reboot: (c, st, lf, t, k, g) => { if (g.kind === 'decor' && !g.ref) return; const a = g.kind === 'decor' ? [g.ref.x - 7, g.ref.y + 3, 15, 9] : [g.ax - 7, g.ay - 14, 15, 12], u = k / lf.dur;
    if (u < .35){ px(c, a[0], a[1], a[2], a[3], '#050a06'); if (Math.floor(k * 10) % 2) px(c, a[0], a[1] + 4, a[2], 1, '#1a3a24'); } else if (u < .42) px(c, a[0], a[1], a[2], a[3], 'rgba(255,255,255,.8)');
    else if (u < .8){ px(c, a[0], a[1], a[2], a[3], '#050a06'); px(c, a[0] + 1, a[1] + a[3] - 3, Math.round((u - .42) / .38 * (a[2] - 2)), 1, '#7cf0a0'); } },
  bookfly: (c, st, lf, t, k, g, e) => { if (k > 1) return; const sx = g.ax, sy = g.ay - 2, x = sx + (e.x - sx) * k, y = sy + (e.y - 8 - sy) * k - Math.sin(k * 3.14) * 8; px(c, x - 3, y - 2, 7, 4, INK); px(c, x - 2, y - 1, 2, 2, '#f4ecd8'); px(c, x, y - 1, 3, 2, '#7fb0d6'); },
  page: (c, st, lf, t, k, g, e) => { px(c, e.x + (Math.floor(k * 2.5) % 2 ? -2 : 2), e.y - 12, 2, 1, '#f4ecd8'); },
  chalk: (c, st, lf, t, k, g) => { if (Math.random() < CH.dt * 8) lfP(g.ax - 6 + (k * 6) % 11, g.ay - 6, '#f4ecd8', 1, 8); },
  stir: (c, st, lf, t, k, g, e) => { const cx = L(st, MXL() + 16), cy = st.y + 21, tx = cx + Math.sin(k * 5) * 4, ty = cy - 6 + Math.cos(k * 5) * 1.5; line(c, e.x + 5, e.y - 12, tx, ty, INK); line(c, e.x + 5, e.y - 13, tx, ty - 1, '#c9a46a');
    if (Math.random() < CH.dt * 16) st.bub.push({x: cx - 7 + Math.random() * 14, y: cy + 8, l: 1}); glowAt(c, cx, cy, 24, st.bot.color, .12 + .08 * Math.sin(k * 6)); if (Math.random() < CH.dt * 5) lfP(tx, ty, '#fff', 1, 10); },
  glow: (c, st, lf, t, k, g) => { const y = g.kind === 'spot' ? g.ay - 12 : g.ay - 9, p = .5 + .5 * Math.sin(k * 6); glowAt(c, g.ax, y, 14 + p * 6, g.kind === 'spot' ? '#7fe0ff' : '#b06cff', .22 + .2 * p); px(c, g.ax - 5 + (k * 14) % 10, y - 2 + Math.sin(k * 9) * 3, 2, 1, '#fff'); if (Math.random() < CH.dt * 6) lfP(g.ax, y - 4, '#e8d7ff', 1, 10); },
  flare: (c, st, lf, t, k, g) => { const p = .5 + .5 * Math.sin(k * 7); glowAt(c, g.ax, g.ay - 8, 18 + p * 4, '#ffb627', .25 + .15 * p); if (Math.random() < CH.dt * 8) lfP(g.ax - 3 + Math.random() * 6, g.ay - 10, '#ffd166', 1, 12); },
  runes: (c, st, lf, t, k, g) => { if (!g.ref) return; const cx = g.ref.x + 7, cy = g.ref.y - 4, p = .5 + .5 * Math.sin(k * 5); for (let a = 0; a < 6.28; a += .3) px(c, cx + Math.cos(a + k) * 8, cy + Math.sin(a + k) * 4, 1, 1, p > .5 ? '#e8d7ff' : '#b06cff'); glowAt(c, cx, cy, 14, '#b06cff', .2 + .2 * p); },
  scope: (c, st, lf, t, k, g) => { for (let i = 0; i < 4; i++) if ((Math.floor(k * 3) + i) % 3) px(c, g.ax - 6 + i * 5, g.ay - (g.kind === 'prop' ? 16 : 18) - (i & 1) * 3, 1, 1, '#fff'); if (g.kind === 'prop' && g.ref && Math.floor(k * 4) % 2) px(c, g.ref.x + 11, g.ref.y - 7, 2, 2, '#fff'); },
  sparkle: (c, st, lf, t, k, g) => { const p = .5 + .5 * Math.sin(k * 8); glowAt(c, g.ax, g.ay - 8, 10 + p * 4, '#ff8ad0', .15 + .2 * p); if (Math.random() < CH.dt * 10){ const x = g.ax - 6 + Math.random() * 12, y = g.ay - 14 + Math.random() * 8; px(c, x, y, 1, 1, '#fff'); px(c, x - 1, y, 3, 1, 'rgba(255,255,255,.5)'); px(c, x, y - 1, 1, 3, 'rgba(255,255,255,.5)'); } },
  beacon: (c, st, lf, t, k, g) => { if (g.kind === 'prop' && !g.ref) return; const x = g.kind === 'prop' ? g.ref.x + 6 : g.ax, y = g.kind === 'prop' ? g.ref.y - 12 : g.ay - 10, p = .5 + .5 * Math.sin(k * 7); glowAt(c, x, y, 28 + p * 8, '#ffb627', .3 + .2 * p); px(c, x - 2, y - 4 - Math.floor(p * 3), 4, 4, '#ffd166'); px(c, x - 1, y - 6 - Math.floor(p * 3), 2, 2, '#fff1a8'); if (Math.random() < CH.dt * 14) lfP(x, y - 4, '#ffd166', 1, 22); },
  map: (c, st, lf, t, k, g) => { if (g.kind === 'prop' && g.ref){ const x = g.ref.x + 3 + Math.floor(k * 1.5) % 9; px(c, x, g.ref.y - 9, 2, 2, '#e5484d'); glowAt(c, x, g.ref.y - 8, 6, '#e5484d', .25); } },
  lever: (c, st, lf, t, k, g) => { const M = lfM(st), n = Math.floor(k / 1.6); if (n !== lf.cn){ lf.cn = n; for (let i = 0; i < 5; i++) st.sparks.push({x: M.x + 8 + Math.random() * 16, y: M.y + 4, vx: (Math.random() - .5) * 30, vy: -Math.random() * 30, l: .5}); st.smoke.push({x: M.x + 7, y: M.y - 6, l: 1}); SFX.chip('thud'); } glowAt(c, g.ax, g.ay - 4, 8, '#9dff6a', .25); },
  hammer: (c, st, lf, t, k, g) => { if (g.kind === 'prop' && Math.floor(k * 5) % 2 === 0) for (let i = 0; i < 3; i++) px(c, g.ax - 3 + Math.random() * 9, g.ay - 13 - Math.random() * 4, 1, 1, i ? '#ffd166' : '#fff1a8'); },
  blow: (c, st, lf, t, k, g, e) => { const M = lfM(st), fx = M.x + 16, fy = M.y + 10, p = .5 + .5 * Math.sin(k * 4); glowAt(c, fx, fy, 20 + p * 10, '#ff7a1a', .2 + .25 * p);
    for (let i = 0; i < 3; i++){ const f = (k * 2 + i / 3) % 1; px(c, e.x + (fx - e.x) * f, e.y - 10 + (fy - e.y + 10) * f, 2, 1, 'rgba(255,255,255,.6)'); } if (Math.random() < CH.dt * 8) st.sparks.push({x: fx + (Math.random() - .5) * 10, y: fy, vx: (Math.random() - .5) * 30, vy: -Math.random() * 30 - 10, l: .5}); },
  roll: (c, st, lf, t, k, g) => { const u = Math.min(1, k / (lf.dur * .7)), w = Math.round(u * 10); px(c, g.ax - 5, g.ay - 8, w, 2, '#6b5038'); px(c, g.ax - 6 + w, g.ay - 10, 3, 4, INK); px(c, g.ax - 5 + w, g.ay - 9, 1, 2, '#bfe0ff'); },
  spotfx: (c, st, lf, t, k, g) => { if (Math.random() < CH.dt * 5) lfP(g.ax - 5 + Math.random() * 10, g.ay - 12, st.bot.color, 1, 8); }
};
function lfFx(c, st, t){ const lf = st.lf; if (!lf || lf.stage !== 1 || !lf.act || !lf.act.fx || lf.soc) return; const F = LF_FX[lf.act.fx], g = lf.tg; if (F && g) F(c, st, lf, t, lf.k, g, st.bug); }
// ---- the furniture of each spot (anchored bottom-centre); animates while the bug is using it; locked spots are dim
const tbl = (c, x, y, col) => { col = col || '#6b5038'; px(c, x - 7, y - 6, 14, 1, INK); px(c, x - 6, y - 6, 12, 3, col); px(c, x - 6, y - 6, 12, 1, shade(col, .3)); px(c, x - 6, y - 3, 1, 4, INK); px(c, x + 5, y - 3, 1, 4, INK); };
const SPOT_ART = {
  abacus: (c, x, y, t, on) => { tbl(c, x, y); px(c, x - 4, y - 11, 8, 5, INK); px(c, x - 3, y - 10, 6, 3, '#3a2a1a'); for (let i = 0; i < 4; i++) px(c, x - 3 + ((i * 2 + (on ? Math.floor(t * 5) : 0)) % 5), y - 9 + (i & 1), 1, 1, GOLD); },
  readdesk: (c, x, y, t, on) => { tbl(c, x, y); px(c, x - 3, y - 9, 7, 3, INK); px(c, x - 2, y - 8, 3, 1, '#f4ecd8'); px(c, x + 1, y - 8, 3, 1, '#e3d6b8'); if (on && Math.floor(t * 3) % 2) px(c, x + 1, y - 10, 2, 1, '#f4ecd8'); },
  ledger: (c, x, y, t, on) => { tbl(c, x, y, '#4a3a5a'); px(c, x - 3, y - 9, 7, 3, INK); px(c, x - 2, y - 8, 5, 1, '#f4ecd8'); if (on) px(c, x - 2 + Math.floor(t * 4) % 5, y - 7, 1, 1, '#7fe0c8'); },
  maptable: (c, x, y, t, on) => { tbl(c, x, y); px(c, x - 5, y - 8, 10, 2, '#d8c8a0'); px(c, x - 3, y - 8, 1, 1, '#c0461a'); px(c, x + 1, y - 7, 2, 1, '#2f5d8a'); if (on) px(c, x - 4 + Math.floor(t * 4) % 8, y - 8, 1, 1, '#ffb35a'); },
  blueprint: (c, x, y, t, on) => { tbl(c, x, y); px(c, x - 5, y - 8, 10, 2, '#2f6bb0'); px(c, x - 4, y - 8, 4, 1, '#bfe0ff'); if (on) px(c, x + 1 + Math.floor(t * 3) % 3, y - 7, 2, 1, '#bfe0ff'); },
  vault: (c, x, y, t, on) => { box(c, x - 5, y - 10, 11, 11, '#5a6070'); px(c, x - 1, y - 6, 3, 3, GOLD); px(c, x, y - 5, 1, 1, INK); if (on){ glowAt(c, x, y - 5, 10, '#ffd166', .25); px(c, x + 2, y - 12 - (t * 8) % 4, 1, 1, '#ffd166'); } },
  chart: (c, x, y, t, on) => { box(c, x - 8, y - 15, 17, 14, '#161c2c'); for (let i = 0; i < 5; i++){ const h = 2 + Math.round(3 + 2.5 * Math.sin(t * (on ? 3 : .5) + i * 1.7)); px(c, x - 6 + i * 3, y - 4 - h, 2, h, i & 1 ? '#7fe0a0' : '#ff6b6b'); } },
  ticker: (c, x, y, t, on) => { box(c, x - 8, y - 12, 17, 9, '#0c1020'); for (let i = 0; i < 3; i++) px(c, x - 7 + ((t * (on ? 16 : 3) + i * 6) % 14), y - 9 + (i & 1) * 2, 2, 1, i === 1 ? '#ff6b6b' : '#7fe0a0'); },
  reel: (c, x, y, t, on) => { box(c, x - 5, y - 9, 10, 10, '#8a5a2a'); px(c, x - 3, y - 7, 6, 6, '#c9783a'); px(c, x - 1, y - 5, 2, 2, INK); if (on) px(c, x - 3 + Math.floor(t * 8) % 5, y - 7 + (Math.floor(t * 8) % 3) * 2, 1, 1, '#fff1a8'); },
  switch: (c, x, y, t, on) => { box(c, x - 8, y - 15, 17, 14, '#2a3350'); for (let i = 0; i < 6; i++) px(c, x - 6 + (i % 3) * 5, y - 12 + (i >> 1) * 4 - (i >> 1), 2, 2, (Math.floor(t * (on ? 5 : 1) + i * 2) % 3) ? '#9dff6a' : '#335a2a'); },
  beacon: (c, x, y, t, on) => { box(c, x - 3, y - 13, 7, 10, '#2a3350'); px(c, x - 1, y - 11, 3, 3, on ? '#ffd166' : '#6a5a2a'); px(c, x, y - 6, 1, 5, '#6a6478'); if (on){ glowAt(c, x, y - 10, 12, '#ffd166', .25 + .1 * Math.sin(t * 6)); } },
  screen: (c, x, y, t, on) => { box(c, x - 8, y - 15, 17, 14, '#10202a'); for (let i = 0; i < 4; i++) px(c, x - 6, y - 12 + i * 3, 5 + ((i * 3 + (on ? Math.floor(t * 4) : 0)) % 6), 1, '#7fe0ff'); px(c, x - 6, y - 4 - (on ? Math.floor(t * 3) % 8 : 0), 13, 1, 'rgba(127,224,255,.4)'); },
  pedestal: (c, x, y, t, on) => { box(c, x - 3, y - 7, 7, 8, '#5a6070'); const k = on ? Math.sin(t * 5) : 0, cy = y - 12 + Math.round(Math.sin(t * 2)); px(c, x, cy - 2, 1, 1, '#7fe0ff'); px(c, x - 1, cy - 1, 3, 2, on ? '#7fe0ff' : '#3a6a7a'); px(c, x, cy + 1, 1, 1, '#7fe0ff'); if (on) glowAt(c, x, cy, 12 + k * 3, '#7fe0ff', .28); },
  telescope: (c, x, y, t, on) => { box(c, x - 8, y - 15, 17, 14, '#0b1230'); px(c, x - 6, y - 12, 1, 1, '#f4ecd8'); px(c, x + 4, y - 9, 1, 1, '#9fd8ff'); line(c, x - 4, y - 4, x + 4, y - 10, INK); line(c, x - 4, y - 5, x + 3, y - 10, '#b8bec8'); if (on && Math.floor(t * 3) % 2) px(c, x + 5, y - 12, 1, 1, '#fff'); },
  shelf: (c, x, y, t, on) => { box(c, x - 8, y - 17, 17, 16, '#4a3626'); const cs = ['#7fb0d6', '#c0461a', '#e0a458', '#7cf0a0', '#b06cff']; for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) px(c, x - 7 + i * 3, y - 15 + r * 7 + (on && r === 0 && i === 2 ? 1 : 0), 2, 5, cs[(i + r * 2) % 5]); },
  chalk: (c, x, y, t, on) => { box(c, x - 8, y - 15, 17, 14, '#1d3a2e'); px(c, x - 6, y - 12, 8, 1, '#f4ecd8'); px(c, x - 6, y - 9, 11, 1, '#f4ecd8'); px(c, x - 6, y - 6, on ? 1 + Math.floor(t * 6) % 11 : 5, 1, '#f4ecd8'); },
  globe: (c, x, y, t, on) => { px(c, x - 3, y - 2, 7, 2, INK); px(c, x, y - 5, 1, 4, '#8a6a40'); disc(c, x, y - 9, 4, INK); disc(c, x, y - 9, 3, '#2f6bb0'); px(c, x - 1 + Math.floor(on ? t * 2 : 0) % 3, y - 10, 2, 2, '#4a9a5a'); },
  rack: (c, x, y, t, on) => { px(c, x - 8, y - 15, 17, 2, INK); px(c, x - 7, y - 15, 15, 1, '#8a6a40'); for (let i = 0; i < 3; i++){ px(c, x - 6 + i * 6, y - 13, 3, 4, INK); px(c, x - 5 + i * 6, y - 12, 1, 2, on ? '#ffe9a8' : '#ffb35a'); if (on) glowAt(c, x - 5 + i * 6, y - 11, 6, '#ffb35a', .2); } },
  crate: (c, x, y, t, on) => { box(c, x - 6, y - 7, 9, 8, '#a07a4a'); box(c, x - 2, y - 11, 7, 5, '#8a6a3a'); px(c, x - 5, y - 4, 7, 1, '#6b4a2a'); },
  parcels: (c, x, y, t, on) => { box(c, x - 6, y - 7, 9, 8, '#c9a06a'); box(c, x - 1, y - 11, 7, 5, '#e0b878'); px(c, x - 2, y - 7, 1, 7, '#c0461a'); if (on) px(c, x + 6, y - 9 - Math.floor(t * 4) % 3, 3, 3, '#f4ecd8'); },
  mailbox: (c, x, y, t, on) => { box(c, x - 5, y - 14, 11, 10, '#2f5d8a'); px(c, x - 3, y - 10, 7, 2, INK); px(c, x + 5, y - 15 + (on ? 0 : 3), 1, 4, '#ff6b6b'); },
  tray: (c, x, y, t, on) => { tbl(c, x, y, '#4a3a5a'); const cs = ['#ff8ad0', '#7fe0ff', '#ffd166', '#7cf0a0']; for (let i = 0; i < 4; i++) px(c, x - 4 + i * 2, y - 8, 1, 2, cs[i]); if (on && Math.floor(t * 6) % 2) px(c, x - 4 + (Math.floor(t * 3) % 4) * 2, y - 10, 1, 1, '#fff'); },
  case: (c, x, y, t, on) => { box(c, x - 6, y - 14, 13, 12, '#1d2a44'); px(c, x - 1, y - 9, 3, 3, '#ff8ad0'); px(c, x, y - 10, 1, 1, '#fff'); glowAt(c, x, y - 8, 9, '#ff8ad0', on ? .3 : .1); },
  wheel: (c, x, y, t, on) => { px(c, x - 3, y - 2, 7, 2, INK); px(c, x - 1, y - 7, 3, 6, '#5a6070'); disc(c, x, y - 8, 4, INK); disc(c, x, y - 8, 3, '#9aa0aa'); px(c, x - 2 + Math.floor(on ? t * 14 : 0) % 4, y - 8, 1, 1, '#5a6070'); if (on && Math.floor(t * 8) % 2) px(c, x + 4, y - 10, 1, 1, '#fff1a8'); },
  dig: (c, x, y, t, on) => { px(c, x - 8, y - 3, 17, 4, '#4a3524'); px(c, x - 6, y - 5, 11, 2, '#6b4c33'); px(c, x - 3, y - 7, 5, 2, '#6b4c33'); px(c, x - 3, y - 2, 6, 2, '#0b0709'); if (on) for (let i = 0; i < 4; i++) px(c, x - 3 + ((t * 9 + i * 5) % 8), y - 4 - (t * 12 + i * 3) % 7, 1, 1, '#8a6a50'); },
  toolbox: (c, x, y, t, on) => { box(c, x - 6, y - 7, 13, 8, '#b04a3a'); px(c, x - 2, y - 10, 5, 3, INK); px(c, x - 1, y - 9, 3, 1, '#9aa0aa'); px(c, x - 6, y - 4, 13, 1, '#7a2f26'); },
  lever: (c, x, y, t, on) => { box(c, x - 7, y - 15, 15, 14, '#2a2f40'); px(c, x - 1, y - 7, 3, 3, INK); line(c, x, y - 6, x + (on ? 4 : -4), y - 12, '#c9ccd1'); px(c, x + (on ? 4 : -4) - 1, y - 13, 3, 2, '#ff5a4a'); px(c, x - 5, y - 4, 2, 2, on ? '#9dff6a' : '#335a2a'); },
  anvil: (c, x, y, t, on) => { px(c, x - 4, y - 3, 9, 4, '#6b4a3a'); px(c, x - 6, y - 7, 13, 4, INK); px(c, x - 5, y - 7, 11, 2, '#8a909c'); px(c, x - 5, y - 5, 11, 1, '#6b7280'); px(c, x + 5, y - 7, 3, 2, '#8a909c'); if (on && Math.floor(t * 6) % 2) for (let i = 0; i < 3; i++) px(c, x - 3 + i * 3 + Math.floor(t * 12) % 3, y - 10 - i % 2, 1, 1, '#ffd166'); },
  furnace: (c, x, y, t, on) => { box(c, x - 9, y - 16, 19, 15, '#5a4a42'); px(c, x - 5, y - 11, 11, 8, INK); for (let i = 0; i < 5; i++) px(c, x - 4 + i * 2, y - 8 + (i & 1), 2, 4, on ? (Math.random() < .6 ? '#ff9f1c' : '#c0461a') : '#4a2a20'); if (on) glowAt(c, x, y - 8, 16, '#ff7a1a', .3); },
  turntable: (c, x, y, t, on) => { tbl(c, x, y, '#3a2a4a'); disc(c, x, y - 8, 4, INK); disc(c, x, y - 8, 3, '#1a1a2a'); px(c, x - 1 + Math.floor(on ? t * 6 : 0) % 3, y - 8, 1, 1, '#ff5fb8'); },
  speaker: (c, x, y, t, on) => { box(c, x - 6, y - 15, 13, 14, '#2a2a3a'); const r = on ? 3 + Math.round(Math.sin(t * 12)) : 2; disc(c, x, y - 6, r, '#5a5a70'); disc(c, x, y - 11, 1, '#5a5a70'); }
};
function chSpotsDraw(c, t){
  for (const n in ST){ const st = ST[n]; if (!st.room) continue; const lvl = chLvl(st.bot.name), sp = chSpots(st), nU = Math.min(sp.length, lvl >= 5 ? sp.length : lvl);
    for (const s_ of sp){ const A = SPOT_ART[s_.k]; if (!A) continue; const lock = s_.i >= nU; if (lock) c.globalAlpha = .4; A(c, s_.x, s_.y, t, !lock && st.on && st.cur === s_.i); if (lock) c.globalAlpha = 1; }
    ciFx(c, st, t); lfFx(c, st, t); todoDrawBoard(c, st, t); }
}
// ---- Paper Bot ledger-desk abacus state: bead splits per row (beads on the left), advanced by paperAbacusSnap()
const PAPER_ABACUS = {n: null, t0: -99, from: [2, 1, 3], to: [2, 1, 3]};
function paperAbacusSnap(t){ const PA = PAPER_ABACUS; PA.from = PA.to.slice(); PA.to = PA.to.map((v, r) => (v + 1 + Math.floor(Math.abs(Math.sin(t * 7.3 + r * 2.1)) * 3)) % 5); PA.t0 = t; }
// ---- Paper Bot trader room extras (visual only, null-safe): neon strip, pipe + cables, ledger desk (ledger, abacus, coin tray), order-tape ribbon, rainy porthole
function paperRoomDeco(c, rm, t, on, work){
  try {
    if (!c || !rm || !(rm.w >= 90)) return;
    const x0 = rm.x, y0 = rm.y, w = rm.w, ex = x0 + w - 6, INKC = '#07060c', STEEL = '#2a3040', HI = '#4a5468';
    // flickering magenta neon strip under the ceiling cap
    const fl = !on ? .25 : (Math.floor(t * 17) % 23 === 0 ? .25 : Math.floor(t * 5) % 9 === 0 ? .55 : 1);
    px(c, x0 + 5, y0 + 5, w - 10, 1, rgba('#ff2bd6', .85 * fl)); glowAt(c, x0 + Math.round(w / 2), y0 + 7, Math.round(w / 3), '#ff2bd6', .06 * fl);
    // exposed pipe with bolts, plus two sagging cables
    px(c, x0 + 5, y0 + 7, w - 10, 2, INKC); px(c, x0 + 5, y0 + 7, w - 10, 1, STEEL); px(c, x0 + 5, y0 + 7, w - 10, 1, rgba(HI, .6));
    for (let bx = x0 + 12; bx < ex - 4; bx += 17) px(c, bx, y0 + 7, 2, 2, HI);
    for (const [cx0, cx1, col] of [[x0 + 44, x0 + 60, '#ff2bd6'], [x0 + 48, x0 + 64, '#00e5ff']]){ for (let i = 0; i <= cx1 - cx0; i++){ const u = i / (cx1 - cx0); px(c, cx0 + i, y0 + 9 + Math.round(Math.sin(u * Math.PI) * 4), 1, 1, col); } }
    // porthole window with rain streaks and far neon
    const wx = ex - 7, wy = y0 + 14;
    disc(c, wx, wy, 7, INKC); disc(c, wx, wy, 6, '#6a7488'); disc(c, wx, wy, 5, '#08121c');
    px(c, wx - 4, wy + 2, 2, 2, '#ff2bd6'); px(c, wx - 1, wy + 1, 2, 3, '#00e5ff'); px(c, wx + 2, wy + 2, 2, 2, '#ffb627');
    if (rmWet()) for (let i = 0; i < 5; i++){ const q = (t * (.9 + i * .17) + i * .31) % 1, rx = wx - 3 + i * 1.5, ry = wy - 4 + Math.round(q * 8); if (Math.abs(rx - wx) < 4 && Math.abs(ry - wy) < 4) px(c, rx, ry, 1, 2, 'rgba(160,210,255,.55)'); }
    px(c, wx - 5, wy, 11, 1, rgba(HI, .7)); px(c, wx, wy - 5, 1, 11, rgba(HI, .7));
    // desk ledge with the family photo and the keepsake jar
    const lx = x0 + 6, ly = y0 + 20;
    px(c, lx - 1, ly, 36, 2, INKC); px(c, lx - 1, ly, 36, 1, STEEL);
    // ledger desk: open ledger, brass abacus (beads snap when a trade lands, else every ~8s), coin tray
    const PA = PAPER_ABACUS, BRASS = '#c9a45a', CREAM = '#d8cba8', hook = (typeof AR !== 'undefined' && AR && AR.init && Array.isArray(AR.events)) ? AR.events.length : null;
    if (hook != null){ if (PA.n != null && PA.n !== hook) paperAbacusSnap(t); PA.n = hook; } else if (t - PA.t0 > 8) paperAbacusSnap(t);
    px(c, lx, ly - 4, 13, 4, INKC); px(c, lx + 1, ly - 3, 5, 2, CREAM); px(c, lx + 7, ly - 3, 5, 2, CREAM); px(c, lx + 6, ly - 3, 1, 3, '#5a4a30');
    px(c, lx + 2, ly - 3, 3, 1, '#6a6a78'); px(c, lx + 8, ly - 3, 3, 1, '#6a6a78'); px(c, lx + 2, ly - 2, 2, 1, '#9a8a68'); px(c, lx + 8, ly - 2, 3, 1, '#9a8a68'); px(c, lx + 9, ly - 2, 1, 1, '#39ff88');
    const ax = lx + 14, ay = ly - 9, pr = Math.max(0, Math.min(1, (t - PA.t0) / .3)), ez = pr < 1 ? 1 - Math.pow(1 - pr, 3) + Math.sin(pr * Math.PI) * .25 : 1;
    px(c, ax, ay, 12, 9, INKC); px(c, ax + 1, ay + 1, 10, 7, '#2a1c0c'); px(c, ax, ay, 12, 1, '#8a5a1e'); px(c, ax, ay + 8, 12, 1, '#8a5a1e');
    for (let r = 0; r < 3; r++){ const ry = ay + 2 + r * 2; px(c, ax + 1, ry, 10, 1, '#6a6a78');
      for (let i = 0; i < 4; i++){ const toX = ax + 1 + 2 * i + (i < PA.to[r] ? 0 : 2), fromX = ax + 1 + 2 * i + (i < PA.from[r] ? 0 : 2), bx = Math.round(fromX + (toX - fromX) * ez);
        px(c, bx, ry, 2, 1, i < PA.to[r] ? BRASS : '#e8c878'); px(c, bx, ry - 1, 2, 1, rgba(BRASS, .35)); } }
    { const gl = on ? .07 + .02 * Math.sin(t * 2.3) : .03; px(c, ax + 1, Math.max(ay + 1, y0 + 16), 10, ay + 8 - Math.max(ay + 1, y0 + 16), rgba('#7fe8ff', gl)); px(c, ax - 1, ly, 14, 1, rgba('#7fe8ff', gl * 1.5)); }   // faint desk-screen glow on the abacus (stays below the top 16px)
    const cx = lx + 27;
    px(c, cx, ly - 3, 9, 3, INKC); px(c, cx + 1, ly - 2, 7, 1, '#3a4256'); px(c, cx, ly - 3, 9, 1, STEEL);
    for (let k = 0; k < 3; k++){ px(c, cx + 1, ly - 4 - k, 4, 1, k % 2 ? '#e0a020' : '#ffb627'); px(c, cx + 1, ly - 4 - k, 1, 1, '#fff1a8'); }
    px(c, cx + 6, ly - 3, 2, 1, '#ffb627'); px(c, cx + 6, ly - 3, 1, 1, '#fff1a8');
    // scrolling order tape ribbon (green = buy fills, red = sells)
    const tx = x0 + 42, tw = ex - 22 - tx;
    if (tw > 20){
      px(c, tx, y0 + 21, tw, 3, INKC); px(c, tx, y0 + 22, tw, 1, '#0d1a14');
      const off = Math.floor(t * (work ? 22 : on ? 9 : 0));
      for (let i = 0; i < tw; i += 3){ const k = i + off, h = ((k / 3 | 0) * 2654435761) >>> 0, v = (h >> 7) % 5; if (v === 4) continue;
        const up = v < 2; px(c, tx + (tw - 1 - i), y0 + 21 + (up ? 0 : 2), 1, 1, up ? '#39ff88' : '#ff4a5a'); px(c, tx + (tw - 1 - i), y0 + 22, 1, 1, up ? '#1f7a44' : '#7a2430'); } }
  } catch (e) { /* decor must never break the frame */ }
}
// ---- Claude Research room extras (visual only, null-safe, all below the top 16px): note binders + archive drawers, lens on a stand, steady desk lamp, cactus, neon strip, pipe, rainy porthole
function researchRoomDeco(c, rm, t, on, work){
  try {
    if (!c || !rm || !(rm.w >= 130)) return;
    const rsrX = rm.x, rsrY = rm.y, rsrW = rm.w, rsrE = rsrX + rsrW - 6, rsrInk = '#07060c', rsrSteel = '#2a3040', rsrHi = '#4a5468', rsrPaper = '#d8cba8', rsrCy = '#00e5ff', rsrTop = rsrY + 16;
    // neon strip + exposed pipe along the top of the wall band (steady glow)
    px(c, rsrX + 5, rsrTop, rsrW - 10, 1, rgba(rsrCy, on ? .8 : .25)); glowAt(c, rsrX + Math.round(rsrW / 2), rsrTop + 2, Math.round(rsrW / 3), rsrCy, on ? .05 : .015);
    px(c, rsrX + 5, rsrTop + 1, rsrW - 10, 2, rsrInk); px(c, rsrX + 5, rsrTop + 1, rsrW - 10, 1, rsrSteel);
    for (let bx = rsrX + 12; bx < rsrE - 4; bx += 17) px(c, bx, rsrTop + 1, 2, 2, rsrHi);
    // shelf of labeled research-note binders (spines + paper label chips)
    const rsrSx = rsrX + 6, rsrSy = rsrY + 19, rsrCols = ['#c4452f', '#2f6fb0', '#3a8a4a', '#d9a21b', '#7a4fb0', '#2a8a8a', '#b8527a'];
    px(c, rsrSx - 1, rsrSy + 5, 34, 1, rsrInk);
    for (let i = 0; i < 8; i++){ const bh = 4 - (i % 3 === 1 ? 1 : 0), bx = rsrSx + i * 4, by = rsrSy + 5 - bh; px(c, bx, by, 3, bh, rsrInk); px(c, bx, by, 2, bh, rsrCols[i % rsrCols.length]); px(c, bx, by + 1, 2, 1, rsrPaper); }
    // archive drawers (two cabinet blocks with handles + label slots)
    const rsrDx = rsrX + 42;
    for (let k = 0; k < 2; k++){ const dx = rsrDx + k * 11; px(c, dx, rsrY + 18, 10, 6, rsrInk); px(c, dx + 1, rsrY + 19, 8, 2, '#232b36'); px(c, dx + 1, rsrY + 21, 8, 2, '#2a3340'); px(c, dx + 3, rsrY + 20, 4, 1, rsrPaper); px(c, dx + 3, rsrY + 22, 4, 1, rsrPaper); px(c, dx + 4, rsrY + 19, 2, 1, rsrHi); px(c, dx + 4, rsrY + 21, 2, 1, rsrHi); }
    // magnifying lens on a stand
    const rsrLx = rsrX + 68, rsrLy = rsrY + 20;
    px(c, rsrLx - 3, rsrY + 23, 7, 1, rsrInk); px(c, rsrLx, rsrY + 21, 1, 2, rsrSteel);
    disc(c, rsrLx, rsrLy, 3, rsrInk); disc(c, rsrLx, rsrLy, 2, '#0b2630'); px(c, rsrLx - 1, rsrLy - 1, 1, 1, '#e8ffff');
    // warm desk lamp with a steady soft glow (no flicker)
    const rsrPx = rsrX + 82, rsrPy = rsrY + 18;
    px(c, rsrPx - 2, rsrY + 23, 6, 1, rsrInk); px(c, rsrPx, rsrPy + 3, 1, 4, rsrSteel); px(c, rsrPx - 2, rsrPy, 5, 3, rsrInk); px(c, rsrPx - 1, rsrPy + 1, 3, 1, '#ffd98a');
    glowAt(c, rsrPx, rsrPy + 3, 14, '#ffb627', on ? .09 : .04);
    // tiny cactus in a pot
    const rsrKx = rsrX + 92, rsrKy = rsrY + 20;
    px(c, rsrKx, rsrKy + 2, 4, 2, rsrInk); px(c, rsrKx + 1, rsrKy + 2, 2, 1, '#b8613a'); px(c, rsrKx + 1, rsrKy - 1, 2, 3, '#3f9a4a'); px(c, rsrKx, rsrKy, 1, 1, '#3f9a4a'); px(c, rsrKx + 1, rsrKy - 1, 1, 1, '#6acb70');
    // round porthole with rain streaks
    const rsrWx = rsrE - 8, rsrWy = rsrY + 20;
    disc(c, rsrWx, rsrWy, 4, rsrInk); disc(c, rsrWx, rsrWy, 3, '#6a7488'); disc(c, rsrWx, rsrWy, 2, '#08121c');
    px(c, rsrWx - 1, rsrWy + 1, 1, 1, '#ff5fb8'); px(c, rsrWx + 1, rsrWy, 1, 1, rsrCy);
    if (rmWet()) for (let i = 0; i < 3; i++){ const q = (t * (.9 + i * .2) + i * .33) % 1, ry = rsrWy - 2 + Math.round(q * 3); px(c, rsrWx - 1 + i, ry, 1, 1, 'rgba(160,210,255,.6)'); }
  } catch (e) { /* decor must never break the frame */ }
}
// ---- Sky Deck DJ booth (visual only, null-safe): twin turntables, waveform strip, speakers, visible cables
function djRoomDeco(c, rm, t, on, work){
  try {
    if (!c || !rm || !(rm.w >= 130)) return;
    const x0 = rm.x, y0 = rm.y, w = rm.w, ex = x0 + w - 6, INKC = '#07060c', STEEL = '#2a3040', HI = '#4a5468', CY = '#00e5ff', PK = '#ff5fb8';
    // grime: wall stains and drips
    for (let i = 0; i < 6; i++){ const h = ((i + 5) * 2654435761) >>> 0, gx = x0 + 6 + (h % Math.max(1, w - 14)), gl = 3 + (h >> 8) % 7; px(c, gx, y0 + 9, 1, gl, 'rgba(0,0,0,.28)'); px(c, gx - 1, y0 + 9 + gl, 3, 1, 'rgba(60,50,30,.25)'); }
    // flickering cyan neon strip under the ceiling cap
    const fl = on ? .72 : .28;
    px(c, x0 + 5, y0 + 5, w - 10, 1, rgba(CY, .85 * fl)); glowAt(c, x0 + Math.round(w / 2), y0 + 8, Math.round(w / 3), CY, .06 * fl);
    // tangled cables hanging from the ceiling (gentle sway)
    for (const [cx0, len, col, ph] of [[x0 + 24, 9, '#ff2bd6', 0], [x0 + 27, 12, CY, 1.7], [x0 + 30, 7, '#ffb627', 3.1], [x0 + Math.round(w * .55), 10, '#ff2bd6', 2.2], [x0 + Math.round(w * .55) + 3, 8, '#39ff88', .6], [x0 + w - 44, 11, '#ffb627', 4.1]]){
      for (let i = 0; i < len; i++){ const sw = Math.round(Math.sin(t * .9 + ph + i * .5) * Math.min(1.5, i / 5)) + (i > len - 4 ? (i & 1) : 0); px(c, cx0 + sw, y0 + 6 + i, 1, 1, i === len - 1 ? shade(col, .3) : col); } }
    // grimy wall vent
    const vx = ex - 40, vy = y0 + 8;
    px(c, vx, vy, 9, 5, INKC); px(c, vx + 1, vy + 1, 7, 3, STEEL); for (let k = 0; k < 3; k++) px(c, vx + 1, vy + 1 + k, 7, 1, k % 2 ? '#10141c' : '#3a4256');
    px(c, vx + 2, vy + 5, 1, 3, 'rgba(0,0,0,.4)'); px(c, vx + 6, vy + 5, 1, 2, 'rgba(60,50,30,.35)'); px(c, vx, vy + 4, 9, 1, 'rgba(60,50,30,.3)');
    // rainy porthole with far neon
    const wx = ex - 7, wy = y0 + 14;
    disc(c, wx, wy, 7, INKC); disc(c, wx, wy, 6, '#6a7488'); disc(c, wx, wy, 5, '#08121c');
    px(c, wx - 4, wy + 2, 2, 2, PK); px(c, wx - 1, wy + 1, 2, 3, CY); px(c, wx + 2, wy + 2, 2, 2, '#ffb627');
    if (rmWet()) for (let i = 0; i < 5; i++){ const q = (t * (.9 + i * .17) + i * .31) % 1, rx = wx - 3 + i * 1.5, ry = wy - 4 + Math.round(q * 8); if (Math.abs(rx - wx) < 4 && Math.abs(ry - wy) < 4) px(c, rx, ry, 1, 2, 'rgba(160,210,255,.55)'); }
    px(c, wx - 5, wy, 11, 1, rgba(HI, .7)); px(c, wx, wy - 5, 1, 11, rgba(HI, .7));
    // desk ledge
    const lx = x0 + 6, ly = y0 + 22;
    px(c, lx - 1, ly, Math.min(w - 40, 112), 2, INKC); px(c, lx - 1, ly, Math.min(w - 40, 112), 1, STEEL);
    // stacked speakers
    const spk = (sx, sy) => { px(c, sx, sy, 9, 7, INKC); px(c, sx + 1, sy + 1, 7, 5, '#1a1f2c'); px(c, sx + 1, sy + 1, 7, 1, '#2a3040');
      disc(c, sx + 4, sy + 3, 2, INKC); disc(c, sx + 4, sy + 3, 1, '#3a3f58'); };
    const spx = lx + 31; spk(spx, ly - 14); spk(spx, ly - 7);
    // twin turntables with a glowing waveform strip between them
    const deck = (dx, dir) => { px(c, dx, ly - 6, 14, 6, INKC); px(c, dx + 1, ly - 5, 12, 4, '#232b36'); px(c, dx + 1, ly - 5, 12, 1, '#3a4256');
      const a = t * (on ? 1.2 : 0) * dir, pcx = dx + 5, pcy = ly - 3; disc(c, pcx, pcy, 3, INKC); disc(c, pcx, pcy, 2, '#111'); px(c, Math.round(pcx + Math.cos(a) * 2), Math.round(pcy + Math.sin(a) * 1.5), 1, 1, PK);
      px(c, dx + 10, ly - 5, 1, 4, '#8a909c'); px(c, dx + 9, ly - 5, 1, 1, '#c9ccd8'); px(c, dx + 11, ly - 2, 2, 1, on ? '#39ff88' : '#3a4256'); };
    const d1 = lx + 43; deck(d1, 1);
    const wvx = d1 + 15, wvw = 20; px(c, wvx, ly - 8, wvw, 7, INKC); px(c, wvx + 1, ly - 7, wvw - 2, 5, rgba(CY, .12));
    for (let i = 0; i < wvw - 2; i++){ const hh = on ? 1 + Math.abs(Math.round(Math.sin(i * .9 + t * 1.2) * 1.4 + Math.sin(i * .37 - t * .7) * .6)) : 0; px(c, wvx + 1 + i, ly - 5 - hh, 1, hh * 2 + 1, rgba(i < (wvw - 2) / 2 ? CY : PK, on ? .85 : .2)); }
    glowAt(c, wvx + (wvw >> 1), ly - 5, 14, CY, on ? .07 : .02);
    deck(wvx + wvw + 1, -1);
  } catch (e) { /* decor must never break the frame */ }
}
// ---- Chrome Hearts watcher room extras (visual only, null-safe): silver cross/ring shelves under a glowing case, 3-monitor desk with IN STOCK / SOLD OUT ticker, magenta neon, pipe + cables, porthole, grimy vent, family photo + charm + coffee
function chromeRoomDeco(c, rm, t, on, work){
  try {
    if (!c || !rm || !(rm.w >= 130)) return;
    const x0 = rm.x, y0 = rm.y, w = rm.w, ex = x0 + w - 6, INKC = '#07060c', STEEL = '#2a3040', HI = '#4a5468', SIL = '#c9d2e0', SIL2 = '#7f8aa0', CY = '#00e5ff', MG = '#ff2bd6';
    // grime: seeded wall stains
    for (let i = 0; i < 6; i++){ const h = ((i + 5) * 2654435761) >>> 0, gx = x0 + 6 + (h % Math.max(1, w - 14)), gl = 3 + (h >> 8) % 7; px(c, gx, y0 + 9, 1, gl, 'rgba(0,0,0,.28)'); px(c, gx - 1, y0 + 9 + gl, 3, 1, 'rgba(60,50,30,.25)'); }
    // flickering magenta neon strip under the ceiling
    const fl = !on ? .25 : (Math.floor(t * 17) % 21 === 0 ? .2 : Math.floor(t * 6) % 8 === 0 ? .55 : 1);
    px(c, x0 + 5, y0 + 5, w - 10, 1, rgba(MG, .85 * fl)); glowAt(c, x0 + Math.round(w / 2), y0 + 8, Math.round(w / 3), MG, .06 * fl);
    // exposed pipe with bolts + cable bundle down the wall
    px(c, x0 + 5, y0 + 7, w - 10, 2, INKC); px(c, x0 + 5, y0 + 7, w - 10, 1, STEEL); px(c, x0 + 5, y0 + 7, w - 10, 1, rgba(HI, .6));
    for (let bx = x0 + 12; bx < ex - 4; bx += 17) px(c, bx, y0 + 7, 2, 2, HI);
    const cbx = x0 + 43;
    for (const [dx_, col] of [[0, MG], [1, CY], [2, '#ffb627']]) px(c, cbx + dx_, y0 + 9, 1, 14, col);
    px(c, cbx - 1, y0 + 12, 5, 1, INKC); px(c, cbx - 1, y0 + 17, 5, 1, INKC);
    // glowing display case + silver cross / ring shelves
    const sx = x0 + 6, sy = y0 + 10, sw = 34;
    px(c, sx, sy, sw, 6, INKC); px(c, sx + 1, sy + 1, sw - 2, 4, rgba(CY, .16)); px(c, sx + 1, sy + 1, sw - 2, 1, rgba('#e8ffff', .35));
    glowAt(c, sx + (sw >> 1), sy + 3, 22, CY, on ? .07 : .02);
    for (let i = 0; i < 5; i++){ const gx = sx + 3 + i * 6; px(c, gx, sy + 2, 1, 3, SIL); px(c, gx - 1, sy + 3, 3, 1, SIL); }   // display crosses
    for (let r = 0; r < 2; r++){ const ry = sy + 11 + r * 5;
      px(c, sx, ry + 3, sw, 1, INKC); px(c, sx, ry + 3, sw, 1, STEEL);
      for (let i = 0; i < 7; i++){ const gx = sx + 2 + i * 5, k = (i + r) % 3;
        if (k === 0){ px(c, gx + 1, ry, 1, 3, SIL); px(c, gx, ry + 1, 3, 1, SIL); px(c, gx + 1, ry + 1, 1, 1, '#fff'); }   // cross
        else if (k === 1){ px(c, gx, ry + 1, 3, 2, SIL2); px(c, gx + 1, ry + 1, 1, 1, INKC); px(c, gx, ry + 1, 1, 1, SIL); }   // ring
        else { px(c, gx, ry + 2, 3, 1, SIL); px(c, gx + 1, ry + 1, 1, 1, SIL); } } }   // small charm
    // porthole window with rain streaks and far neon
    const wx = ex - 7, wy = y0 + 14;
    disc(c, wx, wy, 7, INKC); disc(c, wx, wy, 6, '#6a7488'); disc(c, wx, wy, 5, '#08121c');
    px(c, wx - 4, wy + 2, 2, 2, MG); px(c, wx - 1, wy + 1, 2, 3, CY); px(c, wx + 2, wy + 2, 2, 2, '#ffb627');
    if (rmWet()) for (let i = 0; i < 5; i++){ const q = (t * (.9 + i * .17) + i * .31) % 1, rx = wx - 3 + i * 1.5, ry = wy - 4 + Math.round(q * 8); if (Math.abs(rx - wx) < 4 && Math.abs(ry - wy) < 4) px(c, rx, ry, 1, 2, 'rgba(160,210,255,.55)'); }
    px(c, wx - 5, wy, 11, 1, rgba(HI, .7)); px(c, wx, wy - 5, 1, 11, rgba(HI, .7));
    // grimy vent
    const vx = ex - 26, vy = y0 + 10;
    px(c, vx, vy, 9, 5, INKC); px(c, vx + 1, vy + 1, 7, 3, STEEL); for (let k = 0; k < 3; k++) px(c, vx + 1, vy + 1 + k, 7, 1, k % 2 ? '#10141c' : '#3a4256');
    px(c, vx + 2, vy + 5, 1, 3, 'rgba(0,0,0,.4)'); px(c, vx + 6, vy + 5, 1, 2, 'rgba(60,50,30,.35)'); px(c, vx, vy + 4, 4, 1, 'rgba(60,50,30,.4)');
    // multi-monitor desk: 3 screens, the middle one scrolls IN STOCK / SOLD OUT
    const mx0 = x0 + 48, mw = 14, my = y0 + 11, ly = y0 + 22;
    for (let m = 0; m < 3; m++){ const mx = mx0 + m * (mw + 2), mid = m === 1;
      px(c, mx, my, mw, 9, INKC); px(c, mx + 1, my + 1, mw - 2, 7, mid ? '#06121a' : rgba(m ? MG : CY, .16));
      px(c, mx + (mw >> 1) - 1, my + 9, 2, 1, STEEL);
      if (mid){
        const per = 76, off = Math.floor(t * (work ? 16 : on ? 8 : 0)) % per;
        c.save(); c.beginPath(); c.rect(mx + 1, my + 1, mw - 2, 7); c.clip();
        for (let k = -1; k < 2; k++){ const bx = mx + 2 - off + k * per; if (bx > mx + mw || bx + per < mx) continue; text(c, 'IN STOCK', bx, my + 2, on ? '#39ff88' : '#1f4a30'); text(c, 'SOLD OUT', bx + 38, my + 2, on ? '#ff4a5a' : '#5a2430'); }
        c.restore();
        px(c, mx + 2, my + 7, mw - 4, 1, rgba('#39ff88', on ? .35 : .1));
      } else for (let r = 0; r < 3; r++){ const lw = 3 + ((r * 5 + m * 3 + Math.floor(t * (work ? 4 : 1))) % 7); px(c, mx + 2, my + 2 + r * 2, Math.min(lw, mw - 4), 1, rgba(m ? MG : CY, on ? .8 : .25)); }
    }
    glowAt(c, mx0 + mw + 1, my + 4, 30, CY, on ? .05 : .01);
    // desk ledge: family photo, silver charm, coffee cup
    const dxs = mx0 - 2, dxe = Math.min(ex - 28, mx0 + 3 * (mw + 2) + 36);
    px(c, dxs, ly, dxe - dxs, 2, INKC); px(c, dxs, ly, dxe - dxs, 1, STEEL);
    const fx = mx0 + 3 * (mw + 2) + 2, fy = ly - 10;
    if (fx + 13 <= dxe){
      const hs = (rm.st && rm.st.bot && rm.st.bot.name || 'chromehearts').split('').reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7), pal = ['#ffb627', '#4fd8ff', '#39ff88', '#ff7ab8', '#b78cff'];
      px(c, fx, fy, 13, 10, INKC); px(c, fx + 1, fy + 1, 11, 8, '#c9b48a'); px(c, fx + 2, fy + 2, 9, 6, '#1d1a26');
      const bug = (bx, by, bw, bh, col) => { px(c, bx, by, bw, bh, col); px(c, bx, by - 1, bw, 1, shade(col, .2)); px(c, bx, by - 2, 1, 1, col); px(c, bx + bw - 1, by - 2, 1, 1, col); px(c, bx + 1, by, 1, 1, INKC); };
      bug(fx + 3, fy + 5, 4, 3, pal[Math.abs(hs) % 5]); bug(fx + 8, fy + 6, 2, 2, pal[Math.abs(hs >> 4) % 5]);   // small mother + sibling
      px(c, fx + 4, fy + 9, 5, 1, STEEL);
    }
    const cx_ = fx + 16;
    if (cx_ + 4 <= dxe){ px(c, cx_ + 2, ly - 6, 1, 3, SIL2); px(c, cx_ + 1, ly - 3, 3, 3, INKC); px(c, cx_ + 2, ly - 2, 1, 1, SIL); px(c, cx_ + 2, ly - 3, 1, 1, '#fff'); }   // tiny silver charm hanging on a hook
    const kx = fx + 24;
    if (kx + 8 <= dxe){ px(c, kx, ly - 6, 6, 6, INKC); px(c, kx + 1, ly - 5, 4, 4, '#e8e0d0'); px(c, kx + 1, ly - 5, 4, 1, '#3a2418'); px(c, kx + 6, ly - 4, 2, 3, INKC); px(c, kx + 6, ly - 3, 1, 1, '#e8e0d0');
      if (on) px(c, kx + 2 + Math.floor(t * 2) % 2, ly - 8, 1, 1, 'rgba(230,230,240,.35)'); }   // coffee cup + faint steam
    // compact gem-polishing station and a standing mirror, below the nameplate
    if (rm.h >= 46){
      const mirX = x0 + 8, mirY = y0 + 30, gemX = x0 + 24, gemY = y0 + 37;
      px(c, mirX + 2, mirY, 7, 12, INKC); px(c, mirX + 3, mirY + 1, 5, 9, '#8a96aa');
      px(c, mirX + 4, mirY + 2, 3, 6, '#18202e'); px(c, mirX + 5, mirY + 3, 1, 4, rgba(CY, .55));
      px(c, mirX, mirY + 11, 11, 2, INKC); px(c, mirX + 1, mirY + 11, 9, 1, STEEL);
      px(c, gemX, gemY, 14, 2, INKC); px(c, gemX + 1, gemY, 12, 1, STEEL);
      px(c, gemX + 2, gemY - 7, 10, 6, INKC); px(c, gemX + 3, gemY - 6, 8, 4, '#202634');
      px(c, gemX + 5, gemY - 5, 4, 2, on ? '#4fd8ff' : '#526275'); px(c, gemX + 6, gemY - 6, 2, 1, SIL);
      px(c, gemX + 6, gemY - 3, 2, 1, rgba(MG, on ? .9 : .35));
      px(c, gemX + 2, gemY + 2, 2, 5, INKC); px(c, gemX + 10, gemY + 2, 2, 5, INKC);
      px(c, gemX + 1, gemY + 7, 12, 1, STEEL); if (on) glowAt(c, gemX + 7, gemY - 3, 10, CY, .045);
      // tiny jeweler's hand-tool rack beside the polishing wheel
      const toolX = x0 + 42, toolY = y0 + 36;
      px(c, toolX, toolY + 7, 13, 2, INKC); px(c, toolX + 1, toolY + 7, 11, 1, STEEL);
      px(c, toolX + 2, toolY + 2, 2, 5, SIL2); px(c, toolX + 2, toolY + 1, 2, 1, SIL);
      px(c, toolX + 6, toolY + 1, 1, 6, INKC); px(c, toolX + 5, toolY + 1, 3, 1, HI); px(c, toolX + 6, toolY + 6, 1, 1, MG);
      px(c, toolX + 10, toolY + 3, 2, 4, '#7a4938'); px(c, toolX + 10, toolY + 2, 2, 1, SIL);
      if (on) px(c, toolX + 6, toolY + 6, 1, 1, CY);
    }
  } catch (e) { /* decor must never break the frame */ }
}
// ---- Coach room extras (visual only, null-safe): chalkboard with faint play diagram, whistle on a wall hook, rulebook pinned with a neon tag, cyan neon strip, exposed pipes, vent, rainy porthole
function coachRoomDeco(c, rm, t, on, work){
  try {
    if (!c || !rm || !(rm.w >= 130)) return;
    const x0 = rm.x, y0 = rm.y, w = rm.w, ex = x0 + w - 6, INKC = '#07060c', STEEL = '#2a3040', HI = '#4a5468', CY = '#00e5ff', MG = '#ff2bd6';
    // cyan neon strip under the ceiling (flickers a little)
    const fl = !on ? .25 : (Math.floor(t * 13) % 23 === 0 ? .2 : Math.floor(t * 5) % 9 === 0 ? .55 : 1);
    px(c, x0 + 5, y0 + 5, w - 10, 1, rgba(CY, .85 * fl)); glowAt(c, x0 + Math.round(w / 2), y0 + 8, Math.round(w / 3), CY, .06 * fl);
    // exposed pipes: one long run with bolts, one drop with an elbow
    px(c, x0 + 5, y0 + 7, w - 10, 2, INKC); px(c, x0 + 5, y0 + 7, w - 10, 1, STEEL); px(c, x0 + 5, y0 + 7, w - 10, 1, rgba(HI, .6));
    for (let bx = x0 + 14; bx < ex - 4; bx += 19) px(c, bx, y0 + 7, 2, 2, HI);
    const dpx = x0 + Math.round(w * .5);
    px(c, dpx, y0 + 9, 2, 12, INKC); px(c, dpx, y0 + 9, 1, 12, STEEL); px(c, dpx - 1, y0 + 20, 4, 2, INKC); px(c, dpx - 1, y0 + 20, 4, 1, HI);
    if (on) px(c, dpx, y0 + 11 + Math.floor(t * 3) % 8, 1, 1, rgba(CY, .6));
    // chalkboard with a faint play diagram
    const bx0 = x0 + 6, by0 = y0 + 11, bw = 44, bh = 22;
    px(c, bx0, by0, bw, bh, INKC); px(c, bx0 + 1, by0 + 1, bw - 2, bh - 2, '#16241f'); px(c, bx0 + 1, by0 + 1, bw - 2, 1, '#22342d');
    px(c, bx0 + 2, by0 + bh, bw - 4, 1, '#8a909c');   // chalk tray
    px(c, bx0 + 6, by0 + bh - 1, 3, 1, '#e8e0d0'); px(c, bx0 + 11, by0 + bh - 1, 2, 1, '#ff9ec7');
    const ch = 'rgba(232,240,230,.32)';
    for (const [ox, oy] of [[8, 14], [14, 7], [24, 16], [30, 6], [36, 12]]){ px(c, bx0 + ox, by0 + oy, 3, 1, ch); px(c, bx0 + ox + 1, by0 + oy - 1, 1, 3, ch); }   // X marks
    for (const [ox, oy] of [[12, 11], [20, 5], [27, 10]]) disc(c, bx0 + ox, by0 + oy, 1, ch);   // O marks
    for (let i = 0; i < 12; i++) px(c, bx0 + 9 + i, by0 + 14 - Math.round(i * .55), 1, 1, ch);   // route lines
    for (let i = 0; i < 10; i++) px(c, bx0 + 22 + i, by0 + 14 - Math.round(i * .7), 1, 1, ch);
    px(c, bx0 + 32, by0 + 7, 1, 1, ch); px(c, bx0 + 33, by0 + 8, 1, 1, ch); px(c, bx0 + 33, by0 + 6, 1, 1, ch);   // arrow head
    px(c, bx0 + 4, by0 + 18, 36, 1, 'rgba(232,240,230,.14)');
    // whistle on a wall hook
    const wx = bx0 + bw + 6, wy = y0 + 12;
    px(c, wx, wy, 2, 2, HI); px(c, wx, wy, 1, 1, '#c9ccd8');
    px(c, wx - 2, wy + 2, 1, 1, '#c9ccd8'); px(c, wx + 3, wy + 2, 1, 1, '#c9ccd8'); px(c, wx - 2, wy + 3, 1, 1, '#c9ccd8'); px(c, wx + 3, wy + 3, 1, 1, '#c9ccd8');   // lanyard loop
    px(c, wx - 2, wy + 4, 6, 3, INKC); px(c, wx - 1, wy + 5, 4, 1, '#d9dde8'); px(c, wx - 1, wy + 4, 4, 1, '#f3f4fa'); px(c, wx + 4, wy + 5, 2, 2, INKC); px(c, wx + 1, wy + 5, 1, 1, INKC);
    // rulebook pinned to the wall with a small neon tag
    const rx = wx + 12, ry = y0 + 11;
    px(c, rx, ry, 11, 14, INKC); px(c, rx + 1, ry + 1, 9, 12, '#3a2a58'); px(c, rx + 1, ry + 1, 2, 12, '#2a1c42');
    px(c, rx + 4, ry + 3, 5, 1, '#d9c9a0'); px(c, rx + 4, ry + 5, 4, 1, 'rgba(217,201,160,.6)'); px(c, rx + 4, ry + 7, 5, 1, 'rgba(217,201,160,.6)');
    px(c, rx + 5, ry - 1, 2, 2, '#ff4a5a'); px(c, rx + 5, ry - 1, 1, 1, '#ffb0b8');   // pin
    px(c, rx + 3, ry + 15, 9, 5, INKC); px(c, rx + 4, ry + 16, 7, 3, rgba(MG, on ? .35 * fl + .15 : .12));
    text(c, 'RULES', rx + 4, ry + 17 - 0, on ? '#ffd1f5' : '#7a5a74');
    px(c, rx + 3, ry + 20, 9, 1, rgba(MG, on ? .8 * fl : .2)); glowAt(c, rx + 7, ry + 18, 11, MG, on ? .06 * fl : .01);
    // grimy vent
    const vx = ex - 30, vy = y0 + 11;
    px(c, vx, vy, 9, 5, INKC); px(c, vx + 1, vy + 1, 7, 3, STEEL); for (let k = 0; k < 3; k++) px(c, vx + 1, vy + 1 + k, 7, 1, k % 2 ? '#10141c' : '#3a4256');
    px(c, vx + 2, vy + 5, 1, 3, 'rgba(0,0,0,.4)'); px(c, vx + 6, vy + 5, 1, 2, 'rgba(60,50,30,.35)');
    // rain-streaked porthole with far neon
    const px_ = ex - 7, py_ = y0 + 15;
    disc(c, px_, py_, 7, INKC); disc(c, px_, py_, 6, '#6a7488'); disc(c, px_, py_, 5, '#08121c');
    px(c, px_ - 4, py_ + 2, 2, 2, MG); px(c, px_ - 1, py_ + 1, 2, 3, CY); px(c, px_ + 2, py_ + 2, 2, 2, '#ffb627');
    if (rmWet()) for (let i = 0; i < 5; i++){ const q = (t * (.9 + i * .17) + i * .31) % 1, qx =px_ - 3 + i * 1.5, qy = py_ - 4 + Math.round(q * 8); if (Math.abs(qx - px_) < 4 && Math.abs(qy - py_) < 4) px(c, qx, qy, 1, 2, 'rgba(160,210,255,.55)'); }
    px(c, px_ - 5, py_, 11, 1, rgba(HI, .7)); px(c, px_, py_ - 5, 1, 11, rgba(HI, .7));
    // small potted fern in the lower-left corner (gentle sway)
    const fx = x0 + 7, fb = y0 + (rm.h || 64) - 3, sw = on ? Math.round(Math.sin(t * 1.3)) : 0, G1 = '#1f6b3a', G2 = '#39b36a';
    px(c, fx - 3, fb - 4, 7, 5, INKC); px(c, fx - 2, fb - 3, 5, 3, '#6a3a2a'); px(c, fx - 2, fb - 3, 5, 1, '#8a523a'); px(c, fx - 1, fb, 3, 1, INKC);   // pot
    px(c, fx, fb - 7, 1, 3, G1);   // stem
    for (const [dx, dy, col] of [[-3, -7, G1], [-2, -9, G2], [-1, -11, G1], [0, -12, G2], [1, -11, G1], [2, -9, G2], [3, -7, G1]]) px(c, fx + dx + (dy < -9 ? sw : 0), fb + dy, 1, 3, col);   // fronds
    px(c, fx - 4, fb - 6, 2, 1, G2); px(c, fx + 3, fb - 6, 2, 1, G2);
  } catch (e) { /* decor must never break the frame */ }
}
// ---- OpenD + Tunnel room extras (visual only, null-safe): wall signal meter with a wobbling green needle, spare fuse in a glass case, bundled cables to a rack with blinking green LEDs, neon strip, vent, grime
function opendRoomDeco(c, rm, t, on, work){
  try {
    if (!c || !rm || !(rm.w >= 130)) return;
    const x0 = rm.x, y0 = rm.y, w = rm.w, fy = y0 + WALLH, INKC = '#07060c', STEEL = '#2a3040', HI = '#4a5468', NGc = '#39ff88', CY = '#00e5ff', tt = +t || 0;
    // neon strip low on the back wall (above the baseboard)
    const fl = !on ? .25 : (Math.floor(tt * 11) % 29 === 0 ? .3 : 1);
    px(c, x0 + 5, y0 + WALLH - 5, w - 10, 1, rgba(CY, .7 * fl)); glowAt(c, x0 + Math.round(w / 2), y0 + WALLH - 5, Math.round(w / 3), CY, .04 * fl);
    // wall signal meter: dial with a green needle that wobbles gently
    const mx = x0 + w - 44, my = y0 + 8;
    px(c, mx, my, 15, 11, INKC); px(c, mx + 1, my + 1, 13, 9, '#0a1a14'); px(c, mx + 1, my + 1, 13, 1, '#16302a');
    for (let k = 0; k < 5; k++) px(c, mx + 2 + k * 2 + (k > 2 ? 1 : 0), my + 7, 1, 1, rgba(NGc, .5));   // scale ticks
    const wob = on ? Math.sin(tt * 1.7) * .22 + Math.sin(tt * 4.1) * .06 : -1.1, ang = -1.57 + (on ? .35 : 0) + wob;   // needle pivots at the bottom of the dial
    line(c, mx + 7, my + 9, mx + 7 + Math.cos(ang) * 6, my + 9 + Math.sin(ang) * 6, on ? NGc : '#2a5a40'); px(c, mx + 7, my + 9, 1, 1, HI);
    px(c, mx + 1, my + 11, 13, 1, STEEL);
    // vent next to the meter, with grime streaks
    const vx = mx - 14, vy = y0 + 8;
    px(c, vx, vy, 10, 6, INKC); px(c, vx + 1, vy + 1, 8, 4, STEEL); for (let k = 0; k < 4; k++) px(c, vx + 1, vy + 1 + k, 8, 1, k % 2 ? '#10141c' : '#3a4256');
    px(c, vx + 2, vy + 6, 1, 4, 'rgba(0,0,0,.4)'); px(c, vx + 7, vy + 6, 1, 3, 'rgba(60,50,30,.35)');
    // rack on the floor with blinking green LEDs
    const rx = x0 + w - 17, ry = fy + 3;
    px(c, rx, ry, 12, 22, INKC); px(c, rx + 1, ry + 1, 10, 20, '#1a2030'); px(c, rx + 1, ry + 1, 10, 1, HI);
    for (let k = 0; k < 5; k++){ px(c, rx + 2, ry + 3 + k * 4, 8, 3, '#0b0f18');
      const lit = on && (Math.floor(tt * (work ? 8 : 2) + k * 3) % 3) !== 0; px(c, rx + 3, ry + 4 + k * 4, 1, 1, lit ? NGc : '#14301f'); px(c, rx + 5, ry + 4 + k * 4, 1, 1, on && (Math.floor(tt * 3 + k * 5) % 2) ? NGc : '#14301f'); px(c, rx + 7, ry + 4 + k * 4, 2, 1, '#2a3446'); }
    px(c, rx, ry + 22, 12, 1, 'rgba(0,0,0,.45)');
    // bundled cables from the rack to the left along the floor, with ties
    const cy0 = ry + 18, cl = 34;
    for (let k = 0; k < 3; k++){ const col = ['#10131c', '#1c2a3c', '#2a1c36'][k]; px(c, rx - cl, cy0 + k, cl, 1, col); }
    px(c, rx - cl, cy0 - 1, cl, 1, INKC); px(c, rx - cl, cy0 + 3, cl, 1, 'rgba(0,0,0,.4)');
    for (let k = 6; k < cl; k += 11) px(c, rx - k, cy0 - 1, 2, 5, HI);
    if (on) px(c, rx - ((tt * 14) % cl), cy0 + 1, 2, 1, rgba(NGc, .7));   // data pulse travelling the bundle
    // spare fuse in a small glass case
    const gx = rx - cl - 2, gy = fy + 14;
    px(c, gx, gy, 11, 7, INKC); px(c, gx + 1, gy + 1, 9, 5, 'rgba(120,180,200,.28)'); px(c, gx + 1, gy + 1, 9, 1, 'rgba(220,240,255,.5)');
    px(c, gx + 3, gy + 3, 5, 2, '#d9d4c0'); px(c, gx + 2, gy + 3, 1, 2, '#b8b0a0'); px(c, gx + 8, gy + 3, 1, 2, '#b8b0a0'); px(c, gx + 4, gy + 3, 3, 1, '#ffb627');
    px(c, gx, gy + 7, 11, 1, STEEL);
    // small porthole with a sill and a potted plant (slow smooth leaf sway); all below the top 16px nameplate band
    const ppx = x0 + 22, ppy = y0 + 25, sillY = ppy + 7;
    if (isFinite(ppx) && isFinite(ppy) && sillY < fy - 7){
      disc(c, ppx, ppy, 6, INKC); disc(c, ppx, ppy, 5, '#6a7488'); disc(c, ppx, ppy, 4, '#08121c');
      px(c, ppx - 3, ppy + 1, 2, 2, rgba(CY, .6)); px(c, ppx + 1, ppy, 2, 3, rgba(NGc, .45));   // far neon through the glass
      px(c, ppx - 9, sillY, 19, 1, INKC); px(c, ppx - 9, sillY, 19, 1, STEEL); px(c, ppx - 8, sillY + 1, 17, 1, 'rgba(0,0,0,.4)');
      const potX = ppx + 3, potY = sillY - 3;   // clay pot sitting on the right end of the sill
      px(c, potX, potY, 6, 3, INKC); px(c, potX + 1, potY, 4, 2, '#b8643a'); px(c, potX + 1, potY, 4, 1, '#d98a56'); px(c, potX + 1, potY - 1, 4, 1, '#3a2a1a');
      const sw = Math.sin(tt * .9);   // slow sway, about one cycle per 7s
      const sx = Math.round(sw * 1.2), sx2 = Math.round(Math.sin(tt * .9 + 1.1) * 1.5);
      px(c, potX + 3, potY - 4, 1, 3, '#1f6a3a');                                   // stem
      px(c, potX + 2 + sx, potY - 5, 2, 1, '#2fae5a'); px(c, potX + 1 + sx, potY - 4, 1, 1, '#39ff88');   // left leaf
      px(c, potX + 4 + sx2, potY - 6, 2, 1, '#2fae5a'); px(c, potX + 5 + sx2, potY - 5, 1, 1, '#39ff88'); // right leaf
      px(c, potX + 3 + Math.round(sw * .6), potY - 7, 1, 2, '#2fae5a');             // top shoot
    }
    // grime: smudges on the wall and floor
    px(c, x0 + 14, y0 + 17, 9, 3, 'rgba(40,34,20,.22)'); px(c, x0 + Math.round(w * .45), y0 + 9, 2, 8, 'rgba(0,0,0,.18)'); px(c, x0 + Math.round(w * .6), fy + 12, 12, 2, 'rgba(0,0,0,.2)');
  } catch (e) { /* decor must never break the frame */ }
}
// ---- Claude School bug's room extras (visual only, null-safe): loft bed over a cramped desk with two equation monitors, textbook pile + rolled papers, formula board with a red-circled grade,
//      flickering cyan neon, pipes + cable bundle, rainy porthole, vent, framed family photo, pencil jar, campus pennant. Everything sits below the title band (y0+16).
function schoolRoomDeco(c, rm, t, on, work){
  try {
    if (!c || !rm || !(rm.w >= 130) || !(rm.h >= 70)) return;
    const x0 = rm.x, y0 = rm.y, w = rm.w, ex = x0 + w - 6, fy1 = y0 + rm.h - 2, INKC = '#07060c', STEEL = '#2a3040', HI = '#4a5468', CY = '#00e5ff', MG = '#ff2bd6', AM = '#ffb627', GR = '#39ff88', RD = '#ff3b4a', PAPER = '#d8cba8';
    // flickering cyan neon strip along the wall just under the title band
    const fl = !on ? .25 : (Math.floor(t * 14) % 22 === 0 ? .2 : Math.floor(t * 4) % 8 === 0 ? .55 : 1);
    px(c, x0 + 5, y0 + 17, w - 10, 1, rgba(CY, .85 * fl)); glowAt(c, x0 + Math.round(w / 2), y0 + 20, Math.round(w / 3), CY, .05 * fl);
    // exposed pipe run with bolts, one drop with an elbow
    px(c, x0 + 5, y0 + 19, w - 10, 2, INKC); px(c, x0 + 5, y0 + 19, w - 10, 1, rgba(HI, .7));
    for (let bx = x0 + 12; bx < ex - 4; bx += 17) px(c, bx, y0 + 19, 2, 2, HI);
    const dpx = x0 + 60; px(c, dpx, y0 + 21, 2, 12, INKC); px(c, dpx, y0 + 21, 1, 12, STEEL); px(c, dpx - 1, y0 + 32, 4, 2, HI);
    // cable bundle hanging off the pipe (gentle sway), splitting into colored strands
    for (const [cx0, len, col, ph] of [[x0 + 66, 14, MG, 0], [x0 + 68, 17, CY, 1.4], [x0 + 70, 11, AM, 2.7]]){
      for (let i = 0; i < len; i++){ const sw = Math.round(Math.sin(t * .8 + ph + i * .4) * Math.min(1.5, i / 6)); px(c, cx0 + sw, y0 + 21 + i, 1, 1, i === len - 1 ? shade(col, .3) : col); } }
    // grimy wall vent
    const vx = x0 + 78, vy = y0 + 23;
    px(c, vx, vy, 10, 6, INKC); px(c, vx + 1, vy + 1, 8, 4, STEEL); for (let k = 0; k < 4; k++) px(c, vx + 1, vy + 1 + k, 8, 1, k % 2 ? '#10141c' : '#3a4256');
    px(c, vx + 2, vy + 6, 1, 3, 'rgba(0,0,0,.4)'); px(c, vx + 7, vy + 6, 1, 2, 'rgba(60,50,30,.35)');
    // ---- loft: platform with bed, glowing rail, ladder
    const lx = x0 + 6, lw = 46, ly = y0 + 44;
    px(c, lx, ly, lw, 3, INKC); px(c, lx, ly, lw, 1, STEEL); px(c, lx + 2, ly + 3, 2, 6, INKC); px(c, lx + lw - 4, ly + 3, 2, 6, INKC);   // deck + brackets
    px(c, lx + 1, ly - 7, lw - 8, 7, INKC); px(c, lx + 2, ly - 6, lw - 10, 5, '#3a4a7a'); px(c, lx + 2, ly - 6, 8, 4, '#e8dcc0'); px(c, lx + 11, ly - 5, lw - 21, 4, '#5a3a8a');   // mattress, pillow, blanket
    px(c, lx + 13, ly - 4, 6, 1, rgba('#b78cff', .8)); px(c, lx + 24, ly - 3, 8, 1, rgba('#b78cff', .8));
    px(c, lx, ly - 12, 1, 12, INKC); px(c, lx, ly - 12, lw - 6, 1, INKC);   // frame post + rail (only the head end, so the bed stays visible)
    px(c, lx + lw - 6, ly - 8, 1, 8, INKC); px(c, lx + lw - 6, ly - 8, 6, 1, INKC);
    px(c, lx + 2, ly + 3, lw - 4, 1, rgba(MG, .7 * (on ? fl : .3)));   // magenta strip under the deck
    glowAt(c, lx + (lw >> 1), ly + 6, 22, MG, .05 * fl);
    const lax = lx + lw - 2;   // ladder
    px(c, lax, ly, 1, fy1 - ly, INKC); px(c, lax + 4, ly, 1, fy1 - ly, INKC);
    for (let ry = ly + 4; ry < fy1 - 2; ry += 4) px(c, lax + 1, ry, 3, 1, HI);
    // tiny campus pennant pinned under the loft deck
    const pnx = lx + 30, pny = ly + 11;
    px(c, pnx, pny, 1, 1, INKC); for (let k = 0; k < 9; k++){ const hh = Math.max(1, 5 - Math.floor(k * .55)); px(c, pnx + 1 + k, pny + Math.floor((5 - hh) / 2), 1, hh, k < 3 ? '#7a2a3a' : k < 6 ? '#b8434f' : '#e0a458'); }
    px(c, pnx + 2, pny + 2, 2, 1, '#e8dcc0');
    // ---- cramped desk under the loft
    const dy = fy1 - 16, dx = lx + 2, dw = 40;
    px(c, dx, dy, dw, 2, INKC); px(c, dx, dy, dw, 1, STEEL); px(c, dx + 2, dy + 2, 2, 14, INKC); px(c, dx + dw - 4, dy + 2, 2, 14, INKC); px(c, dx + 4, dy + 9, dw - 8, 1, rgba(HI, .5));
    // two glowing monitors with pixel equations (cursor blinks; text scrolls a little while working)
    const mon = (mx, seed) => {
      px(c, mx, dy - 13, 15, 12, INKC); px(c, mx + 1, dy - 12, 13, 9, on ? '#06161f' : '#0a0e14'); px(c, mx + 6, dy - 1, 3, 1, STEEL);
      if (on){
        const sc = work ? Math.floor(t * 3) : 0;
        for (let r_ = 0; r_ < 4; r_++){ const q = (r_ + sc + seed) % 7, len = 3 + ((q * 5 + seed) % 7), col = (r_ + seed) & 1 ? CY : GR; px(c, mx + 2, dy - 11 + r_ * 2, len, 1, rgba(col, .85));
          px(c, mx + 2 + len + 1, dy - 11 + r_ * 2, 1, 1, rgba('#e8ffff', .8)); }   // operator / exponent pip after each row
        px(c, mx + 2, dy - 4, 2, 1, rgba(AM, .9)); if (Math.floor(t * 2) % 2) px(c, mx + 5, dy - 4, 1, 1, '#e8ffff');   // sigma-ish glyph + cursor
        glowAt(c, mx + 7, dy - 7, 13, CY, .09);
      }
    };
    mon(dx + 3, 0); mon(dx + 20, 3);
    px(c, dx + 18, dy - 1, 1, 1, '#ffb627');
    // cables pouring off the desk to the floor
    for (const [cx0, col] of [[dx + dw - 3, CY], [dx + dw - 2, MG], [dx + 5, AM]]){ px(c, cx0, dy + 2, 1, 13, rgba(col, .8)); px(c, cx0 + 1, fy1 - 2, 3, 1, rgba(col, .8)); }
    // framed pixel photo of this bug's own family: two parents + a little sibling
    const fx = dx + dw - 12, fy = dy - 10;
    px(c, fx, fy, 10, 9, INKC); px(c, fx + 1, fy + 1, 8, 7, '#c9b48a'); px(c, fx + 2, fy + 2, 6, 5, '#26324a');
    const fb = (bx, by, bw, bh, col) => { px(c, bx, by, bw, bh, col); px(c, bx, by - 1, bw, 1, shade(col, .2)); px(c, bx, by - 2, 1, 1, col); px(c, bx + bw - 1, by - 2, 1, 1, col); };
    fb(fx + 2, fy + 5, 3, 2, '#e0a458'); fb(fx + 5, fy + 5, 3, 2, '#7ac0e8'); fb(fx + 4, fy + 6, 2, 1, '#ffd1ec');
    // keepsake: old pencil jar with a few worn pencils
    const jx = dx + 14, jy = dy - 8;
    px(c, jx, jy + 3, 5, 5, INKC); px(c, jx + 1, jy + 4, 3, 3, 'rgba(160,210,255,.35)'); px(c, jx + 1, jy + 4, 1, 3, 'rgba(255,255,255,.35)');
    px(c, jx + 1, jy, 1, 4, AM); px(c, jx + 2, jy - 1, 1, 5, RD); px(c, jx + 3, jy + 1, 1, 3, CY); px(c, jx + 1, jy - 1, 1, 1, '#e8dcc0'); px(c, jx + 3, jy, 1, 1, '#e8dcc0');
    // ---- tall textbook pile + rolled papers
    const bx = x0 + 58, by = fy1;
    px(c, bx - 2, by - 1, 22, 1, 'rgba(0,0,0,.35)');
    [[0, 14, '#3a4a7a'], [1, 12, '#7a2a3a'], [0, 13, '#2f6a5a'], [2, 11, '#6a4a1a'], [1, 12, '#5a3a8a'], [0, 14, '#3a4a7a'], [2, 10, '#7a2a3a'], [1, 11, '#2f6a5a'], [3, 8, '#6a4a1a']].forEach(([o, bw, col], i) => {
      const yy = by - 4 - i * 3; px(c, bx + o, yy, bw, 3, INKC); px(c, bx + o + 1, yy + 1, bw - 2, 1, col); px(c, bx + o + 1, yy + 1, 2, 1, shade(col, .35)); px(c, bx + o + bw - 3, yy + 1, 1, 1, '#e8dcc0'); });
    px(c, bx + 3, by - 4 - 9 * 3 - 1, 7, 1, PAPER);   // loose sheet on top
    for (const [rx, rl, col] of [[bx + 15, 14, '#e8dcc0'], [bx + 17, 12, '#b8e8ff'], [bx + 19, 15, '#d8cba8']]){ px(c, rx, by - rl, 2, rl, INKC); px(c, rx, by - rl + 1, 1, rl - 1, col); px(c, rx, by - rl, 2, 1, shade(col, -.2)); }   // rolled papers leaning on the pile
    // ---- chalk/holo board with a scribbled formula and a red-circled grade
    const bdx = x0 + 96, bdy = y0 + 30, bdw = 34, bdh = 22;
    px(c, bdx, bdy, bdw, bdh, INKC); px(c, bdx + 1, bdy + 1, bdw - 2, bdh - 2, '#0c2a2a'); px(c, bdx + 1, bdy + 1, bdw - 2, 1, rgba(CY, .35)); px(c, bdx + 1, bdy + 1, 1, bdh - 2, rgba(CY, .2));
    px(c, bdx + 2, bdy + bdh, bdw - 4, 1, STEEL); px(c, bdx + 5, bdy + bdh, 4, 1, '#e8dcc0');   // chalk tray + chalk
    const ch = rgba('#e8f4ee', .85);
    px(c, bdx + 3, bdy + 4, 3, 1, ch); px(c, bdx + 4, bdy + 3, 1, 4, ch); px(c, bdx + 7, bdy + 4, 5, 1, ch); px(c, bdx + 7, bdy + 6, 5, 1, ch); px(c, bdx + 13, bdy + 3, 1, 4, ch); px(c, bdx + 15, bdy + 4, 4, 1, ch); px(c, bdx + 17, bdy + 3, 1, 3, ch);   // f(x) = ...
    px(c, bdx + 3, bdy + 9, 2, 3, ch); px(c, bdx + 3, bdy + 12, 7, 1, ch); px(c, bdx + 6, bdy + 9, 3, 1, ch); px(c, bdx + 10, bdy + 10, 2, 1, ch); px(c, bdx + 13, bdy + 9, 3, 4, ch); px(c, bdx + 14, bdy + 10, 1, 2, '#0c2a2a');   // integral + body
    line(c, bdx + 3, bdy + 16, bdx + 14, bdy + 16, rgba(CY, .6)); px(c, bdx + 4, bdy + 18, 6, 1, rgba('#e8f4ee', .5));
    const gx = bdx + bdw - 9, gy = bdy + 14; disc(c, gx, gy, 5, RD); disc(c, gx, gy, 4, '#0c2a2a'); px(c, gx + 3, gy - 4, 2, 1, RD);   // red circle
    text(c, 'A', gx, gy - 2, '#ffd0d0', 'center', null);
    glowAt(c, bdx + (bdw >> 1), bdy + (bdh >> 1), 20, CY, .04 * fl);
    // compact book nook tucked into the lower right corner; title band stays clear
    const nx = x0 + w - 30, ny = fy1 - 13;
    px(c, nx, ny + 5, 19, 2, INKC); px(c, nx + 1, ny + 5, 17, 1, STEEL);
    px(c, nx + 2, ny + 2, 5, 3, INKC); px(c, nx + 3, ny + 2, 3, 2, '#7a2a3a');
    px(c, nx + 7, ny + 1, 5, 4, INKC); px(c, nx + 8, ny + 1, 3, 3, '#3a4a7a');
    px(c, nx + 12, ny + 3, 5, 2, INKC); px(c, nx + 13, ny + 3, 3, 1, '#2f6a5a');
    // tiny potted fern
    px(c, nx + 15, ny + 2, 4, 4, INKC); px(c, nx + 16, ny + 3, 2, 2, '#8a4e35');
    px(c, nx + 16, ny, 1, 3, GR); px(c, nx + 14, ny + 1, 2, 1, '#2fae5a'); px(c, nx + 17, ny + 1, 2, 1, '#2fae5a');
    px(c, nx + 15, ny - 1, 2, 1, GR);
    // ---- rainy porthole with far neon
    const wx = Math.max(x0 + 124, ex - 14), wy = y0 + 38;
    disc(c, wx, wy, 8, INKC); disc(c, wx, wy, 7, '#6a7488'); disc(c, wx, wy, 6, '#08121c');
    px(c, wx - 4, wy + 2, 2, 3, MG); px(c, wx - 1, wy + 1, 2, 4, CY); px(c, wx + 2, wy + 2, 2, 3, AM); px(c, wx - 3, wy - 2, 1, 1, '#ffd166');
    if (rmWet()) for (let i = 0; i < 6; i++){ const q = (t * (.9 + i * .17) + i * .31) % 1, rx = wx - 4 + i * 1.5, ry = wy - 5 + Math.round(q * 10); if (Math.abs(rx - wx) < 5 && Math.abs(ry - wy) < 5) px(c, rx, ry, 1, 2, 'rgba(160,210,255,.55)'); }
    px(c, wx - 6, wy, 13, 1, rgba(HI, .7)); px(c, wx, wy - 6, 1, 13, rgba(HI, .7));
  } catch (e) { /* decor must never break the frame */ }
}
// ---- Main Shell room extras (visual only, null-safe): wall tool rack (pickaxe/shovel/drill bits), terminal with slow cursor, pipes, neon strip, cable clutter, tiny noodle stand with steaming bowl at the right (tunnel-mouth) edge. Top 16 px stays clear for the name plate.
function shellRoomDeco(c, rm, t, on, work){
  try {
    if (!c || !rm || !(rm.w >= 130) || !(rm.h >= 70)) return;
    const x0 = rm.x, y0 = rm.y, w = rm.w, fy1 = y0 + rm.h - 2, INKC = '#07060c', STEEL = '#2a3040', HI = '#4a5468', tt = +t || 0, CYc = '#00e5ff', GRc = '#39ff88', AMc = '#ffb627';
    const msrFl = !on ? .3 : .8 + .2 * Math.sin(tt * .9);   // slow smooth neon breathing
    // neon strip + pipe run under the name plate band
    px(c, x0 + 5, y0 + 17, w - 10, 1, rgba(CYc, .7 * msrFl)); glowAt(c, x0 + Math.round(w / 2), y0 + 20, Math.round(w / 3), CYc, .04 * msrFl);
    px(c, x0 + 5, y0 + 19, w - 10, 2, INKC); px(c, x0 + 5, y0 + 19, w - 10, 1, rgba(HI, .7));
    for (let bx = x0 + 12; bx < x0 + w - 10; bx += 19) px(c, bx, y0 + 19, 2, 2, HI);
    const dpx = x0 + 40; px(c, dpx, y0 + 21, 2, 10, INKC); px(c, dpx, y0 + 21, 1, 10, STEEL); px(c, dpx - 1, y0 + 30, 4, 2, HI);
    // wall rack with pickaxe, shovel, drill-bit silhouettes
    const rx = x0 + 8, ry = y0 + 26;
    px(c, rx, ry + 22, 36, 2, INKC); px(c, rx, ry + 22, 36, 1, STEEL);
    px(c, rx, ry, 1, 1, HI); px(c, rx + 35, ry, 1, 1, HI); px(c, rx + 1, ry, 34, 1, INKC);
    // pickaxe
    px(c, rx + 6, ry + 4, 1, 18, '#3a2a1a'); px(c, rx + 2, ry + 3, 9, 1, '#5a6478'); px(c, rx + 1, ry + 4, 2, 1, '#5a6478'); px(c, rx + 10, ry + 4, 2, 1, '#5a6478');
    // shovel
    px(c, rx + 17, ry + 3, 1, 12, '#3a2a1a'); px(c, rx + 15, ry + 15, 5, 6, '#5a6478'); px(c, rx + 16, ry + 21, 3, 1, '#5a6478'); px(c, rx + 15, ry + 15, 1, 5, HI);
    // drill bits
    for (let k = 0; k < 3; k++){ const bx = rx + 25 + k * 4, bl = 12 - k * 2; px(c, bx, ry + 6, 2, 3, '#3a4256'); for (let i = 0; i < bl; i++) px(c, bx, ry + 9 + i, 1 + (i % 2), 1, i % 2 ? '#5a6478' : '#44506a'); }
    // small digging-tool wall rack (pick, trowel, small shovel on dark hooks) above the noodle stand, dim neon strip under it, a little grime
    if (w >= 130){
      const kx = x0 + w - 34, ky = y0 + 24, WD = '#3a2a1a', MT = '#5a6478';
      px(c, kx, ky, 26, 2, INKC); px(c, kx, ky, 26, 1, HI);                                   // rail
      for (const hx of [4, 12, 20]){ px(c, kx + hx, ky + 2, 1, 2, INKC); px(c, kx + hx, ky + 2, 1, 1, STEEL); }   // dark metal hooks
      px(c, kx + 4, ky + 4, 1, 9, WD); px(c, kx + 2, ky + 5, 5, 1, MT); px(c, kx + 1, ky + 6, 1, 1, MT); px(c, kx + 7, ky + 6, 1, 1, MT);   // pick
      px(c, kx + 12, ky + 4, 1, 4, WD); px(c, kx + 11, ky + 8, 3, 3, MT); px(c, kx + 12, ky + 11, 1, 2, MT); px(c, kx + 11, ky + 8, 1, 2, HI);   // trowel
      px(c, kx + 20, ky + 4, 1, 6, WD); px(c, kx + 19, ky + 4, 3, 1, WD); px(c, kx + 19, ky + 10, 3, 3, MT); px(c, kx + 19, ky + 10, 1, 2, HI);   // small shovel
      const nf = !on ? .18 : .3 + .08 * Math.sin(tt * .9);                                       // dim neon strip under the rack
      px(c, kx + 1, ky + 16, 24, 1, rgba('#ff4fd8', nf)); glowAt(c, kx + 13, ky + 16, 10, '#ff4fd8', .03 * (on ? 1 : .4));
      px(c, kx + 6, ky + 2, 1, 1, rgba(INKC, .5)); px(c, kx + 15, ky + 1, 2, 1, rgba(INKC, .45)); px(c, kx + 23, ky + 3, 1, 3, rgba(INKC, .35)); px(c, kx + 9, ky + 12, 1, 1, rgba(INKC, .4));   // grime
    }
    // terminal with slowly blinking cursor
    const tx = x0 + 56, ty = y0 + 30, tw = 30, th = 20;
    px(c, tx, ty, tw, th, INKC); px(c, tx + 1, ty + 1, tw - 2, th - 2, on ? '#06161a' : '#0a0e14'); px(c, tx + 10, ty + th, 10, 2, STEEL); px(c, tx + 6, ty + th + 2, 18, 1, HI);
    if (on){
      for (let r_ = 0; r_ < 3; r_++){ px(c, tx + 3, ty + 4 + r_ * 3, 4 + ((r_ * 7) % 9), 1, rgba(r_ === 1 ? AMc : GRc, .8)); }
      px(c, tx + 3, ty + 13, 2, 1, rgba(GRc, .9)); if (Math.floor(tt * .8) % 2 === 0) px(c, tx + 6, ty + 12, 2, 3, '#e8ffe8');
      glowAt(c, tx + (tw >> 1), ty + (th >> 1), 16, GRc, .05 * msrFl);
    }
    // cable clutter on the floor beside the terminal
    for (const [cx0, cl, col, cy] of [[tx - 6, 24, '#1c2a3c', 0], [tx + 2, 30, '#2a1c36', 2], [tx - 2, 20, '#3a2a1a', 4]]){
      px(c, cx0, fy1 - 7 + cy, cl, 1, INKC); px(c, cx0 + 1, fy1 - 8 + cy, cl - 6, 1, col); px(c, cx0 + cl - 4, fy1 - 9 + cy, 3, 2, col); }
    px(c, tx + 12, fy1 - 4, 2, 1, on ? rgba(GRc, .8) : '#14301f');
    // noodle stand at the right (tunnel-mouth) edge, with a steaming bowl
    const nx = x0 + w - 30, ny = fy1 - 18;
    px(c, nx, ny, 24, 2, INKC); px(c, nx, ny, 24, 1, '#b8434f'); px(c, nx + 1, ny + 2, 22, 1, '#7a2a3a');   // awning
    px(c, nx + 1, ny + 3, 2, 15, INKC); px(c, nx + 21, ny + 3, 2, 15, INKC);                                  // posts
    px(c, nx + 1, ny + 11, 22, 2, INKC); px(c, nx + 2, ny + 11, 20, 1, '#6a4a2a');                            // counter
    px(c, nx + 3, ny + 13, 18, 5, '#1a1420');
    px(c, nx + 8, ny + 7, 8, 4, INKC); px(c, nx + 9, ny + 8, 6, 3, '#e8dcc0'); px(c, nx + 9, ny + 8, 6, 1, AMc); px(c, nx + 10, ny + 9, 4, 1, '#f4efe0');   // bowl + noodles
    px(c, nx + 14, ny + 4, 1, 6, '#c9b48a');   // chopstick
    glowAt(c, nx + 12, ny + 6, 14, AMc, .06 * msrFl);
    for (let i = 0; i < 3; i++){ const q = (tt * .35 + i * .33) % 1, sxp = nx + 10 + i * 2 + Math.round(Math.sin(tt * .9 + i * 2) * 1.2), syp = ny + 6 - Math.round(q * 8);
      if (syp > y0 + 17) px(c, sxp, syp, 1, 1, rgba('#e8f4ff', .55 * (1 - q))); }
  } catch (e) { /* decor must never break the frame */ }
}
// ---- Claude App room extra (visual only, null-safe): small succulent in a chipped pot on a wall shelf with a faint neon strip beside it. Top 16 px stays clear; only drawn in tall, wide-enough rooms.
function claudeAppRoomDeco(c, rm, t, on, work){
  try {
    if (!c || !rm || !(rm.w >= 90) || !(rm.h >= 64)) return;
    const INKC = '#07060c', tt = +t || 0, sx = rm.x + rm.w - 24, sy = rm.y + 34;   // shelf top-left, inside the room edge
    const fl = !on ? .35 : .8 + .2 * Math.sin(tt * .9);
    // neon strip beside the plant (faint glow)
    px(c, sx + 13, sy - 12, 1, 14, rgba('#ff4fd8', .6 * fl)); glowAt(c, sx + 13, sy - 5, 9, '#ff4fd8', .05 * fl);
    // shelf
    px(c, sx - 1, sy + 7, 14, 2, INKC); px(c, sx, sy + 7, 12, 1, '#4a5468');
    // chipped pot
    px(c, sx + 2, sy + 2, 8, 5, INKC); px(c, sx + 3, sy + 3, 6, 4, '#b8643c'); px(c, sx + 3, sy + 3, 6, 1, '#d98458');
    px(c, sx + 8, sy + 2, 2, 1, 'rgba(0,0,0,0)'); px(c, sx + 8, sy + 3, 1, 1, '#07060c');   // chip
    // succulent leaves
    px(c, sx + 5, sy - 3, 2, 5, '#2f9e5a'); px(c, sx + 3, sy - 1, 2, 3, '#39b86a'); px(c, sx + 7, sy - 1, 2, 3, '#39b86a');
    px(c, sx + 2, sy + 1, 1, 1, '#2f9e5a'); px(c, sx + 9, sy + 1, 1, 1, '#2f9e5a'); px(c, sx + 5, sy - 3, 1, 1, '#7fe3a0');
  } catch (e) { /* decor must never break the frame */ }
}
// ---- Claude · Trading room extras (visual only, null-safe, all below the top 16px): candle-screen wall, weathered pinned chart, printer + drooping paper tape, fern, neon strip, pipe, rainy porthole
function tradingRoomDeco(c, rm, t, on, work){
  try {
    if (!c || !rm || !(rm.w >= 130) || !(rm.h >= 56)) return;
    const ctrX = rm.x, ctrY = rm.y, ctrW = rm.w, ctrE = ctrX + ctrW - 6, ctrInk = '#07060c', ctrSteel = '#2a3040', ctrHi = '#4a5468', ctrTop = ctrY + 17, tt = +t || 0;
    const ctrGl = !on ? .35 : .75 + .25 * Math.sin(tt * .5);   // slow, smooth glow
    // neon strip + exposed pipe under the name-plate band
    px(c, ctrX + 5, ctrTop, ctrW - 10, 1, rgba('#39ff88', .7 * ctrGl)); glowAt(c, ctrX + Math.round(ctrW / 2), ctrTop + 2, Math.round(ctrW / 3), '#39ff88', .04 * ctrGl);
    px(c, ctrX + 5, ctrTop + 2, ctrW - 10, 2, ctrInk); px(c, ctrX + 5, ctrTop + 2, ctrW - 10, 1, ctrSteel);
    for (let bx = ctrX + 14; bx < ctrE - 4; bx += 19) px(c, bx, ctrTop + 2, 2, 2, ctrHi);
    // wall of candlestick screens (each has its own slow phase)
    const ctrSy = ctrTop + 6;
    for (let s = 0; s < 4; s++){
      const sx = ctrX + 5 + s * 15, ph = tt * .35 + s * 1.7, g = on ? .6 + .4 * Math.sin(ph) : .25;
      px(c, sx, ctrSy, 13, 12, ctrInk); px(c, sx + 1, ctrSy + 1, 11, 10, '#06121a'); glowAt(c, sx + 6, ctrSy + 6, 9, s % 2 ? '#39ff88' : '#4fd8ff', .05 * g);
      for (let k = 0; k < 5; k++){
        const v = Math.sin(k * 1.9 + s * 2.3 + (on ? ph * .5 : 0)), cy = ctrSy + 5 + Math.round(v * 2) - (k >> 1), hh = 2 + ((k + s) % 3), up = Math.cos(k * 1.3 + s) > -.2, col = up ? '#39ff88' : '#ff4a5a';
        px(c, sx + 2 + k * 2, cy - 1, 1, hh + 2, rgba(col, .45 * g + .1)); px(c, sx + 2 + k * 2, cy, 1, hh, rgba(col, .9 * g)); }
      px(c, sx + 1, ctrSy + 11, 11, 1, rgba('#4fd8ff', .3 * g)); }
    // printer on a shelf with a paper order tape drooping from it
    const ctrPx = ctrX + 68, ctrPy = ctrSy;
    px(c, ctrPx, ctrPy + 6, 13, 2, ctrInk); px(c, ctrPx, ctrPy + 6, 13, 1, ctrSteel);
    px(c, ctrPx + 1, ctrPy, 11, 6, ctrInk); px(c, ctrPx + 2, ctrPy + 1, 9, 4, '#3a4256'); px(c, ctrPx + 2, ctrPy + 1, 9, 1, ctrHi);
    px(c, ctrPx + 9, ctrPy + 3, 1, 1, on ? (work && Math.floor(tt * 4) % 2 ? '#ffb627' : '#39ff88') : '#14301f');
    const ctrLen = 12 + (work ? Math.floor(tt * 2) % 4 : 0);
    for (let i = 0; i < ctrLen; i++){ const sw = Math.round(Math.sin(tt * .8 + i * .35) * Math.min(2, i * .2)); px(c, ctrPx + 5 + sw, ctrPy + 8 + i, 3, 1, i % 4 === 3 ? '#9a8f70' : '#d8cba8'); if (i % 3 === 1) px(c, ctrPx + 6 + sw, ctrPy + 8 + i, 1, 1, i % 2 ? '#39ff88' : '#ff4a5a'); }
    // potted fern on a small wall shelf
    const ctrFx = ctrX + 84, ctrFy = ctrSy + 8;
    px(c, ctrFx - 1, ctrFy + 4, 12, 2, ctrInk); px(c, ctrFx, ctrFy + 4, 10, 1, ctrHi);
    px(c, ctrFx + 2, ctrFy, 6, 4, ctrInk); px(c, ctrFx + 3, ctrFy + 1, 4, 3, '#a45a36');
    const ctrSw = Math.round(Math.sin(tt * .6));
    px(c, ctrFx + 4, ctrFy - 5, 2, 5, '#2f9e5a'); px(c, ctrFx + 1 + ctrSw, ctrFy - 3, 3, 1, '#39b86a'); px(c, ctrFx + 6, ctrFy - 3, 3 - ctrSw, 1, '#39b86a');
    px(c, ctrFx, ctrFy - 1, 3, 1, '#2f9e5a'); px(c, ctrFx + 7, ctrFy - 1, 3, 1, '#2f9e5a'); px(c, ctrFx + 4, ctrFy - 5, 1, 1, '#7fe3a0');
    // one weathered paper chart pinned in a corner
    const ctrCx = ctrX + 97, ctrCy = ctrSy + 1;
    px(c, ctrCx, ctrCy, 12, 12, ctrInk); px(c, ctrCx + 1, ctrCy + 1, 10, 10, '#b9ab85'); px(c, ctrCx + 1, ctrCy + 9, 10, 2, '#9a8c68'); px(c, ctrCx + 8, ctrCy + 1, 3, 2, '#a89a74');
    for (const [a, b2] of [[2, 7], [4, 5], [6, 6], [8, 3]]) px(c, ctrCx + a, ctrCy + b2, 1, 2, '#5a4a30');
    px(c, ctrCx + 2, ctrCy + 8, 8, 1, 'rgba(90,74,48,.5)'); px(c, ctrCx + 5, ctrCy, 2, 2, '#c8402e'); px(c, ctrCx + 5, ctrCy, 1, 1, '#ff8a76');
    // curled bottom-right corner (lifted flap + shadow) and a slow neon edge glow
    px(c, ctrCx + 9, ctrCy + 9, 3, 3, ctrInk); px(c, ctrCx + 9, ctrCy + 9, 2, 2, '#d8cba8'); px(c, ctrCx + 10, ctrCy + 10, 1, 1, '#8a7a56'); px(c, ctrCx + 11, ctrCy + 8, 1, 1, 'rgba(0,0,0,.35)');
    const ctrNe = rgba('#39ff88', .3 * ctrGl);
    px(c, ctrCx - 1, ctrCy + 1, 1, 10, ctrNe); px(c, ctrCx + 12, ctrCy + 1, 1, 7, ctrNe); px(c, ctrCx + 1, ctrCy + 12, 8, 1, ctrNe); glowAt(c, ctrCx + 6, ctrCy + 6, 10, '#39ff88', .03 * ctrGl);
    // rainy porthole
    const wx = ctrE - 7, wy = ctrSy + 6;
    disc(c, wx, wy, 7, ctrInk); disc(c, wx, wy, 6, '#6a7488'); disc(c, wx, wy, 5, '#08121c');
    px(c, wx - 4, wy + 2, 2, 2, '#ff2bd6'); px(c, wx - 1, wy + 1, 2, 3, '#00e5ff'); px(c, wx + 2, wy + 2, 2, 2, '#ffb627');
    if (typeof rmWet === 'function' && rmWet()) for (let i = 0; i < 5; i++){ const q = (tt * (.9 + i * .17) + i * .31) % 1, rx = wx - 3 + i * 1.5, ry = wy - 4 + Math.round(q * 8); if (Math.abs(rx - wx) < 4 && Math.abs(ry - wy) < 4) px(c, rx, ry, 1, 2, 'rgba(160,210,255,.55)'); }
    px(c, wx - 5, wy, 11, 1, rgba(ctrHi, .7)); px(c, wx, wy - 5, 1, 11, rgba(ctrHi, .7));
  } catch (e) { /* decor must never break the frame */ }
}
// ---- live noir lights: every one reads the station's real state (stateOf / isOn / botBusy) or the paper-bot data the Arena already polls (AR); nothing is invented
function ciFx(c, st, t){
  const rm = st.room; if (!rm || !rm.cy || !G.rooms || !G.rooms.includes(rm)) return;
  const b = st.bot, s = stateOf(b), on = isOn(b), work = s === 'working' || !!b.busy_action, bad = s === 'alert' || s === 'dead', acc = THEMES[rm.theme].lit, blink = Math.floor(t * 4) % 2;
  const hasAR = b.name === 'paperbot' && typeof AR !== 'undefined' && AR.init, day = hasAR && typeof AR.day$ === 'number' ? AR.day$ : null;
  const sx = rm.x + 3, sw = rm.w - 6, sy = rm.y + 2;   // ceiling LED strip: red blink = alert/down, chase = working, steady = running (paper bot room follows the day's P&L)
  if (bad) px(c, sx, sy, sw, 1, blink ? '#ff3b3b' : '#5a1f24');
  else if (on){ const col = day == null ? acc : day >= 0 ? '#39ff88' : '#ff4a5a'; px(c, sx, sy, sw, 1, rgba(col, work ? .3 : .6));
    if (work){ const p = Math.floor(t * 30) % sw; px(c, sx + p, sy, Math.min(10, sw - p), 1, col); } }
  if (b.name === 'paperbot') paperRoomDeco(c, rm, t, on, work);
  if (b.name === 'claude-research') researchRoomDeco(c, rm, t, on, work);
  if (b.name === 'chromehearts') chromeRoomDeco(c, rm, t, on, work);
  if (b.name === 'djbooth') djRoomDeco(c, rm, t, on, work);
  if (b.name === 'coach') coachRoomDeco(c, rm, t, on, work);
  if (b.name === 'opend') opendRoomDeco(c, rm, t, on, work);
  if (b.name === 'shell' && typeof shellRoomDeco === 'function') shellRoomDeco(c, rm, t, on, work);
  if (b.name === 'claude-school' && typeof schoolRoomDeco === 'function') schoolRoomDeco(c, rm, t, on, work);
  if (b.name === 'claude-app') claudeAppRoomDeco(c, rm, t, on, work);
  if (b.name === 'claude-trading') tradingRoomDeco(c, rm, t, on, work);
  for (const e of rm.cy){
    if (e.t === 'lamp'){ if (on){ px(c, e.x - 1, rm.y + 12, 3, 1, acc); glowAt(c, e.x, rm.y + 14, 14, acc, .1); } }
    else if (e.t === 'rack'){ for (let i = 0; i < e.rows; i++) for (let j = 0; j < e.cols; j++){ const lit = on && (Math.floor(t * (work ? 10 : 1.6) + i * 3 + j * 5) % 3) !== 0;   // activity lights blink faster while working
        px(c, e.x + j * 3, e.y + i * e.dy, 2, 1, e.port ? (!on ? (blink ? '#ff3b3b' : '#5a1f24') : lit ? '#39ff88' : '#1a3a28') : lit ? (bad ? '#ff3b3b' : '#4fd8ff') : '#18202c'); } }
    else if (e.t === 'term'){ const w_ = !on ? 'OFFLINE' : bad ? 'ALERT' : work ? 'WORKING' : 'IDLE', col = !on ? '#6a6080' : bad ? '#ff6b6b' : work ? '#ffb627' : '#4fd8ff';   // terminal wall: the session's state word
      px(c, e.x, e.y, e.w, e.h, '#06121a'); text(c, w_, e.x + 2, e.y + 1, col);
      for (let i = 0; i < 2; i++){ const ln = work ? 6 + Math.floor((t * 9 + i * 7) % 20) : (on ? 10 : 0); px(c, e.x + 2, e.y + 7 + i * 2, Math.min(e.w - 4, ln), 1, rgba(col, .5)); } if (on && blink) px(c, e.x + e.w - 4, e.y + e.h - 3, 2, 2, col); }
    else if (e.t === 'scope'){ if (on){ const a = t * 1.8; line(c, e.x, e.y, e.x + Math.cos(a) * 4, e.y + Math.sin(a) * 4, '#39ff88');   // sweeping scope; pings when the watcher reports something
        if ((work || bad || b.alert_line) && blink) px(c, e.x + 2, e.y - 2, 1, 1, '#ff2bd6'); } }
    else if (e.t === 'trade'){ const pos = hasAR && AR.pos ? (AR.pos.dir > 0 ? 'LONG' : 'SHORT') : hasAR ? 'FLAT' : '--', pc = hasAR && AR.pos ? (AR.pos.dir > 0 ? '#39ff88' : '#ff4a5a') : '#9a8fae',
        pl = day == null ? '--' : typeof arFmt === 'function' ? arFmt(day) : day.toFixed(0), col = day == null ? '#9a8fae' : day >= 0 ? '#39ff88' : '#ff4a5a';   // trade monitors: FLAT/LONG/SHORT and day P&L, same data as the Arena
      px(c, e.x, e.y, 22, 11, '#05100c'); text(c, pos, e.x + 2, e.y + 3, pc); px(c, e.x + 25, e.y, 22, 11, '#05100c'); text(c, fit(pl, 20), e.x + 27, e.y + 3, col); }
    else if (e.t === 'arm'){ if (work){ glowAt(c, e.x, e.y - 2, 9, '#ff9f1c', .2); px(c, e.x + Math.round(Math.sin(t * 9) * 2), e.y - 1 - Math.floor(t * 14) % 3, 1, 1, '#ffd166'); } else if (on) px(c, e.x, e.y - 2, 1, 1, '#ff9f1c'); }
    else if (e.t === 'molten'){ const h = work ? .55 + .45 * Math.sin(t * 6) : on ? .3 : 0; if (h > 0){ px(c, e.x, e.y, e.w, 1, rgba('#ff7a1a', .35 + .5 * h)); if (work) px(c, e.x + (t * 25) % e.w, e.y, 3, 1, '#fff1a8'); } }
    else if (e.t === 'ant'){ if (on) px(c, e.x, e.y, 1, 1, Math.floor(t + e.x) % 2 ? '#ff3b3b' : '#5a1f24'); }
    else if (e.t === 'pod'){ if (botBusy(b)){ px(c, e.x, e.y, e.w, e.h, rgba(acc, .4)); px(c, e.x + 1, e.y + 1, e.w - 2, 1, acc); } else if (on) px(c, e.x + 2, e.y + e.h - 2, e.w - 4, 1, rgba(acc, .25)); }
    else if (e.t === 'steam'){ for (let k = 0; k < 3; k++){ const q = (t * .35 + k / 3 + e.x * .013) % 1; px(c, e.x - 2 - Math.round(q * 4 + Math.sin(t + k) * 1), e.y - Math.round(q * 8), 1, 1, rgba('#cfe3f0', .32 * (1 - q))); } }
    else if (e.t === 'onair'){ if (on){ px(c, e.x, e.y, e.w, e.h, '#ff2b3b'); text(c, 'AIR', e.x + 1, e.y - 1, '#ffe0e0'); } } }
  for (const p of rm.props || []){   // prop lights
    if (p.k === 'beacon' && on){ glowAt(c, p.x + 6, p.y - 15, 8 + (.5 + .5 * Math.sin(t * 5)) * 4, '#ff3b3b', .22); px(c, p.x + 5, p.y - 15, 2, 1, blink ? '#ff3b3b' : '#ffb3b3'); }
    else if (p.k === 'candles'){ [[1, 7], [5, 5], [8, 6]].forEach(([o, h], i) => { if (on && (!work || Math.floor(t * 6) % 3 === i)) px(c, p.x + o, p.y - h - 1, 1, 1, work ? '#ffb627' : acc); }); }
    else if (p.k === 'books'){ [[0, 11], [1, 9], [0, 10], [2, 7]].forEach(([o, w], i) => { if (on && Math.floor(t * (work ? 10 : 2) + i * 3) % 3) px(c, p.x + o + w - 3, p.y - i * 3 - 2, 1, 1, ['#4fd8ff', '#ff2bd6', '#39ff88', '#ffb627'][i]); }); }
    else if (p.k === 'barrel' && on) px(c, p.x + 4, p.y - 6 - (work ? Math.floor(t * 5) % 2 : 0), 2, 3, acc);
    else if (p.k === 'anvil' && work && blink) px(c, p.x + 5 + Math.floor(t * 12) % 3, p.y - 14, 1, 1, '#ffd166');
    else if (p.k === 'candlewall' && on){ const h = 4 + Math.floor((t * (work ? 6 : 1.5)) % 7); px(c, p.x + 12, p.y - 3 - h, 1, h, blink ? '#39ff88' : '#ff3b4a'); }
    else if (p.k === 'tripterm' && on){ for (let i = 0; i < 3; i++) if (Math.floor(t * (work ? 8 : 2) + i * 2) % 3) px(c, p.x + 1 + i * 5, p.y - 8 + (Math.floor(t * 3 + i) % 3) * 1, 3, 1, ['#39ff88', '#00e5ff', '#ff2bd6'][i]); }
    else if (p.k === 'pnl' && on){ const o = Math.floor(t * 6) % 13; px(c, p.x - 2 + o, p.y - 19, 3, 1, '#e8ffe8'); }
    else if (p.k === 'tape' && work){ px(c, p.x + 4, p.y - 14 - Math.floor(t * 8) % 2, 5, 1, '#fff'); }
    else if (p.k === 'radar' && on){ const a = t * 1.6; line(c, p.x + 7, p.y - 14, p.x + 7 + Math.cos(a) * 5, p.y - 14 + Math.sin(a) * 5, '#39ff88'); if (blink && (work || bad)) px(c, p.x + 10, p.y - 17, 1, 1, '#ff2bd6'); }
    else if (p.k === 'antfeed' && on) px(c, p.x + 4, p.y - 25, 2, 1, blink ? '#ff3b3b' : '#5a1f24');
    else if (p.k === 'holo' || p.k === 'pricescreen' || p.k === 'crt'){ if (on && Math.floor(t * 9 + p.x) % 11 !== 0){ const hy = p.y - 20 + Math.floor((t * 6 + p.x) % 14); px(c, p.x + 1, hy, p.k === 'crt' ? 9 : 11, 1, rgba(p.k === 'pricescreen' ? '#00e5ff' : p.k === 'crt' ? '#39ff88' : acc, .22)); } if (p.k === 'crt' && on && blink) px(c, p.x + 9, p.y - 5, 2, 1, '#39ff88'); }
    else if (p.k === 'decks' && on){ for (const o of [3, 12]){ const a = t * (work ? 6 : 2.5) + o; px(c, p.x + o + Math.round(Math.cos(a) * 2), p.y - 9 + Math.round(Math.sin(a) * 2), 1, 1, o < 8 ? '#00e5ff' : '#ff2bd6'); } }
    else if (p.k === 'speaker' && on){ const g = work ? 1 : 0; disc(c, p.x + 5, p.y - 5, 3 + (Math.floor(t * 8 + p.x) % 2) * g, rgba('#ff2bd6', .25)); }
    else if (p.k === 'case' && on && Math.floor(t * 2 + p.x) % 7 === 0) px(c, p.x + 3 + Math.floor(t) % 8, p.y - 14, 1, 1, '#fff');
    else if (p.k === 'patchbay' && on){ px(c, p.x + 13, p.y - 12, 2, 1, blink ? '#39ff88' : '#14301f'); px(c, p.x + 13, p.y - 8, 2, 1, work ? (blink ? '#ffb627' : '#5a4010') : '#14301f'); }
    else if (p.k === 'rackmini' && on){ for (let i = 0; i < 5; i++) if (Math.floor(t * (work ? 9 : 2) + i * 3) % 3) px(c, p.x + 7, p.y - 17 + i * 4, 1, 1, '#4fd8ff'); }
    else if (p.k === 'toolbox' && on) px(c, p.x + 10, p.y - 9, 1, 1, work ? (blink ? '#ffd166' : acc) : acc); }
}
