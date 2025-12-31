# STABLE VERSION RECOVERY GUIDE - v3.2.14

## 🚨 CRITICAL RECOVERY INFORMATION

This document provides exact instructions for recovering to the stable v3.2.14 version if any issues arise with the Be Well LifeStyle Centers system.

## 📋 STABLE VERSION DETAILS

- **Version**: v3.2.14-stable-accounting
- **Commit Hash**: 63cab12
- **Commit Message**: "Fix Payment Method Breakdown to show actual payment methods"
- **Date**: January 23, 2025
- **Status**: FULLY STABLE - All accounting features working perfectly

## 🎯 WHAT'S WORKING IN THIS VERSION

### Accounting System Features:
1. **Payment Method Display** - Shows actual payment methods (Cash, Card, Venmo, etc.)
2. **Complete Accounting Workflow** - From patient check-in to daily financial reports
3. **Export to Accounting Analytics** - Fully functional export system
4. **Professional Print Reports** - Proper formatting and window handling
5. **CSV Export** - Clean, Excel-compatible exports with proper alignment
6. **Daily Summary Reports** - Accurate totals by service, practitioner, and payment method
7. **Patient Grouping** - Services for same patient grouped together
8. **NEW/Returning Status** - Proper patient status badges
9. **Cardholder Names** - Display correctly throughout system

### System Stability:
- No loading issues or blank screens
- All JavaScript functions working correctly
- Clean separation between dashboard and accounting
- Stable localStorage and Supabase sync
- No office location header complications

## 🔧 RECOVERY COMMANDS

### Option 1: Checkout the Tagged Version
```bash
# Navigate to project directory
cd /Users/silviomac/Projects/wellbe

# Checkout the stable tag
git checkout v3.2.14-stable-accounting
```

### Option 2: Reset to Specific Commit
```bash
# Navigate to project directory
cd /Users/silviomac/Projects/wellbe

# Hard reset to the stable commit
git reset --hard 63cab12
```

### Option 3: Create a Recovery Branch
```bash
# Create a new branch from the stable version
git checkout -b recovery-branch 63cab12

# Later, if you want to make this the main branch
git checkout main
git reset --hard recovery-branch
```

## 🔍 DIAGNOSTICS

### Check Current Version
```bash
# See current commit
git log --oneline -1

# Compare with stable version
git log --oneline 63cab12..HEAD
```

### View Changes Since Stable Version
```bash
# See all files changed since stable version
git diff --name-only 63cab12 HEAD

# See detailed changes
git diff 63cab12 HEAD
```

## 📊 WHAT CHANGED AFTER THIS VERSION

The commits after 63cab12 attempted to add office location to headers, which caused:
- Loading issues
- Blank screens
- JavaScript errors
- Dashboard display problems

These changes were reverted in commit c414408.

## 🚀 RECOVERY PROCEDURE

1. **Stop Any Running Services**
   ```bash
   # If using local development server
   # Press Ctrl+C to stop
   ```

2. **Save Any Important Changes**
   ```bash
   # Check for uncommitted changes
   git status
   
   # If you have changes to save
   git stash save "Backup before recovery"
   ```

3. **Perform Recovery**
   ```bash
   # Use one of the recovery commands above
   git checkout v3.2.14-stable-accounting
   ```

4. **Verify Recovery**
   ```bash
   # Check you're on the correct version
   git log --oneline -1
   # Should show: 63cab12 Fix Payment Method Breakdown to show actual payment methods
   ```

5. **Test Critical Functions**
   - Open front-desk-dashboard.html
   - Verify patients display correctly
   - Test "Send to Accounting Analytics" button
   - Check print functionality
   - Verify payment methods show correctly

## 🛡️ PREVENTION TIPS

1. **Before Major Changes**
   - Create a new branch for experimental features
   - Test thoroughly before merging to main
   - Tag stable versions before making UI changes

2. **Testing Protocol**
   - Always test accounting workflow end-to-end
   - Verify all JavaScript console for errors
   - Check responsive design on different screens
   - Test with real data scenarios

3. **Backup Strategy**
   - Regular commits with descriptive messages
   - Tag stable versions immediately
   - Document what's working in CLAUDE.md

## 📞 EMERGENCY CONTACTS

If recovery fails or you need assistance:
1. Check CLAUDE.md for project context
2. Review git log for recent changes
3. Use git bisect to find problematic commits
4. Restore from Dropbox backups if available

## ✅ VERIFICATION CHECKLIST

After recovery, verify these critical functions:

- [ ] Front desk dashboard loads properly
- [ ] Patient check-ins display correctly
- [ ] "Send to Accounting Analytics" works
- [ ] Export review page shows all data
- [ ] Print reports format correctly
- [ ] CSV exports align properly
- [ ] Payment methods display (not services)
- [ ] Daily summaries calculate correctly
- [ ] No JavaScript errors in console
- [ ] All buttons and links functional

## 🔒 THIS IS YOUR SAFETY NET

This stable version is your guaranteed working baseline. When in doubt, return here.

---
Last Updated: January 23, 2025
Stable Version: v3.2.14-stable-accounting (commit 63cab12)