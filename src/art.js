/* Rajzok: erőművek, eseménykártya-ikonok, térkép. Minden SVG, külső kép nincs. */
(function () {
'use strict';
const INK = '#0B2B33', PAPER = '#F4F8F3';
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const TC = { atom: '#7A4FBF', gas: '#F08A24', coal: '#5A626B', hydro: '#2C6FCB', wind: '#5BB5E8', sun: '#FFC629', batt: '#35A66B', therm: '#D9478F', bio: '#6E9B1F', oil: '#8A5A2B', bonus: '#9CC55A', geo: '#E4412B', fuzio: '#C9A8FF' };

/* Erőművek 80×80-as dobozban, a talpvonal y=72 */
const SPR = {
  atom: `<g class="steam"><circle cx="24" cy="20" r="7" fill="#fff" ${S}/><circle cx="34" cy="12" r="9" fill="#fff" ${S}/></g>
    <path d="M12 72 Q20 48 15 30 H37 Q32 48 40 72Z" fill="#E9E2F6" ${S}/><path d="M16.500 38 H35.500 L34.700 46 H17.300Z" fill="${TC.atom}"/>
    <path d="M44 72 V52 A13 13 0 0 1 70 52 V72Z" fill="${TC.atom}" ${S}/><circle cx="57" cy="55" r="4.500" fill="#FFC629" ${S}/>`,
  gas: `<path class="flame" d="M24 22 Q16 14 24 3 Q26 9 30 9 Q32 17 24 22Z" fill="#E4412B" ${S}/>
    <path d="M18 72 L21 24 H28 L31 72Z" fill="#FBD9B0" ${S}/><path d="M20 40 H29.300 M19.300 52 H30" ${S}/>
    <circle cx="54" cy="50" r="17" fill="${TC.gas}" ${S}/><path d="M43 63 L39 72 M65 63 L69 72 M37 50 H71" ${S} fill="none"/>`,
  coal: `<g class="smoke"><circle cx="24" cy="15" r="7" fill="#8D949B" ${S}/><circle cx="35" cy="9" r="6" fill="#A9AFB4" ${S}/></g>
    <path d="M18 72 V24 H28 V72Z M33 72 V32 H42 V72Z" fill="#E4412B" ${S}/><path d="M18 32 H28 M33 40 H42" stroke="#fff" stroke-width="5"/>
    <path d="M12 72 V50 H48 V72Z" fill="${TC.coal}" ${S}/><path d="M46 72 L56 56 L62 61 L74 72Z" fill="#2B3238" ${S}/><path d="M19 58 H25 M32 58 H38" stroke="#FFC629" stroke-width="5"/>`,
  hydro: `<path d="M6 44 H44 V72 H6Z" fill="${TC.hydro}" ${S}/><path class="flow" d="M10 52 H40 M10 60 H40" stroke="#BFE0FF" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M38 28 H52 L66 72 H38Z" fill="#DDE4E6" ${S}/><path class="fall" d="M52 40 L61 72 M47 40 L52 72" stroke="#5BB5E8" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M58 72 Q66 63 76 72Z" fill="#BFE0FF" ${S}/><path d="M34 28 H56" ${S}/>`,
  wind: `<path d="M37 72 L39 32 H41 L43 72Z" fill="#fff" ${S}/><g class="rotor"><g><path d="M40 30 Q47 14 40 1 Q34 14 40 30Z" fill="${TC.wind}" ${S}/></g><g transform="rotate(120 40 30)"><path d="M40 30 Q47 14 40 1 Q34 14 40 30Z" fill="${TC.wind}" ${S}/></g><g transform="rotate(240 40 30)"><path d="M40 30 Q47 14 40 1 Q34 14 40 30Z" fill="${TC.wind}" ${S}/></g></g><circle cx="40" cy="30" r="4" fill="${INK}"/>`,
  sun: `<path d="M38 72 V54 M26 72 H52" ${S} fill="none"/><path d="M8 58 L20 30 H70 L62 58Z" fill="#23508F" ${S}/><path d="M24 58 L34 30 M42 58 L50 30 M13 45 H67" stroke="#9CC9F5" stroke-width="2" fill="none"/>
    <path class="glint" d="M14 56 L25 31 H32 L21 56Z" fill="#fff" opacity=".75"/><circle cx="62" cy="16" r="8" fill="${TC.sun}" ${S}/>`,
  therm: `<g class="steam"><circle cx="26" cy="18" r="7" fill="#fff" ${S}/><circle cx="37" cy="10" r="8" fill="#fff" ${S}/></g>
    <path d="M18 72 L22 30 H34 L38 72Z" fill="#F9D3E4" ${S}/><path d="M20.500 44 H35.500 M19.500 56 H36.500" ${S}/><path d="M38 60 H46" ${S} style="stroke-width:6"/><path d="M44 72 V48 Q58 36 72 48 V72Z" fill="${TC.therm}" ${S}/>
    <path class="flick" d="M52 66 q-4 -5 0 -9 M58 66 q-4 -5 0 -9 M64 66 q-4 -5 0 -9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  bio: `<g class="steam"><circle cx="63" cy="14" r="6" fill="#DDEBC2" ${S}/><circle cx="70" cy="7" r="5" fill="#DDEBC2" ${S}/></g><path d="M56 72 V22 H67 V72Z" fill="#fff" ${S}/><path d="M56 32 H67" stroke="${TC.bio}" stroke-width="6"/>
    <path d="M10 72 V42 L32 28 L54 42 V72Z" fill="${TC.bio}" ${S}/><path d="M32 66 V50 M32 58 Q20 58 20 47 Q32 47 32 58 M32 53 Q43 53 43 43 Q32 43 32 53" fill="#DDF0B8" ${S} style="stroke-width:2.400"/>`,
  oil: `<path d="M8 72 H72" ${S}/><path d="M28 72 L38 34 L48 72 M32 58 H44" fill="none" ${S}/><g class="pump"><path d="M16 38 L60 26" stroke="${TC.oil}" stroke-width="7" stroke-linecap="round"/><path d="M12 30 Q6 40 14 50 L20 34Z" fill="#E4412B" ${S}/><circle cx="60" cy="27" r="7" fill="${TC.oil}" ${S}/></g><circle cx="38" cy="33" r="4" fill="${INK}"/>
    <path d="M56 72 V54 H74 V72Z" fill="#2B3238" ${S}/><path d="M56 60 H74 M56 66 H74" stroke="#8D949B" stroke-width="2"/>`,
  batt: `<path d="M22 24 H32 V17 H22Z M48 24 H58 V17 H48Z" fill="${INK}"/><rect x="12" y="24" width="56" height="48" rx="6" fill="#E3F3E8" ${S}/><rect class="level" x="17" y="42" width="46" height="25" rx="2" fill="${TC.batt}"/>
    <path d="M43 31 L31 50 H40 L36 65 L50 45 H41Z" fill="#FFC629" ${S}/>`,
};
const sprite = (t, cls) => `<svg class="spr ${cls || ''}" viewBox="0 0 80 80" aria-hidden="true">${SPR[t]}</svg>`;

/* Gyufacímke-ikonok az eseményekhez, 100×100 */
const IC = {
  sun: ['#F2B705', `<g class="spin">${[...Array(12)].map((_, i) => `<path d="M50 6 L55 24 H45Z" fill="#fff" transform="rotate(${i * 30} 50 50)"/>`).join('')}</g><circle cx="50" cy="50" r="21" fill="#E4412B" ${S}/>`],
  snow: ['#2C7BE5', `<g class="spin" stroke="#fff" stroke-width="7" stroke-linecap="round">${[0, 60, 120].map(a => `<path transform="rotate(${a} 50 50)" d="M50 10 V90 M38 18 L50 30 L62 18 M38 82 L50 70 L62 82" fill="none"/>`).join('')}</g>`],
  wind: ['#1C8C8C', `<g class="sway" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"><path d="M10 38 H62 A12 12 0 1 0 50 24"/><path d="M10 56 H80 A12 12 0 1 1 68 70"/><path d="M10 74 H44"/></g>`],
  drop: ['#2C6FCB', `<path class="bob" d="M50 10 Q80 48 80 63 A30 28 0 0 1 20 63 Q20 48 50 10Z" fill="#BFE0FF" ${S}/><path d="M34 64 A17 17 0 0 0 50 80" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>`],
  gas: ['#F08A24', `<path class="flick" d="M52 8 Q84 42 76 68 A27 25 0 0 1 24 68 Q20 48 38 34 Q40 48 48 48 Q60 32 52 8Z" fill="#E4412B" ${S}/><path d="M50 56 Q64 70 58 82 A10 10 0 0 1 41 80 Q40 68 50 56Z" fill="#FFC629"/>`],
  coal: ['#5A626B', `<path d="M14 40 H86 L76 72 H24Z" fill="#E4412B" ${S}/><path d="M20 40 L32 20 L46 30 L60 16 L80 40Z" fill="#2B3238" ${S}/><circle cx="34" cy="80" r="9" fill="#fff" ${S}/><circle cx="66" cy="80" r="9" fill="#fff" ${S}/>`],
  leaf: ['#1E9E6A', `<path class="sway" d="M20 82 Q8 24 84 16 Q86 84 34 74" fill="#C6E48B" ${S}/><path d="M16 90 Q34 58 66 36" fill="none" ${S}/>`],
  atom: ['#7A4FBF', `<g class="spin" fill="none" stroke="#fff" stroke-width="5"><ellipse cx="50" cy="50" rx="40" ry="15"/><ellipse cx="50" cy="50" rx="40" ry="15" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="40" ry="15" transform="rotate(120 50 50)"/></g><circle cx="50" cy="50" r="9" fill="#FFC629" ${S}/>`],
  batt: ['#1E9E6A', `<rect x="26" y="24" width="48" height="64" rx="7" fill="#fff" ${S}/><path d="M40 24 V14 H60 V24" fill="${INK}"/><path class="flick" d="M54 34 L36 58 H49 L44 80 L65 52 H51Z" fill="#FFC629" ${S}/>`],
  crane: ['#F2B705', `<path d="M34 90 V18 H42 V90 M20 90 H56" fill="none" ${S}/><path d="M12 26 H90 M38 10 L88 26 M38 10 L14 26 M38 10 V20" fill="none" ${S}/><g class="hoist"><path d="M74 26 V54" ${S}/><rect x="62" y="54" width="24" height="18" fill="#E4412B" ${S}/></g>`],
  plug: ['#E4412B', `<g class="sway"><path d="M50 60 V80 Q50 92 34 92 H8" fill="none" ${S} style="stroke-width:6"/><path d="M28 30 H72 V44 A22 20 0 0 1 28 44Z" fill="#FFC629" ${S}/><path d="M38 30 V12 M62 30 V12" ${S} style="stroke-width:7"/></g>`],
  ball: ['#1C8C8C', `<g class="spin"><circle cx="50" cy="50" r="34" fill="#fff" ${S}/><path d="M50 36 L63 46 L58 61 H42 L37 46Z" fill="${INK}"/><path d="M50 36 V17 M63 46 L82 41 M58 61 L70 77 M42 61 L30 77 M37 46 L18 41" ${S}/></g>`],
  car: ['#2C7BE5', `<g class="bob"><path d="M10 66 V50 L26 46 L36 28 H66 L78 46 L90 50 V66Z" fill="#C6E48B" ${S}/><path d="M34 46 L41 34 H50 V46Z M55 34 H63 L71 46 H55Z" fill="#fff" ${S}/><circle cx="30" cy="68" r="10" fill="${INK}"/><circle cx="72" cy="68" r="10" fill="${INK}"/><circle cx="30" cy="68" r="4" fill="#fff"/><circle cx="72" cy="68" r="4" fill="#fff"/></g>`],
  paw: ['#F08A24', `<g class="bob"><ellipse cx="50" cy="64" rx="22" ry="18" fill="#fff" ${S}/><ellipse cx="22" cy="44" rx="9" ry="12" fill="#fff" ${S}/><ellipse cx="40" cy="27" rx="9" ry="13" fill="#fff" ${S}/><ellipse cx="60" cy="27" rx="9" ry="13" fill="#fff" ${S}/><ellipse cx="78" cy="44" rx="9" ry="12" fill="#fff" ${S}/></g>`],
  coin: ['#7A4FBF', `<g class="bob"><circle cx="50" cy="50" r="34" fill="#FFC629" ${S}/><circle cx="50" cy="50" r="25" fill="none" ${S}/><path d="M53 34 L41 53 H50 L46 67 L60 47 H51Z" fill="${INK}"/></g>`],
};
const eventArt = icon => {
  const [bg, g] = IC[icon] || IC.plug;
  return { bg, svg: `<svg viewBox="0 0 100 100" aria-hidden="true">${g}</svg>` };
};
const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#FFC629" stroke="#0B2B33" stroke-width="2"/><path d="M13 5.500 L8 13 H11.500 L10.500 18.500 L16 11 H12.300Z" fill="#0B2B33"/></svg>';
const UI = {
  sound: '<path d="M4 9 H8 L13 5 V19 L8 15 H4Z"/><path d="M16 9 A4 4 0 0 1 16 15 M18.500 6.500 A8 8 0 0 1 18.500 17.500"/>', mute: '<path d="M4 9 H8 L13 5 V19 L8 15 H4Z"/><path d="M16 9.500 L21 14.500 M21 9.500 L16 14.500"/>',
  music: '<path d="M9 18 V6 L19 4 V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>', nomusic: '<path d="M9 18 V6 L19 4 V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/><path d="M3 3 L21 21"/>',
  look: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500 A8.500 8.500 0 0 1 12 20.500Z" fill="currentColor"/>',
  help: '<path d="M9 9 A3 3 0 1 1 12 12.500 V14.500"/><path d="M12 18 V18.200"/><circle cx="12" cy="12" r="9.500"/>', exit: '<path d="M10 4 H5 V20 H10 M14 8 L18.500 12 L14 16 M18 12 H9"/>',
  check: '<path d="M5 12.500 L10 17.500 L19 7"/>', dots: '<path d="M6 12 V12.100 M12 12 V12.100 M18 12 V12.100"/>', off: '<path d="M4 8 A12 12 0 0 1 20 8 M7.500 12 A7 7 0 0 1 16.500 12 M12 17 V17.100 M4 4 L20 20"/>',
  w_sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3 V5 M12 19 V21 M3 12 H5 M19 12 H21 M5.600 5.600 L7 7 M17 17 L18.400 18.400 M5.600 18.400 L7 17 M17 7 L18.400 5.600"/>', w_wind: '<path d="M3 9 H14 A3 3 0 1 0 11 6 M3 13 H18 A3 3 0 1 1 15 16 M3 17 H9"/>', w_hydro: '<path d="M12 3 Q18.500 11 18.500 15 A6.500 6 0 0 1 5.500 15 Q5.500 11 12 3Z"/>',
  plug: '<path d="M9 3 V8 M15 3 V8 M6 8 H18 V11 A6 6 0 0 1 6 11Z M12 17 V21"/>', trophy: '<path d="M7 4 H17 V10 A5 5 0 0 1 7 10Z M7 6 H4 A3 3 0 0 0 7 10 M17 6 H20 A3 3 0 0 1 17 10 M12 15 V19 M8 20 H16"/>',
};
const icon = (n, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${UI[n]}</svg>`;

/* ---------- Térkép ---------- */
const V = { A: [58, 84], B: [350, 52], C: [674, 62], D: [930, 96], E: [36, 338], F: [358, 330], G: [664, 344], H: [962, 336], I: [82, 604], J: [340, 618], K: [682, 606], L: [908, 586], M: [56, 868], N: [352, 884], O: [668, 872], P: [934, 850] };
const TILES = { sziklavar: { v: 'ABFE', c: [205, 206] }, fenyves: { v: 'EFJI', c: [205, 478] }, ronasag: { v: 'BCGF', c: [511, 204] }, napfold: { v: 'FGKJ', c: [511, 482] }, szelfok: { v: 'CDHG', c: [816, 214] }, kagylopart: { v: 'GHLK', c: [812, 474] },
  jegorom: { v: 'IJNM', c: [205, 744] }, kalaszfold: { v: 'JKON', c: [511, 750] }, kodrev: { v: 'KLPO', c: [806, 740] } };
const LANDC = { mountain: ['#8FB8A6', '#5E8C7C'], plain: ['#C9D96B', '#93A63C'], coast: ['#F1D98A', '#C2A24B'] };
const FOREIGN = [1040, 344];
function edge(a, b) { // közös, egyszer kisorsolt hullámos határ
  const key = a < b ? a + b : b + a, p = V[key[0]], q = V[key[1]]; let seed = 0; for (const c of key) seed = seed * 31 + c.charCodeAt(0);
  const r = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647 - 0.5; }; let pts = [p, q], amp = 46;
  for (let k = 0; k < 4; k++) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [x1, y1] = pts[i - 1], [x2, y2] = pts[i], l = Math.hypot(x2 - x1, y2 - y1) || 1, d = r() * amp; o.push([(x1 + x2) / 2 - (y2 - y1) / l * d, (y1 + y2) / 2 + (x2 - x1) / l * d], pts[i]); } pts = o; amp *= 0.52; }
  return a < b ? pts : pts.slice().reverse();
}
function shape(vs) { let pts = []; for (let i = 0; i < 4; i++) pts = pts.concat(edge(vs[i], vs[(i + 1) % 4]).slice(0, -1)); return 'M' + pts.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L') + 'Z'; }
const decor = {
  mountain: (x, y) => [[-34, -62, 1.2], [64, -66, 1.15], [104, -36, .85]].map(([a, b, k]) => `<g transform="translate(${x + a} ${y + b}) scale(${k})"><path d="M-34 24 L0 -30 L34 24Z" fill="#5E8C7C"/><path d="M0 -30 L-13 -9 L-4 -13 L2 -5 L8 -12 L13 -9Z" fill="#fff"/><path d="M0 -30 L34 24 H8Z" fill="#0B2B33" opacity=".14"/></g>`).join(''),
  plain: (x, y) => [-84, -58, 70, 96].map((b, i) => `<path d="M${x - 118 + i * 9} ${y + b} q30 -9 60 0 t60 0 t60 0 t44 0" fill="none" stroke="#93A63C" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 15"/>`).join(''),
  coast: (x, y) => [[-34, -56], [112, -58]].map(([a, b]) => `<g transform="translate(${x + a} ${y + b})"><path d="M0 22 Q4 4 0 -8" fill="none" stroke="#8A6A2E" stroke-width="5" stroke-linecap="round"/><path d="M0 -8 q-16 -12 -26 2 q14 -4 26 -2 q-6 -18 8 -22 q-2 10 -8 22 q18 -12 26 4 q-14 -6 -26 -4z" fill="#2F9E64"/></g>`).join(''),
};
const SPOTS = { atom: [-90, 34], gas: [-104, 98], coal: [-54, 102], therm: [-2, 104], bio: [-2, 104], oil: [-2, 104], hydro: [100, 30], wind: [-92, -30], sun: [50, 102], batt: [104, 98] };
const city = (x, y) => `<g class="city" transform="translate(${x} ${y})"><path d="M-30 26 V-4 H-14 V26Z M-14 26 V-24 H4 V26Z M4 26 V-10 H18 V26Z M18 26 V4 H32 V26Z" fill="${PAPER}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><g class="win"><path d="M-25 4 H-19 M-25 14 H-19 M-9 -15 H-1 M-9 -5 H-1 M-9 5 H-1 M-9 15 H-1 M9 -1 H13 M9 9 H13 M9 18 H13 M23 12 H27 M23 20 H27" stroke-width="5"/></g></g>`;
const cityPos = c => [TILES[c].c[0] + 18, TILES[c].c[1] + 6];
const LINES = [['sziklavar', 'ronasag'], ['ronasag', 'szelfok'], ['fenyves', 'napfold'], ['napfold', 'kagylopart'], ['sziklavar', 'fenyves'], ['ronasag', 'napfold'], ['szelfok', 'kagylopart'], ['fenyves', 'jegorom'], ['napfold', 'kalaszfold'], ['kagylopart', 'kodrev'], ['jegorom', 'kalaszfold'], ['kalaszfold', 'kodrev']];
function wire(p, q) { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2 + 20; return `M${p[0]} ${p[1] + 14}Q${mx} ${my + 14} ${q[0]} ${q[1] + 14}`; }
/* Színátmenet a határoknál: a szomszéd színe egyre halványabb sávokban (szűrő nélkül, hogy telefonon is gyors maradjon).
   A határvonalon fele-fele a keverék, onnan BLEND egységnyire fogy el. */
const BLEND = 38, STEPS = 12; let mapN = 0;
function blend(id, col, ids) {
  const vs = TILES[id].v; let h = '';
  for (const o of ids) {
    const c = LANDC[window.Engine.country(o).land][0], w = TILES[o].v, m = [...vs].filter(v => w.includes(v)); if (o === id || c === col || m.length < 2) continue;
    const d = 'M' + edge(m[0], m[1]).map(p => p.map(n => n.toFixed(1)).join(' ')).join('L'), f = k => 0.5 * (1 - Math.sin(Math.PI / 2 * k / STEPS)); // összesített fedés a k. sávig
    for (let k = STEPS; k > 0; k--) h += `<path d="${d}" stroke="${c}" stroke-width="${(2 * BLEND * k / STEPS).toFixed(1)}" stroke-opacity="${(1 - (1 - f(k - 1)) / (1 - f(k))).toFixed(4)}"/>`;
  }
  return h;
}
function mapSvg(n) { // 6 vagy 9 ország
  const nine = n === 9, H = nine ? 925 : 660, ids = window.Engine.onMap(n).map(c => c.id);
  const pre = 'm' + ++mapN + '-';
  let h = `<svg class="map" viewBox="0 0 1100 ${H}" role="img" aria-label="${nine ? window.I18n.L('A kontinens kilenc országa', 'The nine countries of the continent') : window.I18n.L('A kontinens hat országa', 'The six countries of the continent')}"><g class="waves" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".28">${(nine ? [[985, 90], [30, 24], [470, 24], [1000, 210], [1010, 520], [1000, 700], [14, 520], [6, 740], [300, 914], [980, 880], [590, 914]] : [[985, 90], [30, 24], [470, 24], [1000, 210], [1010, 520], [300, 648], [960, 640], [14, 520], [590, 646]]).map(([x, y]) => `<path d="M${x} ${y} q9 -9 18 0 t18 0 t18 0"/>`).join('')}</g>`;
  for (const id of ids) { const d = shape(TILES[id].v), c = LANDC[window.Engine.country(id).land]; h += `<path d="${d}" transform="translate(0 15)" fill="${INK}" opacity=".9"/>`; }
  for (const id of ids) {
    const T = TILES[id], C = window.Engine.country(id), c = LANDC[C.land], [x, y] = T.c;
    h += `<g class="tile" data-c="${id}" tabindex="0" role="button" aria-label="${C.name}"><clipPath id="${pre + id}"><path d="${shape(T.v)}"/></clipPath><g class="land"><path d="${shape(T.v)}" fill="${c[0]}"/><g clip-path="url(#${pre + id})" fill="none" stroke-linejoin="round" stroke-linecap="round">${blend(id, c[0], ids)}</g></g><path class="rim" d="${shape(T.v)}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${decor[C.land](x, y)}</g>`;
  }
  h += `<g class="wires" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round">${LINES.filter(l => l.every(c => ids.includes(c))).map(([a, b]) => `<path d="${wire(cityPos(a), cityPos(b))}"/>`).join('')}<path d="${wire(cityPos('szelfok'), FOREIGN)}"/><path d="${wire(cityPos('kagylopart'), FOREIGN)}"/>${nine ? `<path d="${wire(cityPos('kodrev'), FOREIGN)}"/>` : ''}</g>`;
  h += `<g transform="translate(${FOREIGN[0]} ${FOREIGN[1]})"><path d="M-30 26 V6 L0 -18 L30 6 V26Z" fill="#E4412B" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M3 -6 L-8 10 H0 L-4 22 L10 4 H2Z" fill="#FFC629" stroke="${INK}" stroke-width="2"/><text class="lbl" y="52" text-anchor="middle">${window.I18n.L('Külföld', 'Abroad')}</text></g>`;
  h += '<g class="own" fill="none" stroke-linejoin="round" pointer-events="none"></g>'; // a saját ország kerete, minden szomszéd fölött
  for (const id of ids) { const [x, y] = T0(id); h += `<g class="live" data-live="${id}" pointer-events="none"><g class="sky"></g>${city(...cityPos(id))}<g class="plants"></g><g class="tag"></g><g class="pop"></g></g>`; }
  return h + '<g class="fxlayer" pointer-events="none"></g></svg>';
}
const T0 = id => TILES[id].c;
/* Erőművek a térképen: típusonként legfeljebb három példány látszik, fölötte szám */
function plantsSvg(id, cnt, w) {
  const [x, y] = T0(id); let h = '', num = '';
  for (const t of ['wind', 'atom', 'hydro', 'gas', 'coal', 'therm', 'bio', 'oil', 'sun', 'batt']) {
    const n = cnt[t] || 0; if (!n) continue; const [a, b] = SPOTS[t], k = Math.min(n, 3);
    const sp = t === 'wind' && w ? `--spd:${(3.6 - 3 * w.wind).toFixed(2)}s` : '';
    h += `<g class="plant p-${t}" data-t="${t}" style="${sp}" transform="translate(${x + a} ${y + b})">`;
    for (let i = k - 1; i >= 0; i--) h += `<g transform="translate(${-34 + i * 13 - (k - 1) * 6} ${-56 - i * 5}) scale(${0.92 - i * 0.05})">${SPR[t]}</g>`;
    if (n > 1) num += `<g transform="translate(${x + a + 28} ${y + b - 40})"><circle r="14" fill="${INK}"/><text class="cnt" y="6" text-anchor="middle">${n}</text></g>`; h += '</g>';
  }
  return h + num;
}
function skySvg(id, w) {
  const [x, y] = T0(id), X = x + 104, Y = y - 66; let h = '';
  if (w.sun >= 0.6) h += `<g transform="translate(${X} ${Y})"><g class="spin">${[...Array(8)].map((_, i) => `<path d="M0 -${w.sun >= 0.8 ? 31 : 27} L5 -19 H-5Z" fill="#E4412B" transform="rotate(${i * 45})"/>`).join('')}</g><circle r="17" fill="#FFC629" stroke="${INK}" stroke-width="3"/></g>`;
  if (w.sun <= 0.5) h += `<g class="cloud"><path d="M${X - 30} ${Y + 12} a13 13 0 0 1 4 -25 a18 18 0 0 1 34 -4 a14 14 0 0 1 14 29z" fill="${w.sun <= 0.3 ? '#C3CCD1' : '#fff'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${w.hydro >= 0.8 ? `<path class="rain" d="M${X - 20} ${Y + 20} l-4 11 M${X - 4} ${Y + 20} l-4 11 M${X + 12} ${Y + 20} l-4 11" stroke="#2C6FCB" stroke-width="4" stroke-linecap="round"/>` : ''}</g>`;
  if (w.wind >= 0.7) h += `<g class="gust" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M${x - 40} ${y - 62} h44 a8 8 0 1 0 -8 -9"/><path d="M${x - 26} ${y - 46} h56"/></g>`;
  return h;
}
/* Nagyberuházások jelvényei a város mellett */
const medals = (id, list) => { const [x, y] = T0(id); return list.map((pid, i) => { const [bg, g] = IC[window.Engine.project(pid).icon]; return `<g class="medal" transform="translate(${x - 40} ${y + 24 - i * 38})"><circle r="19" fill="${bg}" stroke="${INK}" stroke-width="3"/><g transform="translate(-12 -12) scale(.24)">${g}</g></g>`; }).join(''); };
window.Art = { medals, INK, TC, SPR, sprite, eventArt, COIN, icon, mapSvg, plantsSvg, skySvg, TILES, cityPos, FOREIGN, wire, LINES, SPOTS, LANDC, shape, spark: 'M3 -16 L-10 3 H-1 L-5 17 L10 -3 H1Z' };
})();
