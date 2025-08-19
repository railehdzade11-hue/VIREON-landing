VIREON Landing Page - README

Dosya Yapısı:
VIREON-landing/
│
├─ index.html       → Ana sayfa, çok dilli destekli
├─ style.css        → Stil dosyası, 4K görseller ve responsive tasarım
├─ logo.png         → Logo görseli
├─ hero-bg-4k.jpg   → Arka plan görseli
└─ README.txt       → Bu dosya, deploy ve kullanım notları

Özellikler:
- Çok dilli destek: EN, TR, ZH, ES, HI, AR, FR, RU, PT, JA
- Tarayıcı diline göre otomatik içerik gösterimi
- Hero bölümü, Hakkımızda bölümü, YouTube yönlendirme butonu
- AI Chat placeholder hazır (gelecekte OpenAI API entegrasyonu ile aktif edilebilir)
- Responsive tasarım ve 4K görsel destekli

Deploy Notları (Vercel):
1. https://vercel.com/signup adresinden ücretsiz hesap oluştur
2. Vercel dashboard’a giriş yap
3. "New Project" → "Import Git Repository" veya "Upload" ile VIREON-landing klasörünü seç
4. Deploy ayarlarını kontrol et (otomatik olarak index.html ana sayfa olarak algılanır)
5. "Deploy" tuşuna bas → siten yayına girer
6. Deploy sonrası link: https://vireon.vercel.app (veya Vercel’in verdiği subdomain)
7. Görselleri başka klasöre taşır veya isim değiştirirsen, style.css’deki url() yolunu güncelle

AI Chat Entegrasyonu (opsiyonel):
- Gelecekte OpenAI API veya başka bir chatbot entegrasyonu eklemek için 
  #chat-widget bölümünü kullanabilirsiniz.
- Placeholder input ve buton şimdilik devre dışı (disabled)

Notlar:
- Tüm görseller ve kodlar telifsizdir, ücretsiz kullanım için uygundur.
- 4K arka plan görseli hero-bg-4k.jpg dosyasında mevcuttur.
- Dosya ve klasör isimlerini değiştirmemeye özen gösterin.