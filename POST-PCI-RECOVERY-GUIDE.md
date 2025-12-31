# POST-PCI RECOVERY GUIDE
## How to Resume After Crash - Version 3.5.0

### 🚨 QUICK RECOVERY PHRASES FOR CLAUDE

If Claude crashes, use these exact phrases:

1. **"Read the CLAUDE.md in the Be Well website folder version 3.5.0"**
2. **"We just implemented PCI compliance fixes on August 1, 2025"**
3. **"Check VERSION-CHECKPOINT-v3.5.0-PCI-COMPLIANCE.md"**
4. **"The notes require ?direct=true parameter"**

---

## 📋 CURRENT SYSTEM STATE (v3.5.0)

### What's Working:
- ✅ Notes system (requires ?direct=true)
- ✅ All login forms (with autocomplete="off")
- ✅ External links (with rel="noopener")
- ✅ Custom 404 page
- ✅ Sensitive file blocking
- ✅ Staff portal notes link fixed

### What Was Changed Today:
1. **Morning (v3.4.20)**: Fixed notes database issue
2. **Afternoon (v3.5.0)**: Implemented PCI compliance
3. **Just Now**: Fixed staff portal notes link

### Critical Git Commits:
- `1aeca49` - Pre-PCI state (v3.4.20)
- `385104e` - PCI compliance fixes
- `df7c93f` - Staff portal notes fix

---

## 🔧 KEY CONFIGURATIONS

### Notes System:
```javascript
// Desktop must use:
https://bewelllifestylecenters.com/notes.html?direct=true

// Database config:
SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co'
USER_ID = 'admin'
TABLE = 'notes'
```

### PCI Changes Applied:
1. `_redirects` - Blocks /package.json and /.netlify/*
2. Password fields - All have autocomplete="off"
3. External links - All have rel="noopener"
4. `404.html` - Custom error page created
5. `netlify.toml` - 404 configuration added

---

## 🚨 IF SOMETHING BREAKS

### Quick Rollback to Pre-PCI:
```bash
git checkout 1aeca49
git push --force origin main
```

### Selective File Recovery:
```bash
# From backup directory
cp post-pci-backup-v3.5.0-*/notes.html .
cp post-pci-backup-v3.5.0-*/_redirects .
```

### Use Emergency Script:
```bash
./emergency-recovery-complete.sh
# Select appropriate option
```

---

## 📁 BACKUP LOCATIONS

### Today's Backups:
- `critical-config-backups-aug-1-2025/`
- `pci-compliance-backup-*/`
- `pci-target-blank-backup-*/`
- `post-pci-backup-v3.5.0-*/`

### Documentation:
- `VERSION-CHECKPOINT-v3.5.0-PCI-COMPLIANCE.md`
- `PCI-COMPLIANCE-FIXES.md`
- `COMPLETE-SYSTEM-STATE-BACKUP-AUG-1-2025.md`

---

## ⚠️ STILL PENDING

### Cloudflare Configuration:
1. Set minimum TLS to 1.2
2. Add firewall rule for port 53
3. See `CLOUDFLARE-PCI-SETUP.md` for steps

### Other Tasks:
- Configure mobile.bewelllifestylecenters.com subdomain
- Test mobile app on actual devices
- Implement proper password management

---

## 🎯 SYSTEM VERIFICATION

Run these commands to verify system health:
```bash
# Check current version
grep "CURRENT STATUS" CLAUDE.md

# Verify critical files exist
ls -la notes.html 404.html _redirects

# Check recent commits
git log --oneline -5

# Test notes URL
open https://bewelllifestylecenters.com/notes.html?direct=true
```

---

**IMPORTANT**: Everything is stable and working. The PCI changes are safe and tested. No functionality was lost.

**Version**: 3.5.0  
**Date**: August 1, 2025  
**Status**: Production Ready