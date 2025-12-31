# MANDATORY UPDATE PROTOCOL - BE WELL WEBSITE

## 🚨 CRITICAL: This protocol MUST be followed for EVERY update

### 1. VERSION UPDATE (ALWAYS)
- Update version number in ALL relevant files:
  - `/index.html` (meta tag and footer)
  - `/documentation/IT-TECHNICAL-GUIDE.md` (header version)
  - `/CLAUDE.md` (current status section)
  - `/it-dashboard.html` (version badge)
  - Any affected component files

### 2. IT MANUAL DOCUMENTATION (ALWAYS)
- Document EVERY change in `/documentation/IT-TECHNICAL-GUIDE.md`:
  - Problem description
  - Root cause
  - Solution implemented
  - Files modified
  - Recovery commands if applicable
  - Date and version number

### 3. BACKUP REQUIREMENTS (ALWAYS)
Before ANY major change:
```bash
# Create timestamped backup
BACKUP_NAME="backup-$(date +%Y%m%d-%H%M%S)-pre-change"
cp -r . "../backups/$BACKUP_NAME/"

# Commit current state
git add -A
git commit -m "Pre-change backup - $(date)"
git push origin main
```

### 4. SYSTEM CHECKS (AFTER EVERY UPDATE)
Run these checks after EVERY update:
```bash
# Version consistency check
grep -r "v3\." --include="*.html" --include="*.md" | grep -E "(version|Version)" | sort | uniq

# Test critical systems
- [ ] Patient check-in (all locations)
- [ ] Staff portal login
- [ ] IT dashboard access
- [ ] Archive system
- [ ] Front desk dashboard
- [ ] Accounting export
```

### 5. UPDATE CHECKLIST
For EVERY update, complete this checklist:

#### Pre-Update:
- [ ] Create backup with timestamp
- [ ] Note current version number
- [ ] Document what will be changed
- [ ] Commit current state to git

#### During Update:
- [ ] Make changes
- [ ] Update version numbers everywhere
- [ ] Document in IT manual
- [ ] Update CLAUDE.md recovery file

#### Post-Update:
- [ ] Test all affected systems
- [ ] Verify version numbers are consistent
- [ ] Commit with descriptive message
- [ ] Push to GitHub
- [ ] Wait for Netlify deployment
- [ ] Test on live site
- [ ] Update version history page

### 6. VERSION NUMBERING SCHEME
- Major changes: v4.0.0 (new features, breaking changes)
- Feature additions: v3.8.0 (new functionality)
- Bug fixes: v3.7.2 (patches, fixes)
- Critical fixes: v3.7.2-critical

### 7. COMMIT MESSAGE FORMAT
```
[VERSION] Brief description of change

- Detailed change 1
- Detailed change 2
- Files affected: list files
- Testing completed: list tests
- Recovery: how to rollback if needed
```

### 8. RECOVERY INFORMATION
Always document:
- Previous stable version commit hash
- Rollback commands
- Which backup folder contains pre-change state
- Any configuration that might need restoration

### 9. NOTIFICATION REQUIREMENTS
After major updates:
- Update `/version-history.html`
- Add entry to changelog
- Note in IT dashboard alerts if critical

### 10. AUTOMATED CHECKS
These should run automatically:
- Git hooks for version consistency
- Pre-commit backup creation
- Post-push deployment verification

---
**THIS IS MANDATORY - NO EXCEPTIONS**
Created: August 6, 2025
Current Version: v3.7.3