#!/usr/bin/env bash
# ==============================================================================
# Generate a Self-Signed TLS 1.3 Certificate for IP-Only HTTPS (No DNS Needed!)
# Useful for private/internal IPs (e.g. 100.64.180.11) to enable HTTPS features
# such as browser clipboard & WebRTC camera/mic permissions.
#
# Usage: SERVER_IP=100.64.180.11 bash infra/scripts/init-selfsigned-ip.sh
# ==============================================================================
set -euo pipefail

SERVER_IP="${SERVER_IP:-100.64.180.11}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
INFRA_DIR="${PROJECT_ROOT}/infra"
ENV_FILE="${PROJECT_ROOT}/.env"
CERT_DIR="${INFRA_DIR}/certbot/conf/live/${SERVER_IP}"

mkdir -p "${CERT_DIR}"

echo "Generating 10-year ECDSA TLS 1.3 certificate with IP SAN (${SERVER_IP})..."
openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
  -keyout "${CERT_DIR}/privkey.pem" \
  -out "${CERT_DIR}/fullchain.pem" \
  -subj "/CN=${SERVER_IP}/O=Next Generation Network Training Centre" \
  -addext "subjectAltName = IP:${SERVER_IP}"

if [ -f "${ENV_FILE}" ]; then
  sed -i "s|PUBLIC_URL=.*|PUBLIC_URL=https://${SERVER_IP}|g" "${ENV_FILE}"
  sed -i "s|CORS_ORIGINS=.*|CORS_ORIGINS=https://${SERVER_IP},http://${SERVER_IP}|g" "${ENV_FILE}"
  if grep -q "^SERVER_HOST=" "${ENV_FILE}"; then
    sed -i "s|^SERVER_HOST=.*|SERVER_HOST=${SERVER_IP}|g" "${ENV_FILE}"
  else
    echo "SERVER_HOST=${SERVER_IP}" >> "${ENV_FILE}"
  fi
fi

cd "${INFRA_DIR}"
SERVER_HOST="${SERVER_IP}" docker compose --env-file "${ENV_FILE}" up -d --force-recreate edge-proxy backend-api

echo "HTTPS is now active at https://${SERVER_IP}/ (Accept browser self-signed warning on first visit)"
