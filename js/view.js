// Parkurun ve yarışın üç boyutlu görüntüsü: fotoğraf dokulu zemin, ağaçlar, gölge, parçacıklar.
(function () {
  const M = G.M, R = G.R;
  // a yol, b kenar, c kaya dokusu; güneş yönü gökyüzü fotoğrafındaki güneşle aynıdır
  const TH = {
    forest: { sky: 'day', a: 'dirt', b: 'grass', c: 'rock', ta: 0xc8ab90, tb: 0xdfe2a8, tc: 0xffffff, fog: 0xb9c3c6, dens: 0.0052, sun: [0xffe6bd, 5.2], dir: [0.72, 0.6, -0.34], env: 1.0, exp: 1.0, wet: 0.75, road: [0x6b5a47, 0x8a765f], arch: 0x25463d, rail: 1 },
    canyon: { sky: 'dusk', a: 'sand', b: 'sand', c: 'sand', ta: 0xd8a88a, tb: 0xc98a66, tc: 0xe0a080, fog: 0xc9907c, dens: 0.0038, sun: [0xffb27a, 4.2], dir: [-0.5, 0.42, 0.76], env: 0.85, exp: 0.9, wet: 0, road: [0xa87452, 0xc99670], arch: 0x7a3b2e },
    volcano: { sky: 'night', a: 'lava', b: 'lava', c: 'lava', ta: 0xffffff, tb: 0xd8c8cc, tc: 0xf0e0e0, fog: 0x4a2018, dens: 0.0055, sun: [0xffa878, 4.6], dir: [0.5, 0.6, -0.5], env: 7.5, exp: 2.1, wet: 0, road: [0x3a3134, 0x584a4c], arch: 0x2e2a3a, hemi: [0x8a7aa8, 0xa03a18, 2.2] },
  };
  const tmpO = {}, V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), MX = new THREE.Matrix4(), C = new THREE.Color();
  const signTex = (txt, bg, fg, w = 512, h = 128) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.globalAlpha = 0.09; for (let i = 0; i < 260; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect((i * 97.3) % w, (i * 53.7) % h, 2 + (i * 7) % 60, 1 + i % 3); } x.globalAlpha = 1; x.fillStyle = fg; let f = h * 0.62; do { x.font = `400 ${f}px Bungee, Arial Black, sans-serif`; f -= 2; } while (x.measureText(txt).width > w * 0.9); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h * 0.54); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  G.signTex = signTex; G.THEMES = TH;
  const time = G.windTime = { value: 0 };
  // gökyüzü: fotoğraf, ufka doğru sise karışır
  G.sky = (th) => {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: R.T[th.sky] }, f: { value: new THREE.Color(th.fog) }, k: { value: th.sky === 'night' ? 0.8 : 1.05 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;uniform vec3 f;uniform float k;varying vec3 d;void main(){vec3 n=normalize(d);float u=atan(n.z,n.x)/6.2831853+.5;float v=acos(clamp(n.y,-1.,1.))/3.14159265*1024./560.;vec3 c=textureLod(t,vec2(u,min(v,.99)),0.).rgb*k;gl_FragColor=vec4(mix(f,c,smoothstep(.015,.2,n.y)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const s = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), m); s.renderOrder = -1; s.frustumCulled = false; return s;
  };

  // --- zemin: yol, kenar ve kaya dokusunu tek malzemede karıştırır ---
  const groundMat = (th) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), T = R.T, U = { tA: { value: T[th.a + '_c'] }, nA: { value: T[th.a + '_n'] }, tB: { value: T[th.b + '_c'] }, nB: { value: T[th.b + '_n'] }, tC: { value: T[th.c + '_c'] }, cA: { value: new THREE.Color(th.ta) }, cB: { value: new THREE.Color(th.tb) }, cC: { value: new THREE.Color(th.tc) }, uWet: { value: th.wet } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aD;varying float vD;varying vec3 vW;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=aD;vW=position;vWN=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tA,nA,tB,nB,tC;uniform vec3 cA,cB,cC;uniform float uWet;varying float vD;varying vec3 vW;varying vec3 vWN;float gR;vec3 gN;')
        .replace('#include <map_fragment>', `
          vec2 p=vW.xz;vec3 a=texture2D(tA,p*.19).rgb,b=texture2D(tB,p*.125).rgb;float m1=texture2D(tB,p*.013).g,m2=texture2D(tA,p.yx*.031).g;
          a*=mix(vec3(1.),texture2D(tA,p*.043).rgb*2.1,.55);b*=mix(vec3(1.),texture2D(tB,p*.027).rgb*2.6,.6);
          float ad=abs(vD),e=smoothstep(8.6,12.4,ad+(a.g-.35)*7.+(m2-.4)*9.);
          float w1=vD+sin(vW.x*.05+vW.z*.04)*.7,rut=exp(-pow((abs(w1)-1.15)/.5,2.))+.75*exp(-pow((abs(w1-4.6)-1.1)/.45,2.))+.75*exp(-pow((abs(w1+4.6)-1.1)/.45,2.));rut*=(1.-e)*smoothstep(.1,.5,m1+.18);
          vec3 ga=a*cA*(1.-.38*rut),gb=b*cB;float rk=smoothstep(.86,.70,vWN.y)*step(20.,ad);
          vec3 c=mix(ga,gb,e);if(rk>.01){vec3 tw=pow(abs(vWN),vec3(4.));tw/=tw.x+tw.y+tw.z;c=mix(c,(texture2D(tC,vW.zy*.1).rgb*tw.x+texture2D(tC,vW.xz*.1).rgb*tw.y+texture2D(tC,vW.xy*.1).rgb*tw.z)*cC,rk);}
          vec3 q=mix(texture2D(nA,p*.19).rgb,texture2D(nB,p*.125).rgb,e);gR=clamp(q.b*.35+.62,0.,1.);
          float pud=uWet*(1.-e)*smoothstep(.62,.8,rut*.55+m1*1.1+(m2-.4)*.9);gR=mix(gR,.07,pud);c*=1.-.62*pud;c*=1.-.25*uWet*(1.-e)*smoothstep(.3,.7,rut*.55+m1);
          gN=normalize(vWN+vec3(q.r-.5,0.,.5-q.g)*1.7*(1.-pud));diffuseColor.rgb=c;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);');
    };
    m.customProgramCacheKey = () => 'ground'; return m;
  };
  // kaya: üç yönden doku; katman > 0 ise tortul çizgiler (kanyon)
  const rockMat = (th, strata = 0, moss = 0) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }), U = { tC: { value: R.T[th.c + '_c'] }, nC: { value: R.T[th.c + '_n'] }, cC: { value: new THREE.Color(th.tc) }, tM: { value: R.T.grass_c } };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvW=(instanceMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));\n#else\nvW=position;vWN=normal;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tC,nC,tM;uniform vec3 cC;varying vec3 vW;varying vec3 vWN;vec3 gN;')
        .replace('#include <map_fragment>', `vec3 n0=normalize(vWN),tw=pow(abs(n0),vec3(5.));tw/=tw.x+tw.y+tw.z;const float K=.16;vec3 c=texture2D(tC,vW.zy*K).rgb*tw.x+texture2D(tC,vW.xz*K).rgb*tw.y+texture2D(tC,vW.xy*K).rgb*tw.z;vec2 nq=(texture2D(nC,vW.zy*K).rg*tw.x+texture2D(nC,vW.xz*K).rg*tw.y+texture2D(nC,vW.xy*K).rg*tw.z)-.5;vec3 tg=normalize(cross(n0,vec3(.31,.2,.93)));gN=normalize(n0+(tg*nq.x+cross(n0,tg)*nq.y)*1.5);c*=cC;` + (strata ? `float sy=vW.y+c.r*2.;c*=.8+.3*sin(sy*1.9)*.5+.22*sin(sy*.63+1.);c=mix(c,vec3(.32,.13,.09),smoothstep(.2,.9,sin(sy*.41+.6))*.45);` : '') + (moss ? 'c=mix(c,texture2D(tM,vW.xz*.2).rgb*.8,smoothstep(.62,.9,n0.y)*.85);' : '') + 'diffuseColor.rgb=c;')
        .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);');
    };
    m.customProgramCacheKey = () => 'rock' + strata + moss; return m;
  };

  // --- çam: kabuklu gövde ve iğne dokulu dallar ---
  const leafMat = (map, sway, o = {}) => { const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.85, envMapIntensity: 0.8, ...o }); m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 wo=vec3(0.);\n#ifdef USE_INSTANCING\nwo=instanceMatrix[3].xyz;\n#endif\nfloat wv=sin(uT*1.7+wo.x*.3+wo.z*.2+position.y*.5)+.5*sin(uT*4.1+wo.z+position.x*2.);transformed.xz+=wv*${sway}*color.r*vec2(.8,.5);`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; m.customProgramCacheKey = () => 'leaf' + sway; m.userData.keep = true; return m; };
  const pineGeo = (seed, H, W, lev, per) => {
    const r = G.rng(seed), pos = [], nor = [], uv = [], col = [], idx = [];
    for (let i = 0; i < lev; i++) {
      const t = i / (lev - 1), y = H * (0.13 + 0.85 * Math.pow(t, 0.9)), L = W * (Math.pow(1 - t, 0.8) * 0.94 + 0.09) * (0.85 + r() * 0.3), n = Math.max(3, Math.round(per * (1 - t * 0.35))), a0 = r() * 6.28;
      for (let k = 0; k < n; k++) {
        const a = a0 + k / n * 6.283 + (r() - 0.5) * 0.5, l = L * (0.8 + r() * 0.4), w = l * 0.47, up = G.lerp(-0.12, 0.75, t * t) + (r() - 0.5) * 0.25, dr = l * (0.34 - 0.25 * t), c = Math.cos(a), s = Math.sin(a), b = pos.length / 3, y0 = y + (r() - 0.5) * H / lev, tl = (r() - 0.5) * 0.9, sh = 0.62 + r() * 0.38;
        for (let j = 0; j < 3; j++) { const q = j / 2, h = y0 + up * l * q - dr * q * q; for (const e of [-1, 1]) { pos.push(c * l * q - s * w * e, h - Math.abs(tl) * w * 0.3 + tl * w * e * 0.5, s * l * q + c * w * e); const m = new THREE.Vector3(c * 0.75, 0.62, s * 0.75).normalize(); nor.push(m.x, m.y, m.z); uv.push(0.5 + e * 0.5, 1 - q); const ao = sh * (0.2 + 0.8 * q) * (0.62 + 0.38 * t); col.push(ao, ao, ao); } if (j < 2) { const z = b + j * 2; idx.push(z, z + 1, z + 2, z + 1, z + 3, z + 2); } }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.userData.keep = true;
    const tr = new THREE.CylinderGeometry(H * 0.004, H * 0.021, H * 0.96, 9, 4); tr.translate(0, H * 0.46, 0); { const u = tr.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * H * 0.35); } tr.userData.keep = true; return [g, tr];
  };
  let PINES, mats; const flora = () => { if (PINES) return; mats = { needle: leafMat(R.T.needle, 0.05), tuft: leafMat(R.T.tuft, 0.09, { envMapIntensity: 0.7 }), bark: new THREE.MeshStandardMaterial({ map: R.T.bark_c, normalMap: R.T.bark_n, roughness: 0.95 }) }; mats.bark.userData.keep = true; mats.bark.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#ifdef USE_NORMALMAP_TANGENTSPACE\nvec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);\n#endif'); }; mats.bark.customProgramCacheKey = () => 'bark'; PINES = [pineGeo(3, 13, 3.3, 17, 7), pineGeo(8, 17, 3.7, 20, 7), pineGeo(21, 9, 2.7, 13, 7)]; };
  G.pine = (k) => { flora(); const [a, b] = G._mini ||= pineGeo(5, 1, 0.3, 10, 6), g = new THREE.Group(), l = new THREE.Mesh(a, mats.needle), t = new THREE.Mesh(b, mats.bark); l.castShadow = t.castShadow = true; g.add(l, t); g.userData.keep = true; return g; };
  // Uzak ağaçlar: aynı çamın önceden çizilmiş resmi, iki çapraz levha
  const impostor = (gl) => {
    if (G._imp) return G._imp; flora(); const w = 256, h = 512, sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-4, 4, 17.2, 0, 0.1, 60); cam.position.set(0, 0, 30); const l = new THREE.Mesh(PINES[1][0], new THREE.MeshBasicMaterial({ map: R.T.needle, alphaTest: 0.35, vertexColors: true, side: THREE.DoubleSide, toneMapped: false })), t = new THREE.Mesh(PINES[1][1], new THREE.MeshBasicMaterial({ map: R.T.bark_c, toneMapped: false })); sc.add(l, t);
    const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace }); gl.setRenderTarget(rt); gl.setClearColor(0x1c2a14, 0); gl.clear(); gl.render(sc, cam); const px = new Uint8Array(w * h * 4); gl.readRenderTargetPixels(rt, 0, 0, w, h, px); gl.setRenderTarget(null); rt.dispose();
    for (let i = 0; i < px.length; i += 4) { const a = px[i + 3] / 255; if (a < 0.05) { px[i] = 34; px[i + 1] = 48; px[i + 2] = 26; } else if (a < 1) for (let k = 0; k < 3; k++) px[i + k] = Math.min(255, px[i + k] / a); }
    const tx = new THREE.DataTexture(px, w, h, THREE.RGBAFormat); tx.colorSpace = THREE.SRGBColorSpace; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = true; tx.needsUpdate = true; tx.userData.keep = true;
    const m = new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.9 }); m.userData.keep = true; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; m.customProgramCacheKey = () => 'imp';
    const pos = [], uv = [], nor = [], idx = []; for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2, c = Math.cos(a) * 4, s = Math.sin(a) * 4, b = k * 4; pos.push(-c, 0, -s, c, 0, s, -c, 17.2, -s, c, 17.2, s); uv.push(0, 0, 1, 0, 0, 1, 1, 1); for (const q of [-1, 1, -1, 1]) nor.push(q * c * 0.12, 0.8, q * s * 0.12); idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.userData.keep = true; return G._imp = [g, m];
  };
  const tuftGeo = () => G._tuft ||= (() => { const pos = [], uv = [], nor = [], col = [], idx = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a) * 0.62, s = Math.sin(a) * 0.62, b = k * 4; pos.push(-c, 0, -s, c, 0, s, -c * 1.1, 0.95, -s * 1.1, c * 1.1, 0.95, s * 1.1); uv.push(0, 1, 1, 1, 0, 0, 1, 0); for (let i = 0; i < 4; i++) { nor.push(0, 1, 0); const q = i < 2 ? 0.45 : 1; col.push(q, q, q); } idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.userData.keep = true; return g; })();

  function ribbon(T, prof, aD, uv) { // prof: [[d, dy], ...]
    const pos = [], ds = [], uvs = [], idx = [], n = prof.length, o = {};
    for (let i = 0; i <= T.N; i++) { T.at(i * T.step, 0, o); const cx = o.x, cz = o.z, y = o.y, ct = Math.cos(o.th), st = Math.sin(o.th); prof.forEach(([d, dy], j) => { pos.push(cx - ct * d, y + dy, cz + st * d); ds.push(d); if (uv) uvs.push(j / (n - 1), i * T.step / uv); }); if (i < T.N) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (aD) g.setAttribute('aD', new THREE.Float32BufferAttribute(ds, 1)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // Örnekler bölgelere ayrılır; ekranda olmayan bölge çizilmez. list: [x,y,z,ry,s,sy,renk]
  const inst = (scene, parts, list, o = {}) => {
    if (parts.children) parts = parts.children.filter(c => c.isMesh).map(m => [m.geometry, m.material]); const cell = o.cell || 85, H = new Map(); for (const p of list) { const k = Math.floor(p[0] / cell) + ',' + Math.floor(p[2] / cell); (H.get(k) || H.set(k, []).get(k)).push(p); }
    for (const l of H.values()) for (const [ge, ma] of parts) { const im = new THREE.InstancedMesh(ge, ma, l.length); l.forEach((p, i) => { MX.compose(V.set(p[0], p[1], p[2]), Q.setFromEuler(E.set(p[7] || 0, p[3], p[8] || 0)), S.set(p[4], p[4] * (p[5] || 1), p[4])); im.setMatrixAt(i, MX); if (p[6] != null && o.tint) im.setColorAt(i, C.set(p[6])); }); im.computeBoundingSphere(); im.castShadow = !!o.cast; im.receiveShadow = o.recv !== false; im.userData.inst = 1; scene.add(im); }
  };
  const proto = (fn) => { const g = new THREE.Group(); fn(g); return M.bake(g); };

  G.World = class {
    constructor(T, low, gl) {
      this.T = T; const kind = T.def.theme, th = this.th = TH[kind], sc = this.scene = new THREE.Scene(), r = G.rng(T.def.seed * 7); this.low = low; flora(); this.imp = kind === 'forest' && gl ? impostor(gl) : null;
      sc.fog = new THREE.FogExp2(th.fog, th.dens); this.sky = G.sky(th); sc.add(this.sky); sc.environment = R.envOf(kind); sc.environmentIntensity = th.env; if (th.hemi) sc.add(new THREE.HemisphereLight(...th.hemi)); this.exp = th.exp;
      const sun = this.sun = new THREE.DirectionalLight(...th.sun); this.dir = new THREE.Vector3(...th.dir).normalize(); sun.castShadow = !low; const sm = sun.shadow; sm.mapSize.setScalar(R.touch ? 1536 : 2048); Object.assign(sm.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 220 }); sm.bias = -0.0005; sm.normalBias = 0.06; sm.intensity = 0.92; sc.add(sun, sun.target); this.focus(0, 0, 0);
      this.gm = groundMat(th); const road = new THREE.Mesh(ribbon(T, [[-30, -0.8], [-23, -0.45], [-17.5, -0.2], [-13.5, 0.02], [-G.ROAD, 0.04], [-6, 0.07], [-2.2, 0.03], [0, 0.07], [2.2, 0.03], [6, 0.07], [G.ROAD, 0.04], [13.5, 0.02], [17.5, -0.2], [23, -0.45], [30, -0.8]], true), this.gm); road.receiveShadow = true; sc.add(road);
      this.terrain(T, th, kind); this.fence(T, th); this.props(T, th, kind, r, low); this.gate(T, th); this.fixtures(T);
      // toplanacaklar
      const Q0 = M.Q; M.Q = 0.3; const bolt = proto(g => { M.tri(g, M.f(0xffb51f, 0.18, 0.9, 0.9), [[-0.1, 0.95], [0.5, 0.95], [0.18, 0.2], [0.55, 0.2], [-0.35, -1], [-0.05, -0.1], [-0.45, -0.1]], 0.24); M.torus(g, M.X.chrome, 1.0, 0.07, 0, 0, 0.12); M.torus(g, M.f(0x57e6d8, 0.3, 0, 2.5), 1.0, 0.03, 0, 0, 0.2); });
      const crate = proto(g => { const wd = M.f(0x8a5a33, 0.8), mt = M.X.gun; M.box(g, wd, 1.6, 1.6, 1.6, 0, 0, 0); for (const s of [-1, 1]) for (const q of [-1, 1]) { M.box(g, mt, 0.24, 1.78, 0.24, s * 0.76, 0, q * 0.76); M.box(g, mt, 1.78, 0.24, 0.24, 0, s * 0.76, q * 0.76); M.box(g, mt, 0.24, 0.24, 1.78, q * 0.76, s * 0.76, 0); for (const u of [-1, 1]) M.ball(g, M.X.brass, s * 0.88, q * 0.76, u * 0.76, 0.06); } for (let i = 0; i < 4; i++) { const o = M.sub(g); o.rotation.y = i * Math.PI / 2; for (let k = -1; k <= 1; k++) M.box(o, M.f(0x70452a, 0.85), 1.2, 0.36, 0.06, 0, k * 0.42, 0.8); const w = M.f(0xffd27a, 0.4, 0, 2.6); M.torus(o, w, 0.25, 0.075, 0, 0.2, 0.87); M.box(o, w, 0.14, 0.28, 0.08, 0, -0.18, 0.88); M.box(o, w, 0.16, 0.14, 0.08, 0, -0.46, 0.88); } });
      this.itemM = { e: this.pool(bolt, T.items.filter(i => i.type === 'e').length), w: this.pool(crate, T.items.filter(i => i.type === 'w').length) };
      M.Q = Q0; this.time = 0;
    }
    focus(x, y, z) { const s = 84 / this.sun.shadow.mapSize.x * 8; x = Math.round(x / s) * s; z = Math.round(z / s) * s; this.sun.target.position.set(x, y, z); this.sun.position.set(x, y, z).addScaledVector(this.dir, 110); }
    pool(p, n) { return p.children.filter(c => c.isMesh).map(me => { const im = new THREE.InstancedMesh(me.geometry, me.material, n); im.frustumCulled = false; im.castShadow = true; this.scene.add(im); return im; }); }
    height(x, z) { // araziye yakın yol yüksekliği + tepeler
      const T = this.T; let ws = 0, wy = 0, md = 1e9; for (let i = 0; i < T.N; i += 4) { const dx = x - T.x[i], dz = z - T.z[i], d2 = dx * dx + dz * dz; if (d2 < md) md = d2; const w = 1 / (d2 * d2 + 1); ws += w; wy += w * T.y[i]; }
      const D = Math.sqrt(md), y = wy / ws, h = Math.sin(x * 0.021 + 1) * Math.cos(z * 0.017) * 9 + Math.sin(x * 0.05 + z * 0.043) * 4 + 8, k = G.clamp((D - 30) / 90, 0, 1);
      return [y - 1.5 + k * k * (3 - 2 * k) * h * (T.def.theme === 'canyon' ? 1.2 : 1.5), D];
    }
    terrain(T, th, kind) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.N; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
      this.bounds = [x0, x1, z0, z1]; const pad = 260; x0 -= pad; x1 += pad; z0 -= pad; z1 += pad; const n = this.low ? 90 : 120;
      const pos = [], ds = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = G.lerp(x0, x1, i / n), z = G.lerp(z0, z1, j / n), [h, D] = this.height(x, z); pos.push(x, h, z); ds.push(Math.max(D, 24)); if (i < n && j < n) { const k = j * (n + 1) + i; idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(ds, 1)); g.setIndex(idx); g.computeVertexNormals(); const me = new THREE.Mesh(g, this.gm); me.receiveShadow = true; this.scene.add(me);
    }
    fence(T, th) { // galvaniz çelik bariyer
      const posts = [], o = {}; for (let s = 0; s < T.L; s += 4) for (const q of [-1, 1]) { T.at(s, q * 16.45, o); posts.push([o.x, o.y + 0.2, o.z, o.th, 1]); }
      inst(this.scene, proto(g => { M.box(g, M.f(0x7a7f80, 0.55, 0.8), 0.14, 1.5, 0.1, 0, 0, 0); }), posts, { cast: !this.low });
      const mt = this.railM = new THREE.MeshStandardMaterial({ color: 0x9aa0a2, metalness: 0.85, roughness: 0.42, side: THREE.DoubleSide, roughnessMap: R.T.dirt_n, normalMap: null }); mt.roughnessMap = null;
      for (const q of [-1, 1]) { const P = [[0, 0.34], [-0.07, 0.42], [-0.07, 0.5], [0.02, 0.58], [0.02, 0.64], [-0.07, 0.72], [-0.07, 0.8], [0, 0.88]].map(([d, y]) => [q * (16.32 + d), y]); if (q < 0) P.reverse(); const m = new THREE.Mesh(ribbon(T, P), mt); m.castShadow = m.receiveShadow = !this.low; this.scene.add(m); }
      // viraj okları
      const list = []; for (let i = 0; i < T.N; i += 9) if (Math.abs(T.k[i]) > 0.012) { const s = T.k[i] > 0 ? -1 : 1; T.at(i * T.step, s * 18, o); list.push([o.x, o.y + 1.6, o.z, o.th + Math.PI, 1, 1, s]); }
      for (const s of [-1, 1]) { const l = list.filter(p => p[6] === s); if (l.length) inst(this.scene, proto(g => { M.box(g, M.f(0x16181b, 0.5), 2.6, 1.5, 0.1, 0, 0, 0); for (const x of [-0.9, 0.9]) M.box(g, M.X.steel, 0.1, 2.6, 0.1, x, -0.9, -0.1); for (const x of [-0.55, 0.45]) for (const u of [-1, 1]) M.box(g, M.f(0xe8a90c, 0.35, 0, 0.35), 0.75, 0.24, 0.08, x, u * 0.24, 0.03, 0, 0, u * s * 0.75); }), l, { cast: true }); }
    }
    props(T, th, kind, r, low) {
      const [x0, x1, z0, z1] = this.bounds, spots = (n, a, b, sink = 0) => { const l = []; let t = 0; while (l.length < n && t++ < n * 14) { const x = G.lerp(x0 - 130, x1 + 130, r()), z = G.lerp(z0 - 130, z1 + 130, r()), [y, D] = this.height(x, z); if (D > a && D < b) l.push([x, y - sink, z, r() * 6.28, 0.8 + r() * 0.7, 0.85 + r() * 0.35, 0xffffff]); } return l; }, k = low ? 0.55 : 1, sc = this.scene, rm = rockMat(th, kind === 'canyon' ? 1 : 0, kind === 'forest' ? 1 : 0), rocks = [1, 2, 3].map(i => { const g = M.rock(i * 13 + T.def.seed, low ? 6 : 10, 18); g.translate(0, 0.25, 0); return g; });
      // yol kıyısı: yola yakın dizilenler
      const side = (n, a, b, sc0 = 1) => { const l = [], o = {}; for (let i = 0; i < n; i++) { const q = r() < 0.5 ? 1 : -1, d = q * (a + Math.pow(r(), 1.6) * (b - a)); T.at(r() * T.L, d, o); const ad = Math.abs(d), y = o.y + (ad < 17.5 ? G.lerp(0.02, -0.2, G.clamp((ad - 13.5) / 4, 0, 1)) : G.lerp(-0.2, -0.8, G.clamp((ad - 17.5) / 12.5, 0, 1))); const [, D] = this.height(o.x, o.z); if (D < a - 1.5) continue; l.push([o.x, y - 0.04, o.z, r() * 6.28, sc0 * (0.6 + r() * 0.8), 0.8 + r() * 0.5, 0xffffff]); } return l; };
      if (kind === 'forest') {
        const tint = (l) => l.map(p => { const v = 0.72 + r() * 0.5, w = r(); p[6] = new THREE.Color(v * (0.95 + w * 0.35), v, v * (0.75 + (1 - w) * 0.25)).getHex(); return p; }), near = tint(spots(330 * k, 20.5, 62, 0.3));
        for (let i = 0; i < 3; i++) { const l = near.filter((_, j) => j % 3 === i); inst(sc, [[PINES[i][0], mats.needle]], l, { cast: !low, tint: 1 }); inst(sc, [[PINES[i][1], mats.bark]], l, { cast: !low }); }
        if (this.imp) inst(sc, [this.imp], tint(spots(1500 * k, 58, 330, 0.5)), { tint: 1, cell: 160, recv: false });
        inst(sc, [[tuftGeo(), mats.tuft]], tint(side(2600 * k, 12.4, 29, 1.0)), { tint: 1, cell: 60 });
        for (const g of rocks) inst(sc, [[g, rm]], [...side(26 * k, 18.6, 29, 0.8), ...spots(34 * k, 26, 90, 0.4).map(p => { p[4] *= 2.1; return p; })], { cast: !low });
        const lg = new THREE.CylinderGeometry(0.34, 0.42, 6, 12, 3); lg.rotateZ(Math.PI / 2); lg.translate(0, 0.32, 0); inst(sc, [[lg, mats.bark]], side(16, 19.5, 27, 0.9), { cast: !low });
      }
      if (kind === 'canyon') {
        const chim = (h, w, sd) => { const P = [], q = G.rng(sd); for (let i = 0; i <= 22; i++) { const t = i / 22; let R0 = w * (1.05 - 0.55 * t + 0.09 * Math.sin(t * 19 + sd) + 0.05 * q()); if (t > 0.78) R0 = w * (t < 0.83 ? 0.92 : 0.92 * Math.pow((1 - t) / 0.17, 0.7)); P.push([Math.max(R0, 0), t * h]); } const g = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 26), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), n = 1 + 0.12 * Math.sin(Math.atan2(z, x) * 3 + y * 0.35 + sd) + 0.05 * Math.sin(Math.atan2(z, x) * 9 + y * 1.3); a.setXYZ(i, x * n, y, z * n); } g.computeVertexNormals(); return g; };
        [[14, 3, 110, 27, 120], [24, 5, 60, 34, 150], [8, 1.9, 130, 22, 70]].forEach(([h, w, n, a, b], i) => inst(sc, [[chim(h, w, i + 2), rm]], spots(n * k, a, b, 0.6), { cast: !low, cell: 110 }));
        for (const g of rocks) inst(sc, [[g, rm]], [...side(40 * k, 18.6, 29, 0.9), ...spots(60 * k, 24, 110, 0.4).map(p => { p[4] *= 2.2; return p; })], { cast: !low });
        inst(sc, [[tuftGeo(), mats.tuft]], side(700 * k, 13, 29, 0.75).map(p => { p[6] = 0xe8b070; return p; }), { tint: 1, cell: 60 });
        this.balloons = []; const cs = [[0xb8322c, 0xe9dcc0], [0x1f7d77, 0xd9a84c], [0x5a4498, 0xd98fa2], [0xd07c1c, 0x24488f], [0xe6e2d8, 0xb8322c]]; for (let i = 0; i < 11; i++) { const [a, b] = cs[i % 5], g = proto(g => { for (let j = 0; j < 12; j++) M.add(g, new THREE.SphereGeometry(7, 4, 18, j * Math.PI / 6, Math.PI / 6), M.f(j % 2 ? a : b, 0.7, 0, 0.12), [0, 11, 0], [0, 0, 0], [1, 1.14, 1]); M.cone(g, M.f(a, 0.7, 0, 0.12), 4.3, 5.2, 0, 3.5, 0, Math.PI, 0, 0, 0, 24); M.box(g, M.f(0x6b4526, 0.9), 1.7, 1.3, 1.7, 0, -0.9, 0); for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) M.cyl(g, M.X.gun, 0.03, 0.03, 1.8, x, 0.6, z); }); g.position.set(G.lerp(x0 - 60, x1 + 60, r()), 45 + r() * 45, G.lerp(z0 - 60, z1 + 60, r())); g.userData.y = g.position.y; sc.add(g); this.balloons.push(g); }
      }
      if (kind === 'volcano') {
        const cx = (x0 + x1) / 2 + 20, cz = z1 + 380, ge = new THREE.CylinderGeometry(46, 250, 240, 72, 30, true), a = ge.attributes.position, col = []; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), an = Math.atan2(z, x), t = (y + 120) / 240, n = 1 + 0.10 * Math.sin(an * 7 + t * 3) + 0.06 * Math.sin(an * 17 + t * 9) + 0.03 * Math.sin(an * 41); a.setXYZ(i, x * n, y + 4 * Math.sin(an * 5), z * n); } ge.computeVertexNormals();
        const vm = new THREE.ShaderMaterial({ fog: false, uniforms: { uT: time, t: { value: R.T.lava_c }, f: { value: new THREE.Color(th.fog) } }, vertexShader: 'varying vec3 p;varying vec3 n;varying vec2 u;void main(){p=position;n=normal;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;uniform float uT;uniform vec3 f;varying vec3 p;varying vec3 n;varying vec2 u;void main(){vec3 c=texture2D(t,u*vec2(14.,7.)).rgb;float w=texture2D(t,u*vec2(5.,2.)).r;float an=u.x*40.+sin(p.y*.05+w*4.)*1.2+w*3.;float r=smoothstep(.86,.985,sin(an)*.5+.5)*smoothstep(-110.,80.,p.y);float fl=texture2D(t,vec2(u.x*20.,u.y*3.+uT*.03)).r;vec3 col=c*(.18+.3*max(0.,dot(normalize(n),vec3(-.3,.5,-.8))));col+=vec3(1.9,.42,.05)*r*(.5+1.4*fl)+vec3(.9,.18,.03)*smoothstep(70.,124.,p.y)*.7;gl_FragColor=vec4(mix(col,f,smoothstep(-20.,-118.,p.y)*.9+.12),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); const v = new THREE.Mesh(ge, vm); v.position.set(cx, 85, cz); sc.add(v);
        for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.smokeTex(), color: i < 2 ? 0xff7a3a : 0x3a2624, transparent: true, opacity: i < 2 ? 0.55 : 0.75, depthWrite: false, fog: false })); s.position.set(cx + (i - 3) * 16, 215 + i * 26, cz); s.scale.setScalar(110 + i * 30); s.material.rotation = i; sc.add(s); }
        const spike = rocks.map(g => { const q = g.clone(), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = G.clamp((y + 0.75) / 2, 0, 1); p.setXYZ(i, p.getX(i) * (1.25 - t), y * 3.4 + 2, p.getZ(i) * (1.25 - t)); } q.computeVertexNormals(); return q; }); spike.forEach((g, i) => { inst(sc, [[g, rm]], spots(70 * k, 22, 115, 0.5).map(p => { p[4] *= 1.7; return p; }), { cast: !low }); inst(sc, [[g, rm]], spots(28 * k, 30, 130, 0.5).map(p => { p[4] *= 3.2; return p; }), { cast: !low }); }); for (const g of rocks) inst(sc, [[g, rm]], side(50 * k, 18.6, 29, 0.9), { cast: !low });
        const lm = new THREE.MeshStandardMaterial({ color: 0x080404, roughness: 0.8 }); lm.onBeforeCompile = (s) => { s.uniforms.uT = time; s.uniforms.tL = { value: R.T.lava_c }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;varying vec2 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position.xz;vQ=(instanceMatrix*vec4(position,1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT;uniform sampler2D tL;varying vec2 vQ;varying vec2 vO;').replace('#include <emissivemap_fragment>', 'float a=texture2D(tL,vQ*.06+uT*.006).r,b=texture2D(tL,vQ*.11-uT*.009+a*.2).r;float ed=smoothstep(5.6,4.1,length(vO)+a*2.);if(ed<.02)discard;float h=smoothstep(.2,.62,a*b*4.2)*ed;totalEmissiveRadiance+=mix(vec3(.5,.04,.0),vec3(3.4,1.05,.14),h)*(.25+h);'); }; lm.customProgramCacheKey = () => 'lava'; const lp = new THREE.CircleGeometry(5.6, 40); lp.rotateX(-Math.PI / 2); inst(sc, [[lp, lm]], spots(120 * k, 25, 100, -0.5), { recv: false });
        inst(sc, proto(g => { for (const [x, h] of [[0, 3], [0.8, 1.9], [-0.7, 1.5]]) M.cone(g, M.f(0x8a4fd0, 0.08, 0.2, 0.7), 0.42, h, x, h / 2, x * 0.4, 0, 0, -x * 0.25, 0, 6); }), spots(70 * k, 19, 60));
      }
      // yarış tabelaları: hepsi uydurma markalar
      const ads = [['ZIPLA LASTİK', '#c9501f', '#f3ead6'], ['GÜM GAZOZ', '#0c5f5e', '#f0cf4a'], ['TAVUK EKSPRES', '#e3bd3a', '#8f1f19'], ['ÇATLAK TAMİR', '#38246c', '#9af5d6'], ['PASTA & FREN', '#c2517f', '#ffffff'], ['VİDALI KAFE', '#14283b', '#f0a83a']], o = {};
      for (let i = 0; i < 12; i++) { const s = 60 + i * T.L / 12, side2 = i % 2 ? 1 : -1; T.at(s, side2 * 20, o); const g = new THREE.Group(), [t, a, b] = ads[i % 6]; for (const x of [-3, 3]) { M.cyl(g, M.X.steel, 0.1, 0.12, 5, x, 1.6, -0.2); M.cyl(g, M.X.steel, 0.05, 0.05, 3, x, 1.2, -0.9, -0.5); } M.box(g, M.X.gun, 7.6, 2.2, 0.16, 0, 3.2, -0.12); M.bake(g); const p = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 1.9), new THREE.MeshStandardMaterial({ map: signTex(t, a, b), roughness: 0.55 })); p.position.set(0, 3.2, 0.0); g.add(p); g.position.set(o.x, o.y, o.z); g.rotation.y = o.th + Math.PI + side2 * 0.35; sc.add(g); }
    }
    gate(T, th) {
      const g = new THREE.Group(), o = T.at(2, 0, {}); for (const s of [-1, 1]) { for (const z of [-0.8, 0.8]) for (const x of [13, 15]) M.box(g, M.X.steel, 0.28, 9.5, 0.28, s * x, 4.4, z); for (let i = 0; i < 5; i++) for (const z of [-0.8, 0.8]) M.box(g, M.X.steel, 0.16, 2.7, 0.14, s * 14, 1.2 + i * 1.8, z, 0, 0, (i % 2 ? 1 : -1) * 0.8); }
      for (const y of [8.2, 9.8]) for (const z of [-0.8, 0.8]) M.box(g, M.X.steel, 30.5, 0.3, 0.3, 0, y, z); for (let i = -9; i <= 9; i++) M.box(g, M.X.steel, 0.16, 2.1, 0.14, i * 1.6, 9, -0.8, 0, 0, (i % 2 ? 1 : -1) * 0.75); M.box(g, M.f(th.arch, 0.5), 15, 3.4, 0.5, 0, 10, 0); M.bake(g);
      for (const q of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 2.8), new THREE.MeshStandardMaterial({ map: signTex('GÜMBÜR RALLİ', '#c9501f', '#f6ecd6', 1024, 202), roughness: 0.6 })); p.position.set(0, 10, q * 1.0); p.castShadow = false; p.rotation.y = q > 0 ? 0 : Math.PI; g.add(p); }
      g.position.set(o.x, o.y, o.z); g.rotation.y = o.th; this.scene.add(g);
      const cv = document.createElement('canvas'); cv.width = 176; cv.height = 32; const x = cv.getContext('2d'); for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#1d1f24'; x.fillRect(i * 16, j * 16, 16, 16); } const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; const lg = new THREE.PlaneGeometry(23, 4); lg.rotateX(-Math.PI / 2); const l = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, color: 0xc9c4ba, polygonOffset: true, polygonOffsetFactor: -2 })); l.rotation.y = o.th; l.receiveShadow = true; l.position.set(o.x, o.y + 0.12, o.z); this.scene.add(l);
    }
    fixtures(T) { // rampalar ve hız şeritleri
      this.padM = []; const put = (g, s, d) => { const o = T.at(s, d, {}); g.position.set(o.x, o.y, o.z); g.rotation.set(-Math.atan(o.slope), o.th, 0, 'YXZ'); this.scene.add(g); };
      for (const r of T.ramps) { const g = new THREE.Group(), w = r.w * 2; const ge = new THREE.BufferGeometry(); const a = [-w / 2, 0.05, 0], b = [w / 2, 0.05, 0], c = [w / 2, r.h, r.len], d = [-w / 2, r.h, r.len], e = [w / 2, 0, r.len], f = [-w / 2, 0, r.len]; ge.setAttribute('position', new THREE.Float32BufferAttribute([a, d, c, a, c, b, b, c, e, a, f, d, d, f, e, d, e, c].flat(), 3)); ge.computeVertexNormals(); g.add(new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.85, side: THREE.DoubleSide }))); for (let i = 1; i < 4; i++) for (const s of [-1, 1]) M.box(g, M.f(0xe2a81c, 0.5, 0, 0.25), 2.7, 0.08, 0.55, s * 1.05, r.h * i / 4 + 0.08, r.len * i / 4, -Math.atan(r.h / r.len), s * 0.5, 0); put(M.bake(g), r.s, r.d); }
      for (const p of T.pads) { const g = new THREE.Group(); M.box(g, M.X.gun, p.w * 2, 0.1, p.len, 0, 0.1, p.len / 2); const ch = []; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) ch.push(M.box(g, M.f(0x36c8f0, 0.3, 0, 3), 2.4, 0.06, 0.6, s * 0.95, 0.2, 1.6 + i * 2.8, 0, s * 0.6, 0, 1)); put(M.bake(g), p.s, p.d); }
    }
    items(items, time) { this.time = time; G.windTime.value = time;
      const T = this.T, k = { e: 0, w: 0 }, o = tmpO;
      for (const it of items) { if (!it.pos) it.pos = T.at(it.s, it.d, {}); const p = it.pos, f = this.sun.target.position; if (time && (it.back > 0.35 || (p.x - f.x) ** 2 + (p.z - f.z) ** 2 > 48400)) continue; const i = k[it.type]++, s = it.back > 0.35 ? 0 : it.back > 0 ? 1 - it.back / 0.35 : 1; MX.compose(V.set(p.x, p.y + 1.35 + Math.sin(time * 3 + it.s) * 0.18, p.z), Q.setFromEuler(E.set(0, it.type === 'e' ? p.th + Math.PI + Math.sin(time * 2 + it.s) * 0.7 : time * 1.5 + it.s, 0)), S.setScalar(s * (it.type === 'e' ? 0.95 : 1))); for (const im of this.itemM[it.type]) im.setMatrixAt(i, MX); }
      for (const t in this.itemM) for (const im of this.itemM[t]) { im.count = k[t]; im.instanceMatrix.needsUpdate = true; }
      if (this.balloons) for (const b of this.balloons) b.position.y = b.userData.y + Math.sin(time * 0.3 + b.position.x) * 3;
    }
    free() { this.scene.traverse(m => { if (m.isMesh || m.isSprite) { if (m.geometry && !m.geometry.userData.keep) m.geometry.dispose(); const t = m.material; if (!t.userData.keep) { if (t.map && !t.map.userData.keep) t.map.dispose(); t.dispose(); } if (m.isInstancedMesh) m.dispose(); } }); this.sun.shadow.map && this.sun.shadow.map.dispose(); }
  };

  // Yarış sahnesi: araçlar, mermiler, parçacıklar, kamera
  G.RaceView = class {
    constructor(sim, roster, low, gl) {
      this.sim = sim; this.w = new G.World(sim.T, low, gl); const sc = this.scene = this.w.scene; this.cam = new THREE.PerspectiveCamera(62, 1, 0.3, 1400); this.camS = null; this.shake = 0;
      const sh = this.shadow = new THREE.MeshBasicMaterial({ map: M.dot(), color: 0x000000, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), sg = new THREE.PlaneGeometry(2.7, 2.7); sg.rotateX(-Math.PI / 2); this.sg = sg;
      M.Q = low ? 0.35 : R.touch ? 0.45 : 0.6; this.cars = roster.map((r, i) => { const g = M.car(r.car, r.hero, r.col, { hi: i === sim.me && !low, dirt: this.w.th.sky === 'day' ? 0.8 : 0.6 }); sc.add(g); const s = new THREE.Mesh(sg, sh); s.scale.set(1.5, 1, 2.7); sc.add(s); g.userData.shadow = s;
        const dr = M.sub(g); dr.visible = false; for (let k = 0; k < 3; k++) { const q = M.sub(dr, Math.sin(k * 2.1) * 1.3, 2.9, Math.cos(k * 2.1) * 1.3); q.add(G.drone({ main: 0x15a096, second: 0xe39a45 })); }  g.userData.drones = dr;
        const gu = M.sub(g); gu.visible = false; for (let k = 0; k < 7; k++) M.ball(gu, M.f(k % 2 ? 0xff8fc0 : 0xff6fae, 0.1), Math.sin(k * 0.9) * 1.3, 0.3 + (k % 3) * 0.25, Math.cos(k * 0.9) * 1.9, 0.6, 0.45, 0.6); M.bake(gu); g.userData.gum = gu;
        if (r.kind === 'human' && i !== sim.me) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex(G.HEROES[r.hero].name, '#12382f', '#ffe14d', 384, 96), depthTest: false })); sp.scale.set(4.4, 1.1, 1); sp.position.y = 4.6; g.add(sp); }
        return g; });
      if (sim.boss) { this.boss = M.boss(); sc.add(this.boss); this.bs = new THREE.Mesh(sg, sh); this.bs.scale.set(4.4, 1, 6.2); sc.add(this.bs); }
      // parçacıklar
      this.puffs = new G.Puffs(sc, low ? 160 : 420);
      this.objs = new Map(); this.low = low;
    }
    p(...a) { this.puffs.add(...a); }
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
        if (moving > 10 && c.h < 0.3 && Math.random() < (this.low ? 0.25 : 0.4 + Math.min(0.5, moving / 80))) { const s = Math.random() < 0.5 ? 1 : -1, k = Math.min(1, moving / 45); this.p(bx + fz * s, by + 0.25, bz - fx * s, fx * moving * 0.25 + (Math.random() - 0.5) * 3, 0.9 + Math.random() * 1.4, fz * moving * 0.25 + (Math.random() - 0.5) * 3, 0.35 + Math.random() * 0.3, 0.9 + Math.random() * 0.7, this.w.th.road[Math.random() * 2 | 0], 1.5 + k, 0.4, { a: 0.16 + 0.2 * k, drag: 1.6 }); }
        if (c.st.boost > 0) for (let k = 0; k < 2; k++) this.p(bx, by + 0.7, bz, -fx * 6 + (Math.random() - 0.5) * 3, 0.5, -fz * 6 + (Math.random() - 0.5) * 3, 0.34, 0.3, k ? 0xffe14d : 0x57e6ff, -0.8, 0);
        if (c.st.slow > 0 && Math.random() < 0.3) this.p(o.x, by + 2.4, o.z, (Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3, 0.2, 0.5, 0xffffff, 0, 4);
        if (c.st.dark > 0 && Math.random() < 0.6) this.p(o.x + (Math.random() - 0.5) * 2.4, by + 2 + Math.random(), o.z + (Math.random() - 0.5) * 2.4, 0, 1, 0, 0.6, 0.6, 0x1b1a3d, 0.6, 0);
      });
      if (sim.boss) { const b = sim.boss, g = this.boss, o = this.place(g, { dist: b.dist, d: b.d, psi: 0, h: 0 }), u = g.userData; this.bs.position.set(o.x, o.y + 0.16, o.z); this.bs.rotation.y = g.rotation.y; u.siren.rotation.y = t * 7; u.body.position.y = Math.sin(t * 27) * 0.04; const sw = Math.sin(t * 5) * 0.5 + (b.swing > 0 ? Math.sin(b.swing * 9) * 1.6 : 0); u.blades.forEach(a => { a.rotation.x = sw * a.userData.side - 0.2; a.rotation.z = -a.userData.side * (0.2 + Math.abs(sw) * 0.4); });
        const fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y); if (!b.dead || Math.random() < 0.5) for (let k = 0; k < (this.low ? 1 : 3); k++) { const s = [-1.5, -0.5, 0.5, 1.5][Math.random() * 4 | 0]; this.p(o.x - fx * 4.4 - fz * s, o.y + 3.8, o.z - fz * 4.4 + fx * s, -fx * 3, 3 + Math.random() * 3, -fz * 3, 0.6, 0.6, b.dead ? 0x777788 : k ? 0xff6b2c : 0xffd23f, b.dead ? 1 : -0.7, -2); } if (b.dead) { g.rotation.z = Math.min(0.22, b.dead * 0.2); u.man.position.y = 4.2 - Math.min(1.4, b.dead); } }
      for (const s of sim.shots) { const key = s, m = this.obj(key, () => s.w === 'hortum' ? this.tornado() : M.weapon(s.w)); const o = T.at(s.s, s.d, tmpO); m.position.set(o.x, o.y + s.h, o.z); if (s.w === 'hortum') { m.userData.tick(t); for (let k = 0; k < 2; k++) { const a = Math.random() * 6.28; this.p(o.x + Math.cos(a) * 4, o.y + Math.random() * 8, o.z + Math.sin(a) * 4, -Math.sin(a) * 9, 5, Math.cos(a) * 9, 0.7, 0.7, k ? 0xe6eef0 : this.w.th.road[1], 1.2, 0, { a: 0.35, hot: false }); } } else if (s.w === 'tavuk') { m.rotation.set(0, o.th, Math.sin(t * 25) * 0.35, 'YXZ'); m.scale.setScalar(1.5); } else { m.rotation.set(t * 6, o.th, 0); m.scale.setScalar(1.15); } }
      for (const s of sim.puddles) { const m = this.obj(s, () => { const g = new THREE.Group(); if (s.w === 'sakiz') { for (let i = 0; i < 6; i++) M.ball(g, M.f(i % 2 ? 0xff8fc0 : 0xff6fae, 0.08), Math.sin(i * 1.05) * 1.5, 0.3 + (i % 2) * 0.4, Math.cos(i * 1.05) * 1.2, 1.1, 0.8, 1.1, 0, 1); } else for (let i = 0; i < 12; i++) M.ball(g, M.f(i % 3 ? 0xffffff : 0xbdf0ff, 0.1), Math.sin(i * 2.4) * (0.5 + i * 0.16), 0.3, Math.cos(i * 2.4) * (0.5 + i * 0.16), 0.4 + (i % 4) * 0.14, 0.4 + (i % 3) * 0.14, 0.5, 0, 1); M.bake(g); const o = T.at(s.s, s.d, {}); g.position.set(o.x, o.y, o.z); return g; }); m.scale.setScalar(Math.min(1, s.life * 2)); }
      for (const s of sim.waves) { const m = this.obj(s, () => { const g = G.shock(s.col); s.full = s.life; return g; }), k = 1 - s.life / s.full, c = sim.cars[s.c], o = T.at(c.dist, c.d, tmpO); m.position.set(o.x, o.y + 0.35, o.z); m.rotation.y = o.th; m.scale.setScalar(s.max * 0.75); m.material.uniforms.k.value = k; }
      for (const s of sim.drops) { const m = this.obj(s, () => { const g = new THREE.Group(), o = T.at(s.s, s.d, {}); const r = new THREE.Mesh(this.sg, new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); r.scale.setScalar(s.r); g.add(r); M.torus(g, 0xffe14d, s.r, 0.12, 0, 0.1, 0, Math.PI / 2, 0, 0, 1); const f = M.sub(g); M.add(f, M.rock(5, 5), M.f(0x2a1510, 0.9, 0, 0), [0, 0, 0], [0, 0, 0], 1.0); M.ball(f, M.f(0xff7a1c, 0.4, 0, 3.2), 0, -0.12, 0, 0.98); g.userData.f = f; g.position.set(o.x, o.y + 0.2, o.z); return g; }); m.userData.f.position.y = 1 + s.t * 24; const q = m.position; for (let k = 0; k < 2; k++) this.p(q.x + (Math.random() - 0.5), q.y + 1.6 + s.t * 24, q.z + (Math.random() - 0.5), 0, 4, 0, k ? 0.9 : 1.2, 0.5, k ? 0xff6b2c : 0x3a2a26, 1, 0); }
      for (const [k, m] of this.objs) if (m.userData.seen !== this.frame) { this.scene.remove(m); M.free(m); this.objs.delete(k); }
      this.puffs.update(dt); const me = this.cars[focus].position; this.w.focus(me.x + Math.sin(this.cars[focus].rotation.y) * 20, me.y, me.z + Math.cos(this.cars[focus].rotation.y) * 20);
      this.camera(dt, sim.cars[focus]);
    }
    tornado() { return G.funnel(0x9fb6bd, 0xf2f7f8); }
    camera(dt, c) {
      const T = this.sim.T, o = T.at(c.dist, c.d, {}), yaw = o.th - c.psi * 0.55, intro = this.sim.time < -1.6, k = this.camS && !this.cut ? 1 - Math.exp(-dt * 7) : 1; this.cut = false;
      if (!this.camS) this.camS = { yaw, h: 0, f: 62 }; const s = this.camS; let dy = yaw - s.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.yaw += dy * k; s.h += (c.h - s.h) * (1 - Math.exp(-dt * 5)); const boost = c.st.boost > 0 ? 9 : 0; s.f += (60 + Math.min(14, Math.max(0, c.v) * 0.26) + boost - s.f) * (1 - Math.exp(-dt * 4));
      let yy = s.yaw, back = 9.4 + Math.max(0, c.v) * 0.028, up = 4.7; if (intro) { const q = G.clamp((-1.6 - this.sim.time) / 2.4, 0, 1); yy += q * 2.6; up += q * 1.5; back -= q * 1.5; } if (c.fin) { this.orb = (this.orb || 0) + dt * 0.5; yy += this.orb; }
      this.shake = Math.max(0, this.shake - dt * 2); const j = this.shake * this.shake * 0.7;
      const cx = o.x - Math.sin(yy) * back, cz = o.z - Math.cos(yy) * back; this.cam.position.set(cx + (Math.random() - 0.5) * j, o.y + s.h + up + (Math.random() - 0.5) * j, cz); const la = intro || c.fin ? 0 : 9; this.cam.lookAt(o.x + Math.sin(yy) * la, o.y + s.h + 1.7, o.z + Math.cos(yy) * la); if (Math.abs(this.cam.fov - s.f) > 0.05) { this.cam.fov = s.f; this.cam.updateProjectionMatrix(); } this.w.sky.position.copy(this.cam.position); this.w.sky.position.y -= 40;
    }
    free() { M.Q = 1; this.w.free(); }
  };
})();
