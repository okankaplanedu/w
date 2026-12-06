// Köprü Dart dosyaları: gerçek şablonu olanlar (haptic, timer) hazır; diğerleri manifestten TODO iskeleti.
import { pascal } from './dart.js';
const REAL = {
  haptic: `import 'package:flutter/services.dart';

class HapticBridge {
  static Future<void> light() => HapticFeedback.lightImpact();
  static Future<void> heavy() => HapticFeedback.heavyImpact();
}
`,
  timer: `import 'dart:async';

class TimerBridge {
  static final Map<String, Timer> _t = {};
  static void start(String id, int ms, void Function() cb) {
    _t[id]?.cancel();
    _t[id] = Timer.periodic(Duration(milliseconds: ms), (_) => cb());
  }
  static void stop(String id) => _t.remove(id)?.cancel();
}
`
};
const DT = { string: 'String', time: 'String', int: 'int' };
export function genBridges(reg, used) {
  const out = {};
  for (const id of used) {
    const cap = reg.caps[id], acts = Object.entries(cap.actions || {});
    if (!acts.length) continue;
    out[`lib/bridges/${id}.dart`] = REAL[id] || `// TODO(${id}): paketler: ${Object.keys(cap.flutterPackages || {}).join(', ') || '-'}
class ${pascal(id)}Bridge {
${acts.map(([name, a]) => {
      const m = name.split('.')[1], ps = Object.entries(a.params || {}).map(([k, t]) => `${DT[t]} ${k}`).join(', ');
      return `  /// ${a.requiresOnDenied ? 'İzin yoksa false döndürün.' : ''}\n  static Future<${a.requiresOnDenied ? 'bool' : 'void'}> ${m}(${ps}) async => throw UnimplementedError('${name}');`;
    }).join('\n')}
}
`;
  }
  return out;
}
