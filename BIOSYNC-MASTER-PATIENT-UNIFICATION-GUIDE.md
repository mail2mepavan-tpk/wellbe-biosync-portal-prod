# BioSync and Master Patient Database Unification Guide

## Current State Analysis

### The Problem
Currently, there are two separate systems that don't communicate:

1. **Master Patient Database** (`master_patients` table)
   - Uses patient IDs like: `BW-2025-00008`
   - Maintained through the Master Patient Database interface
   - Contains comprehensive patient information

2. **BioSync Reports** (`biosync_reports` table)
   - Uses submission IDs like: `biosync-1754748166535-telban5tj`
   - Created through BioSync intake forms
   - Operates independently from master patient records

### The Solution
The SQL migration file `/sql/integrate-biosync-with-master.sql` already exists and provides the complete solution. This migration:
- Links BioSync submissions to master patient records
- Automatically creates master patient records for new BioSync submissions
- Maintains referential integrity between both systems

## Implementation Steps

### Step 1: Run the Integration SQL Migration

Execute the following SQL file in your Supabase database:

```bash
# The migration file is located at:
/sql/integrate-biosync-with-master.sql
```

This migration will:
1. Add a `master_patient_id` column to `biosync_reports` table
2. Create a function `find_or_create_master_patient()` that:
   - Searches for existing patients by email
   - Creates new master patient records if not found
   - Returns the master patient ID
3. Create a trigger that automatically links BioSync submissions to master patients
4. Update all existing BioSync reports to link with master patients
5. Create a view `biosync_reports_with_master` for easy querying

### Step 2: Update the BioSync Intake Handler

The current `biosync-intake-handler.js` needs a small modification to ensure it respects the master patient linkage:

**Current State:** The handler saves to `biosync_reports` but doesn't interact with `master_patients`.

**Required Change:** No code changes needed! The SQL trigger handles everything automatically.

The trigger `trigger_link_biosync_to_master` will:
- Fire automatically when a new BioSync report is inserted
- Extract patient information from the form data
- Find or create the master patient record
- Link the BioSync report to the master patient
- Add BioSync service to the patient's service list
- Create a note about the BioSync submission

### Step 3: Update the BioSync Reports Dashboard

Modify `/staff/biosync-reports-v2.html` to display the master patient ID:

```javascript
// In the loadReports() function, update the query to use the view:
const { data: reports, error } = await supabase
    .from('biosync_reports_with_master')  // Use the view instead
    .select('*')
    .order('created_at', { ascending: false });

// In the display section, show both IDs:
reportCard.innerHTML = `
    <div class="report-header">
        <h3>${report.patient_name || 'Unknown Patient'}</h3>
        <div class="report-meta">
            <span><strong>Master ID:</strong> ${report.master_patient_number || 'Pending'}</span>
            <span><strong>Submission ID:</strong> ${report.submission_id}</span>
            <span><strong>Date:</strong> ${new Date(report.created_at).toLocaleDateString()}</span>
        </div>
    </div>
`;
```

### Step 4: Update the Master Patient Database View

Modify `/staff/master-patient-database.html` to show BioSync submissions:

```javascript
// Add a column to show BioSync reports count
const { data: patients, error } = await supabase
    .from('master_patients')
    .select(`
        *,
        biosync_reports!biosync_reports_master_patient_id_fkey(count)
    `)
    .order('created_at', { ascending: false });
```

## Benefits of This Approach

1. **Single Source of Truth**: All patient data is centralized in `master_patients`
2. **Automatic Linking**: New BioSync submissions automatically create/link to master patients
3. **No Duplicate Data**: Email-based matching prevents duplicate patient records
4. **Service Tracking**: BioSync submissions automatically add to patient service history
5. **Audit Trail**: All interactions are tracked with notes and timestamps

## Data Flow After Implementation

1. Patient submits BioSync form
2. `biosync-intake-handler.js` saves to `biosync_reports`
3. Database trigger fires automatically
4. Trigger searches for existing patient by email
5. If found: Links BioSync report to existing patient
6. If not found: Creates new master patient record and links
7. Services selected in BioSync are added to patient's service list
8. Note is added to patient record about BioSync submission
9. Staff can view unified data in both dashboards

## Verification Steps

After implementation, verify the integration:

```sql
-- Check if all BioSync reports are linked
SELECT 
    COUNT(*) as total_reports,
    COUNT(master_patient_id) as linked_reports,
    COUNT(*) - COUNT(master_patient_id) as unlinked_reports
FROM biosync_reports;

-- View unified patient data
SELECT 
    mp.patient_id,
    mp.first_name || ' ' || mp.last_name as name,
    mp.email,
    COUNT(DISTINCT br.id) as biosync_submissions,
    COUNT(DISTINCT ps.id) as services_interested
FROM master_patients mp
LEFT JOIN biosync_reports br ON mp.id = br.master_patient_id
LEFT JOIN master_patient_services ps ON mp.id = ps.patient_id
GROUP BY mp.patient_id, mp.first_name, mp.last_name, mp.email
ORDER BY mp.patient_id;
```

## Rollback Plan

If needed, the integration can be reversed:

```sql
-- Remove the foreign key and trigger
DROP TRIGGER IF EXISTS trigger_link_biosync_to_master ON biosync_reports;
DROP FUNCTION IF EXISTS link_biosync_to_master();
DROP FUNCTION IF EXISTS find_or_create_master_patient();
ALTER TABLE biosync_reports DROP COLUMN IF EXISTS master_patient_id;
DROP VIEW IF EXISTS biosync_reports_with_master;
```

## Next Steps

1. Run the SQL migration in your Supabase database
2. Test with a new BioSync submission
3. Verify the master patient record is created/linked
4. Update the dashboard views to show unified data
5. Train staff on the new unified system

## Important Notes

- The system uses email as the primary matching field
- Patient IDs follow the format: `BW-YYYY-XXXXX`
- All historical BioSync data will be linked during migration
- No data is lost - only connections are added
- Both systems continue to function independently if needed