# NOTES SYSTEM WORKING BACKUP - CRITICAL DO NOT LOSE

## 🚨 CRITICAL WORKING CONFIGURATION - July 15, 2025

### WORKING SUPABASE CREDENTIALS (DO NOT CHANGE)
```javascript
const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
```

### KEY DETAILS
- **Project URL**: https://atkfcwdmmwayzyixlpum.supabase.co
- **API Key Ends With**: `VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI`
- **Expires**: 2035-07-05 (10+ years from now)
- **Role**: anon (anonymous access)

### WHAT'S WORKING
1. ✅ Notes sync across all browsers and devices
2. ✅ Status shows "Connected to Cloud"
3. ✅ Create, edit, delete notes working
4. ✅ Color-coded notes preserved (DARKENED for better visibility)
5. ✅ Automatic migration from localStorage
6. ✅ Fallback to localStorage if offline
7. ✅ Card/List view toggle with dropdown selector
8. ✅ View preference memory (remembers card vs list choice)
9. ✅ Compact list view with color indicators and content preview

### FILES THAT CONTAIN THIS CONFIGURATION
1. `/notes.html` - Line 377
2. `/config-loader.js` - Fallback configuration
3. This backup file

### SUPABASE RLS POLICIES (ALREADY APPLIED)
```sql
-- Allow anonymous access to notes
CREATE POLICY "Anyone can view notes" ON public.notes
    FOR SELECT USING (is_deleted = FALSE);

CREATE POLICY "Anyone can insert notes" ON public.notes
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update notes" ON public.notes
    FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Anyone can delete notes" ON public.notes
    FOR UPDATE USING (true) WITH CHECK (is_deleted = true);

GRANT ALL ON public.notes TO anon;
```

### CRITICAL WARNINGS
1. **DO NOT REGENERATE THE API KEY IN SUPABASE** - This will break everything
2. **DO NOT CHANGE THE HARDCODED KEY IN notes.html** - It's the only one that works
3. **The old key ending in `wYt2r3Ke42e83vxN72hy-g5f2p7Y5B8x2_WfTrlGvnc` DOES NOT WORK**

### RECOVERY PROCEDURE IF BROKEN
1. Open this file
2. Copy the SUPABASE_ANON_KEY value above
3. Replace it in notes.html line 377
4. Commit and push to GitHub

### TESTING PROCEDURE
1. Open notes.html
2. Check status shows "Connected to Cloud"
3. Create a test note
4. Open in different browser
5. Verify note appears

### BACKUP LOCATIONS
- GitHub: https://github.com/scozzetto/wellbe-biosync-portal
- Dropbox: /WEBSITES_SECURE_BACKUP/be-well-website/
- This file: NOTES_SYSTEM_WORKING_BACKUP.md
- CLAUDE.md: Updated with working configuration

### COMMIT REFERENCE
- Working commit: 36b6a7f - "Add card/list view toggle and darker note colors"
- Previous stable: 16215fc - "Fix notes system with working API key"
- Date: July 15, 2025
- Version: v2.9.6

## DO NOT LOSE THIS INFORMATION - NOTES SYSTEM DEPENDS ON IT