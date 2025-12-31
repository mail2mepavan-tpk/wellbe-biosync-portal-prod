#!/bin/bash
# System Check Script for Be Well Website
# Verifies all systems are working after updates

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Be Well System Check ===${NC}"
echo "Date: $(date)"
echo ""

# Check version consistency
echo -e "${YELLOW}Checking version consistency...${NC}"
VERSIONS=$(grep -r "v3\." --include="*.html" --include="*.md" . 2>/dev/null | grep -E "(version|Version)" | grep -o "v[0-9.]*" | sort | uniq)
VERSION_COUNT=$(echo "$VERSIONS" | wc -l | tr -d ' ')

if [ "$VERSION_COUNT" -eq 1 ]; then
    echo -e "${GREEN}✓ Version consistent: $VERSIONS${NC}"
else
    echo -e "${RED}✗ Multiple versions found:${NC}"
    echo "$VERSIONS"
fi

# Check critical files exist
echo -e "\n${YELLOW}Checking critical files...${NC}"
CRITICAL_FILES=(
    "index.html"
    "patient-checkin.html"
    "front-desk-dashboard.html"
    "secure-staff-portal.html"
    "it-dashboard.html"
    "archive-viewer.html"
    "accounting/export-review.html"
    "accounting/daily-report.html"
)

MISSING_FILES=0
for file in "${CRITICAL_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo -e "${GREEN}✓ $file${NC}"
    else
        echo -e "${RED}✗ $file MISSING${NC}"
        MISSING_FILES=$((MISSING_FILES + 1))
    fi
done

# Check JavaScript files
echo -e "\n${YELLOW}Checking JavaScript integrity...${NC}"
JS_FILES=(
    "auth-system.js"
    "checkin-cloud-sync.js"
    "bewell-archive-fix-implementation.js"
    "front-desk-real-time.js"
)

for file in "${JS_FILES[@]}"; do
    if [ -f "$file" ]; then
        # Check for syntax errors
        if node -c "$file" 2>/dev/null; then
            echo -e "${GREEN}✓ $file (valid)${NC}"
        else
            echo -e "${RED}✗ $file (syntax error)${NC}"
        fi
    else
        echo -e "${RED}✗ $file MISSING${NC}"
    fi
done

# Check localStorage keys (if in browser context)
echo -e "\n${YELLOW}Key localStorage items to verify:${NC}"
echo "- bewell_checkins_[location]"
echo "- selectedLocation"
echo "- bewell_current_user"
echo "- archive_[date]_[location]"

# Check git status
echo -e "\n${YELLOW}Git status:${NC}"
UNCOMMITTED=$(git status --porcelain | wc -l | tr -d ' ')
if [ "$UNCOMMITTED" -eq 0 ]; then
    echo -e "${GREEN}✓ All changes committed${NC}"
else
    echo -e "${YELLOW}⚠ $UNCOMMITTED uncommitted changes${NC}"
fi

# Show current branch and last commit
echo "Branch: $(git branch --show-current)"
echo "Last commit: $(git log -1 --oneline)"

# Summary
echo -e "\n${BLUE}=== Summary ===${NC}"
if [ "$MISSING_FILES" -eq 0 ]; then
    echo -e "${GREEN}✓ All critical files present${NC}"
else
    echo -e "${RED}✗ $MISSING_FILES critical files missing${NC}"
fi

# Checklist reminder
echo -e "\n${YELLOW}Manual checks required:${NC}"
echo "[ ] Patient check-in works (all 3 locations)"
echo "[ ] Staff portal login successful"
echo "[ ] IT dashboard accessible"
echo "[ ] Archive viewer loads data"
echo "[ ] Front desk dashboard syncs"
echo "[ ] Accounting export functions"
echo "[ ] Version history page updated"

echo -e "\n${BLUE}System check complete!${NC}"