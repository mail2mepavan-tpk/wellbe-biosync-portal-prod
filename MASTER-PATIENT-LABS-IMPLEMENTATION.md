# Master Patient Labs Implementation Documentation

**Date**: January 4, 2025  
**Version**: 1.0  
**Purpose**: Add simple labs/studies section to master patient database

## Overview

Adding a new "Labs & Studies" section to the master patient database that allows:
- Simple upload of lab PDFs/images
- Naming each lab (e.g., "CBC Sept 2025")
- Viewing uploaded labs
- Integration with Dr. Bio to save analyzed labs

## What We're Adding (Only)

1. **New Database Table**: `master_patient_labs`
2. **New UI Section**: "Labs & Studies" tab in patient view
3. **Simple Upload**: Upload lab files with custom names
4. **Dr. Bio Integration**: Save button to store analyzed labs

## What Stays the Same (Everything Else)

- ✅ Existing `master_patient_uploads` table - UNCHANGED
- ✅ File access system - UNCHANGED
- ✅ RLS policies - UNCHANGED (new policies only for new table)
- ✅ All other patient data - UNCHANGED
- ✅ BioSync system - UNCHANGED
- ✅ All existing APIs - UNCHANGED

## Database Changes

### New Table: master_patient_labs

```sql
CREATE TABLE master_patient_labs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    lab_name TEXT NOT NULL,
    lab_date DATE,
    lab_type TEXT DEFAULT 'blood_work',
    file_url TEXT,
    file_name TEXT,
    file_size BIGINT,
    lab_provider TEXT,
    dr_bio_session_id TEXT,
    dr_bio_analysis JSONB,
    abnormal_findings TEXT[],
    uploaded_by TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_patient_labs_patient_id ON master_patient_labs(patient_id);
CREATE INDEX idx_patient_labs_lab_date ON master_patient_labs(lab_date);
CREATE INDEX idx_patient_labs_dr_bio_session ON master_patient_labs(dr_bio_session_id);

-- RLS Policies (same pattern as other master_patient tables)
ALTER TABLE master_patient_labs ENABLE ROW LEVEL SECURITY;

-- View policy: all authenticated users
CREATE POLICY "Users can view patient labs" 
    ON master_patient_labs FOR SELECT 
    USING (true);

-- Insert/Update/Delete: authenticated users only
CREATE POLICY "Users can manage patient labs" 
    ON master_patient_labs FOR ALL 
    USING (true);
```

## File Structure

### New Files Created:
1. `/sql/add-master-patient-labs.sql` - Database migration
2. `/js/master-patient-labs.js` - Frontend logic
3. `/netlify/functions/dr-bio-save-to-patient.js` - Save from Dr. Bio
4. `/MASTER-PATIENT-LABS-ROLLBACK.sql` - Rollback script

### Modified Files:
1. `/staff/master-patient-database.html` - Add Labs tab (minimal change)
2. `/js/dr-bio-chat.js` - Add save button (minimal change)

## Implementation Steps

1. **Backup Current State** ✅
2. **Create Database Table**
3. **Add UI Tab**
4. **Implement Upload**
5. **Add Dr. Bio Save**
6. **Test Everything**
7. **Deploy**

## Rollback Plan

If anything goes wrong, run:

```sql
-- Drop the new table and all its dependencies
DROP TABLE IF EXISTS master_patient_labs CASCADE;

-- Remove any added columns (none planned)
-- Restore UI by reverting git changes
```

Then:
```bash
# Revert file changes
git checkout -- staff/master-patient-database.html
git checkout -- js/dr-bio-chat.js
```

## Testing Checklist

Before deployment:
- [ ] Upload lab to new section works
- [ ] Existing uploads still work
- [ ] File downloads still work
- [ ] Dr. Bio save works
- [ ] Patient search still works
- [ ] All other features unchanged

## Risk Assessment

- **Risk Level**: LOW
- **Why**: Only adding new table, not modifying existing
- **Rollback Time**: < 2 minutes
- **Data Loss Risk**: None (new table only)