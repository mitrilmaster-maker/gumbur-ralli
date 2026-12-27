// Online oda. Herkes yalnızca kendi "durumunu" yayınlar; durum her seferinde bütündür, kaybolan mesaj sorun olmaz.
// Odayı kuran tablet merkezdir (WebRTC, PeerJS). Yazışma, isim veya kişisel bilgi gönderilmez.
(function () {
  const PRE = 'gumbur-ralli-v1-', MAXP = 4, DEAD = 7000;
  class Base {
    constructor() { this.members = new Map(); this.data = {}; this.on = () => {}; this.closed = false; }
    get size() { return this.members.size; }
    ids() { return [...this.members.keys()].sort((a, b) => (this.members.get(a).d.j || 99) - (this.members.get(b).d.j || 99) || (a < b ? -1 : 1)); }
    get(id) { return this.members.get(id)?.d; }
    has(id) { return this.members.has(id); }
    set(patch) { Object.assign(this.data, patch); this.members.set(this.id, { d: this.data, at: Date.now() }); }
    recv(id, d) { if (typeof id !== 'string' || !d || typeof d !== 'object' || id === this.id || this.closed) return; const isNew = !this.members.has(id); this.members.set(id, { d, at: Date.now() }); this.on(isNew ? 'join' : 'data', id); }
    drop(id) { if (id !== this.id && this.members.delete(id)) this.on('left', id); }
    start() { this.last = 0; this.timer = setInterval(() => { const n = Date.now(), fast = this.data.R || this.data.rd; if (n - this.last >= (fast ? 60 : 350)) { this.last = n; this.flush(); } for (const [id, m] of this.members) if (id !== this.id && n - m.at > DEAD) this.drop(id); }, 33); }
    stop() { this.closed = true; clearInterval(this.timer); }
  }
  class PeerNet extends Base {
    static opts() { return globalThis.PEER_OPTS || {}; }
    static host(code) {
      return new Promise((ok, no) => { const n = new PeerNet(); n.id = 'p1'; n.code = code; n.isHub = true; n.conns = new Map(); let seq = 1; const p = n.peer = new Peer(PRE + code, PeerNet.opts());
        p.on('open', () => { n.set({ j: 1 }); n.start(); ok(n); }); p.on('error', e => { if (e.type === 'unavailable-id' || !n.timer) no(e); });
        p.on('disconnected', () => { if (!n.closed) setTimeout(() => { try { p.reconnect(); } catch {} }, 1500); });
        p.on('connection', c => c.on('open', () => { if (n.closed || n.members.size + 0 >= MAXP || n.data.R) { c.send({ no: n.data.R ? 'race' : 'full' }); setTimeout(() => c.close(), 500); return; } const id = 'p' + (++seq); n.conns.set(id, c); c.send({ id, j: seq });
          c.on('data', m => { if (m && m.d) { n.recv(id, m.d); for (const [o, k] of n.conns) if (o !== id && k.open) k.send({ f: id, d: m.d }); } }); const bye = () => { if (n.conns.delete(id)) n.drop(id); }; c.on('close', bye); c.on('error', bye); }));
      });
    }
    static join(code) {
      return new Promise((ok, no) => { const n = new PeerNet(); n.code = code; const p = n.peer = new Peer(PeerNet.opts()); let done = false; const fail = (w) => { if (!done) { done = true; n.stop(); no({ type: w }); } }; const to = setTimeout(() => fail('timeout'), 14000);
        p.on('error', e => fail(e.type)); p.on('open', () => { const c = n.hub = p.connect(PRE + code, { reliable: false, serialization: 'json' });
          c.on('data', m => { if (!m) return; if (m.no) return fail(m.no); if (m.id && !done) { done = true; clearTimeout(to); n.id = m.id; n.set({ j: m.j }); n.start(); ok(n); } if (m.d) n.recv(m.f, m.d); if (m.x) n.drop(m.x); });
          c.on('close', () => { if (!done) return fail('network'); n.lost(); }); c.on('error', () => { if (!done) fail('network'); }); });
      });
    }
    lost() { if (this.closed) return; for (const id of [...this.members.keys()]) this.drop(id); this.on('lost'); }
    drop(id) { super.drop(id); if (this.isHub) { const c = this.conns.get(id); this.conns.delete(id); if (c) try { c.close(); } catch {} for (const k of this.conns.values()) if (k.open) k.send({ x: id }); } }
    // Yavaş hatta eski durumlar birikmesin: tampon doluysa bu turu atla.
    flush() { this.members.set(this.id, { d: this.data, at: Date.now() }); const thin = (c) => c.open && !(c.dataChannel && c.dataChannel.bufferedAmount > 20000); if (this.isHub) { for (const c of this.conns.values()) if (thin(c)) c.send({ f: this.id, d: this.data }); } else if (thin(this.hub)) this.hub.send({ d: this.data }); }
    leave() { this.stop(); try { this.peer.destroy(); } catch {} }
  }
  G.net = {
    async create() { for (let i = 0; i < 4; i++) { const code = String(10000 + Math.floor(Math.random() * 90000)); try { return await PeerNet.host(code); } catch (e) { if (e.type !== 'unavailable-id') throw e; } } throw { type: 'network' }; },
    join: (code) => PeerNet.join(code),
    // Karşıdan gelen seçimleri güvenli aralığa çeker.
    clean(d) { const i = (v, m) => Number.isInteger(v) && v >= 0 && v < m ? v : 0, up = {}; for (const k of ['motor', 'teker', 'zirh', 'guc', 'sarj']) up[k] = i(d.up && d.up[k], G.UP_MAX + 1); return { hero: i(d.h, G.HEROES.length), car: i(d.c, 6), pal: i(d.p, G.PALS.length), up }; },
  };
})();
