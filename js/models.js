// Bütün modeller basit geometrik parçalardan kodla kurulur; dışarıdan model veya görsel yoktur.
// Ön taraf +z, sol taraf +x.
(function () {
  const M = G.M = {}, geo = {};
  const mats = {};
  M.mat = (c, glow) => { const k = c + (glow ? 'g' : ''); return mats[k] || (mats[k] = glow ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c, flatShading: true })); };
  const g = (k, f) => geo[k] || (geo[k] = f());
  M.add = (p, ge, c, pos = [0, 0, 0], rot = [0, 0, 0], sc = [1, 1, 1], glow) => {
    const m = new THREE.Mesh(ge, M.mat(c, glow)); m.position.set(...pos); m.rotation.set(...rot); if (typeof sc === 'number') sc = [sc, sc, sc]; m.scale.set(...sc); p.add(m); return m;
  };
  const box = (p, c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, glow) => M.add(p, g('b', () => new THREE.BoxGeometry(1, 1, 1)), c, [x, y, z], [rx, ry, rz], [w, h, d], glow);
  const ball = (p, c, x, y, z, sx, sy = sx, sz = sx, glow, det = 1) => M.add(p, g('i' + det, () => new THREE.IcosahedronGeometry(1, det)), c, [x, y, z], [0, 0, 0], [sx, sy, sz], glow);
  const cyl = (p, c, r1, r2, h, x, y, z, rx = 0, ry = 0, rz = 0, glow, n = 12) => M.add(p, g(`c${(r1 / (r2 || 1)).toFixed(2)}_${n}_${r2 ? 1 : 0}`, () => new THREE.CylinderGeometry(r2 ? r1 / r2 : 1, r2 ? 1 : 0, 1, n)), c, [x, y, z], [rx, ry, rz], [r2 || r1, h, r2 || r1], glow);
  const cone = (p, c, r, h, x, y, z, rx = 0, ry = 0, rz = 0, glow, n = 8) => M.add(p, g('k' + n, () => new THREE.ConeGeometry(1, 1, n)), c, [x, y, z], [rx, ry, rz], [r, h, r], glow);
  const torus = (p, c, r, t, x, y, z, rx = 0, ry = 0, rz = 0, glow) => M.add(p, g('t' + (t / r).toFixed(2), () => new THREE.TorusGeometry(1, t / r, 7, 16)), c, [x, y, z], [rx, ry, rz], r, glow);
  // üstü altından farklı ölçüde kutu: gövdeler için
  const taper = (p, c, w1, d1, w2, d2, h, x, y, z, dz = 0) => {
    const ge = new THREE.BoxGeometry(1, 1, 1), a = ge.attributes.position;
    for (let i = 0; i < a.count; i++) { const top = a.getY(i) > 0; a.setXYZ(i, a.getX(i) * (top ? w2 : w1), a.getY(i) * h, a.getZ(i) * (top ? d2 : d1) + (top ? dz : 0)); }
    ge.computeVertexNormals(); return M.add(p, ge, c, [x, y, z]);
  };
  const tri = (p, c, pts, thick = 0.06, glow) => { // ince üçgen/çokgen levha
    const s = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1]))); const ge = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }); return M.add(p, ge, c, [0, 0, 0], [0, 0, 0], 1, glow);
  };
  Object.assign(M, { box, ball, cyl, cone, torus, taper, tri });
  const sub = (p, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
  M.sub = sub;

  // Sabit parçaları tek geometriye toplar (tabletlerde çizim sayısını düşürür). userData.keep olan gruplar ayrı kalır.
  M.bake = (root) => {
    root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), lists = [[], []], kill = [];
    const walk = (o) => { for (const ch of o.children) { if (ch.userData.keep) continue; if (ch.isMesh && !ch.material.map) { lists[ch.material.isMeshBasicMaterial ? 1 : 0].push(ch); kill.push(ch); } walk(ch); } };
    walk(root);
    lists.forEach((list, gi) => {
      if (!list.length) return; const pos = [], col = [], v = new THREE.Vector3(), m = new THREE.Matrix4();
      for (const me of list) {
        const ge = me.geometry.index ? me.geometry.toNonIndexed() : me.geometry, a = ge.attributes.position, c = me.material.color; m.multiplyMatrices(inv, me.matrixWorld); const flip = m.determinant() < 0;
        for (let i = 0; i < a.count; i++) { const j = flip ? (i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i) : i; v.fromBufferAttribute(a, j).applyMatrix4(m); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
      }
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ge.computeVertexNormals();
      root.add(new THREE.Mesh(ge, gi ? (M.bakedGlow ||= new THREE.MeshBasicMaterial({ vertexColors: true })) : (M.baked ||= new THREE.MeshLambertMaterial({ vertexColors: true }))));
    });
    kill.forEach(k => k.parent.remove(k)); return root;
  };
  M.free = (o) => o.traverse(m => { if (m.isMesh || m.isSprite) { if (m.geometry && !Object.values(geo).includes(m.geometry)) m.geometry.dispose(); if (m.material.map) { m.material.map.dispose(); m.material.dispose(); } } });

  const face = (h, y, z, gap = 0.16, r = 0.12, look = 0x1c1420, brow) => { for (const s of [-1, 1]) { ball(h, 0xffffff, s * gap, y, z, r, r * 1.15, r * 0.7); ball(h, look, s * gap * 0.85, y - 0.01, z + r * 0.62, r * 0.52, r * 0.6, r * 0.3); if (brow != null) box(h, brow, r * 2.4, r * 0.55, r * 0.8, s * gap, y + r * 1.25, z + 0.03, 0, 0, s * 0.38); } };

  // --- Kahramanlar. sit=true: yalnızca gövde üstü (araçta oturan hâli) ---
  M.hero = (id, col, sit) => {
    const c = col, r = new THREE.Group(), b = sub(r, 0, sit ? 0 : 0.75, 0); const arms = [];
    const arm = (s, x, y, fn) => { const a = sub(b, s * x, y, 0); a.userData.keep = !sit; a.userData.side = s; fn(a, s); arms.push(a); return a; };
    const legs = (cl, foot, w = 0.17, gap = 0.24) => { if (sit) return; for (const s of [-1, 1]) { cyl(r, cl, w, w * 1.1, 0.6, s * gap, 0.45, 0); ball(r, foot, s * gap, 0.13, 0.08, w * 1.5, 0.15, w * 2); } };
    const head = sub(b, 0, 1, 0); r.userData.head = head; head.userData.keep = !sit;
    if (id === 0) { // dağ devi
      if (!sit) for (const s of [-1, 1]) { ball(r, c.main, s * 0.42, 0.42, 0, 0.3, 0.46, 0.32, 0, 0); ball(r, c.dark, s * 0.44, 0.14, 0.12, 0.36, 0.17, 0.44, 0, 0); }
      ball(b, c.main, 0, 0.62, 0, 0.95, 0.78, 0.62, 0, 0); ball(b, c.dark, 0, 0.12, 0, 0.6, 0.3, 0.46, 0, 0); ball(b, c.second, 0, 1.13, -0.02, 0.86, 0.24, 0.52, 0, 0);
      for (const [x, y, s] of [[-0.2, 0.62, 0.17], [0.12, 0.74, 0.22], [0.3, 0.5, 0.13]]) cone(b, c.glow, s * 0.6, s * 2.2, x, y, 0.56, 1.1, 0, x, 1, 5);
      head.position.set(0, 1.28, 0.18); ball(head, c.main, 0, 0, 0, 0.42, 0.38, 0.38, 0, 0); cone(head, c.second, 0.42, 0.5, 0, 0.4, -0.02, 0, 0, 0, 0, 7); face(head, 0.02, 0.33, 0.17, 0.11, 0x241a3f, c.dark);
      box(head, c.dark, 0.36, 0.12, 0.1, 0, -0.2, 0.32); for (const x of [-0.1, 0.03, 0.12]) box(head, 0xffffff, 0.07, 0.08, 0.06, x, -0.17, 0.37);
      const tree = sub(b, 0.72, 1.2, -0.1); cyl(tree, 0x6b4a2f, 0.05, 0.07, 0.3, 0, 0.1, 0); for (let i = 0; i < 3; i++) cone(tree, 0x2f8f57, 0.28 - i * 0.07, 0.3, 0, 0.3 + i * 0.17, 0);
      for (const s of [-1, 1]) arm(s, 0.98, 0.95, (a) => { ball(a, c.main, 0, 0, 0, 0.42, 0.4, 0.4, 0, 0); ball(a, c.main, 0.1 * s, -0.45, 0.05, 0.3, 0.38, 0.3, 0, 0); ball(a, c.dark, 0.14 * s, -0.95, 0.14, 0.42, 0.38, 0.42, 0, 0); cone(a, c.glow, 0.12, 0.4, 0.3 * s, -0.85, 0.32, 0.9, 0, -s * 0.5, 1, 5); });
    }
    if (id === 1) { // kurmalı dalgıç zırhı
      legs(c.main, c.dark, 0.17, 0.25); cyl(b, c.main, 0.42, 0.5, 0.85, 0, 0.45, 0); torus(b, c.second, 0.48, 0.07, 0, 0.12, 0, Math.PI / 2); cyl(b, c.glow, 0.16, 0.16, 0.1, 0, 0.55, 0.45, Math.PI / 2, 0, 0, 1); torus(b, c.second, 0.19, 0.05, 0, 0.55, 0.48);
      for (const [x, y] of [[-0.3, 0.8], [0.3, 0.8], [-0.34, 0.28], [0.34, 0.28]]) ball(b, c.second, x, y, 0.33, 0.05);
      head.position.set(0, 1.22, 0); ball(head, c.main, 0, 0, 0, 0.5, 0.48, 0.48, 0, 2); torus(head, c.second, 0.33, 0.07, 0, 0, 0.36); ball(head, 0xf0b98d, 0, 0, 0.24, 0.29, 0.29, 0.2, 0, 2); face(head, 0.06, 0.4, 0.12, 0.085, 0x23304a, 0x6b3f22); box(head, 0x8a3b32, 0.14, 0.05, 0.05, 0.02, -0.13, 0.42, 0, 0, 0.15);
      for (const s of [-1, 1]) cyl(head, c.second, 0.14, 0.14, 0.12, s * 0.5, 0, 0, 0, 0, Math.PI / 2); cyl(head, c.dark, 0.02, 0.02, 0.4, 0.22, 0.6, -0.1); ball(head, c.glow, 0.22, 0.84, -0.1, 0.08, 0.08, 0.08, 1);
      const key = sub(b, 0, 0.55, -0.62); r.userData.key = key; key.userData.keep = !sit; cyl(key, c.second, 0.05, 0.05, 0.4, 0, 0, 0.12, Math.PI / 2); torus(key, c.second, 0.19, 0.06, 0.2, 0, -0.12); torus(key, c.second, 0.19, 0.06, -0.2, 0, -0.12);
      for (const s of [-1, 1]) arm(s, 0.56, 0.78, (a) => { ball(a, c.second, 0, 0, 0, 0.21, 0.21, 0.21, 0, 1); cyl(a, c.main, 0.12, 0.14, 0.5, 0.05 * s, -0.33, 0); if (s > 0 || sit) ball(a, c.dark, 0.07 * s, -0.66, 0, 0.18); else { cyl(a, 0xb9c4cc, 0.07, 0.07, 0.7, 0, -0.72, 0.2, 0.9); torus(a, 0xb9c4cc, 0.17, 0.07, 0, -0.96, 0.5, 0, Math.PI / 2); } });
    }
    if (id === 2) { // sakız
      if (!sit) for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) torus(r, i % 2 ? c.second : c.main, 0.12, 0.05, s * 0.2, 0.3 + i * 0.13, 0, Math.PI / 2); ball(r, c.second, s * 0.22, 0.14, 0.1, 0.24, 0.15, 0.32); }
      cyl(b, c.main, 0.3, 0.38, 0.75, 0, 0.42, 0); torus(b, c.second, 0.36, 0.08, 0, 0.2, 0, Math.PI / 2); ball(b, c.second, 0, 0.6, 0.27, 0.14, 0.14, 0.06);
      head.position.set(0, 1.18, 0); ball(head, 0xffd9b8, 0, 0, 0, 0.42, 0.42, 0.4, 0, 2); ball(head, c.main, 0, 0.16, -0.08, 0.47, 0.4, 0.42, 0, 1); for (let i = 0; i < 4; i++) ball(head, i % 2 ? c.second : c.main, Math.sin(i) * 0.06, 0.5 + i * 0.14, -0.06, 0.26 - i * 0.055, 0.13, 0.26 - i * 0.055);
      for (const s of [-1, 1]) torus(head, c.dark, 0.14, 0.035, s * 0.16, 0.02, 0.38); face(head, 0.02, 0.35, 0.16, 0.11, 0x3a1030); const bub = ball(head, c.glow, 0.02, -0.2, 0.52, 0.2, 0.2, 0.2, 0, 2); r.userData.bubble = bub; if (!sit) { const k = sub(head); k.userData.keep = true; k.add(bub); }
      for (const s of [-1, 1]) arm(s, 0.42, 0.75, (a) => { for (let i = 0; i < 6; i++) torus(a, i % 2 ? c.main : c.second, 0.1, 0.045, s * i * 0.03, -i * 0.13, i * 0.03, Math.PI / 2 - 0.2); ball(a, c.second, 0.2 * s, -0.88, 0.2, 0.24, 0.22, 0.24, 0, 1); });
    }
    if (id === 3) { // uçurtma kanatlı
      legs(c.second, c.main, 0.13, 0.18); taper(b, c.main, 0.5, 0.36, 0.72, 0.42, 0.8, 0, 0.45, 0); box(b, c.second, 0.16, 0.8, 0.05, 0, 0.45, 0.2); cyl(b, c.dark, 0.3, 0.3, 0.12, 0, 0.1, 0);
      for (const s of [-1, 1]) { const w = sub(b, s * 0.2, 0.75, -0.26); w.rotation.set(0, s * 0.25, 0); w.userData.wing = s; w.userData.keep = !sit; w.scale.x = s; const k = sit ? 0.62 : 1; tri(w, c.main, [[0, 0.1], [1.25 * k, 0.75 * k], [0.8 * k, 0.02], [0, -0.45 * k]]); tri(w, c.second, [[0.8 * k, 0.02], [1.25 * k, 0.75 * k], [1.35 * k, -0.35 * k], [0.55 * k, -0.5 * k], [0, -0.45 * k]]); tri(w, c.glow, [[0.45 * k, -0.12], [1.02 * k, 0.3 * k], [0.8 * k, -0.2]], 0.09); (r.userData.wings ||= []).push(w); }
      head.position.set(0, 1.2, 0); ball(head, 0xd99a6c, 0, 0, 0, 0.38, 0.4, 0.37, 0, 2); ball(head, c.second, 0, 0.1, -0.05, 0.42, 0.38, 0.4, 0, 1); for (const s of [-1, 1]) { torus(head, c.dark, 0.13, 0.04, s * 0.15, 0.3, 0.3, -0.5); ball(head, c.glow, s * 0.15, 0.3, 0.3, 0.12, 0.12, 0.05, 1); } face(head, 0.0, 0.31, 0.14, 0.1, 0x2a1a10, 0x5b3310); box(head, 0xffffff, 0.2, 0.07, 0.05, 0, -0.18, 0.34);
      torus(b, c.glow, 0.24, 0.1, 0, 0.92, 0, Math.PI / 2); for (let i = 0; i < 4; i++) box(b, i % 2 ? c.second : c.glow, 0.2, 0.05, 0.3, 0.14 + i * 0.03, 0.92 - i * 0.03, -0.35 - i * 0.28, 0.12 * i);
      for (const s of [-1, 1]) arm(s, 0.42, 0.75, (a) => { cyl(a, c.second, 0.09, 0.12, 0.55, 0.05 * s, -0.25, 0); ball(a, c.dark, 0.06 * s, -0.58, 0, 0.16); });
    }
    if (id === 4) { // ateşböceği
      legs(c.dark, c.main, 0.12, 0.2); ball(b, c.main, 0, 0.5, 0, 0.42, 0.5, 0.36, 0, 1); for (const s of [-1, 1]) { const sh = ball(b, c.dark, s * 0.22, 0.55, -0.22, 0.3, 0.6, 0.22, 0, 1); sh.rotation.z = s * 0.2; }
      const tail = sub(b, 0, 0.02, -0.42); for (let i = 0; i < 3; i++) ball(tail, i === 1 ? c.second : c.glow, 0, -i * 0.05, -i * 0.2, 0.34 - i * 0.07, 0.32 - i * 0.07, 0.17, 1, 1); torus(b, c.second, 0.4, 0.06, 0, 0.18, 0, Math.PI / 2); for (const x of [-0.24, 0, 0.24]) box(b, c.second, 0.15, 0.16, 0.12, x, 0.17, 0.36);
      head.position.set(0, 1.18, 0.02); ball(head, c.main, 0, 0, 0, 0.42, 0.38, 0.38, 0, 2); ball(head, 0xc98d64, 0, -0.14, 0.12, 0.3, 0.22, 0.27, 0, 1); for (const s of [-1, 1]) { ball(head, c.second, s * 0.19, 0.06, 0.28, 0.21, 0.21, 0.12, 0, 1); ball(head, c.glow, s * 0.19, 0.06, 0.34, 0.16, 0.16, 0.1, 1, 1); ball(head, c.dark, s * 0.17, 0.06, 0.42, 0.06, 0.08, 0.04); cyl(head, c.dark, 0.025, 0.025, 0.6, s * 0.28, 0.55, 0.05, 0.2, 0, -s * 0.45); ball(head, c.glow, s * 0.42, 0.84, 0.12, 0.1, 0.1, 0.1, 1); } box(head, 0x5a2a20, 0.18, 0.045, 0.05, 0.03, -0.22, 0.38, 0, 0, 0.2);
      for (const s of [-1, 1]) arm(s, 0.45, 0.75, (a) => { cyl(a, c.main, 0.09, 0.11, 0.55, 0.05 * s, -0.25, 0); ball(a, c.second, 0.06 * s, -0.58, 0, 0.15); if (s < 0 && !sit) { cyl(a, c.dark, 0.09, 0.12, 0.35, -0.05, -0.66, 0.22, Math.PI / 2); cyl(a, c.glow, 0.15, 0.12, 0.06, -0.05, -0.66, 0.42, Math.PI / 2, 0, 0, 1); } });
    }
    if (id === 5) { // kızıl panda
      legs(c.dark, c.dark, 0.18, 0.24); ball(b, c.main, 0, 0.45, 0, 0.5, 0.52, 0.42, 0, 1); ball(b, c.second, 0, 0.4, 0.16, 0.34, 0.38, 0.3, 0, 1); for (let i = -2; i <= 2; i++) cone(b, 0xffffff, 0.05, 0.17, i * 0.12, 0.76 - Math.abs(i) * -0.03, 0.4, Math.PI, 0, 0, 0, 5);
      const tail = sub(b, 0, 0.2, -0.4); tail.userData.keep = !sit; r.userData.tail = tail; for (let i = 0; i < 6; i++) ball(tail, i % 2 ? c.second : c.main, 0, 0.05 + i * i * 0.045, -0.1 - i * 0.2, 0.2 + Math.sin(i / 5 * Math.PI) * 0.12, 0.22 + Math.sin(i / 5 * Math.PI) * 0.1, 0.16, 0, 1);
      head.position.set(0, 1.16, 0.06); ball(head, c.main, 0, 0, 0, 0.5, 0.43, 0.42, 0, 2); for (const s of [-1, 1]) { cone(head, c.main, 0.2, 0.36, s * 0.36, 0.42, -0.02, 0, 0, -s * 0.35, 0, 6); cone(head, c.second, 0.12, 0.24, s * 0.35, 0.4, 0.08, 0, 0, -s * 0.35, 0, 6); ball(head, c.second, s * 0.33, -0.1, 0.24, 0.16, 0.15, 0.13); ball(head, c.second, s * 0.19, 0.2, 0.33, 0.12, 0.06, 0.08); } ball(head, c.second, 0, -0.14, 0.34, 0.2, 0.16, 0.16, 0, 1); ball(head, c.dark, 0, -0.06, 0.5, 0.07, 0.05, 0.05); face(head, 0.06, 0.36, 0.18, 0.1, 0x1d0f0c, c.dark); box(head, 0x5e1414, 0.18, 0.09, 0.06, 0, -0.22, 0.46); for (const s of [-1, 1]) cone(head, 0xffffff, 0.03, 0.09, s * 0.06, -0.21, 0.5, Math.PI);
      for (const s of [-1, 1]) arm(s, 0.5, 0.7, (a) => { cyl(a, c.main, 0.13, 0.15, 0.45, 0.05 * s, -0.2, 0); ball(a, c.dark, 0.08 * s, -0.56, 0.05, 0.27, 0.24, 0.27, 0, 1); for (let i = -1; i <= 1; i++) ball(a, c.glow, 0.08 * s + i * 0.12, -0.56, 0.3, 0.05); });
    }
    r.userData.arms = arms; r.userData.body = b;
    if (sit) { for (const a of arms) { a.rotation.x = -1.1; } }
    return r;
  };

  // --- Araçlar ---
  const wheel = (p, c, x, y, z, r, w) => { const o = sub(p, x, y, z); o.userData.keep = true; const s = sub(o); cyl(s, 0x23222b, r, r, w, 0, 0, 0, 0, 0, Math.PI / 2, 0, 14); cyl(s, c.second, r * 0.58, r * 0.58, w + 0.04, 0, 0, 0, 0, 0, Math.PI / 2, 0, 8); cyl(s, c.main, r * 0.22, r * 0.22, w + 0.1, 0, 0, 0, 0, 0, Math.PI / 2, 0, 6); for (let i = 0; i < 4; i++) box(s, 0x34323e, w * 1.05, 0.12, r * 2.06, 0, 0, 0, i * Math.PI / 4); M.bake(s); o.userData.spin = s; o.userData.r = r; return o; };
  const lights = (p, x, y, zf, zr, w = 0.4) => { for (const s of [-1, 1]) { box(p, 0xfff6cf, w, 0.16, 0.08, s * x, y, zf, 0, 0, 0, 1); box(p, 0xff4438, w, 0.16, 0.08, s * x, y, zr, 0, 0, 0, 1); } };
  const jet = (p, c, x, y, z, r) => { cyl(p, 0x4a4856, r, r * 1.25, 0.5, x, y, z, -Math.PI / 2); cyl(p, c.glow, r * 0.75, r * 0.75, 0.1, x, y, z - 0.24, Math.PI / 2, 0, 0, 1); };
  const CARS = [
    (b, c) => { // kuyruklu: alçak kama
      taper(b, c.main, 2.1, 4.6, 1.7, 3.3, 0.55, 0, 0.55, 0, -0.45); taper(b, c.main, 1.9, 1.7, 1.6, 0.3, 0.32, 0, 0.42, 2.2, -0.6); taper(b, c.dark, 1.4, 1.9, 1.0, 1.0, 0.42, 0, 1.0, -0.35, -0.2);
      box(b, c.second, 0.26, 0.05, 2.0, 0.34, 0.83, 0.75, 0.16); box(b, c.second, 0.26, 0.05, 2.0, -0.34, 0.83, 0.75, 0.16); for (const s of [-1, 1]) { const f = sub(b, s * 0.82, 0.8, -1.7); f.rotation.y = -Math.PI / 2; tri(f, c.second, [[-0.9, 0], [0.5, 0], [-0.55, 1.05], [-1.1, 1.05]], 0.1); box(b, c.second, 0.34, 0.3, 2, s * 1.08, 0.42, 0); }
      box(b, c.main, 2.3, 0.1, 0.55, 0, 1.82, -2.55); box(b, c.glow, 1.9, 0.06, 0.08, 0, 0.36, 2.72, 0, 0, 0, 1); jet(b, c, 0, 0.95, -2.3, 0.22); lights(b, 0.68, 0.5, 2.78, -2.33);
      return { wheels: [[1.02, 0.42, 1.45, 0.42, 0.42], [1.05, 0.48, -1.45, 0.48, 0.5]], seat: [0, 0.8, -0.5], hood: [0, 0.8, 1.2], rear: [0, 0.75, -2.1], side: [1.1, 0.75, -0.6], plate: [0, 0.4, -2.4] };
    },
    (b, c) => { // çekirge: yüksek teker
      taper(b, c.main, 1.3, 3.0, 1.5, 2.5, 0.6, 0, 1.12, 0, -0.1); taper(b, c.main, 1.1, 1.2, 0.8, 0.8, 0.35, 0, 1.3, 1.45, -0.2); box(b, c.second, 0.36, 0.05, 1.2, 0, 1.5, 1.25, 0.14);
      for (const s of [-1, 1]) { for (const z of [1.35, -1.35]) { box(b, c.second, 1.0, 0.12, 0.14, s * 0.85, 0.85, z, 0, 0, s * 0.25); cyl(b, c.glow, 0.1, 0.1, 0.7, s * 0.85, 1.15, z, 0, 0, s * 0.6); } cyl(b, c.second, 0.06, 0.06, 1.5, s * 0.66, 2.0, -0.9, 0.12); cyl(b, c.second, 0.06, 0.06, 1.7, s * 0.66, 2.35, -0.25, 1.15); }
      box(b, c.second, 1.4, 0.1, 0.12, 0, 2.72, -0.98); for (const x of [-0.45, 0, 0.45]) cyl(b, 0xfff6cf, 0.14, 0.14, 0.12, x, 2.86, -0.95, Math.PI / 2, 0, 0, 1); jet(b, c, 0, 1.15, -1.65, 0.24); lights(b, 0.36, 1.2, 2.05, -1.52, 0.24);
      return { wheels: [[1.35, 0.68, 1.35, 0.68, 0.5], [1.35, 0.72, -1.35, 0.72, 0.6]], seat: [0, 1.25, -0.35], hood: [0, 1.5, 1.1], rear: [0, 1.4, -1.45], side: [0.75, 1.3, -0.1], plate: [0, 0.98, -1.58] };
    },
    (b, c) => { // füze
      cyl(b, c.main, 0.52, 0.72, 4.2, 0, 0.82, -0.1, Math.PI / 2, 0, 0, 0, 10); cone(b, c.second, 0.52, 1.3, 0, 0.82, 2.65, Math.PI / 2, 0, 0, 0, 10); torus(b, c.second, 0.66, 0.08, 0, 0.82, 0.9); torus(b, c.second, 0.73, 0.08, 0, 0.82, -1.3); box(b, c.second, 0.18, 0.06, 1.6, 0, 1.42, 1.0, 0.08);
      for (const s of [-1, 1]) { const f = sub(b, s * 0.55, 0.7, -1.5); f.rotation.set(-Math.PI / 2, 0, 0); f.scale.x = s; tri(f, c.main, [[0, 1.3], [1.0, -0.1], [1.0, -0.7], [0, -0.5]], 0.12); cyl(b, c.second, 0.08, 0.08, 1.9, s * 0.5, 0.5, 2.0, 0, 0, Math.PI / 2); jet(b, c, s * 0.85, 0.95, -2.15, 0.24); }
      const t = sub(b, 0.05, 1.3, -1.4); t.rotation.y = -Math.PI / 2; tri(t, c.second, [[-0.8, 0], [0.5, 0], [-0.6, 1.0], [-1, 1.0]], 0.1); jet(b, c, 0, 0.82, -2.35, 0.55); lights(b, 0.95, 0.62, 2.1, -2.4, 0.2);
      return { wheels: [[0.95, 0.36, 2.0, 0.36, 0.28], [1.12, 0.6, -1.5, 0.6, 0.55]], seat: [0, 1.02, -0.3], hood: [0, 1.36, 0.95], rear: [0, 1.4, -2.0], side: [0.75, 0.95, -0.5], plate: [0, 0.28, -2.35] };
    },
    (b, c) => { // topaç
      ball(b, c.main, 0, 0.98, 0, 1.28, 0.74, 1.75, 0, 2); torus(b, c.second, 1.3, 0.12, 0, 0.85, 0, Math.PI / 2).scale.set(1.3, 1.76, 1.3); ball(b, c.dark, 0, 1.38, -0.1, 0.85, 0.42, 0.95, 0, 1);
      for (const s of [-1, 1]) { cyl(b, c.second, 0.05, 0.05, 0.9, s * 1.0, 1.75, 0.75, 0.25, 0, -s * 0.55); ball(b, c.glow, s * 1.24, 2.15, 0.86, 0.2, 0.2, 0.12, 1, 1); ball(b, 0xffffff, s * 0.52, 1.15, 1.42, 0.27, 0.27, 0.16, 0, 1); ball(b, 0x1c1420, s * 0.48, 1.15, 1.57, 0.12, 0.13, 0.06, 0, 1); box(b, 0xff4438, 0.36, 0.2, 0.08, s * 0.62, 0.98, -1.55, 0, s * 0.35, 0, 1); }
      box(b, c.dark, 0.7, 0.12, 0.1, 0, 0.72, 1.68, 0, 0, 0.05); jet(b, c, 0, 0.75, -1.75, 0.26);
      return { wheels: [[1.05, 0.44, 1.0, 0.44, 0.42], [1.05, 0.44, -1.0, 0.44, 0.42]], seat: [0, 1.12, -0.2], hood: [0, 1.52, 0.95], rear: [0, 1.4, -1.35], side: [1.15, 1.15, -0.3], plate: [0, 1.22, -1.68] };
    },
    (b, c) => { // boynuz
      taper(b, c.main, 2.2, 4.3, 2.05, 3.9, 0.72, 0, 0.82, 0); taper(b, c.dark, 1.7, 2.0, 1.4, 1.3, 0.45, 0, 1.38, -0.45); box(b, c.second, 0.3, 0.06, 1.6, 0.36, 1.2, 1.2); box(b, c.second, 0.3, 0.06, 1.6, -0.36, 1.2, 1.2);
      box(b, c.dark, 1.7, 0.42, 0.1, 0, 0.72, 2.12); for (let i = -3; i <= 3; i++) cone(b, 0xffffff, 0.12, 0.26, i * 0.23, 0.8 - (i % 2 ? 0.06 : 0), 2.2, i % 2 ? 0 : Math.PI, 0, 0, 0, 4);
      for (const s of [-1, 1]) { box(b, 0xfff06a, 0.5, 0.2, 0.1, s * 0.68, 1.1, 2.08, 0, 0, s * 0.35, 1); cone(b, 0xfff3dc, 0.2, 1.0, s * 1.0, 1.55, 1.85, 0.75, 0, -s * 0.4, 0, 7); box(b, 0xff4438, 0.5, 0.18, 0.08, s * 0.7, 1.0, -2.14, 0, 0, 0, 1); cyl(b, c.second, 0.1, 0.1, 1.1, s * 1.16, 0.62, -0.5, Math.PI / 2); box(b, c.dark, 0.12, 0.5, 0.14, s * 0.8, 1.4, -1.85); }
      box(b, c.second, 2.3, 0.12, 0.55, 0, 1.7, -1.95, -0.1); cyl(b, 0x4a4856, 0.18, 0.14, 1.3, 0.62, 1.72, 0.55, Math.PI / 2); torus(b, c.glow, 0.17, 0.05, 0.62, 1.72, 1.2, 0, 0, 0, 1);
      return { wheels: [[1.12, 0.5, 1.4, 0.5, 0.5], [1.12, 0.54, -1.35, 0.54, 0.55]], seat: [0, 1.15, -0.45], hood: [0, 1.22, 1.15], rear: [0, 1.25, -1.75], side: [1.12, 1.05, -0.5], plate: [0, 0.76, -2.2] };
    },
    (b, c) => { // paletli: tank
      taper(b, c.main, 1.7, 4.4, 1.9, 3.6, 0.7, 0, 1.0, 0, -0.1); box(b, c.second, 0.3, 0.05, 1.0, 0.45, 1.3, 1.35, 0.3); box(b, c.second, 0.3, 0.05, 1.0, -0.45, 1.3, 1.35, 0.3);
      for (const s of [-1, 1]) { box(b, 0x2b2a35, 0.62, 0.62, 3.5, s * 1.15, 0.5, 0); cyl(b, 0x2b2a35, 0.31, 0.31, 0.62, s * 1.15, 0.5, 1.75, 0, 0, Math.PI / 2); cyl(b, 0x2b2a35, 0.31, 0.31, 0.62, s * 1.15, 0.5, -1.75, 0, 0, Math.PI / 2); box(b, c.main, 0.75, 0.1, 4.0, s * 1.15, 0.9, 0); for (const z of [-1.6, -0.55, 0.55, 1.6]) cyl(b, c.second, 0.24, 0.24, 0.68, s * 1.15, 0.48, z, 0, 0, Math.PI / 2, 0, 8); jet(b, c, s * 0.5, 1.1, -2.2, 0.2); }
      const t = sub(b, 0, 1.55, -0.1); cyl(t, c.dark, 0.95, 1.05, 0.5, 0, 0, 0, 0, 0, 0, 0, 8); for (const s of [-1, 1]) box(t, c.second, 0.14, 0.34, 1.0, s * 0.98, 0, 0); cyl(t, c.main, 0.2, 0.2, 1.7, 0, 0.02, 1.7, Math.PI / 2); cyl(t, c.second, 0.3, 0.3, 0.4, 0, 0.02, 2.55, Math.PI / 2); cyl(t, c.glow, 0.17, 0.17, 0.05, 0, 0.02, 2.77, Math.PI / 2, 0, 0, 1); lights(b, 0.72, 1.12, 2.05, -2.12, 0.28);
      return { wheels: [], treads: true, seat: [0, 1.5, -0.25], hood: [0, 1.4, 1.3], rear: [0, 1.4, -1.6], side: [1.2, 1.0, -0.6], plate: [0, 0.82, -2.24] };
    },
  ];
  // Kahramana göre araca takılan süsler
  const KIT = [
    (b, c, a) => { for (const s of [-1, 1]) { ball(b, c.second, s * a.side[0], a.side[1] + 0.12, 1.2, 0.42, 0.2, 0.6, 0, 0); ball(b, c.second, s * a.side[0], a.side[1] + 0.12, -1.3, 0.45, 0.22, 0.65, 0, 0); } for (const [x, h, z] of [[0, 0.75, 0.1], [-0.28, 0.5, 0.3], [0.3, 0.55, 0]]) cone(b, c.glow, 0.15, h, a.hood[0] + x, a.hood[1] + h * 0.35, a.hood[2] + z, 0.35, 0, -x, 1, 5); const t = sub(b, 0.62, a.rear[1] + 0.05, a.rear[2] + 0.1); cyl(t, 0x6b4a2f, 0.06, 0.08, 0.3, 0, 0.1, 0); for (let i = 0; i < 3; i++) cone(t, 0x2f8f57, 0.36 - i * 0.09, 0.36, 0, 0.35 + i * 0.2, 0); },
    (b, c, a) => { const gear = (x, y, z, r, ry) => { const o = sub(b, x, y, z); o.rotation.y = ry; cyl(o, c.second, r, r, 0.12, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) box(o, c.second, r * 2.4, r * 0.36, 0.11, 0, 0, 0, 0, 0, i * Math.PI / 4); cyl(o, c.glow, r * 0.4, r * 0.4, 0.16, 0, 0, 0, Math.PI / 2, 0, 0, 1); }; for (const s of [-1, 1]) gear(s * (a.side[0] + 0.08), a.side[1] + 0.05, 0.1, 0.42, Math.PI / 2); gear(0, a.hood[1] + 0.1, a.hood[2] + 0.3, 0.3, 0); const k = sub(b, 0, a.rear[1] + 0.35, a.rear[2] - 0.1); cyl(k, c.second, 0.07, 0.07, 0.6, 0, -0.1, 0); torus(k, c.second, 0.27, 0.08, 0.28, 0.3, 0); torus(k, c.second, 0.27, 0.08, -0.28, 0.3, 0); },
    (b, c, a) => { for (const [x, y, z, r] of [[0.35, 0.1, 0.2, 0.32], [-0.35, 0.05, 0, 0.26], [0, 0.18, -0.25, 0.22]]) ball(b, x ? c.glow : c.second, a.hood[0] + x, a.hood[1] + y, a.hood[2] + z, r, r, r, 0, 2); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ball(b, i % 2 ? c.second : c.glow, s * (a.side[0] + 0.05), a.side[1], -1.2 + i * 0.75, 0.2, 0.2, 0.2, 0, 1); for (let i = 0; i < 4; i++) ball(b, i % 2 ? c.second : c.main, 0, a.rear[1] + 0.15 + i * 0.2, a.rear[2], 0.42 - i * 0.09, 0.17, 0.42 - i * 0.09, 0, 1); },
    (b, c, a) => { for (const s of [-1, 1]) { const w = sub(b, s * a.side[0] * 0.9, a.side[1] + 0.25, a.side[2]); w.scale.x = s; w.rotation.set(-1.2, 0, 0); tri(w, c.second, [[0, 0.5], [1.15, -0.25], [0.95, -0.75], [0, -0.45]], 0.08); tri(w, c.glow, [[0.15, 0.2], [0.85, -0.3], [0.7, -0.5], [0.15, -0.2]], 0.12); for (let i = 0; i < 4; i++) box(b, i % 2 ? c.second : c.glow, 0.16, 0.04, 0.38, s * 0.6, a.rear[1] + 0.3 - i * 0.06, a.rear[2] - 0.3 - i * 0.34, 0.15); } },
    (b, c, a) => { for (const s of [-1, 1]) { cyl(b, c.dark, 0.035, 0.035, 1.0, s * 0.62, a.hood[1] + 0.42, a.hood[2] + 0.4, 0.45, 0, -s * 0.35); ball(b, c.glow, s * 0.8, a.hood[1] + 0.86, a.hood[2] + 0.62, 0.15, 0.15, 0.15, 1); const sh = ball(b, c.dark, s * a.side[0] * 0.85, a.rear[1] + 0.15, a.rear[2] + 0.5, 0.3, 0.42, 0.95, 0, 1); sh.rotation.y = s * 0.2; } for (let i = 0; i < 3; i++) ball(b, i === 1 ? c.second : c.glow, 0, a.rear[1] + 0.12, a.rear[2] - 0.05 - i * 0.25, 0.42 - i * 0.08, 0.36 - i * 0.07, 0.22, 1, 1); },
    (b, c, a) => { for (const s of [-1, 1]) { cone(b, c.main, 0.3, 0.6, s * 0.72, a.hood[1] + 0.3, a.hood[2] + 0.1, 0, 0, -s * 0.25, 0, 6); cone(b, c.second, 0.18, 0.42, s * 0.71, a.hood[1] + 0.27, a.hood[2] + 0.24, 0, 0, -s * 0.25, 0, 6); for (let i = 0; i < 3; i++) box(b, c.second, 0.06, 0.12, 0.7, s * (a.side[0] + 0.06), a.side[1] - 0.12 + i * 0.2, 0.2 - i * 0.15, 0.35); } for (let i = 0; i < 6; i++) ball(b, i % 2 ? c.second : c.main, 0, a.rear[1] + 0.15 + i * i * 0.05, a.rear[2] - 0.05 - i * 0.22, 0.27 + Math.sin(i / 5 * Math.PI) * 0.13, 0.25 + Math.sin(i / 5 * Math.PI) * 0.1, 0.19, 0, 1); },
  ];
  M.plate = (text) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 80; const x = cv.getContext('2d'); x.fillStyle = '#fff8e2'; x.fillRect(0, 0, 256, 80); x.strokeStyle = '#1d2b27'; x.lineWidth = 8; x.strokeRect(4, 4, 248, 72); x.fillStyle = '#1d2b27'; x.font = '900 46px Rubik, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 43); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
  M.car = (car, heroId, col) => {
    const r = new THREE.Group(), body = sub(r); body.userData.keep = true; const a = CARS[car](body, col); KIT[heroId](body, col, a);
    const h = M.hero(heroId, col, true); h.position.set(...a.seat); h.scale.setScalar(heroId === 0 ? 0.72 : 0.86); body.add(h);
    M.bake(body);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.3), new THREE.MeshBasicMaterial({ map: M.plate(G.HEROES[heroId].plate) })); pl.position.set(...a.plate); pl.position.z -= 0.09; pl.rotation.y = Math.PI; body.add(pl);
    const wheels = []; for (const [x, y, z, rr, w] of a.wheels) for (const s of [-1, 1]) { const o = wheel(r, col, s * x, y, z, rr, w); o.userData.front = z > 0; wheels.push(o); }
    r.userData = { body, wheels, rear: a.rear }; return r;
  };
  // Boss: DEMİR ÇENE ve alevli dev tankı
  M.boss = () => {
    const r = new THREE.Group(), b = sub(r); b.userData.keep = true; const c = { main: 0x5b5f6e, second: 0xb5342a, glow: 0xffa726, dark: 0x2e303b };
    taper(b, c.main, 4.2, 9, 4.8, 7.6, 1.6, 0, 2.2, 0); for (const s of [-1, 1]) { box(b, 0x24242c, 1.4, 1.5, 8, s * 2.7, 1.1, 0); for (const z of [-4, 4]) cyl(b, 0x24242c, 0.75, 0.75, 1.4, s * 2.7, 1.1, z, 0, 0, Math.PI / 2); for (const z of [-3.6, -1.8, 0, 1.8, 3.6]) cyl(b, c.second, 0.6, 0.6, 1.5, s * 2.7, 1.05, z, 0, 0, Math.PI / 2, 0, 8); box(b, c.main, 1.6, 0.2, 9, s * 2.7, 2.0, 0);
      const fl = sub(b, s * 2.62, 2.75, 0); fl.rotation.y = s * Math.PI / 2; tri(fl, 0xff6b2c, [[-1.6, -0.5], [1.2, -0.5], [1.9, 0], [1.1, 0.1], [1.5, 0.6], [0.4, 0.3], [0.5, 0.9], [-0.5, 0.4], [-1.6, 0.5]], 0.1, 1); }
    // arkadaki dev alev amblemi, kovalayanlar görsün diye
    const em = sub(b, 0, 2.2, -4.45); em.rotation.y = Math.PI; tri(em, 0xff6b2c, [[-1.1, -0.7], [1.1, -0.7], [1.3, 0.1], [0.8, 0.0], [0.7, 0.9], [0.2, 0.4], [-0.1, 1.2], [-0.5, 0.4], [-0.9, 0.7], [-1.3, 0]], 0.1, 1); tri(em, 0xffe066, [[-0.5, -0.6], [0.5, -0.6], [0.5, -0.1], [0.1, 0.0], [0, 0.45], [-0.3, 0], [-0.55, -0.1]], 0.16, 1);
    cyl(b, c.dark, 1.9, 2.2, 1.3, 0, 3.6, -0.6, 0, 0, 0, 0, 8); cyl(b, c.main, 0.42, 0.42, 5, 0, 3.7, 3.2, Math.PI / 2); cyl(b, c.second, 0.6, 0.6, 0.8, 0, 3.7, 5.6, Math.PI / 2); for (const x of [-1.5, -0.5, 0.5, 1.5]) cyl(b, 0x24242c, 0.28, 0.34, 1.2, x, 3.4, -4.0, 0.9);
    const sir = sub(r, 1.35, 4.4, -0.4); sir.userData.keep = true; cyl(sir, 0xff2b2b, 0.3, 0.34, 0.5, 0, 0.15, 0, 0, 0, 0, 1); box(sir, 0xffd7d0, 0.9, 0.2, 0.12, 0, 0.18, 0, 0, 0, 0, 1);
    // sürücü: geriye dönük durur
    const m = sub(r, -0.2, 4.2, -1.2); m.userData.keep = true; m.rotation.y = Math.PI; taper(m, c.second, 1.1, 0.7, 1.5, 0.9, 1.4, 0, 0.7, 0); box(m, c.dark, 1.3, 0.2, 0.85, 0, 0.35, 0); ball(m, 0x8fa0a8, 0, 2.0, 0, 0.8, 0.72, 0.7, 0, 1); box(m, 0xd7dde2, 1.35, 0.55, 0.5, 0, 1.6, 0.42); for (let i = -2; i <= 2; i++) { box(m, 0x4a525c, 0.05, 0.5, 0.06, i * 0.24, 1.6, 0.68); } box(m, 0x4a525c, 1.3, 0.05, 0.06, 0, 1.6, 0.68); face(m, 2.15, 0.6, 0.3, 0.19, 0xc42a1c, c.dark); for (let i = -3; i <= 3; i++) cone(m, c.dark, 0.13, 0.6, i * 0.2, 2.72 - Math.abs(i) * 0.09, -0.05, 0, 0, -i * 0.2, 0, 5);
    const blades = []; for (const s of [-1, 1]) { const a = sub(m, s * 0.85, 1.2, 0.1); a.userData.keep = true; ball(a, c.second, 0, 0, 0, 0.34); cyl(a, 0x8fa0a8, 0.17, 0.2, 0.9, s * 0.35, 0.1, 0.3, 0.7, 0, -s * 0.9); const bl = sub(a, s * 0.8, 0.3, 0.6); bl.rotation.set(0.3, 0, -s * 0.5); cyl(bl, c.dark, 0.1, 0.1, 0.6, 0, 0, 0); box(bl, c.glow, 0.7, 0.14, 0.2, 0, 0.3, 0); taper(bl, 0xe9eef2, 0.44, 0.14, 0.3, 0.1, 1.9, 0, 1.3, 0); a.userData.side = s; M.bake(a); blades.push(a); }
    M.bake(m); M.bake(b); M.bake(sir); r.userData = { body: b, siren: sir, man: m, blades }; return r;
  };
  M.weapon = (k) => {
    const r = new THREE.Group();
    if (k === 'pasta') { cyl(r, 0xe0a35a, 0.7, 0.5, 0.35, 0, 0, 0); cyl(r, 0xfff4e6, 0.66, 0.68, 0.22, 0, 0.24, 0); for (let i = 0; i < 6; i++) ball(r, 0xffffff, Math.cos(i) * 0.42, 0.42, Math.sin(i) * 0.42, 0.17); ball(r, 0xff2f4e, 0, 0.62, 0, 0.19); }
    if (k === 'karpuz') { ball(r, 0x2f9e4f, 0, 0, 0, 0.85, 0.8, 0.8, 0, 2); for (let i = 0; i < 3; i++) torus(r, 0x14592b, 0.8, 0.07, 0, 0, 0, 0, i * Math.PI / 3); cyl(r, 0xfff0c0, 0.05, 0.05, 0.4, 0, 0.95, 0); ball(r, 0xffb52e, 0, 1.2, 0, 0.15, 0.15, 0.15, 1); }
    if (k === 'tavuk') { ball(r, 0xffd23f, 0, 0, 0, 0.42, 0.38, 0.75, 0, 1); ball(r, 0xffd23f, 0, 0.3, 0.8, 0.27); cone(r, 0xff8a1f, 0.12, 0.35, 0, 0.27, 1.15, Math.PI / 2); for (let i = 0; i < 3; i++) ball(r, 0xf0342c, 0, 0.58, 0.68 + i * 0.12, 0.09); face(r, 0.38, 1.0, 0.13, 0.09); for (const s of [-1, 1]) { box(r, 0xffe88a, 0.7, 0.07, 0.4, s * 0.6, 0.1, 0, 0, 0, s * 0.4); cyl(r, 0xff8a1f, 0.04, 0.04, 0.5, s * 0.15, -0.1, -0.85, Math.PI / 2); } }
    if (k === 'kopuk') for (let i = 0; i < 9; i++) ball(r, i % 3 ? 0xffffff : 0xbdf0ff, Math.sin(i * 2.4) * (0.2 + i * 0.08), Math.cos(i * 2.4) * (0.2 + i * 0.08), (i % 3) * 0.15, 0.42 - (i % 3) * 0.08, undefined, undefined, 0, 2);
    if (k === 'korna') { const h = sub(r); h.rotation.set(0.2, 0.7, 0); cyl(h, 0xffb52e, 0.85, 0.16, 1.2, 0, 0, 0.5, Math.PI / 2, 0, 0, 0, 14); torus(h, 0xe9822a, 0.85, 0.09, 0, 0, 1.1); ball(h, 0xe23b3b, 0, 0, -0.55, 0.48, 0.48, 0.55, 0, 2); }
    if (k === 'gazoz') { cyl(r, 0x35b56a, 0.45, 0.45, 1.3, 0, -0.15, 0); cyl(r, 0x35b56a, 0.2, 0.45, 0.5, 0, 0.75, 0); cyl(r, 0xfff3d6, 0.47, 0.47, 0.55, 0, -0.15, 0); cyl(r, 0xe23b3b, 0.24, 0.24, 0.15, 0, 1.08, 0); for (let i = 0; i < 4; i++) ball(r, 0xd8fff0, Math.sin(i * 2) * 0.4, 1.35 + i * 0.12, 0, 0.14); r.rotation.z = -0.3; const o = new THREE.Group(); o.add(r); return M.bake(o); }
    return M.bake(r);
  };
})();
