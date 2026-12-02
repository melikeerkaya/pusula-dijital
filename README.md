# Pusula Dijital

Web tasarım yapan hayali bir firmanın tanıtım sitesi. ASP.NET Core MVC ile hazırlanmış bir **portföy projesidir**; markalar, fiyatlar ve iletişim bilgileri örnektir.

**Canlı demo (yalnızca ön yüz): https://pusula-dijital-demo.vercel.app**
Demo, `demo/` klasöründeki statik sürümdür; Vercel'de yayınlanır. İletişim formu mesaj kaydetmez, üyelik yoktur. Veritabanı ve üyelik tam sürümde (aşağıdaki "Çalıştırma" adımlarıyla) çalışır.

## Neler var?

- 3D ve animasyonlu ana sayfa (Three.js ile arka plan, açılış vitrini ve proje sahneleri)
- İletişim formu: jQuery ve Ajax ile sayfa yenilenmeden gönderilir, MSSQL'e kaydedilir
- Üyelik: ASP.NET Core Identity ile kayıt ve giriş
- Telefon, tablet ve bilgisayar için duyarlı (responsive) tasarım

## Kullanılan teknolojiler

| Alan | Teknoloji |
|---|---|
| Sunucu | C#, ASP.NET Core MVC (.NET 10), Razor |
| Veritabanı | MSSQL (LocalDB), Entity Framework Core (Code First, migration) |
| Üyelik | ASP.NET Core Identity |
| Ön yüz | HTML, CSS, JavaScript, jQuery, Ajax |
| 3D | Three.js (WebGL), GLSL |

## Çalıştırma

Gerekenler: [.NET 10 SDK](https://dotnet.microsoft.com/download) ve SQL Server LocalDB (Visual Studio'nun "ASP.NET ve web geliştirme" iş yüküyle gelir).

```powershell
git clone <bu-deponun-adresi>
cd <klasor-adi>
dotnet tool install --global dotnet-ef
dotnet ef database update
dotnet run --launch-profile http
```

Ardından tarayıcıda `http://localhost:5100` adresini aç. Visual Studio'da açıp **F5** ile de çalıştırabilirsin; veritabanını oluşturmak için Paket Yöneticisi Konsolu'nda `Update-Database` yaz.

3D sahneler Three.js'i internetten (jsDelivr) yüklediği için bağlantı gerekir.

## Klasör yapısı

```text
Controllers/   İstekleri karşılayan C# sınıfları (HomeController: ana sayfa ve MesajGonder)
Models/        Veri kalıpları (Mesaj: iletişim formundan gelen kayıt)
Data/          ApplicationDbContext ve migration dosyaları
Views/         Razor sayfaları (Views/Home/Index.cshtml ana sayfa)
wwwroot/css/   pusula.css
wwwroot/js/    dunya.js (arka plan ve vitrin), sahneler.js (proje sahneleri), iletisim.js (jQuery ve Ajax)
demo/          Vercel'de yayınlanan statik ön yüz demosu (sunucu ve veritabanı yok)
```

## İletişim formu nasıl çalışır?

```text
Form (Index.cshtml)
  → iletisim.js: jQuery ile alanları toplar, Ajax ile POST eder
  → HomeController.MesajGonder: Mesaj.cs kurallarını denetler (ModelState)
  → ApplicationDbContext: Mesajlar tablosuna kaydeder
  → JSON cevap: "Mesajınız alındı" ekranda görünür
```

Gönderim `[ValidateAntiForgeryToken]` ile korunur ve yalnızca `AdSoyad`, `Eposta`, `Icerik` alanları kabul edilir (`[Bind]`).

## Geliştirme notu

Bu proje öğrenme amacıyla yapay zekâ (Claude) yardımıyla geliştirildi.

- **Yapay zekâ ile hazırlanan:** ana sayfanın tasarımı (HTML, CSS), 3D sahneler (`dunya.js`, `sahneler.js`), iletişim formunun controller metodu ve `iletisim.js`.
- **Benim yaptığım:** Visual Studio ve LocalDB kurulumu, projenin Identity ile oluşturulması, veritabanının kurulması, `Mesaj` modeli, `DbContext`'e tablonun eklenmesi, migration ile `Mesajlar` tablosunun oluşturulması ve controller'a veritabanı bağlantısının verilmesi.

## Yapılabilecekler

- Yönetici girişi ve gelen mesajların listelendiği panel
- Paketler ve abonelik kaydı
- Birim testleri
