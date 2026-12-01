#!/usr/bin/env bash
# Membangun APK debug. Jalankan setelah: npm run android:setup-sdk
# Pakai: VITE_API_BASE=https://alamat-backend npm run android:apk
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# shellcheck disable=SC1091
source "$ROOT_DIR/scripts/_jdk.sh"
use_jdk21 || { echo "JDK 21 tidak ditemukan. Jalankan: npm run android:setup-sdk"; exit 1; }
echo "Memakai JDK: $(java -version 2>&1 | head -1)"

export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
if [[ ! -d "$ANDROID_HOME/platforms" ]]; then
  echo "Android SDK belum ada. Jalankan dulu: npm run android:setup-sdk"
  exit 1
fi
if [[ -z "${VITE_API_BASE:-}" ]]; then
  echo "VITE_API_BASE belum diisi. Aplikasi native butuh alamat publik backend."
  echo "Contoh: VITE_API_BASE=\$(bash scripts/api-url.sh) npm run android:apk"
  exit 1
fi

npm run build
[[ -d android ]] || npx cap add android
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
npx cap sync android
(cd android && chmod +x gradlew && ./gradlew assembleDebug)

APK="android/app/build/outputs/apk/debug/app-debug.apk"
echo
echo "Selesai: $APK"
echo "Unduh lewat panel Explorer Codespaces (klik kanan > Download), lalu pasang di HP."
