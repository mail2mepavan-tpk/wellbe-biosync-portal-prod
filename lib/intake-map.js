/**
 * Maps FormAssembly webhook payload to normalized structure for Claude
 */

export function normalizeFormAssembly(payload) {
  // Extract nested fields safely
  const getField = (obj, path, defaultValue = '') => {
    return path.split('.').reduce((curr, prop) => curr?.[prop], obj) || defaultValue;
  };

  // Map services array
  const mapServices = (servicesData) => {
    if (Array.isArray(servicesData)) return servicesData;
    if (typeof servicesData === 'string') return [servicesData];
    if (servicesData?.['services[]']) return servicesData['services[]'];
    return [];
  };

  // Extract file URLs
  const extractFileUrls = (payload) => {
    const files = {};
    
    // Common file field patterns
    const fileFields = ['blood_work', 'medical_records', 'xray', 'mri', 'insurance_card'];
    
    fileFields.forEach(field => {
      if (payload[field]) {
        files[field] = Array.isArray(payload[field]) ? payload[field] : [payload[field]];
      }
    });
    
    return files;
  };

  // Build contraindications string
  const buildContraindications = (payload) => {
    const fields = [
      payload['health_concerns'],
      payload['medical_conditions'],
      payload['medications'],
      payload['allergies'],
      payload['contraindications'],
      payload['notes']
    ];
    
    return fields
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
  };

  return {
    // Salesforce IDs
    contactId: getField(payload, 'salesforce.contactId') || getField(payload, 'Contact_Id__c'),
    formSubmissionId: getField(payload, 'salesforce.formSubmissionId') || getField(payload, 'submission_id'),
    
    // Core intake data
    intake: {
      // Personal Info
      first_name: payload['First Name'] || payload.firstName || payload.first_name || '',
      last_name: payload['Last Name'] || payload.lastName || payload.last_name || '',
      email: payload['Email'] || payload.email || '',
      phone: payload['Phone'] || payload.phone || payload.mobile_phone || '',
      dob: payload['Date of Birth'] || payload.dob || payload.date_of_birth || '',
      
      // Location
      preferred_location: payload['Preferred Location'] || payload.preferred_location || payload.location || 'birmingham',
      
      // Health Information
      pain_description: payload['Pain Description'] || payload.pain_description || '',
      previous_treatments: payload['Previous Treatments'] || payload.previous_treatments || '',
      health_conditions: payload['Health Conditions'] || payload.health_conditions || '',
      medications: payload['Medications'] || payload.medications || '',
      allergies: payload['Allergies'] || payload.allergies || '',
      
      // Goals & Motivation
      primary_goals: payload['Primary Goals'] || payload.primary_goals || '',
      motivation_scale: payload['Motivation Scale'] || payload.motivation_scale || '5',
      success_factors: payload['Success Factors'] || payload.success_factors || '',
      obstacles: payload['Obstacles'] || payload.obstacles || '',
      timeline: payload['Timeline'] || payload.timeline || '',
      
      // Services
      services: mapServices(payload.services || payload['Services'] || payload['services[]']),
      
      // Communication Preferences
      plan_style: payload['Plan Style'] || payload.plan_style || 'direct',
      communication_preference: payload['Communication Preference'] || payload.communication_preference || '',
      
      // Insurance
      insurance_type: payload['Insurance Type'] || payload.insurance_type || 'self',
      
      // Files
      files: extractFileUrls(payload),
      
      // Safety Flags
      contraindications_raw: buildContraindications(payload),
      
      // Meta
      form_version: payload.form_version || 'formassembly',
      submission_date: payload.submission_date || new Date().toISOString(),
      intent: payload.intent || 'biosync-consultation'
    }
  };
}

/**
 * Validates required fields
 */
export function validateIntake(intake) {
  const required = ['first_name', 'last_name', 'email'];
  const missing = required.filter(field => !intake[field]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required fields: ${missing.join(', ')}`);
  }
  
  return true;
}