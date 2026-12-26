// Vitrin: açılış, kahraman ve araç seçim ekranlarının arkasındaki 3D sahne + küçük resimler.
(function () {
  const M = G.M;
  G.Show = class {
    constructor() {
      const sc = this.scene = new THREE.Scene(); this.bg = new THREE.Color(0x15a096); sc.background = this.bg.clone(); sc.fog = new THREE.Fog(0x15a096, 16, 46);
      this.hemi = new THREE.HemisphereLight(0xffffff, 0x4a4a55, 2.3); this.sun = new THREE.DirectionalLight(0xfff0d8, 2.4); this.sun.position.set(5, 9, 7); sc.add(this.hemi, this.sun);
      this.cam = new THREE.PerspectiveCamera(38, 1, 0.1, 200); this.cp = new THREE.Vector3(2, 3, 13); this.ct = new THREE.Vector3(0, 1.4, 0);
      const st = new THREE.Group(); M.cyl(st, 0x12382f, 5.4, 5.7, 0.5, 0, -0.26, 0, 0, 0, 0, 0, 40); M.torus(st, 0xffe14d, 5.45, 0.1, 0, 0, 0, Math.PI / 2, 0, 0, 1); M.bake(st); sc.add(st);
      this.floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x15a096 })); this.floor.position.y = -0.5; sc.add(this.floor);
      const pr = new THREE.Group(), r = G.rng(9); for (let i = 0; i < 34; i++) { const a = Math.PI + (r() - 0.5) * 3.6, d = 14 + r() * 18, s = 0.8 + r() * 1.1, p = M.sub(pr, Math.sin(a) * d, -0.5, Math.cos(a) * d); p.scale.setScalar(s); M.cyl(p, 0xffffff, 0.2, 0.3, 1.6, 0, 0.8, 0, 0, 0, 0, 0, 6); for (let k = 0; k < 3; k++) M.cone(p, k % 2 ? 0xe6e6e6 : 0xffffff, 1.7 - k * 0.42, 2.1, 0, 2.1 + k * 1.25, 0, 0, k, 0, 0, 7); } M.bake(pr); pr.children.forEach(m => m.material = this.pineM = new THREE.MeshLambertMaterial({ vertexColors: true })); sc.add(pr);
      this.car = new THREE.Group(); this.hero = new THREE.Group(); this.fxg = new THREE.Group(); sc.add(this.car, this.hero, this.fxg); this.t = 0; this.act = 0; this.fx = []; this.spin = 0; this.mode = 'title';
      const sh = new THREE.MeshBasicMaterial({ color: 0x06120f, transparent: true, opacity: 0.35, depthWrite: false }), sg = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2); this.s1 = new THREE.Mesh(sg, sh); this.s2 = new THREE.Mesh(sg, sh); this.s1.position.y = this.s2.position.y = 0.02; sc.add(this.s1, this.s2);
    }
    set(hero, car, pal) {
      const k = [hero, car, pal].join(); if (k === this.k) return; const hk = hero + ',' + pal, newHero = hk !== this.hk; this.k = k; this.hk = hk; this.id = hero; const c = this.col = G.colors(hero, pal);
      if (newHero) { this.hero.children.slice().forEach(o => { M.free(o); this.hero.remove(o); }); this.h = M.hero(hero, c); this.h.scale.setScalar(1.9); this.hero.add(this.h); this.hop = 0.6; this.clear(); }
      this.car.children.slice().forEach(o => { M.free(o); this.car.remove(o); }); this.c = M.car(car, hero, c); this.car.add(this.c);
      const b = new THREE.Color(c.main).lerp(new THREE.Color(c.dark), 0.35); this.tint = b; 
    }
    clear() { for (const f of this.fx) { this.fxg.remove(f.o); M.free(f.o); } this.fx = []; this.act = 0; }
    add(o, life, fn) { this.fxg.add(o); this.fx.push({ o, life, max: life, fn }); return o; }
    // Seçim ekranında gücü gösterir
    power() {
      if (this.act > 0) return; this.clear(); this.act = 2.4; const c = this.col, hp = this.hero.position, at = (t, fn) => this.fx.push({ o: new THREE.Group(), life: t, max: t, fn: () => {}, end: fn });
      const ring = (col, R, life, y = 0.15, flat = true) => { const o = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true })); if (flat) o.rotation.x = Math.PI / 2; o.position.set(hp.x, y, hp.z); this.add(o, life, (f, k) => { f.o.scale.setScalar(0.5 + k * R); f.o.material.opacity = 1 - k; }); };
      const bits = (n, cols, sp, y = 1.5) => { for (let i = 0; i < n; i++) { const o = new THREE.Group(); M.ball(o, cols[i % cols.length], 0, 0, 0, 0.12 + Math.random() * 0.2); o.position.set(hp.x, y, hp.z); const a = Math.random() * 6.28, v = [Math.cos(a) * sp * Math.random(), 4 + Math.random() * sp, Math.sin(a) * sp * Math.random()]; this.add(o, 1.2, (f, k, dt) => { v[1] -= 14 * dt; f.o.position.x += v[0] * dt; f.o.position.y += v[1] * dt; f.o.position.z += v[2] * dt; f.o.scale.setScalar(1 - k); }); } };
      if (this.id === 0) at(0.75, () => { G.audio.play('u0'); this.shake = 1; ring(c.glow, 11, 0.9); ring(c.second, 7, 0.7); bits(26, [c.main, c.second, c.dark, c.glow], 7, 0.3); this.carHop = 1; });
      if (this.id === 1) { G.audio.play('u1'); for (let i = 0; i < 3; i++) { const o = new THREE.Group(); M.ball(o, c.main, 0, 0, 0, 0.42, 0.32, 0.42); M.torus(o, c.second, 0.5, 0.07, 0, 0.36, 0, Math.PI / 2); M.ball(o, 0xff4438, 0, -0.05, 0.38, 0.14, 0.14, 0.14, 1); M.bake(o); this.add(o, 2.4, (f, k) => { const a = k * 9 + i * 2.09, R = 0.4 + Math.min(1, k * 3) * 2.1; f.o.position.set(hp.x + Math.cos(a) * R, 2.6 + Math.sin(a * 1.7) * 0.5, hp.z + Math.sin(a) * R); f.o.rotation.y = -a; f.o.scale.setScalar(Math.min(1, (1 - k) * 6)); }); } }
      if (this.id === 2) { const o = new THREE.Group(); M.ball(o, c.main, 0, 0, 0, 1, 1, 1, 0, 3); M.ball(o, 0xffffff, -0.45, 0.5, 0.62, 0.2, 0.13, 0.1); this.add(o, 1.25, (f, k) => { const s = 0.2 + k * k * 1.7; f.o.scale.setScalar(s); f.o.position.set(hp.x + 0.2, 2.95 + s * 0.3, hp.z + 0.9 + s * 0.8); }); at(1.25, () => { G.audio.play('pop'); bits(34, [c.main, c.second, c.glow], 9, 3.2); this.shake = 0.5; }); }
      if (this.id === 3) { G.audio.play('u3'); for (let i = 0; i < 8; i++) { const o = new THREE.Group(); M.torus(o, i % 2 ? c.second : c.glow, 0.7 + i * 0.32, 0.12, 0, 0, 0, Math.PI / 2, 0.1); this.add(o, 2.3, (f, k) => { const e = Math.min(1, k * 4) * Math.min(1, (1 - k) * 5); f.o.position.set(hp.x + Math.sin(k * 16 + i) * 0.35, 0.2 + i * 0.62, hp.z + Math.cos(k * 16 + i) * 0.35); f.o.scale.setScalar(Math.max(0.01, e)); f.o.rotation.y = k * 14; }); } }
      if (this.id === 4) { G.audio.play('u4'); this.night = 2.2; for (let i = 0; i < 18; i++) { const o = new THREE.Group(), a = i * 2.4, R = 1 + (i % 5) * 0.8; M.ball(o, c.glow, 0, 0, 0, 0.09, 0.09, 0.09, 1); this.add(o, 2.3, (f, k) => { f.o.position.set(hp.x + Math.cos(a + k * 3) * R, 0.6 + (i % 7) * 0.6 + Math.sin(k * 9 + i) * 0.3, hp.z + Math.sin(a + k * 3) * R); f.o.scale.setScalar(Math.sin(k * Math.PI)); }); } }
      if (this.id === 5) at(0.35, () => { G.audio.play('u5'); this.shake = 1; for (let i = 0; i < 5; i++) at(i * 0.13 + 0.01, () => ring(i % 2 ? c.second : c.glow, 5, 0.8, 2.2, false)); this.carHop = 0.6; });
    }
    update(dt, aspect) {
      this.t += dt; const t = this.t, m = this.mode, H = this.hero, C = this.car, dmp = 1 - Math.exp(-dt * 6);
      const L = { title: [[2.5, 0, 0.9], [-0.4, 0, -0.6], -0.25, -0.6, [0.4, 3.2, 15.2], [-0.4, 1.75, 0]], hero: [[-1.1, 0, 1.4], [-3.6, 0, -2.2], 0.15, 0.75, [1.9, 3.2, 14.6], [1.7, 1.45, 0]], car: [[-3.9, 0, -1.6], [-0.9, 0, 0.9], 0.3, null, [1.9, 3.6, 13.2], [1.8, 0.75, 0]], panel: [[-2.6, 0, 1.6], [-3.2, 0, -2.4], 0.25, 0.6, [2.6, 3.3, 15.4], [2.6, 1.5, 0]] }[m];
      H.position.lerp(new THREE.Vector3(...L[0]), dmp); C.position.lerp(new THREE.Vector3(...L[1]), dmp); this.cp.lerp(new THREE.Vector3(...L[4]).multiplyScalar(aspect < 1.5 ? 1 + (1.5 - aspect) * 0.75 : 1), dmp); this.ct.lerp(new THREE.Vector3(...L[5]), dmp);
      if (!this.h) return; const h = this.h, u = h.userData, a = this.act = Math.max(0, this.act - dt), k = a > 0 ? 1 - a / 2.4 : 0; this.hop = Math.max(0, (this.hop || 0) - dt);
      let y = this.hop > 0 ? Math.sin(this.hop / 0.6 * Math.PI) * 0.9 : 0, up = this.hop > 0 ? 1 : 0, ry = L[2] + Math.sin(t * 0.7) * 0.12 + (this.hop > 0 ? this.hop * 6 : 0), sq = 1;
      if (a > 0) { up = 1; if (this.id === 0) { const q = Math.min(1, k * 2.4 / 0.75); y = q < 1 ? Math.sin(q * Math.PI) * 2.4 : 0; up = q < 0.95 ? 1.3 : -0.4; sq = q >= 1 && k < 0.45 ? 0.82 : 1; } if (this.id === 3) { y = Math.sin(Math.min(1, k * 1.1) * Math.PI) * 2.2; ry += k * 12.5; } if (this.id === 5) sq = 1 + Math.sin(k * 40) * 0.04; if (this.id === 2) up = 0.3; }
      H.position.y = y; h.rotation.y = ry; h.scale.set(1.9 / Math.sqrt(sq), 1.9 * sq * (1 + Math.sin(t * 2.4) * 0.012), 1.9 / Math.sqrt(sq));
      u.arms.forEach(o => { const s = o.userData.side, w = Math.sin(t * 2.4 + s) * 0.08; o.rotation.z = G.lerp(o.rotation.z, s * (0.12 + w + Math.max(0, up) * 2.2), 0.25); o.rotation.x = G.lerp(o.rotation.x, up < 0 ? -0.9 : a > 0 ? -0.35 : -0.08, 0.2); });
      u.head.rotation.y = Math.sin(t * 0.9) * 0.22; u.head.rotation.x = a > 0 && this.id === 5 ? -0.35 : Math.sin(t * 1.3) * 0.05; if (u.key) u.key.rotation.z += dt * (a > 0 ? 14 : 2.5); if (u.wings) u.wings.forEach(w => w.rotation.y = w.userData.wing * (0.25 + Math.sin(t * (a > 0 ? 16 : 3)) * 0.25)); if (u.tail) u.tail.rotation.y = Math.sin(t * 2.6) * 0.35; if (u.bubble) u.bubble.scale.setScalar(a > 0 ? 0.01 : 0.17 + Math.sin(t * 1.8) * 0.07);
      this.spin += dt * 0.5; const want = L[3] == null ? this.spin : L[3]; let d = want - C.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); C.rotation.y += d * dmp; this.carHop = Math.max(0, (this.carHop || 0) - dt * 1.6); C.position.y = Math.abs(Math.sin(this.carHop * Math.PI * 2)) * this.carHop * 1.2; this.c.userData.body.position.y = Math.sin(t * 28) * 0.012;
      this.s1.position.set(H.position.x, 0.02, H.position.z); this.s1.scale.setScalar(1.3 / (1 + y * 0.4)); this.s2.position.set(C.position.x, 0.021, C.position.z); this.s2.scale.set(1.7, 1, 2.9); this.s2.rotation.y = C.rotation.y;
      this.fx.slice().forEach(f => { f.life -= dt; if (f.life <= 0) { this.fx.splice(this.fx.indexOf(f), 1); this.fxg.remove(f.o); M.free(f.o); f.end && f.end(); } else f.fn(f, 1 - f.life / f.max, dt); });
      this.night = Math.max(0, (this.night || 0) - dt); const nk = Math.min(1, this.night * 3); this.dk = G.lerp(this.dk || 0, nk, 0.15); this.hemi.intensity = 2.3 - this.dk * 1.9; this.sun.intensity = 2.4 - this.dk * 2.1;
      this.bg.lerp(this.tint, 0.08); const bg = this.scene.background.copy(this.bg).lerp(new THREE.Color(0x07061c), this.dk * 0.9); this.scene.fog.color.copy(bg); this.floor.material.color.copy(this.bg).multiplyScalar(0.8); this.pineM.color.copy(this.bg).multiplyScalar(0.75);
      this.shake = Math.max(0, (this.shake || 0) - dt * 1.8); const j = this.shake * this.shake * 0.35; this.cam.position.copy(this.cp).add(new THREE.Vector3((Math.random() - 0.5) * j, (Math.random() - 0.5) * j, 0)); this.cam.lookAt(this.ct);
    }
  };
  // Küçük resimler: modeli bir kez çizer, düğmelerde resim olarak kullanır.
  G.snap = function (gl, make, pos, look, fov = 32, w = 256, h = 256) {
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x555566, 2.5)); const l = new THREE.DirectionalLight(0xfff2dd, 2.4); l.position.set(4, 7, 6); sc.add(l); const o = make(sc); if (o) sc.add(o); const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 2000); cam.position.set(...pos); cam.lookAt(...look);
    const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace }); gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(sc, cam); const px = new Uint8Array(w * h * 4); gl.readRenderTargetPixels(rt, 0, 0, w, h, px); gl.setRenderTarget(null); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0); if (o) M.free(o); return cv.toDataURL();
  };
})();
