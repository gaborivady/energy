/* Képernyők és kezelőfelület */
(function () {
'use strict';
const E = window.Engine, A = window.Art, U = window.SessionUtil, snd = window.Sound, C = A.COIN, I = window.I18n, D = window.Design, L = I.L, who = I.who;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (x, d = 1) => { const v = Math.round(x * 10 ** d) / 10 ** d; return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString(I.locale, { maximumFractionDigits: d }); };
const nf2 = x => x.toLocaleString(I.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sg = (x, d) => (x > 0 ? '+' : '') + nf(x, d), pct = x => Math.round(x * 100) + '%', money = x => `<span class="m">${nf(x)}${C}</span>`;
const set = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; return true; } return false; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
let S = null, ui = {}, last = {}, screen = '';
const LAND = { mountain: () => L('hegyvidék', 'mountains'), plain: () => L('síkság', 'plains'), coast: () => L('tengerpart', 'coast') }, SRC = { hydro: () => L('vízenergia', 'hydro power'), sun: () => L('napenergia', 'solar power'), wind: () => L('szélenergia', 'wind power') };
const dark = c => c === '#F2B705' || c === '#F08A24';

/* ---------- Apróságok ---------- */
function toast(msg, bad) { const t = $('#toast'); t.textContent = I.msg(msg); t.className = 'show' + (bad ? ' bad' : ''); if (bad) snd.play('no'); clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 3600); }
let modalClose = null, lastFocus = null;
function modal(html, cls, onClose) { lastFocus = lastFocus || document.activeElement; const m = $('#modal'); m.className = 'open ' + (cls || ''); m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; modalClose = onClose || null; const b = m.querySelector('[data-close].main') || m.querySelector('[data-close]'); if (b) b.focus({ preventScroll: true }); }
function closeModal() { const m = $('#modal'); if (!m.classList.contains('open')) return; m.className = ''; m.innerHTML = ''; const f = modalClose; modalClose = null; if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); lastFocus = null; if (f) f(); }
const show = id => { if (screen === id) return; screen = id; for (const s of ['home', 'avatar', 'lobby', 'game']) $('#' + s).hidden = s !== id; document.body.dataset.screen = id; window.scrollTo(0, 0); };
const topIcons = () => `<button class="ib lang" data-do="lang" data-l="${L('en', 'hu')}" aria-label="${L('Switch to English', 'Váltás magyarra')}" title="${L('English', 'Magyar')}" lang="${L('en', 'hu')}">${L('EN', 'HU')}</button><button class="ib look" data-do="look" data-m="${D.mode === 'modern' ? 'klasszikus' : 'modern'}" aria-label="${D.mode === 'modern' ? L('Váltás klasszikus megjelenésre', 'Switch to the classic look') : L('Váltás modern megjelenésre', 'Switch to the modern look')}" title="${D.mode === 'modern' ? L('Klasszikus megjelenés', 'Classic look') : L('Modern megjelenés', 'Modern look')}">${A.icon('look')}</button><button class="ib" data-do="help" aria-label="${L('Szabályok', 'Rules')}" title="${L('Szabályok', 'Rules')}">${A.icon('help')}</button><button class="ib" data-do="sound" aria-label="${L('Hangok ki- és bekapcsolása', 'Turn sounds on or off')}" title="${L('Hangok', 'Sounds')}">${A.icon(snd.sound ? 'sound' : 'mute')}</button><button class="ib" data-do="music" aria-label="${L('Zene ki- és bekapcsolása', 'Turn music on or off')}" title="${L('Zene', 'Music')}">${A.icon(snd.music ? 'music' : 'nomusic')}</button>`;

const tlow = t => E.TYPES[t].name.toLowerCase();
const uniqT = c => E.ORDER.find(t => E.TYPES[t].land === c.land), uniq = c => L(`Egyedi erőmű: ${E.TYPES[uniqT(c)].name.toLowerCase()}.`, `Unique plant: ${E.TYPES[uniqT(c)].name.toLowerCase()}.`);
const title = () => L('Feszültség', 'High Voltage'), letters = () => [...title()].map(c => c === ' ' ? ' ' : `<span class="lt" aria-hidden="true">${c}</span>`).join('');
/* Percenként végigfut egy fény a címen: mindig egyetlen betű fehér */
function shine() {
  if (calm || document.hidden) return; const n = title().replace(/ /g, '').length; let i = 0;
  (function step() { document.querySelectorAll('.lt.w').forEach(e => e.classList.remove('w')); if (i >= n) return; for (const s of ['#home h1', '#bar .brand']) { const e = document.querySelectorAll(s + ' .lt')[i]; if (e) e.classList.add('w'); } i++; setTimeout(step, 65); })();
}
setTimeout(shine, 2000); setInterval(shine, 60000);
const langPick = () => `<div class="langs" role="radiogroup" aria-label="Nyelv / Language">${[['hu', 'Magyar'], ['en', 'English']].map(([l, n]) => `<button role="radio" aria-checked="${I.lang === l}" lang="${l}" data-do="lang" data-l="${l}">${n}</button>`).join('')}</div>`;
const lookPick = () => `<div class="langs looks" role="radiogroup" aria-label="${L('Megjelenés', 'Look')}">${[['klasszikus', L('Klasszikus', 'Classic')], ['modern', L('Modern', 'Modern')]].map(([m, n]) => `<button role="radio" aria-checked="${D.mode === m}" data-do="look" data-m="${m}">${n}</button>`).join('')}</div>`;
const picks = () => `<div class="sets">${langPick()}${lookPick()}</div>`;

/* ---------- Avatárszerkesztő ---------- */
const V = window.Avatar, tint = c => c + '55';
function myAvatar() { const a = U.store.get('avatar'); if (a) return V.clean(a); const n = V.random(); U.store.set('avatar', n); return n; }
const AVO = () => [
  ['g', L('Nem', 'Gender'), L(['Férfi', 'Nő'], ['Man', 'Woman'])],
  ['s', L('Bőrszín', 'Skin colour'), L(['Porcelán', 'Világos', 'Napbarnított', 'Barna', 'Sötétbarna'], ['Porcelain', 'Light', 'Tan', 'Brown', 'Dark brown']), V.SKIN],
  ['h', L('Hajszín', 'Hair colour'), L(['Fekete', 'Barna', 'Szőke', 'Vörös', 'Ősz'], ['Black', 'Brown', 'Blond', 'Red', 'Grey']), V.HAIR],
  ['l', L('Hajhossz', 'Hair length'), L(['Rövid', 'Félhosszú', 'Hosszú'], ['Short', 'Medium', 'Long'])],
  ['c', L('Sapka', 'Hat'), L(['Nincs', 'Baseballsapka', 'Kötött sapka', 'Védősisak'], ['None', 'Baseball cap', 'Woolly hat', 'Hard hat'])],
  ['v', L('Napszemüveg', 'Sunglasses'), L(['Nem', 'Igen'], ['No', 'Yes'])],
  ['r', L('Ruha színe', 'Clothes colour'), L(['Piros', 'Narancs', 'Sárga', 'Zöld', 'Kék', 'Lila', 'Fehér', 'Fekete'], ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'White', 'Black']), V.CLOTH],
];
function avatar() {
  show('avatar'); set($('#avatar .icons'), topIcons()); const a = myAvatar(), nm = U.store.get('name');
  set($('#aved'), `<div class="card aved"><div class="idc"><div class="idp">${V.svg(a, '#BFE0E2', 'big')}</div><p>${esc(nm || L('Játékos', 'Player'))}</p><button class="btn" data-do="avrnd">${L('Véletlen arc', 'Random face')}</button></div>
   <div class="ido"><h2>${L('Az avatárod', 'Your avatar')}</h2>${AVO().map(([k, n, o, col]) => `<div class="avr" role="radiogroup" aria-label="${n}"><b>${n}</b><div>${o.map((x, i) => `<button role="radio" aria-checked="${a[k] === i}" data-do="av" data-k="${k}" data-v="${i}" ${col ? `class="sw" style="--sw:${col[i]}" aria-label="${x}" title="${x}"` : ''}>${col ? '' : x}</button>`).join('')}</div></div>`).join('')}
   <button class="btn main big" data-do="avok">${L('Kész, ez vagyok én', 'Done, this is me')}</button></div></div>`);
}
function setAv(a) { const f = document.activeElement, k = f && f.dataset.k, v = f && f.dataset.v; U.store.set('avatar', a); avatar(); if (k) { const b = $(`#avatar [data-k="${k}"][data-v="${v}"]`); if (b) b.focus({ preventScroll: true }); } }

/* ---------- Kezdőképernyő ---------- */
function home() {
  show('home'); const sv = U.store.get('save'), code = (params.get('szoba') || '').toUpperCase();
  set($('#home .icons'), topIcons());
  const name = U.store.get('name') || '';
  $('#start').innerHTML = `${picks()}
    <label class="field"><span>${L('Hogy szólíthatunk?', 'What should we call you?')}</span><input id="nm" maxlength="16" autocomplete="nickname" value="${esc(name)}" placeholder="${L('A neved', 'Your name')}"></label>
    <button class="btn avbtn" data-do="avatar">${V.svg(myAvatar(), '#BFE0E2')}<span>${L('Avatár', 'Avatar')}<small>${L('Alakítsd ki a saját arcodat', 'Create your own face')}</small></span></button>
    ${code ? `<button class="btn main" data-do="join">${L('Belépek a szobába', 'Join the room')} (${esc(code)})</button>` : ''}
    <button class="btn ${code ? '' : 'main'}" data-do="solo">${L('Egyedül játszom, gépi ellenfelekkel', 'Play alone against the computer')}</button>
    <button class="btn" data-do="host">${L('Online szobát nyitok', 'Open an online room')}</button>
    <div class="join"><label class="field"><span>${L('Meghívtak? Írd be a szoba kódját', 'Got an invite? Enter the room code')}</span><input id="code" maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(code)}" placeholder="ABC234"></label><button class="btn" data-do="join">${L('Belépek', 'Join')}</button></div>
    ${sv && sv.doc && sv.doc.game && sv.doc.game.v === 4 && sv.doc.game.phase !== 'end' && Date.now() - sv.at < 6048e5 ? `<button class="btn link" data-do="resume">${L(`Folytatom a félbehagyott játékot (${sv.doc.game.round || 1}. kör, összesen ${sv.doc.game.rounds})`, `Continue my unfinished game (round ${sv.doc.game.round || 1} of ${sv.doc.game.rounds})`)}</button>` : ''}`;
  demoMap();
}
let demoT = null;
function demoMap() {
  const el = $('#home .stage'); if (!el._d) { el._d = 1; el.innerHTML = A.mapSvg(); }
  const show0 = { sziklavar: { atom: 1, hydro: 2, therm: 1 }, fenyves: { hydro: 3, batt: 1, coal: 1 }, ronasag: { gas: 2, sun: 3, bio: 1 }, napfold: { sun: 6, wind: 1, batt: 2 }, szelfok: { wind: 4, coal: 1 }, kagylopart: { wind: 3, oil: 2, sun: 2 } };
  const w = { sun: 0.7, wind: 0.8, hydro: 0.6 };
  for (const id in show0) { const g = el.querySelector(`[data-live="${id}"]`); g.querySelector('.plants').innerHTML = A.plantsSvg(id, show0[id], w); g.querySelector('.sky').innerHTML = A.skySvg(id, id.length % 2 ? w : { sun: 0.4, wind: 0.5, hydro: 0.8 }); g.classList.add('lit'); }
  clearInterval(demoT); const ids = Object.keys(show0); demoT = setInterval(() => { if (screen !== 'home') return clearInterval(demoT); if (document.hidden) return; const a = ids[Math.random() * 6 | 0], b = ids[Math.random() * 6 | 0]; if (a !== b) pulse(el, A.cityPos(a), A.cityPos(b), '#FFC629', 4); }, 1500);
}
const cb = {
  state: () => render(), toast, fx: m => emote(m), net: n => { ui.net = n; render(); },
  fatal: msg => { modal(`<h2>${L('Nem indul az online játék', 'Online play is not available')}</h2><p>${esc(I.msg(msg))}</p><button class="btn main" data-close>${L('Értem', 'Got it')}</button>`, '', () => leave()); },
};
function myName() { const v = (($('#nm') && $('#nm').value) || U.store.get('name') || '').trim().slice(0, 16); if (v) U.store.set('name', v); return v || L('Játékos', 'Player'); }
function begin(o) { if (S) S.stop(); ui = {}; last = {}; S = new window.Session({ cb, name: myName(), av: myAvatar(), ...o }); if (!S.doc) waiting(); }
function waiting() { show('lobby'); set($('#lobby .icons'), topIcons()); set($('#lob'), `<div class="card wait"><div class="spinner"></div><h2>${L('Keresem a szobát', 'Looking for room')}: ${esc(S.code)}</h2><p>${ui.net === 0 || ui.net === undefined ? L('Kapcsolódás a hálózathoz…', 'Connecting to the network…') : L('Megvan a kapcsolat, várom a szoba gazdájának válaszát. Neki nyitva kell tartania a játékot.', 'Connected. Waiting for the host to answer. They need to keep the game open.')}</p><button class="btn" data-do="leave">${L('Vissza', 'Back')}</button></div>`); }
function leave() { if (S) S.stop(); S = null; if (params.has('szoba')) { params.delete('szoba'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '')); } closeModal(); home(); }

/* ---------- Váróterem ---------- */
const inviteUrl = () => { const u = new URL(location.href.split('#')[0]); u.search = ''; if (params.get('broker')) u.searchParams.set('broker', params.get('broker')); u.searchParams.set('szoba', S.code); return u.href; };
function lobby() {
  show('lobby'); set($('#lobby .icons'), topIcons()); const d = S.doc, host = S.isHost, on = S.mode === 'online', me = S.mySeat(), n = Object.keys(d.seats).length, dis = host ? '' : 'disabled';
  const hum = Object.values(d.seats).filter(s => s.pid), wait = hum.filter(s => !s.ok), okd = !!(me && d.seats[me].ok);
  let qr = ''; if (on) { if (!ui.qr) { const q = window.qrcode(0, 'M'); q.addData(inviteUrl()); q.make(); ui.qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } qr = ui.qr; }
  const seat = c => {
    const s = d.seats[c.id], mine = c.id === me; let act = '';
    if (mine && on) act = okd ? `<button class="btn s" data-do="unpick">${L('Mégis váltok', 'Change my mind')}</button>` : `<button class="btn s main" data-do="pick">${L('Ezt választom', 'Choose this one')}</button>`; else if (!s) act = me && !okd ? `<button class="btn s" data-do="seat" data-c="${c.id}">${L('Ide ülök', 'Sit here')}</button>` : ''; else if (s.bot && !host) act = me && !okd ? `<button class="btn s" data-do="seat" data-c="${c.id}">${L('Ide ülök', 'Sit here')}</button>` : '';
    const sel = host && !(s && s.pid) ? `<select data-bot="${c.id}" aria-label="${L(`${c.name} irányítója`, `Who controls ${c.name}`)}"><option value="" ${!s ? 'selected' : ''}>${L('Üres', 'Empty')}</option><option value="eros" ${s && s.bot === 'eros' ? 'selected' : ''}>${L('Gép: erős', 'Computer: strong')}</option><option value="konnyu" ${s && s.bot === 'konnyu' ? 'selected' : ''}>${L('Gép: könnyű', 'Computer: easy')}</option></select>` : '';
    return `<li class="seat ${mine ? 'mine' : ''} ${s ? '' : 'empty'}" style="--pc:${U.COLORS[c.id]}">${s ? V.svg(s.av, tint(U.COLORS[c.id])) : '<i class="flag"></i>'}<div><b>${c.name}</b><span class="who">${s ? esc(who({ ...s, c: c.id })) + (mine ? L(' (te)', ' (you)') : s.bot ? (s.bot === 'eros' ? L(' (gép, erős)', ' (computer, strong)') : L(' (gép, könnyű)', ' (computer, easy)')) : '') : L('Szabad ország', 'Free country')}</span>${on && s && s.pid ? `<span class="pick ${s.ok ? 'ok' : ''}">${A.icon(s.ok ? 'check' : 'dots')}${s.ok ? L('Választott', 'Chosen') : L('Még válogat', 'Still choosing')}</span>` : ''}<small>${L(`${LAND[c.land]()}, +10 MW ${SRC[c.bonus]()} körönként, ha legalább egy ${tlow(c.bonus)} működik.`, `${LAND[c.land]()}, +10 MW of ${SRC[c.bonus]()} every round once at least one ${tlow(c.bonus)} is running.`)} ${c.perk} ${uniq(c)}</small></div><span class="acts">${act}${sel}</span></li>`;
  };
  set($('#lob'), `
  <div class="cols">
    ${on ? `<section class="card invite"><h2>${L('Hívd meg a többieket', 'Invite the others')}</h2><div class="qr" aria-label="${L('QR-kód a szobához', 'QR code for the room')}">${qr}</div><div><p class="code" aria-label="${L('Szobakód', 'Room code')}">${S.code}</p><p>${L('Olvassák be a kódot, vagy küldd el nekik a linket.', 'Let them scan the code, or send them the link.')}</p><button class="btn" data-do="share">${L('Meghívó link küldése', 'Send invite link')}</button><p class="net ${S.links ? 'ok' : ''}">${S.links ? L('Kapcsolódva, a szoba nyitva áll.', 'Connected, the room is open.') : L('Kapcsolódás a hálózathoz…', 'Connecting to the network…')}</p></div></section>` : ''}
    <section class="card setup"><h2>${L('A térkép mérete', 'Size of the map')}</h2><div class="opts two2" role="radiogroup" aria-label="${L('Országok száma', 'Number of countries')}">${[[6, L('Áttekinthetőbb, kisebb társaságnak', 'Easier to follow, for smaller groups')], [9, L('Több szomszéd, nagyobb piac', 'More neighbours, bigger market')]].map(([m, a]) => `<button role="radio" aria-checked="${(d.map || 6) === m}" class="opt" data-do="map" data-m="${m}" ${dis}><b>${m} ${L('ország', 'countries')}</b><small>${a}</small></button>`).join('')}</div>
    <h2>${L('A játék hossza', 'Length of the game')}</h2><div class="opts" role="radiogroup" aria-label="${L('Körök száma', 'Number of rounds')}">${[[6, L('Gyors', 'Quick'), 20], [10, L('Klasszikus', 'Classic'), 35], [15, L('Maraton', 'Marathon'), 50]].map(([r, a, b]) => `<button role="radio" aria-checked="${d.rounds === r}" class="opt" data-do="rounds" data-r="${r}" ${dis}><b>${r} ${L('kör', 'rounds')}</b><span>${a}</span><small>${L(`nagyjából ${b} perc`, `about ${b} minutes`)}</small></button>`).join('')}</div>
    <label class="field row"><span>${L('Gondolkodási idő szakaszonként', 'Time to think in each phase')}</span><select id="timer" ${dis}>${[[0, L('nincs korlát', 'no limit')], [120, L('2 perc', '2 minutes')], [90, L('90 másodperc', '90 seconds')], [45, L('45 másodperc', '45 seconds')]].map(([v, t]) => `<option value="${v}" ${d.timer === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></section>
    <section class="card wide"><h2>${L('Válassz országot', 'Choose a country')}</h2>${on && hum.length ? `<p class="picks ${wait.length ? '' : 'ok'}">${wait.length ? L(`${hum.length - wait.length} / ${hum.length} játékos választott. Még válogat: ${wait.map(s => esc(s.name)).join(', ')}.`, `${hum.length - wait.length} of ${hum.length} players have chosen. Still choosing: ${wait.map(s => esc(s.name)).join(', ')}.`) : L('Minden játékos választott országot.', 'Every player has chosen a country.')}</p>` : ''}<ul class="seats">${E.onMap(d.map).map(seat).join('')}</ul>${host && n < (d.map === 9 ? 9 : 6) ? `<div class="fill">${n < 5 || (d.map === 9 && n < 7) ? `<p class="hint">${d.map === 9 ? L('A nagy térképen hét-kilenc országgal a legjobb a játék. Az üres országok kimaradnak belőle.', 'The big map is best with seven to nine countries. Empty countries are left out of the game.') : L('Négy ország alatt ritkán alakul ki igazi árampiac. Öt-hat országgal a legjobb a játék, a hiányzó helyeket gépek is betölthetik.', 'With fewer than four countries there is rarely a real power market. The game is best with five or six, and computer players can fill the empty seats.')}</p>` : ''}<button class="btn s" data-do="fill">${L('Gépi játékosok az üres helyekre', 'Fill empty seats with computers')}</button></div>` : ''}</section>
  </div>
  <div class="cta"><button class="btn" data-do="leave">${L('Kilépés', 'Leave')}</button>${host ? `<button class="btn main" data-do="start" ${n < 2 ? 'disabled' : ''}>${L(`Indul a játék ${n} országgal`, `Start with ${n} ${n === 1 ? 'country' : 'countries'}`)}</button>` : okd || !me ? `<p class="waitmsg">${L('A szoba gazdája indítja a játékot.', 'The host will start the game.')}</p>` : `<button class="btn main" data-do="pick">${L(`${E.country(me).name}: ezt választom`, `Choose ${E.country(me).name}`)}</button>`}</div>`);
}

/* ---------- Játék ---------- */
const me = () => S.me, G = () => S.game;
function render() {
  if (!S) return; if (!S.doc) return waiting(); if (!S.doc.game) { if (last.phase) { last = {}; ui = { net: ui.net }; closeModal(); } return lobby(); }
  if (screen !== 'game') { show('game'); $('#board').innerHTML = A.mapSvg(S.game.map); } $('#game').classList.toggle('nine', S.game.map === 9);
  const g = G(), p = me(); const key = g.phase + g.round;
  if (last.key !== key) { ui.levels = {}; ui.price = null; ui.q = null; ui.bid = null; ui.sel = null; ui.tq = null; ui.drag = false; for (const x of (p ? p.plants : [])) ui.levels[x.id] = x.lvl; if (last.key || g.phase === 'dispatch') { if (g.phase === 'dispatch' && p && !p.ready) news(); else if (/news|reveal|sale|deals/.test($('#modal').className)) closeModal(); if (last.key && p) { if (g.phase === 'trade' && g.reveal) revealBox(g, p); if (g.phase === 'build' && g.sale) saleBox(g, p); } } }
  bar(g, p); board(g, p); strip(g, p); panel(g, p); transitions(g, p, key);
}
function transitions(g, p, key) {
  if (last.key && last.key !== key) {
    if (g.phase === 'trade') snd.play('round');
    if (g.phase === 'auction' || g.phase === 'end' || (g.phase === 'build' && !g.sale)) {
      const settleFx = () => {
      if (g.pl.some(q => q.dark)) setTimeout(() => snd.play('dark'), 700);
      for (const q of g.pl) if (q.report) { if (q.report.impMW) pulse($('#board'), A.FOREIGN, A.cityPos(q.c), '#E4412B', 4, true); if (q.report.expMW) pulse($('#board'), A.cityPos(q.c), A.FOREIGN, '#9CC55A', 4, true); popup(q.c, sg(q.report.profit, 0), q.report.profit < 0, q.dark ? 46 : 0); }
      if (g.phase === 'end') { snd.play('win'); confetti(); } else if (p) snd.play(p.report && p.report.profit < 40 ? 'bad' : 'good');
      };
      if (g.trades.length) dealsBox(g, p, settleFx); else settleFx();
    }
    if (innerWidth < 900) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  }
  const nt = g.trades.length; if (last.key === key && nt > (last.nt || 0)) for (const t of g.trades.slice(last.nt || 0)) { pulse($('#board'), A.cityPos(g.pl[t.from].c), A.cityPos(g.pl[t.to].c), '#FFC629', 6); const mine = p && (t.from === p.i || t.to === p.i); snd.play(mine ? 'deal' : 'tick'); if (mine) toast(t.from === p.i ? L(`${g.pl[t.to].name} megvett tőled ${t.q} MW-ot, darabját ${nf2(t.price)} tallérért.`, `${who(g.pl[t.to])} bought ${t.q} MW from you at ${nf2(t.price)} thalers per MW.`) : L(`Vettél ${t.q} MW-ot tőle: ${g.pl[t.from].name}. Ára ${nf2(t.price)} tallér/MW.`, `You bought ${t.q} MW from ${who(g.pl[t.from])} at ${nf2(t.price)} thalers per MW.`)); }
  last.nt = nt; last.key = key; last.phase = g.phase;
}
function bar(g, p) {
  const auc = !!(g.lot && g.phase !== 'end'), ph = { setup: 0, dispatch: 1, trade: 2, auction: 3, build: auc ? 4 : 3, end: 5 }[g.phase];
  set($('#bar'), `<div class="brand" role="img" aria-label="${title()}">${letters()}</div><div class="rnd">${g.phase === 'setup' ? L('Előkészület', 'Setup') : g.phase === 'end' ? L('Vége', 'Finished') : L(`<b>${g.round}.</b><i> kör</i> <span>/ ${g.rounds}</span>`, `<i>Round </i><b>${g.round}</b> <span>/ ${g.rounds}</span>`)}</div>
   <ol class="steps" aria-label="${L('A kör szakaszai', 'Phases of the round')}">${[L('Termelés', 'Production'), L('Piac', 'Market'), ...(auc ? [L('Árverés', 'Auction')] : []), L('Építés', 'Building')].map((t, i) => `<li class="${ph === i + 1 ? 'on' : ph > i + 1 ? 'done' : ''}">${t}</li>`).join('')}</ol><div id="clock"></div>
   <div class="icons">${topIcons()}<button class="ib" data-do="quit" aria-label="${L('Kilépés', 'Leave')}" title="${L('Kilépés', 'Leave')}">${A.icon('exit')}</button></div>`);
  const r = p ? E.ranking(g).findIndex(q => q.i === p.i) + 1 : 0;
  set($('#mine'), !p ? `<p class="spect">${L('Nézőként követed a játékot.', 'You are watching this game.')}</p>` : `<div><small>${L('Pénz', 'Cash')}</small><b class="${p.cash < 0 ? 'neg' : ''}">${nf(Math.floor(p.cash), 0)}${C}</b></div><div><small>${L('Erőművek', 'Plants')}</small><b>${nf(E.portfolio(p), 0)}${C}</b></div>${p.loans ? `<div><small>${L('Hitel', 'Loans')}</small><b class="neg">−${p.loans * 100}${C}</b></div>` : ''}${E.battCap(p) ? `<div class="akku" title="${L('Tárolt energia', 'Stored energy')}"><small>${L('Akku', 'Battery')}<span>, MW</span></small><b>${p.charge}<span>/${E.battCap(p)}</span></b><i><u style="width:${p.charge / E.battCap(p) * 100}%"></u></i></div>` : ''}<div class="tot"><small>${L('Vagyon', 'Wealth')}</small><b>${nf(g.phase === 'end' ? p.final : E.total(p), 0)}${C}</b></div><div><small>${L('Helyezés', 'Rank')}</small><b>${L(r + '.', '#' + r)}</b></div>`);
  const off = S.mode === 'online' && !S.links; $('#net').hidden = !off;
}
function board(g, p) {
  if (p) { const d = A.shape(A.TILES[p.c].v); set($('#board .own'), `<path class="o1" d="${d}"/><path class="o2" d="${d}"/><path class="o3" d="${d}" pathLength="600" style="stroke:${p.color}"/>`); } else set($('#board .own'), '');
  for (const c of E.onMap(g.map)) {
    const q = g.pl.find(x => x.c === c.id), el = $(`#board [data-live="${c.id}"]`), tile = $(`#board .tile[data-c="${c.id}"]`), [x, y] = A.TILES[c.id].c;
    tile.classList.toggle('mine', !!(p && p.c === c.id)); tile.classList.toggle('void', !q); el.classList.toggle('void', !q); if (!q) { set(el.querySelector('.tag'), ''); continue; }
    const cnt = {}; q.plants.forEach(z => cnt[z.t] = (cnt[z.t] || 0) + 1);
    const pl = el.querySelector('.plants'), before = el._cnt || {}; if (set(pl, A.plantsSvg(c.id, cnt, q.w))) { if (el._cnt) for (const t in cnt) if (cnt[t] > (before[t] || 0)) { const n = pl.querySelector(`[data-t="${t}"]`); n && n.classList.add('new'); } el._cnt = cnt; }
    if (g.round) set(el.querySelector('.sky'), A.skySvg(c.id, q.w));
    let badge = ''; if (g.phase === 'trade' || (g.phase === 'dispatch' && p && q.i === p.i)) { const v = g.phase === 'trade' ? q.pos : draftSupply(g, p) - p.demand; badge = `<text class="pos ${v < 0 ? 'neg' : v > 0 ? 'plus' : ''}" x="${x + 18}" y="${y - 34}" text-anchor="middle">${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)} MW</text>`; }
    const night = q.dark && ['auction', 'build', 'end'].includes(g.phase); if (night) badge = `<text class="pos neg" x="${x + 18}" y="${y - 34}" text-anchor="middle">${L('Áramszünet', 'Blackout')}</text>`;
    el.classList.toggle('lit', !night && (g.phase !== 'trade' || q.pos >= 0)); el.classList.toggle('dim', g.phase === 'trade' && q.pos < 0);
    set(el.querySelector('.tag'), `${night ? `<path class="night" d="${A.shape(A.TILES[c.id].v)}"/>` : ''}${A.medals(c.id, q.proj)}<rect class="nb" x="${x - 24}" y="${y - 86}" width="48" height="5" rx="2.5" fill="${q.color}"/><text class="name ${dark(q.color) ? 'dk' : ''}" style="--pc:${q.color}" x="${x}" y="${y - 96}" text-anchor="middle">${c.name}</text>${badge}`);
  }
}
function strip(g, p) {
  const ok = q => g.prep ? q.bot || q.away || q.go : q.ready;
  const T = q => g.phase === 'end' ? q.final : E.total(q);
  set($('#strip'), E.ranking(g).map(q => `<button class="chip ${p && q.i === p.i ? 'me' : ''}" data-do="country" data-c="${q.c}" style="--pc:${q.color}">${V.svg(q.av, tint(q.color))}<span><b>${esc(who(q))}</b><small>${nf(T(q), 0)}${C}</small></span>${g.phase === 'end' ? '' : `<em class="${ok(q) ? 'ok' : ''}" title="${ok(q) ? L('Kész', 'Ready') : q.away ? L('Nincs kapcsolat, a gép helyettesíti', 'Disconnected, the computer is filling in') : L('Gondolkodik', 'Thinking')}">${A.icon(ok(q) ? 'check' : q.away ? 'off' : 'dots')}</em>`}</button>`).join(''));
}
function panel(g, p) {
  const el = $('#panel'); if (!p) { set(el, `<h2>${L('Folyik a játék', 'Game in progress')}</h2><p>${L('Ebben a szobában már minden ország foglalt vagy géppel játszik. A térképen követheted, mi történik.', 'Every country in this room is already taken or played by the computer. You can follow the action on the map.')}</p>`); set($('#cta'), ''); return; }
  if (ui.drag) return; // csúszkahúzás közben nem rajzoljuk újra
  ({ setup: pSetup, dispatch: pDispatch, trade: pTrade, auction: pAuction, build: pBuild, end: pEnd })[g.phase](g, p, el);
}
function waitCta(g, p, label, undo) {
  if (!p.ready) return set($('#cta'), label);
  const w = g.pl.filter(q => !q.ready); set($('#cta'), `<p class="waitmsg">${w.length ? L('Még gondolkodik: ', 'Still thinking: ') + w.map(q => esc(who(q))).join(', ') : L('Mindenki kész.', 'Everyone is ready.')}</p>${undo && w.length ? `<button class="btn" data-do="unready">${L('Mégis módosítok', 'Change my mind')}</button>` : ''}`);
}

/* Építés */
function shop(g, p) {
  const f = E.forecast(g, p.i);
  return `<ul class="shop">${E.ORDER.filter(t => E.canBuild(p, t)).map(t => {
    const T = E.TYPES[t], n = E.count(p, t), fresh = p.plants.filter(x => x.t === t && x.isNew).length, pr = E.price(g, p, t), full = n >= T.limit, poor = pr > p.cash, base = Math.round(T.cost * (1 + T.esc * n));
    const info = t === 'batt' ? L('Eltesz 20 MW többletet a következő hiányos körre.', 'Stores 20 MW of surplus for your next shortage.') : t === 'therm' ? L('Mindig 15 MW, bármilyen időben. Üzemanyag nem kell hozzá.', 'Always 15 MW, in any weather. It needs no fuel.') : T.thermal ? `${T.min}–${T.max} MW, ${L(`körönként ±${T.ramp}. Üzemanyag`, `±${T.ramp} per round. Fuel`)} ${nf2(g.phase === 'setup' ? g.base[t] : E.fuelPrice(g, p, t))}/MW` : L(`Időjárástól függően 0–${T.max} MW, átlagosan ${Math.round(T.max * T.avg)}`, `0–${T.max} MW depending on the weather, ${Math.round(T.max * T.avg)} on average`);
    return `<li class="pc t-${t} ${full ? 'full' : ''}" style="--tc:${A.TC[t]}">${A.sprite(t)}<div><h3>${T.name}${T.land ? ` <em>${L('csak nálatok', 'only here')}</em>` : ''}</h3><p>${info}</p><p class="own">${L(`${n} / ${T.limit} hely foglalt${fresh ? `, ebből ${fresh} most épül` : ''}`, `${n} of ${T.limit} sites used${fresh ? `, ${fresh} being built` : ''}`)}</p>${t === E.country(p.c).bonus && !E.bonusOn(p, true) ? `<p class="stored">${L(`Az elsővel +10 MW ${SRC[t]()} is jár körönként!`, `The first one also brings +10 MW of ${SRC[t]()} every round!`)}</p>` : ''}${t === 'batt' && E.battCap(p) ? `<p class="stored">${L(`Most ${p.charge} / ${E.battCap(p)} MW van eltéve`, `${p.charge} / ${E.battCap(p)} MW stored now`)}</p>` : ''}</div><span class="buy"><button class="btn s ${poor || full ? '' : 'main'}" data-do="buy" data-t="${t}" ${p.ready || full || poor ? 'disabled' : ''} aria-label="${L(`${T.name} építése, ára ${pr} tallér`, `Build ${T.name} for ${pr} thalers`)}">${full ? L('Betelt', 'Full') : (pr < base ? `<s>${base}</s> ` : '') + pr + C}</button>${fresh ? `<button class="btn s undo" data-do="undo" data-t="${t}" ${p.ready ? 'disabled' : ''}>${L('Mégse', 'Undo')}</button>` : ''}</span></li>`;
  }).join('')}</ul>
  <div class="loan"><div><h3>${L('Hitel', 'Loans')}</h3><p>${L(`Egyszerre 100 tallér, körönként ${E.RULES.interest} tallér kamattal. Legfeljebb ${E.RULES.maxLoans} lehet.`, `100 thalers each, with ${E.RULES.interest} thalers of interest per round. You can have up to ${E.RULES.maxLoans}.`)}</p></div><span class="buy"><button class="btn s" data-do="loan" data-n="1" ${p.ready || p.loans >= E.RULES.maxLoans ? 'disabled' : ''}>${L('Kérek 100-at', 'Borrow 100')}</button>${p.loans ? `<button class="btn s" data-do="loan" data-n="-1" ${p.ready || p.cash < 100 ? 'disabled' : ''}>${L('Törlesztek 100-at', 'Repay 100')}</button>` : ''}</span></div>`;
}
function outlook(g, p) {
  const f = E.forecast(g, p.i); if (!f) return ''; const w = L(['gyenge', 'átlagos', 'erős'], ['weak', 'average', 'strong']), fu = Object.entries(f.fuel).filter(([t, v]) => v && E.canBuild(p, t)).map(([t, v]) => L(`${t === 'oil' ? 'az' : 'a'} ${ { atom: 'fűtőelem', gas: 'gáz', coal: 'szén', bio: 'biomassza', oil: 'olaj' }[t]} ${v > 0 ? 'drágul' : 'olcsóbb lesz'}`, `${ { atom: 'nuclear fuel', gas: 'gas', coal: 'coal', bio: 'biomass', oil: 'oil' }[t]} to get ${v > 0 ? 'more expensive' : 'cheaper'}`));
  return `<section class="outlook"><h3>${L('Előrejelzés a következő körre', 'Forecast for the next round')}</h3><p>${L('Az igényed ' + ['csökken', 'nem változik', 'kicsit nő', 'erősen nő'][f.d], 'Your demand will ' + ['fall', 'stay the same', 'rise a little', 'rise sharply'][f.d])}.</p><p class="wx"><span>${A.icon('w_sun')}${w[f.sun]} ${L('nap', 'sun')}</span><span>${A.icon('w_wind')}${w[f.wind]} ${L('szél', 'wind')}</span><span>${A.icon('w_hydro')}${w[f.hydro]} ${L('víz', 'hydro')}</span></p>${fu.length ? `<p>${L('Várhatóan', 'Expect')} ${fu.join(', ')}.</p>` : ''}</section>`;
}
function pSetup(g, p, el) {
  const c = E.country(p.c);
  set(el, `<h2>${L(`Építsd fel ${c.name} első erőműveit`, `Build the first plants of ${c.name}`)}</h2><p class="lead">${L('250 tallérod van, a polgáraid 80 MW áramot kérnek. Az első kör indulásakor minden termelni kezd. Nem kell mindent elkölteni, és hiánnyal is el lehet indulni.', 'You have 250 thalers, and your citizens need 80 MW of power. Everything starts producing when the first round begins. You don\'t have to spend it all, and it is fine to start with a shortage.')}</p>${outlook(g, p)}${capacity(p)}${shop(g, p)}`);
  waitCta(g, p, `<button class="btn main big" data-do="ready">${L('Indulhat az első kör', 'Start the first round')}</button>`, true);
}
function capacity(p) {
  let avg = (E.bonusOn(p, true) ? E.RULES.bonusMW : 0) + E.perk(p, 'mw'); for (const x of p.plants) { const T = E.TYPES[x.t]; if (x.t === 'batt') continue; avg += T.thermal ? T.start : T.max * T.avg; }
  return `<p class="cap">${L(`<b>${Math.round(avg)} MW</b> várható termelés egy átlagos körben, az igényed most <b>${p.demand} MW</b>.`, `<b>${Math.round(avg)} MW</b> expected in an average round, your demand is now <b>${p.demand} MW</b>.`)}</p>`;
}
const REP = () => [['revenue', L('Az országod áramszámlája', 'Your citizens\' power bill'), r => `${r.demand} MW × 1`], ['sold', L('Eladás a piacon', 'Sold on the market'), r => `${r.soldMW} MW`], ['exOut', L('Eladás a tőzsdén', 'Sold to the exchange'), r => `${r.exOutMW} MW`], ['exp', L('Eladás külföldre', 'Sold abroad'), r => `${r.expMW} MW`], ['gift', L('Esemény', 'Event'), () => ''], ['dark', L('Áramszünet', 'Blackout'), r => `${r.darkMW} MW × ${nf2(E.RULES.blackout)}`, 1], ['fuel', L('Üzemanyag', 'Fuel'), () => '', 1], ['bought', L('Vásárlás a piacon', 'Bought on the market'), r => `${r.boughtMW} MW`, 1], ['imp', L('Vásárlás külföldről', 'Bought abroad'), r => `${r.impMW} MW`, 1], ['exIn', L('Vásárlás a tőzsdén', 'Bought from the exchange'), r => `${r.exInMW} MW × ${nf2(E.RULES.ex.ask)}`, 1], ['interest', L('Kamat', 'Interest'), () => '', 1]];
function ledger(g, p) {
  const r = p.report; if (!r) return '';
  return `<section class="ledger"><h2>${L(`${[1, 5].includes(g.round) ? 'Az' : 'A'} ${g.round}. kör eredménye`, `Result of round ${g.round}`)} <b class="${r.profit < 0 ? 'neg' : 'plus'}">${sg(r.profit)}${C}</b></h2><dl>${REP().filter(([k]) => k === 'revenue' || r[k]).map(([k, n, q, m]) => `<div><dt>${n} <small>${q(r)}</small></dt><dd class="${m || r[k] < 0 ? 'neg' : ''}">${m || r[k] < 0 ? '−' : '+'}${nf(Math.abs(r[k]))}</dd></div>`).join('')}</dl>${r.charge ? `<p>${L(`Az akkumulátor ${r.charge} MW-ot eltett.`, `Your batteries stored ${r.charge} MW.`)}</p>` : ''}${r.discharge ? `<p>${L(`Az akkumulátor ${r.discharge} MW-ot kisegített.`, `Your batteries supplied ${r.discharge} MW.`)}</p>` : ''}</section>`;
}
function pBuild(g, p, el) {
  const ev = E.eventOf(g), left = g.rounds - g.round;
  set(el, `${g.sale ? '' : ledger(g, p)}<h2>${L('Mit építesz?', 'What will you build?')}</h2><p class="lead">${left === 1 ? L('Ez az utolsó építkezés, a következő körben vége a játéknak.', 'This is your last chance to build. The game ends after the next round.') : L(`Még ${left} kör van hátra. Az új erőmű a következő körben már termel.`, `${left} rounds to go. New plants start producing next round.`)}</p>${ev && ev.b ? `<p class="evnote">${esc(ev.name)}: ${esc(ev.text)}</p>` : ''}${outlook(g, p)}${capacity(p)}${shop(g, p)}`);
  waitCta(g, p, `<button class="btn main big" data-do="ready">${L('Jöhet a következő kör', 'On to the next round')}</button>`, true);
}

/* Termelés */
function draftSupply(g, p) { const o = E.breakdown(g, p); let s = o.sun + o.wind + o.hydro + o.therm + o.bonus + o.geo + o.fuzio - o.lost; for (const x of E.active(p)) if (E.TYPES[x.t].thermal) s += ui.levels[x.id] ?? x.lvl; return Math.max(0, s); }
function gauge(g, p) {
  const o = E.breakdown(g, p), seg = {}; for (const t of E.THERMAL) seg[t] = 0; let fuel = 0;
  for (const x of E.active(p)) if (E.TYPES[x.t].thermal) { const l = ui.levels[x.id] ?? x.lvl; seg[x.t] += l; fuel += l * E.fuelPrice(g, p, x.t); }
  Object.assign(seg, { therm: o.therm, hydro: o.hydro, wind: o.wind, sun: o.sun, bonus: o.bonus, geo: o.geo, fuzio: o.fuzio }); const s = draftSupply(g, p), d = s - p.demand, max = Math.max(s, p.demand) * 1.12;
  const ch = Math.min(p.charge, Math.max(0, -d)), sto = Math.min(E.battCap(p) - p.charge, Math.max(0, d)); const cap = E.impCap(g, p), dark = Math.max(0, -d - ch - cap); const inc = p.demand - fuel - Math.min(cap, Math.max(0, -d - ch)) * g.imp - dark * E.RULES.blackout + Math.max(0, d - sto) * E.expPrice(g, p) - (E.eventOf(g) && E.eventOf(g).nointerest ? 0 : p.loans * E.RULES.interest) + (p.gift || 0);
  const shown = Object.entries(seg).filter(([, v]) => v > 0), nameOf = t => E.TYPES[t] ? E.TYPES[t].name : E.project(t) ? E.project(t).name : L('Országod adottsága', 'Natural advantage');
  return `<div class="gauge"><div class="gbar">${shown.map(([t, v]) => `<i style="width:${v / max * 100}%;background:${A.TC[t]}" title="${nameOf(t)}: ${v} MW"></i>`).join('')}<u style="left:${p.demand / max * 100}%"><span>${L('Igény', 'Demand')} ${p.demand}</span></u></div>
   <h3 class="legh">${L('Jelmagyarázat', 'Legend')}</h3><ul class="leg">${shown.map(([t, v]) => `<li><i style="background:${A.TC[t]}"></i>${nameOf(t)} <b>${v} MW</b></li>`).join('')}</ul>
   <p class="gsum"><span><b>${s} MW</b> ${L('termelés', 'produced')}</span> <strong class="${d < 0 ? 'neg' : d > 0 ? 'plus' : ''}">${d < 0 ? `${-d} MW ${L('hiány', 'short')}` : d > 0 ? `${d} MW ${L('többlet', 'surplus')}` : L('pont elég', 'just right')}</strong></p>
   <p class="ginc">${L(`Piaci üzlet nélkül ez a kör ${money(inc)} eredményt hozna.`, `Without any trades, this round would earn you ${money(inc)}.`)}${ch ? L(` Az akkumulátor ${ch} MW-ot pótol.`, ` Your batteries cover ${ch} MW.`) : ''}</p>${dark ? `<p class="darknote">${L(`Áramszünet fenyeget: külföldről legfeljebb ${cap} MW jöhet, ${dark} MW még hiányzik. Szerezd meg a piacon!`, `Blackout risk: only ${cap} MW can come from abroad, and you still need ${dark} MW. Get it on the market!`)}</p>` : ''}${o.lost ? `<p class="evnote">${L(`Ebben a körben ${o.lost} MW kiesett a termelésedből.`, `You lost ${o.lost} MW of production this round.`)}</p>` : ''}</div>`;
}
function pDispatch(g, p, el) {
  const th = E.active(p).filter(x => E.TYPES[x.t].thermal), num = {}; const o = E.breakdown(g, p);
  const rows = th.map(x => { const T = E.TYPES[x.t], [lo, hi] = E.range(x), v = ui.levels[x.id] ?? x.lvl; num[x.t] = (num[x.t] || 0) + 1; const nm = T.name + (th.filter(z => z.t === x.t).length > 1 ? L(` ${num[x.t]}.`, ` ${num[x.t]}`) : '');
    return `<li class="ctl" style="--tc:${A.TC[x.t]}">${A.sprite(x.t)}<div><h3>${nm} <b data-v="${x.id}">${v} MW</b></h3><div class="sl"><button class="stp" data-do="step" data-id="${x.id}" data-n="-5" aria-label="${nm}: ${L('kevesebb', 'less')}" ${p.ready ? 'disabled' : ''}>−</button><input type="range" data-lvl="${x.id}" min="${lo}" max="${hi}" step="1" value="${v}" aria-label="${L(`${nm} teljesítménye`, `Output of ${nm}`)}" ${p.ready ? 'disabled' : ''}><button class="stp" data-do="step" data-id="${x.id}" data-n="5" aria-label="${nm}: ${L('több', 'more')}" ${p.ready ? 'disabled' : ''}>+</button></div><p>${L(`Most ${lo} és ${hi} MW között állítható. Üzemanyag: ${nf2(E.fuelPrice(g, p, x.t))}/MW, összesen`, `Can be set between ${lo} and ${hi} MW now. Fuel: ${nf2(E.fuelPrice(g, p, x.t))}/MW, total`)} <span data-f="${x.id}">${nf(v * E.fuelPrice(g, p, x.t))}</span></p></div></li>`; }).join('');
  const ren = ['therm', 'hydro', 'wind', 'sun'].filter(t => E.active(p).some(x => x.t === t)).map(t => `<li style="--tc:${A.TC[t]}">${A.sprite(t)}<span><b>${o[t]} MW</b> ${E.active(p).filter(x => x.t === t).length} × ${E.TYPES[t].name.toLowerCase()}${t === 'therm' ? '' : `, ${L(pct(p.w[t]) + '-on', 'at ' + pct(p.w[t]))}`}</span></li>`).join('');
  const c = E.country(p.c), bc = E.battCap(p);
  if (!ui.gaugeOnly) set(el, `<h2>${L('Mennyit termelj?', 'How much will you produce?')}</h2>${choice(g, p)}${lotNote(g)}<div id="gz"></div>${th.length ? `<ul class="ctls">${rows}</ul>` : `<p class="lead">${L('Nincs szabályozható erőműved, ezért most csak az időjárás dönt. A hiányt a piacon pótolhatod.', 'You have no adjustable plants, so it is all up to the weather. You can cover a shortage on the market.')}</p>`}<h3 class="sub">${L('Magától termel', 'Runs by itself')}</h3><ul class="auto">${ren}${o.bonus ? `<li><i class="dot"></i><span><b>10 MW</b> ${L(`${SRC[c.bonus]()} az ország adottságából`, `of ${SRC[c.bonus]()} from your country\'s natural advantage`)}</span></li>` : `<li class="locked"><i class="dot"></i><span><b>0 MW</b> ${L(`az ország adottságából. Építs egy ${tlow(c.bonus).replace(/mű$/, 'művet')}, és körönként +10 MW ${SRC[c.bonus]()} jár.`, `from your country\'s natural advantage. Build a ${tlow(c.bonus)} to get +10 MW of ${SRC[c.bonus]()} every round.`)}</span></li>`}${p.proj.map(E.project).filter(x => x.mw).map(x => `<li>${badgeOf(x)}<span><b>${x.mw} MW</b> ${x.name}</span></li>`).join('')}${bc ? `<li>${A.sprite('batt')}<span><b>${p.charge} / ${bc} MW</b> ${L('van az akkumulátorban', 'stored in your batteries')}</span></li>` : ''}</ul>`);
  set($('#gz'), gauge(g, p));
  waitCta(g, p, `${th.length ? `<button class="btn" data-do="suggest">${L('Igényhez igazítom', 'Match demand')}</button>` : ''}<button class="btn main big" data-do="commit">${th.length ? L('Rögzítem a termelést', 'Lock in production') : L('Irány a piac', 'Go to the market')}</button>`, th.length > 0);
}
function setLevel(id, v) {
  const g = G(), p = me(), x = p.plants.find(z => z.id === id), [lo, hi] = E.range(x); v = E.clamp(v, lo, hi); ui.levels[id] = v; const q = s => $(`#panel [${s}="${id}"]`);
  q('data-v').textContent = v + ' MW'; q('data-f').textContent = nf(v * E.fuelPrice(g, p, x.t)); if (+q('data-lvl').value !== v) q('data-lvl').value = v; set($('#gz'), gauge(g, p)); board(g, p);
}

/* Piac */
/* Áramtőzsde-kártya: mai készlet és a mostani állás szerinti részem */
function exCard(g, p) {
  const X = E.RULES.ex, S0 = g.ex.sell, need = g.pl.map(q => E.exNeed(g, q)), rest = g.pl.map(E.exRest), inn = E.split(need, S0)[p.i], out = E.split(rest, g.ex.buy)[p.i];
  const me = need[p.i] ? L(`Ha most zárna a piac, neked <b>${inn} MW</b> jutna belőle.`, `If the market closed now, you would get <b>${inn} MW</b> of it.`) : rest[p.i] ? L(`Ha most zárna a piac, tőled <b>${out} MW-ot</b> venne meg.`, `If the market closed now, it would buy <b>${out} MW</b> from you.`) : '';
  return `<section class="exch ${S0 ? '' : 'nil'}"><h3>${L('Áramtőzsde', 'Power exchange')} <b>${S0 ? L(`ma ${S0} MW`, `${S0} MW today`) : L('ma zárva', 'closed today')}</b></h3>${S0 ? `<div class="exb"><span>${L('Elad', 'Sells at')} <b>${nf2(X.ask)}</b></span><span>${L('Vesz', 'Buys at')} <b>${nf2(X.bid)}</b></span></div><p>${L('A kereskedés lezárása után magától lép be, és arányosan osztja el a készletét azok között, akik rászorulnak.', 'It steps in by itself once trading ends and shares its stock proportionally among those who need it.')} ${me}</p>` : `<p>${L('Ebben a körben csak egymásra számíthattok.', 'This round you can only count on each other.')}</p>`}</section>`;
}
/* Ársáv: hol jár a mostani ajánlatok ára a külföldi, a tőzsdei és a méltányos árhoz képest */
function band(g, p, fair) {
  const lo = 0, hi = 1.6, x = v => (v - lo) / (hi - lo) * 100, X = E.RULES.ex, mk = (v, t, dn) => `<span class="bm ${dn ? 'dn' : ''}" style="left:${x(v)}%">${t} <b>${nf2(v)}</b></span>`;
  return `<section class="band"><h3>${L('Méltányos ár most', 'Fair price now')} <b>${fair ? nf2(fair) : '–'}</b></h3><div class="bwrap">${mk(E.expPrice(g, p), L('Külföld vesz', 'Abroad buys'))}${mk(g.imp, L('Import', 'Import'))}${mk(E.RULES.blackout, L('Áramszünet', 'Blackout'))}<div class="bline">${[E.expPrice(g, p), g.imp, E.RULES.blackout, ...(g.ex.sell ? [X.bid, X.ask] : [])].map(v => `<u style="left:${x(v)}%"></u>`).join('')}${g.offers.map(o => `<i class="${o.side}" style="left:${x(o.price)}%;--pc:${g.pl[o.i].color}" title="${esc(who(g.pl[o.i]))}: ${nf2(o.price)}"></i>`).join('')}${fair ? `<em style="left:${x(fair)}%"><b>${nf2(fair)}</b></em>` : ''}</div>${g.ex.sell ? mk(X.bid, L('Tőzsde vesz', 'Exchange buys'), 1) + mk(X.ask, L('Tőzsde elad', 'Exchange sells'), 1) : ''}</div></section>`;
}
function preview(g, p, o, q) { // mit jelent nekem ez az üzlet?
  const gain = E.dealGain(g, p.i, q, o.price), buy = o.side === 'sell';
  return `<p><b>${q} MW, ${nf(q * o.price)} ${L('tallér', 'thalers')}.</b> <span class="${gain < 0 ? 'neg' : 'plus'}">${Math.abs(gain) < 0.05 ? L('Ugyanott tartasz, mint üzlet nélkül.', 'It makes no difference compared with no deal.') : gain > 0 ? L(`${nf(gain)} tallérral jobban jársz, mint üzlet nélkül.`, `You end up ${nf(gain)} thalers better off than with no deal.`) : L(`${nf(-gain)} tallérral rosszabbul jársz, mint üzlet nélkül!`, `You end up ${nf(-gain)} thalers worse off than with no deal!`)}</span></p>`;
}
function book(g, p, sells, buys, best, sel, mx) {
  const d = p.pos, row = o => { const q = g.pl[o.i], mine = o.i === p.i, can = (d > 0 ? o.side === 'buy' : d < 0 && o.side === 'sell') && !p.ready && !mine, tag = can ? 'button' : 'div'; return `<li><${tag} class="ob ${can ? 'can' : ''} ${sel && o.id === sel.id ? 'sel' : ''} ${mine ? 'mine' : ''}" ${can ? `data-do="pickoffer" data-id="${o.id}"` : ''} style="--pc:${q.color}"><span><i class="flag"></i>${mine ? L('Te', 'You') : esc(who(q))}${best && o.id === best.id ? `<em>${L('legjobb', 'best')}</em>` : ''}</span><b>${nf2(o.price)}</b><small>${o.q} MW</small>${o.claims ? `<small class="cl">${L('Jelentkezett', 'Applied')}: ${o.claims.map(c => `${esc(who(g.pl[c.i]))} (${c.q} MW)`).join(', ')}. ${L('Eldől', 'Settled in')} <b data-left="${o.id}"></b></small>` : ''}</${tag}></li>`; };
  const col = (t, l, e) => `<div><h3>${t}</h3><ul>${l.map(row).join('') || `<li class="none">${g.prep ? L('Nyitáskor jelennek meg.', 'They appear when the market opens.') : e}</li>`}</ul></div>`;
  let deal = '';
  if (sel) {
    const buy = sel.side === 'sell', cl = sel.claims && sel.claims.find(c => c.i === p.i), share = cl ? E.split(sel.claims.map(c => Math.min(c.q, Math.abs(g.pl[c.i].pos))), sel.q)[sel.claims.indexOf(cl)] : 0;
    deal = `<section class="deal"><h3>${sel.id === best.id ? L('Legjobb ajánlat neked', 'Best offer for you') : L('Kiválasztott ajánlat', 'Selected offer')}: ${esc(who(g.pl[sel.i]))}, ${nf2(sel.price)}/MW</h3>${sel.claims && !cl ? `<p class="wait">${L('Erre már jelentkeztek, de te is beszállhatsz. Az idő lejártakor arányosan osztjuk el.', 'Others have applied, but you can still join. It is shared proportionally when time runs out.')}</p>` : ''}${cl ? `<p class="wait">${L(`Jelentkeztél ${cl.q} MW-ra.`, `You applied for ${cl.q} MW.`)} ${L(`Ha most telne le az idő, ${share} MW jutna neked.`, `If time ran out now, you would get ${share} MW.`)}</p><p class="small">${L('Addig mások is jelentkezhetnek rá, aztán az igények arányában osztjuk el.', 'Until then others can apply too, and it is then shared in proportion to what each asked for.')}</p><div class="cr"><span class="live">${L('Eldől', 'Settled in')} <b data-left="${sel.id}"></b></span><button class="btn s" data-do="unclaim" data-id="${sel.id}">${L('Visszalépek', 'Withdraw')}</button></div>` : `<label>${L('Mennyiség', 'Amount')} <b id="ot">${ui.tq} MW</b><input type="range" id="rt" data-id="${sel.id}" min="1" max="${mx}" value="${ui.tq}"></label><div id="pv">${preview(g, p, sel, ui.tq)}</div><div class="cr"><button class="btn main" data-do="take" data-id="${sel.id}">${buy ? L('Megveszem', 'Buy it') : L('Eladom neki', 'Sell to them')}</button>${sel.id !== best.id ? `<button class="btn" data-do="bestoffer">${L('Vissza a legjobbhoz', 'Back to the best one')}</button>` : ''}</div>`}</section>`;
  }
  return `${deal}<div class="book">${col(L('Eladók', 'Sellers'), sells, L('Nincs eladó.', 'No sellers.'))}${col(L('Vevők', 'Buyers'), buys, L('Nincs vevő.', 'No buyers.'))}</div>`;
}
function pTrade(g, p, el) {
  const d = p.pos, side = d > 0 ? 'sell' : 'buy', mine = g.offers.find(o => o.i === p.i), bc = E.battCap(p);
  const up = g.pl.filter(q => q.pos > 0).reduce((a, q) => a + q.pos, 0), dn = -g.pl.filter(q => q.pos < 0).reduce((a, q) => a + q.pos, 0);
  const danger = E.urgent(g, p), expP = E.expPrice(g, p), cap = E.impCap(g, p); const fair = E.fairPrice(g); if (ui.price == null) ui.price = fair || 0.75; if (ui.q == null || ui.q > Math.abs(d)) ui.q = Math.abs(d);
  const sells = g.offers.filter(o => o.side === 'sell').sort((a, b) => a.price - b.price || b.q - a.q), buys = g.offers.filter(o => o.side === 'buy').sort((a, b) => b.price - a.price || b.q - a.q);
  const open = d && !p.ready ? (d > 0 ? buys : sells) : [], best = open[0], sel = open.find(o => o.id === ui.sel) || best; if (sel && ui.selWas !== sel.id) { ui.selWas = sel.id; ui.tq = null; }
  const mx = sel ? Math.min(sel.q, Math.abs(d)) : 0; if (sel && (ui.tq == null || ui.tq > mx)) ui.tq = mx;
  let body = '';
  if (g.noMarket) body = `<p class="lead">${up ? L('Most minden országnak elég árama van, ezért nincs kivel üzletelni.', 'Every country has enough power right now, so there is no one to trade with.') : L('Most senkinek nincs eladó árama, ezért nincs kivel üzletelni.', 'No one has power to sell right now, so there is no one to trade with.')} ${d > 0 ? L(`A többletedet a tőzsde és külföld veszi meg.`, `Your surplus goes to the exchange and abroad.`) : d < 0 ? L(`Külföld legfeljebb ${cap} MW-ot pótol, ${nf2(g.imp)} tallér/MW áron.`, `Up to ${cap} MW comes from abroad at ${nf2(g.imp)} thalers per MW.`) : ''}</p>`;
  else if (!d) body = `<p class="lead">${L('Az országod pont annyi áramhoz jutott, amennyi kell. Figyeld, hogyan alkudoznak a többiek.', 'Your country has exactly the power it needs. Watch the others haggle.')}</p>`;
  else body = `<section class="compose"><h3>${side === 'sell' ? L('Eladási ajánlatom', 'My offer to sell') : L('Vételi ajánlatom', 'My offer to buy')}</h3>
     <div class="two"><label>${L('Mennyiség', 'Amount')} <b id="oq">${ui.q} MW</b><input type="range" id="rq" min="1" max="${Math.abs(d)}" value="${ui.q}" ${p.ready ? 'disabled' : ''}></label><label>${L('Ár', 'Price')} <b id="op">${nf2(ui.price)}/MW</b><input type="range" id="rp" min="0.5" max="${E.RULES.maxTrade}" step="0.05" value="${ui.price}" ${p.ready ? 'disabled' : ''}></label></div>
     <p>${side === 'sell' ? L(`Ami nem kel el, abból ${bc > p.charge ? `előbb az akkumulátor telik meg (${bc - p.charge} MW fér még bele), aztán ` : ''}a tőzsde vesz a készletéig, a maradékért külföld ${nf2(expP)} tallért ad.`, `Whatever doesn\'t sell ${bc > p.charge ? `fills your batteries first (room for ${bc - p.charge} MW), then ` : ''}goes to the exchange while it has room, and the rest goes abroad at ${nf2(expP)} thalers per MW.`) : L(`Ha nem jön össze, külföld legfeljebb ${cap} MW-ot ad, darabját ${nf2(g.imp)} tallérért${p.charge ? `, de előbb az akkumulátor segít ki (${p.charge} MW van benne)` : ''}.`, `If no one sells, ${p.charge ? `your batteries help first (${p.charge} MW stored), and up to ${cap} MW comes from abroad at ${nf2(g.imp)}` : `up to ${cap} MW comes from abroad at ${nf2(g.imp)}`} thalers per MW.`)}</p>
     <div class="cr"><button class="btn ${mine ? '' : 'main'}" data-do="offer" ${p.ready || g.prep ? 'disabled' : ''}>${mine ? L('Módosítom az ajánlatot', 'Update my offer') : L('Kiteszem a piacra', 'Post my offer')}</button>${mine ? `<span class="live">${L('Kint van:', 'Posted:')} ${mine.q} MW, ${nf2(mine.price)}/MW</span><button class="btn s" data-do="cancel">${L('Visszavonom', 'Withdraw')}</button>` : ''}</div></section>`;
  const tr = g.trades.slice(-4).reverse().map(t => L(`<li>${esc(g.pl[t.from].name)} eladott ${t.q} MW-ot, vevő: ${esc(g.pl[t.to].name)}, ${nf2(t.price)}/MW</li>`, `<li>${esc(who(g.pl[t.from]))} sold ${t.q} MW to ${esc(who(g.pl[t.to]))} at ${nf2(t.price)}/MW</li>`)).join('');
  set(el, `<h2>${L('Árampiac', 'Power market')}</h2>${g.prep ? '<div id="prep"></div>' : ''}<p class="posline ${d < 0 ? 'neg' : d > 0 ? 'plus' : ''}">${d > 0 ? `<b>${d} MW</b> ${L('eladó többleted van', 'of surplus to sell')}` : d < 0 ? `<b>${-d} MW</b> ${L('hiányzik neked', 'short')}` : L('Egyensúlyban vagy', 'You are in balance')}</p>${danger && E.split(g.pl.map(q => E.exNeed(g, q)), g.ex.sell)[p.i] >= danger ? `<p class="evnote">${L(`Még ${danger} MW-ot szerezz! Mostani állás szerint a tőzsde kisegít ${nf2(E.RULES.ex.ask)} tallérért, de ha mások is rászorulnak, kevesebb jut, és jön az áramszünet.`, `You still need ${danger} MW! As things stand, the exchange will cover it at ${nf2(E.RULES.ex.ask)} thalers, but if others need it too, you get less and face a blackout.`)}</p>` : danger ? `<p class="darknote">${L(`Szerezz legalább ${danger} MW-ot, különben áramszünet fenyeget! Minden sötétben maradó MW ${nf2(E.RULES.blackout)} tallérba kerül, ennél olcsóbban mindig megéri venni.`, `Get at least ${danger} MW or you risk a blackout! Every MW left in the dark costs ${nf2(E.RULES.blackout)} thalers, so buying for less always pays off.`)}</p>` : ''}
   ${g.noMarket ? '' : `<p class="mk">${L(`A kontinensen <b>${up} MW</b> eladó és <b>${dn} MW</b> hiányzik.`, `Across the continent, <b>${up} MW</b> is for sale and <b>${dn} MW</b> is missing.`)} ${up > dn ? L('Sok az áram, a vevők alkudhatnak.', 'Power is plentiful, so buyers can haggle.') : up < dn ? L('Kevés az áram, az eladók kérhetnek többet.', 'Power is scarce, so sellers can ask for more.') : ''}</p>${band(g, p, fair)}${!g.prep && g.pl.some(q => q.bot || q.away) && !p.ready ? '<div id="hold"></div>' : ''}`}${g.noMarket ? '' : book(g, p, sells, buys, best, sel, mx)}${body}
   ${exCard(g, p)}${g.noMarket ? '' : `${tr ? `<h3 class="sub">${L('Megkötött üzletek', 'Deals made')}</h3><ul class="log">${tr}</ul>` : ''}`}
   ${S.mode === 'online' ? `<div class="emo" aria-label="${L('Gyors üzenetek', 'Quick messages')}">${['👍', '👎', '😂', '😱', '🤝', '⚡'].map(e => `<button data-do="emo" data-e="${e}">${e}</button>`).join('')}</div>` : ''}`);
  holdBar();
  if (g.prep) { const w = g.pl.filter(q => !q.bot && !q.away && !q.go); return set($('#cta'), p.go ? `<p class="waitmsg">${w.length ? L('Még készül: ', 'Still getting ready: ') + w.map(q => esc(who(q))).join(', ') : L('Nyit a piac!', 'The market is opening!')}</p>` : `<button class="btn main big" data-do="go">${L('Kész vagyok', "I'm ready")}</button>`); }
  waitCta(g, p, `<button class="btn main big" data-do="ready">${g.noMarket || !d ? L('Tovább az elszámoláshoz', 'Go to the results') : L('Lezárom a kereskedést', 'Finish trading')}</button>`, !g.noMarket && d !== 0);
}

/* Döntési kártya, árverés */
const badgeOf = x => { const a = A.eventArt(x.icon); return `<span class="bdg" style="--bg:${a.bg}">${a.svg}</span>`; };
function choice(g, p) {
  const ev = E.eventOf(g); if (!ev || !ev.opt) return '';
  return `<div class="choice" role="radiogroup" aria-label="${esc(ev.name)}"><h3>${L('Titkos döntés', 'Secret decision')}: ${ev.name}</h3>${ev.opt.map((o, k) => `<button role="radio" aria-checked="${p.choice === k}" data-do="choose" data-k="${k}" ${p.ready ? 'disabled' : ''}>${o}</button>`).join('')}</div>`;
}
const lotNote = g => { if (!g.lot || g.phase !== 'dispatch') return ''; const x = E.project(g.lot); return `<div class="lot">${badgeOf(x)}<p><b>${L('A kör végén árverés', 'Auction at the end of this round')}: ${x.name}.</b> ${x.text}</p></div>`; };
function revealBox(g, p) {
  const R = g.reveal, ev = E.eventOf(g), yes = L(`${R.yes} ország`, `${R.yes} ${R.yes === 1 ? 'country' : 'countries'}`);
  const head = { d_vihar: R.luck ? L('A vihar lecsapott!', 'The storm hit!') : L('A vihar elkerülte a kontinenst.', 'The storm missed the continent.'), d_hacker: R.luck ? L('A hackerek bejutottak!', 'The hackers got in!') : L('A támadás kudarcot vallott.', 'The attack failed.'), d_kozos: R.luck ? L('Megépült a közös vezeték!', 'The shared line was built!') : L('Kevesen szálltak be, a vezeték nem épült meg.', 'Too few joined, so the line was not built.'), d_kutat: L('Megjöttek a kísérletek eredményei.', 'The results of the experiments are in.'), d_kincs: L(`A kincsért elindult: ${yes}.`, `Went for the treasure: ${yes}.`), d_karban: L('Kiderült, melyik gép bírta.', 'Now we know which machines held up.'), d_zold: L(`Aláírta: ${yes}.`, `Signed: ${yes}.`) }[R.id];
  const mine = R.pl[p.i]; snd.play(mine.d < 0 || mine.mw ? 'bad' : 'good');
  modal(`${`<h2>${head}</h2>`}<ul class="res">${g.pl.map((q, i) => { const r = R.pl[i]; return `<li class="${q.i === p.i ? 'me' : ''}" style="--pc:${q.color};animation-delay:${0.15 + i * 0.22}s"><i class="flag"></i><span><b>${esc(who(q))}</b><small>${ev.opt[r.c]}</small></span><strong class="${r.d < 0 || r.mw ? 'neg' : r.d > 0 ? 'plus' : ''}">${r.d ? sg(r.d) + C : ''}${r.mw ? ` −${r.mw} MW` : ''}${!r.d && !r.mw ? '0' : ''}</strong></li>`; }).join('')}</ul><button class="btn main big" data-close>${L('Irány a piac', 'Go to the market')}</button>`, 'reveal');
}
function saleBox(g, p) {
  const x = E.project(g.sale.id), w = g.sale.to == null ? null : g.pl[g.sale.to], L0 = g.pl.map(q => ({ q, b: g.sale.bids[q.i] })).sort((a, b) => a.b - b.b || (w && b.q.i === w.i ? -1 : 0)); snd.play('gavel'); if (w && w.i === p.i) setTimeout(() => snd.play('win'), 700);
  modal(`<div class="proj">${badgeOf(x)}<h2>${x.name}</h2></div><p class="evtext">${w ? (w.i === p.i ? L('Tiéd a nagyberuházás!', 'The project is yours!') : L(`A nyertes: ${esc(who(w))}.`, `The winner: ${esc(who(w))}.`)) : L('Senki sem licitált, a projekt elúszott.', 'Nobody placed a bid, so the project is gone.')}</p><ul class="res">${L0.map(({ q, b }, i) => `<li class="${w && q.i === w.i ? 'won' : ''}" style="--pc:${q.color};animation-delay:${0.2 + i * 0.35}s"><i class="flag"></i><span><b>${esc(who(q))}</b></span><strong>${b ? b + C : L('kimaradt', 'passed')}</strong></li>`).join('')}</ul><button class="btn main big" data-close>${L('Jöhet az építés', 'Go to building')}</button>`, 'sale');
}
function pAuction(g, p, el) {
  const x = E.project(g.lot), max = Math.floor(p.cash), min = E.RULES.minBid, can = max >= min, left = g.rounds - g.round; if (ui.bid == null) ui.bid = Math.min(max, Math.max(min, x.worth)); ui.bid = Math.min(ui.bid, max);
  set(el, `<h2>${L('Árverés', 'Auction')}</h2><div class="proj">${badgeOf(x)}<div><h3>${x.name}</h3><p>${x.text}</p></div></div>
   <p class="lead">${L(`Csak egy játékosé lehet. A játék végén ${x.worth} tallért ér, és még ${left} körön át hasznot hoz.`, `Only one player can own it. It is worth ${x.worth} thalers at the end of the game and helps you for ${left} more ${left === 1 ? 'round' : 'rounds'}.`)}</p>
   ${can ? `<div class="compose"><label>${L('A titkos licited', 'Your secret bid')} <b id="ob">${ui.bid}</b><input type="range" id="rb" min="${min}" max="${max}" step="1" value="${ui.bid}" ${p.ready ? 'disabled' : ''}></label><p>${L(`A legmagasabb licit nyer, és csak a győztes fizet. A licit után építkezni is szeretnél, ne költsd el mindenedet! Most ${max} tallérod van.`, `The highest bid wins, and only the winner pays. You will want to build afterwards, so don\'t spend it all! You have ${max} thalers.`)}</p></div>` : `<p class="evnote">${L(`A legkisebb licit ${min} tallér, erre most nincs elég pénzed.`, `The minimum bid is ${min} thalers, and you can\'t afford it right now.`)}</p>`}${ledger(g, p)}`);
  waitCta(g, p, `<button class="btn" data-do="pass">${L('Kimaradok', 'Pass')}</button>${can ? `<button class="btn main big" data-do="bid">${L('Leadom a licitet', 'Place my bid')}</button>` : ''}`, false);
}

/* Vége */
function pEnd(g, p, el) {
  const R = E.ranking(g), w = R[0];
  const pos = R.findIndex(q => q.i === p.i) + 1, ord = pos + ({ 1: 'st', 2: 'nd', 3: 'rd' }[pos] || 'th');
  set(el, `<div class="wav">${V.svg(w.av, tint(w.color), 'big')}</div><h2 class="winner">${w.i === p.i ? L('Te nyertél!', 'You won!') : L(`${esc(w.name)} nyert`, `${esc(who(w))} won`)}</h2><p class="lead">${L(`${E.country(w.c).name} lett a kontinens leggazdagabb energiahatalma ${nf(w.final, 0)} tallérral.`, `${E.country(w.c).name} became the richest energy power on the continent with ${nf(w.final, 0)} thalers.`)}${w.i === p.i ? '' : L(` Te ${[1, 5].includes(pos) ? 'az' : 'a'} ${pos}. helyen végeztél ${nf(p.final, 0)} tallérral.`, ` You finished ${ord} with ${nf(p.final, 0)} thalers.`)}</p>
   <div class="tblw"><table class="tbl"><thead><tr><th></th><th>${L('Összesen', 'Total')}</th><th>${L('Pénz', 'Cash')}</th><th>${L('Erőművek', 'Plants')}</th><th>${L('Hitel', 'Loans')}</th><th>${L('Díjak', 'Awards')}</th></tr></thead><tbody>${R.map((q, k) => `<tr class="${q.i === p.i ? 'me' : ''}"><th style="--pc:${q.color}"><i class="flag"></i>${k + 1}. ${esc(who(q))}</th><td><b>${nf(q.final, 0)}</b></td><td>${nf(q.cash, 0)}</td><td>${nf(E.portfolio(q), 0)}</td><td>${q.loans ? '−' + q.loans * 100 : '0'}</td><td>${q.award}</td></tr>`).join('')}</tbody></table></div>
   <h3 class="sub">${L(`Díjak, egyenként ${g.awards[0].money} tallér`, `Awards, ${g.awards[0].money} thalers each`)}</h3><ul class="aw">${g.awards.map(a => `<li>${A.icon('trophy')}<span><b>${I.award(a).name}</b> ${a.to.length ? a.to.map(i => esc(who(g.pl[i]))).join(', ') : L('nem kapta meg senki', 'not awarded')}<small>${I.award(a).text}</small></span></li>`).join('')}</ul>
   <h3 class="sub">${L('Így alakult a vagyon', 'How wealth changed')}</h3>${chart(g, p)}`);
  set($('#cta'), `<button class="btn" data-do="leave">${L('Kilépés', 'Leave')}</button>${S.isHost ? '<button class="btn main big" data-do="again">' + L('Új játék', 'New game') + '</button>' : `<p class="waitmsg">${L('Új játékot a szoba gazdája indíthat.', 'The host can start a new game.')}</p>`}`);
}
function chart(g, p) {
  const W = 380, H = 210, Lx = 8, Rr = 96, Tt = 12, B = 22, n = g.rounds, all = g.pl.flatMap(q => q.hist), lo = Math.min(...all) * 0.95, hi = Math.max(...all) * 1.02, X = i => Lx + (W - Lx - Rr) * (n > 1 ? i / (n - 1) : 0), Y = v => Tt + (H - Tt - B) * (1 - (v - lo) / (hi - lo));
  const ends = g.pl.map(q => ({ q, y: Y(q.hist[n - 1]) })).sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14; const over = ends[ends.length - 1].y - (H - B + 4); if (over > 0) for (const e of ends) e.y -= over;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('A játékosok vagyona körönként', 'Wealth of the players by round')}"><path d="M${Lx} ${H - B}H${W - Rr}" stroke="#0B2B33" stroke-opacity=".35"/><text x="${Lx}" y="${H - 6}">${L('1. kör', 'Round 1')}</text><text x="${W - Rr}" y="${H - 6}" text-anchor="end">${L(`${n}. kör`, `Round ${n}`)}</text>${g.pl.map(q => `<path d="M${q.hist.map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L')}" fill="none" stroke="${q.color}" stroke-width="${q.i === p.i ? 5 : 2.5}" stroke-linejoin="round"/>`).join('')}${ends.map(e => `<circle cx="${W - Rr + 8}" cy="${e.y - 4}" r="4" fill="${e.q.color}"/><text x="${W - Rr + 16}" y="${e.y}" ${e.q.i === p.i ? 'font-weight="700"' : ''}>${esc(who(e.q).slice(0, 13))}</text>`).join('')}</svg>`;
}

/* ---------- Felugró ablakok ---------- */
function news() {
  const g = G(), p = me(), ev = E.eventOf(g); snd.play(ev ? 'card' : 'round'); if (ev) setTimeout(() => snd.play('zap'), 500);
  const art = ev && A.eventArt(ev.icon), hit = ev && g.eventTarget != null ? g.pl[g.eventTarget] : null, dd = p.dd + (ev && ev.perm || 0);
  modal(`${ev ? `<div class="flip"><div class="evcard" style="--bg:${art.bg}"><div class="rays"></div>${art.svg}<h2>${esc(ev.name)}</h2></div></div><p class="evtext">${esc(ev.text)}${hit ? ` <b>${L('Most:', 'This time:')} ${E.country(hit.c).name} (${esc(who(hit))}).</b>` : ''}</p>` : `<h2>${L('Indul az első kör', 'The first round begins')}</h2><p class="evtext">${L('Minden körben változik az igény, az időjárás és az üzemanyag ára. A második körtől váratlan esemény is jön.', 'Demand, weather and fuel prices change every round. From round two, unexpected events happen too.')}</p>`}
   <div class="cards"><div class="mini"><small>${L('Igényed', 'Your demand')}</small><b>${p.demand} MW</b><em class="${dd > 0 ? 'up' : dd < 0 ? 'down' : ''}">${dd ? sg(dd) : L('nem változott', 'unchanged')}${ev && ev.d ? `, ${sg(ev.d)} ${L('az esemény miatt', 'from the event')}` : ''}</em></div>
   <div class="mini"><small>${L('Időjárás', 'Weather')}</small><p>${A.icon('w_sun')}${pct(p.w.sun)}</p><p>${A.icon('w_wind')}${pct(p.w.wind)}</p><p>${A.icon('w_hydro')}${pct(p.w.hydro)}</p></div>
   <div class="mini"><small>${L('Üzemanyag/MW', 'Fuel/MW')}</small><p>${L('Atom', 'Nuclear')} ${nf2(g.fuel.atom)}</p><p>${L('Gáz', 'Gas')} ${nf2(g.fuel.gas)}</p><p>${L('Szén', 'Coal')} ${nf2(g.fuel.coal)}</p>${E.canBuild(p, 'bio') ? `<p>${L('Biom.', 'Biom.')} ${nf2(g.fuel.bio)}</p>` : E.canBuild(p, 'oil') ? `<p>${L('Olaj', 'Oil')} ${nf2(g.fuel.oil)}</p>` : ''}</div></div>
   ${lotNote(g)}${choice(g, p) || `<button class="btn main big" data-close>${L('Lássuk a termelést', 'Go to production')}</button>`}`, 'news');
}
function gifts(c, q) { // az ország megújuló adottsága és a mostani megújuló termelése
  const g = G(), o = q && g.round ? E.breakdown(g, q) : null; if (o) o[c.bonus] += o.bonus;
  return `<div class="gift ${q && !E.bonusOn(q) ? 'off' : ''}">${A.icon('w_' + c.bonus)}<div><b>${L(`+10 MW ${SRC[c.bonus]()} körönként`, `+10 MW of ${SRC[c.bonus]()} every round`)}</b><small>${q && E.bonusOn(q) ? L('Az ország adottsága működik, bármilyen időben.', 'The country\'s natural advantage is active, in any weather.') : q && E.bonusOn(q, true) ? L('Az adottság a következő körtől él, az erőmű már épül.', 'The natural advantage starts next round, the plant is being built.') : L(`Az ország adottsága. Csak akkor jár, ha legalább egy ${tlow(c.bonus)} működik.`, `The country\'s natural advantage. It needs at least one running ${tlow(c.bonus)}.`)}</small></div></div>${o ? `<p class="wx">${L('Megújuló termelés most:', 'Renewable output now:')} ${['hydro', 'wind', 'sun'].sort((a, b) => o[b] - o[a]).map(t => `<span>${A.icon('w_' + t)}${{ hydro: L('víz', 'hydro'), wind: L('szél', 'wind'), sun: L('nap', 'sun') }[t]} <b>${o[t]} MW</b></span>`).join('')}${o.therm ? `<span>${L('geotermikus', 'geothermal')} <b>${o.therm} MW</b></span>` : ''}${o.bio ? `<span>${L('biomassza', 'biomass')} <b>${o.bio} MW</b></span>` : ''}</p>` : ''}<div class="gift">${A.sprite(uniqT(c))}<div><b>${uniq(c)}</b></div></div>`;
}
/* Piaci összefoglaló: ki kinek, mennyit, mennyiért. Egy körben mindenki vagy elad, vagy vesz, ezért két oszlop elég. */
const DEALS_SEC = 30;
function dealsBox(g, p, done) {
  const M = new Map(); for (const t of g.trades) { const k = t.from + '>' + t.to, o = M.get(k) || { from: t.from, to: t.to, q: 0, m: 0 }; o.q += t.q; o.m += t.q * t.price; M.set(k, o); }
  const F = [...M.values()].sort((a, b) => a.from - b.from || a.to - b.to), Q = F.reduce((a, f) => a + f.q, 0), T = F.reduce((a, f) => a + f.m, 0), N = g.trades.length;
  const my = p ? F.filter(f => f.from === p.i || f.to === p.i) : [], mq = my.reduce((a, f) => a + f.q, 0), mm = my.reduce((a, f) => a + f.m, 0), sold = my.length && my[0].from === p.i;
  const mineTxt = !p ? '' : !my.length ? L('Te most nem kereskedtél.', 'You made no trades this time.') : sold ? L(`Eladtál ${mq} MW-ot, és ${nf(mm)} tallért kaptál érte.`, `You sold ${mq} MW and earned ${nf(mm)} thalers.`) : L(`Vettél ${mq} MW-ot, és ${nf(mm)} tallért fizettél érte.`, `You bought ${mq} MW and paid ${nf(mm)} thalers.`);
  modal(`<h2>${L(`Üzletek ${[1, 5].includes(g.round) ? 'az' : 'a'} ${g.round}. körben`, `Deals in round ${g.round}`)}</h2><p class="evtext">${mineTxt ? `<b>${mineTxt}</b> ` : ''}${L(`Összesen ${Q} MW cserélt gazdát, ${nf(T)} tallér értékben.`, `In total, ${Q} MW changed hands for ${nf(T)} thalers.`)}${exSum(g)}</p>${flows(g, p, F, Q)}
   <table class="tbl dl"><thead><tr><th>${L('Eladó', 'Seller')}</th><th>${L('Vevő', 'Buyer')}</th><th>MW</th><th>${L('Ár/MW', 'Price/MW')}</th><th>${L('Összeg', 'Total')}</th></tr></thead><tbody>${F.map((f, k) => `<tr data-f="${k}" class="${p && (f.from === p.i || f.to === p.i) ? 'me' : ''}">${[f.from, f.to].map(i => `<th style="--pc:${g.pl[i].color}"><i class="flag"></i>${esc(who(g.pl[i]))}</th>`).join('')}<td>${f.q}</td><td>${nf2(f.m / f.q)}</td><td><b>${nf(f.m)}</b></td></tr>`).join('')}</tbody></table>
   <div class="gob"><button class="btn main big go" data-close>${L('Tovább', 'Continue')} <span id="dsec">(${DEALS_SEC})</span></button></div>`, 'deals', () => { clearInterval(iv); done(); });
  $('#toast').className = ''; snd.play('coin'); const end = Date.now() + DEALS_SEC * 1000;
  const iv = setInterval(() => { const s = Math.ceil((end - Date.now()) / 1000), e = $('#dsec'); if (s <= 0) closeModal(); else if (e) e.textContent = `(${s})`; }, 200);
}
const exSum = g => { const a = g.pl.reduce((s, q) => s + (q.report ? q.report.exInMW : 0), 0), b = g.pl.reduce((s, q) => s + (q.report ? q.report.exOutMW : 0), 0); return a || b ? ' ' + L(`A tőzsde ${[a ? `${a} MW-ot adott el` : '', b ? `${b} MW-ot vett meg` : ''].filter(Boolean).join(', ')}.`, `The exchange ${[a ? `sold ${a} MW` : '', b ? `bought ${b} MW` : ''].filter(Boolean).join(' and ')}.`) : ''; };
function flows(g, p, F, Q) { // folyamábra: a szalag vastagsága a MW-tal arányos
  const W = 330, X0 = 12, X1 = W - 12, k = 90 / Q, h = f => Math.max(3, f.q * k), side = key => { let y = 0; const out = []; for (const i of [...new Set(F.map(f => f[key]))].sort((a, b) => a - b)) { const fs = F.filter(f => f[key] === i).sort((a, b) => a.from - b.from || a.to - b.to); y += 19; const y0 = y; for (const f of fs) { f[key + 'Y'] = y; y += h(f); } out.push({ i, y0, h: y - y0, q: fs.reduce((a, f) => a + f.q, 0) }); y += 9; } return { out, y }; };
  const A0 = side('from'), B0 = side('to'), H = Math.max(A0.y, B0.y), da = (H - A0.y) / 2, db = (H - B0.y) / 2, mid = W / 2;
  const node = (n, right, d) => { const q = g.pl[n.i]; return `<rect x="${right ? X1 : 0}" y="${n.y0 + d}" width="12" height="${n.h}" rx="3" fill="${q.color}" stroke="${A.INK}" stroke-width="1.5"/><text x="${right ? W : 0}" y="${n.y0 + d - 5}" text-anchor="${right ? 'end' : 'start'}" ${p && n.i === p.i ? 'class="me"' : ''}>${esc(who(q))}, ${n.q} MW</text>`; };
  return `<div class="sank"><div><b>${L('Eladók', 'Sellers')}</b><b>${L('Vevők', 'Buyers')}</b></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('Folyamábra az eladóktól a vevőkhöz', 'Flow chart from sellers to buyers')}">${F.map((f, j) => { const t = h(f), a = f.fromY + da, b = f.toY + db, c = g.pl[f.from].color; return `<g class="fl" data-f="${j}" style="animation-delay:${j * 0.12}s"><title>${esc(who(g.pl[f.from]))} → ${esc(who(g.pl[f.to]))}: ${f.q} MW, ${nf2(f.m / f.q)}/MW</title><path class="rb" d="M${X0} ${a}C${mid} ${a} ${mid} ${b} ${X1} ${b}V${b + t}C${mid} ${b + t} ${mid} ${a + t} ${X0} ${a + t}Z" fill="${c}"/><path class="ln" d="M${X0} ${a + t / 2}C${mid} ${a + t / 2} ${mid} ${b + t / 2} ${X1} ${b + t / 2}"/></g>`; }).join('')}${A0.out.map(n => node(n, false, da)).join('')}${B0.out.map(n => node(n, true, db)).join('')}</svg></div>`;
}
['pointerover', 'pointerdown'].forEach(n => document.addEventListener(n, e => { const m = $('#modal'); if (!m.classList.contains('deals')) return; const x = e.target.closest && e.target.closest('[data-f]'); m.querySelectorAll('[data-f]').forEach(z => { z.classList.toggle('hi', !!x && z.dataset.f === x.dataset.f); z.classList.toggle('lo', !!x && z.dataset.f !== x.dataset.f); }); }));
function countrySheet(id) {
  const g = G(), c = E.country(id), q = g && g.pl.find(x => x.c === id); snd.play('click');
  if (!q) return modal(`<h2>${c.name}</h2><p>${LAND[c.land]().replace(/^./, x => x.toUpperCase())}. ${L('Ebben a játékban senki sem irányítja.', 'No one controls it in this game.')}</p>${gifts(c)}<button class="btn main" data-close>${L('Bezárom', 'Close')}</button>`);
  const cnt = E.ORDER.map(t => [t, E.count(q, t)]).filter(x => x[1]);
  modal(`<div class="idh"><div class="idp" style="--pc:${q.color}">${V.svg(q.av, tint(q.color), 'big')}</div><div><h2>${esc(who(q))}</h2><p class="idn"><i class="flag" style="--pc:${q.color}"></i>${c.name}</p><p>${q.bot ? `${L('Gépi játékos', 'Computer player')}, ${E.STYLES[q.bot.style].name}. ` : q.away ? L('Most nincs itt, gép helyettesíti. ', 'Away right now, the computer is filling in. ') : ''}${c.perk}</p></div></div>${gifts(c, q)}
   <dl class="kv"><div><dt>${L('Vagyon', 'Wealth')}</dt><dd>${money(E.total(q))}</dd></div><div><dt>${L('Pénz', 'Cash')}</dt><dd>${money(q.cash)}</dd></div><div><dt>${L('Erőművek értéke', 'Value of plants')}</dt><dd>${money(E.portfolio(q))}</dd></div><div><dt>${L('Hitel', 'Loans')}</dt><dd>${money(q.loans * 100)}</dd></div><div><dt>${L('Igény', 'Demand')}</dt><dd>${q.demand} MW</dd></div>${E.battCap(q) ? `<div><dt>${L('Tárolt energia', 'Stored energy')}</dt><dd>${q.charge} / ${E.battCap(q)} MW</dd></div>` : ''}</dl>
   <ul class="plist">${cnt.map(([t, n]) => `<li>${A.sprite(t)}<span>${n} × ${E.TYPES[t].name.toLowerCase()}</span></li>`).join('') || `<li>${L('Még nincs erőműve.', 'No plants yet.')}</li>`}</ul>${q.proj.length ? `<ul class="plist">${q.proj.map(E.project).map(x => `<li>${badgeOf(x)}<span>${x.name}</span></li>`).join('')}</ul>` : ''}<button class="btn main" data-close>${L('Bezárom', 'Close')}</button>`);
}
function rules() {
  const R = E.RULES;
  modal(`<h2>${L('Így játsszuk', 'How to play')}</h2>${picks()}<div class="rules">${L(`  <p>Egy ország áramellátásáért felelsz. Az győz, akinek a végén a legnagyobb a vagyona: <b>pénz + erőművek értéke − hitel + díjak</b>.</p>
  <h3>Egy kör menete</h3><ol><li><b>Hírek.</b> Kiderül, mennyi áramot kér az országod, milyen az idő nálad, mennyi az üzemanyag, és jön egy mindenkit érintő esemény.</li><li><b>Termelés.</b> Beállítod az atom-, gáz- és szénerőműveidet. Egy kör alatt csak a megadott határig módosíthatók. A nap, a szél és a víz magától termel.</li><li><b>Piac.</b> A többletedet eladhatod, a hiányodat megveheted a többiektől ${nf2(R.minTrade)} és ${nf2(R.maxTrade)} tallér között. Ami megmarad, azt külföld veszi meg ${nf2(R.exportPrice)} tallérért, ami hiányzik, abból legfeljebb ${R.importCap} MW-ot ad ${nf2(R.importPrice)} tallérért. Ha ez sem elég, <b>áramszünet</b> lesz, és minden hiányzó MW ${nf2(R.blackout)} tallérba kerül. A termelés lezárása után 15 másodperc jut a felkészülésre, de a piac hamarabb is nyit, ha mindenki megnyomta a „Kész vagyok” gombot. Nyitáskor a gépi játékosok ajánlatai rögtön látszanak, de 30 másodpercig csak az emberek köthetnek üzletet.</li><li><b>Építés.</b> Megkapod a polgárok áramszámláját, minden MW igény után 1 tallért. Fizeted az üzemanyagot, aztán építkezhetsz.</li></ol>
  <p>A méltányos ár segít az alkuban: a kínálatból, a hiányból és az áramszünet veszélyéből számoljuk. Ha ugyanazt az ajánlatot többen is vihetnétek, az idő lejártáig bárki jelentkezhet rá, aztán az igények arányában osztjuk el, tehát nem a gyorsabb ujj nyer. Ha mindenki jelentkezett, akinek kellhet, azonnal eldől. Ha többen is ugyanannyiért kínáltok áramot egy gépi játékosnak, arányosan vesz mindenkitől.</p>
  <h3>Áramtőzsde</h3><p>A kereskedés lezárása után lép be. Körönként változó, országonként 0–3 MW-nyi készlete van. Az import után is hiányzó áramot ${nf2(R.ex.ask)} tallérért adja, az akkumulátorba már nem férő többletet ${nf2(R.ex.bid)} tallérért veszi meg. Ha nem jut mindenkinek, arányosan osztja el. Egymással szinte mindig jobb árat érhettek el.</p>
  <h3>Döntések és árverések</h3><p>Minden harmadik körben döntési kártya jön: mindenki titokban választ, a termelés lezárása után derül ki, ki hogyan járt. A 2., 5., 8., 11. és 14. kör végén egyedi nagyberuházásra licitálhattok zárt borítékban. A legmagasabb licit viszi, és csak a győztes fizet.</p>
  <h3>Erőművek</h3>`, `  <p>You are in charge of a country's power supply. The winner is whoever has the greatest wealth at the end: <b>cash + value of plants − loans + awards</b>.</p>
  <h3>One round</h3><ol><li><b>News.</b> You find out how much power your country needs, what your weather is like and what fuel costs. An event affects everyone.</li><li><b>Production.</b> Set your nuclear, gas and coal plants. Each can only change by a limited amount per round. Sun, wind and water run by themselves.</li><li><b>Market.</b> Sell your surplus to the others, or buy what you are missing, for ${nf2(R.minTrade)} to ${nf2(R.maxTrade)} thalers. Whatever is left goes abroad at ${nf2(R.exportPrice)} thalers, and up to ${R.importCap} missing MW comes from abroad at ${nf2(R.importPrice)} thalers. If that is not enough, there is a <b>blackout</b>, and every missing MW costs ${nf2(R.blackout)} thalers. You get 15 seconds to prepare once production is locked in, but the market opens sooner if everyone presses “I'm ready”. When the market opens, computer players post their offers right away, but for 30 seconds only humans can make deals.</li><li><b>Building.</b> Your citizens pay 1 thaler for every MW they need. You pay for the fuel, and then you can build.</li></ol>
  <p>The fair price helps you bargain: it is worked out from supply, shortage and the risk of blackouts. If several of you could take the same offer, anyone can apply until time runs out, and it is then shared in proportion to what each asked for, so the fastest finger does not win. Once everyone who might need it has applied, it is settled at once. If several of you offer power to a computer player at the same price, it buys from all of you proportionally.</p>
  <h3>Power exchange</h3><p>It steps in once trading ends. Its stock changes every round, between 0 and 3 MW per country. It sells power you still need after imports at ${nf2(R.ex.ask)} thalers, and buys surplus that no longer fits in your batteries at ${nf2(R.ex.bid)} thalers. If there is not enough for everyone, it shares proportionally. You can almost always get a better price from each other.</p>
  <h3>Decisions and auctions</h3><p>Every third round brings a decision card: everyone chooses in secret, and the outcome is revealed once production is locked in. At the end of rounds 2, 5, 8, 11 and 14 you make sealed bids for a unique project. The highest bid wins, and only the winner pays.</p>
  <h3>Power plants</h3>`)}<div class="tblw"><table class="tbl"><thead><tr><th></th><th>MW</th><th>${L('Ár', 'Price')}</th><th>${L('Üzemanyag', 'Fuel')}</th><th>${L('Állítható', 'Adjustable')}</th><th>${L('Hely', 'Sites')}</th><th>${L('Értékvesztés', 'Value lost')}</th></tr></thead><tbody>${E.ORDER.map(t => { const T = E.TYPES[t]; return `<tr><th>${T.name}${T.land ? ` (${LAND[T.land]()})` : ''}</th><td>${t === 'therm' ? '15' : t === 'batt' ? L('20 tárolás', '20 storage') : `${T.thermal ? T.min : 0}–${T.max}`}</td><td>${T.cost}</td><td>${T.fuel ? T.fuel.map(nf2).join('–') : L('nincs', 'none')}</td><td>${T.ramp ? '±' + T.ramp : L('nem', 'no')}</td><td>${T.limit}</td><td>${nf(T.dep * 100)}%</td></tr>`; }).join('')}</tbody></table></div>${L(`
  <p>Minden országnak van adottsága: a hegyvidék víz-, a síkság nap-, a tengerpart szélenergiából kap körönként +10 MW-ot, bármilyen időben. Ez csak akkor jár, ha az országban működik legalább egy ilyen erőmű.</p>
  <p>Három erőmű tájegységhez kötött: geotermikust csak hegyvidéken, biomasszát csak síkságon, olajerőművet csak tengerparton építhettek. A geotermikus és a biomassza megújulónak számít.</p>
  <p>Ahogy fogynak a jó helyek, az azonos típusú erőművek egyre drágábbak. Egy új erőmű az alapára 70%-át éri, és körönként tovább veszít az értékéből, de 30% alá nem esik.</p>
  <h3>Díjak a játék végén</h3><p>Zöld nagydíj (legnagyobb megújuló arány), A piac királya (legtöbb adás-vétel), Önellátó ország (legkevesebb import és áramszünet), Energiamix-díj (legtöbbféle erőmű). Egy díj 6 körös játékban 20, 10 körösben 30, 15 körösben 40 tallér.</p>
  <h3>Négy út a győzelemhez</h3><ul><li><b>Zöld út:</b> olcsó megújulók és akkumulátor. Nincs üzemanyag, de az időjárás szeszélyes.</li><li><b>Atomhatalom:</b> hitelből korán atomerőmű. Lassan térül meg, viszont olcsón termel és őrzi az értékét. Hosszabb játékban jó.</li><li><b>Kereskedő:</b> gyorsan szabályozható gázerőművekkel akkor termelsz, amikor a többieknek hiányzik.</li><li><b>Olcsó rajt:</b> egy szénerőmű hamar pénzt hoz, amiből időben át kell állni másra, mert gyorsan veszít az értékéből.</li></ul>`, `
  <p>Every country has a natural advantage: +10 MW per round, in any weather, from hydro in the mountains, solar on the plains and wind on the coast. You only get it while at least one plant of that kind is running in your country.</p>
  <p>Three plants depend on the landscape: geothermal can only be built in the mountains, biomass on the plains and oil on the coast. Geothermal and biomass count as renewable.</p>
  <p>As the good sites run out, plants of the same type get more and more expensive. A new plant is worth 70% of its base price and loses value every round, but never drops below 30%.</p>
  <h3>Awards at the end</h3><p>Green Grand Prize (highest share of renewables), Market Champion (most trading), Self-Sufficient Nation (fewest imports and blackouts), Energy Mix Award (most types of plant). Each award is worth 20 thalers in a 6-round game, 30 in a 10-round game and 40 in a 15-round game.</p>
  <h3>Four ways to win</h3><ul><li><b>The green way:</b> cheap renewables and batteries. No fuel costs, but the weather is fickle.</li><li><b>Nuclear power:</b> borrow early for a nuclear plant. It pays back slowly, but runs cheaply and holds its value. Good in longer games.</li><li><b>The trader:</b> use flexible gas plants to produce when the others run short.</li><li><b>Cheap start:</b> a coal plant earns quickly, but you need to move on in time because it loses value fast.</li></ul>`)}</div>
  <button class="btn main" data-close>${L('Értem', 'Got it')}</button>`, 'tall rulesbox');
}

/* ---------- Animációk ---------- */
function pulse(root, p, q, color, n, far) {
  if (calm) return; const L = root.querySelector('.fxlayer'); if (!L || document.hidden) return; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2 - (far ? 60 : 44), g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = `<path d="M${p[0]} ${p[1]}Q${mx} ${my} ${q[0]} ${q[1]}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" class="arc" pathLength="100"/>`; L.appendChild(g);
  const path = g.firstChild, len = path.getTotalLength(), dots = [...Array(n)].map(() => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'path'); c.setAttribute('d', A.spark); c.setAttribute('fill', color); c.setAttribute('stroke', A.INK); c.setAttribute('stroke-width', '3'); c.setAttribute('opacity', '0'); g.appendChild(c); return c; }), t0 = performance.now();
  const fr = t => { let live = false; dots.forEach((c, i) => { const k = (t - t0 - i * 170) / 1100; if (k < 0) { live = true; return; } if (k > 1) { c.setAttribute('opacity', '0'); return; } live = true; const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k), pt = path.getPointAtLength(len * e); c.setAttribute('opacity', '1'); c.setAttribute('transform', `translate(${pt.x} ${pt.y})`); }); if (live && g.isConnected) requestAnimationFrame(fr); else { g.classList.add('gone'); setTimeout(() => g.remove(), 400); } };
  requestAnimationFrame(fr); setTimeout(() => g.remove(), 5000);
}
function popup(c, text, bad, dy) { const el = $(`#board [data-live="${c}"] .pop`); if (!el) return; const [x, y] = A.cityPos(c); el.innerHTML = `<text class="gain ${bad ? 'neg' : ''}" x="${x}" y="${y - 30 + (dy || 0)}" text-anchor="middle">${text}</text>`; setTimeout(() => { el.innerHTML = ''; }, 2600); }
function emote(m) { const q = G() && G().pl.find(x => x.pid === m.pid); if (!q || !['👍', '👎', '😂', '😱', '🤝', '⚡'].includes(m.e)) return; const el = $(`#board [data-live="${q.c}"] .pop`), [x, y] = A.cityPos(q.c); snd.play('pop'); el.innerHTML = `<text class="emoji" x="${x}" y="${y - 20}" text-anchor="middle">${m.e}</text>`; setTimeout(() => { el.innerHTML = ''; }, 2600); }
function confetti() {
  if (calm || D.mode === 'modern') return; const c = document.createElement('canvas'); c.id = 'confetti'; document.body.appendChild(c); const x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, col = Object.values(U.COLORS), P = [...Array(150)].map(() => ({ x: Math.random() * W, y: -Math.random() * H * 0.7, v: 2 + Math.random() * 3, a: Math.random() * 6, s: 5 + Math.random() * 7, c: col[Math.random() * 6 | 0] })); const t0 = performance.now();
  (function f(t) { x.clearRect(0, 0, W, H); for (const p of P) { p.y += p.v; p.a += 0.08; x.save(); x.translate(p.x + Math.sin(p.a) * 14, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); } if (t - t0 < 6500) requestAnimationFrame(f); else c.remove(); })(t0);
}

/* ---------- Események kezelése ---------- */
const setLang = l => { if (l !== I.lang) redraw('lang', () => { I.set(l); statics(); }); };
const setLook = m => { if (m !== D.mode) redraw('design', () => { D.set(m); U.store.set('design', m); }); };
function redraw(par, change) { // nyelv vagy megjelenés váltása: minden képernyő újrarajzolódik, a beírt szövegek maradnak
  const typed = $('#nm') && $('#nm').value, code = $('#code') && $('#code').value, rulesOpen = $('#modal').classList.contains('rulesbox'); change(); document.querySelectorAll('.icons, #panel, #strip, #mine, #lob, #aved').forEach(e => { e._h = null; });
  if (params.has(par)) { params.delete(par); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '')); }
  $('#home .stage')._d = 0; $('#board').innerHTML = A.mapSvg(S && S.game ? S.game.map : 6); $('#bar')._h = null;
  if (S) render(); else if (screen === 'avatar') avatar(); else { home(); if (typed) $('#nm').value = typed; if (code) $('#code').value = code; }
  if (rulesOpen) rules();
}
function statics() { // a sablon állandó szövegei
  document.documentElement.lang = I.lang; document.title = L('Feszültség – energiapiaci társasjáték', 'High Voltage – an energy market board game');
  $('#home h1').innerHTML = letters(); $('#home h1').setAttribute('aria-label', title()); $('#home .tagline').textContent = L('Építs erőműveket, tartsd fényben az országodat, és add el a szomszédaidnak, ami megmarad.', 'Build power plants, keep your country lit, and sell what is left to your neighbours.'); $('#net').textContent = L('Megszakadt a kapcsolat, újrapróbálom…', 'Connection lost, trying again…');
}
const DO = {
  lang: b => setLang(b.dataset.l), look: b => setLook(b.dataset.m),
  avatar: () => { myName(); ui.code = $('#code').value; avatar(); }, avok: () => { home(); if (ui.code) $('#code').value = ui.code; }, avrnd: () => setAv(V.random()), av: b => setAv({ ...myAvatar(), [b.dataset.k]: +b.dataset.v }),
  help: rules, sound: () => { snd.toggle('sound'); refreshIcons(); }, music: () => { snd.toggle('music'); refreshIcons(); },
  solo: () => begin({ mode: 'solo', host: true }), host: () => begin({ mode: 'online', host: true, code: U.newCode() }),
  join: () => { const code = ($('#code').value || params.get('szoba') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 6) return toast(L('A szobakód hat betűből és számból áll.', 'A room code is six letters and numbers.'), true); const prev = U.store.get('room.' + code); begin({ mode: 'online', code, prev }); U.store.set('room.' + code, S.pid); },
  resume: () => { const sv = U.store.get('save'); if (!sv) return home(); begin({ mode: sv.doc.mode, code: sv.doc.code, host: true, doc: sv.doc, pid: sv.pid, name: sv.name }); },
  leave, quit: () => modal(`<h2>${L('Kilépsz a játékból?', 'Leave the game?')}</h2><p>${S.isHost ? L('Az állást ezen az eszközön elmentettük, a kezdőképernyőről folytathatod.', 'Your game is saved on this device, and you can continue it from the start screen.') : L('A helyedet gépi játékos veszi át. Ugyanezzel a kóddal és névvel visszatérhetsz.', 'A computer player takes your seat. You can come back with the same code and name.')}</p><div class="cr"><button class="btn" data-close>${L('Maradok', 'Stay')}</button><button class="btn main" data-do="leave">${L('Kilépek', 'Leave')}</button></div>`),
  share: async () => { const u = inviteUrl(); try { if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ title: L('Feszültség', 'High Voltage'), text: L(`Gyere játszani! A szoba kódja: ${S.code}`, `Come and play! Room code: ${S.code}`), url: u }); await navigator.clipboard.writeText(u); toast(L('A meghívó linket a vágólapra másoltam.', 'Invite link copied to the clipboard.')); } catch (e) { if (e.name !== 'AbortError') modal(`<h2>${L('Meghívó link', 'Invite link')}</h2><p class="url">${esc(u)}</p><button class="btn main" data-close>${L('Bezárom', 'Close')}</button>`); } },
  seat: b => S.do({ a: 'seat', c: b.dataset.c }), rounds: b => S.do({ a: 'cfg', rounds: +b.dataset.r }), map: b => S.do({ a: 'cfg', map: +b.dataset.m }), fill: () => S.do({ a: 'fill' }), pick: () => { snd.play('ready'); S.do({ a: 'pick' }); }, unpick: () => S.do({ a: 'pick', on: false }),
  start: b => {
    const w = S.mode === 'online' ? Object.values(S.doc.seats).filter(s => s.pid && s.pid !== S.pid && !s.ok).map(s => esc(s.name)) : [];
    if (w.length && !b.dataset.force) return modal(`<h2>${L('Még nem mindenki választott', 'Not everyone has chosen yet')}</h2><p>${L(`Még válogat: ${w.join(', ')}. Ha most indítod, azzal az országgal játszik, amelyiken éppen áll.`, `Still choosing: ${w.join(', ')}. If you start now, they play with the country they are on.`)}</p><div class="cr"><button class="btn main" data-close>${L('Megvárom', 'Wait')}</button><button class="btn" data-do="start" data-force="1">${L('Indítom így is', 'Start anyway')}</button></div>`);
    closeModal(); snd.play('round'); S.do({ a: 'start' });
  }, again: () => S.do({ a: 'again' }),
  country: b => countrySheet(b.dataset.c), emo: b => S.fx(b.dataset.e),
  buy: b => { if (!S.do({ a: 'buy', t: b.dataset.t })) snd.play('b_' + b.dataset.t); }, undo: b => { S.do({ a: 'undo', t: b.dataset.t }); }, loan: b => { if (!S.do({ a: 'loan', n: +b.dataset.n })) snd.play(+b.dataset.n > 0 ? 'coin' : 'loan'); },
  go: () => { snd.play('ready'); S.do({ a: 'go' }); },
  ready: () => { snd.play('ready'); S.do({ a: 'ready' }); }, unready: () => S.do({ a: 'ready', on: false }),
  choose: b => { S.do({ a: 'choose', k: +b.dataset.k }); snd.play('card'); if ($('#modal').classList.contains('news')) closeModal(); }, bid: () => { snd.play('ready'); S.do({ a: 'bid', b: ui.bid }); }, pass: () => S.do({ a: 'bid', b: 0 }),
  commit: () => { const ev = E.eventOf(G()); if (ev && ev.opt && me().choice === null) return toast(L('Előbb dönts a kártyáról!', 'Decide about the card first!'), true); snd.play('ready'); commit(); }, step: b => { const id = +b.dataset.id; setLevel(id, (ui.levels[id] ?? 0) + +b.dataset.n); snd.play('tick'); },
  suggest: () => { const m = E.suggest(G(), me().i); for (const id in m) setLevel(+id, m[id]); }, offer: () => { if (!S.do({ a: 'offer', q: ui.q, price: ui.price })) snd.play('card'); }, cancel: () => S.do({ a: 'cancel' }),
  unclaim: b => S.do({ a: 'unclaim', id: +b.dataset.id }), take: b => S.do({ a: 'take', id: +b.dataset.id, q: ui.tq }), pickoffer: b => { ui.sel = +b.dataset.id; render(); }, bestoffer: () => { ui.sel = null; render(); },
};
function commit() { const m = {}; for (const x of E.active(me())) if (E.TYPES[x.t].thermal) m[x.id] = ui.levels[x.id] ?? x.lvl; S.do({ a: 'commit', m }); }
function refreshIcons() { document.querySelectorAll('.icons').forEach(el => { el._h = null; if (el.closest('#bar')) return; set(el, topIcons()); }); $('#bar')._h = null; if (S) render(); }
document.addEventListener('click', e => {
  if (e.target.id === 'modal' && !e.target.classList.contains('news')) return closeModal();
  const x = e.target.closest('[data-close]'); if (x) { snd.play('click'); return closeModal(); }
  const b = e.target.closest('[data-do]'); if (b && !b.disabled) { const k = b.dataset.do; if (!['ready', 'commit', 'buy', 'step', 'loan', 'emo'].includes(k)) snd.play('click'); if (k === 'leave') closeModal(); return DO[k](b); }
  const t = e.target.closest('#board .tile'); if (t) countrySheet(t.dataset.c);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); if (e.key === 'Enter' && e.target.id === 'code') DO.join(); if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('#board .tile')) { e.preventDefault(); countrySheet(e.target.closest('.tile').dataset.c); } if (e.key === 'Tab' && $('#modal').classList.contains('open')) { const f = [...$('#modal').querySelectorAll('button')]; if (f.length && (!$('#modal').contains(document.activeElement) || (!e.shiftKey && document.activeElement === f[f.length - 1]))) { e.preventDefault(); f[0].focus(); } } });
document.addEventListener('input', e => {
  const t = e.target; if (t.dataset.lvl) { setLevel(+t.dataset.lvl, +t.value); snd.play('tick'); }
  else if (t.id === 'rt') { ui.tq = +t.value; $('#ot').textContent = ui.tq + ' MW'; const o = G().offers.find(x => x.id === +t.dataset.id); if (o) set($('#pv'), preview(G(), me(), o, ui.tq)); } else if (t.id === 'rb') { ui.bid = +t.value; $('#ob').textContent = ui.bid; } else if (t.id === 'rq') { ui.q = +t.value; $('#oq').textContent = ui.q + ' MW'; } else if (t.id === 'rp') { ui.price = +t.value; $('#op').textContent = nf2(ui.price) + '/MW'; }
});
document.addEventListener('change', e => { const t = e.target; if (t.dataset.bot) S.do({ a: 'bot', c: t.dataset.bot, level: t.value }); else if (t.id === 'timer') S.do({ a: 'cfg', timer: +t.value }); });
document.addEventListener('pointerdown', e => { if (e.target.type === 'range') ui.drag = true; });
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { if (ui.drag) { ui.drag = false; if (S && S.game) render(); } }));
function holdBar() { // felkészülés, majd a gépek türelmi ideje a piacon
  if (S && S.game) for (const e of document.querySelectorAll('#panel [data-left]')) { const o = S.game.offers.find(x => x.id === +e.dataset.left), n = o ? Math.ceil(S.claimMs(o) / 1000) : 0, t = L(`${n} mp múlva`, `${n} s`); if (e.textContent !== t) e.textContent = t; }
  const pr = $('#prep'); if (pr && S && S.game) { const n = Math.max(1, Math.ceil(S.prepMs() / 1000)); if (set(pr, `<b>${n}</b><p>${L(`Készülj a kereskedésre! A piac ${n} másodperc múlva nyit. Az ajánlatodat már beállíthatod.`, `Get ready to trade! The market opens in ${n} ${n === 1 ? 'second' : 'seconds'}. You can already set up your offer.`)}</p>`) && n <= 5) snd.play('tick'); ui.prep = true; } else if (ui.prep) { ui.prep = false; snd.play('round'); }
  const el = $('#hold'); if (!el || !S || !S.game) return; const ms = S.holdMs(), s = Math.ceil(ms / 1000), on = s > 0;
  if (set(el, on ? `<p>${L('Most ti jöttök: a gépek ajánlatai már látszanak, de ők még várnak.', 'Your turn first: the computer offers are up, but they are still waiting.')} <b></b></p><i><u></u></i>` : `<p>${L('A gépi játékosok is alkudoznak.', 'The computer players are trading too.')}</p>`)) { el.className = on ? 'on' : ''; if (!on && ui.held) snd.play('round'); }
  ui.held = on; if (on) { el.querySelector('b').textContent = L(`${s} mp`, `${s} s`); el.querySelector('u').style.width = Math.min(100, ms / 300) + '%'; }
}
setInterval(holdBar, 250);
setInterval(() => { // visszaszámláló
  const c = $('#clock'); if (!c || !S || !S.game) return; const l = S.leftMs(); if (l == null || S.game.phase === 'end') { if (c.textContent) c.textContent = ''; ui.auto = null; return; }
  const s = Math.ceil(l / 1000), txt = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (c.textContent !== txt) { c.textContent = txt; c.className = s <= 10 ? 'low' : ''; const p = me(); if (s <= 10 && s > 0 && p && !p.ready && s % 2 === 0) snd.play('warn'); }
  const p = me(), k = S.game.phase + S.game.round; if (l < 900 && p && !p.ready && ui.auto !== k) { ui.auto = k; closeModal(); if (S.game.phase === 'dispatch') commit(); else S.do({ a: 'ready' }); }
}, 200);
window.addEventListener('beforeunload', () => { if (S && S.mode === 'online' && S.ch) S.ch.send({ t: 'bye', pid: S.pid }); });
window.Feszultseg = { get session() { return S; }, ui: () => ui };
statics(); home();
})();
