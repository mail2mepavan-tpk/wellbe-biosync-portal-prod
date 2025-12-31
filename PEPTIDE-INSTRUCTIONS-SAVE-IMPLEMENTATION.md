# Peptide Instructions Save to Patient File - Implementation Guide

## Overview
This implementation allows peptide administration instructions to be automatically saved to a patient's file whenever they are printed. The system integrates with the master patient database and provides a comprehensive audit trail.

## System Components

### 1. Enhanced Peptide Instructions Page
**File:** `/protocols/peptide-client-instructions-enhanced.html`
- Patient lookup functionality via email, phone, or patient ID
- Save & Print button that saves instructions before printing
- Automatic patient information population
- Customizable dosing fields

### 2. Original Peptide Instructions Page (Updated)
**File:** `/protocols/peptide-client-instructions.html`
- Simple patient ID input field
- Save & Print functionality
- Backward compatible with existing workflows

### 3. Backend Functions

#### a. Save Peptide Instructions (HTML Version)
**File:** `/netlify/functions/save-peptide-instructions-html.js`
- Saves instructions as HTML file in patient's document folder
- Creates metadata record in `master_patient_uploads` table
- Logs action in audit trail
- Adds note to patient record

#### b. Patient Lookup
**File:** `/netlify/functions/patient-lookup-peptide.js`
- Searches patients by email, phone, or patient ID
- Returns patient information for auto-population
- Logs lookups in audit trail

## Database Integration

### Storage Structure
- Files are saved to: `patient-files/patients/{patientId}/documents/`
- Naming convention: `{PatientName}_{PeptideName}_instructions_{Date}.html`

### Database Records Created

1. **master_patient_uploads**
   - File metadata
   - Category: 'instructions'
   - Sub-category: 'peptide'
   - Visibility: 'patient' (allows patient access)

2. **master_patient_notes**
   - Automatic note added: "Peptide instructions generated and saved: {PeptideName}"
   - Category: 'clinical'

3. **audit_log**
   - Records all actions for compliance
   - Tracks who saved instructions and when

## Usage Instructions

### For Staff

#### Using Enhanced Version (Recommended)
1. Open peptide instructions: `/protocols/peptide-client-instructions-enhanced.html?peptide={peptideId}`
2. Search for patient using email, phone, or patient ID
3. Verify patient information
4. Fill in dosing details
5. Click "Save & Print Instructions"
6. Instructions are saved to patient file and printed

#### Using Simple Version
1. Open peptide instructions: `/protocols/peptide-client-instructions.html?peptide={peptideId}`
2. Enter patient name
3. Enter patient ID (optional - if provided, will save to file)
4. Fill in dosing details
5. Click "Save & Print Instructions" or "Print Only"

### Supported Peptides
- `bpc157` - BPC-157 (Body Protection Compound)
- `tb500` - TB-500 (Thymosin Beta-4)
- `semaglutide` - Semaglutide (GLP-1 Agonist)
- `tirzepatide` - Tirzepatide (GLP-1/GIP Agonist)
- `cjc1295` - CJC-1295 (Growth Hormone Releasing Hormone)
- `ipamorelin` - Ipamorelin (Growth Hormone Releasing Peptide)
- `tesamorelin` - Tesamorelin (Growth Hormone Releasing Hormone)

## Security Features

1. **Role-Based Access**
   - Only authenticated staff can save instructions
   - Patient-visible files can be accessed by patients

2. **Audit Trail**
   - All saves and lookups are logged
   - Includes timestamp, actor, and action details

3. **Data Validation**
   - Patient ID verification
   - Sanitized file names
   - Proper error handling

## Benefits

1. **Compliance**
   - Complete audit trail of all instructions provided
   - Timestamp documentation
   - Staff accountability

2. **Patient Care**
   - Patients can access their instructions online
   - Consistent formatting
   - Complete dosing history

3. **Efficiency**
   - One-click save and print
   - Automatic patient lookup
   - No manual filing required

## Technical Requirements

### Environment Variables Required
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

### Database Tables Required
- `master_patients`
- `master_patient_uploads`
- `master_patient_notes`
- `audit_log`

### Storage Bucket Required
- `patient-files` (private bucket with RLS enabled)

## Deployment Steps

1. Deploy Netlify Functions:
   - `save-peptide-instructions-html.js`
   - `patient-lookup-peptide.js`

2. Update peptide instructions pages

3. Test with a test patient:
   - Verify lookup works
   - Confirm save creates all records
   - Check file is accessible

4. Train staff on new workflow

## Future Enhancements

1. **PDF Generation**
   - Convert HTML to PDF for better formatting
   - Requires adding puppeteer dependencies

2. **Batch Instructions**
   - Save multiple peptide instructions at once
   - Useful for combination therapies

3. **Template Management**
   - Allow customization of instruction templates
   - Provider-specific modifications

4. **Integration with Prescriptions**
   - Link to prescription records
   - Auto-populate from prescription data

## Troubleshooting

### Common Issues

1. **"No patient found"**
   - Verify patient exists in master_patients table
   - Check search term format (email must be exact match)

2. **Save fails**
   - Check Netlify function logs
   - Verify environment variables are set
   - Ensure storage bucket exists

3. **Instructions not visible to patient**
   - Verify visibility is set to 'patient'
   - Check patient portal file access permissions

### Support
For technical issues, check:
- Netlify function logs
- Supabase logs
- Browser console for client-side errors