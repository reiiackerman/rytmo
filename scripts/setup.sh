#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 belum tersedia. Aktifkan Python di environment Codespaces terlebih dahulu."
  exit 1
fi
if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js/npm belum tersedia di environment ini."
  exit 1
fi

python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r backend/requirements.txt
npm install

echo
echo "Setup RYTMO selesai. Jalankan: npm run dev"
