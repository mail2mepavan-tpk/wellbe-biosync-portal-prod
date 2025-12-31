# Patient Email Composer Module

## Overview
This is a **NON-DESTRUCTIVE** module that adds email composition functionality to the Master Patient Database. It allows staff to generate personalized emails from Dr. Bio analyses and lab reports.

## Key Features
- ✅ 100% Safe - No existing systems are modified
- ✅ Feature flag controlled (OFF by default)
- ✅ Read-only access to existing data
- ✅ Versioned email templates
- ✅ Complete audit trail
- ✅ WYSIWYG email editor
- ✅ Print functionality
- ✅ Reuses existing email infrastructure

## Installation Steps

### 1. Run Database Migration
```sql
-- Run in Supabase SQL Editor
-- File: /sql/add-patient-email-composer.sql
```

### 2. Add Integration Script to Master Patient Database
Add this script tag at the bottom of `/staff/master-patient-database.html`:
```html
<!-- Patient Email Composer Module -->
<script type="module">
import EmailComposerUI from '../modules/patient-comm/email-composer-ui.js';

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    // Check for Dr. Bio labs and add compose buttons
    const checkForLabs = setInterval(() => {
        const labSections = document.querySelectorAll('.patient-labs-section');
        if (labSections.length > 0) {
            clearInterval(checkForLabs);
            
            // Add compose buttons to Dr. Bio entries
            labSections.forEach(section => {
                const drBioEntries = section.querySelectorAll('.lab-entry[data-type="dr-bio"]');
                drBioEntries.forEach(entry => {
                    if (!entry.querySelector('.compose-email-btn')) {
                        const patientId = entry.closest('[data-patient-id]')?.dataset.patientId;
                        const drBioId = entry.dataset.labId;
                        
                        if (patientId && drBioId) {
                            entry.dataset.patientId = patientId;
                            entry.dataset.drBioId = drBioId;
                            entry.classList.add('dr-bio-lab-entry');
                        }
                    }
                });
            });
            
            // Initialize composer
            if (window.emailComposer) {
                window.emailComposer.addComposeButtons();
            }
        }
    }, 1000);
});
</script>
```

### 3. Enable Feature Flag (When Ready)
```sql
-- Run in Supabase to enable the feature
UPDATE features 
SET enabled = true 
WHERE name = 'email_from_report';
```

## How It Works

### 1. User clicks "Compose Email" on a Dr. Bio lab entry
### 2. System generates personalized email using AI analysis
### 3. User can edit in WYSIWYG editor
### 4. Options to:
   - Save as draft
   - Send email
   - Print for handout

## Template System

### Default Templates Included:
1. **BeWell_Lab_Summary** - Standard lab results
2. **DrBio_Analysis** - Dr. Bio AI analysis format

### Template Variables:
- `{{patient.first_name}}` - Patient's first name
- `{{lab.date}}` - Lab/analysis date
- `{{analysis.key_findings}}` - Key findings array
- `{{recommendations}}` - Recommendations object
- And many more...

## Security & Permissions
- Only staff with appropriate roles can generate/send emails
- All actions are logged in `comm_audit` table
- Patient data is never modified
- Uses existing authentication system

## Rollback Instructions
If needed, the system can be completely removed:
```sql
-- Disable feature first
UPDATE features SET enabled = false WHERE name = 'email_from_report';

-- Then drop tables (optional)
DROP TABLE IF EXISTS comm_audit CASCADE;
DROP TABLE IF EXISTS patient_communications CASCADE;
DROP TABLE IF EXISTS email_templates CASCADE;
```

## Testing Checklist
- [ ] Feature flag shows as disabled by default
- [ ] Compose buttons only appear when feature is enabled
- [ ] Email generation works for Dr. Bio analyses
- [ ] Editor allows text formatting
- [ ] Save draft functionality works
- [ ] Send email uses existing email system
- [ ] Print creates clean output
- [ ] Audit trail captures all actions

## Troubleshooting

### Compose buttons not appearing
1. Check feature flag is enabled
2. Verify Dr. Bio labs have proper data attributes
3. Check browser console for errors

### Email not sending
1. Verify EMAIL_PASS environment variable is set
2. Check patient has valid email address
3. Review Netlify function logs

### Template not rendering correctly
1. Check template syntax in database
2. Verify merge payload has expected structure
3. Test with simplified template first

## Support
For issues or questions, check:
1. Browser console for JavaScript errors
2. Netlify function logs for backend errors
3. Supabase logs for database issues
4. Audit trail for action history