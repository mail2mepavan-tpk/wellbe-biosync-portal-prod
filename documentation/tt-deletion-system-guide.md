# Total Transformation Deletion System Guide

## Overview
The Total Transformation (TT) deletion system has been completely redesigned to properly remove patients from TT while maintaining data integrity across the entire Be Well system.

## Key Features

### 1. Master Database Constraints
- **Deletion Flags**: The master_patients table now has three key flags:
  - `has_tt_data`: TRUE if patient has any TT-related data
  - `has_biosync_data`: TRUE if patient has any BioSync data
  - `can_delete`: Computed field that's TRUE only when both above are FALSE
  
- **Deletion Prevention**: You CANNOT delete a patient from master_patients if they have TT or BioSync data
- **Automatic Updates**: Flags update automatically via database triggers

### 2. Complete TT Data Removal
The new system deletes ALL data from these tables:
- `tt_intakes` - Initial intake forms
- `tt_weekly_followups` - Weekly check-ins
- `tt_weekly_plans` - AI-generated plans
- `tt_program_metrics` - Biometric measurements
- `tt_practitioner_notes` - Clinical notes
- `tt_documents` - Uploaded documents
- `tt_checkins` - Check-in records
- `tt_forms_sent` - Form tracking
- TT fields in `master_patients` (cleared, not deleted)
- Related entries in `master_patient_services`
- Related entries in `master_patient_tags`

### 3. Deletion Workflow

```
1. Patient enrolled in TT → has_tt_data = TRUE
2. Admin deletes from TT → All TT data removed
3. Database triggers update → has_tt_data = FALSE
4. If no BioSync data → can_delete = TRUE
5. Admin can now delete from master database
```

## Implementation Files

### SQL Scripts
- `/sql/tt-deletion-constraints.sql` - Main constraint implementation
- `/sql/verify-tt-deletion-system.sql` - Verification queries

### Frontend Pages
- `/staff/tt-reports-with-delete.html` - TT reports with delete button
- `/staff/master-patients-with-delete.html` - Master database with deletion controls
- `/staff/delete-silvio-v2.html` - Specific tool for Silvio deletion

### Backend Functions
- `/netlify/functions/tt-cleanup-patient-v2.js` - New cleanup function
- Uses database function `cleanup_tt_patient_data(patient_id)`

## How to Use

### Delete from Total Transformation
1. Go to `/staff/tt-reports-with-delete.html`
2. Find the patient (e.g., Silvio Cozzetto)
3. Click the red "Delete" button (admin only)
4. Confirm in the modal
5. System removes ALL TT data

### Delete from Master Database
1. Go to `/staff/master-patients-with-delete.html`
2. Check the "Status" column:
   - ✅ Green checkmark = Can delete
   - ⚠️ Orange = Has TT data
   - 🔵 Blue = Has BioSync data
3. Only patients with green checkmarks can be deleted
4. Click delete and confirm

### Verify Deletion
Run these SQL queries in Supabase:
```sql
-- Check specific patient
SELECT patient_id, first_name, last_name, email, 
       has_tt_data, has_biosync_data, can_delete
FROM master_patients
WHERE email = 'patient@email.com';

-- Check all TT patients
SELECT * FROM tt_enrollment_summary;
```

## Silvio Cozzetto Specific Instructions

1. **Quick Delete**: Use `/staff/delete-silvio-v2.html`
   - One-click deletion specifically for Silvio
   - Shows step-by-step progress
   - Provides detailed logs

2. **Manual Process**:
   ```sql
   -- Get Silvio's ID
   SELECT id FROM master_patients WHERE email = 'cozzetto@infinitymgtsys.com';
   
   -- Delete from TT (replace UUID)
   SELECT cleanup_tt_patient_data('patient-uuid-here');
   
   -- Verify flags updated
   SELECT has_tt_data, can_delete FROM master_patients WHERE id = 'patient-uuid-here';
   ```

## Important Notes

1. **Cascading Deletes**: Deleting from master_patients cascades to ALL related tables
2. **No Undo**: Deletions are permanent - always confirm before proceeding
3. **Audit Trail**: All deletions are logged in `tt_audit_log`
4. **Re-enrollment**: After deletion, patients can be re-enrolled fresh

## Troubleshooting

### "Cannot delete patient" error
- Check `has_tt_data` and `has_biosync_data` flags
- Delete from TT/BioSync first

### Flags not updating
- Run manual update:
  ```sql
  UPDATE master_patients SET has_tt_data = FALSE WHERE id = 'patient-id';
  ```
- Triggers will recalculate automatically

### Function not found error
- Run `/sql/tt-deletion-constraints.sql` in Supabase
- Ensure all triggers and functions are created

## Security
- Only admin users can delete
- All deletions are logged with timestamp and user
- RLS policies prevent unauthorized access