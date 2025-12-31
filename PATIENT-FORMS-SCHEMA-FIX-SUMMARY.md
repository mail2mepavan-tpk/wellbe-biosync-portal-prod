# Patient Forms Schema Fix Summary

## Issue Description
The SQL query error "column 'patient_name' does not exist" occurs because:
- The `patient_forms` table does NOT have a `patient_name` column
- The application code expects this column to exist
- Many queries attempt to filter by `patient_name` directly on the table

## Root Cause
The `patient_forms` table schema includes:
- `id`, `patient_id`, `form_type`, `form_data`, `submitted_at`, etc.
- But NO `patient_name` column

However, there's a view `patient_forms_view` that joins with `master_patients` and creates a computed `patient_name` column.

## Solutions Applied

### 1. Immediate Fix (Applied)
Modified `/netlify/functions/patient-forms-list-unified.js` to use `patient_forms_view` instead of `patient_forms` table directly.

### 2. Schema Fix (SQL Script Created)
Created `/fix-patient-forms-schema.sql` that:
- Adds `patient_name` column to the table
- Populates it from `master_patients` data
- Creates an index for performance
- Adds a trigger to auto-populate on new inserts

### 3. Testing Tool Created
Created `/test-patient-forms-query.html` to:
- Check table structure
- Test various queries
- Verify if the fix is working

## Files Modified
1. `/netlify/functions/patient-forms-list-unified.js` - Changed to use view
2. `/fix-patient-forms-schema.sql` - SQL script to add column
3. `/test-patient-forms-query.html` - Testing tool

## Files That May Need Updates
These files contain queries with `patient_name.ilike` and may need updating:
- `/fix-missing-patient-names.html`
- `/check-all-patient-forms.html`
- `/investigate-silvio-chiropractic-form.html`
- Various test and debug files

## Recommended Actions
1. Run the SQL script in Supabase to add the `patient_name` column
2. Test using `/test-patient-forms-query.html`
3. Verify patient intake forms page works correctly
4. Consider updating other files to use the view consistently

## Alternative Approaches
If adding the column is not desired:
1. Use `patient_forms_view` everywhere instead of the table
2. Modify queries to search in `form_data` JSON fields
3. Join with `master_patients` in queries that need patient names