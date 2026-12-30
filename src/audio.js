/* Hangok: minden a böngészőben szintetizálódik, hangfájl nincs. */
(function () {
'use strict';
const get = k => { try { return localStorage.getItem('feszultseg.' + k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem('feszultseg.' + k, v); } catch (e) {} };
let ctx, out, mus, noise; const A = { sound: get('sound') !== '0', music: get('music') !== '0' };
function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C();
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination); out = ctx.createGain(); out.gain.value = 0.5; out.connect(comp); mus = ctx.createGain(); mus.gain.value = 0.16; mus.connect(comp);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  next = ctx.currentTime + 0.3; setInterval(band, 200);
}
const f = n => 440 * Math.pow(2, (n - 69) / 12);
function tone(n, t, len, type, vol, dest, slide) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f(n), t); if (slide) o.frequency.exponentialRampToValueAtTime(f(n + slide), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + len + 0.05);
}
function hiss(t, len, freq, vol, type, to) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = type || 'bandpass'; b.frequency.setValueAtTime(freq, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t + len + 0.05);
}
const FX = {
  click: t => tone(84, t, 0.05, 'square', 0.05), tick: t => tone(76, t, 0.03, 'triangle', 0.1), no: t => { tone(52, t, 0.14, 'square', 0.09); tone(47, t + 0.1, 0.2, 'square', 0.09); },
  ready: t => { tone(72, t, 0.12, 'triangle', 0.2); tone(79, t + 0.08, 0.2, 'triangle', 0.2); },
  coin: t => { tone(88, t, 0.08, 'square', 0.07); tone(93, t + 0.07, 0.3, 'square', 0.07); }, loan: t => { tone(60, t, 0.15, 'triangle', 0.2); tone(55, t + 0.12, 0.25, 'triangle', 0.2); },
  card: t => { hiss(t, 0.18, 900, 0.25, 'bandpass', 3800); }, zap: t => { for (let i = 0; i < 6; i++) tone(70 + (i * 7) % 19, t + i * 0.035, 0.05, 'sawtooth', 0.05); hiss(t, 0.25, 4000, 0.12); },
  deal: t => { tone(76, t, 0.16, 'triangle', 0.22); tone(83, t + 0.1, 0.16, 'triangle', 0.22); tone(88, t + 0.2, 0.35, 'triangle', 0.2); },
  good: t => [60, 64, 67, 72].forEach((n, i) => tone(n, t + i * 0.09, 0.35, 'triangle', 0.18)), bad: t => [60, 57, 53].forEach((n, i) => tone(n, t + i * 0.14, 0.4, 'triangle', 0.18)),
  round: t => { [55, 62, 67, 71].forEach((n, i) => tone(n, t + i * 0.05, 0.7, 'triangle', 0.12)); }, warn: t => { tone(81, t, 0.1, 'square', 0.06); tone(81, t + 0.16, 0.1, 'square', 0.06); },
  win: t => { [60, 64, 67, 72, 67, 72, 76, 79].forEach((n, i) => { tone(n, t + i * 0.13, 0.4, 'triangle', 0.22); tone(n - 12, t + i * 0.13, 0.4, 'square', 0.05); }); [72, 76, 79, 84].forEach(n => tone(n, t + 1.1, 1.6, 'triangle', 0.13)); },
  dark: t => { tone(57, t, 1.1, 'sawtooth', 0.16, null, -30); tone(50, t + 0.05, 1.2, 'triangle', 0.3, null, -26); hiss(t, 0.3, 3000, 0.2); }, gavel: t => { [0, 0.22, 0.5].forEach(d => { hiss(t + d, 0.09, 900, 0.7, 'lowpass'); tone(48, t + d, 0.12, 'triangle', 0.35); }); },
  pop: t => tone(70, t, 0.1, 'sine', 0.25, null, 14),
  // erőművek építése
  b_atom: t => { tone(38, t, 0.9, 'sine', 0.4); tone(45, t + 0.1, 0.8, 'triangle', 0.2); hiss(t + 0.15, 0.9, 700, 0.12); }, b_gas: t => { hiss(t, 0.5, 500, 0.4, 'bandpass', 2200); tone(50, t, 0.3, 'triangle', 0.25); },
  b_coal: t => { [0, 0.09, 0.2, 0.26].forEach(d => hiss(t + d, 0.1, 380, 0.6, 'lowpass')); }, b_hydro: t => { hiss(t, 0.9, 1400, 0.2, 'bandpass', 500); [79, 74, 77].forEach((n, i) => tone(n, t + i * 0.1, 0.16, 'sine', 0.15, null, 5)); },
  b_wind: t => { hiss(t, 0.45, 400, 0.35, 'bandpass', 1300); hiss(t + 0.35, 0.5, 400, 0.3, 'bandpass', 1300); }, b_sun: t => [84, 88, 91, 96].forEach((n, i) => tone(n, t + i * 0.06, 0.35, 'sine', 0.12)),
  b_therm: t => { tone(36, t, 0.8, 'sine', 0.4); hiss(t + 0.2, 0.9, 1800, 0.22, 'bandpass', 4200); }, b_bio: t => { [0, 0.1, 0.24].forEach(d => hiss(t + d, 0.12, 2400, 0.25)); [64, 67, 71].forEach((n, i) => tone(n, t + 0.1 + i * 0.09, 0.3, 'triangle', 0.16)); }, b_oil: t => { [0, 0.22, 0.44].forEach((d, i) => tone(52 - i * 3, t + d, 0.26, 'sine', 0.35, null, 9)); hiss(t, 0.6, 300, 0.3, 'lowpass'); },
  b_batt: t => { tone(48, t, 0.5, 'sawtooth', 0.08, null, 24); tone(84, t + 0.45, 0.2, 'square', 0.06); },
};
/* Halk aláfestés: négyütemes akkordkör, véletlen pentaton dallammal */
let next = 0, step = 0; const CH = [[48, 64, 67, 71], [45, 60, 64, 69], [41, 57, 60, 65], [43, 59, 62, 67]], PENT = [72, 74, 76, 79, 81, 84]; let mel = 2;
function band() {
  if (!ctx || ctx.state !== 'running') return; if (!A.music || document.hidden) { next = ctx.currentTime + 0.1; return; } if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.5) {
    const c = CH[Math.floor(step / 16) % 4], s = step % 16;
    if (s % 8 === 0) tone(c[0], next, 1.1, 'triangle', 0.5, mus); if (s % 8 === 6) tone(c[0] + 7, next, 0.4, 'triangle', 0.3, mus);
    if (s % 4 === 2) c.slice(1).forEach(n => tone(n, next, 0.22, 'triangle', 0.13, mus));
    if (Math.random() < (s % 2 ? 0.16 : 0.42)) { mel = Math.max(0, Math.min(5, mel + Math.floor(Math.random() * 5) - 2)); tone(PENT[mel], next, 0.5, 'sine', 0.28, mus); }
    next += 60 / 92 / 2; step++;
  }
}
A.play = n => { if (!A.sound || !ctx || ctx.state !== 'running' || !FX[n]) return; try { FX[n](ctx.currentTime + 0.01); } catch (e) {} };
A.toggle = k => { A[k] = !A[k]; put(k, A[k] ? '1' : '0'); if (A[k]) { init(); A.play('ready'); } };
['pointerdown', 'keydown'].forEach(e => window.addEventListener(e, init, { passive: true }));
window.Sound = A;
})();
