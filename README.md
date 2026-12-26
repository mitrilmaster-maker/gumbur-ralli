# Gümbür Ralli

Tablet tarayıcısında dokunmatik oynanan, kahramanlı 3D yarış oyunu. three.js ve WebGL ile yapıldı, derleme adımı yoktur.

**Oyna:** https://mitrilmaster-maker.github.io/gumbur-ralli/

## Dosyalar

| Dosya | İçinde ne var |
| --- | --- |
| `js/data.js` | Kahramanlar, araçlar, silahlar, renkler, parkurlar, fiyatlar. Ad ve renk değiştirmek için burası yeterli. |
| `js/track.js` | Parkurun yolu ve toplanacakların yerleri |
| `js/sim.js` | Yarış motoru: sürüş, silahlar, özel güçler, bilgisayar sürücüler, patron |
| `js/real.js` | Gerçekçi görüntü altyapısı: dokular, ışık haritaları, iskeletli kahraman gövdeleri, kostüm malzemesi |
| `js/models.js` | Kostüm parçaları, araçlar ve patron (kodla kurulur) |
| `js/fx.js` | Duman, ışık, şok dalgası, hortum gibi efektler |
| `js/view.js`, `js/show.js` | Yarış ve seçim ekranlarının görüntüsü |
| `js/net.js` | Online oda (WebRTC, eşleştirme için PeerJS'in ortak sunucusu) |
| `js/audio.js` | Kodla üretilen müzik ve sesler |
| `js/main.js` | Ekranlar, dokunmatik kontroller, kayıt |
| `assets/` | Kahraman gövdeleri, dokular, gökyüzü ve parkur resimleri |
| `araclar/` | `assets/` içindeki dosyaları üreten Python betikleri (oyunun çalışması için gerekmez) |
| `icons/`, `manifest.webmanifest` | Ana ekran simgesi (`araclar/simge.py` ile üretilir) |
| `lib/` | three.js, PeerJS ve yazı tipleri |

## Bilgisayarda çalıştırma

`python3 -m http.server` yazıp `http://localhost:8000` adresini aç. Klavye: oklar, boşluk (silah), E (güç), 1-4 (yuva).

## Gizlilik

Oyun hesap istemez, isim göndermez, yazışma ve reklam içermez. Para ve geliştirmeler yalnızca oynanan cihazda saklanır.

## Görsel kaynaklar

- Kahraman gövdeleri ve yüz dokusu: MakeHuman temel gövdesi ve hedefleri (CC0), oyuna özel biçimlendirildi ve boyandı.
- Zemin, kaya, ağaç kabuğu dokuları ve gökyüzü ışık haritaları: Poly Haven ve ambientCG (CC0).
- Kahramanlar, araçlar ve parkurlar bu oyun için tasarlandı; mevcut bir çizgi roman, film veya oyuncak markasından alınmadı.

## Hız

Tablet yavaş kalırsa oyun önce çözünürlüğü düşürür, sonra gölgeleri kapatır. Ayarlar içindeki "Hızlı görüntü" düğmesi en hafif görüntüyü açar.
