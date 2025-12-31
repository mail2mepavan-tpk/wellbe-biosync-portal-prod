#!/bin/bash

# Version Update Script for Be Well IT Dashboard
# This script helps update the version.json file

echo "==================================="
echo "Be Well Version Update Tool"
echo "==================================="

# Check if version.json exists
if [ ! -f "version.json" ]; then
    echo "Error: version.json not found in current directory!"
    exit 1
fi

# Read current version
CURRENT_VERSION=$(grep -o '"version": "[^"]*' version.json | grep -o '[^"]*$')
echo "Current version: $CURRENT_VERSION"
echo ""

# Get new version
echo "Enter new version number (e.g., 3.8.1):"
read NEW_VERSION

# Get update description
echo ""
echo "Enter a brief update description:"
read UPDATE_DESC

# Get changes (up to 5)
echo ""
echo "Enter changes (press Enter twice when done):"
CHANGES=()
while true; do
    read -r change
    if [ -z "$change" ]; then
        break
    fi
    CHANGES+=("\"$change\"")
done

# Get today's date
TODAY=$(date +%Y-%m-%d)

# Create changes array string
CHANGES_STR=$(IFS=,; echo "${CHANGES[*]}")

# Create backup
cp version.json version.json.backup
echo ""
echo "Backup created: version.json.backup"

# Create new version entry
NEW_ENTRY=$(cat <<EOF
    {
      "date": "$TODAY",
      "version": "$NEW_VERSION",
      "changes": [
        $CHANGES_STR
      ]
    }
EOF
)

# Update version.json using a temporary file
# This is a more complex operation that would require jq or python for proper JSON handling
echo ""
echo "Manual update required!"
echo "Please add the following to version.json:"
echo ""
echo "1. Update \"version\": \"$NEW_VERSION\""
echo "2. Update \"lastUpdateDate\": \"$TODAY\""
echo "3. Update \"updateDescription\": \"$UPDATE_DESC\""
echo "4. Add to beginning of \"recentChanges\" array:"
echo "$NEW_ENTRY"
echo ""
echo "Version information prepared. Please update version.json manually."