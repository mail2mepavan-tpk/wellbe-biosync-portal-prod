# Proper Two-Way Sync System Documentation

## Overview
This is the CORRECT sync implementation that solves the deletion resurrection problem.

## Key Principles

### 1. **Deletions are Absolute**
- Once deleted ANYWHERE, deleted EVERYWHERE
- Deleted records NEVER resurrect
- Deletions propagate immediately to cloud

### 2. **Two-Way Sync with Intelligence**
- **Push**: Local changes → Cloud (immediate for deletes, batched for others)
- **Pull**: Cloud changes → Local (respects local deletions)
- **Conflict Resolution**: Newer timestamp wins, but deletions always win

### 3. **5-Minute Sync Interval**
- Automatic sync every 5 minutes
- Manual sync available via `window.manualSync()`
- Immediate sync for critical operations (delete)

## How It Works

### Check-In Workflow
1. New patient check-in saved to localStorage immediately
2. UI updates instantly from localStorage
3. Next sync (or immediate) pushes to Supabase
4. Other computers pull new check-ins on their next sync

### Delete Workflow
1. Patient deleted from localStorage immediately
2. Added to `deletedPatients` and `deletedToday` lists
3. Immediate push to Supabase (soft delete with `is_deleted=true` or hard delete)
4. Other computers respect deletion on next sync
5. Deleted patients NEVER come back

### Modify Workflow
1. Changes saved to localStorage immediately
2. `updated_at` timestamp updated
3. Next sync pushes changes if local is newer
4. Other computers pull updates if cloud is newer

## Sync Logic Details

### Push Phase
```javascript
1. Check deletedPatients list
2. Delete those records from Supabase
3. For each local patient:
   - Skip if deleted
   - If exists in cloud: update if local is newer
   - If not in cloud: insert
```

### Pull Phase
```javascript
1. Fetch all records from Supabase (excluding is_deleted=true)
2. Filter out any locally deleted patients
3. For each cloud record:
   - Skip if in local deleted list
   - If not local: add it
   - If local exists: keep newer version
4. Save merged dataset to localStorage
```

## Files

### `proper-sync-system.js`
Core sync engine with:
- `init(location)` - Initialize for a location
- `sync()` - Run full sync cycle
- `deletePatient(id)` - Delete with immediate cloud sync
- `forceSync()` - Manual sync trigger

### `init-proper-sync.js`
- Kills ALL old sync systems (aggressively)
- Initializes proper sync
- Sets up global functions

### `front-desk-dashboard.html`
- Updated to load proper sync scripts
- Already has deleted patient filtering in `processCheckins()`

## Database Schema

### Required Columns
- `id` (string/text) - Unique patient ID
- `name` (text)
- `location` (text) - Birmingham/Berkley/UWM
- `date_in` (date)
- `updated_at` (timestamp)
- `is_deleted` (boolean) - Optional but recommended

### Adding `is_deleted` Column (Recommended)
```sql
ALTER TABLE patient_checkins 
ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE;

ALTER TABLE patient_checkins 
ADD COLUMN deleted_at TIMESTAMP;
```

## Testing

### Test Deletion Propagation
1. Open dashboard on Computer A
2. Open dashboard on Computer B
3. Delete a patient on Computer A
4. Within 5 minutes (or force sync), patient disappears on Computer B
5. Patient NEVER comes back

### Test Offline Handling
1. Disconnect from internet
2. Delete a patient
3. Reconnect
4. Patient deletion syncs to cloud
5. Other computers respect the deletion

## Troubleshooting

### If Deleted Patients Reappear
1. Check browser console for "Patient already deleted" messages
2. Verify `deletedPatients` localStorage contains the ID
3. Check if Supabase has `is_deleted=true` or record is gone
4. Clear cache and reload

### Force Clean State
```javascript
// Run in console to force sync
window.properSync.forceSync();

// Check deleted list
console.log(localStorage.getItem('deletedPatients'));

// Check sync queue
console.log(localStorage.getItem('syncQueue'));
```

## Migration from Old System

1. **Stop all old sync systems** - The init script does this automatically
2. **Clear browser cache** - Ensures new scripts load
3. **Deleted patients are preserved** - Uses same localStorage keys
4. **First sync will reconcile** - Pushes local state to cloud

## Benefits Over Old System

1. **No more zombie records** - Deletions stick
2. **Predictable behavior** - Local actions always respected
3. **Better offline support** - Queue system for failed operations
4. **Cleaner codebase** - One sync system, not 5 competing ones
5. **Immediate feedback** - Deletes happen instantly

## Summary

This sync system treats deletions as permanent actions that propagate everywhere. Once TES (or any patient) is deleted, they're gone forever - no more resurrections from cloud sync!