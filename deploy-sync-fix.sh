#!/bin/bash
# Deploy sync fix to Be Well live site

echo "🚀 Deploying sync fix to Be Well..."

# Navigate to the correct directory
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working

# Copy the new sync files
echo "📁 Copying sync files..."
cp /Users/silviomac/Projects/wellbe/dropbox-style-sync.js .
cp /Users/silviomac/Projects/wellbe/init-dropbox-sync.js .
cp /Users/silviomac/Projects/wellbe/init-checkin-sync.js .
cp /Users/silviomac/Projects/wellbe/front-desk-dashboard.html .
cp /Users/silviomac/Projects/wellbe/patient-checkin.html .

# Git operations
echo "📝 Committing changes..."
git add -A
git commit -m "Fix: Implement Dropbox-style sync system v3.7.6

- Added dropbox-style-sync.js for reliable synchronization
- Fixed delete button with confirmation dialog
- Removed all temporary fix files
- Supabase as source of truth with local storage fallback
- Auto-sync every 3 seconds
- Works offline with sync queue

🤖 Generated with Claude Code

Co-Authored-By: Claude <noreply@anthropic.com>"

# Push to GitHub
echo "⬆️ Pushing to GitHub..."
git push origin main

echo "✅ Deployment complete!"
echo "🌐 Changes will be live on https://bewelllifestylecenters.com in 1-2 minutes"
echo ""
echo "📋 What was fixed:"
echo "- Delete button now shows confirmation with patient name"
echo "- Reliable sync between all computers"
echo "- No more duplicates"
echo "- Works offline"
echo "- Removed all temporary fixes"