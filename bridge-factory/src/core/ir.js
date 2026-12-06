// IR sürümü ve göç (migration) zinciri. Şema değişince CURRENT_VERSION artar,
// MIGRATIONS[eskiSürüm] eski belgeyi bir üst sürüme dönüştürür.
export const CURRENT_VERSION = 1;
export const MIGRATIONS = {}; // örn. { 1: (doc) => ({ ...doc, schemaVersion: 2 }) }
export function migrate(doc) {
  let d = structuredClone(doc);
  while (d.schemaVersion < CURRENT_VERSION) {
    const m = MIGRATIONS[d.schemaVersion];
    if (!m) throw new Error(`v${d.schemaVersion} için göç yok`);
    d = m(d);
  }
  return d;
}
