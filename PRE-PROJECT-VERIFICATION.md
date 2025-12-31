# PRE-PROJECT VERIFICATION CHECKLIST
## Run This Before Starting Any New Project

### CURRENT SYSTEM STATE (August 1, 2025)
- **Version**: 3.5.0 (PCI Compliant)
- **Status**: ✅ FULLY OPERATIONAL
- **Last Verified**: 2:00 PM
- **Last Major Change**: PCI Compliance Implementation

---

## 🔍 VERIFICATION STEPS

### 1. CHECK NOTES SYSTEM
```bash
# Desktop Notes (should show 5 notes)
open https://bewelllifestylecenters.com/notes.html?direct=true

# Mobile App (should show same 5 notes)
open https://bewell-staff-mobile.netlify.app

# Expected Notes:
# 1. GABBY Out of Town
# 2. Order Be Well Uniforms
# 3. ICD Codes
# 4. The Big Shabang
# 5. M- Rowady
```

### 2. CHECK TASK SYSTEM
```bash
# Task Management (should show priority colors: red, orange, blue)
open https://bewelllifestylecenters.com/task-management-v2.html
```

### 3. CHECK DATABASE CONNECTIONS
```bash
# Test Desktop Connection (should show "Connection successful")
open https://bewelllifestylecenters.com/test-desktop-notes.html

# Find All Notes (should show 6 notes total in main database)
open https://bewelllifestylecenters.com/find-all-notes.html
```

### 4. VERIFY CONFIGURATIONS
```javascript
// These values MUST match:
MAIN_DATABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co'
NOTES_TABLE = 'notes'
USER_ID_FOR_NOTES = 'admin'
```

---

## 📸 BACKUP COMMANDS

### Before ANY Changes:
```bash
# 1. Create timestamped backup
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website
cp -r main-working "main-working-backup-$(date +%Y%m%d-%H%M%S)"

# 2. Git commit current state
cd main-working
git add -A
git commit -m "BACKUP: Working state before [PROJECT NAME] - $(date)"
git push

# 3. Note the commit hash
git log -1 --oneline
```

### Create Recovery Point:
```bash
# Tag the current working state
git tag -a "working-state-$(date +%Y%m%d)" -m "Working state verified on $(date)"
git push --tags
```

---

## ⚠️ RED FLAGS - STOP IF YOU SEE:

1. ❌ "Using Local Storage" on notes page
2. ❌ Notes count different between desktop and mobile
3. ❌ Any CORS errors in console
4. ❌ Database connection failures
5. ❌ Missing diagnostic pages (404 errors)

---

## 🚨 CRITICAL FILES TO NEVER DELETE

1. `/main-working/COMPLETE-SYSTEM-STATE-BACKUP-AUG-1-2025.md`
2. `/main-working/NOTES-SYSTEM-FIX-LOG.md`
3. `/main-working/CLAUDE.md`
4. `/main-working/test-desktop-notes.html`
5. `/main-working/find-all-notes.html`

---

## 📋 PROJECT START CHECKLIST

- [ ] Run all verification steps above
- [ ] Confirm all systems show "operational"
- [ ] Create timestamped backup
- [ ] Commit current state to git
- [ ] Tag the working state
- [ ] Document what project you're starting
- [ ] Note any files that will be modified

---

## 🔧 IF SOMETHING BREAKS

1. **Immediate Recovery**:
   ```bash
   git status  # See what changed
   git diff    # See exact changes
   git checkout -- [filename]  # Revert single file
   ```

2. **Full Recovery**:
   ```bash
   # Revert to tagged working state
   git checkout working-state-20250801
   ```

3. **Emergency Recovery**:
   ```bash
   # Use the emergency script
   ./emergency-notes-recovery.sh
   ```

---

**IMPORTANT**: If you cannot access this document, find it at:
`/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/PRE-PROJECT-VERIFICATION.md`

**Last Updated**: August 1, 2025, 11:45 PM
**Created By**: Claude (after extensive debugging session)