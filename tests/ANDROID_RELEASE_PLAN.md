# Android release ve güvenli yükseltme planı

Bu belge araştırma ve kontrol planıdır; imza anahtarı oluşturulduğu, imzalı release APK üretildiği veya gerçek cihazda yükseltme sınandığı anlamına gelmez. Uygulama kimliği `com.matufekci.tesbihat` korunmalıdır. Mevcut iş akışı GitHub runner'ında debug APK oluşturur ve kalıcı debug keystore yapılandırması içermez; farklı koşul veya runner'lardaki debug derlemelerin aynı sertifikayla imzalandığı varsayılmamalıdır.

## Temel risk

Android, aynı uygulama kimliğiyle üzerine kurulumda imza sertifikası uyumluluğunu ve sürüm kodunu denetler. Farklı imzalı release, mevcut debug uygulamasının üzerine normal güncelleme olarak kurulamaz. Uygulamanın `allowBackup=false` ayarı vardır; kaldırma veya uygulama verilerini temizleme yerel ayarları, günlük ilerlemeyi ve açık oturumu silebilir. Önceki yüklemelerin gerçek sertifikaları incelenmedikçe uyumluluk hakkında iddiada bulunulamaz. Kaynak: https://developer.android.com/google/play/app-updates ve https://developer.android.com/studio/publish/app-signing

## İmzalama öncesi

1. Kullanıcıya kayıplar ve depolama sınırları anlatılmalı; cihazda kurulu APK silinmemeli.
2. Önce kullanıcı mevcut uygulamadaki gerek duyduğu bilgileri kaydetmeli. Güvenilir dışa/içe aktarma henüz geliştirilmemiştir; elle alınan ekran görüntüleri tüm veriyi geri yükleyemez.
3. Kullanıcının denetiminde güvenli, uzun ömürlü release anahtarı ve kurtarma planı belirlenmeli. Keystore, parola, özel anahtar Git deposuna, artifact'a veya sohbet ekranına konulmamalıdır. Kullanıcıdan sohbette sır istenmemelidir.
4. Üretim imzası tek bir ortamda güvenli şekilde yapılandırılmalı; private key erişimi en az yetkiyle sınırlandırılmalıdır. APK'nın imzalı olup olmadığı `apksigner verify --verbose --print-certs <apk>` ile kontrol edilebilir; yalnız sertifika SHA-256 parmak izi paylaşılabilir.
5. Uygulama kimliği ve artan `versionCode`, `versionName` ile yayımlanan kaynak commit'i kayıt altına alınmalı. İmza doğrulamasıyla birlikte derleme dosyası SHA-256 hesaplanmalıdır.

## Cihaz yükseltme matrisi

- Ayrı bir test cihazında, önce kurulu APK ile adayın sertifika SHA-256 parmak izleri karşılaştırılır. Sadece aynı/Android tarafından uyumlu kabul edilen imzalar için yerinde yükseltme beklenir.
- Aynı imzalı sürümle üstüne kurulum yapıldıktan sonra tema, dil, konum, bildirim izinleri, günlük sayaç ve aktif oturum sınanır.
- İmza uyuşmazlığı durumunda Android'in ret mesajı kaydedilir; veri kaybına yol açabilecek kaldırma kullanıcının açık ve bilgilendirilmiş izni olmadan yapılmaz.
- Release imzalı APK'da açılış, çevrimdışı çalışma, titreşim, bildirimler ve TalkBack ayrıca doğrulanır.

## İzlenecek iş

İsteğe bağlı şeması sürümlendirilmiş, boyut ve alan doğrulamalı yerel yedekleme tasarımı ayrıca ele alınabilir. Konum ve kişisel tercihler yedekte bulunacağından açık kullanıcı işlemi, önizleme ve geri yükleme onayı gerekir. Uygulama davranışını değiştirmeden önce format, güvenlik ve regresyon testleri tamamlanmalıdır.
