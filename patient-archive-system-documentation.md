# Master Patient Database Archive System

## Overview
The Master Patient Database now includes a comprehensive archive system that allows you to soft-delete patients instead of permanently removing them from the system. This provides better data retention and compliance while keeping the active patient list clean.

## Features

### 1. Archive Patient
- Click the yellow "Archive" button next to any active patient
- Optional: Enter a reason for archiving (for audit trail)
- Patient is marked as archived and hidden from default view
- Archives include timestamp and who performed the action

### 2. View Archived Patients
- Use the dropdown filter to switch between:
  - **Active Patients** (default) - Shows only non-archived patients
  - **Archived Patients** - Shows only archived patients
  - **All Patients** - Shows both active and archived patients
- Archived patients display "(Archived)" next to their name in red

### 3. Restore Archived Patients
- When viewing archived patients, a green "Restore" button appears
- Click to restore the patient to active status
- Removes all archive markers and timestamps

### 4. Statistics
- New "Archived Patients" count in the dashboard
- Active and Prospective counts exclude archived patients
- Total count includes all patients (active + archived)

## Database Schema

### New Columns Added to master_patients:
- `is_archived` (boolean) - Whether the patient is archived
- `archived_at` (timestamp) - When the patient was archived
- `archived_by` (varchar) - Email/username of staff who archived
- `archive_reason` (text) - Optional reason for archiving

### SQL Functions:
- `archive_patient()` - Archives a patient with audit trail
- `unarchive_patient()` - Restores an archived patient

### Database Views:
- `active_patients` - View of only non-archived patients
- `archived_patients` - View of only archived patients

## Benefits

1. **Data Retention**: Never lose patient history
2. **Compliance**: Maintain records for legal/regulatory requirements
3. **Clean Interface**: Hide inactive patients without deleting
4. **Audit Trail**: Track who archived patients and when
5. **Reversible**: Easy to restore if archived by mistake

## Usage Guidelines

### When to Archive:
- Patient hasn't visited in over 2 years
- Patient moved away
- Patient requested to be removed from active list
- Duplicate patient records (archive the duplicate)
- Test patients used for training

### When NOT to Archive:
- Patient temporarily inactive but may return
- Patient with outstanding balance
- Patient involved in ongoing treatment plan

### When to Delete (Permanent):
- Test data that should never have been created
- Data entry errors caught immediately
- Patient specifically requests complete removal (check legal requirements)

## Implementation

1. Run the SQL migration:
   ```sql
   -- Run the migration script at:
   /sql/add-archive-system-to-master-patients.sql
   ```

2. The UI automatically shows archive options once the database is updated

3. All archive actions are logged in the activity_logs table

## Security
- Only staff with patient management permissions can archive/restore
- All actions are logged with timestamp and user identification
- Archive reason helps with compliance and audit requirements

## Future Enhancements
- Bulk archive functionality
- Automatic archiving based on inactivity period
- Archive reports for compliance
- Export archived patient list