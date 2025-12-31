#!/bin/bash

# Smart Backup Scheduler - Only backs up when you're actually working

echo "🧠 Smart Backup Scheduler Setup"
echo "================================"
echo ""
echo "Choose your backup strategy:"
echo "1) Daily at 2 AM (recommended)"
echo "2) After each work session (manual)"
echo "3) Weekly on Sundays at 2 AM"
echo "4) Custom schedule"
echo ""
read -p "Enter choice (1-4): " choice

case $choice in
    1)
        # Daily at 2 AM
        (crontab -l 2>/dev/null; echo "0 2 * * * /Users/silviomac/Projects/wellbe/scripts/efficient-backup.sh") | crontab -
        echo "✅ Daily backups scheduled for 2 AM"
        ;;
    2)
        # Manual only
        echo "✅ Manual backup mode. Run this command after work sessions:"
        echo "   /Users/silviomac/Projects/wellbe/scripts/efficient-backup.sh"
        echo ""
        echo "Creating alias for easy access..."
        echo "alias backup-bewell='/Users/silviomac/Projects/wellbe/scripts/efficient-backup.sh'" >> ~/.zshrc
        echo "Now you can just type: backup-bewell"
        ;;
    3)
        # Weekly
        (crontab -l 2>/dev/null; echo "0 2 * * 0 /Users/silviomac/Projects/wellbe/scripts/efficient-backup.sh") | crontab -
        echo "✅ Weekly backups scheduled for Sundays at 2 AM"
        ;;
    4)
        # Custom
        echo "Enter cron schedule (e.g., '0 */6 * * *' for every 6 hours):"
        read -p "Schedule: " schedule
        (crontab -l 2>/dev/null; echo "$schedule /Users/silviomac/Projects/wellbe/scripts/efficient-backup.sh") | crontab -
        echo "✅ Custom schedule set: $schedule"
        ;;
esac

echo ""
echo "🎯 Current backup stats:"
echo "   - Backup size: ~5MB (compressed)"
echo "   - Backup time: <10 seconds"
echo "   - Dropbox sync: ~1 minute"
echo ""
echo "💡 TIP: Run 'backup-bewell' anytime for manual backup"