import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadRegistry } from '../src/core/registry.js';
import { validate } from '../src/core/validate.js';
import { applyAndValidate } from '../src/core/patch.js';
import { generate } from '../src/gen/index.js';

const reg = loadRegistry(), rd = (f) => JSON.parse(fs.readFileSync(new URL('../examples/' + f, import.meta.url)));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('✓', name); };

t('altın örnekler geçerli', () => {
  for (const f of ['golden/counter.json', 'golden/habit.json']) { const r = validate(rd(f), reg); assert.ok(r.ok, f + JSON.stringify(r.errors)); }
});
t('kullanılan yetenekler izlenir', () => {
  assert.deepEqual(validate(rd('golden/habit.json'), reg).used.sort(), ['haptic', 'notify', 'storage']);
});
t('olumsuz örnekler beklenen kodu verir', () => {
  const exp = { 'undefined_var': 'E202', 'missing_ondenied': 'E404', 'type_mismatch': 'E305' };
  for (const [f, code] of Object.entries(exp)) { const r = validate(rd(`bad/${f}.json`), reg); assert.ok(r.errors.some((e) => e.code === code), f + ' → ' + JSON.stringify(r.errors)); }
});
t('yazım hatası için öneri verir', () => {
  const e = validate(rd('bad/undefined_var.json'), reg).errors.find((x) => x.code === 'E202');
  assert.match(e.hint, /skor/);
});
t('yama atomik: hata varsa proje değişmez', () => {
  const p = rd('golden/counter.json'), before = JSON.stringify(p);
  const r = applyAndValidate(p, [{ op: 'replace', path: '/vars/0/default', value: 5 }, { op: 'add', path: '/rules/0/do/-', value: { action: 'yok.eylem' } }], reg, {});
  assert.equal(r.ok, false); assert.equal(JSON.stringify(r.project), before); assert.equal(JSON.stringify(p), before);
});
t('geçerli yama uygulanır', () => {
  const r = applyAndValidate(rd('golden/counter.json'), [{ op: 'replace', path: '/vars/0/default', value: 5 }], reg, {});
  assert.ok(r.ok); assert.equal(r.project.vars[0].default, 5);
});
t('Türkçe kimlik reddedilir', () => {
  const p = rd('golden/counter.json'); p.vars[0].id = 'şarkı';
  assert.ok(validate(p, reg).errors.some((e) => e.code === 'E103'));
});
t('politika yetenek yasaklar', () => {
  assert.ok(validate(rd('golden/habit.json'), reg, { forbidCapabilities: ['notify'] }).errors.some((e) => e.code === 'E501'));
});
t('Dart üretimi: onDenied, izin ve bağımlılık', () => {
  const p = rd('golden/habit.json'), r = validate(p, reg), f = generate(p, reg, r.used);
  assert.match(f['lib/app_state.dart'], /if \(!await NotifyBridge\.schedule\('07:00'/);
  assert.match(f['lib/app_state.dart'], /HapticBridge\.light\(\)/);
  assert.match(f['snippets/AndroidManifest.permissions.xml'], /POST_NOTIFICATIONS/);
  assert.match(f['pubspec.yaml'], /shared_preferences/);
  assert.ok(f['lib/bridges/haptic.dart'] && f['lib/bridges/notify.dart']);
});
t('Dart üretimi deterministik', () => {
  const p = rd('golden/habit.json'), u = validate(p, reg).used;
  assert.deepEqual(generate(p, reg, u), generate(structuredClone(p), reg, u));
});
t('C++ → FFI köprüsü', () => {
  const p = rd('golden/counter.json'); p.native = [{ id: 'mix', ret: 'int', params: [{ name: 'x', type: 'int' }, { name: 'k', type: 'double' }] }];
  const r = validate(p, reg); assert.ok(r.ok, JSON.stringify(r.errors));
  const f = generate(p, reg, r.used);
  assert.match(f['native_cpp/bridge.h'], /int32_t mix\(int32_t x, double k\);/);
  assert.match(f['lib/native_bridge.dart'], /lookupFunction<Int32 Function\(Int32, Double\), int Function\(int, double\)>\('mix'\)/);
});
console.log(`\n${n} test geçti`);
