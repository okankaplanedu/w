// RFC 6902 alt kümesi (add/remove/replace) — atomik: ya hepsi uygulanır ya hiçbiri.
import { err } from './errors.js';
import { validate } from './validate.js';
const unesc = (s) => s.replace(/~1/g, '/').replace(/~0/g, '~');
const parse = (p) => {
  if (typeof p !== 'string' || (p !== '' && p[0] !== '/')) throw err('E001', String(p), 'Geçersiz JSON işaretçisi');
  return p === '' ? [] : p.slice(1).split('/').map(unesc);
};
function walk(doc, keys, path) {
  let cur = doc;
  for (const k of keys) {
    if (cur === null || typeof cur !== 'object' || !(k in cur)) throw err('E002', path, 'Yol bulunamadı');
    cur = cur[k];
  }
  return cur;
}
export function applyPatch(doc, ops) {
  const d = structuredClone(doc);
  if (!Array.isArray(ops)) throw err('E004', '', 'Yama bir dizi olmalı');
  ops.forEach((op, i) => {
    const keys = parse(op.path), last = keys.pop();
    if (last === undefined) throw err('E003', op.path, 'Kök değiştirilemez');
    const parent = walk(d, keys, op.path);
    if (op.op === 'add') {
      if (Array.isArray(parent)) {
        const idx = last === '-' ? parent.length : Number(last);
        if (!Number.isInteger(idx) || idx < 0 || idx > parent.length) throw err('E002', op.path, 'Dizi indeksi geçersiz');
        parent.splice(idx, 0, op.value);
      } else parent[last] = op.value;
    } else if (op.op === 'remove' || op.op === 'replace') {
      if (parent === null || typeof parent !== 'object' || !(last in parent)) throw err('E002', op.path, 'Yol bulunamadı');
      if (op.op === 'replace') parent[last] = op.value;
      else if (Array.isArray(parent)) parent.splice(Number(last), 1); else delete parent[last];
    } else throw err('E004', `/${i}/op`, `Desteklenmeyen işlem '${op.op}' (add|remove|replace)`);
  });
  return d;
}
export function applyAndValidate(doc, ops, reg, policy) {
  try {
    const next = applyPatch(doc, ops), r = validate(next, reg, policy);
    return r.ok ? { ok: true, project: next, errors: [] } : { ok: false, project: doc, errors: r.errors };
  } catch (e) { if (e && e.code) return { ok: false, project: doc, errors: [e] }; throw e; }
}
