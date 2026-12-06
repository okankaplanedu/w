import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../capabilities');

export function loadRegistry(dir = DIR) {
  const caps = {}, actions = {}, events = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const c = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const a of Object.keys(c.actions || {}))
      if (!a.startsWith(c.id + '.')) throw new Error(`${c.id}: eylem '${a}' "${c.id}." ile başlamalı`);
    caps[c.id] = c;
    for (const [k, v] of Object.entries(c.actions || {})) actions[k] = { ...v, cap: c.id };
    for (const [k, v] of Object.entries(c.events || {})) events[k] = { ...v, cap: c.id };
  }
  return { caps, actions, events };
}

// Yapay zekâya verilen "kullanabileceğin her şey" listesi (manifestlerden otomatik)
export function catalog(reg) {
  const L = ['Çekirdek eylemler: var.set(var,value) var.add(var,value) nav.go(screen) ui.toast(text)',
    'Çekirdek olaylar: app.start, button.tap(target), field.change(target), slider.change(target)', ''];
  for (const [k, a] of Object.entries(reg.actions)) {
    const ps = Object.entries(a.params || {}).map(([n, t]) => `${n}: ${t}`).join(', ');
    L.push(`- ${k}(${ps})${a.requiresOnDenied ? '  [onDenied ZORUNLU]' : ''}`);
  }
  for (const [k, e] of Object.entries(reg.events)) L.push(`- olay ${k}${e.target ? `(target: ${e.target})` : ''}`);
  return L.join('\n');
}
