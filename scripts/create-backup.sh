#!/bin/bash
# Backup Script for Be Well Website
# Creates timestamped backups before major changes

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Get current directory
CURRENT_DIR=$(pwd)
TIMESTAMP=$(date +"%Y%m%d-%H%M%S")
BACKUP_NAME=${1:-"backup-$TIMESTAMP"}
BACKUP_DIR="../backups/$BACKUP_NAME"

echo -e "${YELLOW}Creating backup: $BACKUP_NAME${NC}"

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Files and directories to backup
BACKUP_ITEMS=(
    "*.html"
    "*.js"
    "*.css"
    "*.json"
    "*.md"
    "staff/"
    "documentation/"
    "scripts/"
    "accounting/"
    "biosync/"
    ".version-history"
)

# Copy files
for item in "${BACKUP_ITEMS[@]}"; do
    if ls $item 1> /dev/null 2>&1; then
        cp -r $item "$BACKUP_DIR/" 2>/dev/null
    fi
done

# Create backup info file
cat > "$BACKUP_DIR/BACKUP-INFO.txt" << EOF
Backup Created: $(date)
Backup Name: $BACKUP_NAME
Current Version: $(grep "version-badge" it-dashboard.html | grep -o "v[0-9.]*" | head -1)
Git Commit: $(git rev-parse HEAD)
Git Branch: $(git branch --show-current)

Files Backed Up:
$(ls -la "$BACKUP_DIR" | tail -n +4)

Recovery Command:
cp -r "$BACKUP_DIR/"* "$CURRENT_DIR/"
EOF

# Show backup summary
echo -e "\n${GREEN}✓ Backup created successfully!${NC}"
echo "Location: $BACKUP_DIR"
echo "Size: $(du -sh "$BACKUP_DIR" | cut -f1)"
echo "Files: $(find "$BACKUP_DIR" -type f | wc -l | tr -d ' ')"

# Git commit current state
echo -e "\n${YELLOW}Creating git backup commit...${NC}"
git add -A
git commit -m "Backup: $BACKUP_NAME - Pre-change snapshot" --quiet
git push origin main --quiet

echo -e "${GREEN}✓ Git backup committed and pushed${NC}"

# Add to backup log
echo "$(date) - $BACKUP_NAME - $(pwd)" >> ../.backup-log

echo -e "\n${GREEN}Backup complete!${NC}"