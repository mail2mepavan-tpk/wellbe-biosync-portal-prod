#!/bin/bash

# Enhanced Check-in Sync Backup Script
# Date: October 13, 2025
# Purpose: Create backup of enhanced check-in sync fix

echo "🔧 Creating backup of Enhanced Check-in Sync Fix..."

# Get timestamp
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_DIR="/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/backups/enhanced-checkin-sync-${TIMESTAMP}"

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Copy critical files
echo "📁 Backing up critical files..."
cp patient-checkin-enhanced.html "$BACKUP_DIR/"
cp dropbox-style-sync.js "$BACKUP_DIR/"
cp init-dropbox-sync.js "$BACKUP_DIR/"
cp init-checkin-sync.js "$BACKUP_DIR/"
cp front-desk-dashboard.html "$BACKUP_DIR/"

# Copy diagnostic tools
echo "🔍 Backing up diagnostic tools..."
cp test-enhanced-checkin-complete.html "$BACKUP_DIR/" 2>/dev/null || true
cp debug-checkin-comparison.html "$BACKUP_DIR/" 2>/dev/null || true
cp monitor-dashboard-sync.html "$BACKUP_DIR/" 2>/dev/null || true
cp diagnose-enhanced-checkin.html "$BACKUP_DIR/" 2>/dev/null || true
cp verify-checkin-data.html "$BACKUP_DIR/" 2>/dev/null || true
cp force-checkin-to-dashboard.html "$BACKUP_DIR/" 2>/dev/null || true

# Copy documentation
echo "📚 Backing up documentation..."
cp ANTI-ALZHEIMERS-ENHANCED-CHECKIN-DROPBOX-SYNC-2025-10-13.md "$BACKUP_DIR/" 2>/dev/null || true
cp CLAUDE.md "$BACKUP_DIR/"

# Create summary file
echo "📝 Creating backup summary..."
cat > "$BACKUP_DIR/backup-summary.txt" << EOF
Enhanced Check-in Sync Backup
Created: $(date)
Git Commit: 4a5f6cde

ISSUE FIXED:
- Enhanced check-in wasn't showing in front desk dashboard
- Root cause: Not using dropbox-style-sync system
- Solution: Modified to use window.dropboxSync.addPatient()

FILES MODIFIED:
- patient-checkin-enhanced.html - Added dropbox sync initialization and usage
- CLAUDE.md - Updated current status

KEY CHANGES:
1. Added dropbox-style-sync.js script include
2. Initialize dropbox sync on DOMContentLoaded
3. Use window.dropboxSync.addPatient() instead of direct sync endpoint

RECOVERY:
To restore this working state, run:
cd "$BACKUP_DIR"
cp * /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/
EOF

echo "✅ Backup completed at: $BACKUP_DIR"
echo "📊 Total files backed up: $(ls -1 "$BACKUP_DIR" | wc -l)"