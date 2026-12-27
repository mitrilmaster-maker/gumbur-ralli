// Gerçekçi görüntünün temeli: dokular, ışık haritaları, malzemeler ve kahraman gövdeleri.
(function () {
  const R = G.R = { T: {}, env: {}, low: false };
  const THEME_ENV = { forest: 'day', canyon: 'dusk', volcano: 'night', studio: 'studio' };
  // --- yükleyici: bütün dosyalar oyun açılırken iner, sonra tarayıcı saklar ---
  R.load = async (progress) => {
    const V = '?v=5', img = [], sizes = R.low ? 512 : 1024; let done = 0;
    for (let i = 0; i < 7; i++) for (const k of 'con') img.push(`h${i}_${k}`);
    for (const g of ['dirt', 'grass', 'rock', 'sand', 'lava', 'bark']) img.push(g + '_c', g + '_n');
    img.push('needle', 'tuft', 'face', 'day', 'dusk', 'night'); const envs = ['day', 'dusk', 'night', 'studio'], total = img.length + envs.length + 1, tick = (x) => { progress(++done / total); return x; };
    const get = async (u, k) => { for (let t = 0; ; t++) try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return await r[k](); } catch (e) { if (t > 1) throw e; await new Promise(q => setTimeout(q, 600)); } };
    const color = (n) => /^(dirt|grass|rock|sand|lava|bark)_c$|^(needle|tuft|face|day|dusk|night)$/.test(n);
    await Promise.all([
      ...img.map(async n => {
        const b = await get(`assets/${n}.webp${V}`, 'blob'), im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'none' });
        const t = R.T[n] = new THREE.Texture(im); t.flipY = false; t.colorSpace = color(n) ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = /^(needle|tuft|face)$/.test(n) ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = R.low ? 2 : 6; t.needsUpdate = true; t.userData.keep = true; tick();
      }),
      ...envs.map(async n => { const d = new R.HDRLoader().setDataType(THREE.HalfFloatType).parse(await get(`assets/${n}.hdr${V}`, 'arrayBuffer')); const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = true; t.needsUpdate = true; R.env[n] = t; tick(); }),
      get(`assets/heroes.bin${V}`, 'arrayBuffer').then(b => { R.body(b); tick(); }),
    ]);
  };
  R.init = (gl) => { // ışık haritalarını yansıma için hazırlar
    const p = new THREE.PMREMGenerator(gl); for (const k in R.env) { const t = p.fromEquirectangular(R.env[k]).texture; R.env[k].dispose(); R.env[k] = t; } p.dispose();
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1; gl.shadowMap.enabled = !R.low; gl.shadowMap.type = THREE.PCFShadowMap;
  };
  R.envOf = (theme) => R.env[THEME_ENV[theme]];

  // --- kahraman gövdeleri ---
  const PAR = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 0, 9, 10, 2, 12, 13, 14, 0, 16, 17];
  const B = R.B = { hip: 0, belly: 1, chest: 2, neck: 3, head: 4, clL: 5, armL: 6, foreL: 7, handL: 8, legL: 9, shinL: 10, footL: 11, clR: 12, armR: 13, foreR: 14, handR: 15, legR: 16, shinR: 17, footR: 18 };
  R.body = (buf) => {
    const n = new Uint32Array(buf, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n, A = (T, [a, c]) => new T(buf, o + a, c);
    R.idx = new THREE.BufferAttribute(A(Uint16Array, h.idx), 1); R.lod = new THREE.BufferAttribute(A(Uint16Array, h.lod), 1); const uv = A(Uint16Array, h.uv); for (let i = 1; i < uv.length; i += 2) uv[i] = 65535 - uv[i]; R.uv = new THREE.BufferAttribute(uv, 2, true); R.j = new THREE.BufferAttribute(A(Uint8Array, h.j), 4); R.w = new THREE.BufferAttribute(A(Uint8Array, h.w), 4, true);
    R.H = h.heroes.map(q => { const s = A(Int16Array, q.pos), p = new Float32Array(s.length), k = q.k / 32767; for (let i = 0; i < p.length; i++) p[i] = s[i] * k; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', R.uv); g.setAttribute('uv1', R.uv); g.setIndex(R.idx); g.computeVertexNormals(); g.setAttribute('skinIndex', R.j); g.setAttribute('skinWeight', R.w); g.userData.keep = true; return { ...q, geo: g }; });
  };
  const SKIN = [0x8a5a3c, 0xc98d64, 0xd9a07c, 0xb97a52, 0xc98d64, 0x8a5a3c];
  // Maske dokusu rengi seçer: kırmızı ana renk, yeşil ikinci renk, mavi ışıyan yer, gerisi koyu renk.
  R.clock = { get value() { return performance.now() / 1000 % 3600; } };
  // Akan su: dokusuz; dalga, ışık ağı ve köpük gölgelendiricide hesaplanır. Ortası saydam, kenarı parlaktır.
  R.water = (col, o = {}) => {
    const lin = (c) => new THREE.Color(c), m = new THREE.MeshStandardMaterial({ roughness: 0.06, metalness: 0, transparent: true, envMapIntensity: (o.env ?? 1) * 1.5 });
    const U = m.userData.u = { uA: { value: lin(col.main) }, uB: { value: lin(col.second) }, uC: { value: lin(col.glow) }, uD: { value: lin(col.dark) }, uGl: { value: 2.4 }, uT: R.clock }; m.userData.id = 7; if (o.z) m.colorWrite = false; // z: yalnız derinlik; saydam gövdede arkadaki kol, bacak görünmez
    const SR = 'float sr=smoothstep(.70,.712,vR.y+wv)*(1.-smoothstep(1.005,1.017,vR.y))*step(abs(vR.x),.27);';
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;float wv=.012*sin(position.x*40.+position.z*30.);' + SR + 'transformed+=normal*.012*sr;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform vec3 uA,uB,uC,uD;uniform float uGl,uT;varying vec3 vR;
float wh(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*4375.5);}
float wn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 wq(vec3 p){return p*vec3(11.,5.,11.)+vec3(0.,uT*1.6,0.);}
float wf(vec3 p){vec3 q=wq(p);q+=.9*vec3(wn(q*.6+7.),0.,wn(q*.6+19.));return wn(q)+.45*wn(q*2.3+3.);}`)
        .replace('#include <map_fragment>', 'float w0=wf(vR),ct=pow(1.-abs(2.*wn(wq(vR)*1.25+w0*1.6)-1.),7.),wv=.012*sin(vR.x*40.+vR.z*30.),fo=.8*smoothstep(1.17,1.36,w0+.25*wn(vR*60.+vec3(0.,uT*3.,0.)))*wn(vR*34.+vec3(0.,uT*2.,0.));diffuseColor.rgb=mix(uD,uA,smoothstep(.25,1.1,w0));' + SR + 'float hm=sr*(1.-smoothstep(.72,.745,vR.y+wv+.012*wn(vR*70.)));fo=max(fo*(1.-sr),hm);diffuseColor.rgb=mix(diffuseColor.rgb,uD*(.5+.45*w0),sr);diffuseColor.rgb=mix(diffuseColor.rgb*.42,uB*.7,fo*.85);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);float hx=dFdx(w0),hy=dFdy(w0);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal+.022*sign(dt)*(hx*r1+hy*r2));')
        .replace('#include <emissivemap_fragment>', 'float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.5);totalEmissiveRadiance+=uC*(ct*(1.-.7*sr)*.2*uGl/2.4+fr*.55)+diffuseColor.rgb*.45*(1.-fo);diffuseColor.a=clamp(.74+.4*fr+.3*fo+sr,0.,1.);');
    };
    m.customProgramCacheKey = () => 'su'; return m;
  };
  R.suit = (id, col, o = {}) => {
    if (id === 7) return R.water(col, o);
    const T = R.T, m = new THREE.MeshStandardMaterial({ map: T[`h${id}_c`], normalMap: T[`h${id}_n`], roughnessMap: T[`h${id}_o`], metalnessMap: T[`h${id}_o`], aoMap: T[`h${id}_o`], roughness: 1, metalness: 1, envMapIntensity: o.env ?? 1 });
    const lin = (c) => new THREE.Color(c), U = m.userData.u = { uA: { value: lin(col.main) }, uB: { value: lin(col.second) }, uC: { value: lin(col.glow) }, uD: { value: lin(col.dark).multiplyScalar(id === 3 ? 0.32 : 1) }, uGl: { value: o.glow ?? 2.4 }, uRim: { value: o.rim ?? 0 }, uTime: { value: 0 } };
    m.normalScale.set(o.n ?? 1, o.n ?? 1); m.userData.id = id;
    // Sakız, Poyraz ve Hırçın'ın şortu: dinlenme duruşundaki yüksekliğe göre boyanır, hafifçe dışa taşar
    const SH = id === 2 || id === 3 || id === 5, SR = (v) => `float sr=smoothstep(.7,.712,${v}.y)*(1.-smoothstep(1.005,1.017,${v}.y))*step(abs(${v}.x),.27);`;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, id === 3 ? { uFace: { value: T.face } } : {}); if (o.shell != null) s.uniforms.uSh = { value: o.shell };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;' + (o.shell != null ? 'uniform float uSh;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;' + (SH ? SR('position') + `transformed+=normal*sr*${id === 5 ? '.02' : id === 3 ? '.018' : '.01'};` : '') + (o.shell != null ? 'float fc=step(1.62,position.y)*smoothstep(.02,.1,position.z);float le=smoothstep(.02,.12,position.y)*(1.-.88*fc)*(1.-.45*smoothstep(.38,.46,abs(position.x)));transformed+=normal*uSh*.03*le+vec3(0.,-.018,0.)*uSh*uSh*le;' : ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uA,uB,uC,uD;uniform float uGl,uRim;varying vec3 vR;' + (id === 3 ? 'uniform sampler2D uFace;' : '') + (o.shell != null ? 'uniform float uSh;float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' : ''))
        .replace('#include <map_fragment>', 'vec4 mk=texture2D(map,vMapUv);' + (SH ? SR('vR') + 'mk=mix(mk,vec4('+(id===3?'1.':'0.')+','+(id===2?'1.':'0.')+',0.,1.),sr);' : '') + 'float dk=clamp(1.-mk.r-mk.g-mk.b,0.,1.);diffuseColor.rgb=uA*mk.r+uB*mk.g+uC*mk.b+uD*dk;'
          + (id === 3 ? 'vec2 fq=(vMapUv-vec2(.63,.17))/vec2(.37,.69);float fk=smoothstep(1.565,1.585,vR.y);if(fq.x>0.&&fq.y>0.&&fq.y<1.)diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uFace,fq).rgb,fk);' : '')
          + (id === 5 ? 'if(vR.y>1.55){float ax=abs(vR.x);float ck=smoothstep(.028,.05,ax)*smoothstep(1.735,1.70,vR.y)*smoothstep(.02,.07,vR.z);ck=max(ck,smoothstep(1.70,1.68,vR.y)*smoothstep(.06,.09,vR.z));ck=max(ck,smoothstep(.012,.004,abs(length(vec2(ax-.04,(vR.y-1.765)*1.4))-.014)-.006)*step(.05,vR.z));float ts=smoothstep(.012,.005,abs(ax-.052-(1.70-vR.y)*.25))*smoothstep(1.71,1.69,vR.y)*step(.03,vR.z);diffuseColor.rgb=mix(mix(diffuseColor.rgb,uB,ck),uD,ts);}' : '')
          + 'float lu=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(lu),diffuseColor.rgb,.8)*.8;diffuseColor.rgb*=mix(.4,1.1,texture2D(aoMap,vMapUv).r);'
          + (o.shell != null ? 'vec2 gr=vMapUv*vec2(330.,330.);vec2 gi=floor(gr),gf=fract(gr)-.5;float hh=h1(gi);if(' + '(hh<uSh*.85+.1||length(gf)>.75-uSh*.45)' + (SH ? '||sr>.5' : '') + ')discard;diffuseColor.rgb*=.55+.75*uSh;' : ''))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (SH ? '\nnormal=normalize(mix(normal,nonPerturbedNormal,max(sr*.8,' + (id === 2 ? '.85*smoothstep(.05,.09,abs(vR.x))*step(1.1,vR.y)*step(vR.y,1.42)' : '0.') + ')));' : '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (SH ? '\nroughnessFactor=mix(roughnessFactor,.62,sr);' : ''))
        .replace('#include <emissivemap_fragment>', 'float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=uC*mk.b*uGl+uC*fr*uRim;');
    };
    m.customProgramCacheKey = () => 'suit' + (SH ? id : '') + (o.shell != null ? 's' : ''); return m;
  };
  const MX = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  // pose: { kemik: [x, y, z] } radyan
  R.skinned = (id, mat) => {
    const h = R.H[id], bones = h.joints.map(() => new THREE.Bone()); h.joints.forEach((p, i) => { const q = PAR[i] < 0 ? [0, 0, 0] : h.joints[PAR[i]]; bones[i].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (PAR[i] >= 0) bones[PAR[i]].add(bones[i]); });
    const m = new THREE.SkinnedMesh(h.geo, mat); m.add(bones[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.userData.bones = bones; return m;
  };
  R.pose = (bones, p, hipY = 0, base) => { bones.forEach((b, i) => { const r = p[i]; if (r) b.rotation.set(r[0], r[1], r[2], 'YXZ'); else b.rotation.set(0, 0, 0); }); };
  // Duruşu geometriye işler: araçtaki sürücüler için iskeletsiz, hafif gövde
  R.posed = (id, p) => {
    const h = R.H[id], mats = h.joints.map(() => new THREE.Matrix4()), bind = h.joints.map(q => new THREE.Matrix4().makeTranslation(-q[0], -q[1], -q[2]));
    h.joints.forEach((q, i) => { const par = PAR[i], a = par < 0 ? [0, 0, 0] : h.joints[par], r = p[i] || [0, 0, 0]; MX.compose(V.set(q[0] - a[0], q[1] - a[1], q[2] - a[2]), Q.setFromEuler(E.set(r[0], r[1], r[2], 'YXZ')), one); if (par < 0) mats[i].copy(MX); else mats[i].multiplyMatrices(mats[par], MX); });
    const S = mats.map((m, i) => new THREE.Matrix4().multiplyMatrices(m, bind[i]).elements), src = h.geo.attributes.position.array, out = new Float32Array(src.length), J = R.j.array, W = R.w.array;
    for (let i = 0; i < src.length / 3; i++) { const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2]; let a = 0, b = 0, c = 0; for (let k = 0; k < 4; k++) { const w = W[i * 4 + k] / 255; if (!w) continue; const e = S[J[i * 4 + k]]; a += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); b += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); c += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); } out[i * 3] = a; out[i * 3 + 1] = b; out[i * 3 + 2] = c; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.setAttribute('uv', R.uv); g.setAttribute('uv1', R.uv); g.setIndex(R.idx); g.computeVertexNormals(); g.setIndex(R.lod); g.userData.keep = true; return { geo: g, bones: mats };
  };
  R.SKIN = SKIN;
})();
