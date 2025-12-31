/**
 * BioSync Generate Report - Async Background Function
 * Handles report generation with timeouts to prevent 504 errors
 */

const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');
const { buildSafetyJSON } = require('../../lib/safety-gates-strict');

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

// Timeout helper function
async function withTimeout(promise, ms = 10000, label = 'operation') {
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  
  return Promise.race([promise, timeoutPromise]);
}

// Normalize intake data (copied from main handler)
function normalizeIntake(src) {
  const get = (...keys) => {
    for (const key of keys) {
      const value = src?.[key];
      if (value != null && value !== '' && value !== 'undefined') {
        return value;
      }
    }
    return null;
  };
  
  const fullName = get('name', 'full_name', 'Full Name', 'Name');
  let first = get('first_name', 'First Name');
  let last = get('last_name', 'Last Name');
  
  if ((!first || !last) && fullName) {
    const parts = String(fullName).trim().split(/\s+/);
    first = first || parts.shift() || '';
    last = last || (parts.length ? parts.join(' ') : '');
  }
  
  let services = get('services[]', 'services', 'Selected Services');
  if (typeof services === 'string') {
    services = services.split(',').map(s => s.trim()).filter(Boolean);
  } else if (!Array.isArray(services)) {
    services = [];
  }
  
  const motRaw = get('motivation_scale', 'Motivation Level');
  const motivation_scale = motRaw 
    ? (String(motRaw).match(/\d+/)?.[0] || motRaw)
    : '10';
  
  const locRaw = get('preferred_location', 'location', 'Preferred Location') || 'Not specified';
  const preferred_location = locRaw === 'Not specified' 
    ? locRaw 
    : locRaw.charAt(0).toUpperCase() + locRaw.slice(1);
  
  return {
    first_name: first || 'Not provided',
    last_name: last || 'Not provided',
    dob: get('dob', 'date_of_birth', 'Date of Birth') || 'Not provided',
    phone: get('mobile_phone', 'phone', 'Phone') || 'Not provided',
    email: get('email', 'Email') || 'Not provided',
    address1: get('address1', 'address_1', 'address', 'Address') || '',
    address2: get('address2', 'address_2') || '',
    city: get('city', 'City') || '',
    state: get('state', 'State') || '',
    zip: get('zip', 'postal_code', 'Zip') || '',
    preferred_location,
    primary_goals: get('primary_goals', 'goals', 'Primary Goals') || 'Not specified',
    timeline: get('timeline', 'Timeline') || 'Not specified',
    reason_for_inquiry: get('reason_for_inquiry') || '',
    motivation_scale,
    pain_scale: get('pain_scale', 'pain') || '0',
    pain_description: get('pain_description') || 'No pain reported',
    health_conditions: get('health_conditions', 'conditions', 'Health Conditions') || 'None reported',
    medications: get('medications', 'Medications') || 'None',
    supplements: get('supplements', 'Supplements') || 'None',
    allergies: get('allergies', 'Allergies') || 'None',
    previous_treatments: get('previous_treatments') || 'None reported',
    recent_diagnostics: get('recent_diagnostics') || 'None reported',
    insurance_type: get('insurance_type', 'Insurance Type') || 'Not specified',
    blood_work_files: get('blood_work_files', 'blood_work', 'bloodwork_files', 'Blood Work Files'),
    insurance_card: get('insurance_card', 'Insurance Card'),
    license: get('license', 'id_document', 'ID Document'),
    services,
    gender: get('gender') || '',
    emergency_contact_name: get('emergency_contact_name') || '',
    emergency_contact_phone: get('emergency_contact_phone') || '',
    referral_source: get('referral_source', 'referred_by') || 'Not specified',
    submission_date: get('submission_date') || new Date().toISOString(),
    form_version: get('form_version') || 'unknown',
    intent: get('intent') || 'biosync-only',
    final_submit: get('final_submit') === 'true' || get('final_submit') === true
  };
}

// Generate report with Claude (copy from main handler)
async function generateReport(intake, safetyJSON, claudeGuidelines) {
  try {
    const todayDate = new Date().toLocaleDateString('en-US', { 
      timeZone: 'America/Detroit',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });

    const prompt = {
      system: claudeGuidelines,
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
    
    console.log('Calling Claude API with timeout...');
    
    const response = await withTimeout(
      fetch('https://api.anthropic.com/v1/messages', {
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
      }),
      15000, // 15 second timeout for Claude
      'Claude API'
    );

    if (!response.ok) {
      console.error('Claude API error:', response.status);
      const errorText = await response.text();
      console.error('Error details:', errorText);
      return null;
    }

    const data = await response.json();
    return data.content[0].text;
    
  } catch (error) {
    console.error('Error generating report:', error);
    return null;
  }
}

// Main handler for async report generation
exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const payload = JSON.parse(event.body);
    console.log('Background report generation started for:', payload.submission_id);
    
    const { submission_id, report_id } = payload;
    
    if (!submission_id || !report_id) {
      throw new Error('Missing required IDs');
    }
    
    // Check if already generated (idempotency)
    const { data: existingReport } = await supabase
      .from('biosync_reports')
      .select('report_status, report_html, form_data')
      .eq('id', report_id)
      .single();
      
    if (existingReport?.report_status === 'generated' && existingReport?.report_html) {
      console.log('Report already generated, skipping');
      return {
        statusCode: 200,
        body: JSON.stringify({ 
          success: true, 
          message: 'Report already generated',
          report_id 
        })
      };
    }
    
    // Update status to generating
    await supabase
      .from('biosync_reports')
      .update({ report_status: 'generating' })
      .eq('id', report_id);
    
    // Fetch all data from DB
    const formData = existingReport?.form_data;
    if (!formData) {
      throw new Error('No form data found in database');
    }
    
    // Normalize intake data (use the same function from main handler)
    const intake = normalizeIntake(formData);
    
    // Build safety JSON
    const safetyJSON = buildSafetyJSON(intake);
    
    // Get Claude guidelines (full 19-section template)
    const CLAUDE_GUIDELINES = require('./biosync-intake-handler').CLAUDE_GUIDELINES || `
You are generating the Be Well BioSync™ Initial Insight HTML report.

STRICT RULES:
1. Render EXACTLY 19 sections in the order specified below
2. Use ONLY values from intake.* and safety.* provided by server
3. If a field is missing, print "Not provided" (or "Not applicable" for conditional sections)
4. NEVER invent, infer, or add information not in the intake data
5. Safety section: Show green badge if safety.flags is empty; otherwise show ONLY server-provided lists
6. Never display SSN even if present
7. Output a complete, printable HTML document

[Full template would be imported from main handler]
`;
    
    // 1. Generate AI report with timeout
    let reportHtml = null;
    if (process.env.ANTHROPIC_API_KEY) {
      console.log('Generating AI report...');
      reportHtml = await generateReport(intake, safetyJSON, CLAUDE_GUIDELINES);
    }
    
    if (!reportHtml) {
      console.error(`Failed to generate report for submission ${submission_id}, report ${report_id}`);
      
      // Update database to mark as failed
      await supabase
        .from('biosync_reports')
        .update({
          report_status: 'failed',
          report_error: 'Report generation failed or timed out',
          updated_at: new Date().toISOString()
        })
        .eq('id', report_id);
        
      return {
        statusCode: 200,
        body: JSON.stringify({ 
          success: false, 
          error: 'Report generation failed',
          report_id,
          submission_id
        })
      };
    }
    
    console.log('AI report generated successfully');
    
    // 2. Update database with generated report
    const { error: updateError } = await supabase
      .from('biosync_reports')
      .update({
        report_html: reportHtml,
        clinical_analysis: reportHtml,  // Keep both in sync
        report_generated_at: new Date().toISOString(),
        report_status: 'generated'
      })
      .eq('id', report_id);

    if (updateError) {
      console.error('Failed to update report in database:', updateError);
      throw updateError;
    }
    
    console.log('Updated database with generated report');
    
    // 3. Send staff notification (with timeout)
    if (emailContent) {
      const staffNotification = `
${emailContent}

<hr>
<h3>AI Report Generated</h3>
<p>An Initial Insight Report has been automatically generated for this submission.</p>
<p><strong>Database Record ID:</strong> ${report_id}</p>
<p><strong>Report Status:</strong> Generated</p>
<p><strong>Submission ID:</strong> ${submission_id}</p>
<p><strong>Safety Flags:</strong> ${safetyJSON.flags.length > 0 ? safetyJSON.flags.join(', ') : 'None'}</p>

<p><strong>View in Staff Portal:</strong> <a href="https://bewelllifestylecenters.com/staff/biosync-reports-v2.html">BioSync Reports Dashboard</a></p>

<p style="color: #666; font-size: 0.9em;">
NOTE: This report is only accessible to staff. Patient must book consultation to receive their personalized recommendations.
</p>
`;

      const mailOptions = {
        from: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
        to: process.env.OPS_EMAIL || 'info@bewelllifestylecenters.com',
        subject: `New BioSync Submission - ${submission_id}`,
        html: staffNotification
      };

      try {
        await withTimeout(
          transporter.sendMail(mailOptions),
          5000, // 5 second timeout for email
          'Email send'
        );
        console.log('Email sent successfully');
      } catch (error) {
        console.error('Email error (non-blocking):', error);
        // Don't fail the whole operation for email issues
      }
    }
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        report_id,
        submission_id,
        message: 'Report generated successfully'
      })
    };

  } catch (error) {
    console.error('Async handler error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        success: false,
        error: 'Internal server error',
        details: error.message
      })
    };
  }
};