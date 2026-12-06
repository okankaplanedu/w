#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { loadRegistry, catalog } from './core/registry.js';
import { validate } from './core/validate.js';
import { applyAndValidate } from './core/patch.js';
import { migrate } from './core/ir.js';
import { generate } from './gen/index.js';
import { fmt } from './core/errors.js';

const [, , cmd, a, b, c] = process.argv;
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const reg = loadRegistry();
const policy = read(new URL('../policy.json', import.meta.url));
const report = (errs) => errs.forEach((e) => console.error('  ' + fmt(e)));

if (cmd === 'catalog') console.log(catalog(reg));
else if (cmd === 'validate') {
  const r = validate(migrate(read(a)), reg, policy);
  if (r.ok) console.log('OK · yetenekler:', r.used.join(', ') || '-'); else { report(r.errors); process.exit(1); }
} else if (cmd === 'patch') { // bridge patch proje.json yama.json [cikti.json]
  const r = applyAndValidate(migrate(read(a)), read(b), reg, policy);
  if (!r.ok) { console.error('Yama REDDEDİLDİ (proje değişmedi):'); report(r.errors); process.exit(1); }
  fs.writeFileSync(c || a, JSON.stringify(r.project, null, 2)); console.log('Yama uygulandı →', c || a);
} else if (cmd === 'build') { // bridge build proje.json cikti_dizini
  const p = migrate(read(a)), r = validate(p, reg, policy);
  if (!r.ok) { report(r.errors); process.exit(1); }
  const files = generate(p, reg, r.used);
  for (const [f, t] of Object.entries(files)) { const o = path.join(b, f); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, t); }
  console.log(`${Object.keys(files).length} dosya yazıldı → ${b}`);
  console.log('SIRADA (henüz otomatik değil): flutter pub get && flutter analyze  ← "analyze kapısı" yol haritasında');
} else console.log('Kullanım: bridge <catalog | validate f.json | patch proje.json yama.json [out] | build f.json outDir>');
