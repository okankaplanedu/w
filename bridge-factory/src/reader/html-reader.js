// İSKELET (henüz yok): HTML -> IR okuyucu.
// Plan: gizli iframe'de çiz -> getComputedStyle + getBoundingClientRect oku -> IR ağacı üret.
// JS: acorn ile AST -> yalnızca desteklenen alt küme -> rules[]; "@cpp" işaretli saf fonksiyonlar -> native[].
// Desteklenmeyen her şey (canvas, eval, innerHTML...) çeviri yerine UYUMLULUK RAPORUNA yazılır.
export function readHtml(/* htmlString */) {
  throw new Error('NOT_IMPLEMENTED: html-reader henüz yazılmadı (yol haritası adım 5)');
}
