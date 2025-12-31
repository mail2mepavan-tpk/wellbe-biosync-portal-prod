/**
 * Fix Date of Birth Validation Across All Forms
 * This script adds explicit date_of_birth validation to all intake forms
 * to ensure the field is never submitted as "Not provided"
 */

// The validation code to add to each form's submit function
const validationCode = `
                // Explicit date of birth validation
                if (!data.date_of_birth) {
                    const dobField = document.getElementById('dob') || document.getElementById('date_of_birth');
                    if (dobField && dobField.value) {
                        data.date_of_birth = dobField.value;
                    } else {
                        alert('Please enter your date of birth before submitting the form.');
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = '<i class="fas fa-check"></i> Submit Form';
                        return;
                    }
                }`;

// List of forms that need the fix
const formsToFix = [
    'massage-intake-multistep.html',
    'iv-therapy-consent-multistep.html', 
    'blood-urine-consent-multistep.html',
    'colon-therapy-consent-multistep.html',
    'dry-needling-consent-multistep.html',
    'cupping-consent-multistep.html',
    'unified-intake.html'
];

console.log(`
Fix Instructions:
=================

For each form listed below, add the validation code after the form data is collected
but before it's sent to the server. 

Forms to update:
${formsToFix.map(f => '- ' + f).join('\n')}

Validation code to add:
${validationCode}

Look for these patterns in each form:
1. "const data = {}" or similar data collection
2. "submitBtn.disabled = true" or form submission start
3. Add the validation code right after data collection

This ensures date_of_birth is always captured and validated before submission.
`);