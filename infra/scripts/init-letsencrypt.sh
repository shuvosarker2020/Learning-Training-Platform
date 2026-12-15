#!/usr/bin/env bash
# ==============================================================================
# Provision Free Let's Encrypt TLS 1.3 SSL Certificates for Your Live Domain
# Usage: DOMAIN=academy.yourdomain.com EMAIL=admin@yourdomain.com ./init-letsencrypt.sh
# ==============================================================================
set -euo pipefail

DOMAIN="${DOMAIN:?Set DOMAIN=yourdomain.com}"
EMAIL="${EMAIL:?Set EMAIL=admin@yourdomain.com}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INFRA_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

cd "${INFRA_DIR}"
mkdir -p certbot/conf certbot/www

echo "Requesting Let's Encrypt SSL certificate for ${DOMAIN}..."
docker compose run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  --email "${EMAIL}" \
  --agree-tos \
  --no-eff-email \
  -d "${DOMAIN}"

echo "Reloading Edge Proxy with TLS 1.3 HTTPS enabled..."
DOMAIN="${DOMAIN}" docker compose up -d --force-recreate edge-proxy
docker compose --profile ssl up -d certbot

echo "HTTPS is now active at https://${DOMAIN}!"
