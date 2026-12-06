// "native" bölümünden: C başlığı + engine.cpp iskeleti + Dart FFI bağlayıcısı + CMake
const T = { int: ['int32_t', 'Int32', 'int'], double: ['double', 'Double', 'double'] };
export function genNative(p) {
  const fns = p.native || [];
  if (!fns.length) return {};
  const sig = (f) => `${T[f.ret][0]} ${f.id}(${f.params.map((x) => `${T[x.type][0]} ${x.name}`).join(', ')})`;
  const header = `#pragma once
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif
${fns.map((f) => sig(f) + ';').join('\n')}
#ifdef __cplusplus
}
#endif
`;
  const engine = `#include "bridge.h"

${fns.map((f) => `extern "C" __attribute__((visibility("default"), used))\n${sig(f)} {\n    return 0; // TODO: ${f.id} gövdesini yazın\n}`).join('\n\n')}
`;
  const dart = `import 'dart:ffi';
import 'dart:io';

final DynamicLibrary _lib = Platform.isAndroid
    ? DynamicLibrary.open('libnative_engine.so')
    : DynamicLibrary.process();

class Native {
${fns.map((f) => `  static final ${f.id} = _lib.lookupFunction<${T[f.ret][1]} Function(${f.params.map((x) => T[x.type][1]).join(', ')}), ${T[f.ret][2]} Function(${f.params.map((x) => T[x.type][2]).join(', ')})>('${f.id}');`).join('\n')}
}
`;
  return {
    'native_cpp/bridge.h': header, 'native_cpp/engine.cpp': engine, 'lib/native_bridge.dart': dart,
    'native_cpp/CMakeLists.txt': 'cmake_minimum_required(VERSION 3.10)\nproject(native_engine LANGUAGES CXX)\nset(CMAKE_CXX_STANDARD 14)\nadd_library(native_engine SHARED engine.cpp)\n'
  };
}
