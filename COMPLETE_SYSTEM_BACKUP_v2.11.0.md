# COMPLETE SYSTEM BACKUP - Be Well LifeStyle Centers
**Backup Date**: July 15, 2025  
**Version**: v2.11.0-stable-full-system  
**Status**: 🟢 ALL SYSTEMS OPERATIONAL

## 🎯 SYSTEM OVERVIEW

The Be Well LifeStyle Centers website is a comprehensive wellness platform featuring:
- Public-facing website with service information
- Member portal with subscription management
- Staff portal with notes and task management
- Admin dashboard for system oversight
- Inventory management system
- Patient check-in systems for multiple locations
- Analytics and reporting tools

## 💾 BACKUP LOCATIONS

### 1. **GitHub Repository**
- **URL**: https://github.com/scozzetto/wellbe-biosync-portal
- **Branch**: main
- **Auto-deploy**: Yes (via Netlify)

### 2. **Netlify Hosting**
- **Site URL**: https://bewelllifestylecenters.com
- **Site ID**: Available in Netlify dashboard
- **Deploy from**: GitHub main branch
- **Functions**: Serverless backend

### 3. **Dropbox Backup**
- **Path**: `/WEBSITES_SECURE_BACKUP/be-well-website/main-working/`
- **Sync**: CloudStorage integration
- **Purpose**: Local development and backup

### 4. **Supabase Database**
- **URL**: Configured in environment variables
- **Tables**:
  - `tasks` - Task management data
  - `staff_notes` - Notes data (table exists but not currently used)
  - `inventory` - Inventory tracking
  - `improvement_analytics` - Analytics data
  - `checkin_queue` - Patient check-in data

## 🔧 CONFIGURATION DETAILS

### Environment Variables (Netlify)
```
STRIPE_SECRET_KEY=sk_live_[REDACTED]
STRIPE_WEBHOOK_SECRET=whsec_[REDACTED]
SUPABASE_URL=[YOUR_SUPABASE_URL]
SUPABASE_ANON_KEY=[YOUR_SUPABASE_ANON_KEY]
SUPABASE_SERVICE_ROLE_KEY=[YOUR_SUPABASE_SERVICE_KEY]
MEMBER_DATABASE_KEY=[YOUR_MEMBER_KEY]
ADMIN_PASSWORD=[YOUR_ADMIN_PASSWORD]
DROPBOX_ACCESS_TOKEN=[YOUR_DROPBOX_TOKEN]
DROPBOX_REFRESH_TOKEN=[YOUR_DROPBOX_REFRESH_TOKEN]
```

### Stripe Configuration
- **Live Mode**: Active
- **Webhook Endpoint**: https://bewelllifestylecenters.com/.netlify/functions/stripe-webhook
- **Products**:
  - Restore Membership: $149/month
  - Revive Membership: $299/month  
  - Renew Membership: $499/month
  - Total Wellness: $799/month

## 📋 CURRENT SYSTEM STATE

### Working Features:
1. **Notes System**: Using localStorage for reliability
   - Card and List views
   - 5 color themes
   - Search functionality
   - Stores under keys: 'staffNotes' and 'bewell_staff_notes'

2. **Task Management**: Using Supabase for sync
   - Real-time updates across devices
   - Card, List, and Calendar views
   - Priority and category management
   - Staff assignment

3. **Authentication**: Unified system
   - Role-based access (staff, admin, patient)
   - Session management
   - Protected routes

4. **Member Portal**: Full functionality
   - Magic link authentication
   - Credit tracking
   - Service history
   - Membership management

5. **Inventory System**: Cloud-based
   - Real-time stock tracking
   - Low stock alerts
   - Usage history

6. **Check-in Systems**: Two locations
   - Main location: patient-checkin.html
   - UWM location: patient-checkin-uwm.html
   - Queue management dashboards

## 🔄 RECOVERY INSTRUCTIONS

### To Restore from Backup:

1. **Clone Repository**:
   ```bash
   git clone https://github.com/scozzetto/wellbe-biosync-portal.git
   cd wellbe-biosync-portal
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment**:
   - Log into Netlify
   - Set all environment variables listed above
   - Connect to GitHub repository

4. **Database Setup**:
   - Create Supabase project if needed
   - Run SQL scripts in order:
     - `supabase-setup.sql`
     - `supabase-schema-update.sql`
     - `staff-notes-schema.sql`
     - `improvement-analytics-schema.sql`

5. **Deploy**:
   ```bash
   git push origin main
   ```
   Netlify will auto-deploy

### Emergency Local Recovery:

1. **From Dropbox Backup**:
   ```bash
   cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working
   ```

2. **Serve Locally** (for testing):
   ```bash
   python3 -m http.server 8000
   ```

3. **Access at**: http://localhost:8000

## 📝 CRITICAL FILES

### Core System Files:
- `index.html` - Main website
- `auth-system.js` - Authentication system
- `config.js` - Configuration loader
- `notes.html` - Notes system (localStorage)
- `task-management-v2.html` - Task system (Supabase)

### Staff/Admin Portals:
- `staff-portal-clean.html` - Staff dashboard
- `admin-dashboard.html` - Admin controls
- `member-portal.html` - Member area

### Netlify Functions:
- `netlify/functions/stripe-webhook.js` - Payment processing
- `netlify/functions/member-lookup.js` - Member data
- `netlify/functions/member-database.js` - Database ops

### Documentation:
- `CLAUDE.md` - Main system documentation
- `SYSTEM_STATUS.md` - Current status
- `VERSION_CHECKPOINT_v2.11.0_STABLE_FULL_SYSTEM.md` - This version

## 🚨 TROUBLESHOOTING

### Common Issues:

1. **Notes Not Appearing**:
   - Check localStorage keys: 'staffNotes' or 'bewell_staff_notes'
   - Clear browser cache and reload
   - Check browser console for errors

2. **Tasks Not Syncing**:
   - Verify Supabase credentials in Netlify
   - Check network connectivity
   - Review browser console for API errors

3. **Login Issues**:
   - Verify auth-system.js is loaded
   - Check session storage
   - Confirm user credentials

4. **Stripe Webhooks Failing**:
   - Verify webhook secret in Netlify
   - Check Stripe dashboard for errors
   - Review function logs in Netlify

## 🔐 SECURITY NOTES

1. **Never commit secrets to Git**
2. **Always use environment variables**
3. **Keep backups encrypted**
4. **Rotate API keys regularly**
5. **Monitor access logs**

## 📊 DATABASE SCHEMAS

### Tasks Table:
```sql
CREATE TABLE tasks (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    priority TEXT,
    category TEXT,
    due_date DATE,
    assigned_to TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Inventory Table:
```sql
CREATE TABLE inventory (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT,
    quantity INTEGER DEFAULT 0,
    unit TEXT,
    min_stock INTEGER DEFAULT 0,
    location TEXT,
    last_updated TIMESTAMP DEFAULT NOW()
);
```

## 🎯 POST-RECOVERY CHECKLIST

After restoring from backup:

- [ ] Verify all environment variables are set
- [ ] Test member signup flow
- [ ] Confirm staff portal access
- [ ] Check notes functionality
- [ ] Verify task synchronization
- [ ] Test inventory updates
- [ ] Confirm payment processing
- [ ] Check all service pages load
- [ ] Verify authentication works
- [ ] Test check-in systems
- [ ] Review analytics dashboards

---

**BACKUP VERIFIED**: This backup contains all necessary files and configurations to fully restore the Be Well LifeStyle Centers website to its current operational state.