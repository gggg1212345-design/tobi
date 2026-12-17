#!/usr/bin/env bash
set -euo pipefail

echo "=== DARKNESS LIVE — Compilação Android (Capacitor) ==="
npm run build

if [ ! -d "node_modules/@capacitor/core" ]; then
  npm install @capacitor/core @capacitor/cli @capacitor/android
fi

if [ ! -d "android" ]; then
  npx cap add android
fi

npx cap sync android

cd android
./gradlew assembleDebug

mkdir -p ../public/releases
cp app/build/outputs/apk/debug/app-debug.apk ../public/releases/darkness-live-android.apk
echo "APK gerado em: public/releases/darkness-live-android.apk"
