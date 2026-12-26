// Parkurun ve yarışın üç boyutlu görüntüsü.
(function () {
  const M = G.M;
  const TH = {
    forest: { top: 0x7fb7c4, hor: 0xd9e6cf, fog: [60, 330], ground: 0x3f7a45, ground2: 0x2f6440, road: ['#8d7450', '#a78a60', '#6f5a3e'], verge: 0x5a8a4a, hemi: [0xeaf6ff, 0x4d6b42, 2.2], sun: [0xfff0cf, 2.2], fence: 0xff7a2e, arch: 0x25463d },
    canyon: { top: 0x5a6fb0, hor: 0xffc28a, fog: [80, 420], ground: 0xd08a56, ground2: 0xb96d45, road: ['#c98f63', '#dba877', '#a87049'], verge: 0xd99a63, hemi: [0xffe4d0, 0xa8643f, 2.1], sun: [0xffc58a, 2.5], fence: 0x2aa198, arch: 0x7a3b2e },
    volcano: { top: 0x1d1430, hor: 0x8c2f2a, fog: [60, 330], ground: 0x3b3040, ground2: 0x2a2331, road: ['#5b505c', '#6e616c', '#453b48'], verge: 0x4a3d49, hemi: [0xc9b2ff, 0x7a3020, 2.0], sun: [0xffa06a, 2.2], fence: 0xffc42b, arch: 0x2e2a3a },
  };
  const tmpO = {}, V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), MX = new THREE.Matrix4(), C = new THREE.Color();
  const signTex = (txt, bg, fg, w = 512, h = 128) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; let f = h * 0.62; do { x.font = `400 ${f}px Bungee, Arial Black, sans-serif`; f -= 2; } while (x.measureText(txt).width > w * 0.9); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h * 0.54); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  G.signTex = signTex;
  G.sky = (th) => { const g = new THREE.SphereGeometry(900, 20, 12), a = g.attributes.position, col = [], t = new THREE.Color(th.top), h = new THREE.Color(th.hor); for (let i = 0; i < a.count; i++) { C.copy(h).lerp(t, G.clamp(a.getY(i) / 420, 0, 1)); col.push(C.r, C.g, C.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -1; return m; };
  G.THEMES = TH;

  function roadTexture(cols) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; const x = cv.getContext('2d'), r = G.rng(5); x.fillStyle = cols[0]; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 260; i++) { const u = r(), px = 256 * (0.5 + (u - 0.5) * (0.7 + 0.3 * r())); x.globalAlpha = 0.16 + r() * 0.2; x.fillStyle = r() < 0.5 ? cols[1] : cols[2]; const y = r() * 512, h = 80 + r() * 300, w = 1 + r() * 6; x.fillRect(px, y, w, h); x.fillRect(px, y - 512, w, h); } x.globalAlpha = 0.35; x.fillStyle = cols[2]; for (const p of [52, 96, 156, 200]) x.fillRect(p, 0, 11, 512); x.globalAlpha = 1; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }

  function ribbon(T, prof, colorFn, uv) { // prof: [[d, dy], ...]
    const pos = [], col = [], uvs = [], idx = [], n = prof.length, o = {};
    for (let i = 0; i <= T.N; i++) { T.at(i * T.step, 0, o); const cx = o.x, cz = o.z, y = o.y, ct = Math.cos(o.th), st = Math.sin(o.th); prof.forEach(([d, dy], j) => { pos.push(cx - ct * d, y + dy, cz + st * d); if (colorFn) { colorFn(C, i, j); col.push(C.r, C.g, C.b); } if (uv) uvs.push(j / (n - 1), i * T.step / 26); }); if (i < T.N) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (colorFn) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const inst = (scene, proto, list, shadow) => { // proto: bake edilmiş grup, list: [x,y,z,ry,s]
    for (const me of proto.children.filter(c => c.isMesh)) { const im = new THREE.InstancedMesh(me.geometry, me.material, list.length); list.forEach((p, i) => { MX.compose(V.set(p[0], p[1], p[2]), Q.setFromEuler(E.set(0, p[3], 0)), S.set(p[4], p[4] * (p[5] || 1), p[4])); im.setMatrixAt(i, MX); }); im.computeBoundingSphere(); scene.add(im); }
  };
  const proto = (fn) => { const g = new THREE.Group(); fn(g); return M.bake(g); };

  G.World = class {
    constructor(T, low) {
      this.T = T; const th = this.th = TH[T.def.theme], sc = this.scene = new THREE.Scene(), kind = T.def.theme, r = G.rng(T.def.seed * 7);
      sc.fog = new THREE.Fog(th.hor, ...th.fog); this.sky = G.sky(th); sc.add(this.sky);
      sc.add(new THREE.HemisphereLight(...th.hemi)); const sun = new THREE.DirectionalLight(...th.sun); sun.position.set(-60, 90, -40); sc.add(sun);
      const road = new THREE.Mesh(ribbon(T, [[-G.ROAD, 0.02], [-4, 0.06], [4, 0.06], [G.ROAD, 0.02]], null, true), new THREE.MeshLambertMaterial({ map: roadTexture(th.road) })); sc.add(road);
      const vg = new THREE.Color(th.verge), g2 = new THREE.Color(th.ground2);
      for (const s of [-1, 1]) { const p = [[11.3, 0], [13.5, -0.05], [17.5, -0.25], [30, -0.8]].map(([d, y]) => [d * s, y]); if (s < 0) p.reverse(); sc.add(new THREE.Mesh(ribbon(T, p, (c, i, j) => { const e = s < 0 ? 3 - j : j; c.copy(vg).lerp(g2, e / 5 + ((i * 7919) % 13) / 60); }), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); }
      this.terrain(T, th, kind); this.fence(T, th); this.props(T, th, kind, r, low); this.gate(T, th); this.fixtures(T);
      // toplanacaklar
      const bolt = proto(g => { M.tri(g, 0xffe14d, [[-0.1, 0.95], [0.5, 0.95], [0.18, 0.2], [0.55, 0.2], [-0.35, -1], [-0.05, -0.1], [-0.45, -0.1]], 0.24, 1); M.torus(g, 0x57e6d8, 1.0, 0.07, 0, 0, 0.12, 0, 0, 0, 1); });
      const crate = proto(g => { M.box(g, 0xff7a2e, 1.7, 1.7, 1.7, 0, 0, 0); for (const s of [-1, 1]) for (const q of [-1, 1]) { M.box(g, 0xfff3d6, 0.26, 1.84, 0.26, s * 0.78, 0, q * 0.78); M.box(g, 0xfff3d6, 1.8, 0.26, 0.26, 0, s * 0.78, q * 0.78); M.box(g, 0xfff3d6, 0.26, 0.26, 1.8, q * 0.78, s * 0.78, 0); } for (let i = 0; i < 4; i++) { const o = M.sub(g); o.rotation.y = i * Math.PI / 2; M.torus(o, 0xffffff, 0.27, 0.09, 0, 0.2, 0.88, 0, 0, 0, 1); M.box(o, 0xffffff, 0.16, 0.3, 0.1, 0, -0.2, 0.9, 0, 0, 0, 1); M.box(o, 0xffffff, 0.18, 0.16, 0.1, 0, -0.5, 0.9, 0, 0, 0, 1); } });
      this.itemM = { e: this.pool(bolt, T.items.filter(i => i.type === 'e').length), w: this.pool(crate, T.items.filter(i => i.type === 'w').length) };
      this.time = 0;
    }
    pool(p, n) { return p.children.filter(c => c.isMesh).map(me => { const im = new THREE.InstancedMesh(me.geometry, me.material, n); im.frustumCulled = false; this.scene.add(im); return im; }); }
    height(x, z) { // araziye yakın yol yüksekliği + tepeler
      const T = this.T; let ws = 0, wy = 0, md = 1e9; for (let i = 0; i < T.N; i += 4) { const dx = x - T.x[i], dz = z - T.z[i], d2 = dx * dx + dz * dz; if (d2 < md) md = d2; const w = 1 / (d2 * d2 + 1); ws += w; wy += w * T.y[i]; }
      const D = Math.sqrt(md), y = wy / ws, h = Math.sin(x * 0.021 + 1) * Math.cos(z * 0.017) * 9 + Math.sin(x * 0.05 + z * 0.043) * 4 + 8, k = G.clamp((D - 30) / 90, 0, 1);
      return [y - 1.5 + k * k * (3 - 2 * k) * h * (T.def.theme === 'canyon' ? 1.2 : 1.5), D];
    }
    terrain(T, th, kind) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.N; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
      this.bounds = [x0, x1, z0, z1]; const pad = 260; x0 -= pad; x1 += pad; z0 -= pad; z1 += pad; const n = 92, a = new THREE.Color(th.ground), b = new THREE.Color(th.ground2), r = G.rng(3);
      const pos = [], col = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = G.lerp(x0, x1, i / n), z = G.lerp(z0, z1, j / n), [h] = this.height(x, z); pos.push(x, h, z); C.copy(a).lerp(b, r()); if (kind === 'canyon' && h > 14) C.lerp(new THREE.Color(0xf0c89a), 0.35); col.push(C.r, C.g, C.b); if (i < n && j < n) { const k = j * (n + 1) + i; idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); this.scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
    }
    fence(T, th) {
      const posts = [], o = {}; for (let s = 0; s < T.L; s += 7) for (const q of [-1, 1]) { T.at(s, q * 16.3, o); posts.push([o.x, o.y + 0.4, o.z, o.th, 1]); }
      inst(this.scene, proto(g => { M.box(g, 0xf5efe0, 0.16, 1.7, 0.16, 0, 0, 0); M.box(g, th.fence, 0.2, 0.3, 0.2, 0, 0.7, 0); }), posts);
      for (const q of [-1, 1]) { const pos = [], idx = []; for (let i = 0; i <= T.N; i++) { T.at(i * T.step, q * 16.3, o); pos.push(o.x, o.y + 0.25, o.z, o.x, o.y + 0.95, o.z); if (i < T.N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); this.scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: th.fence, transparent: true, opacity: 0.6, side: THREE.DoubleSide }))); }
      // viraj okları
      const list = []; for (let i = 0; i < T.N; i += 9) if (Math.abs(T.k[i]) > 0.012) { const s = T.k[i] > 0 ? -1 : 1; T.at(i * T.step, s * 18, o); list.push([o.x, o.y + 1.6, o.z, o.th + Math.PI + (s > 0 ? 0 : 0), 1, 1, s]); }
      for (const s of [-1, 1]) { const l = list.filter(p => p[6] === s); if (l.length) inst(this.scene, proto(g => { M.box(g, 0x22252b, 2.6, 1.5, 0.12, 0, 0, 0); M.box(g, 0x8d8d8d, 0.16, 2.2, 0.1, 0, -1.2, -0.1); for (const x of [-0.55, 0.45]) for (const u of [-1, 1]) M.box(g, 0xffd23f, 0.75, 0.24, 0.14, x, u * 0.24, 0.02, 0, 0, u * s * 0.75, 1); }), l); }
    }
    props(T, th, kind, r, low) {
      const [x0, x1, z0, z1] = this.bounds, spots = (n, a, b) => { const l = []; let t = 0; while (l.length < n && t++ < n * 12) { const x = G.lerp(x0 - 130, x1 + 130, r()), z = G.lerp(z0 - 130, z1 + 130, r()), [y, D] = this.height(x, z); if (D > a && D < b) l.push([x, y, z, r() * 6.28, 0.8 + r() * 0.7]); } return l; }, k = low ? 0.55 : 1, sc = this.scene;
      if (kind === 'forest') {
        const pine = (c1, c2) => proto(g => { M.cyl(g, 0x5d4330, 0.3, 0.45, 3, 0, 1.4, 0, 0, 0, 0, 0, 6); for (let i = 0; i < 4; i++) M.cone(g, i % 2 ? c1 : c2, 3.1 - i * 0.65, 3.4, 0, 3.6 + i * 2.1, 0, 0, i, 0, 0, 7); });
        inst(sc, pine(0x2f7a4d, 0x286a47), spots(330 * k, 23, 120)); inst(sc, pine(0x4b9150, 0x3a8049), spots(260 * k, 21, 110));
        inst(sc, proto(g => { M.cyl(g, 0xe9e2d2, 0.2, 0.28, 5, 0, 2.5, 0, 0, 0, 0, 0, 6); M.ball(g, 0xe0a63c, 0, 6, 0, 2, 2.3, 2, 0, 0); M.ball(g, 0xc97f2e, 0.9, 5, 0.6, 1.3, 1.3, 1.3, 0, 0); }), spots(90 * k, 21, 90));
        inst(sc, proto(g => { M.ball(g, 0x8b9a94, 0, 0.5, 0, 1.6, 1.2, 1.3, 0, 0); M.ball(g, 0x6f8f5a, 0.2, 1.3, 0, 1.0, 0.35, 0.8, 0, 0); }), spots(110 * k, 19, 80)); inst(sc, proto(g => { for (let i = 0; i < 4; i++) M.cone(g, 0x5fa354, 0.3, 1.3, Math.sin(i * 2) * 0.5, 0.5, Math.cos(i * 2) * 0.5, 0, 0, Math.sin(i) * 0.3, 0, 4); }), spots(260 * k, 18.5, 40));
      }
      if (kind === 'canyon') {
        const chim = (h, w) => proto(g => { M.cyl(g, 0xe7b98a, w * 0.55, w, h, 0, h / 2, 0, 0, 0, 0, 0, 7); M.cyl(g, 0xf3d3a8, w * 0.62, w * 0.72, h * 0.18, 0, h * 0.55, 0, 0, 0, 0, 0, 7); M.cone(g, 0x7d4a3a, w * 0.95, h * 0.32, 0, h * 1.12, 0, 0, 0, 0, 0, 7); M.box(g, 0x7a4632, w * 0.4, h * 0.13, 0.4, 0, h * 0.36, w * 0.78); });
        inst(sc, chim(14, 3), spots(110 * k, 27, 120)); inst(sc, chim(24, 5), spots(60 * k, 34, 150)); inst(sc, chim(8, 1.9), spots(130 * k, 22, 70));
        inst(sc, proto(g => { M.ball(g, 0xc9744a, 0, 0.6, 0, 1.8, 1.2, 1.5, 0, 0); }), spots(150 * k, 19, 90)); inst(sc, proto(g => { for (let i = 0; i < 4; i++) M.ball(g, i % 2 ? 0x8f9a4f : 0xa7a85a, Math.sin(i * 1.7) * 0.6, 0.4, Math.cos(i * 1.7) * 0.6, 0.6, 0.55, 0.6, 0, 0); }), spots(170 * k, 18.5, 50));
        this.balloons = []; const cs = [[0xe94f4f, 0xfff0d0], [0x2aa198, 0xffd166], [0x7a5bd0, 0xffb3c7], [0xffa62b, 0x2b59c3], [0xffffff, 0xe94f4f]]; for (let i = 0; i < 11; i++) { const [a, b] = cs[i % 5], g = proto(g => { for (let j = 0; j < 8; j++) { const w = M.add(g, new THREE.SphereGeometry(7, 3, 9, j * Math.PI / 4, Math.PI / 4), j % 2 ? a : b, [0, 11, 0], [0, 0, 0], [1, 1.12, 1]); } M.cone(g, a, 4.2, 5, 0, 3.6, 0, Math.PI); M.box(g, 0x8a5a34, 1.9, 1.5, 1.9, 0, -0.6, 0); }); g.position.set(G.lerp(x0 - 60, x1 + 60, r()), 45 + r() * 45, G.lerp(z0 - 60, z1 + 60, r())); g.userData.y = g.position.y; g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.fog = false; } }); sc.add(g); this.balloons.push(g); }
      }
      if (kind === 'volcano') {
        const v = new THREE.Group(), cx = (x0 + x1) / 2 + 20, cz = z1 + 400; M.cyl(v, 0x2a182c, 45, 230, 230, 0, 100, 0, 0, 0, 0, 0, 11); M.cyl(v, 0xff7a1f, 42, 42, 4, 0, 214, 0, 0, 0, 0, 1, 11); for (let i = 0; i < 6; i++) { const q = M.sub(v); q.rotation.y = Math.PI + (i - 2.5) * 0.42; M.box(q, i % 2 ? 0xffb02e : 0xff5a1f, 9, 175, 3, 0, 128, 120, -0.68, 0, (i - 2.5) * 0.04, 1); } M.bake(v); v.position.set(cx, -10, cz); v.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.fog = false; } }); sc.add(v);
        const spike = (a, h) => proto(g => { M.cone(g, a, 2.6, h, 0, h / 2 - 0.5, 0, 0, 0, 0.1, 0, 5); M.cone(g, 0x5c4a62, 1.5, h * 0.6, 1.8, h * 0.28, 0.6, 0, 0, -0.25, 0, 5); }); inst(sc, spike(0x4c3d52, 11), spots(200 * k, 22, 110)); inst(sc, spike(0x3d3145, 20), spots(80 * k, 30, 130));
        inst(sc, proto(g => { M.cyl(g, 0xff6a1a, 4, 4, 0.3, 0, 0.35, 0, 0, 0, 0, 1, 7); M.cyl(g, 0xffd04a, 2.3, 2.3, 0.3, 0.4, 0.42, 0.2, 0, 0, 0, 1, 6); M.cyl(g, 0x231c29, 4.9, 5.2, 0.5, 0, 0.05, 0, 0, 0, 0, 0, 7); }), spots(120 * k, 25, 100)); inst(sc, proto(g => { for (const [x, h] of [[0, 3], [0.8, 1.9], [-0.7, 1.5]]) M.cone(g, 0xb47bff, 0.55, h, x, h / 2, x * 0.4, 0, 0, -x * 0.25, 1, 5); }), spots(70 * k, 19, 60));
      }
      // yarış tabelaları: hepsi uydurma markalar
      const ads = [['ZIPLA LASTİK', '#ff6b2c', '#fff8e2'], ['GÜM GAZOZ', '#0e7c7b', '#ffe14d'], ['TAVUK EKSPRES', '#ffe14d', '#b3261e'], ['ÇATLAK TAMİR', '#4a2f8f', '#9af5d6'], ['PASTA & FREN', '#ff6fae', '#ffffff'], ['VİDALI KAFE', '#17324a', '#ffb52e']], o = {};
      for (let i = 0; i < 12; i++) { const s = 60 + i * T.L / 12, side = i % 2 ? 1 : -1; T.at(s, side * 20, o); const g = new THREE.Group(), [t, a, b] = ads[i % 6]; for (const x of [-3, 3]) M.box(g, 0xd9d4c7, 0.25, 4.6, 0.25, x, 1.6, -0.15); M.box(g, 0x22252b, 7.6, 2.2, 0.2, 0, 3.2, -0.12); M.bake(g); const p = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.8), new THREE.MeshBasicMaterial({ map: signTex(t, a, b) })); p.position.set(0, 3.2, 0.01); g.add(p); g.position.set(o.x, o.y, o.z); g.rotation.y = o.th + Math.PI + side * 0.35; sc.add(g); }
    }
    gate(T, th) {
      const g = new THREE.Group(), o = T.at(2, 0, {}); for (const s of [-1, 1]) { for (const z of [-0.8, 0.8]) for (const x of [13, 15]) M.box(g, 0xdfe4e6, 0.28, 9.5, 0.28, s * x, 4.4, z); for (let i = 0; i < 5; i++) for (const z of [-0.8, 0.8]) M.box(g, 0xb9c2c6, 0.16, 2.7, 0.14, s * 14, 1.2 + i * 1.8, z, 0, 0, (i % 2 ? 1 : -1) * 0.8); }
      for (const y of [8.2, 9.8]) for (const z of [-0.8, 0.8]) M.box(g, 0xdfe4e6, 30.5, 0.3, 0.3, 0, y, z); for (let i = -9; i <= 9; i++) M.box(g, 0xb9c2c6, 0.16, 2.1, 0.14, i * 1.6, 9, -0.8, 0, 0, (i % 2 ? 1 : -1) * 0.75); M.box(g, th.arch, 15, 3.4, 0.5, 0, 10, 0); M.bake(g);
      for (const q of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 2.8), new THREE.MeshBasicMaterial({ map: signTex('GÜMBÜR RALLİ', '#ff6b2c', '#fff8e2', 1024, 202) })); p.position.set(0, 10, q * 1.0); p.rotation.y = q > 0 ? 0 : Math.PI; g.add(p); }
      g.position.set(o.x, o.y, o.z); g.rotation.y = o.th; this.scene.add(g);
      const cv = document.createElement('canvas'); cv.width = 176; cv.height = 32; const x = cv.getContext('2d'); for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#1d1f24'; x.fillRect(i * 16, j * 16, 16, 16); } const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; const lg = new THREE.PlaneGeometry(23, 4); lg.rotateX(-Math.PI / 2); const l = new THREE.Mesh(lg, new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2 })); l.rotation.y = o.th; l.position.set(o.x, o.y + 0.12, o.z); this.scene.add(l);
    }
    fixtures(T) { // rampalar ve hız şeritleri
      this.padM = []; const put = (g, s, d) => { const o = T.at(s, d, {}); g.position.set(o.x, o.y, o.z); g.rotation.set(-Math.atan(o.slope), o.th, 0, 'YXZ'); this.scene.add(g); };
      for (const r of T.ramps) { const g = new THREE.Group(), w = r.w * 2; const ge = new THREE.BufferGeometry(); const a = [-w / 2, 0.05, 0], b = [w / 2, 0.05, 0], c = [w / 2, r.h, r.len], d = [-w / 2, r.h, r.len], e = [w / 2, 0, r.len], f = [-w / 2, 0, r.len]; ge.setAttribute('position', new THREE.Float32BufferAttribute([a, d, c, a, c, b, b, c, e, a, f, d, d, f, e, d, e, c].flat(), 3)); ge.computeVertexNormals(); g.add(new THREE.Mesh(ge, new THREE.MeshLambertMaterial({ color: 0xd9803c, side: THREE.DoubleSide }))); for (let i = 1; i < 4; i++) for (const s of [-1, 1]) M.box(g, 0xfff3d6, 2.7, 0.08, 0.55, s * 1.05, r.h * i / 4 + 0.08, r.len * i / 4, -Math.atan(r.h / r.len), s * 0.5, 0, 1); put(M.bake(g), r.s, r.d); }
      for (const p of T.pads) { const g = new THREE.Group(); M.box(g, 0x173a4a, p.w * 2, 0.1, p.len, 0, 0.1, p.len / 2); const ch = []; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) ch.push(M.box(g, 0x57e6ff, 2.4, 0.06, 0.6, s * 0.95, 0.2, 1.6 + i * 2.8, 0, s * 0.6, 0, 1)); put(M.bake(g), p.s, p.d); }
    }
    items(items, time) {
      const T = this.T, k = { e: 0, w: 0 }, o = tmpO;
      for (const it of items) { const i = k[it.type]++; if (!it.pos) it.pos = T.at(it.s, it.d, {}); const p = it.pos, s = it.back > 0.35 ? 0 : it.back > 0 ? 1 - it.back / 0.35 : 1; MX.compose(V.set(p.x, p.y + 1.35 + Math.sin(time * 3 + it.s) * 0.18, p.z), Q.setFromEuler(E.set(0, it.type === 'e' ? p.th + Math.PI + Math.sin(time * 2 + it.s) * 0.7 : time * 1.5 + it.s, 0)), S.setScalar(s * (it.type === 'e' ? 0.95 : 1))); for (const im of this.itemM[it.type]) im.setMatrixAt(i, MX); }
      for (const l of Object.values(this.itemM)) for (const im of l) im.instanceMatrix.needsUpdate = true;
      if (this.balloons) for (const b of this.balloons) b.position.y = b.userData.y + Math.sin(time * 0.3 + b.position.x) * 3;
    }
    free() { this.scene.traverse(m => { if (m.isMesh || m.isSprite) { m.geometry && m.geometry.dispose(); if (m.material.map) m.material.map.dispose(); if (m.isInstancedMesh) m.dispose(); } }); }
  };

  // Yarış sahnesi: araçlar, mermiler, parçacıklar, kamera
  G.RaceView = class {
    constructor(sim, roster, low) {
      this.sim = sim; this.w = new G.World(sim.T, low); const sc = this.scene = this.w.scene; this.cam = new THREE.PerspectiveCamera(62, 1, 0.3, 1400); this.camS = null; this.shake = 0;
      const sh = this.shadow = new THREE.MeshBasicMaterial({ color: 0x0a1210, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), sg = new THREE.CircleGeometry(1, 20); sg.rotateX(-Math.PI / 2); this.sg = sg;
      this.cars = roster.map((r, i) => { const g = M.car(r.car, r.hero, r.col); sc.add(g); const s = new THREE.Mesh(sg, sh); s.scale.set(1.5, 1, 2.7); sc.add(s); g.userData.shadow = s;
        const dr = M.sub(g); dr.visible = false; for (let k = 0; k < 3; k++) { const q = M.sub(dr, Math.sin(k * 2.1) * 1.3, 2.9, Math.cos(k * 2.1) * 1.3); M.ball(q, 0x15a096, 0, 0, 0, 0.32, 0.24, 0.32); M.torus(q, 0xe39a45, 0.34, 0.05, 0, 0.26, 0, Math.PI / 2); M.ball(q, 0xff4438, 0, -0.06, 0.28, 0.1, 0.1, 0.1, 1); } M.bake(dr); g.userData.drones = dr;
        const gu = M.sub(g); gu.visible = false; for (let k = 0; k < 7; k++) M.ball(gu, k % 2 ? 0xff8fc0 : 0xff6fae, Math.sin(k * 0.9) * 1.3, 0.3 + (k % 3) * 0.25, Math.cos(k * 0.9) * 1.9, 0.6, 0.45, 0.6); M.bake(gu); g.userData.gum = gu;
        if (r.kind === 'human' && i !== sim.me) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex(G.HEROES[r.hero].name, '#12382f', '#ffe14d', 384, 96), depthTest: false })); sp.scale.set(4.4, 1.1, 1); sp.position.y = 4.6; g.add(sp); }
        return g; });
      if (sim.boss) { this.boss = M.boss(); sc.add(this.boss); this.bs = new THREE.Mesh(sg, sh); this.bs.scale.set(4.4, 1, 6.2); sc.add(this.bs); }
      // parçacıklar
      this.pn = low ? 160 : 320; this.ps = []; this.pm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), this.pn); this.pm.frustumCulled = false; for (let i = 0; i < this.pn; i++) { this.ps.push({ l: 0 }); this.pm.setColorAt(i, C.set(0xffffff)); } sc.add(this.pm); this.pi = 0;
      this.objs = new Map(); this.low = low;
    }
    p(x, y, z, vx, vy, vz, size, life, col, grow = 0, g = 9) { const i = this.pi = (this.pi + 1) % this.pn; Object.assign(this.ps[i], { x, y, z, vx, vy, vz, s: size, l: life, m: life, grow, g }); this.pm.setColorAt(i, C.set(col)); this.pm.instanceColor.needsUpdate = true; }
    burst(s, d, h, cols, n, sp = 8, size = 0.4) { const o = this.sim.T.at(s, d, {}); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(); this.p(o.x, o.y + h, o.z, Math.cos(a) * sp * u, 3 + Math.random() * sp, Math.sin(a) * sp * u, size * (0.5 + Math.random()), 0.5 + Math.random() * 0.6, cols[i % cols.length], 0, 16); } }
    obj(key, make) { let o = this.objs.get(key); if (!o) { o = make(); this.objs.set(key, o); this.scene.add(o); } o.userData.seen = this.frame; return o; }
    place(g, c, extraYaw = 0) { const o = this.sim.T.at(c.dist, c.d, tmpO); g.position.set(o.x, o.y + c.h, o.z); g.rotation.set(-Math.atan(o.slope) * (c.h > 0.3 ? 0.3 : 1), o.th - c.psi + extraYaw, 0, 'YXZ'); return o; }
    update(dt, focus) {
      const sim = this.sim, T = sim.T, t = this.t = (this.t || 0) + dt; this.frame = (this.frame || 0) + 1; this.w.items(sim.items, t);
      sim.cars.forEach((c, i) => {
        const g = this.cars[i], u = g.userData, o = this.place(g, c, -c.turn), ground = o.y, b = u.body, moving = Math.abs(c.v);
        g.rotation.x += c.vh > 0.5 ? -0.12 : c.h > 0.5 ? 0.06 : 0; u.shadow.position.set(o.x, ground + 0.14, o.z); u.shadow.rotation.y = g.rotation.y; u.shadow.scale.set(1.5 / (1 + c.h * 0.1), 1, 2.7 / (1 + c.h * 0.1));
        b.rotation.z = G.lerp(b.rotation.z, c.steer * Math.min(1, moving / 25) * 0.1, 0.2); b.position.y = Math.sin(t * 31 + i) * 0.018 * Math.min(1, moving / 10); if (c.st.air > 0 || c.st.fly > 0) b.rotation.z = Math.sin(t * 6) * (c.st.air > 0 ? 0.5 : 0.14);
        for (const w of u.wheels) { w.userData.spin.rotation.x += c.v * dt / w.userData.r; if (w.userData.front) w.rotation.y = -c.steer * 0.4; }
        u.drones.visible = c.st.drone > 0; if (u.drones.visible) u.drones.rotation.y = t * 3; u.gum.visible = c.st.gum > 0;
        const fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y), R = u.rear, bx = o.x + fx * (R[2] - 0.4), bz = o.z + fz * (R[2] - 0.4), by = ground + c.h;
        if (moving > 12 && c.h < 0.3 && Math.random() < (this.low ? 0.18 : 0.4)) { const s = Math.random() < 0.5 ? 1 : -1; this.p(bx + fz * s, by + 0.3, bz - fx * s, (Math.random() - 0.5) * 2, 1.4, (Math.random() - 0.5) * 2, 0.16, 0.5, this.w.th.road[1], 0.7, 0); }
        if (c.st.boost > 0) for (let k = 0; k < 2; k++) this.p(bx, by + 0.7, bz, -fx * 6 + (Math.random() - 0.5) * 3, 0.5, -fz * 6 + (Math.random() - 0.5) * 3, 0.34, 0.3, k ? 0xffe14d : 0x57e6ff, -0.8, 0);
        if (c.st.slow > 0 && Math.random() < 0.3) this.p(o.x, by + 2.4, o.z, (Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3, 0.2, 0.5, 0xffffff, 0, 4);
        if (c.st.dark > 0 && Math.random() < 0.6) this.p(o.x + (Math.random() - 0.5) * 2.4, by + 2 + Math.random(), o.z + (Math.random() - 0.5) * 2.4, 0, 1, 0, 0.6, 0.6, 0x1b1a3d, 0.6, 0);
      });
      if (sim.boss) { const b = sim.boss, g = this.boss, o = this.place(g, { dist: b.dist, d: b.d, psi: 0, h: 0 }), u = g.userData; this.bs.position.set(o.x, o.y + 0.16, o.z); this.bs.rotation.y = g.rotation.y; u.siren.rotation.y = t * 7; u.body.position.y = Math.sin(t * 27) * 0.04; const sw = Math.sin(t * 5) * 0.5 + (b.swing > 0 ? Math.sin(b.swing * 9) * 1.6 : 0); u.blades.forEach(a => { a.rotation.x = sw * a.userData.side - 0.2; a.rotation.z = -a.userData.side * (0.2 + Math.abs(sw) * 0.4); });
        const fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y); if (!b.dead || Math.random() < 0.5) for (let k = 0; k < (this.low ? 1 : 3); k++) { const s = [-1.5, -0.5, 0.5, 1.5][Math.random() * 4 | 0]; this.p(o.x - fx * 4.4 - fz * s, o.y + 3.8, o.z - fz * 4.4 + fx * s, -fx * 3, 3 + Math.random() * 3, -fz * 3, 0.6, 0.6, b.dead ? 0x777788 : k ? 0xff6b2c : 0xffd23f, b.dead ? 1 : -0.7, -2); } if (b.dead) { g.rotation.z = Math.min(0.22, b.dead * 0.2); u.man.position.y = 4.2 - Math.min(1.4, b.dead); } }
      for (const s of sim.shots) { const key = s, m = this.obj(key, () => s.w === 'hortum' ? this.tornado() : M.weapon(s.w)); const o = T.at(s.s, s.d, tmpO); m.position.set(o.x, o.y + s.h, o.z); if (s.w === 'hortum') { m.rotation.y = t * 9; for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28; this.p(o.x + Math.cos(a) * 4, o.y + Math.random() * 8, o.z + Math.sin(a) * 4, -Math.sin(a) * 9, 5, Math.cos(a) * 9, 0.3, 0.5, k ? 0xffffff : 0x7be4ff, 0, 0); } } else if (s.w === 'tavuk') { m.rotation.set(0, o.th, Math.sin(t * 25) * 0.35, 'YXZ'); m.scale.setScalar(1.5); } else { m.rotation.set(t * 6, o.th, 0); m.scale.setScalar(1.15); } }
      for (const s of sim.puddles) { const m = this.obj(s, () => { const g = new THREE.Group(); if (s.w === 'sakiz') { for (let i = 0; i < 6; i++) M.ball(g, i % 2 ? 0xff8fc0 : 0xff6fae, Math.sin(i * 1.05) * 1.5, 0.3 + (i % 2) * 0.4, Math.cos(i * 1.05) * 1.2, 1.1, 0.8, 1.1, 0, 1); } else for (let i = 0; i < 12; i++) M.ball(g, i % 3 ? 0xffffff : 0xbdf0ff, Math.sin(i * 2.4) * (0.5 + i * 0.16), 0.3, Math.cos(i * 2.4) * (0.5 + i * 0.16), 0.4 + (i % 4) * 0.14, 0.4 + (i % 3) * 0.14, 0.5, 0, 1); M.bake(g); const o = T.at(s.s, s.d, {}); g.position.set(o.x, o.y, o.z); return g; }); m.scale.setScalar(Math.min(1, s.life * 2)); }
      for (const s of sim.waves) { const m = this.obj(s, () => { const g = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 48), new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: 0.8 })); g.rotation.x = Math.PI / 2; s.full = s.life; return g; }), k = 1 - s.life / s.full, c = sim.cars[s.c], o = T.at(c.dist, c.d, tmpO); m.position.set(o.x, o.y + 1, o.z); m.scale.set(1 + k * s.max * 0.6, 1 + k * s.max * 0.6, 9); m.material.opacity = 0.85 * (1 - k); }
      for (const s of sim.drops) { const m = this.obj(s, () => { const g = new THREE.Group(), o = T.at(s.s, s.d, {}); const r = new THREE.Mesh(this.sg, new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); r.scale.setScalar(s.r); g.add(r); M.torus(g, 0xffe14d, s.r, 0.12, 0, 0.1, 0, Math.PI / 2, 0, 0, 1); const f = M.sub(g); M.ball(f, 0xff6b2c, 0, 0, 0, 1.1, 1.1, 1.1, 1); M.ball(f, 0xffe14d, 0, 0.3, 0.2, 0.9, 0.9, 0.9, 1); g.userData.f = f; g.position.set(o.x, o.y + 0.2, o.z); return g; }); m.userData.f.position.y = 1 + s.t * 24; }
      for (const [k, m] of this.objs) if (m.userData.seen !== this.frame) { this.scene.remove(m); M.free(m); this.objs.delete(k); }
      this.ps.forEach((p, i) => { if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s = Math.max(0, p.s + p.grow * dt); MX.makeScale(p.l > 0 ? p.s * Math.min(1, p.l / p.m * 2) : 0, p.l > 0 ? p.s * Math.min(1, p.l / p.m * 2) : 0, p.l > 0 ? p.s * Math.min(1, p.l / p.m * 2) : 0).setPosition(p.x, p.y, p.z); this.pm.setMatrixAt(i, MX); } else if (!p.z0) { p.z0 = 1; this.pm.setMatrixAt(i, MX.makeScale(0, 0, 0)); } }); this.pm.instanceMatrix.needsUpdate = true;
      this.camera(dt, sim.cars[focus]);
    }
    tornado() { const g = new THREE.Group(); for (let i = 0; i < 7; i++) M.torus(g, i % 2 ? 0xffffff : 0x7be4ff, 1 + i * 0.75, 0.28, Math.sin(i) * 0.5, 0.6 + i * 1.5, Math.cos(i) * 0.5, Math.PI / 2, 0.1 * (i % 3)); return M.bake(g); }
    camera(dt, c) {
      const T = this.sim.T, o = T.at(c.dist, c.d, {}), yaw = o.th - c.psi * 0.55, intro = this.sim.time < -1.6, k = this.camS && !this.cut ? 1 - Math.exp(-dt * 7) : 1; this.cut = false;
      if (!this.camS) this.camS = { yaw, h: 0, f: 62 }; const s = this.camS; let dy = yaw - s.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.yaw += dy * k; s.h += (c.h - s.h) * (1 - Math.exp(-dt * 5)); const boost = c.st.boost > 0 ? 9 : 0; s.f += (60 + Math.min(14, Math.max(0, c.v) * 0.26) + boost - s.f) * (1 - Math.exp(-dt * 4));
      let yy = s.yaw, back = 9.4 + Math.max(0, c.v) * 0.028, up = 4.7; if (intro) { const q = G.clamp((-1.6 - this.sim.time) / 2.4, 0, 1); yy += q * 2.6; up += q * 1.5; back -= q * 1.5; } if (c.fin) { this.orb = (this.orb || 0) + dt * 0.5; yy += this.orb; }
      this.shake = Math.max(0, this.shake - dt * 2); const j = this.shake * this.shake * 0.7;
      const cx = o.x - Math.sin(yy) * back, cz = o.z - Math.cos(yy) * back; this.cam.position.set(cx + (Math.random() - 0.5) * j, o.y + s.h + up + (Math.random() - 0.5) * j, cz); const la = intro || c.fin ? 0 : 9; this.cam.lookAt(o.x + Math.sin(yy) * la, o.y + s.h + 1.7, o.z + Math.cos(yy) * la); if (Math.abs(this.cam.fov - s.f) > 0.05) { this.cam.fov = s.f; this.cam.updateProjectionMatrix(); } this.w.sky.position.copy(this.cam.position); this.w.sky.position.y -= 40;
    }
    free() { this.w.free(); }
  };
})();
