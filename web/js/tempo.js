// Canlı kamerada modelin ne sıklıkla çalışacağını ayarlar: ararken hızlı, bulunca seyrek, görüntü aynıysa hiç.
// Saf mantık: tarayıcı da testler de aynı dosyayı kullanır.
export const AYAR = {
  ararkenAra: 0.5,   // ararken: her bakıştan sonra, bakış süresinin yarısı kadar dinlen
  bulunca: 3,        // bulunca: bakış süresinin 3 katı dinlen (işlemci en çok dörtte bir meşgul)
  enAz: 60, bulunduEnAz: 400, enCok: 2000, // ms
  ayni: 6,           // iki küçük resmin ortalama farkı (0-255) bunun altındaysa görüntü değişmemiştir
  enUzunAtlama: 4000, // görüntü hiç değişmese de bu kadar ms'de bir yeniden bak
};

/** 224x224 RGBA kareden 14x14 parlaklık özeti */
export function izCikar(px, boy = 224, n = 14) {
  const iz = new Float32Array(n * n), h = boy / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let t = 0; for (let j = 2; j < h; j += 4) for (let i = 2; i < h; i += 4) { const k = ((y * h + j) * boy + x * h + i) * 4; t += px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11; }
    iz[y * n + x] = t / Math.ceil((h - 2) / 4) ** 2;
  }
  return iz;
}
export const fark = (a, b) => { let t = 0; for (let i = 0; i < a.length; i++) t += Math.abs(a[i] - b[i]); return t / a.length; };

export class Tempo {
  constructor(ayar = AYAR) { this.a = ayar; this.sifirla(); }
  sifirla() { this.iz = null; this.sonBakis = -Infinity; this.ms = 0; }
  /** Bu kareye bakmaya değer mi? bulundu: ekranda bir ad var */
  bak(px, bulundu, simdi) {
    const iz = izCikar(px);
    if (bulundu && this.iz && simdi - this.sonBakis < this.a.enUzunAtlama && fark(iz, this.iz) < this.a.ayni) return false;
    this.iz = iz; this.sonBakis = simdi; return true;
  }
  /** Modelin son süresini yumuşatarak tut */
  olc(ms) { this.ms = this.ms ? this.ms * 0.7 + ms * 0.3 : ms; }
  /** Bir sonraki kareye kadar beklenecek süre */
  bekle(bulundu) {
    const { ararkenAra, bulunca, enAz, bulunduEnAz, enCok } = this.a;
    return Math.min(enCok, bulundu ? Math.max(bulunduEnAz, this.ms * bulunca) : Math.max(enAz, this.ms * ararkenAra));
  }
}
