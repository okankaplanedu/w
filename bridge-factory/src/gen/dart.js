import { CORE_ACTIONS } from '../core/vocab.js';
export const pascal = (s) => s[0].toUpperCase() + s.slice(1);
export const dq = (s) => "'" + String(s).replace(/[\\'$]/g, '\\$&').replace(/\r/g, '\\r').replace(/\n/g, '\\n') + "'";
const OPM = { eq: '==', neq: '!=', lt: '<', lte: '<=', gt: '>', gte: '>=', and: '&&', or: '||' };

function ex(e) {
  if (typeof e === 'string') return dq(e);
  if (typeof e !== 'object') return String(e);
  if ('var' in e) return `v[${dq(e.var)}]`;
  const a = e.args.map(ex);
  return e.op === 'not' ? `!(${a[0]})` : `(${a[0]} ${OPM[e.op]} ${a[1]})`;
}
function interp(t) {
  let out = '', last = 0;
  String(t).replace(/\{([a-z][A-Za-z0-9_]*)\}/g, (m, n, i) => {
    out += dq(t.slice(last, i)).slice(1, -1) + '${S.v[' + dq(n) + ']}'; last = i + m.length; return m;
  });
  return "'" + out + dq(t.slice(last)).slice(1, -1) + "'";
}
const arg = (v, t) => (t === 'int' ? String(v) : dq(v));

function act(a, reg, ind) {
  const pad = ' '.repeat(ind);
  switch (a.action) {
    case 'var.set': return `${pad}set(${dq(a.var)}, ${ex(a.value)});`;
    case 'var.add': return `${pad}set(${dq(a.var)}, (v[${dq(a.var)}] as int) + ${ex(a.value)});`;
    case 'nav.go': return `${pad}navKey.currentState?.push(MaterialPageRoute(builder: (_) => ${pascal(a.screen)}Screen()));`;
    case 'ui.toast': return `${pad}toast(${dq(a.text)});`;
  }
  const spec = reg.actions[a.action], [cap, m] = a.action.split('.'), params = spec.params || {};
  const call = spec.dart
    ? spec.dart.replace(/\{(\w+)\}/g, (_, k) => arg(a[k], params[k]))
    : `${pascal(cap)}Bridge.${m}(${Object.keys(params).map((k) => arg(a[k], params[k])).join(', ')})`;
  if (spec.requiresOnDenied)
    return `${pad}if (!await ${call}) {\n${a.onDenied.map((x) => act(x, reg, ind + 2)).join('\n')}\n${pad}}`;
  return `${pad}${call};`;
}

function widget(w, p) {
  const vt = (n) => p.vars.find((v) => v.id === n).type;
  switch (w.type) {
    case 'text': return `Text(${interp(w.value)})`;
    case 'button': return `ElevatedButton(onPressed: () => S.dispatch('button.tap', ${dq(w.id)}), child: Text(${dq(w.label)}))`;
    case 'field': return `TextField(decoration: InputDecoration(labelText: ${dq(w.label || '')}), onChanged: (t) { S.set(${dq(w.var)}, ${vt(w.var) === 'int' ? 'int.tryParse(t) ?? 0' : 't'}); S.dispatch('field.change', ${dq(w.id)}); })`;
    case 'slider': return `Slider(value: (S.v[${dq(w.var)}] as num).toDouble().clamp(${w.min}.0, ${w.max}.0).toDouble(), min: ${w.min}.0, max: ${w.max}.0, onChanged: (d) { S.set(${dq(w.var)}, d.round()); S.dispatch('slider.change', ${dq(w.id || '')}); })`;
    case 'image': return `Image.asset(${dq('assets/images/' + w.asset)})`;
  }
}

export function genDart(p, reg, used) {
  const capsWithActions = used.filter((c) => Object.keys(reg.caps[c].actions || {}).length);
  const rules = p.rules.map((r) => {
    const conds = [`event == ${dq(r.on.event)}`];
    if (r.on.target !== undefined) conds.push(`target == ${dq(r.on.target)}`);
    if (r.if !== undefined) conds.push(ex(r.if));
    return `    if (${conds.join(' && ')}) {\n${r.do.map((a) => act(a, reg, 6)).join('\n')}\n    }`;
  }).join('\n');
  const vmap = p.vars.map((v) => `    ${dq(v.id)}: ${v.type === 'string' ? dq(v.default) : v.default}`).join(',\n');
  const persisted = p.vars.filter((v) => v.persist).map((v) => dq(v.id)).join(', ');

  const appState = `import 'package:flutter/material.dart';
import 'screens.dart';
${capsWithActions.map((c) => `import 'bridges/${c}.dart';`).join('\n')}

final GlobalKey<NavigatorState> navKey = GlobalKey<NavigatorState>();

class AppState extends ChangeNotifier {
  AppState._();
  static final AppState I = AppState._();
  final Map<String, dynamic> v = {
${vmap}
  };
  // TODO(storage): bu anahtarlar StorageBridge ile açılışta yüklenmeli, set() içinde kaydedilmeli.
  static const Set<String> persisted = {${persisted}};

  void set(String k, dynamic x) { v[k] = x; notifyListeners(); }

  void toast(String t) {
    final c = navKey.currentContext;
    if (c != null) ScaffoldMessenger.of(c).showSnackBar(SnackBar(content: Text(t)));
  }

  Future<void> dispatch(String event, [String? target]) async {
${rules}
  }
}

final AppState S = AppState.I;
`;
  const screens = `import 'package:flutter/material.dart';
import 'app_state.dart';

${p.screens.map((s) => `class ${pascal(s.id)}Screen extends StatelessWidget {
  const ${pascal(s.id)}Screen({super.key});
  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: S,
      builder: (context, _) => Scaffold(
        appBar: AppBar(title: Text(${dq(s.title)})),
        body: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
${s.body.map((w) => '                ' + widget(w, p)).join(',\n                const SizedBox(height: 12),\n')}
              ],
            ),
          ),
        ),
      ),
    );
  }
}`).join('\n\n')}
`;
  const main = `import 'package:flutter/material.dart';
import 'app_state.dart';
import 'screens.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const MyApp());
  S.dispatch('app.start');
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        navigatorKey: navKey,
        title: ${dq(p.app.name)},
        theme: ThemeData(useMaterial3: true, colorSchemeSeed: Colors.blue),
        home: const ${pascal(p.screens[0].id)}Screen(),
      );
}
`;
  return { 'lib/app_state.dart': appState, 'lib/screens.dart': screens, 'lib/main.dart': main };
}
