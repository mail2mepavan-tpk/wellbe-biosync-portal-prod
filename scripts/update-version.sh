#!/bin/bash
# Version Update Script for Be Well Website
# This script updates version numbers across all required files

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if version argument is provided
if [ -z "$1" ]; then
    echo -e "${RED}Error: Version number required${NC}"
    echo "Usage: ./update-version.sh <version> [description]"
    echo "Example: ./update-version.sh 3.7.2 'Fixed authentication issues'"
    exit 1
fi

VERSION=$1
DESCRIPTION=${2:-"Version update"}
DATE=$(date +"%B %d, %Y")

echo -e "${YELLOW}Updating to version $VERSION...${NC}"

# Update index.html meta tag
echo "Updating index.html..."
sed -i '' "s/<meta name=\"version\" content=\"v[0-9.]*\">/<meta name=\"version\" content=\"v$VERSION\">/" index.html

# Update IT dashboard version badge
echo "Updating it-dashboard.html..."
sed -i '' "s/<span class=\"version-badge\">v[0-9.]*<\/span>/<span class=\"version-badge\">v$VERSION<\/span>/" it-dashboard.html

# Update IT Technical Guide
echo "Updating IT Technical Guide..."
sed -i '' "s/\*\*Version\*\*: [0-9.].*-stable/**Version**: $VERSION-stable/" documentation/IT-TECHNICAL-GUIDE.md
sed -i '' "s/\*\*Last Updated\*\*: .*/**Last Updated**: $DATE/" documentation/IT-TECHNICAL-GUIDE.md

# Update CLAUDE.md
echo "Updating CLAUDE.md..."
sed -i '' "s/## 🚀 CURRENT STATUS (v[0-9.]* - .*)$/## 🚀 CURRENT STATUS (v$VERSION - $DATE)/" CLAUDE.md

# Update version-history.html
echo "Updating version-history.html..."
sed -i '' "s/<div class=\"stat-value\">[0-9.]*<\/div>/<div class=\"stat-value\">$VERSION<\/div>/" version-history.html

# Update MANDATORY-UPDATE-PROTOCOL.md
echo "Updating MANDATORY-UPDATE-PROTOCOL.md..."
sed -i '' "s/Current Version: v[0-9.]*/Current Version: v$VERSION/" MANDATORY-UPDATE-PROTOCOL.md

# Show files that were updated
echo -e "\n${GREEN}✓ Version updated to $VERSION in:${NC}"
echo "  - index.html"
echo "  - it-dashboard.html"
echo "  - documentation/IT-TECHNICAL-GUIDE.md"
echo "  - CLAUDE.md"
echo "  - version-history.html"
echo "  - MANDATORY-UPDATE-PROTOCOL.md"

# Remind to update version history
echo -e "\n${YELLOW}Don't forget to:${NC}"
echo "1. Add entry to version-history.html with details"
echo "2. Document changes in IT Technical Guide"
echo "3. Commit with message: [v$VERSION] $DESCRIPTION"
echo "4. Test all systems after deployment"

# Create version marker file
echo "$VERSION - $DATE - $DESCRIPTION" >> .version-history

echo -e "\n${GREEN}Version update complete!${NC}"