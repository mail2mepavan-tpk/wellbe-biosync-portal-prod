# Be Well LifeStyle Centers - System State Documentation
**Date**: August 15, 2025  
**Version**: v3.8.8  
**Last Backup**: backups/main-working-complete-20250815-221530

## 🚨 CRITICAL RECOVERY INFORMATION

This document contains the complete system state as of August 15, 2025. Use this for crash recovery.

### Quick Recovery Steps
1. Navigate to: `/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/`
2. Check version: `grep "v3\." index.html | head -1` (should show v3.8.8)
3. Restore from backup if needed: `cp -r ../backups/main-working-complete-20250815-221530/* ./`

## 📋 SYSTEM OVERVIEW

### Core Infrastructure
- **Hosting**: Netlify (auto-deploy from GitHub)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Custom localStorage + Supabase
- **File Storage**: Netlify Blobs, Supabase Storage
- **APIs**: Claude AI, OpenAI, SendGrid, Stripe
- **Domains**: 
  - Main: https://bewelllifestylecenters.com
  - Mobile: https://bewell-staff-mobile.netlify.app

### Key Features Status
| Feature | Status | Version | Notes |
|---------|--------|---------|-------|
| Patient Check-in | ✅ Working | v3.5.7 | iPad compatible, all locations |
| Front Desk Dashboard | ✅ Working | v3.5.8 | Real-time sync, color coding |
| BioSync System | ✅ Working | v3.5.17 | AI reports, file uploads |
| Charlie AI Chatbot | ✅ Working | v3.8.0 | Claude 3 Haiku integration |
| Marketing Calendar | ✅ Working | v3.8.7 | Reminders, RLS fixed |
| Ideas Board | ✅ Working | v3.8.8 | Drag-and-drop workflow |
| Specials Admin | ⚠️ Partial | v3.8.8 | localStorage only (no sync) |
| Mobile App | ✅ Working | v3.4.20 | Tasks and notes |
| Total Transformation | ✅ Working | v3.8.2 | Full versioning system |

## 🔄 TODAY'S CHANGES (August 15, 2025)

### 1. Ideas Board Transformation
**File**: `/staff/marketing-rd/js/ideas.js`
- Removed all button-based workflow
- Implemented full drag-and-drop between columns
- Added comment prompts when moving to review
- Visual feedback with `drag-over` class
- Delete restricted to rejected/implemented ideas only

### 2. Marketing Navigation Updates
**Files**: 
- `/staff/marketing-rd/sops.html` - Promotion Workflow moved to first
- `/staff/marketing-rd/index.html` - Instructions before Ideas, renamed to "Marketing Dashboard"

### 3. Specials Page Title Admin
**Files**:
- `/staff/specials-admin.html` - Admin interface (Supabase attempt)
- `/staff/specials-admin-simple.html` - localStorage fallback
- `/specials.html` - Dynamic title loading
- `/debug-specials-title.html` - Debug tool

**Issue**: Only works locally via localStorage. User noted this limitation.

### 4. Authentication Fixes
- Fixed to check both 'role' and 'userRole' in userInfo
- Added URL parameter override (?admin=true)
- Fixed Ideas board permissions (Under Review now 'all')

### 5. Error Resolutions
- Removed sandbox-data.js references (404 errors)
- Fixed Supabase URL typo
- Updated API keys to match config.js

## 🗄️ DATABASE STRUCTURE

### Supabase Projects
1. **Main Database** (atkfcwdmmwayzyixlpum):
   - Authentication
   - Tasks
   - Patient check-ins
   - Marketing calendar
   - BioSync reports

2. **Notes Database** (ecobmlezbqjbmsmhjwgi):
   - Staff notes
   - Separate from main DB

### Key Tables
```sql
-- Patient Check-ins
patient_checkins (
    id, uniqueId, location, firstName, lastName, 
    email, phone, services, secondaryServices, 
    practitioner, firstVisit, status, dateIn, 
    timeIn, timeOut, comments
)

-- Marketing Calendar
marketing_calendar (
    id, title, description, event_type, 
    start_date, end_date, location, created_by
)

-- BioSync Reports
biosync_reports (
    id, patient_name, patient_email, form_data,
    clinical_analysis, report_html, ai_sections,
    version_number, is_current_version
)

-- Ideas (localStorage only)
{
    id, title, description, category, status,
    created_by, created_at, updated_at,
    review_comment, test_results
}
```

## 🔐 AUTHENTICATION SYSTEM

### User Roles
- **admin**: Full access to all features
- **management**: Most features except critical admin
- **staff**: Basic features and viewing
- **front_desk**: Check-in and dashboard access
- **practitioner**: Service-specific access

### Storage Locations
- **Primary**: localStorage ('bewell_current_user', 'userInfo')
- **Session**: sessionStorage (backup)
- **Tokens**: localStorage ('bewell_session_token')

### Common Auth Issues & Fixes
1. **"SecureAuthClient not found"**: Simplified to localStorage checks
2. **Role vs userRole**: System uses both, always check both
3. **Supabase 401**: API key mismatch, check config.js

## 🚀 DEPLOYMENT CHECKLIST

### Pre-Deployment
- [ ] Create timestamped backup
- [ ] Update version numbers (use update-version.sh)
- [ ] Document changes in IT Technical Guide
- [ ] Test locally

### Deployment
```bash
git add -A
git commit -m "[v3.8.8] Drag-and-drop Ideas board, Specials admin"
git push origin main
```

### Post-Deployment
- [ ] Wait 2-3 minutes for Netlify
- [ ] Test on live site
- [ ] Verify all features working
- [ ] Update version-history.html

## 🛠️ TROUBLESHOOTING GUIDE

### Common Issues

#### 1. Ideas Not Moving Between Columns
- Check console for drag/drop errors
- Verify column permissions in ideas.js
- Ensure draggedElement is set properly

#### 2. Specials Title Not Changing Globally
- **Known Issue**: localStorage only affects local browser
- Database integration requires Supabase table setup
- Use debug-specials-title.html to verify

#### 3. Authentication Failures
```javascript
// Quick fix for auth issues
const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
const isAdmin = userInfo.role === 'admin' || userInfo.userRole === 'admin';
```

#### 4. 404 Errors
- Check for sandbox-data.js references (remove them)
- Verify all script paths are correct
- Check Network tab for failed resources

## 📁 FILE STRUCTURE

### Critical Directories
```
main-working/
├── staff/
│   ├── marketing-rd/
│   │   ├── js/
│   │   │   ├── ideas.js (drag-and-drop)
│   │   │   ├── calendar.js
│   │   │   └── dashboard.js
│   │   ├── index.html
│   │   ├── sops.html
│   │   └── calendar.html
│   ├── specials-admin.html
│   └── biosync-reports-v2.html
├── netlify/
│   └── functions/
│       ├── charlie-chat.js
│       ├── biosync-intake-handler.js
│       └── update-specials-title.js
├── backups/
├── sql/
└── documentation/
```

## 🔄 RECOVERY PROCEDURES

### From Backup
```bash
# List available backups
ls -la ../backups/

# Restore specific backup
cp -r ../backups/main-working-complete-20250815-221530/* ./

# Verify restoration
git status
```

### From Git
```bash
# Find stable versions
git log --oneline | grep -E "(stable|working)"

# Checkout specific version
git checkout [commit-hash]

# Or reset to previous state
git reset --hard HEAD~1
```

### Emergency Contacts
- Netlify Support: https://www.netlify.com/support/
- Supabase Support: https://supabase.com/support
- GitHub: https://github.com/scozzetto/wellbe-biosync-portal

## 📊 MONITORING

### Health Checks
1. Patient Check-in: https://bewelllifestylecenters.com/patient-checkin.html?location=Birmingham
2. Staff Portal: https://bewelllifestylecenters.com/secure-staff-portal.html
3. Charlie Chat: Click chat button on homepage
4. BioSync: https://bewelllifestylecenters.com/biosync.html

### Database Queries
```sql
-- Check today's check-ins
SELECT COUNT(*) FROM patient_checkins 
WHERE dateIn = CURRENT_DATE;

-- Recent marketing events
SELECT * FROM marketing_calendar 
ORDER BY created_at DESC LIMIT 10;

-- BioSync report count
SELECT COUNT(*) FROM biosync_reports 
WHERE created_at > NOW() - INTERVAL '7 days';
```

## 🎯 NEXT STEPS

### Immediate Priorities
1. Fix Specials Admin to use database (not just localStorage)
2. Complete marketing module Supabase integration
3. Test all systems after v3.8.8 deployment

### Pending Tasks
- Configure mobile.bewelllifestylecenters.com subdomain
- Implement PDF parsing for BioSync blood work
- Add offline sync to mobile app
- Create comprehensive test suite

## 📝 SESSION NOTES

User started session frustrated about crashes. Requested:
1. ✅ Move Promotion Workflow to first in instructions
2. ✅ Transform Ideas board to drag-and-drop
3. ⚠️ Make Specials title change for all visitors (partial - localStorage only)
4. ✅ Complete backup and documentation update

Key quote: "So does it actually change it on somebody else's computer if they log into my website or is it bullshit?"
- Acknowledged localStorage limitation
- Database integration needed for global changes

---

**Document created**: August 15, 2025, 10:30 PM ET  
**For recovery**: Use this document + backups + CLAUDE.md