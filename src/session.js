/* Játékmenet-vezérlés: egy gép (a gazda) számol, a többiek kéréseket küldenek neki.
   Ha a gazda eltűnik, a következő jelen lévő játékos gépe veszi át a szerepét. */
(function () {
'use strict';
const E = window.Engine;
const HB = 4000, AWAY = 20000, HOST_LOST = 14000;
const THINK = 30000, PACE = 3000, PREP = 15000, CLAIM = 15000; // CLAIM: ha többen is vihetik ugyanazt az ajánlatot, a közös visszaszámlálás végéig jelentkezhetnek; ha az már lejárt, az első jelentkezéstől ennyi ideig // piac: ennyi ideig csak az emberek köthetnek üzletet, utána ilyen ütemben alkudoznak a gépek
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('feszultseg.' + k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('feszultseg.' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem('feszultseg.' + k); } catch (e) {} },
};
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = new Uint32Array(6); crypto.getRandomValues(r); return [...r].map(x => A[x % A.length]).join(''); };
const COLORS = { sziklavar: '#7A4FBF', fenyves: '#1E9E6A', ronasag: '#F08A24', napfold: '#F2B705', szelfok: '#2C7BE5', kagylopart: '#E4412B', jegorom: '#35C4D7', kalaszfold: '#8B5A2B', kodrev: '#E864A8' };
const BOT_NAMES = { sziklavar: 'Gránit Gerda', fenyves: 'Toboz Tódor', ronasag: 'Puszta Pál', napfold: 'Napsugár Nóra', szelfok: 'Huzat Huba', kagylopart: 'Kagyló Kata', jegorom: 'Jégvirág Janka', kalaszfold: 'Kalász Kálmán', kodrev: 'Révész Réka' };
const BOT_SEX = { sziklavar: 1, fenyves: 0, ronasag: 0, napfold: 1, szelfok: 0, kagylopart: 1, jegorom: 1, kalaszfold: 0, kodrev: 1 }; // az avatár a névhez illik
const BOT_STYLE = { sziklavar: 'atom', fenyves: 'zold', ronasag: 'keresk', napfold: 'zold', szelfok: 'vegyes', kagylopart: 'vegyes', jegorom: 'keresk', kalaszfold: 'vegyes', kodrev: 'keresk' };

class Session {
  constructor(o) { // {mode:'solo'|'online', code, name, host, doc}
    this.mode = o.mode; this.code = o.code || null; this.name = o.name; this.cb = o.cb;
    this.pid = o.pid || rid(); this.isHost = !!o.host; this.seen = {}; this.pending = []; this.seq = Date.now(); this.lastHost = Date.now(); this.jobs = {}; this.claims = {}; this.links = 0; this.stopped = false;
    this.doc = o.doc || null; this.born = this.leftAt = Date.now(); this.wantName = o.name; this.av = window.Avatar.clean(o.av); this.prev = o.prev || null;
    if (this.isHost && !this.doc) {
      this.doc = { epoch: 1, v: 1, host: this.pid, mode: this.mode, code: this.code, map: 6, rounds: 10, timer: 0, seats: {}, game: null, acks: {}, left: 0 };
      const first = E.COUNTRIES[Math.floor(Math.random() * 6)].id; this.doc.seats[first] = { pid: this.pid, name: this.name, av: this.av };
      if (this.mode === 'solo') { for (const c of E.onMap(6)) if (Object.keys(this.doc.seats).length < 5 && !this.doc.seats[c.id]) this.doc.seats[c.id] = { bot: Object.keys(this.doc.seats).length % 2 ? 'konnyu' : 'eros', name: BOT_NAMES[c.id] }; }
    }
    if (this.isHost && o.doc) { this.doc.epoch++; this.doc.host = this.pid; this.enterPhase(); }
    if (this.mode === 'online') {
      this.ch = new window.Channel(this.code, m => this.onMsg(m), n => { this.links = n; if (n) { this.hello(); if (this.isHost) this.push(); } this.cb.net(n); });
      this.ch.ready.catch(() => this.cb.fatal('A böngésző ezen a címen nem enged titkosított kapcsolatot. Nyisd meg a játékot https:// kezdetű címről.'));
    }
    this.loop = setInterval(() => this.tick(), 250); this.hb = setInterval(() => this.beat(), HB);
    this.wake = () => { if (document.visibilityState === 'visible') { this.lastHost = Date.now(); this.ch && this.ch.kick(); this.beat(); } };
    document.addEventListener('visibilitychange', this.wake);
    if (this.isHost) setTimeout(() => this.changed(), 0);
  }
  stop() { this.stopped = true; clearInterval(this.loop); clearInterval(this.hb); document.removeEventListener('visibilitychange', this.wake); if (this.ch) { this.ch.send({ t: 'bye', pid: this.pid }); setTimeout(() => this.ch.close(), 400); } }
  get game() { return this.doc && this.doc.game; }
  get me() { return this.game ? this.game.pl.find(p => p.pid === this.pid) || null : null; }
  mySeat() { const s = this.doc && this.doc.seats; return s ? Object.keys(s).find(c => s[c].pid === this.pid) || null : null; }
  /* Meddig lehet jelentkezni? A közös visszaszámlálás végéig; ha az már nem fut, az első jelentkezéstől CLAIM ideig. */
  claimEnd() { return this.holdUntil ? Math.max(this.holdUntil, Date.now() + 3000) : Date.now() + CLAIM; }
  claimMs(o) { return o.left ? Math.max(0, o.left - (Date.now() - this.leftAt)) : 0; }
  stamp() { const n = Date.now(); this.doc.left = this.deadline ? Math.max(1, this.deadline - n) : 0; this.doc.prep = this.prepUntil ? Math.max(1, this.prepUntil - n) : 0; this.doc.hold = this.holdUntil ? Math.max(0, this.holdUntil - n) : 0; if (this.game) for (const o of this.game.offers || []) if (o.claims) o.left = Math.max(1, (this.claims[o.id] || n) - n); else delete o.left; }
  prepMs() { return this.doc && this.doc.prep ? Math.max(0, this.doc.prep - (Date.now() - this.leftAt)) : 0; }
  holdMs() { return this.doc && this.doc.hold ? Math.max(0, this.doc.hold - (Date.now() - this.leftAt)) : 0; }
  leftMs() { return this.doc && this.doc.left ? Math.max(0, this.doc.left - (Date.now() - this.leftAt)) : null; }

  /* ---- üzenetek ---- */
  hello() { if (!this.isHost) this.ch.send({ t: 'hello', pid: this.pid, name: this.wantName, prev: this.prev, av: this.av }); }
  beat() {
    if (this.stopped || this.mode !== 'online') return;
    this.ch.send({ t: 'hb', pid: this.pid, h: this.isHost, e: this.doc ? this.doc.epoch : 0, v: this.doc ? this.doc.v : 0 });
    if (!this.isHost && (!this.doc || (this.game && !this.me && this.game.phase !== 'end' && Date.now() - this.born < 60000))) this.hello(); // gyors újratöltés után a régi hely csak pár másodperc múlva szabadul fel
  }
  push() { if (this.mode !== 'online' || !this.isHost) return; this.stamp(); this.ch.send({ t: 'st', pid: this.pid, d: this.doc }); }
  onMsg(m) {
    if (this.stopped || !m || !m.pid || m.pid === this.pid) return;
    this.seen[m.pid] = Date.now();
    if (m.t === 'bye') { this.seen[m.pid] = 0; if (this.isHost && this.doc && !this.doc.game) { for (const c in this.doc.seats) if (this.doc.seats[c].pid === m.pid) delete this.doc.seats[c]; this.changed(); } if (this.doc && m.pid === this.doc.host && !this.isHost) this.lastHost = 0; return; }
    if (m.t === 'fx') return this.cb.fx(m);
    if (m.t === 'err') { if (m.to === this.pid) this.cb.toast(m.msg, true); return; }
    if (m.t === 'st') return this.onState(m.d);
    if (m.t === 'hb' && m.h) {
      if (this.isHost) { if (this.outranked(m.e, m.pid)) this.demote(); else this.push(); }
      else if (this.doc && m.pid === this.doc.host) { this.lastHost = Date.now(); if (m.v !== this.doc.v || m.e !== this.doc.epoch) this.ch.send({ t: 'sync', pid: this.pid }); }
      return;
    }
    if (!this.isHost) return;
    if (m.t === 'sync') this.push();
    else if (m.t === 'hello') this.onHello(m);
    else if (m.t === 'act') {
      if ((this.doc.acks[m.pid] || 0) >= m.n) return this.push();
      this.doc.acks[m.pid] = m.n; const e = this.handle(m.pid, m.a); if (e) this.ch.send({ t: 'err', pid: this.pid, to: m.pid, msg: e }); this.changed();
    }
  }
  outranked(e, pid) { return e > this.doc.epoch || (e === this.doc.epoch && pid < this.pid); }
  demote() { this.isHost = false; this.deadline = 0; this.jobs = {}; this.lastHost = Date.now(); this.ch.send({ t: 'sync', pid: this.pid }); }
  onState(d) {
    if (this.isHost) { if (this.outranked(d.epoch, d.host)) { this.isHost = false; this.deadline = 0; this.jobs = {}; } else return; }
    else if (this.doc && (d.epoch < this.doc.epoch || (d.epoch === this.doc.epoch && d.v < this.doc.v))) return;
    this.lastHost = Date.now(); this.leftAt = Date.now(); this.doc = d;
    this.pending = this.pending.filter(p => p.n > (d.acks[this.pid] || 0)); this.cb.state();
  }
  onHello(m) {
    const d = this.doc, name = String(m.name || 'Játékos').slice(0, 16);
    if (d.game) { // visszatérő játékos: a régi helyét kapja, ha az éppen üres
      if (d.game.pl.some(p => p.pid === m.pid)) return this.push();
      const free = p => p.pid && p.pid !== this.pid && Date.now() - (this.seen[p.pid] || 0) > 9000;
      const p = d.game.pl.find(p => m.prev && p.pid === m.prev && free(p)) || d.game.pl.find(p => p.name.toLowerCase() === name.toLowerCase() && free(p));
      if (p) { p.pid = m.pid; p.away = false; p.av = window.Avatar.clean(m.av); for (const c in d.seats) if (c === p.c) d.seats[c].pid = m.pid; return this.changed(); }
      return this.push();
    }
    if (Object.values(d.seats).some(s => s.pid === m.pid)) return this.push();
    const all = E.onMap(d.map), c = all.find(c => !d.seats[c.id]) || all.find(c => d.seats[c.id].bot);
    if (c) d.seats[c.id] = { pid: m.pid, name: this.unique(name), av: window.Avatar.clean(m.av) }; this.changed();
  }
  unique(n) { const used = Object.values(this.doc.seats).map(s => s.name); let k = 2, x = n; while (used.includes(x)) x = n + ' ' + k++; return x; }

  /* ---- lépések ---- */
  do(a) {
    if (this.isHost) { const e = this.handle(this.pid, a); if (e) { this.cb.toast(e, true); return e; } this.changed(); return null; }
    const p = { n: ++this.seq, a, at: Date.now() }; this.pending.push(p); this.ch.send({ t: 'act', pid: this.pid, n: p.n, a }); return null;
  }
  fx(e) { const m = { t: 'fx', pid: this.pid, e }; if (this.ch) this.ch.send(m); this.cb.fx(m); }
  handle(pid, a) {
    const d = this.doc, host = pid === this.pid;
    if (!d.game) {
      if (a.a === 'pick') { const s = Object.values(d.seats).find(s => s.pid === pid); if (s) s.ok = a.on !== false; return null; }
      if (a.a === 'seat') { const cur = Object.keys(d.seats).find(c => d.seats[c].pid === pid), t = d.seats[a.c]; if (!cur || !E.onMap(d.map).some(c => c.id === a.c) || a.c === cur || d.seats[cur].ok) return null; if (t && t.pid) return 'Ez az ország már foglalt.'; const mine = d.seats[cur]; delete d.seats[cur]; if (t) d.seats[cur] = { bot: t.bot, name: BOT_NAMES[cur] }; d.seats[a.c] = mine; return null; }
      if (!host) return null;
      if (a.a === 'cfg' && a.map) return this.setMap(a.map);
      if (a.a === 'fill') { E.onMap(d.map).forEach((c, k) => { if (!d.seats[c.id]) d.seats[c.id] = { bot: k % 2 ? 'konnyu' : 'eros', name: BOT_NAMES[c.id] }; }); return null; }
      if (a.a === 'cfg') { if (a.rounds) d.rounds = a.rounds; if (a.timer !== undefined) d.timer = a.timer; return null; }
      if (a.a === 'bot') { const t = d.seats[a.c]; if (t && t.pid) return null; if (a.level) d.seats[a.c] = { bot: a.level, name: BOT_NAMES[a.c], av: t && t.av }; else delete d.seats[a.c]; return null; }
      if (a.a === 'start') {
        this.faces();
        const list = E.onMap(d.map).filter(c => d.seats[c.id]); if (list.length < 2) return 'Legalább két ország kell a játékhoz.';
        d.game = E.create({ rounds: d.rounds, map: d.map, players: list.map(c => { const s = d.seats[c.id]; return { pid: s.pid || null, name: s.name, av: s.av, c: c.id, color: COLORS[c.id], bot: s.bot ? { level: s.bot, style: BOT_STYLE[c.id] } : null }; }) });
        this.enterPhase(); return null;
      }
      return null;
    }
    if (a.a === 'again') { if (!host || d.game.phase !== 'end') return null; d.game = null; this.deadline = 0; for (const c in d.seats) delete d.seats[c].ok; return null; }
    const p = d.game.pl.find(p => p.pid === pid); if (!p) return 'Ebben a játékban nincs országod.';
    const g = d.game, o = a.a === 'take' && g.phase === 'trade' && g.offers.find(x => x.id === a.id);
    if (o && (o.claims || g.pl.some(q => q.i !== p.i && q.i !== o.i && !this.auto(q) && !q.ready && q.pos * p.pos > 0))) { const e = E.act(g, p.i, { a: 'claim', id: o.id, q: a.q }); if (!e && !this.claims[o.id]) this.claims[o.id] = this.claimEnd(); return e; }
    return E.act(g, p.i, a);
  }
  setMap(n) { // kisebb térképre váltva az eltűnő országok játékosai átülnek
    const d = this.doc, next = E.onMap(n), ids = next.map(c => c.id), out = Object.keys(d.seats).filter(c => !ids.includes(c)); if (n !== 6 && n !== 9) return null;
    if (Object.values(d.seats).filter(s => s.pid).length > n) return 'Hatnál több játékos van a szobában, ezért csak a kilencországos térkép választható.';
    for (const c of out) { const s = d.seats[c]; delete d.seats[c]; if (!s.pid) continue; const t = ids.find(x => !d.seats[x]) || ids.find(x => d.seats[x].bot); delete s.ok; d.seats[t] = s; }
    if (n === 9 && d.map !== 9 && this.mode === 'solo') next.slice(6).forEach((c, k) => { d.seats[c.id] = { bot: k % 2 ? 'konnyu' : 'eros', name: BOT_NAMES[c.id] }; });
    d.map = n; return null;
  }
  faces() { for (const c in this.doc.seats) { const s = this.doc.seats[c]; if (s.bot && !s.av) s.av = window.Avatar.random(BOT_SEX[c]); } } // a gépek véletlen arcot kapnak
  changed() { // csak a gazdánál fut
    if (!this.isHost || this.stopped) return; this.faces(); this.doc.v++; this.leftAt = Date.now(); this.stamp();
    clearTimeout(this.pt); this.pt = setTimeout(() => this.push(), 60);
    if (this.doc.game) store.set('save', { doc: this.doc, pid: this.pid, name: this.name, at: Date.now() });
    this.cb.state();
  }

  /* ---- óramű ---- */
  auto(p) { return !!p.bot || p.away; }
  enterPhase() {
    const g = this.game; this.jobs = {}; this.claims = {}; this.allReadyAt = 0; if (!g) return; const now = Date.now();
    const mult = g.phase === 'setup' ? 2 : 1; this.deadline = this.doc.timer && g.phase !== 'end' ? now + this.doc.timer * 1000 * mult + (g.phase === 'dispatch' ? 6000 : 0) : 0;
    for (const p of g.pl) this.jobs[p.i] = now + 900 + Math.random() * 2600; this.nextTick = now + 1800; this.holdUntil = 0; this.prepUntil = 0;
    if (this.deadline && g.trades.length && (g.phase === 'auction' || (g.phase === 'build' && !g.sale))) this.deadline += 30000; // a piaci összefoglaló ideje
    if (g.phase !== 'trade') return;
    if (g.prep) { const t = PREP + (g.reveal ? 5000 : 0); this.prepUntil = now + t; if (this.deadline) this.deadline += t; } else this.openMarket();
  }
  openMarket() { // felkészülés után: a gépek ajánlatai megjelennek, és indul az emberek ideje
    const g = this.game, now = Date.now();
    if (!g.noMarket && g.pl.some(p => this.auto(p) && p.pos) && g.pl.some(p => !this.auto(p) && !p.ready)) {
      E.botOpen(g, p => this.auto(p)); this.holdUntil = now + THINK; if (this.deadline) this.deadline += THINK;
    }
  }
  tick() {
    if (this.stopped) return; const now = Date.now();
    if (!this.isHost) {
      for (const p of this.pending) if (now - p.at > 2200) { p.at = now; this.ch.send({ t: 'act', pid: this.pid, n: p.n, a: p.a }); }
      if (this.game && this.me && this.links && now - this.lastHost > HOST_LOST) {
        const next = this.game.pl.find(p => p.pid && p.pid !== this.doc.host && (p.pid === this.pid || now - (this.seen[p.pid] || 0) < 10000));
        if (next && next.pid === this.pid) { this.isHost = true; this.doc.epoch++; this.doc.host = this.pid; this.enterPhase(); this.cb.toast('A szoba gazdája eltűnt, a játékot mostantól a te géped vezeti.'); this.changed(); }
      }
      return;
    }
    const g = this.game; if (!g || g.phase === 'end') return; let ch = false;
    if (this.mode === 'online') for (const p of g.pl) if (p.pid && p.pid !== this.pid) { if (!this.seen[p.pid]) this.seen[p.pid] = this.seen[p.pid] === 0 ? 0 : now; const aw = now - this.seen[p.pid] > AWAY || this.seen[p.pid] === 0; if (aw !== p.away) { p.away = aw; ch = true; } }
    if (this.deadline && now > this.deadline + 1500) { for (const p of g.pl) if (!p.ready) { p.ready = true; ch = true; } }
    if (this.prepUntil) { const go = g.pl.every(p => this.auto(p) || p.go); if (now < this.prepUntil && !go) { if (ch) this.changed(); return; } if (this.deadline) this.deadline -= Math.max(0, this.prepUntil - now); this.prepUntil = 0; g.prep = false; this.openMarket(); return this.changed(); }
    if (g.phase === 'trade') {
      for (const id in this.claims) if (!g.offers.some(o => o.id === +id && o.claims)) delete this.claims[id];
      const more = o => g.pl.some(p => !this.auto(p) && !p.ready && p.i !== o.i && (o.side === 'sell' ? p.pos < 0 : p.pos > 0) && !o.claims.some(c => c.i === p.i)); // jöhet még valaki?
      for (const o of g.offers.filter(o => o.claims)) if (now >= (this.claims[o.id] || 0) || !more(o)) { E.award(g, o.id); delete this.claims[o.id]; ch = true; }
      const humans = g.pl.some(p => !this.auto(p) && !p.ready);
      if (!humans) { this.holdUntil = 0; for (let k = 0; k < 12 && g.pl.some(p => !p.ready); k++) E.marketTick(g, p => this.auto(p)); ch = true; for (const p of g.pl) p.ready = true; }
      else if (this.holdUntil) { if (now >= this.holdUntil) { this.holdUntil = 0; this.nextTick = now + 1200; ch = true; } }
      else if (now > this.nextTick) { this.nextTick = now + PACE * Math.min(1, 6 / g.pl.length); const before = JSON.stringify([g.offers, g.trades.length, g.pl.map(p => p.ready)]); E.marketTick(g, p => this.auto(p), true); if (JSON.stringify([g.offers, g.trades.length, g.pl.map(p => p.ready)]) !== before) ch = true; }
    } else for (const p of g.pl) if (this.auto(p) && !p.ready && now > this.jobs[p.i]) {
      if (g.phase === 'dispatch') E.botDispatch(g, p.i); else if (g.phase === 'auction') E.botBid(g, p.i); else E.botBuild(g, p.i); p.ready = true; ch = true;
    }
    if (g.pl.every(p => p.ready)) {
      if (!this.allReadyAt) this.allReadyAt = now + (g.phase === 'trade' && g.trades.length ? 900 : 350);
      if (now >= this.allReadyAt) { E.advance(g); if (g.phase === 'trade') g.prep = !g.noMarket && g.pl.some(p => !this.auto(p)); this.enterPhase(); if (g.phase === 'end') this.deadline = 0; ch = true; }
    } else this.allReadyAt = 0;
    if (ch) this.changed();
  }
}
window.Session = Session; window.SessionUtil = { store, rid, newCode, COLORS, BOT_NAMES };
})();
