# COMPLETE BE WELL SYSTEM STATE - AUGUST 1, 2025
## CRITICAL: THIS IS THE WORKING STATE - DO NOT MODIFY WITHOUT BACKING UP

### SYSTEM VERSION: 3.4.20
### MOBILE APP VERSION: 1.2.5
### STATUS: ✅ FULLY OPERATIONAL

---

## 🚨 CRITICAL DATABASE CONFIGURATION

### MAIN DATABASE (PRODUCTION)
```javascript
// THIS IS THE ONLY DATABASE THAT WORKS FOR BOTH DESKTOP AND MOBILE
const MAIN_DATABASE = {
  url: 'https://atkfcwdmmwayzyixlpum.supabase.co',
  key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
};
```

### SECONDARY DATABASE (DO NOT USE - CORS BLOCKED)
```javascript
// WARNING: This database is CORS blocked from bewelllifestylecenters.com
const NOTES_DATABASE_BLOCKED = {
  url: 'https://ecobmlezbqjbmsmhjwgi.supabase.co',
  key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjb2JtbGV6YnFqYm1zbWhqd2dpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjE4NDQyNTAsImV4cCI6MjAzNzQyMDI1MH0.cEBqPURjQXjJqQUZP6tFKTYTRVSPGIBNfLt8WgA8PUw'
};
```

---

## 📁 CRITICAL FILES AND THEIR STATES

### 1. DESKTOP NOTES (/main-working/notes.html)
**Git Commit**: 1aeca49
**Status**: WORKING with ?direct=true parameter
**Key Configuration**:
```javascript
// Lines 509-510
const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';

// Line 518
let USER_ID = 'default-user';

// Line 531 (Direct mode)
USER_ID = 'admin'; // Critical for direct mode

// Line 583 (Normal mode)
USER_ID = 'admin';

// Line 623 (Connection test)
const { data, error } = await supabase.from('notes').select('count').limit(1);

// Line 657 (Load notes)
.from('notes')
.eq('user_id', USER_ID)
.eq('is_deleted', false)
```

### 2. MOBILE APP (/bewell-mobile-app/index.html)
**Git Commit**: d19d75a
**Status**: WORKING
**Key Configuration**:
```javascript
// Lines 386-387
const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';

// Lines 390-391
const SUPABASE_NOTES_URL = SUPABASE_URL;
const SUPABASE_NOTES_KEY = SUPABASE_KEY;

// Line 642
`${SUPABASE_NOTES_URL}/rest/v1/notes?user_id=eq.admin&is_deleted=eq.false&order=created_at.desc`
```

---

## 🗄️ DATABASE SCHEMA

### NOTES TABLE (in main database)
```sql
Table: notes
Columns:
- id (uuid, primary key)
- user_id (text) - MUST BE 'admin' for current notes
- title (text)
- content (text)
- color (text) - values: 'yellow', 'pink', 'green', 'blue', 'purple'
- created_at (timestamp)
- updated_at (timestamp)
- is_deleted (boolean) - soft delete flag

Current Data:
- 6 total notes
- 5 notes with user_id='admin'
- 1 note with user_id='test-user'
```

### TASKS TABLE (in main database)
```sql
Table: tasks
Columns:
- id (uuid)
- description (text)
- assigned_to (text) - email addresses
- priority (text) - 'high', 'medium', 'low'
- status (text) - 'pending', 'completed'
- due_date (timestamp)
- completed (boolean)
- created_at (timestamp)
- updated_at (timestamp)
```

---

## 🔧 WORKING URLS

### Production URLs
1. **Desktop Notes**: https://bewelllifestylecenters.com/notes.html?direct=true
2. **Mobile App**: https://bewell-staff-mobile.netlify.app
3. **Staff Portal**: https://bewelllifestylecenters.com/secure-staff-portal.html
4. **Task Management**: https://bewelllifestylecenters.com/task-management-v2.html

### Diagnostic URLs (Keep These!)
1. **Test Desktop Connection**: https://bewelllifestylecenters.com/test-desktop-notes.html
2. **Find All Notes**: https://bewelllifestylecenters.com/find-all-notes.html
3. **Debug User ID**: https://bewelllifestylecenters.com/debug-user-id.html
4. **Notes Diagnostic**: https://bewelllifestylecenters.com/deep-notes-diagnostic.html

---

## 🚨 CRITICAL WARNINGS

### DO NOT CHANGE:
1. ❌ Database URL from atkfcwdmmwayzyixlpum to ecobmlezbqjbmsmhjwgi
2. ❌ USER_ID from 'admin' to 'default-user'
3. ❌ Table name from 'notes' to 'admin_notes'
4. ❌ Remove the ?direct=true parameter from desktop notes

### KNOWN ISSUES:
1. Desktop notes.html without ?direct=true shows "Using Local Storage"
2. The ecobmlezbqjbmsmhjwgi database is CORS blocked from desktop
3. Authentication is temporarily bypassed (line 534 in notes.html)

---

## 📋 VERIFIED WORKING STATE

### What's Working:
- ✅ Desktop notes with ?direct=true shows 5 notes
- ✅ Mobile app shows same 5 notes
- ✅ Both use same database (main)
- ✅ Both use same table (notes)
- ✅ Both use same user_id (admin)
- ✅ Task management system operational
- ✅ Staff portal accessible
- ✅ Priority colors: High (red), Medium (orange), Low (blue)

### The 5 Notes (For Verification):
1. GABBY Out of Town (pink)
2. Order Be Well Uniforms (green)
3. ICD Codes (blue)
4. The Big Shabang (green)
5. M- Rowady (pink)

---

## 🔄 RECOVERY PROCEDURES

### If Notes Disappear:
```bash
# 1. Check which database/user has notes
open https://bewelllifestylecenters.com/find-all-notes.html

# 2. Use direct mode
open https://bewelllifestylecenters.com/notes.html?direct=true

# 3. If still broken, revert to this commit:
cd main-working
git checkout 1aeca49 -- notes.html

cd ../bewell-mobile-app
git checkout d19d75a -- index.html
```

### Emergency Database Query:
```javascript
// This exact query works:
fetch('https://atkfcwdmmwayzyixlpum.supabase.co/rest/v1/notes?user_id=eq.admin&is_deleted=eq.false', {
    headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
    }
})
```

---

## 📝 CHANGE LOG

### August 1, 2025 - Notes Crisis Resolution
- 11:05 PM - Notes disappeared from both desktop and mobile
- 11:15 PM - Discovered CORS issues with ecobmlezbqjbmsmhjwgi database
- 11:20 PM - Found notes in main database under user_id='admin'
- 11:25 PM - Updated mobile app to use main database
- 11:30 PM - Fixed desktop with ?direct=true parameter
- 11:35 PM - Both systems operational

---

## ⚡ QUICK REFERENCE

```javascript
// ALWAYS USE THESE VALUES:
DATABASE: 'https://atkfcwdmmwayzyixlpum.supabase.co'
TABLE: 'notes'
USER_ID: 'admin'
```

---

**DOCUMENT CREATED**: August 1, 2025, 11:40 PM
**LAST VERIFIED**: August 1, 2025, 11:35 PM
**NEXT REVIEW**: Before any system changes
**BACKUP LOCATION**: /main-working/COMPLETE-SYSTEM-STATE-BACKUP-AUG-1-2025.md

## DO NOT DELETE THIS DOCUMENT!