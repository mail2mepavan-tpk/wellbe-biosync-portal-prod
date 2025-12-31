# 🚀 BIOSYNC RECOVERY QUICKSTART
**For Claude or Any Developer**

## IF SYSTEM IS DOWN, RUN THESE COMMANDS:

```bash
# 1. GO TO CORRECT DIRECTORY
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working

# 2. CHECK YOU'RE IN RIGHT PLACE
grep "BE-WELL-WEBSITE-2025" CLAUDE.md

# 3. RESTORE TO WORKING STATE
git checkout 90533cb -- .
git push --force

# 4. IN SUPABASE SQL EDITOR, RUN:
ALTER TABLE biosync_reports DISABLE ROW LEVEL SECURITY;

# 5. CHECK NETLIFY HAS THESE VARIABLES:
# - SUPABASE_SERVICE_KEY
# - ANTHROPIC_API_KEY
```

## CRITICAL URLs TO TEST:
1. Landing: https://bewelllifestylecenters.com/biosync
2. Intake: https://bewelllifestylecenters.com/biosync-intake-multistep-complete.html
3. Staff: https://bewelllifestylecenters.com/staff/biosync-reports.html

## IF VIDEO NOT SHOWING:
- Video file: `/videos/health-video-watermark2.mp4`
- CSS transform: `translate(-50%, -20%)`

## IF REPORTS NOT LOADING:
- Supabase URL: `https://atkfcwdmmwayzyixlpum.supabase.co`
- Check RLS is disabled on biosync_reports table
- Use CDN: `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2`

## BACKUP ARCHIVE LOCATION:
`/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/biosync-backup-2025-08-04.tar.gz`

---
Created: August 4, 2025, 10:47 PM PST