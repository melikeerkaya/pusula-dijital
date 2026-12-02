using Microsoft.AspNetCore.Mvc;
using Pusuladijital.Models;
using System.Diagnostics;
using Pusuladijital.Data;

namespace Pusuladijital.Controllers
{
    public class HomeController(ApplicationDbContext context) : Controller
    {
        public IActionResult Index()
        {
            return View();
        }

        public IActionResult Privacy()
        {
            return View();
        }

        // Ana sayfadaki iletişim formu Ajax ile buraya gönderilir (sayfa yenilenmez).
        [HttpPost]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> MesajGonder([Bind("AdSoyad,Eposta,Icerik")] Mesaj mesaj)
        {
            // Mesaj.cs içindeki [Required], [StringLength], [EmailAddress] kuralları burada kontrol edilir.
            if (!ModelState.IsValid)
            {
                return BadRequest(new { mesaj = "Lütfen alanları doğru doldurun." });
            }

            // Add yalnızca listeye ekler, asıl INSERT komutunu SaveChangesAsync çalıştırır.
            context.Mesajlar.Add(mesaj);
            await context.SaveChangesAsync();

            return Ok(new { mesaj = "Mesajınız alındı, teşekkürler." });
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
    }
}
