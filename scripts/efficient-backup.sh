#!/bin/bash

# SUPER EFFICIENT Be Well Backup System
# Only backs up what matters, skips the bullshit

TIMESTAMP=$(date +%Y-%m-%dT%H-%M-%S)
PROJECT_DIR="/Users/silviomac/Projects/wellbe"
BACKUP_BASE="/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/backups"
BACKUP_DIR="$BACKUP_BASE/backup-$TIMESTAMP"
LATEST_LINK="$BACKUP_BASE/latest-backup"

echo "🚀 Starting EFFICIENT backup at $TIMESTAMP"

# Create backup directory
mkdir -p "$BACKUP_DIR"

# SMART BACKUP - Only the important stuff, compressed
echo "📦 Creating compressed backup of essential files..."

# Create a list of what to backup (excluding all the crap)
cd "$PROJECT_DIR"

# Use tar with compression to create a MUCH smaller backup
tar -czf "$BACKUP_DIR/wellbe-backup.tar.gz" \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='*.mp4' \
  --exclude='*.mov' \
  --exclude='*.avi' \
  --exclude='*.zip' \
  --exclude='*.tar.gz' \
  --exclude='.DS_Store' \
  --exclude='dist' \
  --exclude='build' \
  --exclude='*.log' \
  --exclude='package-lock.json' \
  --exclude='videos/*.mp4' \
  --exclude='.git/objects' \
  --exclude='sandbox-auth-portal/node_modules' \
  .

# Save just the important git info (not the huge pack files)
echo "📝 Saving git state info..."
git status > "$BACKUP_DIR/git-status.txt" 2>&1
git log --oneline -20 > "$BACKUP_DIR/git-commits.txt" 2>&1
git diff > "$BACKUP_DIR/uncommitted-changes.txt" 2>&1
echo "Current branch: $(git branch --show-current)" > "$BACKUP_DIR/git-info.txt"
echo "Remote URL: $(git remote get-url origin 2>/dev/null || echo 'none')" >> "$BACKUP_DIR/git-info.txt"

# Create a restore script
cat > "$BACKUP_DIR/restore.sh" << 'EOF'
#!/bin/bash
echo "🔄 Restoring Be Well project..."
tar -xzf wellbe-backup.tar.gz -C /Users/silviomac/Projects/wellbe/
echo "✅ Restore complete! Check git-status.txt for uncommitted changes."
EOF
chmod +x "$BACKUP_DIR/restore.sh"

# Update latest link
rm -f "$LATEST_LINK"
ln -s "$BACKUP_DIR" "$LATEST_LINK"

# Clean up old backups (keep only last 10)
echo "🧹 Cleaning old backups..."
cd "$BACKUP_BASE"
ls -t | grep "backup-" | tail -n +11 | xargs -I {} rm -rf {}

# Show backup size
BACKUP_SIZE=$(du -sh "$BACKUP_DIR" | cut -f1)
echo "✅ Backup complete! Size: $BACKUP_SIZE"
echo "📍 Location: $BACKUP_DIR"

# Log the backup
echo "$TIMESTAMP - Backup completed (Size: $BACKUP_SIZE)" >> "$BACKUP_BASE/backup.log"