#!/bin/bash
set -e

BACKUP_DIR="/var/backups/rytmi"
KEEP_DAYS=30

mkdir -p "$BACKUP_DIR"

FILENAME="rytmi-$(date +%Y%m%d-%H%M%S).db"

# Copy DB out of the Docker volume using a throwaway Alpine container
docker run --rm \
  -v rytmi_rytmi-data:/data \
  -v "$BACKUP_DIR":/backup \
  alpine \
  cp /data/rytmi.db "/backup/$FILENAME"

echo "Backup saved: $BACKUP_DIR/$FILENAME"

# Remove backups older than KEEP_DAYS days
find "$BACKUP_DIR" -name "rytmi-*.db" -mtime +$KEEP_DAYS -delete

echo "Cleanup done (kept last $KEEP_DAYS days)"
