#!/usr/bin/env bash
# Compila Kinora para Android TV sin Android Studio, con las herramientas de Ubuntu:
#   sudo apt-get install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange
# Uso: KEYSTORE=/ruta/kinora.jks KEYPASS=... android/build.sh [tv|phone]
#   tv (por defecto) → tv.apk (Android TV / Chromecast) · phone → kinora.apk (celulares Android)
set -euo pipefail
cd "$(dirname "$0")"
WHAT=${1:-tv}
if [ "$WHAT" = phone ]; then cd phone; MAINCLS=app/kinora/app/MainActivity.class; DEST=../../kinora.apk; else MAINCLS=app/kinora/tv/MainActivity.class; DEST=../tv.apk; fi
SDK=/usr/lib/android-sdk
JAR=$SDK/platforms/android-23/android.jar
BT=$(ls -d $SDK/build-tools/* | tail -1)
OUT=$(mktemp -d)
mkdir -p "$OUT/gen" "$OUT/classes"

aapt package -f -m -M AndroidManifest.xml -S res -I "$JAR" -J "$OUT/gen" -F "$OUT/base.apk"
javac -nowarn --release 8 -classpath "$JAR" -d "$OUT/classes" $(find src "$OUT/gen" -name '*.java') 2>&1 | grep -v "warning: \[options\]" || true
[ -f "$OUT/classes/$MAINCLS" ] || { echo "javac falló"; exit 1; }
"$BT/dx" --dex --min-sdk-version=21 --output="$OUT/classes.dex" "$OUT/classes"
(cd "$OUT" && aapt add base.apk classes.dex >/dev/null)
zipalign -f 4 "$OUT/base.apk" "$OUT/aligned.apk"
apksigner sign --v4-signing-enabled false --ks "${KEYSTORE:?falta KEYSTORE}" --ks-pass "env:KEYPASS" --ks-key-alias kinora --out "$DEST" "$OUT/aligned.apk"
apksigner verify "$DEST" && ls -l "$DEST"
rm -rf "$OUT"
