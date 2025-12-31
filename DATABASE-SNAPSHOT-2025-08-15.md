# Database Snapshot - August 15, 2025
**Version**: v3.8.9  
**Supabase Project**: atkfcwdmmwayzyixlpum.supabase.co

## 🗄️ Database Tables Documentation

### 1. site_pages (NEW - Created Today)
**Purpose**: Content management for editable pages
**Status**: Need to create in Supabase

```sql
CREATE TABLE IF NOT EXISTS site_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  hero_image_url TEXT,
  cta_text TEXT,
  cta_url TEXT,
  links JSONB NOT NULL DEFAULT '[]'::jsonb,
  settings JSONB DEFAULT '{}'::jsonb,
  updated_by TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Disable RLS for localStorage auth
ALTER TABLE site_pages DISABLE ROW LEVEL SECURITY;
```

**Initial Data**:
```json
{
  "slug": "specials",
  "title": "Specials For Someone Special",
  "subtitle": "Exclusive offers for our valued clients",
  "links": [
    {"label": "Massage Special", "url": "https://book.squareup.com/..."},
    {"label": "Chiropractic Special", "url": "https://book.squareup.com/..."},
    {"label": "IV Specials", "url": "https://book.squareup.com/..."},
    {"label": "Dry Needling Special", "url": "https://book.squareup.com/..."},
    {"label": "Cupping Special", "url": "https://book.squareup.com/..."},
    {"label": "Colon Hydro Special", "url": "https://book.squareup.com/..."}
  ]
}
```

### 2. patient_checkins
**Purpose**: Front desk check-in system
**Status**: Existing, working

Key fields:
- location (Birmingham, Berkley, UWM)
- firstName, lastName, email, phone
- services, secondaryServices
- practitioner
- firstVisit
- status, dateIn, timeIn, timeOut

### 3. marketing_calendar
**Purpose**: Marketing events and campaigns
**Status**: Existing, working

Key fields:
- title, description
- event_type (campaign, special, holiday, promotion, event)
- start_date, end_date
- location
- created_by

### 4. marketing_campaigns
**Purpose**: Marketing campaigns (separate from calendar)
**Status**: Existing

### 5. biosync_reports
**Purpose**: BioSync health assessments
**Status**: Existing, working

Key fields:
- patient_name, patient_email
- form_data (JSONB)
- clinical_analysis
- report_html
- version_number, is_current_version

### 6. biosync_patients
**Purpose**: BioSync patient registry
**Status**: Existing

### 7. staff_tasks
**Purpose**: Task management system
**Status**: Existing

### 8. tt_intakes
**Purpose**: Total Transformation intakes
**Status**: Existing with versioning

### 9. bewell_users
**Purpose**: User authentication
**Status**: Existing

### 10. activity_logs
**Purpose**: System activity tracking
**Status**: May need recreation if missing

## 🔐 Authentication System

Be Well uses **localStorage authentication**, not Supabase Auth:
- Primary key: `userInfo` or `bewell_current_user`
- Contains: username, email, role, location
- Roles: admin, management, staff, front_desk, practitioner

## 📊 Key Relationships

1. **Check-ins ↔ Locations**: Filtered by location
2. **Marketing Events ↔ Users**: created_by tracking
3. **BioSync ↔ Versions**: Parent-child versioning
4. **Tasks ↔ Users**: Assigned by email

## 🚨 Critical Notes

1. **RLS Policies**: Most tables have RLS disabled due to localStorage auth
2. **Time Zones**: Use local dates for user-facing features
3. **Permissions**: Check both 'role' and 'userRole' fields
4. **JSON Fields**: links, form_data, settings use JSONB type

## 📁 SQL Scripts Available

Located in `/sql/` directory:
- `create-site-pages-table.sql` - Full version with RLS
- `create-site-pages-table-simple.sql` - Simple version without RLS
- `update-site-pages-remove-cta.sql` - Remove Book Now button
- `create-activity-logs-from-scratch.sql` - Recreate activity logs
- `fix-marketing-rls-instructions.md` - RLS troubleshooting

## 🔄 Backup Commands

```bash
# Backup specific table
pg_dump $DATABASE_URL -t site_pages > site_pages_backup.sql

# Backup entire database
pg_dump $DATABASE_URL > bewell_full_backup_$(date +%Y%m%d).sql
```

## 🌐 Supabase Connection

```javascript
const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
```

---

**Note**: Always test database changes in a development environment first!