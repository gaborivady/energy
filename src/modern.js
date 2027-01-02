/* A „modern” megjelenés rajzai: éjszakai műholdkép. Az országok sötétek, a városok fénye az áram; áramszünetkor kialszik.
   Ugyanazokat a függvényeket adja, mint az art.js, ezért a felület többi része nem tud a különbségről. */
(function () {
'use strict';
const A = window.Art, E = window.Engine, L = (a, b) => window.I18n.L(a, b);
const TC = { atom: '#7C6BD6', gas: '#D9772B', coal: '#66717F', hydro: '#2C6FC4', wind: '#3C9DBB', sun: '#E8AE2E', batt: '#2C9470', therm: '#C4527C', bio: '#668F36', oil: '#8F6340', bonus: '#8DB35E', geo: '#1F7F8C', fuzio: '#A596EA' };
/* Piktogramok 24×24-es rácson, vonalrajz */
const G = {
  atom: '<path d="M4 20Q7.500 12 6 5H13Q11.500 12 15 20Z"/><path d="M15.500 20V14.500A3 3 0 0 1 21 14.500V20"/>', gas: '<path d="M12 3Q18 8 18 14A6 6 0 0 1 6 14Q6 11 8.500 9Q9 11.500 10.500 11.500Q13 8 12 3Z"/>',
  coal: '<path d="M3 20V11L8 14V11L13 14V4H17V20Z"/><path d="M17 20H21"/>', hydro: '<path d="M3 8Q6 5 9 8T15 8T21 8M3 13Q6 10 9 13T15 13T21 13M3 18Q6 15 9 18T15 18T21 18"/>',
  wind: '<path d="M12 11V21"/><g class="rotor"><path d="M12 9V2M12 9L18 12.500M12 9L6 12.500"/></g>', sun: '<path d="M6 6H18L21 18H3Z M12 6V18 M4.500 12H19.500"/>',
  therm: '<path d="M6 16Q4 13 6 10T6 4M12 16Q10 13 12 10T12 4M18 16Q16 13 18 10T18 4M4 20H20"/>', bio: '<path d="M6 18Q3 6 19 5Q20 19 8 17.500M5 21Q8 13 14 10"/>',
  oil: '<path d="M4 20H20M9 20L12 10L15 20M5 11L19 5M19 5V10"/>', batt: '<path d="M3 7.500H19V16.500H3Z M22 10.500V13.500"/><path d="M12 9L9 12.500H13L10 15.500"/>',
};
const K = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3V5M12 19V21M3 12H5M19 12H21M5.600 5.600L7 7M17 17L18.400 18.400M5.600 18.400L7 17M17 7L18.400 5.600"/>', snow: '<path d="M12 3V21M4.200 7.500L19.800 16.500M19.800 7.500L4.200 16.500M9.500 4.500L12 7L14.500 4.500M9.500 19.500L12 17L14.500 19.500"/>',
  wind: '<path d="M3 9H14A3 3 0 1 0 11 6M3 13H18A3 3 0 1 1 15 16M3 17H9"/>', drop: '<path d="M12 3Q18.500 11 18.500 15A6.500 6 0 0 1 5.500 15Q5.500 11 12 3Z"/>', gas: G.gas, coal: G.coal, leaf: G.bio, batt: G.batt,
  atom: '<circle cx="12" cy="12" r="1.200"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  crane: '<path d="M8 21V4M5 21H11M3 7H21M8 4L20 7M17 7V13M15 13H19V16H15Z"/>', plug: '<path d="M9 3V8M15 3V8M6 8H18V11A6 6 0 0 1 6 11ZM12 17V21"/>', ball: '<circle cx="12" cy="12" r="9"/><path d="M12 8L16 11L14.500 15.500H9.500L8 11ZM12 8V3M16 11L20.500 9.500M14.500 15.500L17 19.500M9.500 15.500L7 19.500M8 11L3.500 9.500"/>',
  car: '<path d="M3 16V12L6 11L8 7H15L18 11L21 12V16Z"/><circle cx="7.500" cy="17" r="2"/><circle cx="16.500" cy="17" r="2"/>', paw: '<path d="M12 12Q17 14 16.500 18Q14 20 12 18.500Q10 20 7.500 18Q7 14 12 12Z"/><path d="M5 11.500V12M9 7V7.500M15 7V7.500M19 11.500V12" stroke-width="3.600"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M13 7L8.500 12.800H12L11 17L15.500 11.200H12Z"/>', cloud: '<path d="M7 18A4 4 0 0 1 7 10A5.500 5.500 0 0 1 17.500 9A4.500 4.500 0 0 1 17.500 18Z"/>', rain: '<path d="M7 14A4 4 0 0 1 7 7A5.500 5.500 0 0 1 17.500 6A4 4 0 0 1 17.500 14Z M8 17V20M12 17V21M16 17V20"/>',
};
const ln = (g, col, w) => `<g fill="none" stroke="${col}" stroke-width="${w || 1.9}" stroke-linecap="round" stroke-linejoin="round">${g}</g>`;
const on = t => t === 'sun' ? '#2A1E05' : '#fff'; // a sárgán sötét vonal olvasható
const sprite = (t, cls) => `<svg class="spr ${cls || ''}" viewBox="0 0 80 80" aria-hidden="true"><rect x="8" y="8" width="64" height="64" rx="12" fill="${TC[t]}"/><g transform="translate(19 19) scale(1.75)">${ln(G[t], on(t))}</g></svg>`;
const eventArt = icon => ({ bg: '#1B2E47', svg: `<svg viewBox="0 0 24 24" aria-hidden="true">${ln(K[icon] || K.plug, '#F2B441', 1.5)}</svg>` });

/* ---------- Térkép ---------- */
const LANDC = { mountain: ['#35495F', '#4C637C'], plain: ['#3C5367', '#526B81'], coast: ['#465D6F', '#5D7688'] }, T0 = id => A.TILES[id].c;
/* Minden országnak saját alapszíne van: a játékos színének sötét, tompított változata */
const GROUND = { sziklavar: '#4C4580', ronasag: '#80522F', szelfok: '#2B578C', fenyves: '#2A6650', napfold: '#776A26', kagylopart: '#823C40', jegorom: '#236C7E', kalaszfold: '#614B3D', kodrev: '#7A416F' };
const rng = s => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 2147483647; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
/* Domborzat helyett finom mintázat: szintvonalak, szántóföldek, partvonalak */
const relief = {
  mountain: (x, y) => [[-70, -40, 1], [74, 20, .9], [-60, 84, .7]].map(([a, b, k]) => [44, 30, 16].map(r => `<ellipse cx="${x + a}" cy="${y + b}" rx="${r * 1.35 * k}" ry="${r * k}" transform="rotate(-18 ${x + a} ${y + b})"/>`).join('')).join(''),
  plain: (x, y) => [...Array(9)].map((_, i) => `<path d="M${x - 150 + i * 38} ${y - 130}L${x - 190 + i * 38} ${y + 130}"/>`).join('') + [-70, 0, 70].map(b => `<path d="M${x - 180} ${y + b}H${x + 180}"/>`).join(''),
  coast: (x, y) => [0, 1, 2, 3].map(i => `<path d="M${x + 92 - i * 26} ${y - 140}Q${x + 128 - i * 26} ${y - 50} ${x + 96 - i * 26} ${y + 10}T${x + 92 - i * 26} ${y + 140}"/>`).join(''),
};
/* Városfények: egy nagyváros, pár kisebb település és a köztük futó utak */
function lights(id, glow) {
  const r = rng(id), [cx, cy] = A.cityPos(id), b = [[], [], []], gs = () => (r() + r() + r() + r() - 2) / 1.1; let road = '';
  const dot = (x, y, k) => { if (Math.abs(x - cx) < 122 && y > cy - 84 && y < cy + 104) b[k].push(`M${x.toFixed(1)} ${y.toFixed(1)}h0`); };
  for (let i = 0; i < 64; i++) dot(cx + gs() * 46, cy + gs() * 25, i < 12 ? 0 : i < 36 ? 1 : 2);
  for (let t = 0; t < 5; t++) {
    const a = t / 5 * 6.283 + r() * .8, d = 66 + r() * 34, x = cx + Math.cos(a) * d * 1.15, y = cy + Math.sin(a) * d * .78; road += `M${cx} ${cy}Q${((cx + x) / 2 + gs() * 20).toFixed(1)} ${((cy + y) / 2 + gs() * 14).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let i = 0; i < 10; i++) dot(x + gs() * 13, y + gs() * 9, i < 1 ? 0 : i < 4 ? 1 : 2);
  }
  for (let i = 0; i < 16; i++) dot(cx + (r() - .5) * 230, cy + (r() - .5) * 180, 2);
  return `<g class="lights" fill="none" stroke-linecap="round"><ellipse cx="${cx}" cy="${cy}" rx="92" ry="62" fill="url(#${glow})"/><path d="${road}" stroke="#F0B45C" stroke-width="1.600" stroke-dasharray="1 5" opacity=".6"/><path d="${b[2].join('')}" stroke="#E9A94E" stroke-width="2.800"/><path d="${b[1].join('')}" stroke="#FFCF85" stroke-width="4"/><path d="${b[0].join('')}" stroke="#FFF4DA" stroke-width="5.600"/></g>`;
}
let mapN = 0;
function mapSvg(n) {
  const nine = n === 9, H = nine ? 925 : 660, ids = E.onMap(n).map(c => c.id), pre = 'n' + ++mapN + '-', F = A.FOREIGN, land = id => E.country(id).land;
  const all = ids.map(id => A.shape(A.TILES[id].v)).join('');
  let h = `<svg class="map" viewBox="0 0 1100 ${H}" role="img" aria-label="${nine ? L('A kontinens kilenc országa', 'The nine countries of the continent') : L('A kontinens hat országa', 'The six countries of the continent')}"><defs><radialGradient id="${pre}g"><stop offset="0" stop-color="#FFC873" stop-opacity=".55"/><stop offset=".45" stop-color="#F0A84A" stop-opacity=".2"/><stop offset="1" stop-color="#F0A84A" stop-opacity="0"/></radialGradient></defs>`;
  h += `<g class="grat" fill="none" stroke="#8FB0D0" stroke-width="1.200" opacity=".16">${[90, 300, 510, 720, 930, 1090].map(x => `<path d="M${x} -40Q${x + (x - 550) * .16} ${H / 2} ${x} ${H + 40}"/>`).join('')}${[...Array(nine ? 5 : 4)].map((_, i) => `<path d="M-60 ${60 + i * 200}Q550 ${20 + i * 200} 1160 ${60 + i * 200}"/>`).join('')}</g>`;
  h += `<path d="${all}" fill="none" stroke="#7FA3C7" stroke-width="18" stroke-linejoin="round" opacity=".13"/><path d="${all}" fill="none" stroke="#7FA3C7" stroke-width="8" stroke-linejoin="round" opacity=".22"/>`;
  for (const id of ids) {
    const T = A.TILES[id], d = A.shape(T.v), c = LANDC[land(id)], [x, y] = T.c;
    h += `<g class="tile" data-c="${id}" tabindex="0" role="button" aria-label="${E.country(id).name}"><clipPath id="${pre + id}"><path d="${d}"/></clipPath><g class="land"><path d="${d}" fill="${GROUND[id] || c[0]}"/><g clip-path="url(#${pre + id})" fill="none" stroke="#fff" stroke-width="1.600" opacity=".13">${relief[land(id)](x, y)}</g></g><path class="rim" d="${d}" fill="none" stroke="#9DB4CB" stroke-width="2" stroke-linejoin="round"/></g>`;
  }
  const W = [...A.LINES.filter(l => l.every(c => ids.includes(c))).map(([a, b]) => [A.cityPos(a), A.cityPos(b)]), ...['szelfok', 'kagylopart', ...(nine ? ['kodrev'] : [])].map(c => [A.cityPos(c), F])].map(([a, b]) => A.wire(a, b)).join('');
  h += `<g class="wires" fill="none"><path d="${W}" stroke="#9DB4CB" stroke-width="1.800" opacity=".45"/><path class="amp" d="${W}" stroke="#FFCF85" stroke-width="2.600" stroke-dasharray="2 46" stroke-linecap="round"/></g>`;
  h += `<g transform="translate(${F[0]} ${F[1]})"><circle r="25" fill="#1B2E47" stroke="#9DB4CB" stroke-width="2"/><g transform="translate(-15 -15) scale(1.25)">${ln(K.plug, '#DCE6F0')}</g><text class="lbl" y="50" text-anchor="middle">${L('Külföld', 'Abroad')}</text></g>`;
  h += '<g class="own" fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"></g>';
  for (const id of ids) h += `<g class="live" data-live="${id}" pointer-events="none"><g class="sky"></g>${lights(id, pre + 'g')}<g class="plants"></g><g class="tag"></g><g class="pop"></g></g>`;
  return h + '<g class="fxlayer" pointer-events="none"></g></svg>';
}
/* Erőművek: rendezett sorban, típusonként egy jelvény és a darabszám */
function plantsSvg(id, cnt, w) {
  const [x, y] = T0(id), T = E.ORDER.filter(t => cnt[t]), two = T.length > 5, per = two ? Math.ceil(T.length / 2) : T.length;
  return T.map((t, i) => {
    const row = i < per ? 0 : 1, k = row ? T.length - per : per, px = x + ((row ? i - per : i) - (k - 1) / 2) * 54, py = y + (two ? 54 + row * 54 : 84), n = cnt[t];
    return `<g class="plant p-${t}" data-t="${t}" style="${t === 'wind' && w ? `--spd:${(3.6 - 3 * w.wind).toFixed(2)}s` : ''}" transform="translate(${px} ${py})"><g><rect x="-23" y="-23" width="46" height="46" rx="10" fill="${TC[t]}" stroke="#101C2C" stroke-width="3"/><g transform="translate(-16.800 -16.800) scale(1.4)">${ln(G[t], on(t), 2)}</g></g>${n > 1 ? `<g transform="translate(19 -19)"><circle r="14" fill="#fff" stroke="#101C2C" stroke-width="2.500"/><text class="cnt" y="6" text-anchor="middle">${n}</text></g>` : ''}</g>`;
  }).join('');
}
function skySvg(id, w) {
  const [x, y] = T0(id), put = (k, a, col) => `<g transform="translate(${x + a - 18} ${y - 74}) scale(1.5)">${ln(K[k], col, 1.9)}</g>`; let h = '';
  if (w.sun >= 0.6) h += put('sun', 122, '#FFCF85'); else if (w.sun <= 0.5) h += put(w.hydro >= 0.8 ? 'rain' : 'cloud', 122, '#B9CBDD');
  if (w.wind >= 0.7) h += put('wind', -114, '#B9CBDD'); return h;
}
const medals = (id, list) => { const [x, y] = T0(id); return list.map((pid, i) => `<g class="medal" transform="translate(${x - 112} ${y + 4 - i * 40 + (list.length > 1 ? 14 : 0)})"><circle r="18" fill="#101C2C" stroke="#F2B441" stroke-width="2"/><g transform="translate(-12 -12)">${ln(K[E.project(pid).icon], '#F2B441')}</g></g>`).join(''); };
const keys = ['TC', 'sprite', 'eventArt', 'mapSvg', 'plantsSvg', 'skySvg', 'medals', 'LANDC', 'spark'], classic = {}; for (const k of keys) classic[k] = A[k];
const modern = { TC, sprite, eventArt, mapSvg, plantsSvg, skySvg, medals, LANDC, spark: 'M-6 0A6 6 0 1 0 6 0A6 6 0 1 0 -6 0Z' };
/* A választás eszközönként él, mint a nyelv: egy online szobában mindenki a sajátját látja */
const known = m => m === 'klasszikus' || m === 'modern', U = window.SessionUtil, asked = new URLSearchParams(location.search).get('design'), saved = U.store.get('design');
const Design = window.Design = { mode: '', set(m) { this.mode = m; Object.assign(A, m === 'modern' ? modern : classic); document.documentElement.classList.toggle('mod', m === 'modern'); const c = document.querySelector('meta[name=theme-color]'); if (c) c.content = m === 'modern' ? '#0F1C2E' : '#0E4A50'; } };
Design.set(known(asked) ? asked : known(saved) ? saved : 'klasszikus');
})();
