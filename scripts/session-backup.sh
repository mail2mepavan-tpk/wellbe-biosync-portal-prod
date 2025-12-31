#!/bin/bash

# Session & Conversation Backup System
# Captures current session state and conversation context

TIMESTAMP=$(date +%Y-%m-%dT%H-%M-%S)
BACKUP_BASE="/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/sessions"
SESSION_DIR="$BACKUP_BASE/session-$TIMESTAMP"

echo "💬 Starting session backup at $TIMESTAMP"

# Create session directory
mkdir -p "$SESSION_DIR"

# Capture current working state
cd "/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working"
echo "📝 Capturing current session state..."

# Create session info file
cat > "$SESSION_DIR/session-info.md" << EOF
# Session Backup - $TIMESTAMP

## Current Project State
- **Directory**: $(pwd)
- **Git Branch**: $(git branch --show-current 2>/dev/null || echo 'unknown')
- **Last Commit**: $(git log --oneline -1 2>/dev/null || echo 'no commits')
- **Uncommitted Changes**: $(git status --porcelain | wc -l | tr -d ' ') files

## Recent Activity Summary
$(git log --oneline -5 2>/dev/null || echo 'No recent commits')

## Modified Files
$(git status --porcelain 2>/dev/null || echo 'No changes')

## Current Time
$(date)

## Project Overview
This is the Be Well Lifestyle Centers website system including:
- Complete healthcare website with booking system
- Patient check-in kiosks and front desk management
- Staff portals with authentication
- Notes system with cloud sync
- Inventory and café management
- Task management system
- Complete e-commerce shop

## Key Recent Changes
- Notes system enhanced with card/list view toggle
- Darkened note colors for better visibility  
- View preference memory system
- Complete backup system reorganization
- VERSION_CHECKPOINT_v2.9.6 created

## Current Status
- All backups moved to WEBSITES_SECURE_BACKUP only
- No more Apps folder usage
- Conversations saved in sessions/ subfolder
- Full version control and documentation

EOF

# Copy current CLAUDE.md if it exists
if [ -f "CLAUDE.md" ]; then
    cp "CLAUDE.md" "$SESSION_DIR/"
fi

# Copy any recent backup logs
if [ -f "$BACKUP_BASE/backup.log" ]; then
    tail -50 "$BACKUP_BASE/backup.log" > "$SESSION_DIR/recent-backups.log"
fi

# Update latest session link
rm -f "$BACKUP_BASE/latest-session"
ln -s "$SESSION_DIR" "$BACKUP_BASE/latest-session"

echo "✅ Session backup complete: $SESSION_DIR"
echo "$TIMESTAMP - Session backup completed" >> "$BACKUP_BASE/session.log"