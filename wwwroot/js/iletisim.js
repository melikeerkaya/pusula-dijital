// İletişim formunu jQuery ve Ajax ile sunucuya gönderir (sayfa yenilenmez).
$(function () {
    $('#form').on('submit', function (e) {
        // Tarayıcının formu kendi yöntemiyle göndermesini (sayfa yenilemesini) engelle.
        e.preventDefault();

        var $sonuc = $('#sonuc');
        var $dugme = $(this).find('button[type="submit"]');

        $dugme.prop('disabled', true);
        $sonuc.text('Gönderiliyor...');

        $.ajax({
            url: this.action,              // /Home/MesajGonder
            type: 'POST',
            data: $(this).serialize()      // kutulardaki değerler + güvenlik anahtarı
        })
            .done(function (cevap) {
                // Sunucu 200 döndü: cevap = { mesaj: "..." }
                $sonuc.text(cevap.mesaj);
                $('#form')[0].reset();
            })
            .fail(function (xhr) {
                // Sunucu 400 veya başka bir hata döndü.
                var cevap = xhr.responseJSON;
                $sonuc.text(cevap && cevap.mesaj ? cevap.mesaj : 'Bir hata oluştu, lütfen tekrar deneyin.');
            })
            .always(function () {
                $dugme.prop('disabled', false);
            });
    });
});
