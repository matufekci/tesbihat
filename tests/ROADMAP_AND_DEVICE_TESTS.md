# Ruhi Tesbihat — aşamalı geliştirme ve cihaz testi planı

Bu plan kullanıcı isteğiyle önceki önerileri korumak için hazırlanmıştır. Hiçbir madde yapılmadan yapılmış sayılmaz; ibadet metinleri, sayaç davranışı, kayıtlar ve vakit hesapları değişiklik öncesi ayrı etki analizi ve regresyon testleri gerektirir.

## İş bölümü

### Kod ve araştırma tarafı
1. Önce mevcut dört salavat satırının Latin okunuşunu ve Türkçe anlamını satır satır açmak; Arapça metni ve adım sırasını korumak. Otomatik içerik ve arayüz testi yapmak. Diğer dillerin mevcut anlamları değişmez.
2. Cihaz test protokolünü hazırlamak, kullanıcıdan gelen sonuçları değerlendirmek ve yeniden üretilebilen sorunları en küçük davranış koruyan düzeltmeyle çözmek.
3. Debug/release imza uyumluluğunu ve veri kaybı riskini araştırmak; anahtar oluşturmayı veya release dağıtımını kullanıcı açıkça istemeden başlatmamak.
4. Vakit doğrulama örneklerini ve kaynak/hesap uyarılarını incelemek; resmî doğruluk iddiasında bulunmamak; yeni referansların tarih, yer ve saat dilimini kaydetmek.
5. Klavye erişilebilirliği, kontrol boyutu ve altı temada ölçülebilir kontrast testleri; gerçek TalkBack doğrulamasını cihaz sonuçlarına bırakmak.
6. Android 15+ inset ve SDK yükseltme hazırlığı; bildirim, titreşim ve okuma düzeni korunarak gerçek cihazda doğrulamak.
7. Gizlilik ve veri açıklamaları, isteğe bağlı yedek tasarımı ve güvenli içe aktarma etki analizi; onay ve test olmadan veri işleyişini değiştirmemek.
8. Çevrimdışı güncelleme, güvenlik/CSP ve performans ölçümleri; kademeli CSS bakımı ve testler.
9. Dinî metinlerin kaynak/lisans envanterini ve uzman incelemesi için şüphe listesini sürdürmek; otomatik karşılaştırma uzman onayı değildir.

### Kullanıcı veya kullanıcının görevlendireceği kişiler
- Fiziksel Android cihaz(lar)da aşağıdaki senaryoları uygulayıp sonuçları ve ekran görüntülerini paylaşmak. Cihazda özel konum veya kişisel bilgiler görünüyorsa paylaşmadan önce kapatmak.
- Dinî metinlerin hareke, durak, telaffuz ve anlamları için yetkin okuyucu/uzman kontrolünü organize etmek; içerik değişikliklerini onaylamak.
- Release istenirse uzun ömürlü imza anahtarının güvenli mülkiyeti ve saklanmasına karar vermek. Parola veya özel anahtar sohbet ya da Git deposuyla paylaşılmamalıdır.
- Çevrimiçi hizmet ve metinlerin kullanım izinlerini gerektiğinde yetki sahipleriyle netleştirmek.

## Cihaz testleri — güvenli başlangıç

**Uyarı:** Uygulamayı kaldırmak veya uygulama verilerini temizlemek yerel ayarları ve ilerlemeyi silebilir. Test için mevcut kurulumun üzerine farklı imzalı APK yüklemeyi, kaldırmayı, veri temizlemeyi veya yeni anahtar oluşturmayı bu aşamada istemiyoruz. Zorla durdurma/yeniden başlatma yalnız kullanıcı uygun görürse denenir. Her cihazda Android sürümü, cihaz modeli, uygulama sürümü, test zamanı ve sonucu kaydedin.

### A. Titreşim ve sayaç
- [ ] Ayarlar > Ses ve Titreşim: titreşim açıkken bir sayaçta normal ve son üç basış hissediliyor mu? Cihazın sistem titreşimi ve sessiz modu not edilsin.
- [ ] Titreşim kapatıldığında basışlar sessiz ve titreşimsiz mi? Sayı doğru artıyor mu?
- [ ] Uygulamayı arka plana alıp geri dönün; adım ve sayaç korunuyor mu?

### B. Bildirimler
- [ ] Bildirim iznini ve uygulama içi hatırlatmayı etkinleştirin; ayarlarda gösterilen sonraki vakit ve gecikme not edilsin. Belirlenen zamanda uygulama açık/arka planda iken bildirimin gerçek teslim zamanı kaydedilsin.
- [ ] İzin reddedilirse uygulama kullanılır durumda mı ve durum anlaşılıyor mu? Bildirim kanalının sistem ayarları kontrol edilsin.
- [ ] Android 14+ cihazda kesin alarm izni kapalıyken uygun açıklama görülüyor mu? Gecikme olabilir; anlık test tam zamanlı arka plan teslimini kanıtlamaz.
- [ ] İsteğe bağlı: cihazı yeniden başlatınca ve saat dilimini değiştirince planlama kontrolü. Gerçek zaman ve cihaz pil kısıtlamaları not edilsin.

### C. Görünüm ve erişilebilirlik
- [ ] Altı temada ana ekran, ayarlar, tesbihat ve adım listesi okunuyor mu? Koyu gül kurusunda sistem çubuklarıyla metin/ikonlar görünüyor mu?
- [ ] Büyük sistem yazısı, uygulama içi A+/A−, dikey/yatay, ekran kesikleri ve üç tuşlu/hareketle gezinme ile içerik veya kontroller kesiliyor mu?
- [ ] TalkBack ile sayaç, adım listesi, Rızık Duası açma/kapama, anahtarlar ve geri dönüş sırasını deneyin. Hızlı sayaç duyurularının anlaşılabilirliğini not edin.

### D. Kurulum ve güncelleme — ayrı izinle
- [ ] Önce mevcut APK'nın sertifikası, yeni APK'nın sertifikası ve uygulama kimliği karşılaştırılsın; mevcut verilerin korunması için güvenli geçiş planı hazırlansın.
- [ ] Aynı imzalı sürüm üzerinden güncellemede ayarlar, günlük ilerleme ve açık oturum korunuyor mu? İmza uyumsuzluğunda kaldırma/veri kaybı olabileceği özellikle açıklansın.

## Sonuç kaydı

Cihaz / Android sürümü / uygulama sürümü / tarih-saat / test maddesi / beklenen / gerçekleşen / tekrar sıklığı / izin ve pil durumu / varsa ekran görüntüsü. Gerçek test yapılana kadar tüm kutular açık kalır.
