# IT Technical Guide - Marketing R&D Dashboard
## Added: January 20, 2025
## Version: 3.8.0

---

## 🚀 Marketing R&D Dashboard Overview

### System Architecture
- **Frontend**: Vanilla JavaScript with Supabase integration
- **Backend**: Supabase (PostgreSQL with RLS)
- **Authentication**: Existing BeWell auth system
- **Deployment**: Netlify auto-deploy from GitHub
- **Location**: `/staff/marketing-rd/`

### Database Tables
```sql
-- Marketing R&D tables in Supabase
marketing_campaigns    -- Calendar events
marketing_ideas        -- Innovation board
marketing_sops         -- Standard procedures
marketing_notes        -- Comments/notes
marketing_analytics    -- Performance metrics
```

### Supabase Connection
```javascript
// Production configuration
SUPABASE_URL: 'https://atkfcwdmmwayzyixlpum.supabase.co'
SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
```

---

## 🔧 Module Status & Configuration

### 1. Dashboard Module (/index.html)
- **Status**: ✅ Production Ready
- **Features**: Real-time stats, recent activity
- **Data Source**: Supabase queries
- **Key Files**: 
  - `js/marketing-config.js` (main config)
  - `js/marketing-auth.js` (permissions)

### 2. Calendar Module (/calendar.html)
- **Status**: ✅ Production Ready
- **Features**: CRUD operations, location filtering
- **Data Source**: `marketing_campaigns` table
- **Key Functions**:
  ```javascript
  loadEvents()     // Fetch from Supabase
  saveEvent()      // Insert/Update
  deleteEvent()    // Delete (managers only)
  ```

### 3. Ideas Module (/ideas.html)
- **Status**: 🔄 Sandbox Mode
- **Features**: Kanban board, voting, drag-drop
- **Data Source**: localStorage (needs conversion)
- **TODO**: Convert to use `marketing_ideas` table

### 4. SOPs Module (/sops.html)
- **Status**: 🔄 Sandbox Mode
- **Features**: Document management, search
- **Data Source**: localStorage (needs conversion)
- **TODO**: Convert to use `marketing_sops` table

### 5. Analytics Module (/analytics.html)
- **Status**: 🔄 Sandbox Mode
- **Features**: Charts, metrics, exports
- **Data Source**: localStorage (needs conversion)
- **TODO**: Convert to use `marketing_analytics` table

---

## 🔐 Security & Permissions

### Role-Based Access
```javascript
// Permission structure
Staff:      View all, create own content
Manager:    Edit any content, change statuses
Admin:      Full access including delete
```

### RLS Policies
All tables have Row Level Security enabled:
- SELECT: All authenticated users
- INSERT: Authenticated with role checks
- UPDATE: Owner or manager/admin
- DELETE: Manager/admin only

### Authentication Flow
1. User logs into staff portal
2. `getCurrentUser()` retrieves session
3. `hasPermission()` checks access
4. RLS enforces backend security

---

## 🛠️ Troubleshooting

### Common Issues

#### 1. Marketing R&D Card Not Visible
```javascript
// Check in console:
document.getElementById('marketing-rd-card')
// Should not be null

// Force display:
document.getElementById('marketing-rd-card').style.display = 'block'
```

#### 2. Supabase Connection Failed
```javascript
// Check Supabase client:
console.log(supabaseClient)
// Should show initialized client

// Test query:
const { data, error } = await supabase
  .from('marketing_campaigns')
  .select('count')
```

#### 3. Permission Denied
- Verify user role in sessionStorage
- Check RLS policies in Supabase
- Ensure auth.jwt() contains role claim

---

## 📦 Deployment Process

### 1. Database Changes
```sql
-- Run in Supabase SQL editor
-- Check: /staff/marketing-rd/database-schema.sql
```

### 2. Code Deployment
```bash
git add staff/marketing-rd/
git commit -m "feat: Marketing R&D updates"
git push origin main
# Netlify auto-deploys
```

### 3. Testing
- Dashboard loads without errors
- Calendar CRUD operations work
- Permissions enforced correctly
- No console errors

---

## 🔄 Maintenance Tasks

### Daily
- Monitor Supabase usage
- Check for error logs
- Verify data sync

### Weekly
- Review analytics data
- Clean up old campaigns
- Check user feedback

### Monthly
- Database optimization
- Security audit
- Performance review

---

## 📋 Recovery Procedures

### If System Crashes
1. Check conversation backup: `CONVERSATION-BACKUP-2025-01-20.md`
2. Verify git status: `git log --oneline -5`
3. Check database tables exist
4. Review CLAUDE.md for context

### To Continue Development
1. Ideas module needs Supabase conversion
2. SOPs module needs Supabase conversion
3. Analytics module needs real data collection
4. All use same pattern as Calendar module

---

## 🔗 Related Documentation
- `/MARKETING-RD-INTEGRATION.md` - Full integration guide
- `/staff/marketing-rd/STAGING-TEST-PLAN.md` - Testing procedures
- `/staff/marketing-rd/database-schema.sql` - Database structure
- `/CONVERSATION-BACKUP-2025-01-20.md` - Session history

---

**Last Updated**: January 20, 2025
**Added By**: Claude (AI Assistant)
**Version**: 3.8.0