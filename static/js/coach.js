// ================================================================ THE COACH: the owner's coach room panel (paper / hypothetical only)
// Data comes from GET /api/coach (rules in coach/rules.md, calls from the paper bot + Leader, Robinhood snapshots in coach/robinhood/*.json).
// Nothing here places or changes an order. Every card is labelled "paper idea from your own rules".
const CO = {data: null, open: false, typing: 0, saved: ''};

function coachBuild(){
  if ($('coachBtn')) return;
  const b = document.createElement('button'); b.id = 'coachBtn'; b.title = 'Coach room: paper ideas checked against your own rules (not investment advice)'; b.textContent = '◈ COACH';
  const hd = document.querySelector('header'), anchor = $('btnSound'); hd.insertBefore(b, anchor || hd.firstChild.nextSibling);
  const p = document.createElement('div'); p.id = 'coach';
  p.innerHTML = '<div class="lh">◈ COACH <span class="dim">paper ideas from your own rules · not investment advice</span><span class="sp"></span><button id="coachX" title="Close">×</button></div><div id="coachBody"></div>';
  document.body.appendChild(p);
  b.onclick = () => coachToggle(); $('coachX').onclick = () => coachToggle(false);
}
function coachToggle(on){
  CO.open = on === undefined ? !CO.open : on; $('coach').classList.toggle('on', CO.open); $('coachBtn').classList.toggle('on', CO.open);
  if (CO.open) coachPoll();
}
async function coachPoll(){
  if (!CO.open) return;
  try { const d = await api('/api/coach'); if (d && d.ok){ CO.data = d; coachRender(); coachBadge(); } } catch(e){}
}
function coachBadge(){   // the header button turns red while any paper idea or fill today breaks one of your rules
  const d = CO.data; if (!d) return; const rh = d.robinhood || {};
  const bad = (d.ideas || []).some(i => (i.breaks || []).length) || (rh.fills || []).some(f => (f.broke || []).length);
  $('coachBtn').classList.toggle('warn', bad);
}
const coMoney = v => v == null || isNaN(v) ? '—' : '$' + Number(v).toLocaleString(undefined, {maximumFractionDigits: 2});

function coachRender(){
  const d = CO.data, el = $('coachBody'); if (!d || !el) return;
  if (document.activeElement && document.activeElement.id === 'coachNotes') return;   // never rerender while the owner is typing
  const rh = d.robinhood || {};
  let h = '<div class="cotag">' + esc(d.tag.toUpperCase()) + ' · ' + esc(d.today) + '</div>';
  const w = d.wire || {};
  h += '<h3>二代目 ACTION CARDS <span class="dim">(Leader Wire · ' + esc(w.tag || '') + ')</span></h3>';
  h += (w.cards || []).length ? (w.cards || []).slice().reverse().map(k => '<div class="coidea"><div class="ct"><b>' + esc(k.time) + '</b> ' + esc(k.type) + '</div>' +
    k.card.map(r => '<div class="corow"><b>' + esc(r[0]) + '</b> ' + esc(r[1]) + '</div>').join('') + '<div class="dim">' + esc(w.tag || '') + '</div></div>').join('')
    : '<div class="dim">No T / P / S / R messages from 二代目 yet today. Paste one in the Wire Room (Watchtower).</div>';
  { const B = d.bot || {}, N = B.now || {};   // the paper bot's own calls, with the rule behind each one
    h += '<h3>PAPER BOT CALLS <span class="dim">(its backtested rules: ORP signal → 1 QQQ 0DTE option, filtered by news + 二代目; paper only)</span></h3>';
    h += '<div class="coidea' + (/^IN A TRADE/.test(N.line || '') ? '' : '') + '"><div class="ct"><b>NOW</b> ' + esc(N.line || '—') + (N.pnl != null ? ' · P&L ' + coMoney(N.pnl) : '') + '</div>' +
      ((N.blocks || []).length ? '<div class="cl">' + N.blocks.map(x => '<span class="no">' + esc(x) + '</span>').join('') + '</div>' : '') + '</div>';
    const cl = (B.calls || []).slice().reverse();
    h += cl.length ? cl.map(k => '<div class="coidea' + (k.kind === 'PASS' ? '' : '') + '"><div class="ct"><b>' + esc(k.time) + '</b> <b style="color:' + (k.kind === 'BUY' ? '#7cf0a0' : k.kind === 'SELL' ? '#ff9f6b' : '#8a82a0') + '">' + esc(k.title) + '</b></div>' +
      '<div class="corow">why: ' + esc(k.why) + '</div>' + (k.plan ? '<div class="corow">plan: ' + esc(k.plan) + '</div>' : '') + '</div>').join('')
      : '<div class="dim">No paper bot decisions yet today.</div>'; }
  { const A = d.account || {};   // the Moomoo PAPER account's real fills today, whoever placed them
    h += '<h3>PAPER ACCOUNT TODAY <span class="dim">(Moomoo paper, real fills, read-only)</span></h3>';
    if (!A.ok) h += '<div class="dim">Can\'t read the paper account right now' + (A.err ? ' (' + esc(A.err) + ')' : '') + '.</div>';
    else if (!(A.trips || []).length) h += '<div class="dim">No filled paper trades today.</div>';
    else h += '<div class="coidea"><div class="ct"><b>P&L ' + coMoney(A.pnl) + '</b></div>' + A.trips.map(x => '<div class="corow">' + esc(x.t_in + '→' + x.t_out + ' ' + x.code.replace('US.', '') + ' x' + x.qty + ' · $' + x.px_in + ' → $' + x.px_out + ' · ') + '<b style="color:' + (x.pnl >= 0 ? '#7cf0a0' : '#ff6b6b') + '">' + coMoney(x.pnl) + '</b></div>').join('') + '</div>'; }
  { const L = d.lab || {};   // STRATEGY LAB: the paper bot's rules re-backtested every weekday after the close, searching for the most money
    const f = s => s ? (coMoney(s.usd) + ' · ' + s.trades + ' trades · ' + s.win + '% wins · worst dip ' + coMoney(s.dd)) : '—';
    const pp = p => p ? ('stop ' + p.stop_pct + '% · target ' + (p.tp_pct ? p.tp_pct + '%' : 'none') + ' · ' + String(Math.floor(p.start / 60)) + ':' + String(p.start % 60).padStart(2, '0') + '-' + Math.floor(p.entry_end / 60) + ':' + String(p.entry_end % 60).padStart(2, '0') + ' · max ' + (p.max_trades > 50 ? 'any' : p.max_trades) + '/day' + (p.with_dir ? ' · only with the day\'s direction' : '') + ' · ' + (p.signals || []).length + ' signals') : '';
    h += '<h3>STRATEGY LAB <span class="dim">(backtest + search for the most money · paper bot only · estimated option P&L)</span></h3>';
    if (!L.ok) h += '<div class="dim">' + (L.busy ? 'Running the backtest…' : 'Runs every weekday at 16:20 after the close.') + '</div>';
    else { h += '<div class="coidea"><div class="corow"><b>Tested on</b> ' + esc((L.days || '') + ' days · searched ' + (L.train || []).join('→') + ' · judged on unseen ' + (L.test || []).join('→')) + '</div>' +
        '<div class="corow"><b>Current rules (unseen days)</b> ' + esc(f(L.current && L.current.test)) + '</div>' +
        '<div class="corow"><b>Best found (unseen days)</b> ' + esc(f(L.best && L.best.test)) + '</div><div class="dim">' + esc(pp(L.best && L.best.params)) + '</div>' +
        '<div class="corow"><b>' + (L.live ? 'PAPER BOT NOW USES LAB SETTINGS (' + esc(L.live.from_lab || '') + ')' : (L.applicable && L.applicable.ok ? 'New settings ready for the next start' : 'No change: nothing made money on the unseen days yet, so the bot keeps its rules')) + '</b></div>' +
        '<div class="dim">' + esc(L.note || '') + '</div></div>'; } }
  h += '<h3>TODAY\'S PAPER IDEAS</h3>';
  if (!(d.ideas || []).length) h += '<div class="dim">No calls yet today. When the Leader or the paper bot posts one, it shows up here as a hypothetical card.</div>';
  (d.ideas || []).slice().reverse().forEach(i => {
    const br = (i.breaks || []).length;
    h += '<div class="coidea' + (br ? ' bad' : '') + '"><div class="ct"><b>' + esc(i.time) + '</b> ' + esc(i.card) + '</div><div class="cl">' +
      (i.checks || []).map(c => '<span class="' + (c.ok ? 'ok' : 'no') + '" title="' + esc(c.msg) + '">' + esc(c.rule) + (c.ok ? ' OK' : ' BREAKS') + ' · ' + esc(c.msg) + '</span>').join('') +
      (i.wire && i.wire.v ? '<span class="' + (i.wire.v === 'AGREES' ? 'ok' : 'no') + '" title="Leader Wire check">' + (i.wire.v === 'AGREES' ? 'AGREES WITH 二代目' : 'CONFLICTS: ' + esc(i.wire.r)) + '</span>' : '') +
      (i.news_risk ?'<span class="no" title="a high-impact headline landed shortly before this call">NEWS RISK · ' + esc(i.news_risk) + '</span>' : '') +
      '</div><div class="dim">' + esc(i.tag) + ' · source ' + esc(i.src) + '</div></div>'; });
  h += '<h3>YOUR ACTIONS VS THE PLAN <span class="dim">(Robinhood, read-only)</span></h3>';
  if (!rh.ok) h += '<div class="dim">' + esc(rh.msg || 'waiting for Robinhood snapshot') + '</div>';
  else {
    const s = rh.score || {};
    h += '<div class="dim">snapshot ' + esc(rh.file) + (rh.as_of ? ' · as of ' + esc(rh.as_of) : '') + ' · buying power ' + coMoney(rh.buying_power) + '</div>';
    h += '<div class="coscore"><b>' + (s.followed_pct == null ? '—' : s.followed_pct + '%') + '</b> rules followed (' + (s.followed || 0) + ' ok, ' + (s.broken || 0) + ' broken) · you opened ' + (s.trades || 0) + ' trade(s) vs ' + (s.paper_ideas || 0) + ' paper idea(s), ' + (s.matched || 0) + ' fill(s) matched an idea</div>';
    h += '<div class="dim">POSITIONS</div>' + ((rh.positions || []).length ? (rh.positions || []).map(p => '<div class="corow">' + esc(p.symbol) + ' x' + esc(p.qty) + (p.avg_cost != null ? ' @ ' + esc(p.avg_cost) : '') + (p.price != null ? ' · now ' + esc(p.price) : '') + '</div>').join('') : '<div class="dim">none open</div>');
    h += '<div class="dim">TODAY\'S FILLS</div>' + ((rh.fills || []).length ? (rh.fills || []).map(f =>
      '<div class="coidea' + (f.broke.length ? ' bad' : '') + '"><div class="ct"><b>' + esc(f.time) + '</b> ' + esc(f.side.toUpperCase()) + ' ' + esc(f.qty == null ? '?' : f.qty) + ' ' + esc(f.symbol) + (f.price != null ? ' @ ' + esc(f.price) : '') + (f.closing ? ' (closing)' : '') + '</div>' +
      '<div class="cl"><span class="' + (f.matched ? 'ok' : 'dim') + '">' + (f.matched ? 'matched a paper idea' : 'no matching paper idea') + '</span>' +
      (f.followed.length ? '<span class="ok">followed ' + esc(f.followed.join(', ')) + '</span>' : '') + (f.broke.length ? '<span class="no">BROKE ' + esc(f.broke.join(', ')) + '</span>' : '') + '</div></div>').join('') : '<div class="dim">no fills today</div>');
  }
  h += '<h3>YOUR RULES <span class="dim">(edit coach/rules.md)</span></h3>' + ((d.rules || []).length ? (d.rules || []).map(r => '<div class="corow"><b>' + esc(r.id) + '</b> ' + esc(r.key) + ' = ' + esc(r.raw) + (r.why ? ' <span class="dim">— ' + esc(r.why) + '</span>' : '') + '</div>').join('') : '<div class="no">' + esc(d.rules_err || 'no rules found in coach/rules.md') + '</div>');
  h += '<h3>NOTES</h3><textarea id="coachNotes" placeholder="Your own notes for today…" spellcheck="false">' + esc(d.notes || '') + '</textarea><div class="dim" id="coachSaved">saved to coach/notes.md</div>';
  el.innerHTML = h;
  const ta = $('coachNotes'); ta.oninput = () => { clearTimeout(CO.typing); $('coachSaved').textContent = 'typing…';
    CO.typing = setTimeout(async () => { try { const r = await api('/api/coach/notes', {text: ta.value}); $('coachSaved').textContent = r && r.ok ? 'saved to coach/notes.md' : 'could not save'; } catch(e){ $('coachSaved').textContent = 'could not save'; } }, 700); };
}
coachBuild(); setInterval(coachPoll, 5000);
