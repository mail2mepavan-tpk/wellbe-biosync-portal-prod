# 🚨 CRASH RECOVERY - TT Launch Status
**Date**: August 31, 2025 @ 9:33 AM EDT
**Session**: TT Reports Go-Live Implementation

## 🎯 CURRENT STATUS
- ✅ **Code Deployed**: All TT Reports code pushed to GitHub/Netlify
- ✅ **TinyMCE Integration**: Email marketing rich text editor complete
- ⏳ **Awaiting Configuration**: Need Netlify env vars + Supabase migration
- 🔒 **Safety**: NO existing forms modified (all in `/tt/` directories)

## 📍 WHERE WE LEFT OFF
Just completed:
1. Created complete TT Reports automation system
2. Added TinyMCE to email marketing
3. Deployed 5 commits to production
4. Created all documentation and checklists

Next steps needed:
1. Set Netlify environment variables
2. Run Supabase migration
3. Smoke test the system

## 🗂️ KEY FILES CREATED

### TT Reports System
```
assets/tt/
├── css/print.css
├── disclaimer.html
├── lookups/symptom-to-ingredients.json
└── templates/report.html

netlify/functions/tt/
├── generate-report.js
├── get-report.js
└── list-reports.js

sql/tt/
├── 001_create_tt_tables.sql
└── test-patient-lookup.sql

staff/tt/
└── report-viewer.html (with auth + auto-populate)
```

### Documentation
- `CLAUDE_REPORT_GUIDE.md` - Operational rules (DO NOT modify forms)
- `TT-GO-LIVE-CHECKLIST.md` - Step-by-step deployment guide
- `TT-INTEGRATION-EXAMPLES.md` - 5 ways to add TT links
- `TT-DEPLOYMENT-SUCCESS.md` - Post-deployment reference

### Email Marketing
- `/staff/email-marketing.html` - TinyMCE integrated
- Changed contenteditable div to textarea
- Updated all content get/set functions

## 🔐 CONFIGURATION NEEDED

### Netlify Environment Variables
```
SUPABASE_URL = https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_SERVICE_ROLE_KEY = [Get from Supabase → Settings → API → Service role key]
```

### Supabase Migration
```sql
-- File: sql/tt/001_create_tt_tables.sql
create table if not exists tt_reports (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  created_at timestamptz default now(),
  created_by text default 'system',
  html text not null,
  json jsonb not null,
  week integer default 1,
  notes text
);

alter table if exists patients
  add column if not exists tt_latest_report_id uuid,
  add column if not exists tt_report_ids uuid[] default '{}',
  add column if not exists tt_first_clinical_service_completed boolean default false,
  add column if not exists tt_first_clinical_service_date date;

create index if not exists idx_tt_reports_patient_id on tt_reports(patient_id);
```

## 🧪 TEST COMMANDS
```bash
# After config, replace YOUR-UUID with real patient UUID

# Generate report
curl -X POST https://bewelllifestylecenters.com/.netlify/functions/tt/generate-report \
  -H "Content-Type: application/json" \
  -d '{"patientId":"YOUR-UUID","week":1}'

# List reports  
curl https://bewelllifestylecenters.com/.netlify/functions/tt/list-reports?patientId=YOUR-UUID

# UI Test
https://bewelllifestylecenters.com/staff/tt/report-viewer.html
```

## 🚨 QUICK RECOVERY COMMANDS
If Claude crashes, run these to verify state:

```bash
cd "/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working"

# Check git status
git status
git log --oneline -5

# Verify TT files exist
ls -la assets/tt/templates/
ls -la netlify/functions/tt/
ls -la staff/tt/

# Check current deployment
grep -n "TT Reports" TT-GO-LIVE-CHECKLIST.md
```

## 🎯 GO-LIVE CHECKLIST STATUS
- [ ] 1. Netlify env vars set
- [ ] 2. Supabase migration run
- [ ] 3. Smoke tests pass

## 🔄 ROLLBACK (if needed)
```bash
# Quick disable without removing code
mv staff/tt/report-viewer.html staff/tt/report-viewer.disabled.html
git add -A && git commit -m "chore(tt): temporarily disable viewer"
git push
```

## 📝 IMPORTANT NOTES
1. **Authentication**: Report viewer requires staff role (admin/staff/manager)
2. **No Forms Modified**: All individual service forms remain untouched
3. **Isolated System**: Everything in `/tt/` directories
4. **Report Template**: 10-section canonical structure (no emojis)
5. **Safety First**: Service role key bypasses RLS

---
**Recovery Point**: Code deployed, awaiting configuration. Resume at "GO-LIVE CHECKLIST".