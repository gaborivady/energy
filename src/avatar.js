/* Avatárok: igazolványkép-szerű mellkép, néhány számból rajzolva. Kép nem utazik a hálózaton, csak a beállítások. */
(function () {
'use strict';
const INK = '#0B2B33', S = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const SKIN = ['#FBE0C8', '#F1C39B', '#D99E6C', '#A86B42', '#6B4028'], HAIR = ['#2A2524', '#6B4226', '#E3B655', '#C2562B', '#B9BEC3'];
const CLOTH = ['#E4412B', '#F08A24', '#FFC629', '#1E9E6A', '#2C7BE5', '#7A4FBF', '#F4F8F3', '#1B1D21'];
/* g: nem (0 férfi, 1 nő), s: bőr, h: hajszín, l: hajhossz, c: sapka (0 nincs), v: napszemüveg, r: ruha */
const SIZE = { g: 2, s: 5, h: 5, l: 3, c: 4, v: 2, r: 8 };
const clean = o => { const a = {}; for (const k in SIZE) { const n = o && Math.floor(+o[k]); a[k] = n >= 0 && n < SIZE[k] ? n : 0; } return a; };
const random = g => { const a = {}; for (const k in SIZE) a[k] = Math.floor(Math.random() * SIZE[k]); if (Math.random() < 0.35) a.c = 0; a.v = Math.random() < 0.3 ? 1 : 0; if (g !== undefined) a.g = g; return a; };
const HAT = ['', // 1 baseballsapka, 2 kötött sapka, 3 védősisak
  `<path d="M33 52 Q32 17 60 17 Q88 17 87 52Z" fill="#E4412B" ${S}/><path d="M60 17 Q50 30 50 50 M60 17 Q70 30 70 50" fill="none" ${S} stroke-opacity=".45"/><path d="M33 52 Q60 40 88 50 Q104 54 101 60 Q80 51 33 57Z" fill="#B92F1C" ${S}/><circle cx="60" cy="17" r="2.600" fill="${INK}"/>`,
  `<circle cx="60" cy="13" r="7" fill="#fff" ${S}/><path d="M33 50 Q32 17 60 17 Q88 17 87 50Z" fill="#2C7BE5" ${S}/><path d="M36 35 H84" stroke="#fff" stroke-width="5"/><rect x="29" y="43" width="62" height="13" rx="6" fill="#fff" ${S}/><path d="M40 44 V55 M50 44 V55 M60 44 V55 M70 44 V55 M80 44 V55" stroke="${INK}" stroke-opacity=".3" stroke-width="2"/>`,
  `<path d="M32 50 Q31 16 60 16 Q89 16 88 50Z" fill="#FFC629" ${S}/><path d="M53 17 Q52 32 53 48 H67 Q68 32 67 17 Q60 14 53 17Z" fill="#FFE08A" ${S}/><path d="M28 48 H92 Q97 49 95 54 Q60 50 25 54 Q23 49 28 48Z" fill="#FFC629" ${S}/>`];
function svg(o, bg, cls) {
  const a = clean(o), f = a.g === 1, sk = SKIN[a.s], ha = HAIR[a.h], cl = CLOTH[a.r], hat = a.c > 0;
  const body = f ? 'M15 142 Q16 116 42 109 L51 105 Q60 114 69 105 L78 109 Q104 116 105 142Z' : 'M7 142 Q8 114 38 107 L49 103 Q60 112 71 103 L82 107 Q112 114 113 142Z';
  const neck = f ? 'M52 84 V106 Q60 120 68 106 V84Z' : 'M49 84 V104 Q60 118 71 104 V84Z';
  const back = a.l === 0 ? '' : a.l === 1 ? (f ? 'M31 60 Q27 23 60 23 Q93 23 89 60 L91 90 Q84 97 74 94 H46 Q36 97 29 90Z' : 'M33 60 Q30 25 60 25 Q90 25 87 60 V80 Q83 86 76 84 H44 Q37 86 33 80Z')
    : (f ? 'M30 60 Q26 22 60 22 Q94 22 90 60 Q90 92 97 122 Q84 130 74 122 H46 Q36 130 23 122 Q30 92 30 60Z' : 'M32 60 Q28 24 60 24 Q92 24 88 60 Q88 88 92 108 Q82 114 74 108 H46 Q38 114 28 108 Q32 88 32 60Z');
  const head = f ? 'M37 58 Q37 33 60 33 Q83 33 83 58 Q83 79 69 89 Q60 95 51 89 Q37 79 37 58Z' : 'M36 57 Q36 32 60 32 Q84 32 84 57 V69 Q83 82 73 89 Q60 96 47 89 Q37 82 36 69Z';
  const side = a.l === 0 ? (f ? 'M35 54 Q33 64 36 74 Q40 68 40 54Z M85 54 Q87 64 84 74 Q80 68 80 54Z' : 'M35 52 V63 L40 58 V50Z M85 52 V63 L80 58 V50Z') : 'M33 52 Q31 70 34 84 Q40 72 41 52Z M87 52 Q89 70 86 84 Q80 72 79 52Z';
  const top = f ? 'M33 62 Q29 23 60 23 Q91 23 87 62 Q84 47 72 41 Q54 56 38 50 Q35 54 33 62Z' : 'M34 57 Q29 30 44 27 Q54 19 70 23 Q89 25 86 57 Q84 47 78 43 Q64 47 52 40 Q46 46 40 46 Q36 50 34 57Z';
  const brow = f ? `<path d="M43 58 Q48 55 53 57 M67 57 Q72 55 77 58" fill="none" stroke="${a.h === 2 || a.h === 4 ? '#7d6a4a' : ha}" stroke-width="2.200" stroke-linecap="round"/>` : `<path d="M42 58 Q48 54.500 54 57.500 M66 57.500 Q72 54.500 78 58" fill="none" stroke="${a.h === 2 || a.h === 4 ? '#7d6a4a' : ha}" stroke-width="3.600" stroke-linecap="round"/>`;
  const eyes = `<g class="eye"><ellipse cx="49" cy="66" rx="3.200" ry="3.900" fill="${INK}"/><ellipse cx="71" cy="66" rx="3.200" ry="3.900" fill="${INK}"/><circle cx="50.200" cy="64.600" r="1.200" fill="#fff"/><circle cx="72.200" cy="64.600" r="1.200" fill="#fff"/>${f ? `<path d="M44.500 64 L41.500 61.500 M46 61.800 L44 59.300 M75.500 64 L78.500 61.500 M74 61.800 L76 59.300" ${S} stroke-width="1.800"/>` : ''}</g>`;
  const mouth = f ? `<path d="M52 80 Q60 77.500 68 80 Q60 88 52 80Z" fill="#C8324A" ${S} style="stroke-width:1.600"/>` : `<path d="M51 80 Q60 87 69 80" fill="none" ${S}/>`;
  const shades = a.v ? `<path d="M36 61 L42 63 M84 61 L78 63 M56 64 Q60 61 64 64" fill="none" ${S}/><path d="M39 60 H57 Q58 74 48 75 Q39 74 39 60Z M63 60 H81 Q81 74 72 75 Q62 74 63 60Z" fill="#14252B" ${S}/><path d="M44 63 L41.500 69 M68 63 L65.500 69" stroke="#fff" stroke-opacity=".75" stroke-width="2.400" stroke-linecap="round"/>` : '';
  return `<svg class="av ${cls || ''}" viewBox="0 0 120 140" aria-hidden="true"><rect width="120" height="140" fill="${bg || '#CFE6E4'}"/>
    <path d="${body}" fill="${cl}" ${S}/>${f ? '' : `<path d="M60 112 V140" ${a.r === 7 ? 'stroke="#fff" stroke-width="2.6" stroke-linecap="round"' : S} stroke-opacity=".35"/>`}${back ? `<path d="${back}" fill="${ha}" ${S}/>` : ''}
    <path d="${neck}" fill="${sk}" ${S}/><path d="M50 91 Q60 101 70 91 V96 Q60 105 50 96Z" fill="${INK}" opacity=".18"/>
    <ellipse cx="36" cy="67" rx="5" ry="7" fill="${sk}" ${S}/><ellipse cx="84" cy="67" rx="5" ry="7" fill="${sk}" ${S}/><path d="${head}" fill="${sk}" ${S}/>
    <circle cx="43" cy="76" r="4.500" fill="#E4412B" opacity=".2"/><circle cx="77" cy="76" r="4.500" fill="#E4412B" opacity=".2"/>${a.v ? '' : brow + eyes}<path d="M60 67 Q56.500 74 61 75" fill="none" ${S} style="stroke-width:2.200"/>${mouth}
    <path d="${side}" fill="${ha}" ${S}/>${hat ? '' : `<path d="${top}" fill="${ha}" ${S}/>`}${shades}${HAT[a.c]}</svg>`;
}
window.Avatar = { svg, clean, random, SIZE, SKIN, HAIR, CLOTH };
})();
