/**
 * BioSync Form Submission Fix
 * Ensures all multi-step form data is properly submitted
 */

// Option 1: Mirror values to hidden inputs (add to Step 5)
function mirrorFormDataToHiddenInputs(formData) {
  // Create or update hidden inputs for all important fields
  const hiddenFields = {
    // Personal info
    'name': `${formData.personal?.first_name || ''} ${formData.personal?.last_name || ''}`.trim(),
    'first_name': formData.personal?.first_name || '',
    'last_name': formData.personal?.last_name || '',
    'email': formData.personal?.email || '',
    'phone': formData.personal?.mobile_phone || '',
    'dob': formData.personal?.dob || '',
    'preferred_location': formData.personal?.preferred_location || '',
    
    // Address
    'address1': formData.personal?.address1 || '',
    'city': formData.personal?.city || '',
    'state': formData.personal?.state || '',
    'zip': formData.personal?.zip || '',
    
    // Services & Goals
    'Selected Services': (formData.services?.services || []).join(', '),
    'primary_goals': formData.services?.primary_goals || '',
    'timeline': formData.services?.timeline || '',
    
    // Health
    'Motivation Level': formData.health?.motivation_scale ? `${formData.health.motivation_scale}/10` : '',
    'motivation_scale': formData.health?.motivation_scale || '',
    'health_conditions': formData.health?.health_conditions || '',
    'medications': formData.health?.medications || '',
    
    // Insurance
    'insurance_type': formData.insurance?.insurance_type || '',
    
    // Metadata
    'final_submit': 'true'
  };
  
  // Add hidden inputs to the form
  const form = document.getElementById('biosync-intake-form');
  if (!form) return;
  
  Object.entries(hiddenFields).forEach(([name, value]) => {
    let input = form.querySelector(`input[type="hidden"][name="${name}"]`);
    if (!input) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      form.appendChild(input);
    }
    input.value = value;
  });
  
  // Also add services as array
  const services = formData.services?.services || [];
  services.forEach(service => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'services[]';
    input.value = service;
    form.appendChild(input);
  });
}

// Option 2: Submit as JSON (recommended)
async function submitFormAsJSON(formData) {
  // Flatten the nested structure
  const intake = {
    // Personal info
    first_name: formData.personal?.first_name || '',
    last_name: formData.personal?.last_name || '',
    email: formData.personal?.email || '',
    mobile_phone: formData.personal?.mobile_phone || '',
    dob: formData.personal?.dob || '',
    preferred_location: formData.personal?.preferred_location || '',
    
    // Address
    address1: formData.personal?.address1 || '',
    address2: formData.personal?.address2 || '',
    city: formData.personal?.city || '',
    state: formData.personal?.state || '',
    zip: formData.personal?.zip || '',
    
    // Services & Goals
    services: formData.services?.services || [],
    primary_goals: formData.services?.primary_goals || '',
    timeline: formData.services?.timeline || '',
    reason_for_inquiry: formData.services?.reason_for_inquiry || '',
    
    // Health
    motivation_scale: formData.health?.motivation_scale || '10',
    health_conditions: formData.health?.health_conditions || '',
    medications: formData.health?.medications || '',
    supplements: formData.health?.supplements || '',
    pain_description: formData.health?.pain_description || '',
    previous_treatments: formData.health?.previous_treatments || '',
    
    // Insurance
    insurance_type: formData.insurance?.insurance_type || 'self',
    
    // Files (upload separately first, then include URLs)
    blood_work_files: formData.health?.blood_work ? 'Uploaded' : null,
    insurance_card: formData.insurance?.insurance_card ? 'Uploaded' : null,
    license: formData.insurance?.license ? 'Uploaded' : null,
    
    // Metadata
    referral_source: formData.personal?.referral_source || '',
    gender: formData.personal?.gender || '',
    emergency_contact_name: formData.personal?.emergency_contact_name || '',
    emergency_contact_phone: formData.personal?.emergency_contact_phone || '',
    
    // Consent
    consent_agree: formData.consent?.consent_agree || false,
    marketing_consent: formData.consent?.marketing_consent || false,
    electronic_signature: formData.consent?.electronic_signature || '',
    signature_date: formData.consent?.signature_date || new Date().toISOString(),
    
    // Important flags
    final_submit: true,
    submission_date: new Date().toISOString(),
    form_version: 'v3.5.11',
    intent: formData.metadata?.intent || 'biosync-only'
  };
  
  try {
    const response = await fetch('/.netlify/functions/biosync-intake-handler', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(intake)
    });
    
    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }
    
    const result = await response.json();
    
    if (result.success && result.redirect_url) {
      // Clear saved data
      localStorage.removeItem('biosync_formData');
      // Redirect to thank you page
      window.location.href = result.redirect_url;
    } else {
      throw new Error(result.error || 'Submission failed');
    }
    
  } catch (error) {
    console.error('Submission error:', error);
    alert('There was an error submitting your form. Please try again or contact us directly.');
    throw error;
  }
}

// Option 3: Fix the existing form submission
function fixMultiStepFormSubmission() {
  // Find the submit button
  const submitBtn = document.querySelector('button[onclick="submitForm()"]');
  if (!submitBtn) return;
  
  // Replace the submit handler
  submitBtn.onclick = async function(e) {
    e.preventDefault();
    
    // Get the formData from the global variable
    if (typeof formData === 'undefined') {
      console.error('formData not found');
      return;
    }
    
    // Save current step data
    if (typeof saveStepData === 'function') {
      saveStepData(5);
    }
    
    // Option A: Use JSON submission (recommended)
    await submitFormAsJSON(formData);
    
    // Option B: Fix the FormData submission
    // mirrorFormDataToHiddenInputs(formData);
    // document.getElementById('biosync-intake-form').submit();
  };
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', fixMultiStepFormSubmission);
} else {
  fixMultiStepFormSubmission();
}

// Export for use in other scripts
window.BioSyncFormFix = {
  mirrorFormDataToHiddenInputs,
  submitFormAsJSON,
  fixMultiStepFormSubmission
};