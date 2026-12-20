# Ruhi Tesbihat — Namaz Sonrası Zikir

Beş vaktin ardından okunan zikir, salavât, dua ve sureler için sayaçlı, anlık rehber. Web/PWA; Android'de ana ekrana eklenebilir, Capacitor + GitHub Actions ile APK üretilebilir.

## İndir / Canlı Site

- 🌐 **Canlı site:** https://matufekci.github.io/tesbihat/
- 📱 **Android derlemeleri:** https://github.com/matufekci/tesbihat/actions/workflows/apk.yml
  - Debug APK; fiziksel cihaz testi ve sürümler arası kalıcı imza henüz doğrulanmadı.

## Özellikler

- 🕌 İsteğe bağlı olarak içinde bulunulan vakit otomatik seçilir; okumaya kullanıcı başlar
- 📖 Sırayla ilerleyen adımlar; sayaçlar anlık sayar; vakte özel katman + kapanış
- 🔤 Sureler tam metin olarak, harekeler ve vakıf (durak) işaretleriyle birlikte gösterilir (Fâtiha, Yâsîn, Haşr 59:20–24, Nuh, Nebe, Vâkıa, Mülk, Bakara 2:285–286)
- 🔎 A−/A+ düğmeleriyle metin boyu; kısa sureler ve dualar için altta katlanabilir Türkçe anlam (Diyanet İşleri meal)
- 🔤 Arapça metin + okunuş (yerel yazılar)
- 📍 Vakitler: yaklaşık çevrimdışı astronomik hesap (anında) + internet varsa AlAdhan deneysel Diyanet yöntemiyle güncelleme; yerel yetkili takvimle karşılaştırın
- 🔔 Vakit başına açılıp kapatılabilen ve gecikmesi seçilebilen hatırlatmalar; sağlık ekranı (web: sekme açıkken; Android: yerel alarm, teslimat garanti değildir)
- 🔐 Yalnız çevrimdışı vakit hesabı seçeneği ve konum/saat dilimi uyarısı; çevrimiçi hesap seçili koordinatları AlAdhan’a gönderir. GPS yalnız istenirse alınır. Yeni kurulumda çevrimiçi hesap varsayılan açıktır; mevcut tercihler korunur ve kapatılabilir.
- 🌙 Koyu / açık / AMOLED / gül kurusu temalar · PWA kurulabilir · Android APK hazır

## Geliştirme

```bash
npm install
npm run dev       # http://localhost:5173
npm run lint      # statik kontrol
npm test          # birim ve veri testleri
npx playwright install --with-deps chromium
npm run test:e2e  # tarayıcı regresyon testleri
npm run build     # dist/ üretir
npm run preview   # üretim önizlemesi (0.0.0.0:4173)
```

Yayın öncesi sınırlamalar ve cihaz kontrolü için [yayına hazırlık notlarına](tests/RELEASE_READINESS.md) bakın.

## Android (APK)

`.github/workflows/apk.yml` **debug APK** derleyip "Actions" sekmesinde artifact sunar.
En güncel derleme bağlantısı yukarıdaki Actions sayfasındadır.
Yerelde (Android SDK'lı makine): `npm run build && npx cap sync android && cd android && ./gradlew assembleDebug`

## Künye

Kur’ân ayetlerinin Arapça yazımı, Diyanet’in Word dosyasından Unicode aktarımıyla alınmıştır; kaynak ve doğrulama sınırları için [ayet kaynağı notlarına](tests/QURAN_SOURCES.md) bakın. Türkçe meal değiştirilmemiştir; Diyanet İşleri Başkanlığı’na atıfla Tanzil.net üzerinden derlenmiştir. Dua metinleri ayrı kaynaklardan gelir.

Fâtiha, Bakara 285–286, Yâsîn, Vâkıa, Haşr 20–24, Mülk, Nûh ve Nebe Latin okunuşları kullanıcı tarafından paylaşılmıştır. Önceki okunuşlar için Namaz Zamanı kullanım izni ve kaynak geçmişi [kaynak notlarında](tests/QURAN_SOURCES.md) açıklanmıştır. Kur’an bölümlerindeki Latin okunuşlar `q` (ق) ve `k` (ك) ayrımını gösterecek şekilde uyarlanmıştır; dua ve zikir metinlerinde bu dönüşüm yapılmamıştır. Latin yazı Arapça telaffuzun yerini tutmaz ve aktarımın uzman telaffuz denetimi yapılmamıştır. Kaynaktaki olası yazım sorunları ve doğrulama sınırları için [kaynak notlarına](tests/QURAN_SOURCES.md) bakın.

### APK imzası ve güncelleme uyumluluğu

GitHub Actions kalıcı debug imzası için varsayılan olarak `RUHI_DEBUG_KEYSTORE_BASE64`, `RUHI_DEBUG_KEYSTORE_PASSWORD`, `RUHI_DEBUG_KEY_ALIAS`, `RUHI_DEBUG_KEY_PASSWORD` ve `RUHI_DEBUG_CERT_SHA256` depo secret'larını ister. Sertifika SHA-256 parmak izi (gizli anahtar değil) beklenen imzayla karşılaştırılır; bilgi eksikse veya uyuşmuyorsa APK yayınlanmaz. Gizli anahtarı depoya veya konuşmaya koymayın; güvenli bir yedeğini ayrı tutun. İmzalı APK, yalnızca aynı uygulama kimliği ve sertifikayla imzalanmış kurulumun üzerine yüklenebilir.

Bu yapılandırma **secret'lar eklenene kadar etkin değildir**. Manuel iş akışında kalıcı imza açıkça kapatılırsa sadece `unstable` adlı, yükseltme uyumluluğu garanti edilmeyen geçici debug APK'sı üretilir. Bu yol, gerçek anahtar yerine silinen tek kullanımlık bir anahtarla imza kodunu da sınar. Bu düzen release imzası veya mağaza yayını değildir; eski, farklı imzalı debug APK'nın kaldırılması gerekebilir ve kaldırma uygulama verilerini siler.

Kurulum (depo yöneticisi tarafından, kendi güvenilir bilgisayarında):

1. Daha önce dağıtılmış ve üzerine güncelleme yapılması gereken bir APK varsa **onun imza anahtarını** kullanın. Anahtar yoksa veya bilinmiyorsa, yeni anahtarla eski uygulamanın üzerine kurulum yapılamaz. Anahtarı ve parolaları kaybederseniz aynı imzayla güncelleme yapamazsınız.
2. Yeni bir anahtar kullanmaya karar verdiyseniz JDK `keytool` ile örneğin `keytool -genkeypair -v -keystore ruhi.keystore -alias ruhi -keyalg RSA -keysize 4096 -validity 10000` çalıştırın; güçlü, benzersiz parolalar belirleyin. Keystore ve parolaların güvenli çevrimdışı yedeklerini alın. Bunları repoya, artifact'a veya sohbete yüklemeyin.
3. `keytool -list -v -keystore ruhi.keystore -alias ruhi` çıktısındaki SHA-256 sertifika parmak izini bağımsız, güvenli bir yerde kaydedin. Keystore'u tek satır Base64'e çevirin (ör. `base64 < ruhi.keystore | tr -d '\n'`; çıktıyı paylaşmayın).
4. GitHub deposunda Settings → Secrets and variables → Actions → New repository secret üzerinden yukarıdaki beş secret'ı sırasıyla Base64 keystore, keystore parolası, alias, anahtar parolası ve beklenen SHA-256 parmak izi olarak girin. Bunları yalnız güvenilir depo yöneticileri değiştirebilmelidir. `main` dalını ve workflow dosyalarını koruyun; yazma yetkisi olan kişiler workflow değiştirerek secret'ları açığa çıkarabilir.
5. `main` üzerindeki Android APK iş akışını varsayılan kalıcı imzayla çalıştırın, başarılı çıktıda sertifika parmak izini kayıtlı bağımsız değerle karşılaştırın. Aynı anahtarla sonraki sürümde `versionCode` artırılıp gerçek cihazda üzerine kurulum test edilmelidir. Kalıcı secret'lar yalnız `main` derlemesinde kullanılır.

### Tema ve uygulama simgesi

Android uygulamasında tema seçimi hemen uygulanır; uygulama görünürken yeniden başlatılmasını önlemek için launcher simgesi uygulamadan ayrıldıktan sonra güncellenir. Sistem teması için simge açık/koyu sistem kaynaklarını kullanır; bazı launcher'lar simgeleri önbelleğe aldığı için değişiklik gecikmeli görünebilir. Mevcut uygulama kimliği, hatırlatmalar ve veriler değiştirilmez. Eski sabitlenmiş kısayolların davranışı launcher'a bağlıdır; gerekirse uygulama listesinden simgeyi yeniden ana ekrana ekleyin. Web'de uygulama içi simge ve sekme simgesi değişir; tarayıcının yüklediği PWA ana ekran simgesinin anında değişmesi garanti edilemez.
