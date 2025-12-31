# CLAUDE CRASH RECOVERY SYSTEM - BE WELL WEBSITE
## 🆘 CRITICAL RECOVERY INFORMATION - v3.9.31 (October 26, 2025)

### 🎯 PROJECT IDENTIFICATION
**PROJECT NAME**: Be Well LifeStyle Centers Website
**UNIQUE ID**: BE-WELL-WEBSITE-2025-V3931
**LAST UPDATE**: October 26, 2025 at 3:44 PM EST
**CURRENT VERSION**: v3.9.31 - Service Management with Add-ons & Variations

### 📍 CRITICAL PATHS
```
MAIN WORKING DIRECTORY: /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/
LIVE WEBSITE: https://bewelllifestylecenters.com
GITHUB REPO: https://github.com/scozzetto/wellbe-biosync-portal
MOBILE APP: https://bewell-staff-mobile.netlify.app
```

### 🔥 CURRENT SESSION STATUS - SERVICE MANAGEMENT SYSTEM
**WHAT WE JUST COMPLETED:**
1. ✅ Fixed Service Management Dashboard with 5 variations per service
2. ✅ Added 5 add-ons per service with variation support  
3. ✅ Fixed delete functionality (services now properly disappear)
4. ✅ Enhanced error handling and logging
5. ⚠️ **PENDING**: Create service_addons database table (404 error still occurring)

**ACTIVE ISSUES:**
- **Database**: `service_addons` table missing (404 error)
- **Solution**: Run SQL script: `/sql/create-service-addons-MANUAL.sql` in Supabase
- **Files Modified**: `staff/service-management.html`

### 🗂️ KEY FILES TO KNOW IMMEDIATELY
```
MAIN FILES:
- index.html (homepage)
- staff/service-management.html (service creation with variations/add-ons)
- book-appointment-new.html (unified booking system)
- staff/unified-staff-manager.html (staff management)

CRITICAL SYSTEMS:
- staff/master-patient-database.html (patient check-ins)
- staff/front-desk-dashboard.html (daily operations)
- cafe-kiosk.html (customer ordering)
- staff/cafe-pos.html (staff café orders)

SQL SCRIPTS:
- sql/create-service-addons-MANUAL.sql (NEEDS TO BE RUN)
- sql/create-unified-staff-table.sql (staff management)

RECOVERY FILES:
- CLAUDE.md (main recovery file)
- CRASH-RECOVERY-SYSTEM.md (this file)
```

### 💾 BACKUP LOCATIONS
```
CURRENT BACKUP: /backups/complete-system-backup-20251026-154435/
PREVIOUS BACKUPS: /backups/ (multiple dated folders)
GIT REPOSITORY: All changes committed to GitHub
DROPBOX SYNC: Real-time backup via Dropbox
```

### 🛠️ SERVICE MANAGEMENT SYSTEM DETAILS
**CURRENT STRUCTURE:**
- **Service Name**: Text field
- **Service Variations (5)**: Each with name + price
  - Example: "60-minute ($95)", "90-minute ($135)", "Deep tissue ($150)"
- **Add-ons/Enhancements (5)**: Each with name + variation + price  
  - Example: "Hot Stone", "Small/Medium/Large", "$25"
- **Standard Fields**: Locations, payments, insurance, cancellation policy

**TECHNICAL IMPLEMENTATION:**
- Grid layouts: Variations (2fr 1fr), Add-ons (2fr 1.5fr 1fr)
- JavaScript functions: `getServiceVariations()`, `getServiceAddons()`
- Database: Stores variations as JSON array, add-ons in separate table
- Edit/Delete: Fixed with proper service ID quoting and is_active filtering

### 🔧 IMMEDIATE ACTIONS NEEDED
1. **Create Database Table**:
   ```sql
   -- Run this in Supabase SQL Editor:
   -- Copy content from: /sql/create-service-addons-MANUAL.sql
   ```

2. **Verify Service Management**:
   - Test creating service with variations
   - Test adding add-ons  
   - Test edit/delete functionality

3. **Check Integration**:
   - Booking system should load add-ons from database
   - Staff portal should show all services properly

### 🚨 CRASH RECOVERY STEPS
**IF CLAUDE CRASHES, DO THIS:**
1. Read this file first (CRASH-RECOVERY-SYSTEM.md)
2. Read main CLAUDE.md for full project context
3. Check latest commit in Git: `git log --oneline -5`
4. Verify working directory: `pwd` should show main-working folder
5. Check service management status: Open staff/service-management.html

### 🗃️ DATABASE STATUS
**SUPABASE CONNECTION:**
- URL: https://atkfcwdmmwayzyixlpum.supabase.co
- Tables: services ✅, staff_unified ✅, service_addons ❌ (needs creation)
- Authentication: Working
- API Keys: In environment variables

**CRITICAL TABLES:**
- `services`: Main service catalog ✅
- `service_addons`: Add-ons (MISSING - causing 404)
- `staff_unified`: Staff management ✅
- `patient_check_ins`: Check-in system ✅

### 📊 RECENT COMMITS
```
ef5ea9de - Fix service delete functionality and create manual SQL script
678883c6 - Fix service management edit/delete and JavaScript syntax issues  
fc9148a5 - Replace Duration Options with Service Variations (5 fields)
fd05a809 - Change add-ons from Duration to Variation with pricing
1adcf2f0 - Fix add-ons interface: 5 fixed fields instead of dynamic ones
```

### 🎯 USER REQUIREMENTS IMPLEMENTED
- ✅ 5 service variations per service (not duration)
- ✅ 5 add-ons per service with variations and pricing  
- ✅ Fixed field layout (not dynamic add/remove)
- ✅ Clean grid interface matching design
- ✅ Edit/delete functionality working
- ⚠️ Database table creation pending

### 🔍 DEBUGGING INFO
**CONSOLE MESSAGES TO LOOK FOR:**
- "Loading services from database..." (should show count)
- "service_addons table not found - using form-based add-ons" (expected until table created)
- "Editing service with ID:" (when clicking edit)
- "Deleting service with ID:" (when clicking delete)

**ERROR PATTERNS:**
- 404 on service_addons = Missing database table
- "Invalid or unexpected token" = JavaScript syntax error (fixed)
- Services reappearing after delete = is_active filter issue (fixed)

### 📱 MOBILE & INTEGRATION STATUS
- **Mobile App**: Separate repository, working
- **Booking System**: Unified at /book-appointment-new.html
- **Payment**: Stripe integration active
- **Email**: Netlify forms and notifications working
- **Real-time**: Supabase subscriptions active

### 🎲 NEXT STEPS AFTER RECOVERY
1. Create service_addons database table
2. Test complete service creation workflow
3. Verify booking system integration
4. Test mobile app connectivity
5. Check payment processing flow

---
**🆘 EMERGENCY CONTACT**: If all else fails, check /CLAUDE.md and latest backup folders
**📅 LAST UPDATED**: October 26, 2025 at 3:44 PM EST by Claude
**🔄 VERSION**: v3.9.31 - Service Management Complete with Variations & Add-ons