/* Szerver nélküli kapcsolat: a játékosok gépei nyilvános MQTT-közvetítőkön át, titkosítva üzennek egymásnak.
   Minden üzenet az összes elérhető közvetítőn kimegy, a másolatokat a fogadó kiszűri. */
(function () {
'use strict';
// Saját közvetítő használatához írd át ezt a listát (wss:// kezdetű címek kellenek).
const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];

const te = new TextEncoder(), td = new TextDecoder();
const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(head, body) {
  let n = body.length; const len = []; do { let x = n % 128; n = n >> 7; if (n) x |= 128; len.push(x); } while (n);
  const out = new Uint8Array(1 + len.length + body.length); out[0] = head; out.set(len, 1); out.set(body, 1 + len.length); return out;
}
class Link { // egyetlen MQTT 3.1.1 kapcsolat, QoS 0
  constructor(url, topic, onMsg, onState) { Object.assign(this, { url, topic, onMsg, onState, up: false, wait: 1000, dead: false }); this.open(); }
  open() {
    if (this.dead) return; let ws;
    try { ws = new WebSocket(this.url, 'mqtt'); } catch (e) { return this.retry(); }
    this.ws = ws; ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    const giveUp = setTimeout(() => { if (!this.up) ws.close(); }, 9000);
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 50, ...str('fsz' + Math.random().toString(36).slice(2, 14))]));
    ws.onmessage = e => { if (this.ws === ws) this.feed(new Uint8Array(e.data)); };
    ws.onclose = () => { clearTimeout(giveUp); clearInterval(this.ping); if (this.ws !== ws) return; const was = this.up; this.up = false; if (was) this.onState(); this.retry(); };
    ws.onerror = () => {};
  }
  retry() { if (this.dead) return; clearTimeout(this.rt); this.rt = setTimeout(() => this.open(), this.wait); this.wait = Math.min(this.wait * 1.7, 15000); }
  kick() { if (!this.up && !this.dead && (!this.ws || this.ws.readyState > 1)) { clearTimeout(this.rt); this.wait = 1000; this.open(); } }
  feed(chunk) {
    const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); let o = 0;
    for (;;) {
      if (b.length - o < 2) break; let mul = 1, len = 0, k = o + 1, x, ok = true;
      do { if (k >= b.length) { ok = false; break; } x = b[k++]; len += (x & 127) * mul; mul *= 128; } while (x & 128);
      if (!ok || b.length - k < len) break;
      this.handle(b[o], b.subarray(k, k + len)); o = k + len;
    }
    this.buf = b.slice(o);
  }
  handle(head, body) {
    const t = head >> 4;
    if (t === 2) { if (body[1]) return this.ws.close(); this.ws.send(packet(0x82, [0, 1, ...str(this.topic), 0])); }
    else if (t === 9) { this.up = true; this.wait = 1000; this.ping = setInterval(() => this.ws.readyState === 1 && this.ws.send(new Uint8Array([0xC0, 0])), 25000); this.onState(); }
    else if (t === 3) { const l = (body[0] << 8) | body[1]; this.onMsg(body.slice(2 + l)); }
  }
  send(bytes) { if (!this.up || this.ws.readyState !== 1) return; const tp = str(this.topic), body = new Uint8Array(tp.length + bytes.length); body.set(tp); body.set(bytes, tp.length); this.ws.send(packet(0x30, body)); }
  close() { this.dead = true; clearTimeout(this.rt); clearInterval(this.ping); try { this.ws.close(); } catch (e) {} }
}

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
/* Egy szoba üzenőfala. A kulcs és a csatorna neve is a szobakódból készül. */
class Channel {
  constructor(code, onMessage, onState) {
    this.onMessage = onMessage; this.onState = onState; this.seen = new Set(); this.links = []; this.queue = Promise.resolve();
    this.ready = (async () => {
      if (!window.crypto || !crypto.subtle) throw new Error('insecure');
      const h = await crypto.subtle.digest('SHA-256', te.encode('feszultseg/kulcs/' + code));
      this.key = await crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']);
      const topic = 'feszultseg/1/' + hex(await crypto.subtle.digest('SHA-256', te.encode('feszultseg/szoba/' + code))).slice(0, 32);
      const own = new URLSearchParams(location.search).get('broker');
      if (this.closed) return;
      this.links = (own ? [own] : BROKERS).map(u => new Link(u, topic, b => this.receive(b), () => this.onState(this.up())));
    })();
  }
  up() { return this.links.filter(l => l.up).length; }
  kick() { this.links.forEach(l => l.kick()); }
  async send(m) {
    if (!this.key || this.closed) return;
    const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, te.encode(JSON.stringify(m))));
    const out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); this.links.forEach(l => l.send(out));
  }
  receive(b) {
    const id = hex(b.slice(0, 12)); if (this.seen.has(id)) return; this.seen.add(id);
    if (this.seen.size > 600) this.seen = new Set([...this.seen].slice(-300));
    this.queue = this.queue.then(async () => { // sorrendtartó visszafejtés
      try { const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, this.key, b.slice(12)); if (!this.closed) this.onMessage(JSON.parse(td.decode(p))); } catch (e) { /* idegen vagy sérült üzenet */ }
    });
  }
  close() { this.closed = true; this.links.forEach(l => l.close()); }
}
window.Channel = Channel;
})();
