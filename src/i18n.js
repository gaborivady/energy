/* Nyelvek. A felület szövegei az ui.js-ben L('magyar', 'English') párokban állnak, a játékadatoké itt.
   A nyelv játékosonként külön él: egy online szobában mindenki a sajátján játszhat. */
(function () {
'use strict';
const E = window.Engine, U = window.SessionUtil;
const saved = U.store.get('lang'), asked = new URLSearchParams(location.search).get('lang'), known = x => x === 'hu' || x === 'en';
let lang = known(asked) ? asked : known(saved) ? saved : (navigator.languages || [navigator.language || 'hu']).some(l => /^hu/i.test(l)) ? 'hu' : 'en';

const EN = {
  types: { atom: 'Nuclear plant', gas: 'Gas plant', coal: 'Coal plant', sun: 'Solar farm', wind: 'Wind farm', hydro: 'Hydro plant', batt: 'Battery', therm: 'Geothermal plant', bio: 'Biomass plant', oil: 'Oil plant' },
  countries: {
    sziklavar: ['Stonekeep', 'Nuclear plants cost 6% less here.'], fenyves: ['Pinewood', 'Batteries cost 30% less here.'],
    ronasag: ['Meadowland', 'Gas plants cost 10% less here.'], napfold: ['Sunfloria', 'Solar farms cost 10% less here.'],
    szelfok: ['Cape Gale', 'Wind farms cost 10% less here.'], kagylopart: ['Shellshore', 'Coal plants cost 10% less here.'],
    jegorom: ['Frostpeak', 'Hydro plants cost 5% less here.'], kalaszfold: ['Barleyfield', 'Biomass plants cost 15% less here.'], kodrev: ['Mistport', 'Oil plants cost 15% less here.'],
  },
  bots: { sziklavar: 'Granite Greta', fenyves: 'Pinecone Pete', ronasag: 'Prairie Paul', napfold: 'Sunny Nora', szelfok: 'Gusty Gus', kagylopart: 'Shelly Kate', jegorom: 'Frosty Fiona', kalaszfold: 'Barley Barney', kodrev: 'Misty May' },
  styles: { zold: 'green energy fan', atom: 'nuclear believer', keresk: 'trader', vegyes: 'cautious portfolio builder' },
  events: {
    kanikula: ['Heatwave', 'Air conditioning is on everywhere. Demand rises by 8 MW, but the sun shines brighter too.'],
    fagy: ['Bitter cold', 'Everyone turns up the heating. Demand rises by 10 MW.'],
    vihar: ['Autumn gale', 'Turbines are spinning, but clouds cover the solar panels.'],
    szelcsend: ['Dead calm', 'Not a leaf is moving. Wind farms produce very little.'],
    aszaly: ['Drought', 'Rivers are low, so hydro plants produce less.'],
    esozes: ['Heavy rain', 'The reservoirs are full.'],
    napcsucs: ['Record sunshine', 'Clear skies over the whole continent.'],
    vezetek: ['Gas pipeline repairs', 'Less gas is coming in, so the price goes up.'],
    tanker: ['Gas tanker arrives', 'There is plenty of gas, so the price goes down.'],
    sztrajk: ['Miners on strike', 'Stocks are running low, so coal gets more expensive.'],
    szenvonat: ['Full coal trains', 'There is too much coal around, so it gets cheaper.'],
    karbon: ['Carbon tax', 'Coal, gas and oil cost 0.05 more.'],
    futoelem: ['New fuel rods', 'Fuel for nuclear plants costs 0.05 less.'],
    zoldpalyazat: ['Green grant', 'At the end of this round, all renewable plants cost 20% less to build.'],
    akkuvasar: ['Battery sale', 'At the end of this round, batteries cost 40% less.'],
    epitoipar: ['Idle cranes', 'At the end of this round, everything costs 10% less to build.'],
    hatar: ['Border bottleneck', 'Power from abroad costs 1.20 thalers this round, and only 5 MW per country can get through.'],
    exportlaz: ['Export fever', 'Buyers abroad pay 0.45 thalers for your surplus instead of 0.20.'],
    dugulas: ['Congested lines', 'Buyers abroad pay only 0.05 thalers for your surplus right now.'],
    donto: ['World Cup final', 'Everyone is in front of the TV. Demand rises by 6 MW.'],
    sporolas: ['Energy saving week', 'Unneeded lights go off. Demand falls by 6 MW.'],
    villanyauto: ['Electric car craze', 'Demand rises by 5 MW in every country, permanently.'],
    mokus: ['Squirrel in the substation', 'Short circuit! One randomly chosen country loses 8 MW of production.'],
    golya: ['Stork nest on the line', 'Conservationists give 15 thalers to the country in last place.'],
    nyiltnap: ['Power plant open day', 'Everyone gets 2 thalers for each different type of plant they own.'],
    kamat: ['Interest holiday', 'No interest is due this round.'],
    d_vihar: ['Storm warning', 'A huge storm is coming. There is a 50% chance that it hits the continent.', 'Reinforce the lines (10 thalers)', 'Risk it: if it hits, I lose 20 MW'],
    d_hacker: ['Hacker attack', 'Someone is attacking the control centres. There is a 50% chance that they get in.', 'Buy protection (10 thalers)', 'Risk it: if they get in, I lose 25 thalers'],
    d_kozos: ['Shared power line', 'Together you can build a new line. It only gets built if at least two thirds of the countries join.', 'Join for 15 thalers: if it is built, I get 40', 'Stay out'],
    d_kutat: ['Bold experiment', 'Your scientists want money for an experiment. Each country has its own 50% chance of success.', 'Pay 20 thalers: if it works, I get 45', 'Play it safe'],
    d_kincs: ['Sunken gold ship', 'Treasure worth 60 thalers lies on the sea floor. Everyone who goes for it shares it equally.', 'Go for it (15 thalers)', 'Stay home'],
    d_karban: ['Worn-out parts', 'Maintenance is due. If you put it off, each country has its own 1 in 3 chance of a breakdown.', 'Repair now: I lose 8 MW this round', 'Put it off: a breakdown costs 30 MW'],
    d_zold: ['Climate treaty', 'For every signature, every country gets 4 thalers, even those that do not sign.', 'Sign it (10 thalers)', 'Do not sign'],
  },
  projects: { fuzio: ['Experimental fusion plant', '25 MW every round, with no fuel.'], geo: ['Tidal power plant', '15 MW of renewable power every round, in any weather.'], tarozo: ['Mountain reservoir', 'Stores up to 60 MW of surplus for rounds when you run short.'], kabel: ['Undersea cable', '40 MW more can reach you from abroad, and your surplus earns 0.25 thalers more per MW.'], kutato: ['Research centre', 'Every new plant costs you 15% less.'], halozat: ['Smart grid', 'Your fuel costs 40% less.'] },
  awards: { zold: ['Green Grand Prize', 'Highest share of renewables in production'], piac: ['Market Champion', 'Most power traded between players'], onallo: ['Self-Sufficient Nation', 'Fewest imports and blackouts'], mix: ['Energy Mix Award', 'Most types of plant (batteries count too)'] },
  msg: { // a motor és a kapcsolat üzenetei; a gazda magyarul küldi, a fogadó fordítja
    'Nincs ilyen játékos.': 'No such player.', 'Most nem állíthatod a termelést.': "You can't adjust production now.", 'Nincs ilyen erőmű.': 'No such plant.', 'Ez az erőmű a te országodban nem építhető.': "This plant can't be built in your country.", 'Most nem választhatsz.': "You can't choose now.", 'Most nincs árverés.': 'There is no auction now.', 'Ez a legkisebb licitnél is kevesebb.': 'This is below the minimum bid.', 'Most nem építhetsz.': "You can't build now.",
    'Nincs több alkalmas hely ehhez az erőműhöz.': 'There are no more suitable sites for this plant.', 'Nincs rá elég pénzed.': "You can't afford this.", 'Nincs mit visszavonni.': 'There is nothing to undo.',
    'Most nem kezelhetsz hitelt.': "You can't manage loans now.", 'Több hitelt nem adnak.': 'The bank will not lend you any more.', 'Nincs elég pénzed a törlesztéshez.': "You don't have enough money to repay the loan.",
    'Hatnál több játékos van a szobában, ezért csak a kilencországos térkép választható.': 'There are more than six players in the room, so only the nine-country map is available.',
    'Most zárva a piac.': 'The market is closed.', 'Erre az ajánlatodra már jelentkeztek, a visszaszámlálás végén eldől.': 'Players have already applied for this offer. It will be settled when the countdown ends.', 'A piac még nem nyitott ki.': 'The market is not open yet.', 'Nincs többleted vagy hiányod.': 'You have no surplus or shortage.', 'Ezt az ajánlatot már elvitték.': 'Someone has already taken this offer.',
    'Csak akkor vehetsz, ha hiányod van.': 'You can only buy when you have a shortage.', 'Csak akkor adhatsz el, ha többleted van.': 'You can only sell when you have a surplus.', 'Ismeretlen lépés.': 'Unknown move.',
    'Ez az ország már foglalt.': 'This country is already taken.', 'Legalább két ország kell a játékhoz.': 'You need at least two countries to play.', 'Ebben a játékban nincs országod.': 'You have no country in this game.',
    'A szoba gazdája eltűnt, a játékot mostantól a te géped vezeti.': 'The host has disappeared, so your device now runs the game.',
    'A böngésző ezen a címen nem enged titkosított kapcsolatot. Nyisd meg a játékot https:// kezdetű címről.': 'The browser does not allow encrypted connections at this address. Open the game from an address starting with https://.',
  },
};
const live = (o, key, en) => { const hu = o[key]; Object.defineProperty(o, key, { get: () => lang === 'en' ? en : hu, enumerable: true }); };
for (const t in E.TYPES) live(E.TYPES[t], 'name', EN.types[t]);
for (const c of E.COUNTRIES) { live(c, 'name', EN.countries[c.id][0]); live(c, 'perk', EN.countries[c.id][1]); }
for (const e of E.EVENTS) { live(e, 'name', EN.events[e.id][0]); live(e, 'text', EN.events[e.id][1]); if (e.opt) { live(e.opt, 0, EN.events[e.id][2]); live(e.opt, 1, EN.events[e.id][3]); } }
for (const x of E.PROJECTS) { live(x, 'name', EN.projects[x.id][0]); live(x, 'text', EN.projects[x.id][1]); }
for (const s in E.STYLES) live(E.STYLES[s], 'name', EN.styles[s]);

window.I18n = {
  EN, L: (hu, en) => lang === 'en' ? en : hu, get lang() { return lang; }, get locale() { return lang === 'en' ? 'en-GB' : 'hu-HU'; },
  set(x) { lang = x; U.store.set('lang', x); }, msg: m => lang === 'en' ? EN.msg[m] || m : m,
  who: q => q.bot && lang === 'en' ? EN.bots[q.c] || q.name : q.name, award: a => lang === 'en' ? { name: EN.awards[a.id][0], text: EN.awards[a.id][1] } : a,
};
})();
