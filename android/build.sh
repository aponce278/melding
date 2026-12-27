#!/bin/bash
set -eu
cd "$(dirname "$0")"
BT=${BT:-"$ANDROID_HOME/build-tools/35.0.0"}
JAR=${JAR:-"$ANDROID_HOME/platforms/android-35/android.jar"}
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$out/assets" "$out/classes" res/drawable-nodpi
cp ../web/icon-192.png res/drawable-nodpi/icon.png
cp ../melding.html "$out/assets"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$BT/core-lambda-stubs.jar:$JAR" -d "$out/classes" MainActivity.java
"$BT/d8" --min-api 26 --lib "$JAR" --output "$out" "$out"/classes/studio/melding/offline/*.class
"$BT/aapt" package -f -M AndroidManifest.xml -S res -A "$out/assets" -I "$JAR" -F "$out/raw.apk"
(cd "$out" && zip -q raw.apk classes.dex)
"$BT/zipalign" -f 4 "$out/raw.apk" "$out/aligned.apk"
key=${KEYSTORE:-"$HOME/.android/melding-debug.jks"}
mkdir -p "$(dirname "$key")"
if [ ! -f "$key" ]; then keytool -genkeypair -keystore "$key" -storepass android -alias melding -keyalg RSA -keysize 2048 -validity 10000 -dname CN=melding; fi
"$BT/apksigner" sign --ks "$key" --ks-pass pass:android --out ../melding.apk "$out/aligned.apk"
"$BT/apksigner" verify --verbose ../melding.apk
