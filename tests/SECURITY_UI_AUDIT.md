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
