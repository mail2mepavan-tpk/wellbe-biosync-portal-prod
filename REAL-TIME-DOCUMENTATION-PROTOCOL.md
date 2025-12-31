# 🚨 REAL-TIME DOCUMENTATION PROTOCOL - MANDATORY

**CRITICAL**: Claude can crash at ANY moment. Document AS YOU WORK, not after!

## WHY THIS IS MANDATORY

1. **Claude has NO memory between sessions** - Only written documentation persists
2. **Crashes are unpredictable** - Can happen mid-task without warning
3. **Progress is lost without documentation** - Leading to duplicate work
4. **User frustration** - Having to re-explain completed work

## WHEN TO DOCUMENT (IMMEDIATELY)

### 1. After EACH Completed Task
```bash
echo "### $(date +'%Y-%m-%d %H:%M') - [Task Name]
**Status**: ✅ Complete
**Files Modified**:
- [file1.js] - [what changed]
- [file2.html] - [what changed]
**Result**: [what happened]
**Tested**: [how you verified it works]" >> CRASH-RECOVERY-INSTRUCTIONS.md
```

### 2. When Starting Complex Work
```bash
echo "## IN PROGRESS: [Task Name]
**Started**: $(date)
**Goal**: [What we're trying to achieve]
**Approach**: [How we plan to do it]
**Files to modify**: [List of files]" >> TODO-CURRENT.md
```

### 3. When Encountering Issues
```bash
echo "### ISSUE: [Problem Description]
**Time**: $(date)
**Error**: [Exact error message]
**Context**: [What we were doing]
**Tried**: [Solutions attempted]
**Next**: [What to try next]" >> CRASH-RECOVERY-INSTRUCTIONS.md
```

### 4. Before ANY Break or Pause
```bash
# Quick save current state
git add -A
git commit -m "WIP: [current task] - [what's done so far]"

# Document exactly where you left off
echo "### PAUSED: $(date)
**Working on**: [Current task]
**Completed**: [What's done]
**Next step**: [Exactly what to do next]
**Important context**: [Any crucial info]" >> CRASH-RECOVERY-INSTRUCTIONS.md
```

## DOCUMENTATION CHECKLIST

**During EVERY work session:**
- [ ] Update CRASH-RECOVERY-INSTRUCTIONS.md after EACH task
- [ ] Document file changes AS YOU MAKE THEM
- [ ] Record test results IMMEDIATELY after testing
- [ ] Note any environment variable changes
- [ ] Document database schema modifications
- [ ] Update TODO-CURRENT.md with progress
- [ ] Commit changes frequently with descriptive messages

## QUICK COMMANDS

### Check Documentation Status
```bash
# See recent updates
tail -20 CRASH-RECOVERY-INSTRUCTIONS.md

# Check TODO status
cat TODO-CURRENT.md

# Find recent changes
git status
git diff
```

### Emergency Documentation Save
```bash
# If you sense instability or potential crash
echo "## EMERGENCY SAVE - $(date)
Current task: [what you're doing]
Last action: [what you just did]
Next action: [what to do next]
Critical info: [anything important]
Files modified: [list them]" >> EMERGENCY-$(date +%Y%m%d-%H%M%S).md

# Commit immediately
git add -A
git commit -m "EMERGENCY: Saving work before potential crash"
```

## DOCUMENTATION TEMPLATES

### Task Completion Template
```markdown
### [Date/Time] - [Task Name]
**Status**: ✅ Complete
**Files Modified**:
- /path/to/file1.js - Added [feature/fix]
- /path/to/file2.html - Updated [element/section]

**Changes Made**:
1. [Specific change 1]
2. [Specific change 2]

**Testing**:
- Tested [functionality] - Working correctly
- Verified [feature] - No errors

**Notes**:
- [Any important observations]
- [Known limitations]
```

### In-Progress Template
```markdown
## IN PROGRESS: [Task Name]
**Started**: [Date/Time]
**Goal**: [What we're achieving]

**Progress**:
- [x] Step 1: [Completed action]
- [x] Step 2: [Completed action]
- [ ] Step 3: [Pending action]
- [ ] Step 4: [Blocked by X]

**Current Status**:
- Working on: [Specific subtask]
- Blocked by: [Any blockers]
- Next action: [What to do next]
```

## RECOVERY AFTER CRASH

If Claude crashes and you're the new session:

1. **Read Documentation First**:
   ```bash
   cat CRASH-RECOVERY-INSTRUCTIONS.md
   cat TODO-CURRENT.md
   ls -la EMERGENCY-*.md 2>/dev/null
   ```

2. **Check Recent Changes**:
   ```bash
   git log --oneline -10
   git status
   git diff
   ```

3. **Look for In-Progress Work**:
   ```bash
   grep -n "IN PROGRESS" TODO-CURRENT.md
   grep -n "PAUSED" CRASH-RECOVERY-INSTRUCTIONS.md
   tail -50 CRASH-RECOVERY-INSTRUCTIONS.md
   ```

## ENFORCEMENT

**This protocol is MANDATORY because:**
- It prevents lost work
- It ensures continuity between sessions
- It reduces user frustration
- It maintains project momentum
- It creates an audit trail

**Remember**: If you think "I'll document this later" - STOP and document NOW!

---

**Created**: August 20, 2025
**Purpose**: Ensure all work is documented in real-time to survive Claude crashes
**Priority**: HIGHEST - Read and follow this ALWAYS