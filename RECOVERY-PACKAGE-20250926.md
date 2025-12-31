# 🚨 BE WELL WEBSITE - COMPLETE RECOVERY PACKAGE
**Date**: September 26, 2025 at 9:03 AM ET
**Created For**: Claude Crash Recovery

## IMMEDIATE RECOVERY COMMAND
If Claude crashes, tell the new instance:
```
Read /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/RECOVERY-PACKAGE-20250926.md
```

## BACKUP LOCATION
Complete backup created at:
```
/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/backups/comprehensive-backup-20250926-090349/
```

## KEY DOCUMENTS TO READ

### 1. Current Status
- `CLAUDE.md` - Main recovery file with current status
- `ANTI-ALZHEIMERS-SEPT-25-2025.md` - Yesterday's critical sync fix
- `backups/comprehensive-backup-20250926-090349/ANTI-ALZHEIMERS-COMPLETE-20250926.md` - Today's work

### 2. System Documentation  
- `backups/comprehensive-backup-20250926-090349/SYSTEM-STATE-COMPLETE-20250926.md` - Full system state
- `documentation/IT-TECHNICAL-GUIDE.md` - Complete IT documentation
- `documentation/MANAGER-TRAINING-GUIDE.md` - Operational procedures

### 3. Recovery Instructions
- `CRASH-RECOVERY-INSTRUCTIONS.md` - Step-by-step recovery
- `backups/comprehensive-backup-20250926-090349/BACKUP-COMPLETE-SUMMARY.md` - Backup contents

## TODAY'S WORK SUMMARY (Sept 26, 2025)

### Morning Session - Form Viewer Updates
All patient form viewers were updated between 8:29 AM and 8:42 AM:
- Unified beautiful design across all viewers
- Professional medical form layout
- Full consent text display for audit compliance
- 11 form viewer files updated in `/staff/` directory

### Critical System Status
- ✅ All 3 locations operational (Birmingham, Berkeley, UWM)
- ✅ Patient check-in/checkout working
- ✅ Send to Accounting functional
- ✅ All form viewers updated
- ⚠️ 'notes' column still missing from patient_check_ins table

## YESTERDAY'S CRITICAL FIX (Sept 25, 2025)

### What Broke
Emergency backup button added Sept 24 was overriding localStorage.setItem, breaking sync at all locations.

### What Was Fixed
Disabled problematic scripts:
- `add-emergency-backup.js`
- `bewell-archive-fix-implementation.js`
- `fix-accounting-date.js`
- `fix-service-export-now.js`

Kept enabled:
- `fix-accounting-export-button.js`

### Working Commits
- Current: `c7c41ad4` (Sept 25, 2025 4:35 PM)
- Before Issues: `2e354322` (Sept 24, 2025 6:28 PM)

## QUICK REFERENCE

### Database Connection
```javascript
const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTczNjY4MDMsImV4cCI6MjAzMjk0MjgwM30.KIR5dMepYfqH79qd_rv7cinNl84x4zIrVCPDXJaAxDs'
```

### Live Sites
- Main: https://bewelllifestylecenters.com
- Mobile: https://bewell-staff-mobile.netlify.app
- GitHub: https://github.com/scozzetto/wellbe-biosync-portal

### Emergency Fix Commands
```javascript
// Clear sync issues
localStorage.removeItem('DISABLE_CLOUD_SYNC');
localStorage.removeItem('FORCE_LOCAL_MODE');
localStorage.removeItem('DISABLE_ENHANCED_SYNC');
localStorage.removeItem('LOCAL_ONLY_MODE');
location.reload();
```

## PENDING TASKS
1. Add 'notes' column to patient_check_ins table
2. Clean up disabled scripts from front-desk-dashboard.html
3. Fix accounting sync (currently local-only)
4. Treatment time capture at checkout

## RECOVERY VERIFICATION
After reading this, verify you're in the right place:
```bash
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/
pwd  # Should show the path above
grep "BE-WELL-WEBSITE-2025" CLAUDE.md  # Should find this ID
```

---
**This is the CORRECT Be Well website project**
**Unique ID**: BE-WELL-WEBSITE-2025
**Owner**: Silvio
**Current Version**: v3.10.1