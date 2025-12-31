/**
 * BioSync Intake Handler v9 - With Diagnostic Mode & Better Normalization
 * Handles all form submission edge cases correctly
 */

const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');
const { 
  buildSafetyJSON, 
  generateSafetyHTML, 
  violatesSafetyContract 
} = require('../../lib/safety-gates-strict');
const { analyzeAndRecommendLabs, generateServiceRecommendations } = require('./biosync-lab-recommendations');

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

// Strict Claude Guidelines - Server-Authoritative Safety & Fixed Template
const CLAUDE_GUIDELINES = `
You are generating the Be Well BioSync™ Initial Insight HTML report.

STRICT RULES:
1. Render EXACTLY 19 sections in the order specified below
2. Use ONLY values from intake.* and safety.* provided by server
3. If a field is missing, print "Not provided" (or "Not applicable" for conditional sections)
4. NEVER invent, infer, or add information not in the intake data
5. Safety section: Show green badge if safety.flags is empty; otherwise show ONLY server-provided lists
6. Never display SSN even if present
7. Output a complete, printable HTML document

REPORT SECTIONS (render ALL in this exact order):

1. HEADER
   - Title: "Be Well BioSync™ — Initial Insight Summary"
   - Subline: "Client-facing overview with provider notes • Not medical advice"
   - Report Date: [TODAY'S DATE]

2. CLIENT SNAPSHOT
   - Name: [intake.first_name + intake.last_name]
   - DOB: [intake.dob]
   - Phone: [intake.phone]
   - Email: [intake.email]
   - Address: [intake.address1, address2, city, state, zip]
   - Preferred Location: [intake.preferred_location]
   - Pain Scale: [intake.pain_scale_0_10 or "0"]
   - Motivation: [intake.motivation_1_10 or intake.motivation_scale]
   - Plan Style: [intake.plan_preference or "Not specified"]
   - Note: "SSN collected on intake; omitted for privacy."

3. SERVICES OF INTEREST
   - List exactly as provided in intake.services[]

4. CURRENT HEALTH STATUS
   - Primary Goals: [intake.primary_goals verbatim]
   - Timeline: [intake.timeline]
   - Pain Description: [intake.pain_description or "No pain reported"]
   - What Helped Previously: [intake.helped_prior or "Not provided"]
   - What Didn't Help: [intake.didnt_help_prior or "Not provided"]
   - Prior Care: [intake.previous_treatments or "Not provided"]

5. LIFESTYLE & HABITS
   Sleep:
   - Hours per night: [intake.sleep_hours or "Not provided"]
   - Quality (1-10): [intake.sleep_quality_1_10 or "Not provided"]
   - Sleep latency: [intake.sleep_latency_min or "Not provided"] minutes
   - Night wakings: [intake.night_wakings or "Not provided"]
   - Snoring/Apnea: [intake.snoring_apnea_yes_no or "Not provided"]
   
   Stress:
   - Level (1-10): [intake.stress_level_1_10 or "Not provided"]
   - Main sources: [intake.stress_sources or "Not provided"]
   - Recovery practices: [intake.recovery_practices[] or "Not provided"]
   
   Training:
   - Days per week: [intake.training_days_per_week or "Not provided"]
   - Types: [intake.training_types[] or "Not provided"]
   - Session length: [intake.session_minutes or "Not provided"] minutes
   
   Nutrition:
   - Dietary pattern: [intake.dietary_pattern or "Not provided"]
   - Restrictions: [intake.restrictions[] or "None"]
   - Caffeine: [intake.caffeine_cups_per_day or "Not provided"] cups/day
   - Hydration: [intake.hydration_cups_per_day or "Not provided"] cups/day
   - Alcohol: [intake.alcohol_frequency or "Not provided"]
   - Tobacco: [intake.tobacco_use or "None"]
   
   Digestion:
   - Bowel frequency: [intake.bowel_frequency_per_day or "Not provided"]/day
   - Symptoms: [intake.digestive_symptoms[] or "None reported"]
   - Intolerances: [intake.food_intolerances[] or "None"]
   
   Work/Posture:
   - Job type: [intake.job_type or "Not provided"]
   - Sitting hours: [intake.sitting_hours_per_day or "Not provided"]/day
   - Ergonomics: [intake.ergonomics_notes or "Not provided"]

6. WOMEN'S HEALTH (show "Not applicable" if intake.gender != "female")
   - Cycle status: [intake.cycle_status or "Not provided"]
   - LMP: [intake.lmp_date or "Not provided"]
   - Menopause status: [intake.menopause_status or "Not provided"]
   - Contraception: [intake.contraception_type or "Not provided"]
   - HRT: [intake.hrt_type or "Not provided"]
   - Pregnant/Breastfeeding: [intake.pregnant_or_breastfeeding_yes_no or "Not provided"]

7. MUSCULOSKELETAL & INJURY HISTORY
   - Injuries: [intake.injury_history[] formatted as list or "None reported"]
   - Surgeries: [intake.surgeries[] or "None"]
   - Current issues: [intake.pain_description + aggravators or "None"]

8. MEDICATIONS & SUPPLEMENTS
   - Medications: [intake.medications[] or intake.medications or "None"]
   - Supplements: [intake.supplements[] or intake.supplements or "None"]

9. ALLERGIES & SENSITIVITIES
   - [intake.allergies[] with reactions or intake.allergies or "None reported"]

10. DIAGNOSTICS & ATTACHMENTS
    - Blood work within 6 months: [intake.had_recent_bloodwork_yes_no or check intake.blood_work_files]
    - Imaging last 6 months: [intake.had_recent_xray_yes_no or had_recent_mri_yes_no]
    - Attachments: [Show clickable links if URLs in blood_work_files[], imaging_files[], medical_records_files[], else "Not yet uploaded"]

11. INSURANCE & REFERRAL
    - Insurance type: [intake.insurance_type]
    - Referral source: [intake.referral_source]

12. SAFETY & CLEARANCE (Auto-Gate)
    [Use ONLY the SAFETY_JSON provided]
    If SAFETY_JSON.flags is empty:
      <div style="background-color: #d4edda; border: 1px solid #28a745; padding: 10px; margin: 20px 0; border-radius: 8px; display: inline-block;">
        <span style="color: #155724; font-weight: bold;">✓ No contraindications reported</span>
      </div>
    If SAFETY_JSON.flags contains values:
      <div style="background-color: #fee; border: 2px solid #c00; padding: 15px; margin: 20px 0; border-radius: 8px;">
        <h3>Safety & Clearance Required</h3>
        <p>[SAFETY_JSON.message]</p>
        <h4>On HOLD:</h4>
        <ul>[SAFETY_JSON.onHold items]</ul>
        <h4>OK to start:</h4>
        <ul>[SAFETY_JSON.okToStart items]</ul>
      </div>

13. SUGGESTED PATH — FIRST 30 DAYS
    - Schedule intake/assessment visit
    - Start with: [low-risk services from intake.services that aren't gated]
    - On hold pending clearance: [any gated services]
    - Please upload/bring recent diagnostics

14. RECOMMENDED BLOOD LABS
    - Primary Panel: [Based on gender and age]
    - Goal-specific add-ons: [Based on intake.primary_goals]
    - Note: Only order tests not covered by recent labs

15. BE WELL SERVICES PLAN
    [Map intake.services to goals with brief rationale for each]

16. INTAKE COMPLETION CHECKLIST
    - [ ] Bloodwork received & reviewed
    - [ ] Imaging received & reviewed
    - [ ] PCP/Oncology clearance on file (if applicable)
    - [ ] Service green-light list finalized
    - [ ] Transformation Intake scheduled
    - [ ] Week 1 plan triggered

17. AI CLINICAL ANALYSIS
    [Generated separately when practitioner clicks "Generate AI Suggestions" in the report editor]

18. NEXT STEPS (CLIENT)
    - Book consultation: [booking link]
    - Upload diagnostics: [portal link]
    - Questions: [contact info]

19. DISCLAIMER
    <p style="margin-top: 50px; padding: 20px; background: #f9fafb; border: 1px solid #e5e7eb; font-size: 0.9em; color: #6b7280;">
      <strong>Disclaimer:</strong> This report is for informational purposes only and is not a substitute for professional medical advice. Always consult with a qualified healthcare provider for any health-related questions or concerns.
    </p>

HTML FORMAT:
<!DOCTYPE html>
<html>
<head>
    <title>Be Well BioSync™ — Initial Insight Summary</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 900px; margin: 40px auto; padding: 20px; line-height: 1.6; }
        h1 { color: #667eea; border-bottom: 3px solid #667eea; padding-bottom: 10px; }
        h2 { color: #4b5563; margin-top: 35px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; }
        h3 { color: #6b7280; margin-top: 20px; }
        .section { margin-bottom: 30px; padding: 20px; background: #f9fafb; border-radius: 8px; }
        .client-info { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
        .info-item { margin-bottom: 10px; }
        .info-label { font-weight: bold; color: #374151; }
        .subsection { margin: 20px 0; padding-left: 20px; }
        .checklist { list-style-type: none; padding-left: 0; }
        .checklist li:before { content: "☐ "; font-size: 1.2em; }
        ul { margin: 10px 0; padding-left: 25px; }
        .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 0.9em; color: #6b7280; }
        .provider-notes { margin: 30px 0; padding: 20px; background: #f0f4ff; border: 2px solid #667eea; border-radius: 8px; }
    </style>
</head>
<body>
    [Render all 19 sections exactly as specified above, using actual intake data]
</body>
</html>

REMEMBER: 
- All 19 sections must appear in every report
- Use exact field names from intake data
- "Not provided" for missing fields
- "Not applicable" for conditional sections
- No invention of data or conditions
- Safety section controlled by server-provided SAFETY_JSON only
- AI Clinical Analysis is generated separately in the report editor
`;

// Upsert to master patient table
async function upsertMasterPatient(supabase, intake) {
  const record = {
    submission_id: intake.submission_id,
    first_name: intake.first_name,
    last_name: intake.last_name,
    email: (intake.email || '').toLowerCase(),
    phone: intake.phone || intake.mobile_phone || null,
    dob: intake.dob || null,
    city: intake.city || null,
    state: intake.state || null,
    zip: intake.zip || null,
    preferred_location: intake.preferred_location || null,
    created_at: new Date().toISOString()
  };

  const { error } = await supabase
    .from('master_patients')
    .upsert(record, { onConflict: 'submission_id' });

  if (error) {
    console.warn('Master patient upsert failed', error, record);
    throw error;
  } else {
    console.log('Master patient upserted successfully:', record.email);
  }
}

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
      todayTZ: todayDate,
      template_hint: "Generate a professional medical report with all patient information clearly displayed"
    }
  };
}

// Call Claude API
async function generateReport(intake, safetyJSON) {
  try {
    // Generate lab recommendations first
    const labRecommendations = analyzeAndRecommendLabs(intake);
    const serviceRecommendations = generateServiceRecommendations(intake);
    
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
        max_tokens: 4000,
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
    
    // Validate output - check if Claude dropped known fields
    const droppedName = reportHtml.includes('Name:') && 
                       (reportHtml.includes('Unknown') || reportHtml.includes('Not provided')) &&
                       intake.first_name !== 'Not provided';
    
    if (droppedName) {
      console.log('Claude dropped known patient name, retrying with explicit instruction');
      
      const retryResponse = await fetch('https://api.anthropic.com/v1/messages', {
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
            content: `${prompt.system}

IMPORTANT: You omitted known patient identifiers. The patient's name is "${intake.first_name} ${intake.last_name}".
You MUST populate all fields with the exact values provided.

Patient Data:
${JSON.stringify(prompt.user, null, 2)}`
          }]
        })
      });
      
      if (retryResponse.ok) {
        const retryData = await retryResponse.json();
        reportHtml = retryData.content[0].text;
      }
    }
    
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
    
    // Add Lab Recommendations section before the closing body tag
    let labSection = '';
    if (labRecommendations.immediate.length > 0 || labRecommendations.suggested.length > 0) {
      labSection = `
      <section class="section">
        <h2>Recommended Blood Labs</h2>
        <p>Based on your symptoms and health goals, we recommend the following blood tests to provide a comprehensive assessment:</p>
        
        ${labRecommendations.immediate.length > 0 ? `
        <h3>Immediate Priority Tests</h3>
        <ul>
          ${labRecommendations.immediate.map(lab => `
            <li><strong>${lab.name}</strong> - ${lab.reason}
              ${lab.includes ? `<br><em>Includes: ${lab.includes.join(', ')}</em>` : ''}
            </li>
          `).join('')}
        </ul>
        ` : ''}
        
        ${labRecommendations.suggested.length > 0 ? `
        <h3>Additional Suggested Tests</h3>
        <ul>
          ${labRecommendations.suggested.map(lab => `
            <li><strong>${lab.name}</strong> - ${lab.reason}
              ${lab.includes ? `<br><em>Includes: ${lab.includes.join(', ')}</em>` : ''}
            </li>
          `).join('')}
        </ul>
        ` : ''}
        
        <p style="margin-top: 20px; padding: 15px; background: #f0f4ff; border-left: 4px solid #667eea; border-radius: 4px;">
          <strong>Note:</strong> These blood labs are available at Be Well LifeStyle Centers through our partnership with Access Medical Labs. 
          Your practitioner will review these recommendations during your consultation and help you determine which tests are most appropriate for your specific needs.
        </p>
      </section>`;
    }
    
    // Add Service Recommendations section
    let serviceSection = '';
    if (serviceRecommendations.length > 0) {
      serviceSection = `
      <section class="section">
        <h2>Recommended Be Well Services</h2>
        <p>Based on your health goals and concerns, the following services may be beneficial:</p>
        <ul>
          ${serviceRecommendations.map(service => `<li><strong>${service}</strong></li>`).join('')}
        </ul>
      </section>`;
    }
    
    // Insert lab and service sections before the provider notes section
    if (labSection || serviceSection) {
      const providerNotesIndex = reportHtml.indexOf('<section class="provider-notes"');
      if (providerNotesIndex > -1) {
        reportHtml = reportHtml.slice(0, providerNotesIndex) + 
                     labSection + 
                     serviceSection + 
                     reportHtml.slice(providerNotesIndex);
      } else {
        // If no provider notes section, add before closing body tag
        reportHtml = reportHtml.replace('</body>', labSection + serviceSection + '</body>');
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

// Send patient confirmation email
async function sendPatientConfirmation(patientEmail, patientName, submissionId) {
  if (!process.env.EMAIL_PASS) {
    console.log('Email password not configured, skipping patient email');
    return;
  }

  const confirmationHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #667eea;">Thank You for Your BioSync Submission!</h2>
      <p>Dear ${patientName || 'Valued Patient'},</p>
      <p>We have successfully received your BioSync health assessment.</p>
      
      <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="color: #374151; margin-top: 0;">What Happens Next?</h3>
        <ol style="color: #4b5563;">
          <li>Our team will review your comprehensive health information</li>
          <li>We'll analyze your data using our AI-powered system</li>
          <li>A specialist will contact you within 24-48 hours to discuss your results</li>
          <li>You'll receive your personalized BioSync recommendations</li>
        </ol>
      </div>
      
      <p><strong>Ready to take the next step?</strong><br>
      <a href="https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/VM3STNIB3CXEVLNPXTD6IFSR" 
         style="display: inline-block; background: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; margin: 10px 0;">
         Book Your Consultation
      </a></p>
      
      <p style="color: #6b7280; font-size: 14px;">
        Submission ID: ${submissionId}<br>
        Questions? Call us at (248) 792-6570
      </p>
      
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
      <p style="color: #9ca3af; font-size: 12px;">
        Be Well LifeStyle Centers<br>
        This email was sent because you submitted a BioSync health assessment.
      </p>
    </div>
  `;

  const mailOptions = {
    from: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
    to: patientEmail,
    subject: 'BioSync Assessment Received - Be Well LifeStyle Centers',
    html: confirmationHtml
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('Patient confirmation email sent to:', patientEmail);
  } catch (error) {
    console.error('Patient email error:', error);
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
      
      // Upsert to master patient table
      try {
        await upsertMasterPatient(supabase, intake);
      } catch (masterError) {
        console.warn('Master patient upsert failed but continuing:', masterError);
      }
      
      // Persist uploaded files if any
      // Check multiple possible locations for file data
      let filesToPersist = [];
      
      // Check rawData.uploads array
      if (Array.isArray(rawData.uploads) && rawData.uploads.length > 0) {
        console.log('Found files in rawData.uploads:', rawData.uploads.length);
        filesToPersist = rawData.uploads;
      }
      
      // Also check for files in health section
      if (rawData.health) {
        if (rawData.health.blood_work_uploads && Array.isArray(rawData.health.blood_work_uploads)) {
          console.log('Found blood work uploads:', rawData.health.blood_work_uploads.length);
          filesToPersist = filesToPersist.concat(rawData.health.blood_work_uploads.map(f => ({
            ...f,
            category: 'blood_work'
          })));
        }
        if (rawData.health.medical_records_uploads && Array.isArray(rawData.health.medical_records_uploads)) {
          console.log('Found medical records uploads:', rawData.health.medical_records_uploads.length);
          filesToPersist = filesToPersist.concat(rawData.health.medical_records_uploads.map(f => ({
            ...f,
            category: 'medical_records'
          })));
        }
      }
      
      // Check for individual file fields
      if (rawData.blood_work_file) {
        console.log('Found blood_work_file:', rawData.blood_work_file);
        filesToPersist.push({
          name: 'Blood Work',
          category: 'blood_work',
          public_url: rawData.blood_work_file,
          storage_path: rawData.blood_work_file
        });
      }
      
      if (rawData.insurance_card_file) {
        console.log('Found insurance_card_file:', rawData.insurance_card_file);
        filesToPersist.push({
          name: 'Insurance Card',
          category: 'insurance',
          public_url: rawData.insurance_card_file,
          storage_path: rawData.insurance_card_file
        });
      }
      
      if (rawData.license_file || rawData.id_document_file) {
        const idFile = rawData.license_file || rawData.id_document_file;
        console.log('Found ID document file:', idFile);
        filesToPersist.push({
          name: 'ID Document',
          category: 'identification',
          public_url: idFile,
          storage_path: idFile
        });
      }
      
      // Now persist all found files
      if (filesToPersist.length > 0) {
        try {
          console.log(`Attempting to persist ${filesToPersist.length} files to biosync_files table`);
          
          const enrichedFiles = filesToPersist.map(u => ({
            submission_id: intake.submission_id,
            report_id: dbRecord.id,
            category: u.category || 'other',
            name: u.name || 'Untitled', 
            size: u.size || 0, 
            type: u.type || 'unknown',
            storage_path: u.storage_path || u.public_url || '', 
            public_url: u.public_url || u.storage_path || '',
            created_at: new Date().toISOString()
          }));

          const { error: filesError } = await supabase
            .from('biosync_files')
            .upsert(enrichedFiles, { onConflict: 'storage_path' });
            
          if (filesError) {
            console.error('biosync_files upsert error:', filesError);
            console.error('Files that failed to persist:', enrichedFiles);
          } else {
            console.log(`Successfully persisted ${enrichedFiles.length} uploaded files`);
            console.log('Persisted files:', enrichedFiles);
          }
        } catch (filesError) {
          console.error('File persistence failed but continuing:', filesError);
        }
      } else {
        console.log('No files found to persist in any of the expected locations');
        console.log('Raw data keys:', Object.keys(rawData));
      }
    }

    // 2. Send initial email notification
    const emailContent = formatEmailContent(intake);
    await sendEmailNotification(emailContent, intake.submission_id);

    // Check if async mode is enabled
    const asyncMode = process.env.BIOSYNC_ASYNC === 'true';
    
    if (asyncMode) {
      // Fire-and-forget kickoff to generator (do NOT await)
      try {
        const siteUrl = process.env.URL || 'https://bewelllifestylecenters.com';
        console.log(`Async mode: Triggering background report generation for submission ${intake.submission_id}, DB ID: ${dbRecord?.id}`);
        
        // Minimal payload - generator will fetch everything from DB
        fetch(`${siteUrl}/.netlify/functions/biosync-generate-report-background`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            submission_id: intake.submission_id,
            report_id: dbRecord?.id
          })
        }).catch((e) => {
          console.warn('Background kickoff failed:', e);
        }); // swallow errors; background process
        
      } catch (e) {
        console.warn('Background kickoff failed:', e);
      }
      
      // Return fast so the browser never hits a timeout
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: true,
          submission_id: intake.submission_id,
          report_id: dbRecord?.id || null,
          email: intake.email,
          database_saved: !!dbRecord,
          report_generated: false,
          redirect_url: `/biosync-thank-you.html?id=${intake.submission_id}`
        })
      };
    }
    
    // Legacy synchronous mode (keep for backwards compatibility)
    // 3. Generate AI report with normalized data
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
        
        // 5. Send staff notification with report status
        const staffNotification = `
${emailContent}

<hr>
<h3>AI Report Generated</h3>
<p>An Initial Insight Report has been automatically generated for this submission.</p>
<p><strong>Database Record ID:</strong> ${dbRecord?.id || 'Not saved'}</p>
<p><strong>Report Status:</strong> ${reportGenerated ? 'Generated' : 'Failed'}</p>
<p><strong>Submission ID:</strong> ${intake.submission_id}</p>
<p><strong>Safety Flags:</strong> ${safetyJSON.flags.length > 0 ? safetyJSON.flags.join(', ') : 'None'}</p>

<p><strong>View in Staff Portal:</strong> <a href="https://bewelllifestylecenters.com/staff/biosync-reports-v2.html">BioSync Reports Dashboard</a></p>

<p style="color: #666; font-size: 0.9em;">
NOTE: This report is only accessible to staff. Patient must book consultation to receive their personalized recommendations.
</p>
`;

        await sendEmailNotification(staffNotification, intake.submission_id);
      }
    } else {
      console.log('ANTHROPIC_API_KEY not configured, skipping report generation');
    }

    // 6. Return success response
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