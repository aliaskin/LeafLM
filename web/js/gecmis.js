// Son bakılan bitkiler. Yalnız bu cihazda, localStorage içinde durur.
const AD = "leaflm-gecmis", EN = 24;
let liste = []; try { liste = JSON.parse(localStorage.getItem(AD)) || []; } catch { /* özel pencere */ }
const yaz = () => { try { localStorage.setItem(AD, JSON.stringify(liste)); } catch { liste.splice(EN / 2); try { localStorage.setItem(AD, JSON.stringify(liste)); } catch { /* yer yok, yalnız bu oturumda kalır */ } } };
export const hepsi = () => liste;
export function ekle(s, kaynak) {
  const { v, ...g } = s, son = liste[0], simdi = Date.now();
  if (kaynak === "kamera" && son?.kaynak === "kamera" && son.g.anahtar === g.anahtar && simdi - son.t < 6e5) liste.shift(); // aynı bitkiye bakmaya devam
  liste.unshift({ id: simdi + "-" + Math.random().toString(36).slice(2, 6), t: simdi, kaynak, g }); liste = liste.slice(0, EN); yaz();
}
export function sil(id) { liste = id ? liste.filter(x => x.id !== id) : []; yaz(); }
