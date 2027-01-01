/* Gépi játékosok egymás ellen: node tools/szimulacio.js [partik száma] [országok: 6 vagy 9] */
const E = require('../src/engine.js');
const N = +process.argv[2] || 600, MAP = +process.argv[3] === 9 ? 9 : 6;
const S = {
  'Zöld':        { style: 'zold', only: ['sun', 'wind', 'hydro', 'therm', 'bio', 'batt'] },
  'Atom':        { style: 'atom', like: { atom: 5 } },
  'Gáz':         { style: 'keresk', like: { gas: 2.5 } },
  'Szén':        { style: 'vegyes', like: { coal: 2.5 } },
  'Vegyes':      { style: 'vegyes' },
  'Kezdő':       { style: 'vegyes', level: 'konnyu' },
};
function play(names, countries, rounds, seed) {
  const s = E.create({ rounds, seed, map: countries.length > 6 ? 9 : 6, players: names.map((n, i) => ({ name: n, bot: S[n], c: countries[i], color: i })) });
  let g = 0; const all = () => true;
  while (s.phase !== 'end' && g++ < 999) {
    if (s.phase === 'setup' || s.phase === 'build') s.pl.forEach(p => E.botBuild(s, p.i));
    else if (s.phase === 'dispatch') s.pl.forEach(p => E.botDispatch(s, p.i));
    else if (s.phase === 'auction') s.pl.forEach(p => E.botBid(s, p.i));
    else for (let k = 0; k < 10; k++) E.marketTick(s, all);
    E.advance(s);
  }
  return s;
}
module.exports = { play, S };
if (require.main === module) {
  const names = Object.keys(S), C = E.onMap(MAP).map(c => c.id);
  for (const rounds of [6, 10, 15]) {
    const w = {}, sum = {}, cw = {}, det = {}, share = {}, seats = {}; let vol = 0, imp = 0, exp = 0, inc = 0, gap = 0;
    names.forEach(n => { seats[n] = 0; w[n] = 0; sum[n] = 0; det[n] = {}; share[n] = [0, 0, 0]; }); C.forEach(c => cw[c] = 0);
    for (let k = 0; k < N; k++) {
      const cs = C.map((_, i) => C[(i * (k % 2 ? MAP - 1 : 1) + k) % MAP]), line = C.map((_, i) => names[(i + (k / MAP | 0)) % 6]); line.forEach(n => seats[n]++);
      const s = play(line, cs, rounds, 1000 + k * 7919), r = E.ranking(s); w[r[0].name]++; cw[r[0].c]++; gap += r[0].final - r[1].final;
      s.pl.forEach(p => { sum[p.name] += p.final; p.plants.forEach(x => det[p.name][x.t] = (det[p.name][x.t] || 0) + 1); share[p.name][0] += p.cash; share[p.name][1] += E.portfolio(p); share[p.name][2] += p.award; vol += p.st.traded / 2; imp += p.st.imported; exp += p.st.exported; });
    }
    console.log(`\n${rounds} kör, ${N} parti. Előny az első helyen: ${Math.round(gap / N)}, játékosok közti forgalom/kör: ${Math.round(vol / N / rounds)} MW, import/kör: ${Math.round(imp / N / rounds)}, export/kör: ${Math.round(exp / N / rounds)}`);
    for (const n of names) console.log(n.padEnd(8), 'győzelem', (100 * w[n] / seats[n]).toFixed(0).padStart(3) + '%', ' átlag', Math.round(sum[n] / seats[n]), ' pénz/érték/díj', share[n].map(x => Math.round(x / seats[n])).join('/'), ' ', E.ORDER.filter(t => det[n][t]).map(t => t + ' ' + (det[n][t] / seats[n]).toFixed(1)).join(', '));
    console.log('Országok:', C.map(c => c + ' ' + (100 * cw[c] / N).toFixed(0) + '%').join(', '));
  }
}
