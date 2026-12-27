// Oyun verileri: kahramanlar, araçlar, silahlar, parkurlar, geliştirmeler.
globalThis.G = globalThis.G || {};
G.HEROES = [
  { id: 'daghan', name: 'DAĞHAN', role: 'Dev gücü', plate: 'DAĞ 01', main: 0x8573bd, second: 0xf4f7ff, glow: 0x6ff2df, dark: 0x3b3166,
    bio: 'Sırtında çam ağacı büyüyen, karlı tepeli dağ devi.', ult: 'DEPREM', ultText: 'Yere vurur, çevredeki rakipler zıplayıp yavaşlar.' },
  { id: 'civata', name: 'CIVATA', role: 'Zırhlı mucit', plate: 'CVT 42', main: 0x15a096, second: 0xe39a45, glow: 0xfff0b0, dark: 0x0b4a4d,
    bio: 'Dalgıç başlıklı, kurmalı zırhını kendi yapan mucit.', ult: 'DRONLAR', ultText: 'Üç küçük dron rakiplere yapışıp motorlarını kısar.' },
  { id: 'sakiz', name: 'SAKIZ', role: 'Çevik tuzakçı', plate: 'SKZ 77', main: 0xff6fae, second: 0x9af5d6, glow: 0xffd0e6, dark: 0x8e2a62,
    bio: 'Yay gibi zıplar, her yere sakız yapıştırır.', ult: 'DEV SAKIZ', ultText: 'Rakipleri yapıştırır, arkasına sakızdan yol kapatır.' },
  { id: 'poyraz', name: 'POYRAZ', role: 'Uçan kahraman', plate: 'PYZ 34', main: 0xffc42b, second: 0xffffff, glow: 0x7be4ff, dark: 0xa85a0a,
    bio: 'Uçurtma kanatlarıyla rüzgârın üstünde kayar.', ult: 'HORTUM', ultText: 'Hortum rakipleri havaya kaldırır, Poyraz üstlerinden uçar.' },
  { id: 'atesbocegi', name: 'ATEŞBÖCEĞİ', role: 'Gece aletçisi', plate: 'ATŞ 09', main: 0x3a3990, second: 0xffb52e, glow: 0xffe066, dark: 0x1b1a4d,
    bio: 'Karanlıkta parlar, cebinden alet eksik olmaz.', ult: 'KARARTMA', ultText: 'Işıkları söndürür, rakipler önünü göremeyip yavaşlar.' },
  { id: 'hircin', name: 'HIRÇIN', role: 'Vahşi dövüşçü', plate: 'HRÇ 06', main: 0xcf4a2c, second: 0xffe9cc, glow: 0xffa36b, dark: 0x4a1d18,
    bio: 'Halka kuyruklu kızıl panda. Küçük ama çok hırçın.', ult: 'KÜKREME', ultText: 'Kükreyince rakipler savrulur, kendisi hızlanır.' },
  { id: 'hamza', name: 'HAMZA', role: 'Kaya bilekli', plate: 'HMZ 07', main: 0x68727b, second: 0x9a8562, glow: 0xffb52e, dark: 0x55702c,
    bio: 'Taştan ve kayadan kaslı bir dev. Damarlarında altın parlar.', ult: 'TAŞ YAĞMURU', ultText: 'Çevresine koca taşlar fırlatır, çarpan rakip fırıl fırıl döner.' },
  { id: 'aliosman', name: 'ALİ OSMAN', role: 'Su ustası', plate: 'ALO 08', main: 0x1c9fdc, second: 0xf2fbff, glow: 0x9af4ff, dark: 0x0b3f78,
    bio: 'Baştan ayağa akan su. Belindeki dalgada balıklar yüzer.', ult: 'SU BASKINI', ultText: 'Her yere su saçar, rakiplerin direksiyonu kayar.' },
];
// hız, ivme, dönüş: 1 = ortalama. kütle çarpışmada, sağlamlık etkilerin süresinde işe yarar.
G.CARS = [
  { id: 'kuyruklu', name: 'KUYRUKLU', text: 'Alçak burun, dev kanat', speed: 1.03, accel: 1.0, turn: 1.0, mass: 1.0, tough: 1.0 },
  { id: 'cekirge', name: 'ÇEKİRGE', text: 'Yüksek teker, çevik gövde', speed: 0.98, accel: 1.12, turn: 1.18, mass: 0.8, tough: 0.95 },
  { id: 'fuze', name: 'FÜZE', text: 'Upuzun, jet motorlu', speed: 1.07, accel: 0.88, turn: 0.86, mass: 0.95, tough: 0.95 },
  { id: 'topac', name: 'TOPAÇ', text: 'Yuvarlak ve seri', speed: 0.99, accel: 1.2, turn: 1.08, mass: 0.85, tough: 1.0 },
  { id: 'boynuz', name: 'BOYNUZ', text: 'Kızgın suratlı, toplu', speed: 1.02, accel: 0.95, turn: 0.95, mass: 1.3, tough: 1.15 },
  { id: 'paletli', name: 'PALETLİ', text: 'Tank! Ağır ama zor durur', speed: 0.98, accel: 0.94, turn: 0.92, mass: 2.0, tough: 1.5 },
];
G.WEAPONS = {
  pasta: { name: 'Pasta Topu', color: '#ffd9ec', dmg: 9 },
  karpuz: { name: 'Karpuz Bomba', color: '#ff5a5f', dmg: 14 },
  tavuk: { name: 'Lastik Tavuk', color: '#ffd23f', dmg: 13 },
  kopuk: { name: 'Köpük', color: '#bdf0ff', dmg: 5 },
  korna: { name: 'Dev Korna', color: '#ff9f43', dmg: 9 },
  gazoz: { name: 'Gazoz Turbo', color: '#7ee081', dmg: 0 },
};
G.UPGRADES = {
  car: [
    { id: 'motor', name: 'Motor', text: 'Daha yüksek hız' },
    { id: 'teker', name: 'Tekerlek', text: 'Daha iyi dönüş ve kalkış' },
    { id: 'zirh', name: 'Zırh', text: 'Daha çabuk toparlanma' },
  ],
  hero: [
    { id: 'guc', name: 'Özel güç', text: 'Güç rakipleri daha uzun etkiler' },
    { id: 'sarj', name: 'Şarj', text: 'Güç daha çabuk dolar' },
  ],
};
G.UP_MAX = 5;
G.upCost = (lvl) => 150 + lvl * 150;
G.PRIZES = [350, 280, 230, 190, 160, 130];
G.TRACKS = [
  { id: 'cam', name: 'ÇAM VADİSİ', text: 'Sisli orman, toprak yol', laps: 2, seed: 11, theme: 'forest',
    pts: [[0,0,0],[0,120,0],[30,220,3],[120,270,6],[210,230,9],[230,140,8],[300,70,5],[390,90,3],[450,20,4],[405,-80,7],[290,-110,9],[210,-60,6],[130,-90,3],[90,-180,1],[20,-160,0],[-5,-80,0]],
    ramps: [[0.30, -4], [0.72, 4]], pads: [[0.12, 5], [0.45, -5], [0.62, 0], [0.9, 4]] },
  { id: 'peri', name: 'PERİBACASI KANYONU', text: 'Gün batımı ve balonlar', laps: 2, seed: 23, theme: 'canyon',
    pts: [[0,0,4],[0,110,4],[-55,200,6],[-30,300,12],[70,335,16],[150,265,14],[150,165,9],[220,100,6],[320,140,8],[405,90,10],[385,-20,8],[285,-55,5],[230,-140,3],[130,-190,2],[30,-130,3]],
    ramps: [[0.22, 4], [0.52, -3], [0.84, 0]], pads: [[0.08, -5], [0.36, 5], [0.66, -4], [0.93, 3]] },
  { id: 'ates', name: 'ATEŞ DAĞI', text: 'Son parkur: DEMİR ÇENE seni bekliyor', laps: 2, seed: 37, theme: 'volcano', boss: true,
    pts: [[0,0,2],[0,130,2],[60,230,6],[170,255,10],[230,175,13],[205,85,12],[265,20,9],[360,50,8],[440,-10,10],[410,-115,13],[310,-140,10],[250,-225,6],[140,-255,3],[60,-180,2],[10,-95,2]],
    ramps: [[0.28, 0], [0.7, -4]], pads: [[0.1, 4], [0.4, -4], [0.58, 4], [0.88, -3]] },
];
G.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
G.lerp = (a, b, t) => a + (b - a) * t;
G.rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Boya seçenekleri: 0 kahramanın kendi rengi, diğerleri herkes için ortak.
G.PALS = [null, [0x18b6b0, 0xff8a73, 0xfff1a8], [0x7d4fd1, 0xd8f25a, 0xe9b8ff], [0xff7a1f, 0xfff0d6, 0xffe14d], [0xff5f9e, 0x23306b, 0xffd0e6], [0xf2f2ee, 0x2a2c38, 0x57e6ff], [0x2f3242, 0x57e6ff, 0x57e6ff], [0x7fdcb0, 0x7a4632, 0xffffff]];
G.colors = (hero, pal) => { const h = G.HEROES[hero], p = G.PALS[pal]; if (!p) return { main: h.main, second: h.second, glow: h.glow, dark: h.dark }; const d = (c) => (((c >> 16 & 255) * 0.4 | 0) << 16) | (((c >> 8 & 255) * 0.4 | 0) << 8) | ((c & 255) * 0.45 | 0); return { main: p[0], second: p[1], glow: p[2], dark: d(p[0]) }; };
G.hex = (c) => '#' + c.toString(16).padStart(6, '0');
