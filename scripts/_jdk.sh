#!/usr/bin/env bash
# Dipakai bersama oleh skrip lain. Capacitor 8 + Gradle butuh JDK 21 (JDK 25 tidak cocok).
java_major() { java -version 2>&1 | head -1 | sed -E 's/.*"([0-9]+)[."].*/\1/'; }

use_jdk21() {
  if command -v java >/dev/null 2>&1 && [[ "$(java_major)" == "21" ]]; then
    return 0
  fi
  local dir
  for dir in "$HOME"/java/21* "$HOME"/.sdkman/candidates/java/21* /usr/local/sdkman/candidates/java/21* /usr/lib/jvm/*21*; do
    if [[ -x "$dir/bin/java" ]]; then
      export JAVA_HOME="$dir"
      export PATH="$dir/bin:$PATH"
      return 0
    fi
  done
  return 1
}
