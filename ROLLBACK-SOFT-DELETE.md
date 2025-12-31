# SOFT DELETE ROLLBACK INSTRUCTIONS

## 🚨 If you need to rollback the soft delete changes

### What was changed:
1. Modified `loadPatients()` function in `/staff/master-patient-database.html` to filter out deleted patients
2. Added `loadTrashCount()` function to show count of deleted patients
3. Created `/staff/patient-trash.html` for managing deleted patients

### Quick Rollback (if patients are missing):

**Step 1: Restore original query**
In `/staff/master-patient-database.html`, find this section (around line 1622):

```javascript
// CURRENT (with filtering):
let { data: patients, error } = await supabase
    .from('master_patients')
    .select('*')
    .order('created_at', { ascending: false });

// Filter out deleted patients in JavaScript to be extra safe
if (patients && !error) {
    patients = patients.filter(patient => {
        // Exclude only patients that are explicitly marked as deleted
        const isSoftDeleted = patient.is_deleted === true;
        const isStatusDeleted = patient.status === 'DELETED';
        return !isSoftDeleted && !isStatusDeleted;
    });
}
```

**Replace with original (shows all patients):**
```javascript
// ORIGINAL (shows all patients):
let { data: patients, error } = await supabase
    .from('master_patients')
    .select('*')
    .order('created_at', { ascending: false });
```

**Step 2: Remove trash count call**
Find this line (around line 1688):
```javascript
loadTrashCount(); // Load count of deleted patients for trash button
```
And delete it or comment it out.

### Emergency Patient Recovery:

If specific patients are missing, you can recover them via:

1. **Go to Patient Trash**: Visit `/staff/patient-trash.html`
2. **Restore patients**: Click "Restore" next to any missing patients
3. **Or SQL recovery**: Run this SQL in Supabase:

```sql
-- Restore all soft deleted patients
UPDATE master_patients 
SET is_deleted = false, deleted_at = null, deleted_by = null, deletion_reason = null 
WHERE is_deleted = true;

-- Restore status deleted patients  
UPDATE master_patients 
SET status = 'active'
WHERE status = 'DELETED';
```

### Verification Commands:

**Count all patients (including deleted):**
```sql
SELECT COUNT(*) as total_patients FROM master_patients;
```

**Count visible patients (with current filter):**
```sql
SELECT COUNT(*) as visible_patients 
FROM master_patients 
WHERE (is_deleted IS NULL OR is_deleted = false) 
AND status != 'DELETED';
```

**Count deleted patients:**
```sql
SELECT COUNT(*) as deleted_patients 
FROM master_patients 
WHERE is_deleted = true OR status = 'DELETED';
```

### Files to check if issues occur:
- `/staff/master-patient-database.html` (main patient database)
- `/staff/patient-trash.html` (deleted patients interface)  
- `/test-patient-filtering.html` (test file to verify logic)

### Contact Information:
If you need help with rollback, the modified files are backed up and the original logic can be restored quickly.