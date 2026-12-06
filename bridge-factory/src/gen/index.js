import { genDart } from './dart.js';
import { genBridges } from './bridges.js';
import { genNative } from './cpp.js';

export function generate(p, reg, used) {
  const files = { ...genDart(p, reg, used), ...genBridges(reg, used), ...genNative(p) };
  // izin ve bağımlılık otomasyonu (yetenek manifestlerinden)
  const and = new Set(), ios = {}, deps = {};
  for (const id of used) {
    const c = reg.caps[id];
    (c.permissions?.android || []).forEach((x) => and.add(x));
    Object.assign(ios, c.permissions?.ios || {});
    Object.assign(deps, c.flutterPackages || {});
  }
  files['snippets/AndroidManifest.permissions.xml'] = [...and].map((x) => `<uses-permission android:name="${x}"/>`).join('\n') + '\n';
  files['snippets/Info.plist.keys.xml'] = Object.entries(ios).map(([k, v]) => `<key>${k}</key>\n<string>${v}</string>`).join('\n') + '\n';
  files['pubspec.yaml'] = `name: ${p.app.id}
description: ${p.app.name}
publish_to: 'none'
version: 1.0.0+1
environment:
  sdk: '>=3.2.0 <4.0.0'
dependencies:
  flutter:
    sdk: flutter
${(p.native || []).length ? '  ffi: any  # TODO: sürümü sabitle\n' : ''}${Object.keys(deps).map((k) => `  ${k}: ${deps[k]}  # TODO: sürümü sabitle`).join('\n')}
flutter:
  uses-material-design: true
`;
  return files;
}
