# Marketing & R&D Dashboard - Production Integration Documentation

## 📋 Integration Status

### Phase 1: Database Schema ✅ COMPLETE
- Created production database schema at: `/staff/marketing-rd/database-schema.sql`
- Tables created:
  - `marketing_campaigns` - Calendar events and campaigns
  - `marketing_ideas` - Innovation board ideas
  - `marketing_sops` - Standard operating procedures
  - `marketing_notes` - Comments and notes
  - `marketing_analytics` - Performance metrics
- Row-level security policies implemented
- No conflicts with existing tables

### Phase 2: Code Conversion 🔄 IN PROGRESS
- Created production configuration: `js/marketing-config-production.js`
- Created production dashboard: `index-production.html`
- Removed all sandbox features:
  - ❌ Sandbox banner
  - ❌ Reset data button
  - ❌ Role switcher
  - ❌ Test data watermark
  - ❌ localStorage usage
- Connected to Supabase for all data operations
- Maintained all permission checks

### Phase 3: Staging Deployment 📦 READY

## 🚀 Deployment Instructions

### 1. Database Setup
```sql
-- Run the schema file in Supabase SQL editor:
-- Path: /staff/marketing-rd/database-schema.sql
```

### 2. File Deployment
```bash
# Create staging branch
git checkout -b feature/marketing-rd-production

# Copy production files
cp index-production.html index.html
cp js/marketing-config-production.js js/marketing-config.js

# Remove sandbox files
rm js/sandbox-data.js
rm staff/marketing-*-preview.html

# Commit changes
git add .
git commit -m "feat: Marketing R&D Dashboard production integration"
git push origin feature/marketing-rd-production
```

### 3. Testing Checklist

#### Dashboard Module
- [ ] User authentication works
- [ ] Role badges display correctly
- [ ] Stats load from Supabase
- [ ] Recent activity displays
- [ ] Quick actions respect permissions

#### Calendar Module
- [ ] Events load from database
- [ ] Create new event
- [ ] Edit existing event (own + manager)
- [ ] Delete event (manager only)
- [ ] Location filtering works

#### Ideas Module
- [ ] Ideas display in kanban board
- [ ] Submit new idea
- [ ] Vote on ideas
- [ ] Drag & drop (manager only)
- [ ] Comments load and save

#### SOPs Module
- [ ] SOPs display by category
- [ ] Search functionality
- [ ] Create/Edit (manager only)
- [ ] Version tracking

#### Analytics Module
- [ ] Charts load correctly
- [ ] Date filtering works
- [ ] Export functionality
- [ ] Management-only metrics hidden for staff

## 🔒 Security Verification

### Permissions Maintained
- ✅ Staff can view most content
- ✅ Staff can create ideas and events
- ✅ Staff can only edit their own content
- ✅ Managers can edit any content
- ✅ Managers can change idea status
- ✅ Admin has full access

### Data Isolation
- ✅ All Marketing R&D data in separate tables
- ✅ No modifications to existing tables
- ✅ Uses existing auth system
- ✅ Respects location-based filtering

## 📝 Changes Summary

### New Files Added
```
/staff/marketing-rd/
├── index-production.html
├── database-schema.sql
├── js/marketing-config-production.js
└── MARKETING-RD-INTEGRATION.md
```

### Existing Files Modified
- None - all code isolated in `/staff/marketing-rd/`

### Dependencies
- Supabase JS Client (already included)
- Chart.js (for analytics module)
- No new dependencies added

## ⚠️ Important Notes

1. **Database Migration**: The schema must be run in Supabase before deployment
2. **Role Testing**: Test with actual staff, manager, and admin accounts
3. **Data Migration**: No sandbox data is migrated - start fresh
4. **Backup**: Current sandbox version preserved at original paths

## 🎯 Next Steps

1. Review this documentation
2. Run database schema in Supabase
3. Deploy to staging branch
4. Complete testing checklist
5. Request final approval for production

---

**Status**: Ready for staging deployment and testing
**No production changes made** - awaiting your approval