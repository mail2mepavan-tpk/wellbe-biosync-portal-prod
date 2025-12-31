/**
 * BioSync Intake Handler v10 - Simplified Template for Performance
 * Reduces timeout issues while maintaining safety controls
 */

const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');
const { 
  buildSafetyJSON, 
  generateSafetyHTML, 
  violatesSafetyContract 
} = require('../../lib/safety-gates-strict');

// Initialize Supabase
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                   process.env.SUPABASE_SERVICE_ROLE_KEY || 
                   process.env.SUPABASE_ANON_KEY;

if (!process.env.SUPABASE_URL || !supabaseKey) {
  console.error('Missing Supabase environment variables');
}

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  supabaseKey || ''
);

// Email transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
    pass: process.env.EMAIL_PASS
  }
});

// Simplified Claude Guidelines - Faster Processing
const CLAUDE_GUIDELINES = `
Generate a Be Well BioSync™ Initial Insight Report.

RULES:
1. Use ONLY data from the provided intake object
2. If a field is missing, show "Not provided"
3. Never invent or infer information
4. Safety section uses ONLY the provided SAFETY_JSON

Generate this HTML structure:

<!DOCTYPE html>
<html>
<head>
    <title>Be Well BioSync™ Initial Insight Report</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; }
        h1 { color: #667eea; border-bottom: 3px solid #667eea; padding-bottom: 10px; }
        h2 { color: #4b5563; margin-top: 30px; }
        .section { margin-bottom: 30px; padding: 20px; background: #f9fafb; border-radius: 8px; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
        .info-item { margin-bottom: 10px; }
        .label { font-weight: bold; color: #374151; }
    </style>
</head>
<body>
    <h1>Be Well BioSync™ Initial Insight Report</h1>
    <p>Report Date: [TODAY]</p>
    
    <div class="section">
        <h2>Client Information</h2>
        <div class="info-grid">
            <div class="info-item"><span class="label">Name:</span> [intake.name]</div>
            <div class="info-item"><span class="label">DOB:</span> [intake.dob]</div>
            <div class="info-item"><span class="label">Phone:</span> [intake.phone]</div>
            <div class="info-item"><span class="label">Email:</span> [intake.email]</div>
            <div class="info-item"><span class="label">Location:</span> [intake.location]</div>
        </div>
    </div>
    
    <div class="section">
        <h2>Health Goals & Services</h2>
        <p><strong>Primary Goals:</strong> [intake.primary_goals]</p>
        <p><strong>Timeline:</strong> [intake.timeline]</p>
        <p><strong>Services Requested:</strong> [intake.services as list]</p>
        <p><strong>Motivation Level:</strong> [intake.motivation_scale]/10</p>
    </div>
    
    <div class="section">
        <h2>Current Health Status</h2>
        <p><strong>Health Conditions:</strong> [intake.health_conditions]</p>
        <p><strong>Medications:</strong> [intake.medications]</p>
        <p><strong>Supplements:</strong> [intake.supplements]</p>
        <p><strong>Previous Treatments:</strong> [intake.previous_treatments]</p>
    </div>
    
    <div class="section">
        <h2>Safety & Clearance</h2>
        [If SAFETY_JSON.flags empty, show green "No contraindications reported" badge]
        [If SAFETY_JSON.flags has items, show the on-hold and ok-to-start lists]
    </div>
    
    <div class="section">
        <h2>Recommended Next Steps</h2>
        <ul>
            <li>Schedule initial consultation</li>
            <li>Upload recent blood work if available</li>
            <li>Complete any additional assessments</li>
        </ul>
    </div>
    
    <div class="section">
        <h2>Practitioner Notes</h2>
        <p style="color: #6b7280; font-style: italic;">To be added during consultation</p>
    </div>
    
    <p style="margin-top: 50px; font-size: 0.9em; color: #6b7280;">
        <strong>Disclaimer:</strong> This report is for informational purposes only and is not a substitute for professional medical advice.
    </p>
</body>
</html>

Use the exact values from intake data. Show "Not provided" for any missing fields.
`;

// Parse multipart form data with better boundary handling
function parseMultipartData(body, boundary) {
  console.log('Parsing multipart with boundary:', boundary);
  const parts = body.split(boundary);
  const formData = {};
  let fieldCount = 0;
  
  for (const part of parts) {
    if (part.includes('Content-Disposition: form-data')) {
      const nameMatch = part.match(/name="([^"]+)"/);
      if (nameMatch) {
        const fieldName = nameMatch[1];
        
        // Find the value between the double CRLF and the next boundary
        const doubleCRLF = '\r\n\r\n';
        const valueStartIndex = part.indexOf(doubleCRLF);
        
        if (valueStartIndex !== -1) {
          const valueStart = valueStartIndex + doubleCRLF.length;
          // Remove trailing CRLF and any --, trim whitespace
          let value = part.substring(valueStart).replace(/\r\n--$/, '').replace(/\r\n$/, '').trim();
          
          if (value) {
            fieldCount++;
            console.log(`Field ${fieldCount}: ${fieldName} = "${value.substring(0, 50)}${value.length > 50 ? '...' : ''}"`);
            
            // Handle array fields
            if (fieldName.endsWith('[]')) {
              if (!formData[fieldName]) {
                formData[fieldName] = [];
              }
              formData[fieldName].push(value);
            } else {
              formData[fieldName] = value;
            }
          }
        }
      }
    }
  }
  
  console.log(`Parsed ${fieldCount} fields from multipart data`);
  return formData;
}

// Robust form data parser that handles JSON, multipart, and urlencoded
async function parseRequest(event) {
  const headers = event.headers || {};
  const contentType = (headers['content-type'] || headers['Content-Type'] || '').toLowerCase();
  
  // Decode body if base64 encoded (Netlify sometimes does this)
  const bodyText = event.isBase64Encoded 
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;
  
  console.log('Content-Type:', contentType);
  console.log('Body length:', bodyText.length);
  console.log('Is Base64:', event.isBase64Encoded);
  
  // JSON submission (recommended)
  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(bodyText);
    } catch (e) {
      console.error('JSON parse error:', e);
      return {};
    }
  }
  
  // Multipart form data (with files)
  if (contentType.includes('multipart/form-data')) {
    const boundaryMatch = contentType.match(/boundary=([^;]+)/);
    if (boundaryMatch) {
      const boundary = '--' + boundaryMatch[1].trim();
      return parseMultipartData(bodyText, boundary);
    }
  }
  
  // URL encoded form data (default)
  const params = new URLSearchParams(bodyText);
  const formData = {};
  
  for (const [key, value] of params.entries()) {
    if (key.endsWith('[]')) {
      if (!formData[key]) {
        formData[key] = [];
      }
      formData[key].push(value);
    } else {
      formData[key] = value;
    }
  }
  
  return formData;
}

// Normalize intake data from various form formats
function normalizeIntake(src) {
  // Helper to find value from multiple possible keys
  const get = (...keys) => {
    for (const key of keys) {
      const value = src?.[key];
      if (value != null && value !== '' && value !== 'undefined') {
        return value;
      }
    }
    return null;
  };
  
  // === CRITICAL FIX: Handle single name field ===
  const fullName = get('name', 'full_name', 'Full Name', 'Name');
  let first = get('first_name', 'First Name');
  let last = get('last_name', 'Last Name');
  
  // If we only have a full name, split it
  if ((!first || !last) && fullName) {
    const parts = String(fullName).trim().split(/\s+/);
    first = first || parts.shift() || '';
    last = last || (parts.length ? parts.join(' ') : '');
  }
  
  // === CRITICAL FIX: Parse services from comma-separated string or array ===
  let services = get('services[]', 'services', 'Selected Services');
  if (typeof services === 'string') {
    // Handle comma-separated: "Chiropractic, Dry Needling, Lab Analysis"
    services = services.split(',').map(s => s.trim()).filter(Boolean);
  } else if (!Array.isArray(services)) {
    services = [];
  }
  
  // === CRITICAL FIX: Extract motivation number from "5/10" format ===
  const motRaw = get('motivation_scale', 'Motivation Level');
  const motivation_scale = motRaw 
    ? (String(motRaw).match(/\d+/)?.[0] || motRaw)
    : '10';
  
  // Pretty format location
  const locRaw = get('preferred_location', 'location', 'Preferred Location') || 'Not specified';
  const preferred_location = locRaw === 'Not specified' 
    ? locRaw 
    : locRaw.charAt(0).toUpperCase() + locRaw.slice(1);
  
  // Build normalized intake object
  const normalized = {
    // Personal information - use the split names
    first_name: first || 'Not provided',
    last_name: last || 'Not provided',
    dob: get('dob', 'date_of_birth', 'Date of Birth') || 'Not provided',
    phone: get('mobile_phone', 'phone', 'Phone') || 'Not provided',
    email: get('email', 'Email') || 'Not provided',
    
    // Address
    address1: get('address1', 'address_1', 'address', 'Address') || '',
    address2: get('address2', 'address_2') || '',
    city: get('city', 'City') || '',
    state: get('state', 'State') || '',
    zip: get('zip', 'postal_code', 'Zip') || '',
    
    // Preferences with pretty formatting
    preferred_location,
    
    // Goals and timeline - check all possible field names
    primary_goals: get('primary_goals', 'goals', 'Primary Goals') || 'Not specified',
    timeline: get('timeline', 'Timeline') || 'Not specified',
    reason_for_inquiry: get('reason_for_inquiry') || '',
    
    // Health metrics - handle both exact and display names
    motivation_scale,
    pain_scale: get('pain_scale', 'pain') || '0',
    pain_description: get('pain_description') || 'No pain reported',
    
    // Health information
    health_conditions: get('health_conditions', 'conditions', 'Health Conditions') || 'None reported',
    medications: get('medications', 'Medications') || 'None',
    supplements: get('supplements', 'Supplements') || 'None',
    allergies: get('allergies', 'Allergies') || 'None',
    previous_treatments: get('previous_treatments') || 'None reported',
    recent_diagnostics: get('recent_diagnostics') || 'None reported',
    
    // Insurance
    insurance_type: get('insurance_type', 'Insurance Type') || 'Not specified',
    
    // Files - check all variations
    blood_work_files: get('blood_work_files', 'blood_work', 'bloodwork_files', 'Blood Work Files'),
    insurance_card: get('insurance_card', 'Insurance Card'),
    license: get('license', 'id_document', 'ID Document'),
    
    // Services array
    services,
    
    // Additional fields
    gender: get('gender') || '',
    emergency_contact_name: get('emergency_contact_name') || '',
    emergency_contact_phone: get('emergency_contact_phone') || '',
    
    // Metadata
    referral_source: get('referral_source', 'referred_by') || 'Not specified',
    submission_date: get('submission_date') || new Date().toISOString(),
    form_version: get('form_version') || 'unknown',
    intent: get('intent') || 'biosync-only',
    final_submit: get('final_submit') === 'true' || get('final_submit') === true
  };
  
  console.log('Normalized intake:', JSON.stringify(normalized, null, 2));
  return normalized;
}

// Validate required fields
function validateRequired(intake) {
  const required = ['first_name', 'email', 'preferred_location'];
  const missing = [];
  
  for (const field of required) {
    if (!intake[field] || intake[field] === 'Not provided') {
      missing.push(field);
    }
  }
  
  // Also check if we're missing critical data
  if (intake.first_name === 'Not provided' && intake.email === 'Not provided') {
    console.error('CRITICAL: No patient identifying information received!');
  }
  
  if (missing.length > 0) {
    console.error('Missing required fields:', missing);
    return { valid: false, missing };
  }
  
  return { valid: true };
}

// Build Claude prompt with normalized data
function buildClaudePrompt(intake, safetyJSON) {
  const todayDate = new Date().toLocaleDateString('en-US', { 
    timeZone: 'America/Detroit',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  return {
    system: CLAUDE_GUIDELINES,
    user: {
      intake: {
        name: `${intake.first_name} ${intake.last_name}`.trim(),
        dob: intake.dob,
        phone: intake.phone,
        email: intake.email,
        address: [intake.address1, intake.address2, intake.city, intake.state, intake.zip]
          .filter(Boolean)
          .join(', ') || 'Not provided',
        location: intake.preferred_location,
        pain_scale: intake.pain_scale,
        motivation_scale: intake.motivation_scale,
        primary_goals: intake.primary_goals,
        timeline: intake.timeline,
        services: intake.services,
        health_conditions: intake.health_conditions,
        medications: intake.medications,
        supplements: intake.supplements,
        allergies: intake.allergies,
        pain_description: intake.pain_description,
        previous_treatments: intake.previous_treatments,
        recent_diagnostics: intake.recent_diagnostics,
        blood_work_uploaded: intake.blood_work_files ? 'Yes' : 'No',
        insurance_type: intake.insurance_type,
        referral_source: intake.referral_source
      },
      safety: safetyJSON,
      todayTZ: todayDate
    }
  };
}

// Call Claude API
async function generateReport(intake, safetyJSON) {
  try {
    const prompt = buildClaudePrompt(intake, safetyJSON);
    
    console.log('Sending to Claude:', JSON.stringify(prompt, null, 2));
    
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 2000, // Reduced for faster processing
        messages: [{
          role: 'user',
          content: `${prompt.system}\n\nPatient Data:\n${JSON.stringify(prompt.user, null, 2)}`
        }]
      })
    });

    if (!response.ok) {
      console.error('Claude API error:', response.status);
      const errorText = await response.text();
      console.error('Error details:', errorText);
      return null;
    }

    const data = await response.json();
    let reportHtml = data.content[0].text;
    
    // Validate that Claude followed the safety contract
    if (violatesSafetyContract(reportHtml, safetyJSON)) {
      console.log('Claude violated safety contract, enforcing safety rules');
      
      if (safetyJSON.flags.length === 0) {
        reportHtml = reportHtml.replace(
          /<section[^>]*>\s*<h2>Safety & Clearance[\s\S]*?<\/section>/gi,
          `<section class="card">
            <h2>Safety & Clearance</h2>
            <div style="background-color: #d4edda; border: 1px solid #28a745; padding: 10px; margin: 20px 0; border-radius: 8px; display: inline-block;">
              <span style="color: #155724; font-weight: bold;">✓ No contraindications reported</span>
            </div>
          </section>`
        );
      }
    }
    
    return reportHtml;
  } catch (error) {
    console.error('Error generating report:', error);
    return null;
  }
}

// Format email content
function formatEmailContent(intake) {
  const hasBloodWork = intake.blood_work_files ? 'Yes' : 'No';
  
  return `
    <h2>New BioSync Submission</h2>
    <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Submission ID:</strong> ${intake.submission_id}</p>
    
    <h3>Patient Information</h3>
    <p><strong>Name:</strong> ${intake.first_name} ${intake.last_name}</p>
    <p><strong>Email:</strong> ${intake.email}</p>
    <p><strong>Phone:</strong> ${intake.phone}</p>
    <p><strong>DOB:</strong> ${intake.dob}</p>
    <p><strong>Location:</strong> ${intake.preferred_location}</p>
    
    <h3>Services Selected</h3>
    <p>${intake.services.length > 0 ? intake.services.join(', ') : 'None selected'}</p>
    
    <h3>Health Information</h3>
    <p><strong>Primary Goals:</strong> ${intake.primary_goals}</p>
    <p><strong>Timeline:</strong> ${intake.timeline}</p>
    <p><strong>Motivation Level:</strong> ${intake.motivation_scale}/10</p>
    <p><strong>Blood Work:</strong> ${hasBloodWork}</p>
    
    <p><strong>View Full Submission:</strong> Check the BioSync Reports dashboard</p>
  `;
}

// Send email notification
async function sendEmailNotification(content, submissionId) {
  if (!process.env.EMAIL_PASS) {
    console.log('Email password not configured, skipping email');
    return;
  }

  const mailOptions = {
    from: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
    to: process.env.OPS_EMAIL || 'info@bewelllifestylecenters.com',
    subject: `New BioSync Submission - ${submissionId}`,
    html: content
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('Email sent successfully');
  } catch (error) {
    console.error('Email error:', error);
  }
}

// Main handler
exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    // Enforce JSON-only submission (multipart is broken)
    const ct = (event.headers['content-type'] || event.headers['Content-Type'] || '').toLowerCase();
    if (!ct.includes('application/json')) {
      return {
        statusCode: 415,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ok: false,
          error: 'Only application/json is supported. Update the form to POST JSON.'
        })
      };
    }

    // Parse form data using robust parser
    const rawData = await parseRequest(event);
    console.log('Raw form data received:', JSON.stringify(rawData, null, 2));
    
    // === DIAGNOSTIC MODE (bypassed if final_submit is true) ===
    if (process.env.BIOSYNC_DIAGNOSTIC === 'true' && rawData?.final_submit !== true) {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          note: 'DIAGNOSTIC MODE: Echo of what the function received',
          headers: event.headers,
          isBase64: event.isBase64Encoded,
          rawKeys: Object.keys(rawData || {}),
          rawSample: Object.fromEntries(Object.entries(rawData || {}).slice(0, 30)),
          keyCount: Object.keys(rawData || {}).length,
          hasName: !!(rawData.name || rawData.first_name),
          hasEmail: !!rawData.email,
          hasServices: !!(rawData.services || rawData['services[]'] || rawData['Selected Services'])
        })
      };
    }
    
    // Normalize the intake data
    const intake = normalizeIntake(rawData);
    
    // Generate unique submission ID
    intake.submission_id = `biosync-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // === GATE ON FINAL SUBMIT ===
    if (!intake.final_submit && process.env.REQUIRE_FINAL_SUBMIT === 'true') {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          success: true, 
          status: 'draft_saved',
          message: 'Form saved as draft'
        })
      };
    }
    
    // Validate required fields
    const validation = validateRequired(intake);
    if (!validation.valid) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          error: 'Missing required fields',
          missing: validation.missing,
          received: {
            first_name: intake.first_name,
            email: intake.email,
            location: intake.preferred_location
          }
        })
      };
    }
    
    // Build server-authoritative safety data
    const safetyJSON = buildSafetyJSON(intake);
    console.log('Safety analysis:', JSON.stringify(safetyJSON));
    
    // Extract patient info for database
    const patientInfo = {
      patient_name: `${intake.first_name} ${intake.last_name}`.trim(),
      patient_email: intake.email,
      patient_phone: intake.phone,
      patient_dob: intake.dob === 'Not provided' ? null : intake.dob,
      form_data: rawData, // Store raw data for debugging
      submission_source: 'website',
      report_status: 'pending',
      location: intake.preferred_location,
      services: intake.services,
      archived: false,
      submission_id: intake.submission_id
    };

    // 1. Save to Supabase first
    console.log('Saving to database:', JSON.stringify(patientInfo, null, 2));
    
    const { data: dbRecord, error: dbError } = await supabase
      .from('biosync_reports')
      .insert([patientInfo])
      .select()
      .single();

    if (dbError) {
      console.error('Database save error:', dbError);
      console.error('Error details:', JSON.stringify(dbError));
    } else {
      console.log('Saved to database with ID:', dbRecord.id);
    }

    // 2. Send initial email notification
    const emailContent = formatEmailContent(intake);
    await sendEmailNotification(emailContent, intake.submission_id);

    // 3. Generate AI report with normalized data (if API key exists)
    let reportHtml = '';
    let reportGenerated = false;
    
    if (process.env.ANTHROPIC_API_KEY) {
      console.log('Generating AI report...');
      reportHtml = await generateReport(intake, safetyJSON);
      
      if (reportHtml) {
        reportGenerated = true;
        console.log('AI report generated successfully');
        
        // 4. Update database with generated report
        if (dbRecord && dbRecord.id) {
          const { error: updateError } = await supabase
            .from('biosync_reports')
            .update({
              report_html: reportHtml,
              report_generated_at: new Date().toISOString(),
              report_status: 'generated'
            })
            .eq('id', dbRecord.id);

          if (updateError) {
            console.error('Failed to update report in database:', updateError);
          } else {
            console.log('Updated database with generated report');
          }
        }
      }
    } else {
      console.log('ANTHROPIC_API_KEY not configured, skipping report generation');
    }

    // 5. Return success response
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: true,
        submission_id: intake.submission_id,
        report_id: dbRecord?.id || null,
        email: intake.email,
        database_saved: !!dbRecord,
        report_generated: reportGenerated,
        redirect_url: `/biosync-thank-you.html?id=${intake.submission_id}`
      })
    };

  } catch (error) {
    console.error('Handler error:', error);
    console.error('Stack trace:', error.stack);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        success: false,
        error: 'Internal server error',
        details: error.message,
        line: error.stack?.split('\n')[1]
      })
    };
  }
};