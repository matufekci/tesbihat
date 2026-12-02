# Arayüz, erişilebilirlik ve güvenlik kontrol notları

Bu notlar kapsamlı güvenlik denetimi, WCAG sertifikası veya cihaz testi değildir.

## Bu değişiklikte

- Ortak temel tema değişkenleri `src/styles/tokens.css` içindedir. Ana ekrandaki son kısa ekran medya kuralları birleştirilmiştir; diğer katmanlı CSS kuralları hâlâ kademeli olarak sadeleştirilmelidir.
- Kısa yatay ekranlarda hızlı panel ve ana eylem üst üste gelmek yerine sayfayla kayar. Üst ve yatay güvenli alan CSS değişkenleri dikkate alınır; Android cihazdaki gerçek inset davranışı henüz doğrulanmamıştır.
- Ayar anahtarlarının gerçek tıklama alanı 52 × 48 CSS pikselidir. Diğer tüm kontroller için 48 dp ve tüm temalar için WCAG kontrast uygunluğu henüz kanıtlanmamıştır.
- Rızık Duası penceresinde klavye odağı pencereye alınır, Tab ile içeride kalır ve kapatılınca açan kontrole döner. Testler gerçek TalkBack doğrulamasının yerini tutmaz.
- `FileProvider` dış depolamanın tamamı yerine uygulamanın dış `Pictures/` klasörünü kapsamaktadır. Capacitor 6 WebChromeClient fotoğraf seçicide `getExternalFilesDir(DIRECTORY_PICTURES)` kullandığından sağlayıcı kaldırılmadı; mevcut cache yolu da Capacitor uyumluluğu için korundu. Bu uygulamada dosya seçme akışı bulunmadı. Cihazda sağlayıcı/fotoğraf seçici davranışı ayrıca sınanmalıdır.

## İncelenen sınırlar ve açık noktalar

- Manifestte yedekleme kapalı (`allowBackup=false`), cleartext trafik kapalı, alarm alıcısı ve FileProvider dışa kapalıdır. Sistem olay alıcısı yeniden başlatma/saat/alarm izni olayları için dışa açıktır; işlevi bozmamak adına değiştirilmedi. Android sürümlerinde sahte açık intent ve korumalı sistem yayınları ayrıca cihaz testine ihtiyaç duyar; bu not tek başına bir istismar kanıtı değildir.
- Coğrafi koordinatlar çevrimiçi vakit sorgusunda AlAdhan'a gönderilir; çevrimdışı seçenekte bu vakit isteği yapılmaz. `src/lib/store.js` ayar ve ilerleme verilerini doğrulayıp cihazda saklar. Kaynak aramasında uygulama kodunda koordinatları konsola yazdıran bir çağrı bulunmadı.
- Kaynak aramasında React `dangerouslySetInnerHTML`, `innerHTML`, `eval` ve `window.open` kullanımı bulunmadı. Bu, üçüncü taraf bağımlılıkları veya Android WebView için tam XSS denetimi değildir.
- CSP değerlendirilmiştir ancak bu aşamada uygulanmamıştır: başlangıç HTML'inde inline stil, Capacitor yerel köprü/WebView, servis çalışanı, veri SVG'leri ve çevrimiçi AlAdhan isteği birlikte test edilmeden kısıtlayıcı politika eklemek açılışı veya çevrimdışı çalışmayı bozabilir. Üretim ve Android'de ayrı CSP testleri yapılmalıdır.
- `npm audit --omit=dev` bu kontrol sırasında sıfır bilinen üretim bağımlılığı açığı bildirdi; gelecekte açık çıkmayacağı ya da uygulamanın tümüyle güvenli olduğu anlamına gelmez.
- Status/navigation bar renklerinin temaya göre güncellenmesi, Android 13 izin akışı, Android 15 edge-to-edge, sistem yazı büyütme, TalkBack, gerçek titreşim/Doze ve çok sayıda cihazda kontrast ayrı cihaz testleri gerektirir. APK debug amaçlıdır.

## Android 15+ ve sonraki çalışmalar için hazırlık

- Mevcut `compileSdkVersion` ve `targetSdkVersion` 34'tür; target 35+ yükseltilmiş veya cihazda edge-to-edge uyumluluğu doğrulanmış değildir. Üst/yatay CSS safe-area ve kısa ekran kaydırması mevcut olsa da WebView/Android inset'lerinin çift uygulanıp uygulanmadığı, gestural ve üç tuşlu gezinme ile gerçekten sınanmalıdır.
- SDK yükseltmesi öncesi aynı imzalı eski sürümden güncelleme, çentikli cihazda ana ekran, ayarlar, sayaç, modallar, büyük yazı ve alt/üst sistem çubukları kaydedilmelidir. API 35+ target geçişi bağımlılık uyumluluğu ve fiziksel cihaz regresyonuyla ayrı ele alınmalıdır.
- Altı seçenek için temel `--cream` ve `--cream-dim` renkleri `--bg-1` üzerinde, Sistem'in açık ve koyu çözümlemeleri dahil otomatik test edilir. Bu token testi yarı saydam kartlar, gradientler, metin olmayan kontroller ve tüm gerçek ekranlar için WCAG uygunluğu kanıtlamaz.
- İsteğe bağlı dosya yedeklemesi henüz uygulanmamıştır: açık kullanıcı seçimi, sürümlü şema, dosya boyutu ve tüm alanların doğrulanması, önizleme, bozuk/yabancı dosya reddi, mevcut veriler üzerine yazmadan önce onay ve yarım kalan aktarımda kurtarma gerektirir. Konum içerebileceği için gizlilik uyarısı gerekir.
- Servis çalışanı değişikliğinde bekleyen güncelleme, açık aktif oturum, birden çok sekme, eski varlıkların silinmesi ve çevrimdışı dönüş birlikte sınanmalıdır; bu aşamada otomatik zorunlu yenileme eklenmedi.
