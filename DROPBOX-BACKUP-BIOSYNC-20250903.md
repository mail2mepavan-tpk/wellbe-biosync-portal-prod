# DROPBOX BACKUP REFERENCE - BIOSYNC PDF VISION ANALYSIS
**Date**: September 3, 2025  
**Time**: 12:35 PM ET  
**Version**: 3.9.12  
**Location**: Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/

## 📦 BACKUP CONTENTS

### Primary Backup Location
```
/backups/biosync-working-20250103-123340/
```

### Files Backed Up
- All `biosync-*` functions (135 files)
- Frontend orchestrator: `js/biosync-ai-direct.js`
- Configuration: `netlify.toml`
- All BioSync documentation (*.md files)

## 🔑 KEY FILES TO RESTORE

### If Vision Analysis Breaks
```bash
# Core vision files
cp backups/biosync-working-20250103-*/biosync-ai-vision.js netlify/functions/
cp backups/biosync-working-20250103-*/biosync-ai-hybrid-v3.js netlify/functions/
cp backups/biosync-working-20250103-*/biosync-ai-direct.js js/
```

### If Everything Breaks
```bash
# Full restoration
cp -r backups/biosync-working-20250103-*/* .
```

## 📋 WORKING STATE SUMMARY

### What Was Achieved
1. **Vision Analysis**: Claude can now read scanned PDFs
2. **Error Handling**: All 502 errors fixed with JSON responses
3. **Timeouts**: 20-second protection on all calls
4. **Fallbacks**: 4-layer system ensures something always works

### Current Flow
```
1. biosync-ai-vision.js (Claude Vision for scanned PDFs)
   ↓ (if fails)
2. biosync-ai-hybrid-v3.js (Text extraction + AI)
   ↓ (if fails)
3. biosync-pdf-analyzer-simple.js (Basic acknowledgment)
   ↓ (if fails)
4. biosync-ai-run-background-fixed.js (Original working version)
```

### Amanda Blaine's Report
- ID: `1b19c0d1-785c-4c84-b92a-355f75fdddb3`
- Submission: `biosync-1756832827473-bfonbbnxs`
- File: "Lab work.pdf" (scanned image)
- Status: Ready for vision analysis

## 🚀 GIT REFERENCE

### Key Commits
```bash
# Vision implementation
git checkout bcb4b3d -- netlify/functions/biosync-ai-vision.js

# Hybrid v3 with error handling
git checkout a8fd663 -- netlify/functions/biosync-ai-hybrid-v3.js

# Documentation
git checkout 8f70c21 -- BIOSYNC*.md
```

### Last Working State
- Commit: `8f70c21`
- Message: "Add BioSync PDF analysis documentation"
- Date: September 3, 2025

## 🔧 CONFIGURATION

### Required in Netlify
```
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
SUPABASE_URL=https://...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### Function Timeouts
```toml
[functions."biosync-ai-vision"]
  timeout = 26
  memory = 1024

[functions."biosync-ai-hybrid-v3"]
  timeout = 26
  memory = 1024
```

## 📝 REPORT FORMAT SPEC

### Be Well BioSync™ Structure
1. Overall Summary (≤5 sentences)
2. Abnormal Findings (High/Low tables)
3. Other Notable Results
4. Recommended Next Steps:
   - Diagnostics/Testing
   - Lifestyle/Nutrition
   - Be Well Services
   - Next Step (single action)
5. Disclaimer

### Style Rules
- Professional medical office tone
- NO emojis
- Clean HTML formatting
- Include all reference ranges
- Map to Be Well services

## 🆘 RECOVERY PROCEDURES

### If Claude Says "I don't know what you did"
1. Show this file: `DROPBOX-BACKUP-BIOSYNC-20250903.md`
2. Reference: `ANTI-ALZHEIMERS-BIOSYNC-PDF-COMPLETE.md`
3. Check backup: `/backups/biosync-working-20250103-*/`
4. Review git log: `git log --oneline -20`

### Quick Test
```bash
curl -X POST https://bewelllifestylecenters.com/.netlify/functions/biosync-ai-vision \
  -H "Content-Type: application/json" \
  -d '{"report_id": "1b19c0d1-785c-4c84-b92a-355f75fdddb3"}'
```

## ✅ VERIFICATION CHECKLIST

### System Health
- [ ] Vision endpoint returns 405 on GET
- [ ] Hybrid v3 has timeout protection
- [ ] Frontend handles non-JSON responses
- [ ] All functions have JSON headers

### Documentation Updated
- [ ] CLAUDE.md shows v3.9.12
- [ ] Version history has new entry
- [ ] IT Technical Guide updated
- [ ] Anti-Alzheimer's doc created

### Backup Complete
- [ ] Local backup created
- [ ] Git commits pushed
- [ ] Dropbox synced
- [ ] Recovery tested

---
**This represents the WORKING STATE of BioSync PDF Vision Analysis as of September 3, 2025**