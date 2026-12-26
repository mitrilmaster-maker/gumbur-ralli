// Parkur geometrisi. Araçlar yol boyunca mesafe (s) ve yana kayma (d, sağ +) ile tutulur.
G.ROAD = 11.5;   // yolun yarı genişliği (m)
G.WALL = 16;     // çitin uzaklığı (m)
G.buildTrack = function (def) {
  const P = def.pts, n = P.length, dense = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      dense.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) { const p = dense[i - 1], q = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const L = cum[cum.length - 1], N = Math.round(L / 2), step = L / N;
  const T = { def, L, N, step, x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), th: new Float32Array(N), k: new Float32Array(N) };
  for (let i = 0, j = 0; i < N; i++) {
    const s = i * step; while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j]), p = dense[j], q = dense[(j + 1) % dense.length];
    T.x[i] = G.lerp(p[0], q[0], f); T.z[i] = G.lerp(p[1], q[1], f); T.y[i] = G.lerp(p[2], q[2], f);
  }
  const smooth = (arr, times) => { for (let r = 0; r < times; r++) { const o = arr.slice(); for (let i = 0; i < N; i++) arr[i] = (o[(i + N - 1) % N] + o[i] * 2 + o[(i + 1) % N]) / 4; } };
  smooth(T.x, 12); smooth(T.z, 12); smooth(T.y, 30);
  for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N; T.th[i] = Math.atan2(T.x[b] - T.x[a], T.z[b] - T.z[a]); }
  for (let i = 0; i < N; i++) { let dth = T.th[(i + 1) % N] - T.th[(i + N - 1) % N]; dth = Math.atan2(Math.sin(dth), Math.cos(dth)); T.k[i] = -dth / (2 * step); }
  smooth(T.k, 8);
  T.mod = (s) => ((s % L) + L) % L;
  T.curv = (s) => T.k[Math.floor(T.mod(s) / step) % N];
  T.at = (s, d, o = {}) => {
    const u = T.mod(s) / step, i = Math.floor(u) % N, j = (i + 1) % N, f = u - Math.floor(u);
    let dt = T.th[j] - T.th[i]; dt = Math.atan2(Math.sin(dt), Math.cos(dt));
    o.th = T.th[i] + dt * f;
    o.x = G.lerp(T.x[i], T.x[j], f) - Math.cos(o.th) * d;
    o.z = G.lerp(T.z[i], T.z[j], f) + Math.sin(o.th) * d;
    o.y = G.lerp(T.y[i], T.y[j], f);
    o.slope = (T.y[j] - T.y[i]) / step;
    return o;
  };
  // işaretli mesafe farkı (a - b), tur sınırını dikkate alır
  T.delta = (a, b) => { let d = (a - b) % L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; };
  T.ramps = def.ramps.map(([f, d]) => ({ s: f * L, d, w: 3.6, len: 9, h: 2 }));
  T.pads = def.pads.map(([f, d]) => ({ s: f * L, d, w: 2.6, len: 9 }));
  // toplanacaklar: enerji (e) ve silah kutuları (w)
  const r = G.rng(def.seed), items = [];
  let s = 70, turn = 0;
  while (s < L - 25) {
    if (turn % 4 === 1) { for (const d of [-7.5, -2.5, 2.5, 7.5]) items.push({ type: 'w', s, d, back: 0 }); s += 32; }
    else {
      const base = (r() * 2 - 1) * 6, sway = (r() * 2 - 1) * 4, m = 5;
      for (let i = 0; i < m; i++) items.push({ type: 'e', s: s + i * 7, d: G.clamp(base + sway * Math.sin(i / (m - 1) * Math.PI), -9, 9), back: 0 });
      s += m * 7 + 20;
    }
    turn++;
  }
  T.items = items;
  return T;
};
