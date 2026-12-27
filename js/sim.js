// Yarış motoru. Ekrandan bağımsızdır; her cihaz yalnızca kendi araçlarını hesaplar,
// diğerleri ağdan gelir. Çarpma ve etkilere aracı yöneten cihaz karar verir.
G.FX = ['slow', 'spin', 'slide', 'boost', 'drone', 'dark', 'gum', 'fly', 'air', 'fin'];
G.BOSS = 6;
G.Sim = class {
  constructor(track, roster, opts = {}) {
    this.T = track; this.laps = track.def.laps; this.total = track.L * this.laps;
    this.owns = opts.owns || (() => true);      // bu aracı ben mi yönetiyorum?
    this.isHuman = opts.isHuman || ((i) => roster[i].kind === 'human');
    this.send = opts.send || (() => {});        // olayı diğer cihazlara yolla
    this.fx = opts.fx || (() => {});            // ses ve görsel efekt bildirimi
    this.me = opts.me ?? -1;
    this.time = -4; this.shots = []; this.puddles = []; this.waves = []; this.drops = [];
    this.items = track.items.map(i => ({ ...i }));
    this.nid = 0;
    this.cars = roster.map((r, i) => {
      const c = G.CARS[r.car], up = r.up || {}, lv = (k) => up[k] || 0;
      return {
        i, hero: r.hero, car: r.car, dist: -8 - Math.floor(i / 3) * 9 - (i % 3) * 2, d: [-6, 0, 6][i % 3], psi: 0, v: 0, h: 0, vh: 0, steer: 0, thr: 0, turn: 0,
        max: 45 * (1 + (c.speed - 1) * 1.0) * (1 + lv('motor') * 0.018), acc: 17 * c.accel * (1 + lv('teker') * 0.03), grip: c.turn * (1 + lv('teker') * 0.04),
        mass: c.mass, tough: c.tough * (1 + lv('zirh') * 0.12), power: 1 + lv('guc') * 0.12, charge: 1 + lv('sarj') * 0.14,
        st: Object.fromEntries(G.FX.map(k => [k, 0])), grace: 0, ult: 0, slots: [null, null, null, null], sel: 0, fin: 0, place: i + 1, bossDmg: 0,
        ai: { skill: 0.955 + ((i * 37) % 7) / 100, lane: [-6, 0, 6][i % 3], next: 0, think: 0, wait: 3 + i }, inp: { l: 0, r: 0, f: 0, b: 0 }, net: null,
      };
    });
    this.boss = null;
    if (track.def.boss) {
      const hp = 150 + 35 * roster.filter(r => r.kind === 'human').length;
      this.boss = { i: G.BOSS, dist: 60, d: 0, psi: 0, v: 0, h: 0, hp, maxHp: hp, dead: 0, next: 5, st: Object.fromEntries(G.FX.map(k => [k, 0])), mass: 8, swing: 0, net: null };
    }
  }
  body(i) { return i === G.BOSS ? this.boss : this.cars[i]; }
  // Boss'u ilk sıradaki oyuncunun cihazı yönetir (owns(6)).
  fire(ev) { this.apply(ev); this.send(ev); }

  hit(b, kind, dur, extra = {}) {
    if (!b) return;
    if (b === this.boss) { if (this.owns(G.BOSS) && !b.dead) this.hurtBoss(extra.dmg || 0, extra.from); return; }
    if (!this.owns(b.i) || b.fin || b.st.fly > 0 || b.grace > 0) return;
    dur /= b.tough;
    b.st[kind] = Math.max(b.st[kind], dur);
    if (kind === 'spin' || kind === 'air') { b.v *= 0.45; b.grace = dur + 1.6; } else b.grace = 0.35;
    if (kind === 'air') { b.vh = 9; b.h = Math.max(b.h, 0.1); }
    this.fx('hit', { c: b.i, kind, why: extra.why });
  }
  hurtBoss(dmg, from) {
    const b = this.boss; if (!dmg || b.dead) return;
    if (from != null && this.cars[from]) { if (!this.isHuman(from)) dmg *= 0.4; this.cars[from].bossDmg += dmg; }
    b.hp = Math.max(0, b.hp - dmg); this.fx('bosshit', {});
    if (b.hp <= 0) this.fire({ k: 'dead' });
  }
  ahead(c, max) { // önündeki en yakın hedef
    let best = null, bd = max;
    for (const o of [...this.cars, ...(this.boss && !this.boss.dead ? [this.boss] : [])]) {
      if (o === c || o.fin || o.st.dark > 90) continue;
      const g = o.dist - c.dist; if (g > 2 && g < bd) { bd = g; best = o; }
    }
    return best;
  }
  useWeapon(c) {
    let k = c.sel; if (!c.slots[k]) k = c.slots.findIndex(x => x); if (k < 0 || c.st.spin > 0 || this.time < 0 || c.fin) return false;
    const w = c.slots[k]; c.slots[k] = null; const nx = c.slots.findIndex(x => x); c.sel = nx < 0 ? 0 : nx;
    const t = this.ahead(c, w === 'tavuk' ? 400 : 110), n = (v) => Math.round(v * 10) / 10;
    this.fire({ k: 'w', w, c: c.i, s: n(c.dist), d: n(c.d), t: t ? t.i : -1, v: n(c.v), id: c.i + '-' + (this.nid++) });
    return true;
  }
  useUlt(c) {
    if (c.ult < 1 || this.time < 0 || c.fin) return false;
    c.ult = 0; this.fire({ k: 'u', c: c.i, h: c.hero, s: Math.round(c.dist), d: Math.round(c.d), p: c.power }); return true;
  }
  apply(e) {
    const c = this.cars[e.c], own = c && this.owns(e.c);
    if (e.k === 'w') {
      const v0 = Math.max(20, e.v);
      if (e.w === 'pasta') this.shots.push({ w: e.w, id: e.id, from: e.c, s: e.s + 3, d: e.d, v: v0 + 42, t: e.t, life: 2.6, h: 1.2 });
      if (e.w === 'tavuk') this.shots.push({ w: e.w, id: e.id, from: e.c, s: e.s + 3, d: e.d, v: v0 + 34, t: e.t, life: 7, h: 1.3 });
      if (e.w === 'karpuz') {
        const t = e.t >= 0 ? this.body(e.t) : null, fl = 1.0, gap = t ? G.clamp(t.dist - e.s + (t.v || 0) * fl, 20, 150) : 55 + v0 * 0.5;
        this.shots.push({ w: e.w, id: e.id, from: e.c, s: e.s, s0: e.s, s1: e.s + gap, d0: e.d, d1: t ? t.d : e.d, d: e.d, life: fl, fl, h: 1 });
      }
      if (e.w === 'kopuk') for (let i = 0; i < 3; i++) this.puddles.push({ w: 'kopuk', from: e.c, s: e.s - 6 - i * 5, d: G.clamp(e.d + (i - 1) * 4, -10, 10), r: 2.8, life: 14 });
      if (e.w === 'korna') { this.waves.push({ c: e.c, s: e.s, r: 0, max: 32, life: 0.5, col: 0xff9f43 }); this.area(e.c, -28, 34, (o) => { if (o !== this.boss && this.owns(o.i)) o.d += Math.sign(o.d - e.d || 1) * 3; this.hit(o, 'slow', 1.6, { dmg: 9, from: e.c, why: 'korna' }); }); }
      if (e.w === 'gazoz' && own) c.st.boost = 2.6;
    }
    if (e.k === 'u') {
      const p = e.p || 1, dm = { dmg: 26, from: e.c, why: 'ult' };
      const rear = -45, front = 130;
      if (e.h === 0) { this.waves.push({ c: e.c, s: e.s, r: 0, max: 130, life: 1.3, col: 0x6ff2df }); this.area(e.c, rear, front, (o) => { this.hit(o, 'slow', 3 * p, dm); if (this.owns(o.i) && o.st.slow > 0 && o !== this.boss) { o.vh = 7; o.h = 0.1; } }); }
      if (e.h === 1) { let n = 0; const list = []; this.area(e.c, rear, 260, (o) => list.push(o)); list.sort((a, b) => Math.abs(a.dist - e.s) - Math.abs(b.dist - e.s)); for (const o of list) if (n++ < 3) this.hit(o, 'drone', 4.5 * p, dm); }
      if (e.h === 2) { this.area(e.c, rear, front, (o) => this.hit(o, 'gum', 2.4 * p, dm)); for (let i = -3; i <= 3; i++) this.puddles.push({ w: 'sakiz', from: e.c, s: e.s - 9, d: i * 3.2, r: 2.2, life: 9 * p }); }
      if (e.h === 3) { this.shots.push({ w: 'hortum', from: e.c, s: e.s + 8, d: 0, v: 82, life: 2.6 * p, hitSet: {}, h: 0, p }); if (own) { c.st.fly = 3.2 * p; c.st.boost = 3.2 * p; } }
      if (e.h === 4) { this.waves.push({ c: e.c, s: e.s, r: 0, max: 130, life: 0.8, col: 0x1b1a4d }); this.area(e.c, rear, 170, (o) => this.hit(o, 'dark', 4 * p, dm)); if (own) c.st.boost = 1.5; }
      if (e.h === 5) { this.waves.push({ c: e.c, s: e.s, r: 0, max: 75, life: 0.7, col: 0xffa36b }); this.area(e.c, -60, 75, (o) => this.hit(o, 'spin', 1.3 * p, dm)); if (own) c.st.boost = 3.2 * p; }
    }
    if (e.k === 'u' && e.h === 6) { // taşlar rakiplere uçar, birkaçı yola saçılır
      const p = e.p || 1, tas = (o) => this.shots.push({ w: 'tas', from: e.c, s: e.s, d: e.d, s0: e.s, d0: e.d, life: 0.75, fl: 0.75, h: 1, p, ...o });
      this.waves.push({ c: e.c, s: e.s, r: 0, max: 40, life: 0.5, col: 0xffb52e }); this.area(e.c, -55, 100, (o) => tas({ to: o.i }));
      for (let i = 0; i < 6; i++) tas({ to: -1, s1: e.s + [16, 30, 44, 60, -12, -26][i], d1: [-7, 5, -2, 8, 6, -5][i], life: 0.6 + i * 0.07, fl: 0.6 + i * 0.07 });
    }
    if (e.k === 'u' && e.h === 7) { // su: vurulan aracın direksiyonu kayar, yolda birikinti kalır
      const p = e.p || 1; this.waves.push({ c: e.c, s: e.s, r: 0, max: 110, life: 1.1, col: 0x4fd0ff, su: 1 });
      this.area(e.c, -55, 110, (o) => { this.hit(o, 'slide', 3.6 * p, { dmg: 26, from: e.c, why: 'su' }); if (this.cars[o.i]) this.waves.push({ c: o.i, s: o.dist, r: 0, max: 8, life: 0.9, col: 0x4fd0ff, su: 0.3 }); });
      for (let i = 0; i < 5; i++) this.puddles.push({ w: 'su', from: e.c, s: e.s + [-10, 14, 30, 46, 62][i], d: [0, -6, 5, -2, 7][i], r: 3, life: 8 * p });
    }
    if (e.k === 'b') this.drops.push({ s: e.s, d: e.d, t: 1.25, r: 4.2 });
    if (e.k === 'dead' && this.boss && !this.boss.dead) { this.boss.dead = 0.001; this.boss.hp = 0; }
    this.fx(e.k, e);
  }
  area(from, a, b, fn) {
    const c = this.cars[from];
    for (const o of [...this.cars, ...(this.boss && !this.boss.dead ? [this.boss] : [])]) { if (o === c) continue; const g = o.dist - c.dist; if (g > a && g < b) fn(o); }
  }
  effMax(c) {
    let m = c.max;
    if (c.st.boost > 0) m *= 1.34;
    if (c.st.slow > 0) m *= 0.5; if (c.st.gum > 0) m *= 0.3; if (c.st.drone > 0) m *= 0.6; if (c.st.dark > 0) m *= 0.68; if (c.st.slide > 0) m *= 0.8;
    if (Math.abs(c.d) > G.ROAD + 0.5 && c.st.fly <= 0) m *= 0.62;
    return m;
  }
  step(dt) {
    this.time += dt;
    const go = this.time >= 0;
    // sıralama
    const ord = this.cars.slice().sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.dist - a.dist);
    ord.forEach((c, i) => c.place = i + 1); this.order = ord;
    let hum = 0, hn = 0; for (const c of this.cars) if (this.isHuman(c.i)) { hum += c.dist; hn++; } hum = hn ? hum / hn : ord[0].dist;
    for (const c of this.cars) {
      if (this.owns(c.i)) this.stepOwn(c, dt, go, hum); else this.stepNet(c, dt);
      this.pickups(c, dt);
    }
    this.collide();
    if (this.boss) this.stepBoss(dt, go);
    this.stepShots(dt);
    for (const it of this.items) if (it.back > 0) it.back -= dt;
  }
  stepNet(c, dt) {
    const n = c.net; if (!n) return;
    n.dist += n.v * Math.cos(n.psi) * dt; n.age = (n.age || 0) + dt; if (n.age > 1) n.v *= 0.97;
    const e = n.dist - c.dist, k = 1 - Math.exp(-dt * 9);
    if (Math.abs(e) > 40) c.dist = n.dist; else c.dist += n.v * dt * Math.cos(n.psi) + e * k;
    c.d += (n.d - c.d) * k; c.psi += (n.psi - c.psi) * k; c.h += (n.h - c.h) * (1 - Math.exp(-dt * 16)); c.v = n.v; c.steer += (n.steer - c.steer) * k;
    for (const f of G.FX) c.st[f] = Math.max(0, c.st[f] - dt);
    if (c.st.spin > 0) c.turn += dt * 11; else c.turn = 0;
  }
  stepOwn(c, dt, go, hum) {
    const T = this.T, st = c.st;
    for (const f of G.FX) st[f] = Math.max(0, st[f] - dt); c.grace = Math.max(0, c.grace - dt);
    const auto = !this.isHuman(c.i) || c.fin;
    if (auto) this.think(c, dt);
    const I = c.inp; let steerT = (I.r ? 1 : 0) - (I.l ? 1 : 0); if (auto) steerT = c.aiSteer || 0;
    if (st.spin > 0) { steerT = 0; c.turn += dt * 11; } else c.turn = 0;
    if (st.slide > 0) steerT = steerT * 0.35 + Math.sin(this.time * 7 + c.i) * 0.5;
    c.steer += (steerT - c.steer) * (1 - Math.exp(-dt * 9));
    let max = this.effMax(c), acc = c.acc;
    if (auto && !c.fin) max *= c.ai.skill * G.clamp(1 + (hum - c.dist) * 0.0009, 0.86, 1.05);
    if (c.fin) max *= 0.6;
    if (go) {
      if (st.spin > 0 || st.air > 0) c.v *= Math.exp(-dt * 0.9);
      else if (I.f) { if (c.v < max) c.v += acc * (st.boost > 0 ? 2.2 : 1) * Math.max(0.12, 1 - c.v / (max * 1.05)) * dt * (c.v < 0 ? 3 : 1.35); }
      else if (I.b) c.v += (c.v > 0.5 ? -34 : -9) * dt * (c.v < -11 ? 0 : 1);
      else c.v *= Math.exp(-dt * 0.55);
      if (c.v > max) c.v += (max - c.v) * (1 - Math.exp(-dt * (st.gum > 0 ? 6 : 2.4)));
      if (Math.abs(c.v) < 0.05 && !I.f && !I.b) c.v = 0;
    }
    const k = T.curv(c.dist), ground = c.h <= 0.02;
    const cs = Math.cos(c.psi), ds = c.v * cs * dt / Math.max(0.3, 1 - c.d * k);
    const sp = Math.min(1, Math.abs(c.v) / 14) * Math.sign(c.v || 1);
    // Çocuklar için hafif direksiyon yardımı: virajın büyük kısmı ve düzelme otomatik.
    let yaw = c.steer * 1.55 * c.grip * sp / (1 + Math.max(0, c.v - 20) * 0.012) * (ground ? 1 : 0.4);
    c.psi += yaw * dt - k * ds * 0.42;
    c.psi -= c.psi * (Math.abs(c.steer) < 0.15 ? 2.6 : 1.1) * dt * Math.min(1, Math.abs(c.v) / 10);
    c.psi = G.clamp(c.psi, -0.85, 0.85);
    c.dist += ds; c.d += c.v * Math.sin(c.psi) * dt;
    if (Math.abs(c.d) > G.WALL - 1.3) { const s = Math.sign(c.d); c.d = s * (G.WALL - 1.3); if (c.psi * s > 0) { if (c.psi * s > 0.25) this.fx('wall', { c: c.i }); c.psi *= -0.35; c.v *= 0.93; } }
    // rampa ve zıplama
    const sm = T.mod(c.dist); let floor = 0;
    for (const r of T.ramps) { const q = T.delta(sm, r.s); if (q >= 0 && q < r.len && Math.abs(c.d - r.d) < r.w) { floor = r.h * q / r.len; if (c.h < floor + 0.05) { c.h = floor; c.vh = Math.min(11, Math.abs(c.v) * r.h / r.len); c.onRamp = true; } } }
    if (floor === 0) {
      if (st.fly > 0) { c.h += (4.2 - c.h) * (1 - Math.exp(-dt * 4)); c.vh = 0; }
      else if (c.h > 0 || c.vh > 0) { if (c.onRamp) { this.fx('jump', { c: c.i }); c.onRamp = false; } c.vh -= 24 * dt; c.h += c.vh * dt; if (c.h <= 0) { c.h = 0; c.vh = 0; this.fx('land', { c: c.i }); } }
    }
    if (go && c.h < 0.5) for (const p of T.pads) { const q = T.delta(sm, p.s); if (q >= 0 && q < p.len && Math.abs(c.d - p.d) < p.w) { if (st.boost < 0.8) this.fx('pad', { c: c.i }); st.boost = Math.max(st.boost, 1.1); } }
    if (c.h < 0.8 && st.fly <= 0) for (const p of this.puddles) if (p.life > 0 && p.from !== c.i && Math.abs(T.delta(p.s, c.dist)) < p.r + 1 && Math.abs(p.d - c.d) < p.r + 0.6) { const [kind, dur] = { sakiz: ['gum', 1.4], tas: ['slow', 1.1] }[p.w] || ['slide', 1.7]; this.hit(c, kind, dur, { why: p.w }); if (p.w === 'kopuk' || p.w === 'tas') p.life = Math.min(p.life, 0.15); }
    if (go && !c.fin) c.ult = Math.min(1, c.ult + dt * 0.006 * c.charge);
    if (!c.fin && c.dist >= this.total) { c.fin = this.time; this.fx('finish', { c: c.i }); }
  }
  pickups(c) {
    if (c.h > 2.2 || this.time < 0 || c.fin) return; const T = this.T, sm = T.mod(c.dist);
    for (const it of this.items) {
      if (it.back > 0 || Math.abs(it.d - c.d) > 2.1) continue; const q = sm - it.s; if (q > 2.6 || q < -2.6) continue;
      const own = this.owns(c.i);
      if (it.type === 'e') { it.back = 5; if (own) c.ult = Math.min(1, c.ult + 0.075 * c.charge * (this.isHuman(c.i) ? 1 : 0.55)); }
      else { it.back = 4; if (own) { const f = c.slots.indexOf(null); if (f >= 0) { c.slots[f] = this.roll(c); if (!c.slots[c.sel]) c.sel = f; } } }
      this.fx('pick', { c: c.i, t: it.type, s: it.s, d: it.d });
    }
  }
  roll(c) {
    const lead = c.place <= 2, r = Math.random(), t = this.boss && !this.boss.dead ? [['karpuz', .28], ['pasta', .28], ['tavuk', .22], ['korna', .12], ['gazoz', .1]]
      : lead ? [['kopuk', .32], ['korna', .2], ['pasta', .2], ['karpuz', .16], ['gazoz', .12]] : [['pasta', .24], ['tavuk', .22], ['karpuz', .22], ['gazoz', .16], ['korna', .1], ['kopuk', .06]];
    let a = 0; for (const [w, p] of t) if (r < (a += p)) return w; return t[0][0];
  }
  think(c, dt) {
    const T = this.T, a = c.ai, sm = T.mod(c.dist); c.inp = { l: 0, r: 0, f: 1, b: 0 };
    a.think -= dt;
    if (a.think <= 0) {
      a.think = 0.35 + Math.random() * 0.3;
      let best = null, bs = 1e9;
      for (const it of this.items) { if (it.back > 0) continue; const q = T.delta(it.s, sm); if (q < 8 || q > 48) continue; const sc = q + Math.abs(it.d - c.d) * 5 + ((it.s * 7 + c.i * 13) % 17) * 2; if (sc < bs) { bs = sc; best = it; } }
      a.lane = best ? best.d : [-6, 0, 6, -3, 3, 7][c.i % 6];
      for (const p of this.puddles) if (p.life > 0 && p.from !== c.i) { const q = p.s - c.dist; if (q > 0 && q < 28 && Math.abs(p.d - a.lane) < 4 && Math.random() < 0.75) a.lane = p.d > 0 ? p.d - 6 : p.d + 6; }
      for (const p of this.drops) { const q = p.s - c.dist; if (q > 0 && q < 40 && Math.abs(p.d - a.lane) < 5 && Math.random() < 0.6) a.lane = p.d > 0 ? p.d - 7 : p.d + 7; }
      a.lane = G.clamp(a.lane, -9.5, 9.5);
    }
    const want = G.clamp((a.lane - c.d) * 0.07, -0.35, 0.35), kff = T.curv(c.dist + 6) * c.v * 0.42 / 1.4;
    c.aiSteer = G.clamp((want - c.psi) * 3 + kff, -1, 1);
    if (c.fin || this.time < 0) return;
    a.wait -= dt;
    if (a.wait <= 0) {
      a.wait = 2.2 + Math.random() * 4;
      if (c.ult >= 1 && Math.random() < 0.7) this.useUlt(c);
      else { const k = c.slots.findIndex(x => x); if (k >= 0) { c.sel = k; const w = c.slots[k]; if (['gazoz', 'kopuk'].includes(w) || this.ahead(c, w === 'tavuk' ? 250 : 100) || (w === 'korna')) this.useWeapon(c); } }
    }
  }
  collide() {
    const all = this.boss && this.boss.dead === 0 ? [...this.cars, this.boss] : this.cars;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j]; if (a.fin || b.fin || Math.abs(a.h - b.h) > 1.6) continue;
      const big = b === this.boss, L = big ? 8 : 4.3, W = big ? 4.2 : 2.35, q = b.dist - a.dist, e = b.d - a.d;
      if (Math.abs(q) >= L || Math.abs(e) >= W) continue;
      const oa = this.owns(a.i), ob = this.owns(b.i), m = a.mass + b.mass, side = W - Math.abs(e), lon = L - Math.abs(q);
      if (side < lon * 0.75) { const s = Math.sign(e || 1); if (oa) a.d -= s * side * b.mass / m; if (ob && !big) b.d += s * side * a.mass / m; }
      else { const f = q > 0 ? [a, b] : [b, a], dv = f[0].v - f[1].v; if (oa) a.dist -= Math.sign(q || 1) * lon * b.mass / m * 0.5; if (ob && !big) b.dist += Math.sign(q || 1) * lon * a.mass / m * 0.5;
        if (dv > 0) { if (this.owns(f[0].i) && f[0] !== this.boss) f[0].v -= dv * 0.7 * f[1].mass / m; if (this.owns(f[1].i) && f[1] !== this.boss) f[1].v += dv * 0.7 * f[0].mass / m; if (dv > 7) this.fx('bump', { c: a.i }); } }
      if (big && oa && a.st.fly <= 0) { b.swing = 1; this.hit(a, 'spin', 0.9, { why: 'blade' }); }
    }
  }
  stepBoss(dt, go) {
    const b = this.boss; b.swing = Math.max(0, b.swing - dt * 2);
    if (b.dead) { b.dead += dt; b.v *= Math.exp(-dt * 1.5); b.dist += b.v * dt; b.d += (G.WALL + 3 - b.d) * dt * 0.8; return; }
    if (!this.owns(G.BOSS)) { if (b.net) { b.net.dist += b.net.v * dt; b.dist += b.net.v * dt + (b.net.dist - b.dist) * dt * 6; b.d += (b.net.d - b.d) * dt * 6; b.v = b.net.v; b.hp = b.net.hp; } return; }
    if (!go) return;
    // önde giden oyuncunun biraz önünde kalır ki herkes nişan alabilsin
    const run = this.cars.filter(c => !c.fin), hum = run.filter(c => this.isHuman(c.i)), pool = hum.length ? hum : run; if (!pool.length) return;
    const lead = Math.max(...pool.map(c => c.dist)), gap = b.dist - lead;
    const want = G.clamp((pool.find(c => c.dist === lead).v || 0) + (42 - gap) * 0.7, 14, 60);
    b.v += (want - b.v) * dt * 1.4; b.dist += b.v * dt; b.d = Math.sin(this.time * 0.55) * 6.5;
    b.next -= dt;
    if (b.next <= 0) {
      b.next = 2.3 + Math.random() * 1.2 - (b.hp < b.maxHp * 0.4 ? 0.8 : 0);
      const t = pool[Math.floor(Math.random() * pool.length)], n = b.hp < b.maxHp * 0.5 ? 3 : 2;
      for (let i = 0; i < n; i++) this.fire({ k: 'b', s: Math.round(t.dist + t.v * 1.25 + i * 9 - 4), d: Math.round(G.clamp(t.d + (i ? (Math.random() * 14 - 7) : 0), -9, 9)) });
    }
  }
  stepShots(dt) {
    const T = this.T, near = (p, o, a, b) => Math.abs(o.dist - p.s) < a && Math.abs(o.d - p.d) < b && !o.fin && o.h < 3.4;
    const targets = this.boss && !this.boss.dead ? [...this.cars, this.boss] : this.cars;
    for (const p of this.shots) {
      p.life -= dt;
      if (p.w === 'karpuz') {
        const f = 1 - Math.max(0, p.life) / p.fl; p.s = G.lerp(p.s0, p.s1, f); p.d = G.lerp(p.d0, p.d1, f); p.h = 1 + Math.sin(f * Math.PI) * 9;
        if (p.life <= 0) { this.fx('boom', { s: p.s1, d: p.d1, w: 'karpuz' }); for (const o of targets) if (o.i !== p.from && Math.abs(o.dist - p.s1) < (o === this.boss ? 13 : 8.5) && Math.abs(o.d - p.d1) < 7) this.hit(o, 'spin', 1.1, { dmg: 14, from: p.from, why: 'karpuz' }); }
        continue;
      }
      if (p.w === 'tas') {
        const f = 1 - Math.max(0, p.life) / p.fl, o = p.to >= 0 ? this.body(p.to) : null; p.s = G.lerp(p.s0, o ? o.dist : p.s1, f); p.d = G.lerp(p.d0, o ? o.d : p.d1, f); p.h = 1.2 + Math.sin(f * Math.PI) * (o ? 6 : 8);
        if (p.life <= 0) { this.fx('boom', { s: p.s, d: p.d, w: 'tas' }); if (o) this.hit(o, 'spin', 1.1 * p.p, { dmg: 26, from: p.from, why: 'tas' }); else this.puddles.push({ w: 'tas', from: p.from, s: p.s1, d: p.d1, r: 1.5, life: 7 }); }
        continue;
      }
      p.s += p.v * dt;
      if (p.w === 'hortum') { p.d = Math.sin(p.life * 5) * 7; for (const o of targets) if (o.i !== p.from && !p.hitSet[o.i] && Math.abs(o.dist - p.s) < 7) { p.hitSet[o.i] = 1; this.hit(o, 'air', 1.3 * p.p, { dmg: 26, from: p.from, why: 'ult' }); } continue; }
      const t = p.t >= 0 ? this.body(p.t) : null;
      if (t && t.dist > p.s - 6) p.d += G.clamp(t.d - p.d, -1, 1) * Math.min(1, Math.abs(t.d - p.d)) * dt * (p.w === 'tavuk' ? 16 : 7);
      for (const o of targets) if (o.i !== p.from && near(p, o, o === this.boss ? 6 : 3.4, o === this.boss ? 4 : 2.2)) {
        p.life = 0; this.fx('splat', { s: p.s, d: p.d, w: p.w, c: o.i });
        if (p.w === 'pasta') this.hit(o, 'slow', 2.1, { dmg: 9, from: p.from, why: 'pasta' }); else this.hit(o, 'spin', 1.1, { dmg: 13, from: p.from, why: 'tavuk' });
        break;
      }
    }
    this.shots = this.shots.filter(p => p.life > 0);
    for (const p of this.puddles) p.life -= dt; this.puddles = this.puddles.filter(p => p.life > 0);
    for (const w of this.waves) w.life -= dt; this.waves = this.waves.filter(w => w.life > 0);
    for (const b of this.drops) { b.t -= dt; if (b.t <= 0) { this.fx('boom', { s: b.s, d: b.d, w: 'ates' }); for (const o of this.cars) if (Math.abs(o.dist - b.s) < b.r + 1 && Math.abs(o.d - b.d) < b.r) this.hit(o, 'spin', 1.0, { why: 'ates' }); } }
    this.drops = this.drops.filter(b => b.t > 0);
  }
  // --- ağ: kendi araçlarımın kısa özeti ---
  pack(i) {
    const c = this.cars[i], r = (v, k = 10) => Math.round(v * k) / k;
    let f = 0; G.FX.forEach((n, j) => { if (c.st[n] > 0) f |= 1 << j; });
    return [i, r(c.dist), r(c.d), r(c.psi, 100), r(c.v), r(c.h), f, r(c.steer), r(c.fin, 100), r(c.bossDmg, 1)];
  }
  unpack(a, lag = 0) {
    if (!Array.isArray(a) || a.length < 10 || !a.every(Number.isFinite)) return; const c = this.cars[a[0]]; if (!c || this.owns(c.i)) return;
    const first = !c.net; c.net = { dist: a[1] + a[4] * lag, d: G.clamp(a[2], -16, 16), psi: G.clamp(a[3], -1, 1), v: G.clamp(a[4], -20, 90), h: G.clamp(a[5], 0, 20), steer: a[7], age: 0 };
    if (first) c.dist = c.net.dist;
    G.FX.forEach((n, j) => { if (a[6] & (1 << j)) { if (!c.st[n]) this.fx('remote', { c: c.i, kind: n }); c.st[n] = 0.4; } else c.st[n] = 0; });
    if (a[8] && !c.fin) { c.fin = a[8]; this.fx('finish', { c: c.i }); }
    if (!this.owns(G.BOSS)) c.bossDmg = a[9];
  }
  results() {
    return this.cars.slice().sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.dist - a.dist).map((c, i) => ({ i: c.i, place: i + 1, fin: c.fin, boss: Math.round(c.bossDmg) }));
  }
};
