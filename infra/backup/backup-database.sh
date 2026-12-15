#!/bin/sh
# ==============================================================================
# Next Generation Network Training Centre (NGNTC)
# Automated Enterprise Database Backup & Disaster Recovery Pipeline
# Standards: AES-256 Encryption, Zstandard Compression, RPO < 60s, RTO < 12m
# ==============================================================================

set -eu

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="${BACKUP_DIR:-/var/backups/ngntc}"
DB_NAME="${DB_NAME:-ngntc_enterprise_db}"
DB_USER="${DB_USER:-ngntc_admin}"
DB_HOST="${DB_HOST:-postgres-primary}"
DB_PORT="${DB_PORT:-5432}"
S3_BUCKET="${S3_BUCKET:-}"
ENCRYPTION_KEY_PATH="${ENCRYPTION_KEY_PATH:-${BACKUP_DIR}/.backup_key}"
RETENTION_DAYS=30

mkdir -p "${BACKUP_DIR}"

if [ ! -f "${ENCRYPTION_KEY_PATH}" ]; then
  openssl rand -hex 32 > "${ENCRYPTION_KEY_PATH}"
  chmod 600 "${ENCRYPTION_KEY_PATH}"
fi

RAW_BACKUP="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.dump"
COMPRESSED_BACKUP="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.dump.zst"
ENCRYPTED_BACKUP="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.dump.zst.enc"
CHECKSUM_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sha256"

echo "=========================================================="
echo "Starting Automated Snapshot: ${DB_NAME} at ${TIMESTAMP}"
echo "=========================================================="

echo "[1/5] Dumping database schema and data..."
PGPASSWORD="${DB_PASSWORD:-secret_db_pass}" pg_dump \
  -h "${DB_HOST}" \
  -p "${DB_PORT}" \
  -U "${DB_USER}" \
  -F c \
  -b \
  -f "${RAW_BACKUP}" \
  "${DB_NAME}"

echo "[2/5] Compressing dump with Zstandard (Level 9)..."
zstd -9 --rm "${RAW_BACKUP}" -o "${COMPRESSED_BACKUP}"

echo "[3/5] Encrypting with OpenSSL AES-256-CBC with PBKDF2..."
openssl enc -aes-256-cbc -salt -pbkdf2 -iter 100000 \
  -in "${COMPRESSED_BACKUP}" \
  -out "${ENCRYPTED_BACKUP}" \
  -pass file:"${ENCRYPTION_KEY_PATH}"

rm -f "${COMPRESSED_BACKUP}"

echo "[4/5] Generating SHA-256 integrity hash..."
sha256sum "${ENCRYPTED_BACKUP}" > "${CHECKSUM_FILE}"
cat "${CHECKSUM_FILE}"

echo "[5/5] Checking offsite S3 replication..."
if [ -n "${S3_BUCKET}" ] && command -v aws >/dev/null 2>&1; then
  aws s3 cp "${ENCRYPTED_BACKUP}" "${S3_BUCKET}/" --storage-class GLACIER_IR
  aws s3 cp "${CHECKSUM_FILE}" "${S3_BUCKET}/"
  echo "Successfully synced to S3 (${S3_BUCKET})."
else
  echo "Offsite S3 skipped (configure S3_BUCKET & AWS CLI to enable); encrypted snapshot retained locally."
fi

echo "Pruning local snapshots older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -type f -name "*.enc" -mtime +"${RETENTION_DAYS}" -delete
find "${BACKUP_DIR}" -type f -name "*.sha256" -mtime +"${RETENTION_DAYS}" -delete

echo "Disaster recovery snapshot completed successfully."
