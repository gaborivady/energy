/* Feszültség – játékmotor. Nem függ a böngészőtől, ezért Node alatt is szimulálható. */
(function (root) {
'use strict';

/* ---------- Beállítható értékek ---------- */
const TYPES = {
  atom:  { name: 'Atomerőmű',    min: 20, max: 100, start: 80, ramp: 20, cost: 350, fuel: [0.15, 0.25], esc: 0.05, limit: 3, dep: 0.010, thermal: true },
  gas:   { name: 'Gázerőmű',     min: 10, max: 50,  start: 40, ramp: 25, cost: 100, fuel: [0.18, 0.36], esc: 0.08, limit: 4, dep: 0.030, thermal: true },
  coal:  { name: 'Szénerőmű',    min: 10, max: 60,  start: 48, ramp: 15, cost: 82,  fuel: [0.22, 0.40], esc: 0.08, limit: 3, dep: 0.05, thermal: true },
  // tájegységhez kötött erőművek: csak az ilyen földrajzú országok építhetik
  therm: { name: 'Geotermikus erőmű', land: 'mountain', min: 15, max: 15, avg: 1, cost: 70, esc: 0.35, limit: 3, dep: 0.03 },
  bio:   { name: 'Biomassza-erőmű', land: 'plain', min: 10, max: 30, start: 25, ramp: 10, cost: 80, fuel: [0.15, 0.25], esc: 0.30, limit: 3, dep: 0.03, thermal: true, green: true },
  oil:   { name: 'Olajerőmű', land: 'coast', min: 0, max: 40, start: 20, ramp: 40, cost: 45, fuel: [0.30, 0.50], esc: 0.05, limit: 3, dep: 0.03, thermal: true },
  sun:   { name: 'Naperőmű',     min: 2,  max: 10,  avg: 0.55, cost: 20,  esc: 0.12, limit: 8, dep: 0.020 },
  wind:  { name: 'Szélerőmű',    min: 2,  max: 20,  avg: 0.60, cost: 45,  esc: 0.20, limit: 5,  dep: 0.020 },
  hydro: { name: 'Vízerőmű',     min: 5,  max: 30,  avg: 0.70, cost: 92,  esc: 0.35, limit: 3,  dep: 0.010 },
  batt:  { name: 'Akkumulátor',  min: 0,  max: 20,  cost: 40,  esc: 0.15, limit: 4,  dep: 0.040 },
};
const ORDER = ['therm', 'bio', 'oil', 'atom', 'gas', 'coal', 'hydro', 'wind', 'sun', 'batt'];
const THERMAL = ['atom', 'gas', 'coal', 'bio', 'oil'];
const RENEW = ['sun', 'wind', 'hydro'];

const COUNTRIES = [
  { id: 'sziklavar', name: 'Sziklavár',     land: 'mountain', bonus: 'hydro', disc: { atom: 0.94 }, perk: 'Az atomerőmű itt 6%-kal olcsóbb.' },
  { id: 'fenyves',   name: 'Fenyvesföld',   land: 'mountain', bonus: 'hydro', disc: { batt: 0.7 },  perk: 'Az akkumulátor itt 30%-kal olcsóbb.' },
  { id: 'ronasag',   name: 'Rónaság',       land: 'plain',    bonus: 'sun',   disc: { gas: 0.9 },   perk: 'A gázerőmű itt 10%-kal olcsóbb.' },
  { id: 'napfold',   name: 'Napraforgónia', land: 'plain',    bonus: 'sun',   disc: { sun: 0.9 },   perk: 'A naperőmű itt 10%-kal olcsóbb.' },
  { id: 'szelfok',   name: 'Szélfok',       land: 'coast',    bonus: 'wind',  disc: { wind: 0.9 },  perk: 'A szélerőmű itt 10%-kal olcsóbb.' },
  { id: 'kagylopart',name: 'Kagylópart',    land: 'coast',    bonus: 'wind',  disc: { coal: 0.9 },  perk: 'A szénerőmű itt 10%-kal olcsóbb.' },
  // a kilencországos térkép harmadik sora
  { id: 'jegorom',   name: 'Jégorom',       land: 'mountain', bonus: 'hydro', disc: { hydro: 0.95 }, perk: 'A vízerőmű itt 5%-kal olcsóbb.' },
  { id: 'kalaszfold',name: 'Kalászföld',    land: 'plain',    bonus: 'sun',   disc: { bio: 0.85 },  perk: 'A biomassza-erőmű itt 15%-kal olcsóbb.' },
  { id: 'kodrev',    name: 'Ködrév',        land: 'coast',    bonus: 'wind',  disc: { oil: 0.85 },  perk: 'Az olajerőmű itt 15%-kal olcsóbb.' },
];
const RULES = {
  startCash: 250, startDemand: 80, bonusMW: 10,
  tariff: 1, importPrice: 1, exportPrice: 0.2, minTrade: 0.5, maxTrade: 1.5,
  importCap: 10, blackout: 1.5, // külföldről legfeljebb ennyi MW jöhet; ami azon felül hiányzik, MW-onként ennyibe kerül
  minBid: 20,
  ex: { ask: 1.3, bid: 0.35, deck: [0, 1, 2, 3] }, // áramtőzsde: eladási és vételi ára, napi készlete országonként MW-ban
  loan: 100, maxLoans: 3, interest: 7,
  rounds: { gyors: 6, klasszikus: 10, maraton: 15 },
  award: { 6: 20, 10: 30, 15: 40 },
};
const DEMAND_DECK = [-20, -10, -5, 0, 5, 10, 15, 20, 25, 30];
/* Egyedi nagyberuházások: minden harmadik körben árverés, zárt borítékos licittel. worth = állandó értéke a vagyonban */
const PROJECTS = [
  { id: 'fuzio',   icon: 'atom',  name: 'Fúziós kísérleti erőmű', text: 'Minden körben 25 MW, üzemanyag nélkül.', mw: 25, worth: 60 },
  { id: 'geo',     icon: 'wind',  name: 'Árapály-erőmű', text: 'Minden körben 15 MW megújuló energia, bármilyen időben.', mw: 15, green: true, worth: 45 },
  { id: 'tarozo',  icon: 'drop',  name: 'Hegyi víztározó', text: '60 MW többletet tud eltenni a hiányos körökre.', store: 60, worth: 40 },
  { id: 'kabel',   icon: 'plug',  name: 'Tenger alatti kábel', text: 'Külföldről 40 MW-tal több jöhet hozzád, és a többletedért 0,25 tallérral többet fizetnek.', cap: 40, exp: 0.25, worth: 40 },
  { id: 'kutato',  icon: 'crane', name: 'Kutatóközpont', text: 'Minden új erőmű 15%-kal olcsóbb neked.', build: 0.85, worth: 40 },
  { id: 'halozat', icon: 'batt',  name: 'Okoshálózat', text: 'Az üzemanyagod 40%-kal olcsóbb.', fuel: 0.6, worth: 40 },
];
const NEWVAL = 0.7; // az új erőmű ennyit ér az alapárához képest
const DEMAND_AVG = DEMAND_DECK.reduce((a, b) => a + b, 0) / DEMAND_DECK.length;
const WEATHER = {
  sun:   [0.2, 0.3, 0.4, 0.5, 0.5, 0.6, 0.7, 0.8, 0.9],
  wind:  [0.1, 0.3, 0.5, 0.6, 0.6, 0.7, 0.8, 0.9, 1.0],
  hydro: [0.4, 0.5, 0.6, 0.7, 0.7, 0.7, 0.8, 0.9, 1.0],
};

/* Minden esemény egy körig hat, kivéve ahol a szöveg mást mond. */
const EVENTS = [
  { id: 'kanikula',  icon: 'sun',   name: 'Kánikula',               text: 'Mindenhol bekapcsolják a klímát. Az igény 8 MW-tal nő, de a nap is erősebben süt.', d: 8, w: { sun: 0.2 } },
  { id: 'fagy',      icon: 'snow',  name: 'Farkasordító hideg',     text: 'Mindenki fűt. Az igény 10 MW-tal nő.', d: 10 },
  { id: 'vihar',     icon: 'wind',  name: 'Őszi szélvihar',         text: 'A turbinák pörögnek, a napelemekre felhő borul.', w: { wind: 0.3, sun: -0.2 } },
  { id: 'szelcsend', icon: 'wind',  name: 'Szélcsend',              text: 'Egy falevél sem rezdül. A szélerőművek alig termelnek.', w: { wind: -0.3 } },
  { id: 'aszaly',    icon: 'drop',  name: 'Aszály',                 text: 'Alacsony a folyók vízállása, a vízerőművek kevesebbet adnak.', w: { hydro: -0.2 } },
  { id: 'esozes',    icon: 'drop',  name: 'Bőséges esőzés',         text: 'Tele vannak a víztározók.', w: { hydro: 0.2, sun: -0.1 } },
  { id: 'napcsucs',  icon: 'sun',   name: 'Napfényrekord',          text: 'Felhőtlen ég az egész kontinensen.', w: { sun: 0.3 } },
  { id: 'vezetek',   icon: 'gas',   name: 'Gázvezeték-karbantartás',text: 'Kevesebb gáz érkezik, ezért megdrágul.', f: { gas: 0.1 } },
  { id: 'tanker',    icon: 'gas',   name: 'Megérkezett a gáztanker',text: 'Bőséges a kínálat, a gáz olcsóbb.', f: { gas: -0.1 } },
  { id: 'sztrajk',   icon: 'coal',  name: 'Bányászsztrájk',         text: 'Fogy a készlet, a szén megdrágul.', f: { coal: 0.1 } },
  { id: 'szenvonat', icon: 'coal',  name: 'Teli szénvonatok',       text: 'Túlkínálat van szénből, olcsóbb lett.', f: { coal: -0.1 } },
  { id: 'karbon',    icon: 'leaf',  name: 'Karbonadó',              text: 'A szén, a gáz és az olaj 0,05-dal drágul.', f: { coal: 0.05, gas: 0.05, oil: 0.05 } },
  { id: 'futoelem',  icon: 'atom',  name: 'Új fűtőelemek',          text: 'Az atomerőművek üzemanyaga 0,05-dal olcsóbb.', f: { atom: -0.05 } },
  { id: 'zoldpalyazat', icon: 'leaf', name: 'Zöld pályázat',        text: 'A kör végén minden megújuló erőmű 20%-kal olcsóbban épül.', b: { sun: 0.8, wind: 0.8, hydro: 0.8, therm: 0.8, bio: 0.8 } },
  { id: 'akkuvasar', icon: 'batt',  name: 'Akkumulátorvásár',       text: 'A kör végén az akkumulátor 40%-kal olcsóbb.', b: { batt: 0.6 } },
  { id: 'epitoipar', icon: 'crane', name: 'Ráérnek a daruk',        text: 'A kör végén minden új erőmű 10%-kal olcsóbb.', b: { atom: 0.9, gas: 0.9, coal: 0.9, sun: 0.9, wind: 0.9, hydro: 0.9, batt: 0.9, therm: 0.9, bio: 0.9, oil: 0.9 } },
  { id: 'hatar',     icon: 'plug',  name: 'Szűk a határkeresztező',  text: 'A külföldi áram ebben a körben 1,2 tallér. Ráadásul legfeljebb 5 MW fér át országonként.', imp: 1.2, cap: 5 },
  { id: 'exportlaz', icon: 'plug',  name: 'Exportláz',              text: 'Külföld 0,45 tallért fizet a többletért 0,2 helyett.', exp: 0.45 },
  { id: 'dugulas',   icon: 'plug',  name: 'Dugó a vezetékeken',     text: 'Külföld most csak 0,05 tallért fizet a többletért.', exp: 0.05 },
  { id: 'donto',     icon: 'ball',  name: 'Világbajnoki döntő',     text: 'Mindenki a tévé előtt ül. Az igény 6 MW-tal nő.', d: 6 },
  { id: 'sporolas',  icon: 'leaf',  name: 'Takarékossági hét',      text: 'Lekapcsolják a felesleges lámpákat. Az igény 6 MW-tal csökken.', d: -6 },
  { id: 'villanyauto', icon: 'car', name: 'Villanyautó-láz',        text: 'Az igény minden országban tartósan 5 MW-tal nő.', perm: 5 },
  { id: 'mokus',     icon: 'paw',   name: 'Mókus a trafóházban',    text: 'Rövidzárlat! Egy véletlenül kiválasztott országban 8 MW kiesik a termelésből.', squirrel: 8 },
  { id: 'golya',     icon: 'paw',   name: 'Gólyafészek a vezetéken',text: 'A természetvédők az utolsó helyen álló országot 15 tallérral támogatják.', stork: 15 },
  { id: 'nyiltnap',  icon: 'crane', name: 'Nyílt nap az erőművekben',text: 'Mindenki 2 tallért kap minden különböző erőműtípusa után.', openday: 2 },
  { id: 'kamat',     icon: 'coin',  name: 'Kamatstop',              text: 'Ebben a körben nem kell kamatot fizetni.', nointerest: true },
  /* Döntési kártyák (minden harmadik körben): mindenki titokban választ, a termelés lezárása után derül ki az eredmény */
  { id: 'd_vihar',  icon: 'wind', name: 'Viharriadó', text: 'Óriási vihar közeledik. 50% az esélye, hogy lecsap a kontinensre.', opt: ['Megerősítem a vezetékeket (10 tallér)', 'Kockáztatok: ha lecsap, 20 MW kiesik'] },
  { id: 'd_hacker', icon: 'plug', name: 'Hackertámadás', text: 'Ismeretlenek a vezérlőközpontokat támadják. 50% az esélye, hogy bejutnak.', opt: ['Védelmet veszek (10 tallér)', 'Kockáztatok: ha bejutnak, 25 tallér a kár'] },
  { id: 'd_kozos',  icon: 'crane', name: 'Közös vezeték', text: 'Együtt új vezetéket építhettek. Csak akkor készül el, ha legalább az országok kétharmada beszáll.', opt: ['Beszállok 15 tallérral: ha elkészül, 40-et kapok', 'Kimaradok'] },
  { id: 'd_kutat',  icon: 'atom', name: 'Merész kísérlet', text: 'A tudósaid pénzt kérnek egy kísérletre. Országonként külön dől el, 50% az esélye a sikernek.', opt: ['Kifizetem a 20 tallért: siker esetén 45-öt kapok', 'Nem kockáztatok'] },
  { id: 'd_kincs',  icon: 'coin', name: 'Elsüllyedt aranyhajó', text: '60 tallérnyi kincs vár a tengerfenéken. Akik elindulnak érte, egyenlően osztoznak rajta.', opt: ['Elindulok érte (15 tallér)', 'Itthon maradok'] },
  { id: 'd_karban', icon: 'crane', name: 'Kopott alkatrészek', text: 'Karbantartásra van szükség. Ha elhalasztod, országonként külön 1/3 az esélye a leállásnak.', opt: ['Megjavíttatom: most 8 MW kiesik', 'Halasztom: ha leáll, 30 MW esik ki'] },
  { id: 'd_zold',   icon: 'leaf', name: 'Klímaegyezmény', text: 'Minden aláíró után minden ország 4 tallért kap, az is, aki nem írja alá.', opt: ['Aláírom (10 tallér)', 'Nem írom alá'] },
];

/* ---------- Segédek ---------- */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const r2 = x => Math.round(x * 100) / 100;
function rnd(s) { // mulberry32, az állapot a játékállásban van
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = s.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function shuffle(s, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function draw(s, holder, key, src) { if (!holder[key] || !holder[key].length) holder[key] = shuffle(s, src); return holder[key].pop(); }
const onMap = n => COUNTRIES.slice(0, n === 9 ? 9 : 6); // a választott térkép országai
const country = id => COUNTRIES.find(c => c.id === id);
const canBuild = (p, t) => !TYPES[t].land || TYPES[t].land === country(p.c).land;
const count = (p, t) => p.plants.reduce((n, x) => n + (x.t === t ? 1 : 0), 0);
const active = p => p.plants.filter(x => !x.isNew);
const eventOf = s => EVENTS.find(e => e.id === s.event) || null;

/* ---------- Új játék ---------- */
function create({ players, rounds, seed, timer, map }) {
  const s = {
    v: 4, map: map === 9 ? 9 : 6, rng: (seed || Math.floor(Math.random() * 2 ** 31)) | 0, rounds, timer: timer || 0,
    phase: 'setup', round: 0, event: null, seen: [], eventDeck: [], eventTarget: null,
    base: { atom: 0.2, gas: 0.27, coal: 0.31, bio: 0.2, oil: 0.4 }, fuel: { atom: 0.2, gas: 0.27, coal: 0.31, bio: 0.2, oil: 0.4 },
    imp: RULES.importPrice, exp: RULES.exportPrice,
    offers: [], oid: 1, xid: 1, tick: 0, trades: [], pl: [], nxt: null, awards: null, dDeck: [], lots: [], lot: null, sale: null, reveal: null,
  };
  s.pl = players.map((q, i) => ({
    i, pid: q.pid || null, name: q.name, bot: q.bot || null, c: q.c, color: q.color, av: q.av || null,
    cash: RULES.startCash, loans: 0, plants: [], baseDemand: RULES.startDemand, demand: RULES.startDemand, dd: 0,
    w: { sun: 0.5, wind: 0.6, hydro: 0.7 }, lost: 0, charge: 0, ready: false, away: false,
    pos: 0, ownSupply: 0, report: null, hist: [], decks: {}, proj: [], choice: null, bid: 0, dark: 0,
    st: { renew: 0, gen: 0, traded: 0, imported: 0, exported: 0 },
  }));
  s.nxt = drawNext(s);
  return s;
}

function drawNext(s) {
  const n = { pl: [], fuel: {} };
  for (const t of THERMAL) {
    const [lo, hi] = TYPES[t].fuel, step = (Math.floor(rnd(s) * 3) - 1) * 0.05;
    n.fuel[t] = r2(clamp(s.base[t] + step, lo, hi));
  }
  for (const p of s.pl) {
    n.pl.push({
      dd: draw(s, p.decks, 'd', DEMAND_DECK),
      w: { sun: draw(s, p.decks, 'sun', WEATHER.sun), wind: draw(s, p.decks, 'wind', WEATHER.wind), hydro: draw(s, p.decks, 'hydro', WEATHER.hydro) },
    });
  }
  if (!s.eventDeck.length) s.eventDeck = shuffle(s, EVENTS.filter(e => !e.opt).map(e => e.id));
  if (!s.dDeck.length) s.dDeck = shuffle(s, EVENTS.filter(e => e.opt).map(e => e.id));
  n.event = (s.round + 1) % 3 === 0 ? s.dDeck.pop() : s.eventDeck.pop();
  return n;
}
/* Amit a játékos előre láthat: irány, nem pontos szám. */
function forecast(s, i) {
  const n = s.nxt && s.nxt.pl[i]; if (!n) return null;
  const lv = (x, a, b) => x < a ? 0 : x > b ? 2 : 1;
  return { d: n.dd < 0 ? 0 : n.dd === 0 ? 1 : n.dd < 10 ? 2 : 3, sun: lv(n.w.sun, 0.4, 0.6), wind: lv(n.w.wind, 0.5, 0.7), hydro: lv(n.w.hydro, 0.6, 0.7),
    fuel: Object.fromEntries(THERMAL.map(t => [t, Math.sign(r2(s.nxt.fuel[t] - s.base[t]))])) };
}

/* ---------- Termelés ---------- */
function renewOutput(s, p, t) {
  const n = active(p).filter(x => x.t === t).length;
  return Math.round(n * TYPES[t].max * p.w[t]);
}
const project = id => PROJECTS.find(x => x.id === id);
const perk = (p, k, f) => p.proj.reduce((a, id) => { const x = project(id); return a + (x[k] && (!f || f(x)) ? x[k] : 0); }, 0);
const mult = (p, k) => p.proj.reduce((a, id) => a * (project(id)[k] || 1), 1);
const impCap = (s, p) => ((eventOf(s) || {}).cap || RULES.importCap) + perk(p, 'cap');
const expPrice = (s, p) => r2(s.exp + perk(p, 'exp'));
const fuelPrice = (s, p, t) => s.fuel[t] * mult(p, 'fuel');
/* Az országos adottság (+10 MW) csak akkor él, ha már működik legalább egy hozzá illő erőmű */
const bonusOn = (p, withNew) => (withNew ? p.plants : active(p)).some(x => x.t === country(p.c).bonus);
function breakdown(s, p) {
  const o = { atom: 0, gas: 0, coal: 0, bio: 0, oil: 0, therm: active(p).filter(x => x.t === 'therm').length * TYPES.therm.max, sun: renewOutput(s, p, 'sun'), wind: renewOutput(s, p, 'wind'), hydro: renewOutput(s, p, 'hydro') };
  for (const x of active(p)) if (TYPES[x.t].thermal) o[x.t] += x.lvl;
  o.bonus = bonusOn(p) ? RULES.bonusMW : 0; o.lost = p.lost; o.geo = perk(p, 'mw', x => x.green); o.fuzio = perk(p, 'mw', x => !x.green);
  return o;
}
function supply(s, p) { const o = breakdown(s, p); return Math.max(0, o.atom + o.gas + o.coal + o.bio + o.oil + o.therm + o.sun + o.wind + o.hydro + o.bonus + o.geo + o.fuzio - o.lost); }
function fuelCost(s, p) { return r2(active(p).reduce((a, x) => a + (TYPES[x.t].thermal ? x.lvl * fuelPrice(s, p, x.t) : 0), 0)); }
const battCap = p => active(p).filter(x => x.t === 'batt').length * TYPES.batt.max + perk(p, 'store');
function range(x) { const T = TYPES[x.t]; return [Math.max(T.min, x.base - T.ramp), Math.min(T.max, x.base + T.ramp)]; }

/* ---------- Érték ---------- */
function plantValue(x) { const T = TYPES[x.t]; return T.cost * Math.max(0.3, NEWVAL - T.dep * x.age); }
function portfolio(p) { return Math.round(p.plants.reduce((a, x) => a + plantValue(x), 0) + perk(p, 'worth')); }
function total(p) { return Math.round(p.cash + portfolio(p) - p.loans * RULES.loan); }
function price(s, p, t) {
  const T = TYPES[t], c = country(p.c), ev = s.phase === 'build' ? eventOf(s) : null;
  return Math.round(T.cost * (1 + T.esc * count(p, t)) * (c.disc[t] || 1) * mult(p, 'build') * ((ev && ev.b && ev.b[t]) || 1));
}

/* ---------- Körök ---------- */
function startRound(s) {
  s.round++; const n = s.nxt;
  s.base = n.fuel;
  s.event = s.round > 1 ? n.event : null; s.eventTarget = null;
  const ev = eventOf(s) || {};
  if (s.event) s.seen.push(s.event);
  s.fuel = {}; for (const t of THERMAL) s.fuel[t] = r2(Math.max(0.05, s.base[t] + ((ev.f && ev.f[t]) || 0)));
  s.imp = ev.imp || RULES.importPrice; s.exp = ev.exp || RULES.exportPrice;
  if (ev.squirrel) s.eventTarget = Math.floor(rnd(s) * s.pl.length);
  if (ev.stork) s.eventTarget = s.pl.reduce((b, p) => total(p) < total(s.pl[b]) ? p.i : b, 0);
  for (const p of s.pl) {
    const q = n.pl[p.i];
    p.dd = q.dd; p.baseDemand = clamp(p.baseDemand + q.dd + (ev.perm || 0), 40, 260);
    p.demand = p.baseDemand + (ev.d || 0);
    p.w = {}; for (const t of RENEW) p.w[t] = r2(clamp(q.w[t] + ((ev.w && ev.w[t]) || 0), 0.1, 1));
    p.lost = ev.squirrel && s.eventTarget === p.i ? ev.squirrel : 0;
    p.gift = 0;
    if (ev.stork && s.eventTarget === p.i) p.gift = ev.stork;
    if (ev.openday) p.gift = ev.openday * new Set(p.plants.map(x => x.t)).size;
    for (const x of p.plants) { if (x.isNew) x.isNew = false; else x.age++; x.base = x.lvl; }
    p.ready = false; p.report = null; p.trades = []; p.choice = null; p.bid = 0; p.dark = 0;
  }
  s.reveal = null; s.sale = null; s.lot = null;
  if (s.round % 3 === 2 && s.round < s.rounds) { if (!s.lots.length) s.lots = shuffle(s, PROJECTS.map(x => x.id).filter(id => !s.pl.some(p => p.proj.includes(id)))); s.lot = s.lots.pop() || null; }
  s.offers = []; s.trades = []; s.tick = 0; s.phase = 'dispatch';
  s.nxt = drawNext(s);
}
function resolve(s) { // a döntési kártya eredménye
  const ev = eventOf(s); if (!ev || !ev.opt) return;
  for (const p of s.pl) if (p.choice !== 0) p.choice = 1;
  const yes = s.pl.filter(p => p.choice === 0).length, luck = rnd(s) < 0.5, R = { id: ev.id, luck, yes, pl: [] };
  for (const p of s.pl) {
    const y = p.choice === 0; let d = 0, mw = 0;
    if (ev.id === 'd_vihar') { if (y) d = -10; else if (luck) mw = 20; }
    if (ev.id === 'd_hacker') d = y ? -10 : luck ? -25 : 0;
    if (ev.id === 'd_kozos' && y) d = yes * 3 >= s.pl.length * 2 ? 25 : -15;
    if (ev.id === 'd_kutat' && y) d = rnd(s) < 0.5 ? 25 : -20;
    if (ev.id === 'd_kincs' && y) d = Math.round(60 / yes) - 15;
    if (ev.id === 'd_karban') mw = y ? 8 : rnd(s) < 1 / 3 ? 30 : 0;
    if (ev.id === 'd_zold') d = yes * 4 - (y ? 10 : 0);
    p.gift += d; p.lost += mw; R.pl.push({ c: p.choice, d, mw });
  }
  if (ev.id === 'd_kozos') R.luck = yes * 3 >= s.pl.length * 2;
  s.reveal = R;
}
function toTrade(s) {
  resolve(s);
  { const k = draw(s, s, 'exDeck', RULES.ex.deck) * s.pl.length; s.ex = { sell: k, buy: k }; }
  s.phase = 'trade'; s.prep = false; s.tick = 0; s.offers = []; s.trades = [];
  for (const p of s.pl) { p.ownSupply = supply(s, p); p.pos = p.ownSupply - p.demand; p.go = false; p.ready = p.pos === 0; }
  const up = s.pl.some(p => p.pos > 0), dn = s.pl.some(p => p.pos < 0);
  s.noMarket = !(up && dn);
}
/* Áramtőzsde: a piac zárásakor lép be. A hiányt az import után, a többletet az akkumulátor után kezeli, és ha nem jut mindenkinek, igény szerint arányosan osztja el a készletét. */
const exNeed = (s, p) => Math.max(0, -p.pos - p.charge - impCap(s, p));
const exRest = p => Math.max(0, p.pos - (battCap(p) - p.charge));
function split(want, stock) { // egész MW-ok arányosan, a maradék a legnagyobb törtrészeknek
  const sum = want.reduce((a, b) => a + b, 0); if (sum <= stock) return want.slice();
  const raw = want.map(w => w * stock / sum), out = raw.map(Math.floor); let left = stock - out.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0 && out[i] < want[i]) { out[i]++; left--; } }); return out;
}
function settle(s) {
  const exIn = split(s.pl.map(p => exNeed(s, p)), s.ex.sell), exOut = split(s.pl.map(exRest), s.ex.buy);
  const ev = eventOf(s) || {};
  for (const p of s.pl) {
    const o = breakdown(s, p), R = { revenue: r2(p.demand * RULES.tariff), fuel: fuelCost(s, p), sold: 0, soldMW: 0, bought: 0, boughtMW: 0, charge: 0, discharge: 0, dark: 0, darkMW: 0, exIn: 0, exInMW: 0, exOut: 0, exOutMW: 0, imp: 0, impMW: 0, exp: 0, expMW: 0, gift: p.gift || 0 };
    for (const t of p.trades) { if (t.side === 'sell') { R.sold += t.q * t.price; R.soldMW += t.q; } else { R.bought += t.q * t.price; R.boughtMW += t.q; } }
    let pos = p.pos;
    if (pos > 0) { const q = Math.min(pos, battCap(p) - p.charge); R.charge = q; p.charge += q; pos -= q; R.exOutMW = Math.min(pos, exOut[p.i]); R.exOut = R.exOutMW * Math.max(RULES.ex.bid, expPrice(s, p)); pos -= R.exOutMW; R.expMW = pos; R.exp = pos * expPrice(s, p); }
    if (pos < 0) { const q = Math.min(-pos, p.charge); R.discharge = q; p.charge -= q; pos += q; R.impMW = Math.min(-pos, impCap(s, p)); R.imp = R.impMW * s.imp; R.exInMW = Math.min(-pos - R.impMW, exIn[p.i]); R.exIn = R.exInMW * RULES.ex.ask; R.darkMW = -pos - R.impMW - R.exInMW; R.dark = R.darkMW * RULES.blackout; }
    R.interest = ev.nointerest ? 0 : p.loans * RULES.interest;
    for (const k of ['sold', 'bought', 'imp', 'exp', 'dark', 'exIn', 'exOut']) R[k] = r2(R[k]);
    R.profit = r2(R.revenue - R.fuel + R.sold - R.bought - R.imp - R.dark - R.exIn + R.exOut + R.exp - R.interest + R.gift);
    R.gen = p.ownSupply; R.demand = p.demand;
    p.cash = r2(p.cash + R.profit); p.report = R; p.dark = R.darkMW;
    const ren = o.sun + o.wind + o.hydro + o.therm + o.bio + o.bonus + o.geo;
    p.st.renew += ren; p.st.gen += ren + o.atom + o.gas + o.coal + o.oil + o.fuzio; p.st.traded += R.soldMW + R.boughtMW; p.st.imported += R.impMW + R.darkMW; p.st.exported += R.expMW;
    p.hist.push(total(p)); p.ready = false;
  }
  s.offers = [];
  if (s.round >= s.rounds) finish(s); else s.phase = s.lot ? 'auction' : 'build';
}
function hammer(s) { // borítékbontás: a legmagasabb licit nyer, egyenlőségnél a szegényebb ország
  const b = s.pl.filter(p => p.bid >= RULES.minBid).sort((a, c) => c.bid - a.bid || total(a) - total(c))[0];
  s.sale = { id: s.lot, to: b ? b.i : null, bids: s.pl.map(p => p.bid) };
  if (b) { b.cash = r2(b.cash - b.bid); b.proj.push(s.lot); }
  for (const p of s.pl) p.ready = false; s.phase = 'build';
}
function finish(s) {
  s.phase = 'end'; const m = RULES.award[s.rounds] || 30;
  const best = (f, ok) => { const v = s.pl.map(f), b = Math.max(...v); return ok(b) ? s.pl.filter((p, i) => v[i] === b).map(p => p.i) : []; };
  s.awards = [
    { id: 'zold',   name: 'Zöld nagydíj', text: 'A termelésből a legnagyobb megújuló arány', money: m, to: best(p => p.st.gen ? Math.round(1000 * p.st.renew / p.st.gen) : 0, b => b > 0) },
    { id: 'piac',   name: 'A piac királya', text: 'A legtöbb áram adás-vétele a játékosok között', money: m, to: best(p => p.st.traded, b => b > 0) },
    { id: 'onallo', name: 'Önellátó ország', text: 'A legkevesebb import és áramszünet', money: m, to: best(p => -p.st.imported, () => true) },
    { id: 'mix',    name: 'Energiamix-díj', text: 'A legtöbbféle erőmű (az akkumulátor is számít)', money: m, to: best(p => new Set(p.plants.map(x => x.t)).size, b => b >= 3) },
  ];
  for (const p of s.pl) p.award = s.awards.reduce((a, w) => a + (w.to.includes(p.i) ? w.money : 0), 0);
  for (const p of s.pl) { p.final = total(p) + p.award; }
}
const ranking = s => s.pl.slice().sort((a, b) => (s.phase === 'end' ? b.final - a.final : total(b) - total(a)) || b.cash - a.cash);

/* ---------- Lépések. Hibánál szöveget ad vissza, sikernél null-t. ---------- */
function act(s, i, a) {
  const p = s.pl[i]; if (!p) return 'Nincs ilyen játékos.';
  switch (a.a) {
    case 'level': {
      if (s.phase !== 'dispatch' || p.ready) return 'Most nem állíthatod a termelést.';
      const x = p.plants.find(q => q.id === a.id && !q.isNew); if (!x || !TYPES[x.t].thermal) return 'Nincs ilyen erőmű.';
      const [lo, hi] = range(x); x.lvl = clamp(Math.round(+a.lvl || 0), lo, hi); return null;
    }
    case 'levels': { for (const id in a.m) { const e = act(s, i, { a: 'level', id: +id, lvl: a.m[id] }); if (e) return e; } return null; }
    case 'commit': { const e = act(s, i, { a: 'levels', m: a.m || {} }); if (e) return e; p.ready = true; return null; }
    case 'choose': if (s.phase !== 'dispatch' || p.ready || !(eventOf(s) || {}).opt) return 'Most nem választhatsz.'; p.choice = a.k === 0 ? 0 : 1; return null;
    case 'bid': {
      if (s.phase !== 'auction' || p.ready) return 'Most nincs árverés.';
      const b = Math.round(+a.b || 0); if (b > 0 && b > p.cash) return 'Nincs rá elég pénzed.'; if (b && b < RULES.minBid) return 'Ez a legkisebb licitnél is kevesebb.';
      p.bid = Math.max(0, b); p.ready = true; return null;
    }
    case 'buy': {
      if (s.phase !== 'setup' && s.phase !== 'build' || p.ready) return 'Most nem építhetsz.';
      const T = TYPES[a.t]; if (!T) return 'Nincs ilyen erőmű.'; if (!canBuild(p, a.t)) return 'Ez az erőmű a te országodban nem építhető.';
      if (count(p, a.t) >= T.limit) return 'Nincs több alkalmas hely ehhez az erőműhöz.';
      const c = price(s, p, a.t); if (c > p.cash) return 'Nincs rá elég pénzed.';
      p.cash = r2(p.cash - c); p.plants.push({ id: s.xid++, t: a.t, lvl: T.start || 0, base: T.start || 0, age: 0, isNew: true, paid: c }); return null;
    }
    case 'undo': {
      if (s.phase !== 'setup' && s.phase !== 'build' || p.ready) return 'Most nem építhetsz.';
      let k = -1; p.plants.forEach((x, j) => { if (x.t === a.t && x.isNew) k = j; }); if (k < 0) return 'Nincs mit visszavonni.';
      p.cash = r2(p.cash + p.plants[k].paid); p.plants.splice(k, 1); return null;
    }
    case 'loan': {
      if (s.phase !== 'setup' && s.phase !== 'build' || p.ready) return 'Most nem kezelhetsz hitelt.';
      if (a.n > 0) { if (p.loans >= RULES.maxLoans) return 'Több hitelt nem adnak.'; p.loans++; p.cash = r2(p.cash + RULES.loan); return null; }
      if (!p.loans || p.cash < RULES.loan) return 'Nincs elég pénzed a törlesztéshez.'; p.loans--; p.cash = r2(p.cash - RULES.loan); return null;
    }
    case 'offer': {
      if (s.phase !== 'trade') return 'Most zárva a piac.'; if (s.prep) return 'A piac még nem nyitott ki.';
      const side = p.pos > 0 ? 'sell' : p.pos < 0 ? 'buy' : null; if (!side) return 'Nincs többleted vagy hiányod.';
      const q = clamp(Math.round(+a.q || 0), 1, Math.abs(p.pos)), pr = r2(clamp(Math.round((+a.price || 0) * 20) / 20, RULES.minTrade, RULES.maxTrade));
      if (s.offers.some(o => o.i === i && o.claims)) return 'Erre az ajánlatodra már jelentkeztek, a visszaszámlálás végén eldől.';
      s.offers = s.offers.filter(o => o.i !== i); s.offers.push({ id: s.oid++, i, side, q, price: pr }); return null;
    }
    case 'cancel': if (s.offers.some(o => o.i === i && o.claims)) return 'Erre az ajánlatodra már jelentkeztek, a visszaszámlálás végén eldől.'; s.offers = s.offers.filter(o => o.i !== i); return null;
    case 'claim': { // ha többen is versenyezhetnek érte: jelentkezés, pár másodperc múlva arányos elosztás
      if (s.phase !== 'trade') return 'Most zárva a piac.'; if (s.prep) return 'A piac még nem nyitott ki.';
      const o = s.offers.find(q => q.id === a.id); if (!o || o.i === i) return 'Ezt az ajánlatot már elvitték.';
      if (o.side === 'sell' ? p.pos >= 0 : p.pos <= 0) return o.side === 'sell' ? 'Csak akkor vehetsz, ha hiányod van.' : 'Csak akkor adhatsz el, ha többleted van.';
      const q = clamp(Math.round(+a.q || o.q), 1, Math.min(o.q, Math.abs(p.pos))); o.claims = (o.claims || []).filter(c => c.i !== i); o.claims.push({ i, q }); return null;
    }
    case 'unclaim': { const o = s.offers.find(q => q.id === a.id); if (o && o.claims) { o.claims = o.claims.filter(c => c.i !== i); if (!o.claims.length) delete o.claims; } return null; }
    case 'take': {
      if (s.phase !== 'trade') return 'Most zárva a piac.'; if (s.prep) return 'A piac még nem nyitott ki.';
      const o = s.offers.find(q => q.id === a.id); if (!o || o.i === i) return 'Ezt az ajánlatot már elvitték.';
      const other = s.pl[o.i], seller = o.side === 'sell' ? other : p, buyer = o.side === 'sell' ? p : other;
      const q = Math.min(Math.round(+a.q || o.q), o.q, seller.pos, -buyer.pos); if (!(q > 0)) return o.side === 'sell' ? 'Csak akkor vehetsz, ha hiányod van.' : 'Csak akkor adhatsz el, ha többleted van.';
      seller.pos -= q; buyer.pos += q; o.q -= q;
      seller.trades.push({ side: 'sell', q, price: o.price, i: buyer.i }); buyer.trades.push({ side: 'buy', q, price: o.price, i: seller.i });
      s.trades.push({ from: seller.i, to: buyer.i, q, price: o.price });
      s.offers = s.offers.filter(z => z.q > 0 && s.pl[z.i].pos !== 0);
      for (const z of s.offers) z.q = Math.min(z.q, Math.abs(s.pl[z.i].pos));
      for (const z of [seller, buyer]) if (z.pos === 0) z.ready = true;
      return null;
    }
    case 'go': if (s.phase === 'trade' && s.prep) p.go = true; return null; // kész a kereskedésre
    case 'ready': if (s.phase === 'end') return null; if (s.prep) return 'A piac még nem nyitott ki.'; p.ready = a.on !== false; return null;
  }
  return 'Ismeretlen lépés.';
}
function advance(s) { // mindenki kész → következő fázis
  if (s.phase === 'setup' || s.phase === 'build') startRound(s);
  else if (s.phase === 'dispatch') toTrade(s);
  else if (s.phase === 'trade') settle(s);
  else if (s.phase === 'auction') hammer(s);
}

/* ---------- Gépi játékos ---------- */
const SCEN = (() => { const a = []; for (let k = 0; k < 9; k++) a.push({ sun: WEATHER.sun[k], wind: WEATHER.wind[(k * 4 + 2) % 9], hydro: WEATHER.hydro[(k * 7 + 5) % 9] }); return a; })();
function estimate(cnt, demand, fuel, exv) { // egy kör várható eredménye adott erőműparkkal
  let sum = 0, sb = 0, ss = 0; const th = [];
  for (const t of THERMAL) for (let k = 0; k < cnt[t]; k++) th.push(t);
  th.sort((a, b) => fuel[a] - fuel[b]);
  for (const w of SCEN) {
    let need = demand - (cnt[cnt.key] ? RULES.bonusMW : 0) - cnt.therm * TYPES.therm.max, cost = 0;
    for (const t of RENEW) need -= cnt[t] * TYPES[t].max * w[t];
    let room = need; for (const t of th) room -= TYPES[t].min;
    for (const t of th) { const T = TYPES[t]; let l = T.min; const up = Math.max(0, fuel[t] < exv ? T.max - T.min : Math.min(T.max - T.min, room)); l += up; room -= up; if (t === 'atom') l = Math.max(l, 70); need -= l; cost += l * fuel[t]; }
    const cap = cnt.batt * TYPES.batt.max;
    if (need > 0) { sum += demand - need * 0.88 - Math.max(0, need - RULES.importCap) * 0.45 - cost; ss += Math.min(need, cap); } else { sum += demand - need * exv - cost; sb += Math.min(-need, cap); }
  }
  return (sum + Math.min(ss, sb) * (0.88 - exv)) / SCEN.length;
}
const STYLES = {
  zold:    { name: 'zöldenergia-párti', like: { sun: 1.35, wind: 1.35, hydro: 1.35, therm: 1.35, bio: 1.35, oil: 0.4, batt: 1.2, gas: 0.8, coal: 0.4, atom: 0.6 } },
  atom:    { name: 'atomhívő',          like: { atom: 5, batt: 0.9 } },
  keresk:  { name: 'kereskedő',         like: { gas: 1.6, oil: 1.4, coal: 1.1, batt: 1.1, wind: 1.1 } },
  vegyes:  { name: 'óvatos portfólióépítő', like: {} },
};
function botBuild(s, i, noise) {
  const p = s.pl[i], st = STYLES[(p.bot && p.bot.style) || 'vegyes'], easy = p.bot && p.bot.level === 'konnyu';
  const left = s.rounds - s.round; if (left <= 0) return;
  if (easy && s.round && rnd(s) < 0.6) return; // a könnyű ellenfél néha elszalasztja az építést
  let guard = 0; const only = p.bot && p.bot.only;
  while (guard++ < 24) {
    const cnt = { key: country(p.c).bonus }; for (const t of ORDER) cnt[t] = count(p, t);
    const dem = p.baseDemand + DEMAND_AVG * Math.min(left, 8) / 2 - perk(p, 'mw');
    // ha a legutóbbi körben túlkínálat volt a kontinensen, a felesleg keveset ér
    let up = 0, dn = 0; if (s.round) for (const q of s.pl) { up += Math.max(0, q.ownSupply - q.demand); dn += Math.max(0, q.demand - q.ownSupply); }
    const exv = 0.2 + 0.4 * (up + dn ? dn / (up + dn) : 0.4);
    const cur = estimate(cnt, dem, s.base, exv); let best = null, save = false;
    for (const t of ORDER) {
      if (!canBuild(p, t)) continue;
      if (only && !only.includes(t)) continue;
      if (cnt[t] >= TYPES[t].limit) continue;
      const c = price(s, p, t); const T = TYPES[t];
      cnt[t]++; const g = estimate(cnt, dem, s.base, exv) - cur; cnt[t]--;
      const residual = T.cost * Math.max(0.3, NEWVAL - T.dep * left);
      const spendable = p.cash + (RULES.maxLoans - p.loans) * RULES.loan;
      const loans = Math.max(0, Math.ceil((c - p.cash) / RULES.loan));
      if (easy && cnt.sun + cnt.wind + cnt.hydro + cnt.gas + cnt.coal > 4 + s.round * 0.6) continue;
      const net = g * left + residual - c - loans * RULES.interest * left;
      let roi = net / c * ((p.bot && p.bot.like ? p.bot.like : st.like)[t] || 1); if (easy) roi *= 0.2 + rnd(s) * 1.6;
      if (net <= 0 || (easy && loans)) continue; // a könnyű ellenfél nem vesz fel hitelt
      if (c > spendable) { if (t === 'atom' && (st.like.atom || 1) > 1.5 && !cnt.atom && c < spendable + 130) save = true; continue; }
      if (!best || roi > best.roi) best = { t, roi, loans };
    }
    if (save && !easy) break;
    if (!best || best.roi < (easy ? 0.12 : 0.03)) break;
    for (let k = 0; k < best.loans; k++) act(s, i, { a: 'loan', n: 1 });
    if (act(s, i, { a: 'buy', t: best.t })) break;
  }
  while (p.loans && p.cash >= RULES.loan) act(s, i, { a: 'loan', n: -1 });
}
function suggest(s, i, extra) { // olcsóbb erőmű előre, a saját igényig (+ extra) töltve
  const p = s.pl[i], th = active(p).filter(x => TYPES[x.t].thermal), m = {};
  const o = breakdown(s, p); let need = p.demand + (extra || 0) - (o.sun + o.wind + o.hydro + o.therm + o.bonus + o.geo + o.fuzio - o.lost);
  for (const x of th) { m[x.id] = range(x)[0]; need -= m[x.id]; }
  for (const x of th.slice().sort((a, b) => s.fuel[a.t] - s.fuel[b.t])) {
    const [lo, hi] = range(x), up = fuelPrice(s, p, x.t) < expPrice(s, p) ? hi - lo : clamp(need, 0, hi - lo); m[x.id] = lo + up; need -= up;
  }
  return m;
}
function botChoose(s, i) {
  const p = s.pl[i], ev = eventOf(s); if (!ev || !ev.opt || p.choice !== null) return;
  const yes = { d_vihar: 0.55, d_hacker: 0.55, d_kozos: 0.65, d_kutat: 0.5, d_kincs: 2.8 / s.pl.length, d_karban: 0.5, d_zold: 0.5 }[ev.id];
  p.choice = rnd(s) < yes ? 0 : 1;
}
function botBid(s, i) {
  const p = s.pl[i], x = project(s.lot), left = s.rounds - s.round, easy = p.bot && p.bot.level === 'konnyu';
  const short = p.ownSupply < p.baseDemand + DEMAND_AVG, burn = fuelCost(s, p);
  const gain = x.mw ? x.mw * (short ? 0.75 : 0.35) : x.store ? 9 : x.cap ? (short ? 9 : 7) : x.build ? 7 : burn * 0.4;
  const v = (x.worth + gain * left) * (easy ? 0.3 + rnd(s) * 0.5 : 0.55 + rnd(s) * 0.4);
  const b = Math.round(Math.min(v, p.cash * (easy ? 0.6 : 0.95))); act(s, i, { a: 'bid', b: b >= RULES.minBid ? b : 0 }); p.ready = true;
}
function botDispatch(s, i) {
  botChoose(s, i);
  const p = s.pl[i], easy = p.bot && p.bot.level === 'konnyu';
  let gap = 0; for (const q of s.pl) if (q.i !== i) gap += q.demand - supply(s, q);
  const extra = easy ? Math.round(rnd(s) * 60 - 25) : gap > 10 ? Math.min(Math.round(gap / 2), 30) : 0;
  act(s, i, { a: 'levels', m: suggest(s, i, extra) });
}
function award(s, id) { // a jelentkezők között arányosan
  const o = s.offers.find(x => x.id === id); if (!o || !o.claims) return; const C = o.claims.filter(c => s.pl[c.i].pos); delete o.claims;
  const got = split(C.map(c => Math.min(c.q, Math.abs(s.pl[c.i].pos))), Math.min(o.q, Math.abs(s.pl[o.i].pos)));
  C.forEach((c, k) => { if (got[k] > 0) act(s, c.i, { a: 'take', id, q: got[k] }); });
}
/* Méltányos ár: a kínálat, a hiány és az áramszünet-veszély arányából */
function fairPrice(s) {
  let up = 0, dn = 0, ur = 0; for (const q of s.pl) { if (q.pos > 0) up += q.pos; else dn -= q.pos; ur += urgent(s, q); } if (!up || !dn) return null;
  return r2(clamp(Math.round((0.52 + 0.42 * dn / (up + dn) + 0.35 * ur / dn) * 20) / 20, RULES.minTrade, RULES.maxTrade));
}
/* Mennyivel jár jobban a játékos q MW üzlettel, mint ha nem kötné meg? (külföld, tőzsde, áramszünet) */
function dealGain(s, i, q, price) {
  const p = s.pl[i], n = Math.abs(p.pos);
  if (p.pos < 0) { const sh = split(s.pl.map(x => exNeed(s, x)), s.ex.sell)[i], cap = impCap(s, p), cost = m => { m = Math.max(0, m - p.charge); const a = Math.min(m, cap), b = Math.min(m - a, sh); return a * s.imp + b * RULES.ex.ask + (m - a - b) * RULES.blackout; }; return r2(cost(n) - cost(n - q) - q * price); }
  const sh = split(s.pl.map(exRest), s.ex.buy)[i], e = expPrice(s, p), room = battCap(p) - p.charge, inc = m => { m = Math.max(0, m - room); const a = Math.min(m, sh); return a * Math.max(e, RULES.ex.bid) + (m - a) * e; }; return r2(q * price - (inc(n) - inc(n - q)));
}
function botPrice(s, p) { // amennyit a gép most kér, illetve kínál
  let up = 0, dn = 0; for (const q of s.pl) { if (q.pos > 0) up += q.pos; else dn -= q.pos; }
  if ((p.pos > 0 && !dn) || (p.pos < 0 && !up)) return null;
  let ur = 0; for (const q of s.pl) ur += urgent(s, q); // áramszünet-veszélyben felmegy az ár
  const danger = p.pos < 0 ? (urgent(s, p) ? 0.4 : 0) : 0.35 * ur / dn;
  const target = 0.52 + 0.42 * dn / (up + dn) + danger, k = Math.min(1, s.tick / 6), w = p.bot && p.bot.level === 'konnyu' ? 0.08 : 0.16;
  const round = x => clamp(Math.round(x * 20) / 20, RULES.minTrade, RULES.maxTrade);
  return p.pos > 0 ? Math.max(round(target + w - 2 * w * k), round(sellAlt(s, p, up) + 0.05)) : Math.min(round(target - w + 2 * w * k), urgent(s, p) ? round(buyAlt(s, ur) - 0.05) : round(s.imp - 0.05));
}
const buyAlt = (s, ur) => { const k = ur ? Math.min(1, s.ex.sell / ur) : 1; return k * RULES.ex.ask + (1 - k) * RULES.blackout; };
const sellAlt = (s, p, up) => { const k = up ? Math.min(1, s.ex.buy / up) : 1, e = expPrice(s, p); return k * Math.max(e, RULES.ex.bid) + (1 - k) * e; };
const urgent = (s, p) => Math.max(0, -p.pos - p.charge - impCap(s, p)); // ennyi MW sötétülne el
const botQty = (s, p) => p.pos < 0 && urgent(s, p) ? urgent(s, p) : Math.abs(p.pos);
function botOpen(s, isBot) { // nyitó ajánlatok: látszanak, de a gép még nem köt üzletet
  for (const p of s.pl) if (isBot(p) && p.pos) { const pr = botPrice(s, p); if (pr !== null) act(s, p.i, { a: 'offer', q: botQty(s, p), price: pr }); }
}
function botTick(s, i) { // egy lélegzetvételnyi alkudozás
  const p = s.pl[i]; if (!p.pos) { p.ready = true; return; }
  const pr = botPrice(s, p); if (pr === null) { if (s.offers.some(o => o.i === i && o.claims)) return; s.offers = s.offers.filter(o => o.i !== i); p.ready = true; return; }
  const sell = p.pos > 0, human = o => s.pl[o.i].bot ? 0 : 1; // az elfogadható árú ajánlatok közül az emberé az első
  const o = s.offers.filter(q => q.i !== i && !q.claims && (sell ? q.side === 'buy' && q.price >= pr - 1e-9 : q.side === 'sell' && q.price <= pr + 1e-9))
    .sort((a, b) => human(b) - human(a) || (sell ? b.price - a.price : a.price - b.price))[0];
  if (o) { // azonos árú emberi ajánlatokból arányosan, nem a kitétel sorrendjében
    const want = !sell && o.price > s.imp - 0.04 ? Math.min(Math.abs(p.pos), botQty(s, p)) : Math.abs(p.pos);
    const ties = human(o) ? s.offers.filter(q => q.i !== i && !q.claims && q.side === o.side && human(q) && Math.abs(q.price - o.price) < 1e-9) : [o];
    const ids = ties.map(q => q.id), part = split(ties.map(q => q.q), want); ids.forEach((id, k) => { if (part[k] > 0) act(s, i, { a: 'take', id, q: part[k] }); }); if (!p.pos || sell !== p.pos > 0) return; }
  if (s.tick >= (i % 3)) { const z = botPrice(s, p); if (z !== null) act(s, i, { a: 'offer', q: botQty(s, p), price: z }); }
  if (s.tick >= 8) p.ready = true;
}
function marketTick(s, isBot, oneDeal) { // oneDeal: lépésenként legfeljebb egy üzlet, hogy követhető legyen
  s.tick++; const n = s.trades.length;
  for (const i of shuffle(s, s.pl.map(p => p.i))) if (isBot(s.pl[i])) { botTick(s, i); if (oneDeal && s.trades.length > n) break; }
}

const API = { onMap, award, fairPrice, dealGain, exNeed, exRest, split, bonusOn, canBuild, PROJECTS, project, perk, impCap, expPrice, fuelPrice, urgent, botChoose, botBid, TYPES, ORDER, THERMAL, RENEW, COUNTRIES, RULES, EVENTS, STYLES, create, act, advance, startRound, forecast, breakdown, supply, fuelCost, battCap, range, plantValue, portfolio, total, price, count, active, country, eventOf, ranking, suggest, botBuild, botDispatch, botOpen, marketTick, clamp, r2 };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Engine = API;
})(typeof window !== 'undefined' ? window : globalThis);
