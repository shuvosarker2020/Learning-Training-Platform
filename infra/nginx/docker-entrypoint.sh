#!/bin/sh
set -e

TARGET_HOST="${SERVER_HOST:-${DOMAIN:-}}"

if [ -n "${TARGET_HOST}" ] && [ -f "/etc/letsencrypt/live/${TARGET_HOST}/fullchain.pem" ] && [ -f "/etc/letsencrypt/live/${TARGET_HOST}/privkey.pem" ]; then
    echo "SSL certificates found for ${TARGET_HOST}. Starting Nginx with TLS 1.3 HTTPS..."
    sed "s/\${SERVER_HOST}/${TARGET_HOST}/g" /etc/nginx/templates/nginx-ssl.conf.template > /etc/nginx/nginx.conf
else
    echo "No SSL certificates found (or SERVER_HOST/DOMAIN unset). Starting Nginx on HTTP port 80..."
    cp /etc/nginx/templates/nginx-hardened.conf /etc/nginx/nginx.conf
fi

exec nginx -g "daemon off;"
