# HOW TO MAKE CLAUDE RECOVER AFTER CRASH

## THE PROBLEM
When Claude crashes or starts a new session, it has no memory of:
- What was being worked on
- The current system state
- Where important files are
- What tasks are pending

## THE SOLUTION - WHAT YOU NEED TO DO

### Option 1: Tell Claude to Read Recovery Files
Start your message with one of these phrases:
- "Read the Be Well crash recovery files"
- "Check the Be Well website recovery instructions"
- "What's the current Be Well website status?"

### Option 2: Give Claude This Command
Copy and paste this as your first message:
```bash
cat /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/CRASH-RECOVERY-INSTRUCTIONS.md
```

### Option 3: Full Recovery Command Set
For complete recovery, paste all of these:
```bash
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/
cat CRASH-RECOVERY-INSTRUCTIONS.md
cat CLAUDE.md
cat TODO-CURRENT.md
git status
```

## WHAT HAPPENS NEXT
Once Claude reads these files, it will know:
1. Current version (3.9.0)
2. What was just completed
3. What tasks are pending
4. All system configurations
5. How to continue the work

## QUICK REFERENCE CARD
Save this somewhere you can find it easily:

---
**BE WELL WEBSITE RECOVERY**
Current Version: 3.9.0
Last Update: August 19, 2025

To recover Claude after crash, paste this:
```
cat /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/CRASH-RECOVERY-INSTRUCTIONS.md
```

Pending tasks:
- Fix Birmingham location data loss
- Investigate sorting issue
---

## REMEMBER
Claude won't automatically know to read these files. YOU must tell it to read them when starting a new session or after a crash.