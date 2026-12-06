// 5 katman: L1 şema (E1xx) · L2 referans (E2xx) · L3 tip (E3xx) · L4 yetenek (E4xx) · L5 politika (E5xx)
import { err, nearest } from './errors.js';
import { CURRENT_VERSION } from './ir.js';
import { TYPES, NATIVE_TYPES, WIDGETS, CORE_EVENTS, CORE_ACTIONS, OPS } from './vocab.js';

const ID = /^[a-z][A-Za-z0-9_]*$/;
const TOP = ['schemaVersion', 'app', 'vars', 'screens', 'rules', 'native'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const hintOf = (k, list) => { const n = nearest(k, list); return n ? `'${n}' mi demek istediniz?` : undefined; };

function shape(o, path, req, opt, add) {
  if (!isObj(o)) { add('E110', path, 'Nesne olmalı'); return false; }
  let ok = true;
  for (const k of req) if (!has(o, k)) { add('E112', `${path}/${k}`, `Eksik alan '${k}'`); ok = false; }
  for (const k of Object.keys(o)) if (!req.includes(k) && !opt.includes(k)) { add('E113', `${path}/${k}`, `Bilinmeyen alan '${k}'`, hintOf(k, [...req, ...opt])); ok = false; }
  return ok;
}
function list(a, path, fn, add) {
  if (!Array.isArray(a)) { add('E110', path, 'Dizi olmalı'); return; }
  a.forEach((x, i) => fn(x, `${path}/${i}`));
}

function l1(p, add) {
  if (!isObj(p)) { add('E100', '', 'Proje bir nesne olmalı'); return; }
  if (p.schemaVersion !== CURRENT_VERSION) add('E100', '/schemaVersion', `schemaVersion ${CURRENT_VERSION} olmalı`);
  for (const k of Object.keys(p)) if (!TOP.includes(k)) add('E101', '/' + k, 'Bilinmeyen üst alan', hintOf(k, TOP));
  if (shape(p.app, '/app', ['name', 'id'], ['platforms'], add)) {
    if (typeof p.app.name !== 'string') add('E102', '/app/name', 'name metin olmalı');
    if (!ID.test(String(p.app.id))) add('E103', '/app/id', 'id küçük harfle başlayan ASCII kimlik olmalı (a-z, 0-9, _)');
  }
  list(p.vars, '/vars', (v, vp) => {
    if (!shape(v, vp, ['id', 'type', 'default'], ['persist'], add)) return;
    if (!ID.test(v.id)) add('E103', vp + '/id', 'Kimlik ASCII olmalı');
    if (!TYPES.includes(v.type)) { add('E104', vp + '/type', `Tür ${TYPES.join('|')} olmalı`); return; }
    const okDef = v.type === 'int' ? Number.isInteger(v.default) : v.type === 'string' ? typeof v.default === 'string' : typeof v.default === 'boolean';
    if (!okDef) add('E105', vp + '/default', `Varsayılan değer '${v.type}' türünde olmalı`);
  }, add);
  list(p.screens, '/screens', (s, sp) => {
    if (!shape(s, sp, ['id', 'title', 'body'], [], add)) return;
    if (!ID.test(s.id)) add('E103', sp + '/id', 'Kimlik ASCII olmalı');
    list(s.body, sp + '/body', (w, wp) => {
      if (!isObj(w) || !has(WIDGETS, w.type)) { add('E111', wp + '/type', `Bilinmeyen bileşen '${w && w.type}'`, hintOf(w && w.type, Object.keys(WIDGETS))); return; }
      shape(w, wp, ['type', ...WIDGETS[w.type].req], WIDGETS[w.type].opt, add);
    }, add);
  }, add);
  if (Array.isArray(p.screens) && p.screens.length === 0) add('E110', '/screens', 'En az bir ekran gerekli');
  list(p.rules, '/rules', (r, rp) => {
    if (!shape(r, rp, ['on', 'do'], ['if'], add)) return;
    shape(r.on, rp + '/on', ['event'], ['target'], add);
  }, add);
  if (p.native !== undefined) list(p.native, '/native', (f, fp) => {
    if (!shape(f, fp, ['id', 'ret', 'params'], [], add)) return;
    if (!ID.test(f.id)) add('E103', fp + '/id', 'Kimlik ASCII olmalı');
    if (!NATIVE_TYPES.includes(f.ret)) add('E115', fp + '/ret', `Tür ${NATIVE_TYPES.join('|')} olmalı`);
    list(f.params, fp + '/params', (x, xp) => {
      if (!shape(x, xp, ['name', 'type'], [], add)) return;
      if (!ID.test(x.name)) add('E103', xp + '/name', 'Ad ASCII olmalı');
      if (!NATIVE_TYPES.includes(x.type)) add('E115', xp + '/type', `Tür ${NATIVE_TYPES.join('|')} olmalı`);
    }, add);
  }, add);
}

// ifade: referans (E2xx) + tip (E3xx) birlikte
function typeOf(e, path, c) {
  if (typeof e === 'number') { if (!Number.isInteger(e)) { c.add('E301', path, 'Ondalık sayı desteklenmiyor (int kullanın)'); return null; } return 'int'; }
  if (typeof e === 'string') return 'string';
  if (typeof e === 'boolean') return 'bool';
  if (!isObj(e)) { c.add('E114', path, 'İfade: sayı, metin, bool, {var} veya {op,args} olmalı'); return null; }
  if (has(e, 'var')) { const v = c.vars.get(e.var); if (!v) { c.undef(e.var, path + '/var'); return null; } return v.type; }
  if (has(OPS, e.op)) {
    if (!Array.isArray(e.args) || e.args.length !== OPS[e.op]) { c.add('E114', path + '/args', `'${e.op}' ${OPS[e.op]} argüman alır`); return null; }
    const ts = e.args.map((a, i) => typeOf(a, `${path}/args/${i}`, c));
    if (ts.includes(null)) return 'bool';
    if (['lt', 'lte', 'gt', 'gte'].includes(e.op) && !ts.every((t) => t === 'int')) c.add('E302', path, `'${e.op}' yalnızca int ile kullanılır`);
    else if (['eq', 'neq'].includes(e.op) && ts[0] !== ts[1]) c.add('E303', path, `'${e.op}' aynı türleri karşılaştırır (${ts[0]} ≠ ${ts[1]})`);
    else if (['and', 'or', 'not'].includes(e.op) && !ts.every((t) => t === 'bool')) c.add('E304', path, `'${e.op}' bool ister`);
    return 'bool';
  }
  c.add('E114', path, 'Geçersiz ifade', e.op ? hintOf(e.op, Object.keys(OPS)) : undefined);
  return null;
}

function checkParam(val, t, path, c) {
  if (t === 'expr') return typeOf(val, path, c);
  if (t === 'var') { if (typeof val !== 'string' || !c.vars.has(val)) c.undef(val, path); return null; }
  if (t === 'screen') { if (!c.screens.has(val)) c.add('E204', path, `Tanımsız ekran '${val}'`, hintOf(val, [...c.screens])); return null; }
  if (t === 'string' && typeof val !== 'string') c.add('E307', path, 'Metin olmalı');
  if (t === 'int' && !Number.isInteger(val)) c.add('E307', path, 'Tam sayı olmalı');
  if (t === 'time' && !(typeof val === 'string' && TIME.test(val))) c.add('E307', path, 'Saat "SS:DD" biçiminde olmalı');
  return null;
}

function checkActions(acts, path, c) {
  if (!Array.isArray(acts) || !acts.length) { c.add('E114', path, 'Eylem listesi boş olamaz'); return; }
  acts.forEach((a, i) => {
    const ap = `${path}/${i}`;
    if (!isObj(a) || typeof a.action !== 'string') { c.add('E114', ap, '{ "action": "..." } olmalı'); return; }
    const cap = c.reg.actions[a.action], spec = CORE_ACTIONS[a.action] || cap;
    if (!spec) { c.add('E401', ap + '/action', `Bilinmeyen eylem '${a.action}'`, hintOf(a.action, [...Object.keys(CORE_ACTIONS), ...Object.keys(c.reg.actions)])); return; }
    if (cap) c.used.add(cap.cap);
    const params = spec.params || {}, allowed = new Set([...Object.keys(params), 'action', 'onDenied']);
    for (const k of Object.keys(a)) if (!allowed.has(k)) c.add('E402', `${ap}/${k}`, `'${a.action}' için bilinmeyen alan '${k}'`, hintOf(k, [...allowed]));
    const types = {};
    for (const [k, t] of Object.entries(params)) {
      if (!has(a, k)) { c.add('E402', `${ap}/${k}`, `Eksik parametre '${k}'`); continue; }
      types[k] = checkParam(a[k], t, `${ap}/${k}`, c);
    }
    const v = c.vars.get(a.var);
    if (a.action === 'var.add' && v) {
      if (v.type !== 'int') c.add('E305', ap + '/var', `var.add yalnızca int değişkene uygulanır ('${a.var}' ${v.type})`);
      else if (types.value && types.value !== 'int') c.add('E306', ap + '/value', 'Eklenecek değer int olmalı');
    }
    if (a.action === 'var.set' && v && types.value && types.value !== v.type) c.add('E306', ap + '/value', `'${a.var}' ${v.type} türünde, değer ${types.value}`);
    if (spec.requiresOnDenied) {
      if (!Array.isArray(a.onDenied)) c.add('E404', ap, `'${a.action}' izin gerektirir: onDenied zorunlu`, 'örn. "onDenied": [{ "action": "ui.toast", "text": "İzin kapalı" }]');
      else checkActions(a.onDenied, ap + '/onDenied', c);
    } else if (has(a, 'onDenied')) c.add('E402', ap + '/onDenied', 'Bu eylem onDenied almaz');
  });
}

export function validate(p, reg, policy = {}) {
  const errors = [], add = (...a) => errors.push(err(...a)), used = new Set();
  l1(p, add);
  if (errors.length) return { ok: false, errors, used: [] };

  const c = { reg, used, add, vars: new Map(), screens: new Set(), widgets: new Map() };
  c.undef = (n, path) => add('E202', path, `Tanımsız değişken '${n}'`, hintOf(n, [...c.vars.keys()]));
  p.vars.forEach((v, i) => {
    if (c.vars.has(v.id)) add('E201', `/vars/${i}/id`, `Yinelenen kimlik '${v.id}'`);
    c.vars.set(v.id, v);
    if (v.persist && reg.caps.storage) used.add('storage');
  });
  p.screens.forEach((s, i) => {
    if (c.screens.has(s.id)) add('E201', `/screens/${i}/id`, `Yinelenen ekran '${s.id}'`);
    c.screens.add(s.id);
    s.body.forEach((w, j) => {
      if (!w.id) return;
      if (c.widgets.has(w.id)) add('E201', `/screens/${i}/body/${j}/id`, `Yinelenen bileşen kimliği '${w.id}'`);
      c.widgets.set(w.id, w.type);
    });
  });
  p.screens.forEach((s, i) => s.body.forEach((w, j) => {
    const wp = `/screens/${i}/body/${j}`;
    if (w.type === 'text') for (const m of String(w.value).matchAll(/\{([a-z][A-Za-z0-9_]*)\}/g)) if (!c.vars.has(m[1])) c.undef(m[1], wp + '/value');
    if (w.type === 'field' || w.type === 'slider') {
      const v = c.vars.get(w.var);
      if (!v) c.undef(w.var, wp + '/var');
      else if (w.type === 'slider' && v.type !== 'int') add('E305', wp + '/var', 'slider int değişken ister');
    }
    if (w.type === 'slider' && !(Number.isInteger(w.min) && Number.isInteger(w.max) && w.min < w.max)) add('E307', wp, 'min < max olan tam sayılar olmalı');
  }));

  p.rules.forEach((r, i) => {
    const rp = `/rules/${i}`, ev = CORE_EVENTS[r.on.event] || reg.events[r.on.event];
    if (!ev) add('E403', rp + '/on/event', `Bilinmeyen olay '${r.on.event}'`, hintOf(r.on.event, [...Object.keys(CORE_EVENTS), ...Object.keys(reg.events)]));
    else {
      if (reg.events[r.on.event]) used.add(reg.events[r.on.event].cap);
      if (ev.target === 'widget') {
        const wt = c.widgets.get(r.on.target);
        if (!wt) add('E203', rp + '/on/target', `Tanımsız bileşen '${r.on.target}'`, hintOf(r.on.target, [...c.widgets.keys()]));
        else if (ev.widget && wt !== ev.widget) add('E203', rp + '/on/target', `'${r.on.event}' bir ${ev.widget} bekler, '${r.on.target}' ${wt}`);
      } else if (ev.target === 'string' && typeof r.on.target !== 'string') add('E203', rp + '/on/target', 'target metin olmalı');
      else if (!ev.target && has(r.on, 'target')) add('E203', rp + '/on/target', 'Bu olay target almaz');
    }
    if (has(r, 'if')) { const t = typeOf(r.if, rp + '/if', c); if (t && t !== 'bool') add('E308', rp + '/if', 'Koşul bool olmalı'); }
    checkActions(r.do, rp + '/do', c);
  });

  for (const cap of used) if ((policy.forbidCapabilities || []).includes(cap)) add('E501', '', `Politika '${cap}' yeteneğini yasaklıyor`);
  return { ok: errors.length === 0, errors, used: [...used] };
}
