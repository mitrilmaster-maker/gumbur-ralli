# Gümbür Ralli

Tablet tarayıcısında dokunmatik oynanan, kahramanlı 3D yarış oyunu. three.js ve WebGL ile yapıldı, derleme adımı yoktur.

**Oyna:** https://mitrilmaster-maker.github.io/gumbur-ralli/

## Dosyalar

| Dosya | İçinde ne var |
| --- | --- |
| `js/data.js` | Kahramanlar, araçlar, silahlar, renkler, parkurlar, fiyatlar. Ad ve renk değiştirmek için burası yeterli. |
| `js/track.js` | Parkurun yolu ve toplanacakların yerleri |
| `js/sim.js` | Yarış motoru: sürüş, silahlar, özel güçler, bilgisayar sürücüler, patron |
| `js/models.js` | Kahraman, araç ve patron modelleri (hepsi kodla kurulur) |
| `js/view.js`, `js/show.js` | Yarış ve seçim ekranlarının görüntüsü |
| `js/net.js` | Online oda (WebRTC, eşleştirme için PeerJS'in ortak sunucusu) |
| `js/audio.js` | Kodla üretilen müzik ve sesler |
| `js/main.js` | Ekranlar, dokunmatik kontroller, kayıt |
| `lib/` | three.js, PeerJS ve yazı tipleri |

## Bilgisayarda çalıştırma

`python3 -m http.server` yazıp `http://localhost:8000` adresini aç. Klavye: oklar, boşluk (silah), E (güç), 1-4 (yuva).

## Gizlilik

Oyun hesap istemez, isim göndermez, yazışma ve reklam içermez. Para ve geliştirmeler yalnızca oynanan cihazda saklanır.
