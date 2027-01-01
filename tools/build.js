/* Összerakja az egyetlen fájlból álló játékot: node tools/build.js → index.html */
const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const font = (fam, f, w, range) => `@font-face{font-family:'${fam}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, '..', 'src', 'fonts', f)).toString('base64')}) format('woff2');unicode-range:${range}}`;
const L = 'U+0000-00FF,U+2013-2014,U+2018-201E,U+2026,U+2212,U+00D7', X = 'U+0100-02BA';
const fonts = font('Sansita', 'sansita-latin-800-normal.woff2', 800, L) + font('Sansita', 'sansita-latin-ext-800-normal.woff2', 800, X) + font('Signika', 'signika-latin-wght-normal.woff2', '300 700', L) + font('Signika', 'signika-latin-ext-wght-normal.woff2', '300 700', X);
const js = ['qrcode.js', 'engine.js', 'net.js', 'avatar.js', 'session.js', 'i18n.js', 'art.js', 'audio.js', 'ui.js'].map(R).join('\n;\n').replace(/<\/script/g, '<\\/script');
const out = R('index.template.html').replace('/*FONTS*/', () => fonts).replace('/*CSS*/', () => R('style.css')).replace('/*JS*/', () => js);
fs.writeFileSync(path.join(__dirname, '..', 'index.html'), out); console.log('index.html kész,', Math.round(out.length / 1024), 'KB');
