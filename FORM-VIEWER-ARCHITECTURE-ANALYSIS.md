# Be Well Website Form System Architecture Analysis

## Executive Summary

The Be Well website has a complex patient intake form system with multiple issues:

1. **Form Structure**: Multi-step forms (5-7 steps) collect patient data
2. **Data Storage**: All form data is stored as JSON in `patient_forms` table
3. **Viewer Mismatch**: Current viewers show hardcoded fields that don't match what forms actually submit
4. **User Request**: Need viewers to show exact snapshot of filled forms, page by page

## Current Architecture

### Form Types Identified

1. **Colon Hydrotherapy Consent** (`colon-therapy-consent-multistep.html`)
   - 5 steps: Patient Info → Medical History → Contraindications → Understanding & Consent → Sign & Submit

2. **Chiropractic Initial Intake** (`chiropractic-intake-multistep.html`)
   - 7 steps: Personal Info → Current Symptoms → Medical History → Insurance → Treatment Consent → Legal & Financial → Review

3. **Massage Therapy Intake** (`massage-intake-multistep.html`)
   - Multiple steps with health history and consent

4. **Other Forms**:
   - Blood/Urine Lab Testing Consent
   - IV/Vitamin/Peptide Therapy
   - Dry Needling Consent
   - Cupping Therapy Consent

### Data Flow

1. **Form Submission**:
   - Forms collect data in HTML fields
   - JavaScript collects all form data into a single object
   - Sends to `/netlify/functions/patient-forms-handler`
   - Handler stores data in `patient_forms` table as JSONB

2. **Form Storage Structure**:
   ```sql
   patient_forms table:
   - id: UUID
   - patient_id: UUID (links to master_patients)
   - form_type: VARCHAR (e.g., 'chiropractic-intake')
   - form_data: JSONB (all form fields)
   - submitted_at: TIMESTAMP
   ```

3. **Form Viewing**:
   - `/netlify/functions/patient-forms-view` retrieves form data
   - Various viewer HTML files display the data
   - Currently using hardcoded field mappings

## Problems Identified

### 1. Field Name Mismatches
- Forms use different field names than viewers expect
- Example: Form sends `mobile_phone`, viewer looks for `phone`
- Example: Form sends `address1`, viewer looks for `address`

### 2. Hardcoded Viewer Structure
- Current viewers (`view-patient-form.html`, etc.) have predefined sections
- Don't reflect actual form structure or pages
- Show fields that may not exist in submitted data
- Miss fields that were actually submitted

### 3. No Page Structure Preservation
- Forms are multi-step but data is flattened into single JSON object
- No metadata about which fields belong to which step/page
- Can't recreate original form structure in viewer

### 4. Duplicate Fields
- Some fields appear multiple times in different contexts
- Viewers may show duplicates or wrong versions
- No clear mapping of field to its original location

## Form Field Analysis

### Example: Chiropractic Intake Form
- **Total Fields**: ~146 unique fields
- **Field Types**:
  - Text inputs: 31
  - Select dropdowns: 19
  - Textareas: 10
  - Checkboxes: 76 (arrays)
  - File uploads: 2
  - Signatures: Multiple

### Field Categories by Step:
1. **Personal Information** (23 fields)
2. **Current Symptoms** (70+ fields including checkbox arrays)
3. **Medical History** (24 fields)
4. **Insurance Information** (10 fields)
5. **Treatment Consent** (4 fields)
6. **Legal & Financial** (10 fields)
7. **Review & Submit** (1 field)

## Recommended Solution

### 1. Enhanced Form Submission
Modify forms to include step/page metadata:
```javascript
const formData = {
  form_type: 'chiropractic-intake',
  form_structure: {
    steps: [
      {
        step: 1,
        title: 'Personal Information',
        fields: ['first_name', 'last_name', 'email', ...]
      },
      // ... other steps
    ]
  },
  form_data: {
    // actual field values
  }
}
```

### 2. Page-by-Page Viewer
Create new viewer that:
- Reads form structure metadata
- Displays data in original step/page format
- Shows only fields that were actually in each step
- Preserves original form flow

### 3. Field Mapping Registry
Create central registry of:
- Form types and their structures
- Field names and display labels
- Step/page organization
- Field types and formatting rules

### 4. Dynamic Rendering
Use the existing `view-patient-form-dynamic.html` approach but enhance to:
- Group fields by original form steps
- Display in tabbed or paginated format
- Show exact snapshot of what user filled out

## Implementation Priority

1. **Immediate**: Use `view-patient-form-dynamic.html` for all viewing (shows all submitted fields)
2. **Short-term**: Add step metadata to form submissions
3. **Medium-term**: Create enhanced page-by-page viewer
4. **Long-term**: Standardize field names across all forms

## Files Involved

### Forms
- `/forms/*-multistep.html` - Multi-step intake forms
- `/forms/prefill-form-params.js` - Form prefilling logic

### Handlers
- `/netlify/functions/patient-forms-handler.js` - Submission processing
- `/netlify/functions/patient-forms-view.js` - Data retrieval

### Viewers
- `/staff/view-patient-form.html` - Main viewer (hardcoded)
- `/staff/view-patient-form-dynamic.html` - Dynamic viewer (recommended)
- `/staff/view-*-form.html` - Specific form viewers

### Database
- `patient_forms` table - Stores all submissions
- `form_data` JSONB column - Contains all field data

## Next Steps

1. Audit all forms to document their exact structure
2. Modify form submission to include step metadata
3. Create enhanced viewer with page-by-page display
4. Test with real form submissions
5. Deploy incrementally starting with one form type