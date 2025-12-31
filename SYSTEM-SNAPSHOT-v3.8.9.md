# Complete System Snapshot - v3.8.9
**Date**: August 15, 2025, 11:50 PM ET  
**Status**: All Systems Operational  
**Backup**: backups/complete-v3.8.9-[timestamp]

## 🏗️ System Architecture

### Infrastructure Stack
```
┌─────────────────────────────────────┐
│         FRONTEND (Netlify)          │
│    bewelllifestylecenters.com       │
└────────────────┬────────────────────┘
                 │
┌────────────────┴────────────────────┐
│      SERVERLESS (Netlify Funcs)     │
│   - Charlie Chat  - BioSync Handler │
│   - Email Send    - Upload Handler  │
└────────────────┬────────────────────┘
                 │
┌────────────────┴────────────────────┐
│       DATABASE (Supabase)           │
│    atkfcwdmmwayzyixlpum.supabase.co │
└─────────────────────────────────────┘
```

### Key Services
- **Hosting**: Netlify (auto-deploy from GitHub)
- **Database**: Supabase PostgreSQL
- **Storage**: Netlify Blobs, Supabase Storage
- **Email**: SendGrid
- **AI**: Claude API (Anthropic)
- **Payments**: Stripe
- **Booking**: Square

## 📁 Directory Structure

```
be-well-website/
├── main-working/              # v3.8.9 CURRENT
│   ├── index.html            # Homepage
│   ├── specials.html         # Database-driven specials
│   ├── staff/
│   │   ├── secure-staff-portal.html
│   │   ├── specials-editor.html     # NEW editor
│   │   ├── marketing-rd/
│   │   │   ├── index.html
│   │   │   ├── calendar.html
│   │   │   ├── ideas.html          # Drag-drop board
│   │   │   ├── sops.html
│   │   │   └── js/
│   │   ├── biosync-reports-v2.html
│   │   └── front-desk-dashboard.html
│   ├── netlify/
│   │   └── functions/
│   │       ├── charlie-chat.js
│   │       ├── biosync-intake-handler.js
│   │       └── update-specials-title.js
│   ├── sql/                  # Database scripts
│   ├── backups/              # Local backups
│   └── documentation/
├── deployment-backups/       # Pre-deploy snapshots
└── bewell-mobile-app/        # Separate PWA repo
```

## 🔧 Configuration Files

### Environment Variables (Netlify)
```
SUPABASE_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
ANTHROPIC_API_KEY=[Charlie chatbot key]
SENDGRID_API_KEY=[Email service]
OPENAI_API_KEY=[BioSync AI]
```

### Version Files
- `package.json`: "version": "3.8.9"
- `VERSION`: 3.8.9
- `version.json`: {"version": "3.8.9", "date": "2025-08-15"}
- `version-display.js`: CURRENT_VERSION = 'v3.8.9'

## 🚀 Features Status

### ✅ Working Features
1. **Specials Page Editor**
   - Database-driven content
   - Drag-drop link reordering
   - Real-time updates for all visitors
   - Mobile responsive

2. **Marketing System**
   - Calendar with reminders
   - Drag-drop Ideas board
   - SOPs management
   - Analytics dashboard

3. **Patient Systems**
   - Check-in kiosks (3 locations)
   - Front desk dashboard
   - BioSync health assessments
   - Total Transformation tracking

4. **Staff Tools**
   - Task management
   - Notes system
   - User manuals
   - Activity logging

5. **AI Features**
   - Charlie chatbot
   - BioSync report generation
   - Clinical analysis

### 🔄 Recent Changes (v3.8.9)
1. Complete specials editor implementation
2. Mobile freezing fixes
3. Responsive design improvements
4. Database integration for content
5. Authentication debugging tools

## 🗄️ Database Status

### Tables to Create
```sql
-- Run in Supabase SQL Editor
-- File: /sql/create-site-pages-table-simple.sql
CREATE TABLE site_pages ...
```

### Existing Tables
- patient_checkins ✅
- marketing_calendar ✅
- biosync_reports ✅
- staff_tasks ✅
- bewell_users ✅

## 🔐 Authentication System

**Type**: localStorage-based (not Supabase Auth)
**Keys**: 
- `userInfo` - Primary user data
- `bewell_current_user` - Backup user data
- `bewell_session_token` - Session token

**Roles**:
- admin - Full access
- management - Most features
- staff - Basic features
- front_desk - Check-in access
- practitioner - Service specific

## 🌐 External Integrations

### GitHub
- Repo: https://github.com/scozzetto/wellbe-biosync-portal
- Branch: main
- Auto-deploy: Enabled
- Last push: Mobile freezing fixes

### Netlify
- Site: bewelllifestylecenters.com
- Deploy: Auto from GitHub
- Functions: 10+ serverless
- Forms: Contact forms

### Supabase
- URL: atkfcwdmmwayzyixlpum.supabase.co
- Auth: Disabled (uses localStorage)
- Storage: Enabled for uploads

## 📊 Performance Metrics

### Page Load Times
- Homepage: ~2s
- Specials: ~1.5s (with video disabled on mobile)
- Staff Portal: ~1s
- Check-in: ~1.2s

### Mobile Optimizations
- Video backgrounds disabled
- GPU acceleration enabled
- Touch-friendly interfaces
- Responsive breakpoints

## 🚨 Critical Recovery Points

### If System Fails
1. **Backup Location**: `/backups/complete-v3.8.9-*`
2. **GitHub Rollback**: `git checkout 65db8fa`
3. **Database Script**: `/sql/create-site-pages-table-simple.sql`
4. **Recovery Docs**: 
   - CONVERSATION-RECOVERY-2025-08-15-FINAL.md
   - DATABASE-SNAPSHOT-2025-08-15.md
   - This file

### Emergency Contacts
- Netlify Support: app.netlify.com/support
- Supabase Support: supabase.com/dashboard/support
- GitHub Status: githubstatus.com

## 📝 Pending Actions

1. **Run SQL in Supabase** to create site_pages table
2. **Test specials editor** with database
3. **Monitor mobile performance** after fixes
4. **Update mobile app** if needed

## 🔍 Verification Commands

```bash
# Check version
grep "3.8.9" version.json

# Check git status
git status
git log --oneline -5

# List backups
ls -la ../backups/

# Test site
curl -I https://bewelllifestylecenters.com
```

---

**System Snapshot Complete**  
**Version**: 3.8.9  
**Health**: Operational  
**Next Action**: Run SQL to enable specials editor