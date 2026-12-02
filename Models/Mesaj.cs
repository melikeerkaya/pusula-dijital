using System.ComponentModel.DataAnnotations;

namespace Pusuladijital.Models
{
    public class Mesaj
    {
        public int Id { get; set; }
        [Required]
        [StringLength(100)]
        public string AdSoyad { get; set; } = "";

        [Required]
        [StringLength(150)]
        [EmailAddress]
        public string Eposta { get; set; } = "";
        [Required]
        [StringLength(2000)]
        public string Icerik { get; set; } = "";


        public DateTime Tarih { get; set; } = DateTime.Now;
        public bool Okundu { get; set; }
    }
}
