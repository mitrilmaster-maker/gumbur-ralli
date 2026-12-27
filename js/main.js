// Ekranlar, dokunmatik kontroller, kayıt ve yarış akışı.
(function () {
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)], esc = (s) => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const A = G.audio, ui = $('#ui'), hud = $('#hud'), cv = $('#gl');
  // --- kayıt (yalnızca bu cihazda) ---
  const KEY = 'gumbur1', S = Object.assign({ money: 0, hero: 0, car: 0, pal: [0, 0, 0, 0, 0, 0], names: {}, cu: {}, hu: {}, mute: false, auto: false, track: 0, best: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })()); while (S.pal.length < G.HEROES.length) S.pal.push(0);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const ORIG = G.HEROES.map(h => h.name), upTr = (s) => s.toLocaleUpperCase('tr'); const names = () => G.HEROES.forEach((h, i) => { h.name = S.names[i] || ORIG[i]; if (S.names[i]) h.plate = upTr(S.names[i].replace(/\s/g, '')).slice(0, 3) + ' ' + h.plate.slice(-2); }); names(); A.mute(S.mute);
  const ups = () => ({ ...(S.cu[S.car] || {}), ...(S.hu[S.hero] || {}) });
  // --- çizici ---
  const gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); let pr = Math.min(window.devicePixelRatio || 1, 1.75), W, H; const touch = matchMedia('(pointer:coarse)').matches; let noSh = false, slow = 0, low = S.lite || /[?&]low\b/.test(location.search) || (touch && (navigator.deviceMemory || 4) < 4); G.R.touch = touch; G.R.low = low; if (touch) pr = Math.min(pr, 1.35); if (low) pr = Math.min(pr, 1);
  const size = () => { W = innerWidth; H = innerHeight; gl.setPixelRatio(pr); gl.setSize(W, H, false); }; addEventListener('resize', size); size();
  let show, img = { hero: [], car: [], w: {}, track: [] }, race = null, net = null, screen = '';
  const portrait = (i) => G.snap(gl, () => { const g = G.M.hero(i, G.colors(i, S.pal[i]), { still: true }); g.rotation.y = 0.32; return g; }, [0, 1.62, 4.4], [0, [1.42, 1.5, 1.5, 1.42, 1.42, 1.36, 1.47, 1.5][i], 0], [15, 14, 14.5, 14, 16, 14.5, 15.5, 14.5][i], 220, 220);
  const carPic = (i) => G.snap(gl, () => { const g = G.M.car(i, S.hero, G.colors(S.hero, S.pal[S.hero]), { hi: true, dirt: 0.1 }); g.rotation.y = 0.7; return g; }, [0, 2.9, 11], [0, 1.1, 0], 28, 260, 220);
  const hx = G.hex, ink = (c) => { const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255; return r * 0.3 + g * 0.59 + b * 0.11 > 150 ? '#0c211c' : '#fff'; };

  // --- ekran yardımcıları ---
  function put(name, html, wire) { screen = name; ui.innerHTML = `<div class="scr" id="${name}">${html}</div>`; const r = $('.scr', ui); $$('button', r).forEach(b => b.addEventListener('pointerdown', () => { A.init(); A.play('tap'); })); wire && wire(r); return r; }
  const on = (r, s, f) => $$(s, r).forEach(b => b.addEventListener('click', () => f(b)));
  const money = () => `<span class="money">${S.money}</span>`;
  const stat = (n, v) => `<div class="bar">${n}<i><b style="width:${v}%"></b></i></div>`;
  let online = false; // seçim akışı online oda için mi?

  function title() {
    leaveNet(); show.mode = 'title'; show.set(S.hero, S.car, S.pal[S.hero]); A.mood(0); online = false;
    put('title', `<div class="logo"><h1>Gümbür<span>Ralli</span></h1><p>Kahramanını seç, gücünü topla, gümbür gümbür yarış!</p></div>
      <div class="top"><span></span>${money()}</div>
      <div class="go"><button class="btn" data-a="play">Oyna</button><button class="btn y" data-a="net">Birlikte oyna</button><button class="btn g" data-a="up">Geliştir</button><button class="sm" data-a="set">Ayarlar</button></div>`,
      r => on(r, '[data-a]', b => ({ play: () => { online = false; heroes(); }, net: () => { online = true; heroes(); }, up: () => upgrade(title), set: () => settings() })[b.dataset.a]()));
  }
  function toggles() { return `<button class="tog ${S.auto ? 'on' : ''}" data-t="auto">Otomatik gaz<i></i></button><button class="tog ${S.mute ? '' : 'on'}" data-t="mute">Ses ve müzik<i></i></button>${race ? '' : `<button class="tog ${low ? 'on' : ''}" data-t="lite">Hızlı görüntü (yavaş tablet)<i></i></button>`}`; }
  const wireTog = (r) => on(r, '.tog', b => { const k = b.dataset.t; if (k === 'lite') { S.lite = !low; save(); location.reload(); return; } S[k] = !S[k]; b.classList.toggle('on', k === 'mute' ? !S.mute : S.auto); A.mute(S.mute); save(); });
  function pop(html, wire) { const d = document.createElement('div'); d.className = 'pop'; d.innerHTML = `<div>${html}</div>`; ui.append(d); wire(d, () => d.remove()); return d; }
  // Kayıt kodu: para ve geliştirmeleri başka tablete ya da yeni ana ekran simgesine taşır. Kod cihazdan çıkmaz, kullanıcı kopyalar.
  const PART = ['money', 'hero', 'car', 'pal', 'names', 'cu', 'hu', 'best'], sum = (t) => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const packSave = () => { const t = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(PART.map(k => S[k]))))); return `GR1.${t}.${sum(t)}`; };
  const readSave = (code) => {
    const m = /^GR1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec(code.replace(/\s/g, '')); if (!m || sum(m[1]) !== m[2]) return null;
    try {
      const o = Object.fromEntries(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)))).map((v, i) => [PART[i], v])), int = (v, hi) => G.clamp(Math.floor(+v) || 0, 0, hi), six = G.HEROES.map((_, i) => i);
      const ups = (u) => Object.fromEntries(six.filter(i => u && u[i]).map(i => [i, Object.fromEntries(Object.entries(u[i]).filter(([k]) => /^[a-z]{1,8}$/i.test(k)).map(([k, v]) => [k, int(v, G.UP_MAX)]))]));
      return { money: int(o.money, 9999999), hero: int(o.hero, G.HEROES.length - 1), car: int(o.car, 5), pal: six.map(i => int(o.pal && o.pal[i], G.PALS.length - 1)), names: Object.fromEntries(six.filter(i => o.names && o.names[i]).map(i => [i, String(o.names[i]).replace(/[<>&"]/g, '').slice(0, 11)])), cu: ups(o.cu), hu: ups(o.hu), best: Object.fromEntries(G.TRACKS.filter(t => o.best && o.best[t.id]).map(t => [t.id, G.clamp(int(o.best[t.id], 6), 1, 6)])) };
    } catch { return null; }
  };
  const moveSave = () => pop(`<h2>Kaydı taşı</h2><p class="note">1. Eski oyunda kodu kopyala. 2. Yeni simgeyle açtığın oyunda aşağıya yapıştır.</p><button class="btn y" data-x="copy">Kodu kopyala</button><input id="code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Kodu buraya yapıştır"><p class="note" id="cmsg">Bu oyunda şu an ${S.money} para var.</p><div class="acts"><button class="btn g" data-x="no">Kapat</button><button class="btn" data-x="load">Yükle</button></div>`, (d, x) => {
    const inp = $('#code', d), say = (t) => { $('#cmsg', d).textContent = t; }; let sure = null;
    on(d, '[data-x]', async b => {
      const k = b.dataset.x; if (k === 'no') return x();
      if (k === 'copy') { const c = packSave(); try { await navigator.clipboard.writeText(c); say('Kopyalandı. Şimdi yeni simgeyle aç ve yapıştır.'); } catch { inp.value = c; inp.focus(); inp.select(); say('Kutudaki kodu basılı tutup kopyala.'); } return; }
      const n = readSave(inp.value); if (!n) { say('Bu kod eksik ya da yanlış. Yeniden kopyalayıp dene.'); return; }
      if (sure !== inp.value) { sure = inp.value; say(`Kodda ${n.money} para var. Buradaki kaydın yerine geçecek. Eminsen yeniden Yükle'ye bas.`); return; }
      Object.assign(S, n); save(); location.reload();
    });
  });
  const settings = () => pop(`<h2>Ayarlar</h2>${toggles()}<p class="note">Otomatik gaz açıkken araç kendi gider, sen yalnızca yön verirsin.</p><div class="acts"><button class="btn g" data-m>Kaydı taşı</button><button class="btn" data-ok>Tamam</button></div>`, (d, x) => { wireTog(d); on(d, '[data-ok]', x); on(d, '[data-m]', () => { x(); moveSave(); }); });

  function heroes() {
    show.mode = 'hero'; const h = S.hero, X = G.HEROES[h], c = G.colors(h, S.pal[h]); show.set(h, S.car, S.pal[h]); const taken = online && net ? others().map(o => o.hero) : [];
    put('heroS', `<div class="top"><button class="sm" data-a="back">Geri</button><h2>Kahramanını seç</h2>${money()}</div>
      <div class="side" style="--c:${hx(c.main)};--ct:${ink(c.main)}"><div class="chips"><span class="role">${X.role}</span><button class="sm" data-a="name">Adını değiştir</button></div><h2>${esc(X.name)}</h2><p>${X.bio}</p>
      <div class="pow"><h3>${X.ult}</h3><p>${X.ultText}</p><button class="btn y" data-a="pow">Göster</button></div>
      <div class="sw">${G.PALS.map((p, i) => { const q = G.colors(h, i); return `<button data-p="${i}" class="${S.pal[h] === i ? 'sel' : ''}" style="--a:${hx(q.main)};--b:${hx(q.second)}" aria-label="Boya ${i + 1}"></button>`; }).join('')}</div></div>
      <div class="cards c8">${G.HEROES.map((o, i) => `<button class="card ${i === h ? 'sel' : ''}" data-h="${i}" style="--b:${hx(G.colors(i, S.pal[i])[i === 7 ? 'dark' : 'main'])}" ${taken.includes(i) ? 'disabled' : ''}><img src="${img.hero[i]}" alt=""><span>${esc(o.name)}</span></button>`).join('')}</div>
      <button class="btn next" data-a="ok">Seç</button>`, r => {
      on(r, '[data-h]', b => { const n = +b.dataset.h; if (n === S.hero) { show.hop = 0.6; return; } S.hero = n; save(); img.carK = ''; heroes(); });
      on(r, '[data-p]', b => { S.pal[h] = +b.dataset.p; img.hero[h] = portrait(h); img.carK = ''; save(); heroes(); });
      on(r, '[data-a]', b => ({ back: title, pow: () => show.power(), ok: () => cars(), name: () => pop(`<h2>Yeni ad</h2><input id="nm" maxlength="11" autocomplete="off" value="${esc(X.name)}"><p class="note">Bu ad yalnızca bu tablette görünür.</p><div class="acts"><button class="sm" data-x="0">${ORIG[h]} olsun</button><button class="btn" data-x="1">Kaydet</button></div>`, (d, x) => on(d, '[data-x]', q => { const v = upTr($('#nm').value.trim()).slice(0, 11); if (q.dataset.x === '1' && v) S.names[h] = v; else delete S.names[h]; save(); names(); x(); heroes(); })) })[b.dataset.a]());
    });
  }
  function carPics() { const k = S.hero + ',' + S.pal[S.hero]; if (img.carK !== k) { img.car = G.CARS.map((_, i) => carPic(i)); img.carK = k; } }
  function cars() {
    show.mode = 'car'; carPics(); const i = S.car, X = G.CARS[i], c = G.colors(S.hero, S.pal[S.hero]); show.set(S.hero, i, S.pal[S.hero]); const p = (v, a, b) => Math.round(G.clamp((v - a) / (b - a), 0.12, 1) * 100);
    put('carS', `<div class="top"><button class="sm" data-a="back">Geri</button><h2>Aracını seç</h2>${money()}</div>
      <div class="side" style="--c:${hx(c.main)};--ct:${ink(c.main)}"><span class="role">${X.text}</span><h2>${X.name}</h2><div class="bars">${stat('Hız', p(X.speed, .95, 1.08))}${stat('Kalkış', p(X.accel, .8, 1.22))}${stat('Dönüş', p(X.turn, .78, 1.2))}${stat('Dayanıklı', p(X.tough, .85, 1.5))}</div></div>
      <div class="cards">${G.CARS.map((o, k) => `<button class="card ${k === i ? 'sel' : ''}" data-c="${k}" style="--b:${hx(c.dark)}"><img src="${img.car[k]}" alt=""><span>${o.name}</span></button>`).join('')}</div><button class="btn next" data-a="ok">Seç</button>`, r => {
      on(r, '[data-c]', b => { S.car = +b.dataset.c; save(); cars(); }); on(r, '[data-a]', b => ({ back: heroes, ok: () => online ? (net ? lobby() : door()) : tracks() })[b.dataset.a]());
    });
  }
  // Parkur resimleri oyunun içinden bir kez çekilip dosya olarak eklenir (test/kapak.js)
  function trackPics() { if (!img.track.length) img.track = G.TRACKS.map((_, i) => `assets/track${i}.webp?v=5`); }
  function tracks() {
    trackPics(); show.mode = 'car'; const pos = [[20, 64], [50, 42], [80, 62]];
    put('mapS', `<svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M-5 95C10 90 8 66 20 64S34 40 50 42 66 70 80 62 92 30 106 24" fill="none" stroke="#1d5145" stroke-width="15"/><path d="M-5 95C10 90 8 66 20 64S34 40 50 42 66 70 80 62 92 30 106 24" fill="none" stroke="#fff3d6" stroke-width=".9" stroke-dasharray="2.4 2.4"/></svg>
      <div class="top"><button class="sm" data-a="back">Geri</button><h2>Parkurunu seç</h2>${money()}</div>
      ${G.TRACKS.map((t, i) => `<button class="node ${S.track === i ? 'sel' : ''} ${t.boss ? 'boss' : ''}" data-t="${i}" style="left:${pos[i][0]}%;top:${pos[i][1]}%"><img src="${img.track[i]}" alt=""><b>${i + 1}. ${t.name}</b><span>${S.best[t.id] ? `En iyi derecen: ${S.best[t.id]}.` : t.text}</span></button>`).join('')}
      `, r => { on(r, '[data-a]', cars); on(r, '[data-t]', b => { S.track = +b.dataset.t; save(); solo(S.track); }); });
  }
  function solo(t) {
    const rest = (n, me) => { const l = [...Array(n).keys()].filter(i => i !== me); for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[l[i], l[j]] = [l[j], l[i]]; } return l; }, h = rest(G.HEROES.length, S.hero).slice(0, 5), c = rest(6, S.car);
    const roster = h.map((q, i) => ({ hero: q, car: c[i], pal: 0, kind: 'ai', up: {} })); roster.push({ hero: S.hero, car: S.car, pal: S.pal[S.hero], kind: 'human', up: ups() }); start(t, roster, 5);
  }
  function upgrade(back) {
    show.mode = 'panel'; show.set(S.hero, S.car, S.pal[S.hero]); const row = (kind, id, u) => { const l = ((S[kind][id] || {})[u.id]) || 0, max = l >= G.UP_MAX, c = G.upCost(l); return `<div class="upg"><div><b>${u.name}</b><small>${u.text}</small><div class="pips">${[...Array(G.UP_MAX)].map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn y" data-u="${kind},${id},${u.id}" ${max || S.money < c ? 'disabled' : ''}>${max ? 'Tam' : `<span class="coin">${c}</span>`}</button></div>`; };
    put('upS', `<div class="top"><button class="sm" data-a="back">Geri</button><h2>Geliştir</h2>${money()}</div><div class="panel"><h3>Araç: ${G.CARS[S.car].name}</h3>${G.UPGRADES.car.map(u => row('cu', S.car, u)).join('')}<h3>Kahraman: ${esc(G.HEROES[S.hero].name)}</h3>${G.UPGRADES.hero.map(u => row('hu', S.hero, u)).join('')}</div>`, r => {
      on(r, '[data-a]', back); on(r, '[data-u]', b => { const [k, id, u] = b.dataset.u.split(','), o = S[k][id] ||= {}, l = o[u] || 0, c = G.upCost(l); if (l >= G.UP_MAX || S.money < c) return; S.money -= c; o[u] = l + 1; save(); A.play('buy'); show.hop = 0.6; const y = $('.panel').scrollTop; upgrade(back); $('.panel').scrollTop = y; });
    });
  }

  // --- online ---
  const others = () => net ? net.ids().filter(i => i !== net.id).map(i => ({ id: i, ...G.net.clean(net.get(i)) })) : [];
  function leaveNet() { if (net) { net.leave(); net = null; } }
  function door(msg = '') {
    show.mode = 'panel'; let code = '';
    put('doorS', `<div class="top"><button class="sm" data-a="back">Geri</button><h2>Birlikte oyna</h2></div><div class="panel"><p>Biriniz oda kursun, ötekiler çıkan sayıyı yazsın. En fazla 4 kişi. Yazışma yok, isim görünmez.</p><button class="btn y" data-a="make">Oda kur</button><h3>Arkadaşımın odasına gir</h3><div class="code" id="cd">·····</div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'Sil', 0, 'Gir'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div><p id="msg">${msg}</p></div>`, r => {
      const say = (t) => { const m = $('#msg'); if (m) m.textContent = t; }, busy = (b) => $$('.panel button', r).forEach(x => x.disabled = b);
      const go = async (f, t) => { busy(true); say(t); try { const n = await f(); if (screen !== 'doorS') { n.leave(); return; } net = n; wireNet(); lobby(); } catch (e) { busy(false); say({ 'peer-unavailable': 'Bu sayıyla oda bulunamadı. Sayıyı kontrol et.', full: 'Oda dolu.', race: 'Odada yarış sürüyor, bitince tekrar dene.' }[e.type] || 'Bağlanamadı. İnterneti kontrol edip tekrar dene.'); } };
      on(r, '[data-a]', b => b.dataset.a === 'back' ? cars() : go(() => G.net.create(), 'Oda kuruluyor…'));
      on(r, '[data-k]', b => { const k = b.dataset.k; if (k === 'Sil') code = code.slice(0, -1); else if (k === 'Gir') { if (code.length === 5) go(() => G.net.join(code), 'Odaya giriliyor…'); else say('Beş rakamı da yaz.'); } else if (code.length < 5) code += k; $('#cd').textContent = code.padEnd(5, '·'); });
    });
  }
  const mine = () => net.set({ h: S.hero, c: S.car, p: S.pal[S.hero], up: ups() });
  function fixDup() { const me = net.get(net.id).j, t = net.ids().filter(i => i !== net.id && net.get(i).j < me).map(i => G.net.clean(net.get(i)).hero); if (t.includes(S.hero)) { const all = others().map(o => o.hero); S.hero = G.HEROES.map((_, i) => i).find(i => !all.includes(i)); img.carK = ''; save(); mine(); return true; } }
  function wireNet() {
    mine(); net.on = (k, id) => {
      const d = id && net.get(id);
      if (race && race.net) { if (k === 'data') race.recv(id, d); if (k === 'left' || k === 'lost') toast('Arkadaşının bağlantısı koptu, aracını bilgisayar sürüyor'); return; }
      if (k === 'lost') { leaveNet(); if (screen === 'lobbyS' || screen === 'resS') door('Odanın bağlantısı koptu.'); return; }
      if (screen === 'lobbyS') { if (fixDup()) lobby('Kahramanını arkadaşın seçmiş, sana yenisini verdik. İstersen değiştir.'); const sig = JSON.stringify([others(), net.get(net.ids()[0]).t]); if (sig !== net.sig) { net.sig = sig; if (k === 'join') A.play('box'); lobby(); } }
      if (d && d.R && d.j === 1 && d.R.id !== net.lastR && !race) { const me = Array.isArray(d.R.roster) && d.R.roster.findIndex(q => q.pid === net.id); if (me >= 0 && d.R.roster.length === 6 && G.TRACKS[d.R.track]) begin(d.R); }
    };
  }
  function lobby(msg) {
    if (!net) return door(); show.mode = 'panel'; mine(); carPics(); show.set(S.hero, S.car, S.pal[S.hero]); const os = others(), host = net.isHub, tk = os.map(o => o.hero), first = net.get(net.ids()[0]), t = host ? S.track : (G.TRACKS[first.t] ? first.t : 0); if (host) net.set({ t: S.track, R: null, rd: null }); else net.set({ rd: null });
    const all = [{ me: 1, hero: S.hero, car: S.car, pal: S.pal[S.hero] }, ...os];
    put('lobbyS', `<div class="top"><button class="sm" data-a="back">Odadan çık</button><h2>Yarış odası</h2></div><div class="panel"><div class="acts" style="margin:0"><div><p>Odanın sayısı</p><div class="code">${esc(net.code)}</div></div>${host ? `<button class="btn" data-a="go" ${os.length ? '' : 'disabled'}>Başlat</button>` : '<p>Odayı kuran başlatınca<br>yarış açılacak.</p>'}</div>
      <div class="ppl">${[0, 1, 2, 3].map(i => all[i] ? `<div class="card" style="--b:${hx(G.colors(all[i].hero, all[i].pal).main)}"><img src="${img.hero[all[i].hero]}" alt=""><span>${all[i].me ? 'SEN' : esc(G.HEROES[all[i].hero].name)}</span></div>` : '<div class="card empty">Boş yer</div>').join('')}</div>
      <p>${msg || (os.length ? 'Kalan yerleri bilgisayar doldurur.' : 'Arkadaşın “Birlikte oyna” deyip bu sayıyı yazsın.')}</p>
      <h3>Kahramanın</h3><div class="mini">${G.HEROES.map((o, i) => `<button data-h="${i}" class="${i === S.hero ? 'sel' : ''}" style="--b:${hx(G.colors(i, S.pal[i])[i === 7 ? 'dark' : 'main'])}" ${tk.includes(i) ? 'disabled' : ''} aria-label="${esc(o.name)}"><img src="${img.hero[i]}" alt=""></button>`).join('')}</div>
      <h3>Aracın</h3><div class="mini">${G.CARS.map((o, i) => `<button data-c="${i}" class="${i === S.car ? 'sel' : ''}" aria-label="${o.name}"><img src="${img.car[i]}" alt=""></button>`).join('')}</div>
      <h3>Parkur</h3><div class="mini t">${G.TRACKS.map((o, i) => `<button data-t="${i}" class="${i === t ? 'sel' : ''}" ${host || i === t ? '' : 'disabled'}>${o.name}</button>`).join('')}</div></div>`, r => {
      on(r, '[data-h]', b => { S.hero = +b.dataset.h; save(); lobby(); }); on(r, '[data-c]', b => { S.car = +b.dataset.c; save(); lobby(); }); if (host) on(r, '[data-t]', b => { S.track = +b.dataset.t; save(); lobby(); });
      on(r, '[data-a]', b => { if (b.dataset.a === 'back') { leaveNet(); door(); } else hostStart(); });
    });
  }
  function hostStart() {
    const ppl = net.ids().map(id => ({ pid: id, kind: 'human', ...(id === net.id ? { hero: S.hero, car: S.car, pal: S.pal[S.hero], up: ups() } : G.net.clean(net.get(id))) })), hs = G.HEROES.map((_, i) => i).filter(i => !ppl.some(p => p.hero === i)).sort(() => Math.random() - 0.5), cs = [5, 0, 1, 2, 3, 4].filter(i => !ppl.some(p => p.car === i)); if (ppl.length < 2) return;
    const ai = []; while (ai.length + ppl.length < 6) ai.push({ kind: 'ai', hero: hs.shift() ?? 0, car: cs.shift() ?? 0, pal: 0, up: {} }); const R = { id: Math.random().toString(36).slice(2, 9), track: S.track, roster: [...ai, ...ppl] }; net.set({ R }); begin(R);
  }
  function begin(R) { net.lastR = R.id; const roster = R.roster.map(r => ({ ...G.net.clean({ h: r.hero, c: r.car, p: r.pal, up: r.up }), kind: r.pid ? 'human' : 'ai', pid: typeof r.pid === 'string' ? r.pid : null })); start(R.track, roster, roster.findIndex(r => r.pid === net.id), R); }

  // --- yarış ---
  let toastT; const toast = (t, ms = 1700) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); };
  const big = (t) => { $('#big').textContent = t; };
  function start(ti, roster, me, R) {
    $('#load').hidden = false; $('#load').textContent = G.TRACKS[ti].name; ui.innerHTML = ''; screen = 'race'; setTimeout(() => { race = new Race(ti, roster, me, R); hud.hidden = false; $('#load').hidden = true; if (net && R) net.set({ rd: R.id }); }, 60);
  }
  const WHY = { pasta: 'Suratına pasta!', karpuz: 'Karpuz patladı!', tavuk: 'Tavuk çarptı!', kopuk: 'Kaydııı!', korna: 'Kulakların çınladı!', ates: 'Ateş topu!', blade: 'Demir Çene savurdu!', sakiz: 'Sakıza yapıştın!', tas: 'Taş çarptı!', su: 'Direksiyon kayıyor!' };
  class Race {
    constructor(ti, roster, me, R) {
      this.ti = ti; this.me = me; this.def = G.TRACKS[ti]; roster.forEach(r => r.col = G.colors(r.hero, r.pal)); this.roster = roster; this.net = R ? net : null; this.R = R; this.keys = {}; this.ptr = new Map(); this.evs = []; this.seq = 0; this.seen = {}; this.acc = 0; this.lastCount = 9; this.wait = 0; this.stats = [0, 0];
      const N = this.net, pres = (p) => p && (p === N.id || N.has(p)), hub = () => { for (const q of roster) if (q.pid && pres(q.pid)) return q.pid; return N.id; }; this.hub = hub;
      const T = G.buildTrack(this.def);
      this.sim = new G.Sim(T, roster, { me, isHuman: (i) => roster[i].kind === 'human' && (!N || pres(roster[i].pid)), owns: N ? (i) => { const p = i < 6 && roster[i].pid; return (pres(p) ? p : hub()) === N.id; } : undefined, send: N ? (e) => { this.evs.push([++this.seq, e, performance.now()]); } : undefined, fx: (k, e) => this.fx(k, e) });
      this.view = new G.RaceView(this.sim, roster, low, gl); gl.toneMappingExposure = this.view.w.exp; if (noSh) this.view.w.sun.castShadow = false; this.car = this.sim.cars[me]; A.mood(this.def.boss ? 2 : 1); this.hudInit();
    }
    recv(id, d) { // başka tabletten gelen durum
      const s = this.sim; if (d.rd !== this.R.id) return; this.ready = this.ready || {}; this.ready[id] = 1; if (!Array.isArray(d.S)) return;
      if (id === this.hub() && Number.isFinite(d.S[0])) { const t = d.S[0] + (d.S[0] > -4 ? 0.05 : 0), e = t - s.time; s.time += Math.abs(e) > 0.35 ? e : e * 0.1; }
      const own = (i) => this.roster[i] && ((this.roster[i].pid && this.net.has(this.roster[i].pid)) || this.roster[i].pid === this.net.id ? this.roster[i].pid : this.hub()) === id;
      if (Array.isArray(d.S[2])) for (const a of d.S[2]) if (Array.isArray(a) && own(a[0])) s.unpack(a, 0.05);
      const b = d.S[1]; if (s.boss && id === this.hub() && Array.isArray(b) && b.every(Number.isFinite)) { s.boss.net = { dist: b[0], d: b[1], v: b[2], hp: b[3] }; if (b[4] && !s.boss.dead) s.apply({ k: 'dead' }); }
      if (Array.isArray(d.E)) for (const x of d.E) if (Array.isArray(x) && x[0] > (this.seen[id] || 0) && x[1]) { this.seen[id] = x[0]; const e = x[1]; if (e.k === 'b' ? id === this.hub() : e.k === 'dead' ? id === this.hub() : (e.k === 'w' || e.k === 'u') && own(e.c)) if (Number.isFinite(e.s) || e.k === 'dead') s.apply(e); }
      if (d.O && id === this.hub() && !this.over && Array.isArray(d.O) && d.O.length === 6) this.end(d.O.map((o, i) => ({ i: o[0], place: i + 1, fin: o[1], boss: o[2] })));
    }
    sync() {
      const s = this.sim, n = this.net, now = performance.now(); this.evs = this.evs.filter(e => now - e[2] < 1500).slice(-14); const r = (v) => Math.round(v * 10) / 10, b = s.boss;
      n.data.S = [Math.round(s.time * 100) / 100, b && s.owns(6) ? [r(b.dist), r(b.d), r(b.v), r(b.hp), b.dead ? 1 : 0] : 0, s.cars.filter(c => s.owns(c.i)).map(c => s.pack(c.i))]; n.data.E = this.evs.map(e => [e[0], e[1]]); if (this.O) n.data.O = this.O; else delete n.data.O;
    }
    fx(k, e) {
      const s = this.sim, c = this.car, V = this.view, mine = e.c === this.me, pos = (o) => Math.max(0, 1 - Math.abs((o.s ?? (s.cars[e.c] || c).dist) - (c?.dist || 0)) / 130); if (!c || !V) return; const vol = mine ? 1 : 0.7 * pos(k === 'pick' ? {} : e);
      if (k === 'pick') { if (mine) { A.play(e.t === 'e' ? 'pick' : 'box'); if (e.t === 'e' && c.ult >= 1 && !this.told) { this.told = 1; toast('Gücün hazır! Şimşeğe bas'); } } if (vol > 0.3) V.burst(e.s, e.d, 1.3, e.t === 'e' ? [0xffe14d, 0x57e6d8] : [0xff7a2e, 0xfff3d6], 6, 5, 0.22); }
      if (k === 'w') { A.play({ pasta: 'throw', karpuz: 'throw', tavuk: 'cluck', kopuk: 'foam', korna: 'horn', gazoz: 'boost' }[e.w], vol); if (e.t === this.me && e.w === 'tavuk') toast('Dikkat, tavuk geliyor!'); }
      if (k === 'u') { A.play('u' + e.h, Math.max(0.4, vol)); const h = G.HEROES[e.h]; toast(mine ? h.ult + '!' : `${h.name}: ${h.ult}!`); if (mine) this.told = 0; V.shake = Math.max(V.shake, mine ? 0.9 : 0.4); const o = s.cars[e.c], cl = this.roster[e.c].col; if (e.h !== 7) V.burst(o.dist, o.d, 1, [cl.main, cl.second, cl.glow], 26, 13, 0.34); }
      if (k === 'splat') { A.play('splat', pos(e)); V.burst(e.s, e.d, 1.4, e.w === 'pasta' ? [0xffffff, 0xffe3ee, 0xe0a35a] : [0xffd23f, 0xffffff], 18, 8, 0.4); }
      if (k === 'boom') { A.play('boom', pos(e)); V.burst(e.s, e.d, 0.6, e.w === 'tas' ? [0x8a8f94, 0xd9b585, 0x5d6166] : e.w === 'ates' ? [0xff6b2c, 0xffe14d, 0x553344] : [0xff3b4e, 0x2f9e4f, 0xff8a94], 26, 12, 0.6); if (pos(e) > 0.8) V.shake = Math.max(V.shake, 0.6); }
      if (k === 'hit' && mine) { A.play('hit'); V.shake = Math.max(V.shake, 0.7); toast(WHY[e.why] || { drone: 'Dronlar yapıştı!', dark: 'Işıklar söndü!', gum: 'Sakıza yapıştın!', air: 'Hortum kaptı!', spin: 'Fırıl fırıl!', slow: 'Yer sallandı!' }[e.kind] || 'Vuruldun!'); if (e.why === 'pasta') { $('#cream').style.opacity = 0.96; clearTimeout(this.cr); this.cr = setTimeout(() => $('#cream').style.opacity = 0, 1100); } if (e.why === 'su') { const w = $('#wet'); w.style.opacity = 1; clearTimeout(this.wt); this.wt = setTimeout(() => w.style.opacity = 0, 2300); } if (navigator.vibrate) try { navigator.vibrate(60); } catch {} }
      if (['bump', 'jump', 'land'].includes(k) && mine) A.play(k); if (k === 'pad' && mine) A.play('boost', 0.7); if (k === 'wall' && mine) { const n = performance.now(); if (n - (this.wl || 0) > 350) { this.wl = n; A.play('bump', 0.6); } }
      if (k === 'b' && !this.bt) { this.bt = 1; toast('Kırmızı dairelerden kaç!'); } if (k === 'bosshit') { this.bh = 1; }
      if (k === 'dead') { toast('DEMİR ÇENE YENİLDİ!', 3500); A.play('boom'); A.play('win'); V.shake = 1; for (let i = 0; i < 3; i++) V.burst(s.boss.dist, s.boss.d, 2 + i, [0xffe14d, 0xff6b2c, 0xffffff, 0x57e6ff], 40, 18, 0.7); }
      if (k === 'finish' && mine) { A.play('win'); big(''); toast(this.net ? 'Bitirdin! Arkadaşın gelsin…' : 'Bitirdin!', 3000); this.finT = 0; }
    }
    hudInit() {
      $('#slots').innerHTML = [0, 1, 2, 3].map(i => { const a = [[1.62, -1.2], [2.02, -0.42], [1.62, 0.36], [0.35, 0.62]][i]; return `<button class="slot" data-s="${i}" style="left:calc(2vw + var(--sl) + var(--k)*${a[0]});top:calc(50% + var(--k)*${a[1]})" aria-label="Silah yuvası ${i + 1}"><img alt="" hidden><small>${i + 1}</small></button>`; }).join(''); $$('#slots .slot').forEach(b => b.addEventListener('pointerdown', (e) => { e.preventDefault(); const i = +b.dataset.s; if (this.car.slots[i]) { this.car.sel = i; A.play('tap'); } }));
      $('#bossbar').hidden = !this.sim.boss; $('#ult span').textContent = G.HEROES[this.roster[this.me].hero].ult; const m = $('#map'), x = m.getContext('2d'), T = this.sim.T; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < T.N; i++) { a = Math.min(a, T.x[i]); b = Math.max(b, T.x[i]); c = Math.min(c, T.z[i]); d = Math.max(d, T.z[i]); } const k = 204 / Math.max(b - a, d - c); this.mp = (X, Z) => [120 - (X - (a + b) / 2) * k, 120 - (Z - (c + d) / 2) * k];
      const bg = this.mbg = document.createElement('canvas'); bg.width = bg.height = 240; const y = bg.getContext('2d'); y.lineJoin = 'round'; for (const [w, col] of [[17, '#0c211ccc'], [9, '#fff3d6']]) { y.beginPath(); for (let i = 0; i <= T.N; i += 4) { const p = this.mp(T.x[i % T.N], T.z[i % T.N]); i ? y.lineTo(...p) : y.moveTo(...p); } y.closePath(); y.lineWidth = w; y.strokeStyle = col; y.stroke(); } this.mx = x; big(''); $('#dark').style.opacity = $('#cream').style.opacity = 0;
    }
    hud() {
      const c = this.car, s = this.sim, set = (q, v) => { const e = $(q); if (e.textContent !== v) e.textContent = v; }; set('#pos b', c.place + '.'); const tm = Math.max(0, c.fin || s.time); set('#lap', `Tur ${G.clamp(Math.floor(c.dist / s.T.L) + 1, 1, s.laps)}/${s.laps}`); set('#clock', `${Math.floor(tm / 60)}:${String(Math.floor(tm % 60)).padStart(2, '0')}`); set('#speed b', String(Math.round(Math.abs(c.v) * 4.7)));
      const u = $('#ult'), p = Math.floor(c.ult * 100); if (p !== this.up) { this.up = p; u.style.setProperty('--p', p + '%'); u.classList.toggle('full', p >= 100); }
      const sg = c.slots.join() + c.sel; if (sg !== this.sg) { this.sg = sg; $$('#slots .slot').forEach((b, i) => { const w = c.slots[i], im = $('img', b); im.hidden = !w; if (w) im.src = img.w[w]; b.classList.toggle('sel', i === c.sel && !!w); }); const w = c.slots[c.sel], b = $('#bomb'); b.classList.toggle('no', !w); if (w) $('img', b).src = img.w[w]; }
      const dk = c.st.dark > 0 ? 1 : 0; if (dk !== this.dk) { this.dk = dk; $('#dark').style.opacity = dk; } if (s.boss) $('#bossbar b').style.width = s.boss.hp / s.boss.maxHp * 100 + '%';
      if ((this.fr = (this.fr || 0) + 1) % 3 === 0) { const x = this.mx, o = {}; x.clearRect(0, 0, 240, 240); x.drawImage(this.mbg, 0, 0); const dot = (b, col, r) => { s.T.at(b.dist, b.d, o); const [X, Y] = this.mp(o.x, o.z); x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 3; x.strokeStyle = '#0c211c'; x.stroke(); }; if (s.boss && !s.boss.dead) dot(s.boss, '#ff3b2f', 13); s.cars.forEach(q => q !== c && dot(q, hx(this.roster[q.i].col.main), 7)); dot(c, '#ffe14d', 11); }
    }
    held(k) { if (this.keys[k]) return true; for (const v of this.ptr.values()) if (v === k) return true; return false; }
    tap(k) { if (this.paused) return; if (k === 'ult') this.sim.useUlt(this.car); if (k === 'w') this.sim.useWeapon(this.car); }
    frame(dt) {
      const s = this.sim, c = this.car, N = this.net; if (this.resize) { this.resize = false; size(); } if (this.paused && !N) { gl.render(this.view.scene, this.view.cam); return; }
      const b = this.held('b'); c.inp = { l: this.held('l'), r: this.held('r'), b, f: this.held('f') || (S.auto && !b) }; if (S.auto && !b) c.inp.f = true;
      let hold = false; if (N && s.time <= -3.9 && this.hub() === N.id) { this.wait += dt; const all = this.roster.every(r => !r.pid || r.pid === N.id || !N.has(r.pid) || (this.ready || {})[r.pid]); hold = !all && this.wait < 12; } else if (N && s.time <= -3.99 && this.hub() !== N.id) { this.wait += dt; hold = this.wait < 15; }
      if (!hold) { this.acc = Math.min(this.acc + dt, 0.2); while (this.acc >= 1 / 60) { s.step(1 / 60); this.acc -= 1 / 60; } }
      const n = Math.ceil(-s.time); if (n !== this.lastCount) { this.lastCount = n; if (n <= 3 && n >= 1) { big(String(n)); A.play('count'); } if (n === 0) { big('UÇ!'); A.play('go'); setTimeout(() => $('#big').textContent === 'UÇ!' && big(''), 800); if (this.def.boss) toast('Demir Çene’nin canını silahlarla bitir!', 3000); } }
      if (N) this.sync(); this.view.update(dt, this.me); A.engine(c.v, !this.over && !this.paused); if (s.boss && !s.boss.dead && s.time > 0 && Math.floor(s.time / 6) !== this.sr) { this.sr = Math.floor(s.time / 6); A.play('siren', G.clamp(1 - Math.abs(s.boss.dist - c.dist) / 160, 0, 0.8)); }
      if (this.view.cam.aspect !== W / H) { this.view.cam.aspect = W / H; this.view.cam.updateProjectionMatrix(); } gl.render(this.view.scene, this.view.cam); if (!this.over) this.hud();
      if (!this.over) { if (!N && c.fin) { this.finT += dt; if (this.finT > 2.6) this.end(s.results()); } if (N && this.hub() === N.id) { const hs = s.cars.filter(q => s.isHuman(q.i)), f = hs.filter(q => q.fin); if (f.length) this.ft = (this.ft || 0) + dt; if (f.length === hs.length && (this.fa = (this.fa || 0) + dt) > 2.2 || this.ft > 60) { const r = s.results(); this.O = r.map(q => [q.i, Math.round(q.fin * 100) / 100, q.boss]); this.end(r); } } }
      // yavaş cihazda çözünürlüğü düşür
      if (!document.hidden) { this.stats[0] += dt; if (++this.stats[1] >= 90) { const f = this.stats[0] / 90; if (f > 1 / 42) { if (pr > 1.05) { pr = Math.max(1, pr * 0.82); this.resize = true; } else if (!noSh) { noSh = true; this.view.w.sun.castShadow = false; } else if (pr > 0.7) { pr = Math.max(0.7, pr * 0.85); this.resize = true; } else if (++slow === 3 && !low) { low = G.R.low = S.lite = true; save(); } } this.stats = [0, 0]; } }
    }
    end(res) {
      if (this.over) return; this.over = true; A.engine(0, false); hud.hidden = true; const me = res.find(r => r.i === this.me), s = this.sim, dead = s.boss && s.boss.dead, top = dead ? res.reduce((a, b) => b.boss > a.boss ? b : a) : null, pay = (r) => G.PRIZES[r.place - 1] + (dead ? 150 : 0) + (top === r ? 100 : 0); S.money += pay(me); const k = this.def.id; if (!S.best[k] || me.place < S.best[k]) S.best[k] = me.place; save(); A.play(me.place <= 3 ? 'win' : 'buy'); A.mood(0);
      const N = this.net, back = () => { this.close(); }; put('resS', `<div class="res"><div class="acts" style="margin:0"><h2>${me.place === 1 ? 'Birinci oldun!' : me.place + '. oldun!'}</h2><span class="money">${S.money}</span></div>${s.boss ? `<p>${dead ? 'Demir Çene yenildi! Herkese 150, en çok vurana 100 para daha.' : 'Demir Çene kaçtı. Gelecek sefere daha çok silah topla!'}</p>` : ''}
        ${res.map(r => { const q = this.roster[r.i]; return `<div class="row ${r.i === this.me ? 'me' : ''}"><span class="f">${r.place}.</span><img src="${img.hero[q.hero]}" alt=""><span>${esc(G.HEROES[q.hero].name)}${r.i === this.me ? ' (sen)' : q.kind === 'human' ? ' (arkadaşın)' : ''}, ${G.CARS[q.car].name}</span><span>${r.fin ? `${Math.floor(r.fin / 60)}:${(r.fin % 60).toFixed(1).padStart(4, '0')}` : 'yolda'}</span><span class="coin f">${pay(r)}</span></div>`; }).join('')}
        <div class="acts">${N ? '<span></span><button class="btn" data-a="room">Odaya dön</button>' : `<button class="btn g" data-a="home">Ana ekran</button><button class="btn y" data-a="up">Geliştir</button><button class="btn g" data-a="map">Parkurlar</button><button class="btn" data-a="again">Tekrar</button>`}</div></div>`, r => on(r, '[data-a]', b => { back(); ({ home: title, up: () => upgrade(tracks), map: tracks, again: () => solo(this.ti), room: () => { if (net) lobby(); else door('Odanın bağlantısı koptu.'); } })[b.dataset.a](); }));
    }
    close() { this.view.free(); race = null; hud.hidden = true; if (net) { delete net.data.S; delete net.data.E; delete net.data.O; net.set({ rd: null }); if (net.isHub) net.set({ R: null }); } A.engine(0, false); A.mood(0); }
  }
  // --- dokunmatik: parmak kayınca komşu tuşa geçer ---
  const ctl = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('.ctl') : null; }, paint = () => $$('#hud .ctl').forEach(b => b.classList.toggle('dn', !!race && [...race.ptr.values()].includes(b.dataset.k)));
  hud.addEventListener('pointerdown', e => { if (!race) return; A.init(); const b = ctl(e.clientX, e.clientY); if (!b) return; e.preventDefault(); const k = b.dataset.k; race.ptr.set(e.pointerId, k); race.tap(k); paint(); });
  addEventListener('pointermove', e => { if (!race || !race.ptr.has(e.pointerId)) return; const k = race.ptr.get(e.pointerId), b = ctl(e.clientX, e.clientY); if (b && 'lrfb'.includes(k) && 'lrfb'.includes(b.dataset.k) && b.dataset.k !== k) { race.ptr.set(e.pointerId, b.dataset.k); paint(); } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (race && race.ptr.delete(e.pointerId)) paint(); });
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b' };
  addEventListener('keydown', e => { if (!race || e.target.tagName === 'INPUT') return; A.init(); const k = KEYS[e.code]; if (k) { race.keys[k] = 1; e.preventDefault(); } if (e.repeat) return; if (e.code === 'Space') { e.preventDefault(); race.tap('w'); } if (e.code === 'KeyE' || e.code === 'Enter') race.tap('ult'); const n = '1234'.indexOf(e.key); if (n >= 0 && race.car.slots[n]) race.car.sel = n; if (e.code === 'Escape') pause(); });
  addEventListener('keyup', e => { const k = KEYS[e.code]; if (race && k) race.keys[k] = 0; });
  addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault()); addEventListener('blur', () => { if (race) { race.ptr.clear(); race.keys = {}; paint(); } }); document.addEventListener('touchmove', e => { if (!e.target.closest('.panel,.res')) e.preventDefault(); }, { passive: false });
  document.addEventListener('visibilitychange', () => { if (document.hidden && race && !race.net && !race.over) pause(); });
  function pause() { if (!race || race.over || race.paused) return; const r = race; r.paused = true; A.engine(0, false); pop(`<h2>${r.net ? 'Menü' : 'Mola'}</h2>${r.net ? '<p class="note">Arkadaşın yarışırken oyun durmaz.</p>' : ''}${toggles()}<div class="acts"><button class="btn g" data-x="out">Yarıştan çık</button><button class="btn" data-x="go">Devam</button></div>`, (d, x) => { d.style.zIndex = 5; wireTog(d); on(d, '[data-x]', b => { x(); r.paused = false; if (b.dataset.x === 'out' && race === r) { r.close(); title(); } }); }); }
  $('#pause').addEventListener('click', pause); ui.style.zIndex = 4;
  // --- döngü ---
  let sst = [0, 0], last = performance.now(); function loop(n) { if (!G.manual) requestAnimationFrame(loop); const dt = Math.min(0.1, (n - last) / 1000); last = n; if (race) race.frame(dt); else if (show && screen !== 'mapS') { const a = W / H; if (show.cam.aspect !== a) { show.cam.aspect = a; show.cam.updateProjectionMatrix(); } show.update(dt, a); show.render(gl); if (!document.hidden) { sst[0] += dt; if (++sst[1] >= 90) { if (sst[0] / 90 > 1 / 40) { if (show.ru.uK.value) show.ru.uK.value = 0; else if (pr > 1) { pr = Math.max(1, pr * 0.82); size(); } } sst = [0, 0]; } } } }
  G.debug = { gl, get race() { return race; }, get net() { return net; }, S, solo, get show() { return show; }, loop };
  (async () => { try { await Promise.all(['400 20px Bungee', '800 20px Rubik'].map(f => document.fonts.load(f, 'ğİşA'))); } catch {} const ld = $('#load'); ld.innerHTML = '<div><h1>Gümbür Ralli</h1><i><b></b></i><p>Oyun yükleniyor</p></div>'; try { await G.R.load(k => { $('b', ld).style.width = k * 100 + '%'; }); } catch (e) { ld.innerHTML = '<div><p>Oyun dosyaları inemedi. İnterneti kontrol et.</p><button class="btn y" onclick="location.reload()">Tekrar dene</button></div>'; throw e; } G.R.init(gl); show = new G.Show(); img.hero = G.HEROES.map((_, i) => portrait(i)); for (const k of Object.keys(G.WEAPONS)) img.w[k] = G.snap(gl, () => { const g = G.M.weapon(k); g.rotation.y = 0.6; return g; }, [0, 1.6, 5.2], [0, 0.2, 0], 30, 128, 128); title(); $('#load').hidden = true; requestAnimationFrame(loop); })();
})();
