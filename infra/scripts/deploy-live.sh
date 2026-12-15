#!/usr/bin/env bash
# ==============================================================================
# Next Generation Network Training Centre (NGNTC)
# Turnkey Live Linux Server Deployment Script (Works with DNS Domain OR IP Only!)
#
# Examples:
#   IP-only:  SERVER_IP=100.64.180.11 bash infra/scripts/deploy-live.sh
#   Domain:   DOMAIN=academy.yourdomain.com bash infra/scripts/deploy-live.sh
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
INFRA_DIR="${PROJECT_ROOT}/infra"
ENV_FILE="${PROJECT_ROOT}/.env"

SERVER_IP="${SERVER_IP:-}"
DOMAIN="${DOMAIN:-}"

echo "============================================================"
echo " Next Generation Network Training Centre - Live Deployment"
echo "============================================================"

# 1. Generate production .env if missing
if [ ! -f "${ENV_FILE}" ]; then
  echo "[1/5] Generating production .env with strong cryptographic secrets..."
  cp "${PROJECT_ROOT}/.env.example" "${ENV_FILE}"
  JWT_GEN=$(openssl rand -hex 32)
  DB_PASS_GEN=$(openssl rand -hex 16)
  sed -i "s|replace-with-a-64-char-cryptographically-random-hex-secret|${JWT_GEN}|g" "${ENV_FILE}"
  sed -i "s|change_this_strong_postgres_password|${DB_PASS_GEN}|g" "${ENV_FILE}"

  if [ -n "${SERVER_IP}" ]; then
    echo "Configuring .env for IP-only deployment (${SERVER_IP})..."
    sed -i "s|PUBLIC_URL=.*|PUBLIC_URL=http://${SERVER_IP}|g" "${ENV_FILE}"
    sed -i "s|CORS_ORIGINS=.*|CORS_ORIGINS=http://${SERVER_IP},https://${SERVER_IP}|g" "${ENV_FILE}"
    sed -i "s|ALLOW_DEMO_OAUTH=.*|ALLOW_DEMO_OAUTH=true|g" "${ENV_FILE}"
    echo "SERVER_HOST=${SERVER_IP}" >> "${ENV_FILE}"
  elif [ -n "${DOMAIN}" ]; then
    echo "Configuring .env for domain deployment (${DOMAIN})..."
    sed -i "s|PUBLIC_URL=.*|PUBLIC_URL=https://${DOMAIN}|g" "${ENV_FILE}"
    sed -i "s|CORS_ORIGINS=.*|CORS_ORIGINS=https://${DOMAIN},http://${DOMAIN}|g" "${ENV_FILE}"
    echo "DOMAIN=${DOMAIN}" >> "${ENV_FILE}"
  fi
  echo "Created ${ENV_FILE}."
else
  echo "[1/5] Using existing ${ENV_FILE}."
fi

# 2. Check Docker & Compose availability
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker not detected. Installing Docker Engine..."
  curl -fsSL https://get.docker.com | sh
fi

# 3. Ensure nginx & backup scripts are executable
chmod +x "${INFRA_DIR}/nginx/docker-entrypoint.sh" "${INFRA_DIR}/backup/backup-database.sh"

# 4. Build and launch stack
echo "[2/5] Building production images..."
cd "${INFRA_DIR}"
docker compose --env-file "${ENV_FILE}" build

echo "[3/5] Starting PostgreSQL, Redis, PgBouncer, Backend, Frontend & Edge Proxy..."
docker compose --env-file "${ENV_FILE}" up -d --force-recreate

echo "[4/5] Verifying container status & seeding database..."
sleep 5
docker compose --env-file "${ENV_FILE}" ps
docker compose --env-file "${ENV_FILE}" exec -T backend-api npm run migrate || true

# 5. Health Check
echo "[5/5] Verifying live platform health..."
ENV_HTTP_PORT="${HTTP_PORT:-}"
if [ -z "${ENV_HTTP_PORT}" ] && [ -f "${ENV_FILE}" ]; then
  ENV_HTTP_PORT="$(awk -F= '/^HTTP_PORT=/{val=$2} END{gsub(/["\r ]/, "", val); print val}' "${ENV_FILE}" || true)"
fi
ENV_HTTP_PORT="${ENV_HTTP_PORT:-80}"
PORT_SUFFIX=""
if [ "${ENV_HTTP_PORT}" != "80" ]; then
  PORT_SUFFIX=":${ENV_HTTP_PORT}"
fi

TARGET_SHOW="${SERVER_IP:-${DOMAIN:-$(hostname -I | awk '{print $1}')}}"
for i in $(seq 1 20); do
  if curl -fsS "http://127.0.0.1:${ENV_HTTP_PORT}/api/health" >/dev/null 2>&1; then
    echo "SUCCESS! Platform is live at http://${TARGET_SHOW}${PORT_SUFFIX}/"
    curl -s "http://127.0.0.1:${ENV_HTTP_PORT}/api/health"
    echo ""
    exit 0
  fi
  sleep 2
done

echo "Warning: Edge proxy did not respond on port ${ENV_HTTP_PORT} within 40s. Container logs:"
docker compose --env-file "${ENV_FILE}" ps -a
docker compose --env-file "${ENV_FILE}" logs --tail=30 edge-proxy backend-api
exit 1
