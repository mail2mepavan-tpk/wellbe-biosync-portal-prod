# 🛡️ COMPREHENSIVE SYSTEM BACKUP v2.9.5
## CAFÉ CHART FIXES COMPLETE - COMPLETE RECOVERY DOCUMENTATION

**Backup Date**: July 12, 2025 - 3:24 PM EST  
**Git Tag**: v2.9.5-cafe-chart-fixes  
**Commit Hash**: ea17959  
**Status**: ✅ STABLE PRODUCTION VERSION - CAFÉ CHART FULLY WORKING

---

## 🎯 **CRITICAL RECOVERY INFORMATION**

### **Git Repository Recovery**
```bash
# Restore to this exact stable version
git checkout v2.9.5-cafe-chart-fixes
git reset --hard ea17959

# Alternative: Clone fresh from this version
git clone https://github.com/scozzetto/wellbe-biosync-portal.git
cd wellbe-biosync-portal
git checkout v2.9.5-cafe-chart-fixes
```

### **Last Known Working State**
- **Café Revenue Chart**: ✅ FULLY FIXED - Date routing and offset issues resolved
- **Improvement Analytics**: ✅ FIXED - No more RLS errors
- **Patient Retention Analytics**: ✅ Working perfectly
- **Front Desk Dashboard**: ✅ Stable and operational
- **Inventory Management**: ✅ All vendors and items functional
- **Check-in System**: ✅ iPad interface optimized
- **Member Portal**: ✅ Stripe integration working
- **Website**: ✅ Live at bewelllifestylecenters.com

---

## 🎯 **LATEST FIXES COMPLETED (v2.9.5)**

### **Café Revenue Chart Fixes:**
1. **Date Routing Fix** - Chart now uses selected date instead of today's date
2. **Date Offset Fix** - Labels now correctly match data (no more off-by-one day)
3. **Color Change** - Changed from yellow to dark pink (#DB2777)
4. **Day-by-Day Analysis** - Perfect comparative analysis by week/month/year

### **Technical Fixes:**
- Fixed `getCafeRevenueData()` function date parsing
- Replaced `new Date(row.date)` with manual string parsing
- Eliminated timezone conversion issues
- Chart tooltips now show correct dates and revenues

---

## 🗂️ **SUPABASE DATABASE BACKUP**

### **Critical Tables to Restore**
1. **daily_improvement_insights** (NEW - No RLS issues)
   - Replacement for problematic improvement_analytics table
   - Contains: entry_date, service_type, neglected_areas, improvements_needed, things_done_right

2. **retention_analytics** (Core patient data)
   - Contains: date, service, patient metrics, café revenue
   - Updated with café chart functionality

3. **staff_accounts** (Authentication system)
   - Contains: usernames, roles, permissions

### **SQL Scripts for Recovery**
- **fix-rls-improvement-analytics-final.sql** - Creates daily_improvement_insights table
- **supabase-retention-analytics.sql** - Main analytics database schema
- **supabase-staff-auth-fix.sql** - Staff authentication system

### **Supabase Project Recovery**
```
Project URL: https://qjzebumdkhosqrxjzygo.supabase.co
Anon Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFqemVidW1ka2hvc3FyeGp6eWdvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTk1MDExMzAsImV4cCI6MjAzNTA3NzEzMH0.a8EiLPLfUuyhqWLfOUL_vSRGN_dh89-nJfAUfnU1Frg
```

---

## 🚀 **NETLIFY DEPLOYMENT BACKUP**

### **Site Configuration**
- **Site Name**: bewelllifestylecenters
- **Custom Domain**: bewelllifestylecenters.com
- **GitHub Repository**: https://github.com/scozzetto/wellbe-biosync-portal
- **Branch**: main
- **Build Command**: (none - static site)
- **Publish Directory**: / (root)

### **Environment Variables**
```
SUPABASE_URL=https://qjzebumdkhosqrxjzygo.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### **Netlify Functions**
1. stripe-webhook.js - Stripe payment processing
2. member-lookup.js - Member portal authentication
3. salesforce-sync.js - Salesforce integration
4. checkin-sync.js - Patient check-in synchronization
5. staff-manager.js - Staff account management
6. dropbox-manager.js - File backup system

---

## 🐳 **DOCKER BACKUP INFORMATION**

### **GitLab CE Self-Hosted Server**
- **Container ID**: e22574eb794e
- **Image**: gitlab/gitlab-ce:latest
- **Status**: Running on localhost
- **Data Volume**: /srv/gitlab
- **Latest Backup**: 1752348252_2025_07_12_18.1.1_gitlab_backup.tar

### **Docker Recovery Commands**
```bash
# Check GitLab container status
docker ps | grep gitlab

# Restart GitLab if needed
docker restart e22574eb794e

# Full GitLab backup
docker exec -t e22574eb794e gitlab-backup create

# Restore GitLab from backup
docker exec -it e22574eb794e gitlab-backup restore TIMESTAMP=1752348252_2025_07_12_18.1.1
```

---

## 📦 **DROPBOX BACKUP LOCATIONS**

### **Automatic Backup System**
- **Base Path**: `/Users/silviomac/Library/CloudStorage/Dropbox/Apps/bewellbe-data-sync/bewellbe-data/`
- **Latest Backup**: auto-backup-2025-07-12T15-18-14
- **Session Backup**: session-2025-07-12T15-18-15

### **Manual Backup Triggers**
```bash
# Force immediate backup
/Users/silviomac/wellbe/scripts/auto-backup.sh

# Session state backup
/Users/silviomac/wellbe/scripts/session-backup.sh
```

---

## 💳 **STRIPE CONFIGURATION BACKUP**

### **Payment Links (DO NOT CHANGE)**
- **Restore ($149)**: https://buy.stripe.com/eVq6oI3KEbHrais8DtgQE01
- **Revive ($299)**: https://buy.stripe.com/14A8wQepi5j362c7zpgQE02
- **Renew ($499)**: https://buy.stripe.com/bJe9AU2GAeTD8akbPFgQE03
- **Total Wellness ($799)**: https://buy.stripe.com/fZu8wQ80U6n776gf1RgQE04

### **Webhook Configuration**
- **Endpoint**: https://bewelllifestylecenters.com/.netlify/functions/stripe-webhook
- **Events**: customer.subscription.created, customer.subscription.updated, checkout.session.completed
- **Secret**: whsec_... (stored in Netlify environment variables)

---

## 📋 **SYSTEM ARCHITECTURE SUMMARY**

### **Frontend (Static Site)**
- **Framework**: Pure HTML/CSS/JavaScript
- **Deployment**: Netlify CDN
- **Domain**: bewelllifestylecenters.com

### **Backend Services**
- **Database**: Supabase PostgreSQL
- **Payments**: Stripe
- **Authentication**: Custom staff portal system
- **File Storage**: Dropbox integration

### **Key Functional Areas**
1. **Main Website** - index.html (service pages, booking, café)
2. **Patient Check-in** - patient-checkin.html (iPad kiosk interface)
3. **Front Desk Dashboard** - front-desk-dashboard.html (staff management)
4. **Analytics** - patient-retention-analytics.html (business intelligence with café chart)
5. **Inventory** - simple-inventory.html (vendor management)
6. **Member Portal** - member-portal.html (customer access)
7. **Staff Portal** - staff-auth.html (employee systems)

---

## 🚨 **EMERGENCY RECOVERY PROCEDURES**

### **If Website Goes Down**
1. Check Netlify deployment status
2. Verify GitHub repository is accessible
3. Re-deploy from v2.9.5-cafe-chart-fixes tag
4. Verify DNS settings for bewelllifestylecenters.com

### **If Database Issues Occur**
1. Check Supabase project status
2. Run SQL backup scripts in this order:
   - supabase-retention-analytics.sql
   - fix-rls-improvement-analytics-final.sql
   - supabase-staff-auth-fix.sql
3. Verify table permissions and RLS policies

### **If Payment Processing Fails**
1. Check Stripe webhook status
2. Verify Netlify environment variables
3. Test stripe-webhook.js function
4. Confirm payment links are active

### **If Docker/GitLab Issues**
1. Check container status: `docker ps`
2. Restart GitLab: `docker restart e22574eb794e`
3. Access GitLab admin: http://localhost
4. Restore from GitLab backup if needed

---

## 📞 **CRITICAL CONTACT INFORMATION**

### **Service Providers**
- **Netlify**: https://app.netlify.com/sites/bewelllifestylecenters
- **Supabase**: https://app.supabase.com/project/qjzebumdkhosqrxjzygo
- **Stripe**: https://dashboard.stripe.com/
- **GitHub**: https://github.com/scozzetto/wellbe-biosync-portal
- **Dropbox**: Apps/bewellbe-data-sync

### **Recovery Commands Quick Reference**
```bash
# Git recovery
git checkout v2.9.5-cafe-chart-fixes

# Force backup
/Users/silviomac/wellbe/scripts/auto-backup.sh

# Check system status
docker ps | grep gitlab
curl https://bewelllifestylecenters.com/

# Redeploy to Netlify
git push origin main
```

---

## ✅ **VERIFICATION CHECKLIST**

- [✅] Git tag v2.9.5-cafe-chart-fixes created and pushed
- [✅] GitHub repository is accessible and current
- [✅] Netlify site is live and responding
- [✅] Supabase database is operational
- [✅] Café revenue chart fully working (date routing and offset fixed)
- [✅] Improvement analytics RLS error is fixed
- [✅] Docker GitLab container is running and backed up
- [✅] Dropbox backups are current
- [✅] Stripe payments are functional
- [✅] All SQL scripts are documented and available

---

## 🎯 **THIS IS YOUR STABLE RECOVERY POINT**

**If ANYTHING goes wrong, use this version tag to restore everything:**
```bash
git checkout v2.9.5-cafe-chart-fixes
```

**Every single system component is documented above for complete recovery.**

### **Latest Session Context for Claude Restart:**
- **Project**: Be Well Lifestyle Centers (WELLBE-BIOSYNC-2025)
- **Working Directory**: `/Users/silviomac/wellbe`
- **Last Task**: Fixed café revenue chart date offset issue
- **Status**: All systems operational, ready for production
- **Next Steps**: System ready for any future enhancements

---

**Last Updated**: July 12, 2025 - 3:24 PM EST  
**Next Backup**: Automatic every 30 minutes via cron job  
**Status**: 🟢 ALL SYSTEMS OPERATIONAL - CAFÉ CHART FULLY FIXED