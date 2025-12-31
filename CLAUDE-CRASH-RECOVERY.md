# CLAUDE CRASH RECOVERY - Be Well Website
## If Claude crashes, start here!

### 🚨 CRITICAL: REAL-TIME DOCUMENTATION REQUIRED
**MANDATORY**: Document changes AS YOU MAKE THEM, not after! Update recovery files immediately after each task.

### 🚨 IMMEDIATE STATUS CHECK:
1. **Open**: https://bewelllifestylecenters.com/test-biosync-smoke.html
2. **Run both tests** - they should show:
   - Database Saved: Yes
   - Report ID: [UUID]
   - Email sent to info@bewelllifestylecenters.com

### 📍 CURRENT SYSTEM STATUS (v3.9.0 - August 20, 2025):
- **ALL SYSTEMS OPERATIONAL**
- BioSync: Working with AI reports
- Total Transformation: Complete with email followups
- Front Desk Dashboard: Working with task alerts
- Patient Forms Email: Implemented and tested
- Charlie AI Chatbot: Active on main site
- Patient Flow Widget: Live on all service pages

### 🚨 REAL-TIME DOCUMENTATION PROTOCOL:
**MANDATORY FOR ALL WORK SESSIONS**:

1. **After EACH task completion**:
   ```bash
   echo "### $(date +'%Y-%m-%d %H:%M') - [Task completed]
   - Files: [What changed]
   - Status: ✅ Working" >> CRASH-RECOVERY-INSTRUCTIONS.md
   ```

2. **When starting complex work**:
   ```bash
   echo "## IN PROGRESS: [Task name]
   - Goal: [What we're trying to achieve]
   - Starting point: [Current state]" >> TODO-CURRENT.md
   ```

3. **If encountering issues**:
   ```bash
   echo "### ISSUE: [Problem description]
   - Error: [Exact error message]
   - Tried: [What was attempted]
   - Next: [Planned solution]" >> CRASH-RECOVERY-INSTRUCTIONS.md
   ```

4. **Before ANY break or potential crash**:
   - Commit all changes: `git add -A && git commit -m "WIP: [current task]"`
   - Update this file with current state
   - Note exactly where you left off

### 🔧 WHAT WAS JUST FIXED:
1. Storage limit error → Removed 14 duplicate functions
2. Module import error → Created CommonJS version of safety-gates
3. Database column error → Added missing fields to biosync_reports
4. Email auth error → Updated Gmail app password
5. RLS policy issue → Enabled Row Level Security

### 📁 KEY FILES TO CHECK:
```
/netlify/functions/biosync-intake-handler.js - Main handler
/lib/safety-gates-commonjs.js - Safety detection
/test-biosync-smoke.html - Testing page
/biosync-viewer.html - Staff report viewer
/BIOSYNC-RECOVERY-CHECKPOINT-20250808.md - Full details
```

### ⚡ QUICK VERIFICATION:
```bash
# Check git status
git log --oneline -5

# Should see commits about:
# - BioSync integration
# - Function cleanup
# - CommonJS fix
# - Test pages
```

### 🎯 SYSTEM FLOW:
Form → Handler → Save to DB → Generate AI Report → Send Email → Staff Views

### 🔑 CRITICAL INFO:
- Supabase URL: https://atkfcwdmmwayzyixlpum.supabase.co
- Email: info@bewelllifestylecenters.com
- AI Model: claude-3-haiku-20240307
- Database: biosync_reports table

### ✅ READY TO CONTINUE:
System is operational. User said "we're going to continue on for now."
Waiting for next request.

---
**Tell Claude**: "Read BIOSYNC-RECOVERY-CHECKPOINT-20250808.md for full context"