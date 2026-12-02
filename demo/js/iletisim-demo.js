// Demo sürüm: form sunucuya gitmez, yalnızca ekranda bir cevap gösterir.
// Tam sürümde (ASP.NET Core) mesajlar iletisim.js ile gönderilir ve MSSQL'e kaydedilir.
(function () {
    var form = document.getElementById('form');
    var sonuc = document.getElementById('sonuc');

    sonuc.textContent = 'Demo sürüm: mesajlar kaydedilmez.';

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        sonuc.textContent = 'Bu demo sürümde mesaj kaydedilmez. Tam sürümde mesajlar MSSQL veritabanına yazılır.';
        form.reset();
    });
})();
