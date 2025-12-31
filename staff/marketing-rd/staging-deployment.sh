#!/bin/bash
# Marketing R&D Staging Deployment Script
# Version: 1.0.0
# Date: 2025-01-20

echo "🚀 Marketing R&D Staging Deployment"
echo "=================================="

# Ensure we're in the correct directory
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/

# Create staging branch
echo "📌 Creating staging branch..."
git checkout -b feature/marketing-rd-production

# Copy production files over sandbox versions
echo "📄 Updating files to production versions..."
cd staff/marketing-rd/

# Backup current sandbox files first
mkdir -p sandbox-backup
cp index.html sandbox-backup/
cp js/marketing-config.js sandbox-backup/

# Replace with production versions
cp index-production.html index.html
cp js/marketing-config-production.js js/marketing-config.js

# Remove sandbox-specific files
echo "🗑️  Removing sandbox-only files..."
rm -f js/sandbox-data.js
rm -f ../marketing-*-preview.html

# Update script references in HTML files
echo "🔧 Updating script references..."
sed -i '' 's/marketing-config.js/marketing-config-production.js/g' calendar.html
sed -i '' 's/marketing-config.js/marketing-config-production.js/g' ideas.html
sed -i '' 's/marketing-config.js/marketing-config-production.js/g' sops.html
sed -i '' 's/marketing-config.js/marketing-config-production.js/g' analytics.html

# Remove sandbox-specific script tags
sed -i '' '/<script src="js\/sandbox-data.js"><\/script>/d' *.html

# Stage changes
echo "📦 Staging changes..."
git add .
git status

echo ""
echo "✅ Staging preparation complete!"
echo ""
echo "Next steps:"
echo "1. Review changes with: git diff --staged"
echo "2. Commit with: git commit -m 'feat: Marketing R&D production integration'"
echo "3. Push to staging: git push origin feature/marketing-rd-production"
echo ""
echo "⚠️  Remember to run database schema in Supabase before testing!"