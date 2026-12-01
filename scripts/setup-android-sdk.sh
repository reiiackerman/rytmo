#!/usr/bin/env bash
# Memasang Android SDK (command-line tools) di Codespaces / Linux.
# Capacitor 8 membutuhkan JDK 21, compileSdk 36, dan Node 22.
set -euo pipefail

export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
TOOLS_ZIP="commandlinetools-linux-11076708_latest.zip"

java_major() { java -version 2>&1 | head -1 | sed -E 's/.*"([0-9]+)[."].*/\1/'; }

if ! command -v java >/dev/null 2>&1 || [[ "$(java_major)" -lt 21 ]]; then
  echo "JDK 21 belum aktif. Mencoba memasang lewat SDKMAN..."
  if [[ -s "${SDKMAN_DIR:-$HOME/.sdkman}/bin/sdkman-init.sh" ]]; then
    # shellcheck disable=SC1091
    source "${SDKMAN_DIR:-$HOME/.sdkman}/bin/sdkman-init.sh"
    VERSION="$(sdk list java | grep -oE '21\.[0-9.]+-tem' | head -1 || true)"
    [[ -n "$VERSION" ]] && sdk install java "$VERSION" </dev/null || true
  fi
fi
if ! command -v java >/dev/null 2>&1 || [[ "$(java_major)" -lt 21 ]]; then
  echo "Gagal: butuh JDK 21. Pasang manual (mis. sdk install java <versi 21-tem>) lalu ulangi."
  exit 1
fi

mkdir -p "$ANDROID_HOME/cmdline-tools"
if [[ ! -x "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" ]]; then
  cd "$(mktemp -d)"
  curl -fsSL -o tools.zip "https://dl.google.com/android/repository/$TOOLS_ZIP"
  unzip -q tools.zip
  rm -rf "$ANDROID_HOME/cmdline-tools/latest"
  mv cmdline-tools "$ANDROID_HOME/cmdline-tools/latest"
fi

SDKMANAGER="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
yes | "$SDKMANAGER" --licenses >/dev/null || true
"$SDKMANAGER" "platform-tools" "platforms;android-36" "build-tools;36.0.0"

PROFILE_LINE="export ANDROID_HOME=\"$ANDROID_HOME\"; export PATH=\"\$PATH:\$ANDROID_HOME/platform-tools\""
grep -qF "ANDROID_HOME=" "$HOME/.bashrc" 2>/dev/null || echo "$PROFILE_LINE" >> "$HOME/.bashrc"

echo
echo "Android SDK terpasang di $ANDROID_HOME"
echo "Buka terminal baru (atau: source ~/.bashrc), lalu jalankan: npm run android:apk"
