# bridge-factory (iskelet v0.1)

Tek gerçek kaynak: **JSON (IR)**. Editör, yapay zekâ ve ileride HTML okuyucu aynı JSON'u üretir;
üreticiler JSON'dan Flutter/Dart + C++ FFI + izin/bağımlılık dosyalarını çıkarır.

```
JSON ─► migrate ─► validate (5 katman) ─► generate ─► Dart · C++ · FFI · izinler · pubspec
            ▲                 │
   JSON Patch (atomik) ◄── hata kodları (E1xx..E5xx) ◄── yapay zekâ onarım döngüsü
```

## Komutlar
    npm test
    node src/cli.js catalog                       # yapay zekâya verilecek yetenek listesi
    node src/cli.js validate examples/golden/habit.json
    node src/cli.js patch proje.json yama.json [out.json]
    node src/cli.js build proje.json cikti_dizini

## Hata kodu aileleri
E1xx şema · E2xx referans · E3xx tip · E4xx yetenek · E5xx politika · E00x yama

## Yeni yetenek eklemek
`capabilities/<id>.json` ekleyin (eylemler `<id>.` ile başlar). Çekirdeğe dokunmaya gerek yok:
doğrulayıcı, katalog, izin ve pubspec çıktısı manifestten otomatik gelir.
Gerçek Dart gövdesi için `src/gen/bridges.js` içindeki REAL tablosuna ekleyin (yoksa TODO iskeleti üretilir).

## Durum
| Parça | Durum |
|---|---|
| IR + sürüm + göç zinciri | ✅ iskelet |
| 5 katmanlı doğrulayıcı, öneri ("şunu mu demek istediniz") | ✅ |
| Atomik JSON Patch | ✅ |
| Yetenek manifestleri: storage, notify, haptic, timer | ✅ manifest · haptic/timer Dart gerçek · notify/storage **TODO gövde** |
| Dart üretici (text, button, field, slider, image) | ✅ temel |
| `persist:true` değişkenlerin gerçek kaydı | ⏳ TODO (StorageBridge) |
| C++ → FFI üretici (int/double) | ✅ |
| İzin + pubspec otomasyonu | ✅ (paket sürümleri `any`, sabitlenmeli) |
| `flutter analyze` kapısı | ⏳ |
| JSON şeması dosyası (AI için) | ⏳ manifestlerden üretilecek; şimdilik `catalog` + `prompts/system.md` |
| HTML okuyucu | ⏳ yalnızca iskelet |
| Mobil uyum: SafeArea + kaydırma | ✅ ekranlarda otomatik |
| v3.1 görsel editörün IR'a bağlanması | ⏳ |
