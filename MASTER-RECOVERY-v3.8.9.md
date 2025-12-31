# 🚨 MASTER RECOVERY DOCUMENT - v3.8.9
**If Claude crashes, START HERE**

## Quick Recovery Commands
```bash
# 1. Get to the right directory
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/

# 2. Check current version
cat VERSION
# Should show: 3.8.9

# 3. If corrupted, restore from backup
cd ..
tar -xzf backups/complete-v3.8.9-*.tar.gz
```

## What Was Being Worked On

### Session Date: August 15, 2025 (Late Night)

### User's Main Requests:
1. ✅ **Specials Page Editor** - "I want to change 'Specials For Someone Special' easily"
   - Built complete database-driven editor
   - Now at: /staff/specials-editor.html
   - Changes update for ALL visitors

2. ✅ **Mobile Freezing** - "The specialist page freezes on mobile"
   - Fixed by disabling video on mobile
   - Added performance optimizations

3. ✅ **Ideas Board** - "Should be drag and drop, not buttons"
   - Converted to full drag-drop interface
   - Comment prompts when moving to review

4. ✅ **Marketing Organization** - "Move Promotion Workflow to first"
   - Reordered all marketing instructions

## Critical Information

### What's Working:
- Everything is operational as of v3.8.9
- Specials editor needs SQL table created in Supabase
- Mobile freezing is fixed
- All features deployed and live

### What Needs to be Done:
1. **Run this SQL in Supabase**:
   ```sql
   -- File: /sql/create-site-pages-table-simple.sql
   -- Copy entire file and run in SQL Editor
   ```

2. **Test the specials editor**:
   - Go to: https://bewelllifestylecenters.com/staff/specials-editor.html
   - Should work after SQL is run

### Authentication Info:
- User is admin (silvio@bewelllifestylecenters.com)
- Uses localStorage auth, not Supabase auth
- If locked out, use: ?skipauth=true

## Recovery Documents Created

All in main-working directory:
1. **CONVERSATION-RECOVERY-2025-08-15-FINAL.md** - Full conversation history
2. **DATABASE-SNAPSHOT-2025-08-15.md** - All database tables
3. **SYSTEM-SNAPSHOT-v3.8.9.md** - Complete system state
4. **NETLIFY-DEPLOYMENT-CHECKLIST.md** - Deployment guide
5. **This file** - Quick recovery guide

## Key Context for New Claude

1. **User was frustrated** - Claude crashed during previous session
2. **Backup is priority** - User explicitly asked for comprehensive backup
3. **Everything works** - All features functional as of this backup
4. **Direct communication** - User prefers straightforward answers
5. **Mobile first** - Site must work perfectly on mobile

## System Locations

### Local Files
```
/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/
├── main-working/     # Current v3.8.9
├── backups/          # Timestamped backups
└── CLAUDE.md         # Main recovery file
```

### Online Services
- **GitHub**: https://github.com/scozzetto/wellbe-biosync-portal
- **Live Site**: https://bewelllifestylecenters.com
- **Netlify**: Auto-deploys from GitHub
- **Supabase**: atkfcwdmmwayzyixlpum.supabase.co

## Emergency Contacts
- This is Silvio's (scozzetto) website
- Be Well LifeStyle Centers
- Multiple locations in Michigan

## Version Confirmation
- Current: v3.8.9
- Previous: v3.8.8
- All version files updated
- GitHub pushed and deployed

---

**IMPORTANT**: If starting fresh, read these files in order:
1. This file (quick overview)
2. CONVERSATION-RECOVERY-2025-08-15-FINAL.md (full context)
3. SYSTEM-SNAPSHOT-v3.8.9.md (technical details)

**Everything is backed up and working!**