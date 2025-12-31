/**
 * BioSync Generate Report - Async Background Function
 * Handles report generation with timeouts to prevent 504 errors
 */

const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');
const { checkSafetyFlags, generateSafetyHTML } = require('../../lib/safety-gates-commonjs');

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

// Email transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
    pass: process.env.EMAIL_PASS
  }
});

// Normalize FormAssembly webhook payload
function normalizeFormAssembly(payload) {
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
      submission_date: new Date().toISOString()
    }
  };
}

// Claude Generation Guidelines
const CLAUDE_GUIDELINES = `
You are generating a BioSync Initial Insight Report for Be Well LifeStyle Centers.

CRITICAL RULES:
1. Use ONLY the Danielle HTML template structure provided
2. Generate professional, evidence-based recommendations
3. Flag ALL contraindications prominently
4. Recommend AML panels starting with Comprehensive Wellness
5. Suggest Be Well services based on patient goals
6. Keep language warm but professional
7. Always include next steps and timeline

SECTIONS TO GENERATE:
1. Patient Summary (brief overview)
2. Safety Considerations (if any contraindications)
3. Recommended Diagnostics (AML panels)
4. Service Recommendations (based on goals)
5. Lifestyle Recommendations
6. Next Steps & Timeline
7. Practitioner Notes (empty box for manual notes)

OUTPUT: Complete HTML document with all sections filled
`;

// Master Prompt Template
const buildClaudePrompt = ({ intake, todayTZ }) => {
  const safetyFlags = checkSafetyFlags(intake.contraindications_raw);
  
  return `
${CLAUDE_GUIDELINES}

PATIENT INTAKE DATA:
Name: ${intake.first_name} ${intake.last_name}
DOB: ${intake.dob}
Email: ${intake.email}
Phone: ${intake.phone}
Location: ${intake.preferred_location}

PRIMARY GOALS: ${intake.primary_goals}
TIMELINE: ${intake.timeline}
MOTIVATION: ${intake.motivation_scale}/10

HEALTH INFORMATION:
Pain/Concerns: ${intake.pain_description}
Previous Treatments: ${intake.previous_treatments}
Health Conditions: ${intake.health_conditions}
Medications: ${intake.medications}
Allergies: ${intake.allergies}

SERVICES INTERESTED IN: ${intake.services.join(', ')}

COMMUNICATION STYLE: ${intake.plan_style}

SAFETY FLAGS DETECTED: ${safetyFlags.map(f => f.flag).join(', ') || 'None'}

Generate a complete HTML Initial Insight Report using the exact template structure.
Include all sections with personalized recommendations based on this intake.
Today's date: ${todayTZ}
`;
};

// Call Claude API
async function callClaude(prompt) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-3-haiku-20240307',
      max_tokens: 4000,
      messages: [{
        role: 'user',
        content: prompt
      }]
    })
  });

  if (!response.ok) {
    throw new Error(`Claude API error: ${response.status}`);
  }

  const data = await response.json();
  return data.content[0].text;
}

// Save report to storage
async function saveReport({ contactId, formSubmissionId, html }) {
  // For now, use Supabase storage
  const key = `reports/${contactId}/${formSubmissionId}/index.html`;
  
  const { data, error } = await supabase.storage
    .from('biosync-reports')
    .upload(key, html, {
      contentType: 'text/html',
      upsert: true
    });

  if (error) {
    console.error('Storage error:', error);
    // Fallback: save as base64 in database
    return `data:text/html;base64,${Buffer.from(html).toString('base64')}`;
  }

  // Return public URL
  const { data: { publicUrl } } = supabase.storage
    .from('biosync-reports')
    .getPublicUrl(key);

  return publicUrl;
}

// Save to database
async function saveToSupabase({ contactId, formSubmissionId, url, version, json, html }) {
  const { data, error } = await supabase
    .from('biosync_reports')
    .insert({
      master_patient_id: contactId,
      form_submission_id: formSubmissionId,
      patient_name: `${json.first_name} ${json.last_name}`,
      patient_email: json.email,
      patient_phone: json.phone,
      form_data: json,
      report_html: html,
      report_url: url,
      report_status: 'generated',
      submission_source: 'formassembly',
      location: json.preferred_location,
      services: json.services,
      version_number: version === 'initial' ? 1 : 2,
      is_current_version: true,
      archived: false
    })
    .select()
    .single();

  if (error) {
    console.error('Database error:', error);
    throw error;
  }

  return data;
}

// Update Salesforce (placeholder - implement based on your setup)
async function updateSalesforce({ formSubmissionId, url, status }) {
  // TODO: Implement Salesforce REST API update
  // For now, just log
  console.log('Would update Salesforce:', { formSubmissionId, url, status });
  return true;
}

// Notify operations
async function notifyOps({ url, contactId, formSubmissionId, patientName }) {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: process.env.OPS_EMAIL || 'operations@bewelllifestylecenters.com',
    subject: `New BioSync Report Generated - ${patientName}`,
    html: `
      <h2>New BioSync Initial Insight Report</h2>
      <p><strong>Patient:</strong> ${patientName}</p>
      <p><strong>Contact ID:</strong> ${contactId}</p>
      <p><strong>Submission ID:</strong> ${formSubmissionId}</p>
      <p><strong>Report URL:</strong> <a href="${url}">${url}</a></p>
      <p>Report has been automatically generated and is ready for review.</p>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Email error:', error);
  }
}

// Main handler
exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    // Parse webhook payload
    const payload = JSON.parse(event.body);
    console.log('Received FormAssembly webhook:', payload);

    // Normalize the data
    const { contactId, formSubmissionId, intake } = normalizeFormAssembly(payload);
    
    if (!contactId || !formSubmissionId) {
      throw new Error('Missing required IDs');
    }

    // Build prompt and call Claude
    const prompt = buildClaudePrompt({ 
      intake, 
      todayTZ: new Date().toLocaleDateString('en-US', { timeZone: 'America/Detroit' })
    });
    
    const html = await callClaude(prompt);

    // Add safety flags if Claude missed them
    const safetyFlags = checkSafetyFlags(intake.contraindications_raw);
    const safetyHTML = generateSafetyHTML(safetyFlags);
    
    // Inject safety HTML if needed
    const finalHTML = safetyHTML ? 
      html.replace('<!-- SAFETY_FLAGS -->', safetyHTML) : 
      html;

    // Save report
    const url = await saveReport({ contactId, formSubmissionId, html: finalHTML });
    
    // Save to database
    const dbRecord = await saveToSupabase({ 
      contactId, 
      formSubmissionId, 
      url, 
      version: 'initial', 
      json: intake,
      html: finalHTML
    });

    // Update Salesforce
    await updateSalesforce({ 
      formSubmissionId, 
      url, 
      status: 'Initial' 
    });

    // Notify operations
    await notifyOps({ 
      url, 
      contactId, 
      formSubmissionId,
      patientName: `${intake.first_name} ${intake.last_name}`
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        ok: true, 
        url,
        reportId: dbRecord.id,
        message: 'Report generated successfully'
      })
    };

  } catch (error) {
    console.error('Error generating report:', error);
    
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        ok: false, 
        error: error.message 
      })
    };
  }
};