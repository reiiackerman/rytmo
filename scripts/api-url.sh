#!/usr/bin/env bash
# Mencetak alamat publik backend (port 8000) di Codespaces dan membuat port itu Public.
set -euo pipefail
if [[ -z "${CODESPACE_NAME:-}" ]]; then
  echo "Skrip ini hanya untuk GitHub Codespaces." >&2
  exit 1
fi
gh codespace ports visibility 8000:public -c "$CODESPACE_NAME" >&2 || \
  echo "Ubah visibilitas port 8000 ke Public lewat tab Ports." >&2
echo "https://${CODESPACE_NAME}-8000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
