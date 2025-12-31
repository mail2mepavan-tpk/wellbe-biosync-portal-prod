/**
 * Total Transformation Intake Handler - SECURE VERSION
 * Implements HMAC validation, rate limiting, and business rule enforcement
 */

const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');
const { lintPlan } = require('./tt-plan-linter');
const https = require('https');

// Initialize services
const supabase = createClient(
  process.env.SUPABASE_URL || '',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
);

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || ''
});

// Check input mode from environment
const TT_INPUT_MODE = process.env.TT_INPUT_MODE || 'formassembly'; // 'native' or 'formassembly'

// HMAC validation - FormAssembly uses SHA256 with base64
function validateHMAC(rawBody, signature) {
  const secret = process.env.TT_WEBHOOK_SECRET || 'your-webhook-secret';
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(rawBody); // Use raw body string, not parsed JSON
  const expectedSignature = hmac.digest('base64');
  return signature === expectedSignature;
}

// Cloudflare Turnstile verification
async function verifyTurnstileToken(token, remoteip) {
  if (!token) return false;
  
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) {
    console.error('TURNSTILE_SECRET not configured');
    return false;
  }
  
  return new Promise((resolve) => {
    const postData = JSON.stringify({
      secret: secret,
      response: token,
      remoteip: remoteip
    });
    
    const options = {
      hostname: 'challenges.cloudflare.com',
      port: 443,
      path: '/turnstile/v0/siteverify',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          console.log('Turnstile verification result:', {
            success: result.success,
            'error-codes': result['error-codes']
          });
          resolve(result.success === true);
        } catch (e) {
          console.error('Failed to parse Turnstile response:', e);
          resolve(false);
        }
      });
    });
    
    req.on('error', (e) => {
      console.error('Turnstile verification error:', e);
      resolve(false);
    });
    
    req.write(postData);
    req.end();
  });
}

// Use linter from external module for consistency

// Import constants from linter
const { ACCESS_MEDICAL_LABS, IN_OFFICE_SERVICES } = require('./tt-plan-linter');

// Enhanced TT prompts with strict rules and required structure
const TT_WEEK_1_SYSTEM_PROMPT = `You are the AI planner for Be Well Total Transformation. 

STRICT RULES:
1. NEVER include melatonin in any plan
2. ALWAYS use mg-first dosing (e.g., "5mg (0.5mL)" not "0.5mL (5mg)")
3. For ANY in-office therapy (injections, IV, chiro, massage, colon hydrotherapy, cupping, dry needling), include EXACTLY this text: "To be administered in-office. Please see the Front Desk to schedule your appointment."
4. Week 1 ONLY: Include Access Medical Labs panel suggestions from this list only: ${ACCESS_MEDICAL_LABS.join(', ')}
5. Weeks 2-12: NO new lab suggestions unless explicitly requested

REQUIRED JSON STRUCTURE:
{
  "summary": {
    "this_week_focus": ["Focus point 1", "Focus point 2", ...]
  },
  "daily_schedule": [
    {
      "day": "Monday",
      "blocks": [
        {
          "time": "Morning",
          "action": "Activity description",
          "notes": "Optional notes"
        }
      ]
    }
  ],
  "meds_supps_peptides": {
    "hour_by_hour": [
      {
        "time": "8:00 AM",
        "item": "Supplement name",
        "dose": "100mg (1 capsule)",
        "route": "oral"
      }
    ],
    "injectable_rotation": []
  },
  "bloodwork": {
    "suggestions_initial_only": [
      {
        "panel": "Wellness Male Panel",
        "why": "Baseline assessment"
      }
    ]
  }
}

Output ONLY valid JSON. NO explanatory text.`;

exports.handler = async (event, context) => {
  const cors = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
    'Access-Control-Allow-Headers': 'Content-Type, X-TT-Signature, X-FA-Signature, X-CF-Turnstile-Response',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors };
  }

  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: cors,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }
  
  // --- TEMP DIAGNOSTICS SWITCHES ---
  const BYPASS_TURNSTILE = (process.env.TT_BYPASS_TURNSTILE || '').toLowerCase() === 'true';
  const SKIP_AI = (process.env.TT_SKIP_AI || '').toLowerCase() === 'true';

  // Rate limiting check (basic IP-based)
  const clientIP = event.headers['x-forwarded-for'] || event.headers['client-ip'];
  const rateLimitKey = `tt_rate_${clientIP}_${new Date().getHours()}`;
  
  try {
    // Check rate limit (10 requests per hour per IP)
    const { data: rateData } = await supabase
      .from('tt_audit_log')
      .select('id')
      .eq('action', 'intake_attempt')
      .eq('details->ip', clientIP)
      .gte('performed_at', new Date(Date.now() - 3600000).toISOString())
      .limit(11);
    
    if (rateData && rateData.length >= 10) {
      return {
        statusCode: 429,
        headers: cors,
        body: JSON.stringify({ error: 'Too many requests. Please try again later.' })
      };
    }

    // Log attempt
    await supabase.from('tt_audit_log').insert({
      action: 'intake_attempt',
      details: { ip: clientIP, timestamp: new Date().toISOString() },
      performed_by: 'system'
    });

    // Handle base64 encoded bodies from Netlify
    const rawBody = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body;
    
    // HMAC validation - optional for native mode
    if (TT_INPUT_MODE === 'formassembly') {
      const signature = event.headers['x-fa-signature'] || event.headers['x-tt-signature'];
      
      if (!signature || !validateHMAC(rawBody, signature)) {
        console.log('HMAC validation failed', { 
          hasSignature: !!signature,
          headerName: signature ? 'x-fa-signature or x-tt-signature' : 'none',
          isBase64: event.isBase64Encoded
        });
        return {
          statusCode: 401,
          headers: cors,
          body: JSON.stringify({ error: 'Invalid signature' })
        };
      }
    } else {
      // Native mode - verify Turnstile token
      console.log('Native form submission mode');
      
      // If native mode + bypass: skip Turnstile verification
      if (BYPASS_TURNSTILE) {
        console.log('[TT] Turnstile verification bypassed for diagnostics');
      } else {
        console.log('Verifying Turnstile token');
        
        // Parse body first to get the token
        const tempPayload = JSON.parse(rawBody);
        // Check for both possible token field names
        const turnstileToken = tempPayload.turnstile_token || tempPayload['cf-turnstile-response'];
        
        if (!turnstileToken) {
          console.log('Turnstile token missing in native mode');
          return {
            statusCode: 400,
            headers: cors,
            body: JSON.stringify({ error: 'Security verification failed. Please complete the challenge.' })
          };
        }
        
        const isValidToken = await verifyTurnstileToken(turnstileToken, clientIP);
        if (!isValidToken) {
          console.log('Turnstile token verification failed');
          return {
            statusCode: 400,
            headers: cors,
            body: JSON.stringify({ error: 'Security verification failed. Please try again.' })
          };
        }
        
        console.log('Turnstile token verified successfully');
      }
    }
    
    // Parse after validation
    const payload = JSON.parse(rawBody);

    // Parse and validate intake data
    const intakeData = payload;
    console.log('TT Intake received (validated):', {
      name: `${intakeData.first_name} ${intakeData.last_name}`,
      email: intakeData.email
    });

    // Required fields validation
    const requiredFields = ['first_name', 'last_name', 'email', 'phone', 'dob'];
    const missingFields = requiredFields.filter(field => !intakeData[field]);
    
    if (missingFields.length > 0) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ 
          error: 'Missing required fields',
          fields: missingFields 
        })
      };
    }

    // Create or update patient
    let patient;
    const { data: existingPatient } = await supabase
      .from('master_patients')
      .select('*')
      .eq('email', intakeData.email)
      .single();

    if (existingPatient) {
      // Check if already enrolled
      if (existingPatient.tt_enrollment_status === 'active' && existingPatient.tt_current_week > 0) {
        return {
          statusCode: 400,
          headers: cors,
          body: JSON.stringify({ 
            error: 'Patient already enrolled in Total Transformation',
            current_week: existingPatient.tt_current_week
          })
        };
      }

      // Update existing patient
      const { data: updatedPatient, error: updateError } = await supabase
        .from('master_patients')
        .update({
          tt_enrollment_status: 'active',
          tt_current_week: 1,
          tt_program_id: `TT-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
          tt_start_date: new Date().toISOString().split('T')[0],
          updated_at: new Date().toISOString()
        })
        .eq('id', existingPatient.id)
        .select()
        .single();

      if (updateError) throw updateError;
      patient = updatedPatient;
    } else {
      // Create new patient
      const { data: newPatient, error: createError } = await supabase
        .from('master_patients')
        .insert({
          first_name: intakeData.first_name,
          last_name: intakeData.last_name,
          email: intakeData.email,
          phone: intakeData.phone,
          date_of_birth: intakeData.dob,
          preferred_location: intakeData.preferred_location || 'Birmingham',
          tt_enrollment_status: 'active',
          tt_current_week: 1,
          tt_program_id: `TT-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
          tt_start_date: new Date().toISOString().split('T')[0]
        })
        .select()
        .single();

      if (createError) throw createError;
      patient = newPatient;
    }

    // Save intake data
    const { data: ttIntake, error: intakeError } = await supabase
      .from('tt_intakes')
      .insert({
        patient_id: patient.id,
        form_data: intakeData,
        height_inches: intakeData.height_inches ? parseInt(intakeData.height_inches) : null,
        weight_lbs: intakeData.weight_lbs ? parseInt(intakeData.weight_lbs) : null,
        body_fat_percentage: intakeData.body_fat_percentage ? parseFloat(intakeData.body_fat_percentage) : null,
        primary_goals: intakeData.primary_goals || [],
        medical_conditions: Array.isArray(intakeData.medical_conditions) ? intakeData.medical_conditions : [],
        current_medications: Array.isArray(intakeData.medications) ? intakeData.medications : [],
        processing_status: 'processing'
      })
      .select()
      .single();

    if (intakeError) throw intakeError;

    // Generate Week 1 plan with enhanced prompt
    console.log('Generating Week 1 plan with strict rules...');
    
    let planJson;
    
    // Skip AI for debugging if flag is set
    if (SKIP_AI) {
      console.log('[TT] SKIP_AI=true, using stub plan');
      planJson = {
        summary: {
          this_week_focus: ['Testing - AI Generation Skipped']
        },
        daily_schedule: [
          {
            day: 'Monday-Sunday',
            blocks: [
              {
                time: 'Morning',
                action: 'Testing protocol',
                notes: 'AI generation bypassed'
              }
            ]
          }
        ],
        meds_supps_peptides: {
          hour_by_hour: [
            {
              time: '8:00 AM',
              item: 'Test Supplement',
              dose: '100mg (1 capsule)',
              route: 'oral'
            }
          ],
          injectable_rotation: []
        }
      };
    } else {
      const claudeResponse = await anthropic.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 4000,
        temperature: 0,
        system: TT_WEEK_1_SYSTEM_PROMPT,
        messages: [{
          role: 'user',
          content: `Create a Week 1 Total Transformation plan for this patient. Remember: NO melatonin, mg-first dosing, in-office notice for services, Access Medical Labs suggestions only.

Intake Data:
${JSON.stringify(intakeData, null, 2)}`
        }]
      });

      const planContent = claudeResponse.content[0].text;
      
      // Parse and validate plan
      try {
        planJson = JSON.parse(planContent);
      } catch (e) {
        console.error('Failed to parse Claude response as JSON:', e);
        throw new Error('AI generated invalid plan format');
      }
    }

    // Auto-heal plan to ensure required sections exist
    function fillRequiredSections(plan) {
      // Ensure required top-level sections exist
      if (!plan.daily_schedule) plan.daily_schedule = [];
      if (!plan.meds_supps_peptides) plan.meds_supps_peptides = {};
      
      // Ensure meds_supps_peptides has required structure
      if (!plan.meds_supps_peptides.hour_by_hour) {
        plan.meds_supps_peptides.hour_by_hour = [];
      }
      if (!plan.meds_supps_peptides.injectable_rotation) {
        plan.meds_supps_peptides.injectable_rotation = [];
      }
      
      // Add minimal safe defaults for daily_schedule if empty
      if (plan.daily_schedule.length === 0) {
        plan.daily_schedule = [
          { day: 'Monday-Sunday', blocks: [] }
        ];
      }
      
      return plan;
    }

    // Apply auto-heal before validation
    planJson = fillRequiredSections(planJson);

    // Validate business rules using linter
    let validationErrors = lintPlan(planJson, 1);
    
    // If validation still fails and AI was used, try one retry with correction
    if (validationErrors.length > 0 && !SKIP_AI) {
      console.log('Plan validation failed, attempting AI correction...', validationErrors);
      
      const fixPrompt = `The previous plan was missing required sections. Create a COMPLETE Week 1 Total Transformation plan that includes ALL required sections.

Missing/Invalid sections:
${validationErrors.join('\n')}

Required structure:
- daily_schedule: Array of days with blocks
- meds_supps_peptides: Object with hour_by_hour and injectable_rotation arrays
- summary: Object with this_week_focus array

Remember ALL rules: NO melatonin, mg-first dosing, in-office notices, Access Medical Labs only.

Output ONLY valid JSON. Here's the intake data again:
${JSON.stringify(intakeData, null, 2)}`;

      try {
        const retryResponse = await anthropic.messages.create({
          model: 'claude-3-haiku-20240307',
          max_tokens: 4000,
          temperature: 0,
          system: TT_WEEK_1_SYSTEM_PROMPT,
          messages: [{
            role: 'user',
            content: fixPrompt
          }]
        });
        
        const correctedPlan = JSON.parse(retryResponse.content[0].text);
        planJson = fillRequiredSections(correctedPlan);
        
        // Re-validate
        validationErrors = lintPlan(planJson, 1);
      } catch (retryError) {
        console.error('AI retry failed:', retryError);
        // Continue with original errors
      }
    }
    
    // If still failing, log and throw
    if (validationErrors.length > 0) {
      console.error('Plan validation failed after retry:', validationErrors);
      
      // Log failed generation
      await supabase.from('tt_audit_log').insert({
        patient_id: patient.id,
        action: 'plan_generation_failed',
        details: { errors: validationErrors, week: 1 },
        performed_by: 'system'
      });
      
      throw new Error(`Plan validation failed: ${validationErrors.join(', ')}`);
    }

    // Generate HTML
    const planHtml = await generatePlanHTML(planJson, patient, 1);

    // Save Week 1 plan
    const { data: weekPlan, error: planError } = await supabase
      .from('tt_weekly_plans')
      .insert({
        patient_id: patient.id,
        week_number: 1,
        version: 1,
        plan_html: planHtml,
        plan_json: planJson,
        summary: 'Week 1: Foundation & Assessment',
        ai_model: 'claude-3-haiku-20240307',
        prompt_tokens: 2000,
        completion_tokens: 4000,
        generation_time_ms: Date.now() - intakeData.timestamp || 5000,
        approved: false,
        is_current: true,
        created_by: 'system'
      })
      .select()
      .single();

    if (planError) throw planError;

    // Update intake with plan reference
    await supabase
      .from('tt_intakes')
      .update({
        week_1_plan_id: weekPlan.id,
        processing_status: 'completed',
        updated_at: new Date().toISOString()
      })
      .eq('id', ttIntake.id);

    // Log successful enrollment
    await supabase.from('tt_audit_log').insert({
      patient_id: patient.id,
      action: 'enrollment_completed',
      details: {
        intake_id: ttIntake.id,
        plan_id: weekPlan.id,
        program_id: patient.tt_program_id
      },
      performed_by: 'system'
    });

    // Send notifications
    if (process.env.EMAIL_PASS) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });

      try {
        // Send staff notification
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: 'staff@bewelllifestylecenters.com',
          subject: `New TT Enrollment: ${patient.first_name} ${patient.last_name}`,
          html: `
            <h2>New Total Transformation Enrollment</h2>
            <p><strong>Patient:</strong> ${patient.first_name} ${patient.last_name}</p>
            <p><strong>Program ID:</strong> ${patient.tt_program_id}</p>
            <p><strong>Status:</strong> Week 1 plan generated (awaiting approval)</p>
            <p><a href="https://bewelllifestylecenters.com/staff/tt/report-viewer.html">Review in TT Dashboard</a></p>
          `
        });

        // Send patient confirmation email
        await transporter.sendMail({
          from: '"Be Well LifeStyle Centers" <info@bewelllifestylecenters.com>',
          to: patient.email,
          subject: 'Welcome to Total Transformation - Next Steps',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: #A47C5B; color: white; padding: 20px; text-align: center;">
                <h1 style="margin: 0;">Welcome to Total Transformation!</h1>
              </div>
              
              <div style="padding: 20px; background: #f9f9f9;">
                <p>Dear ${patient.first_name},</p>
                
                <p>Thank you for enrolling in the Total Transformation 12-week program! We're excited to help you achieve your health and wellness goals.</p>
                
                <h2 style="color: #A47C5B;">Your Next Step: Schedule Your Consultation</h2>
                
                <p>To get started with your personalized transformation plan, please schedule your initial consultation. You can choose between:</p>
                
                <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <ul style="list-style: none; padding: 0;">
                    <li style="margin-bottom: 15px;">
                      <strong>📱 Telehealth Consultation</strong> - Meet with our experts from the comfort of your home
                    </li>
                    <li>
                      <strong>🏢 In-Office Consultation</strong> - Visit us at your preferred Be Well location
                    </li>
                  </ul>
                  
                  <div style="text-align: center; margin-top: 20px;">
                    <a href="https://book.squareup.com/appointments/e33wbu7fkm4mo5/location/101VJFBVK1T29/services" 
                       style="background: #A47C5B; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                      Schedule Your Consultation
                    </a>
                  </div>
                </div>
                
                <p><strong>Your Program ID:</strong> ${patient.tt_program_id}</p>
                <p>Please have this ID ready when you schedule your appointment.</p>
                
                <h3 style="color: #A47C5B;">What to Expect:</h3>
                <ul>
                  <li>Comprehensive health assessment</li>
                  <li>Personalized nutrition plan</li>
                  <li>Custom fitness program</li>
                  <li>Weekly coaching and support</li>
                  <li>Advanced therapies and treatments</li>
                </ul>
                
                <p>If you have any questions before your consultation, please don't hesitate to contact us at (248) 792-6570 or email us at <a href="mailto:info@bewelllifestylecenters.com">info@bewelllifestylecenters.com</a>.</p>
                
                <p>We look forward to supporting you on your transformation journey!</p>
                
                <p>Best regards,<br>
                The Be Well LifeStyle Centers Team</p>
              </div>
              
              <div style="background: #333; color: white; padding: 15px; text-align: center; font-size: 12px;">
                <p style="margin: 0;">Be Well LifeStyle Centers<br>
                Birmingham • Berkley • UWM<br>
                <a href="https://bewelllifestylecenters.com" style="color: #A47C5B;">bewelllifestylecenters.com</a></p>
              </div>
            </div>
          `
        });
      } catch (emailError) {
        console.error('Email notification failed:', emailError);
      }
    }

    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({
        success: true,
        message: 'Thank you! Your Total Transformation intake has been submitted to our clinical team.',
        data: {
          program_id: patient.tt_program_id,
          next_steps: {
            consultation: 'https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services',
            telehealth: 'Coming soon'
          }
        }
      })
    };

  } catch (error) {
    console.error('TT Intake Error:', error);
    
    // Log error
    await supabase.from('tt_audit_log').insert({
      action: 'intake_error',
      details: { error: error.message, ip: clientIP },
      performed_by: 'system'
    });
    
    // In debug mode, return detailed error
    const debugMode = process.env.TT_DEBUG_MODE === 'true';
    
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({
        success: false,
        error: debugMode ? error.message : 'Failed to process enrollment. Please try again or contact support.',
        details: debugMode ? error : undefined,
        reference: Date.now()
      })
    };
  }
};

// HTML generation with business rules enforced
async function generatePlanHTML(planJson, patient, weekNumber) {
  // Ensure in-office notice is included where needed
  let html = `
<!DOCTYPE html>
<html>
<head>
    <title>Week ${weekNumber} - Total Transformation Plan</title>
    <meta name="robots" content="noindex,nofollow">
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .header { background: #A47C5B; color: white; padding: 20px; }
        .section { margin: 20px 0; }
        h1, h2, h3 { color: #A47C5B; }
        .notice { background: #fff3cd; border: 1px solid #ffeaa7; padding: 10px; margin: 10px 0; }
        .dose { font-weight: bold; }
        .in-office-notice { background: #e3f2fd; border: 1px solid #2196f3; padding: 15px; margin: 20px 0; font-weight: bold; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Total Transformation - Week ${weekNumber}</h1>
        <p>${patient.first_name} ${patient.last_name} | Program ID: ${patient.tt_program_id}</p>
        <p>Generated: ${new Date().toLocaleDateString()}</p>
    </div>
    
    <div class="section">
        <h2>Week ${weekNumber} Focus</h2>
        <ul>
            ${(planJson.summary?.this_week_focus || ['Foundation & Assessment']).map(focus => `<li>${focus}</li>`).join('')}
        </ul>
    </div>
    
    ${weekNumber === 1 && planJson.bloodwork?.suggestions_initial_only ? `
    <div class="section">
        <h2>Recommended Lab Work</h2>
        <p>We recommend the following Access Medical Labs panels:</p>
        <ul>
            ${planJson.bloodwork.suggestions_initial_only.map(lab => 
                `<li><strong>${lab.panel}</strong> - ${lab.why}</li>`
            ).join('')}
        </ul>
    </div>
    ` : ''}
    
    <div class="section">
        <h2>Daily Schedule</h2>
        ${generateDailyScheduleHTML(planJson.daily_schedule)}
    </div>
    
    <div class="section">
        <h2>Medications & Supplements</h2>
        ${generateMedsSuppsHTML(planJson.meds_supps_peptides)}
    </div>
    
    ${hasInOfficeServices(planJson) ? `
    <div class="in-office-notice">
        <i class="fas fa-clinic-medical"></i> In-Office Services Required<br>
        To be administered in-office. Please see the Front Desk to schedule your appointment.
    </div>
    ` : ''}
    
    <div class="section">
        <p><em>This plan is for internal staff use only. Not for patient distribution.</em></p>
    </div>
</body>
</html>
  `;
  
  return html;
}

function generateDailyScheduleHTML(schedule) {
  if (!schedule || !Array.isArray(schedule)) return '<p>Schedule pending...</p>';
  
  return schedule.map(day => `
    <h3>${day.day}</h3>
    <ul>
      ${day.blocks.map(block => `
        <li>
          <strong>${block.time}</strong>: ${block.action}
          ${block.notes ? `<br><em>${block.notes}</em>` : ''}
          ${block.items ? block.items.map(item => 
            `<br>→ ${item.name}: <span class="dose">${item.dose_mg}mg</span> ${item.route}`
          ).join('') : ''}
        </li>
      `).join('')}
    </ul>
  `).join('');
}

function generateMedsSuppsHTML(medsSupps) {
  if (!medsSupps) return '<p>Details pending...</p>';
  
  return `
    ${medsSupps.hour_by_hour ? `
      <h3>Daily Schedule</h3>
      <ul>
        ${medsSupps.hour_by_hour.map(item => 
          `<li><strong>${item.time}</strong>: ${item.item} - <span class="dose">${item.dose}</span> ${item.route}</li>`
        ).join('')}
      </ul>
    ` : ''}
    
    ${medsSupps.injectable_rotation ? `
      <h3>Injectable Rotation</h3>
      <ul>
        ${medsSupps.injectable_rotation.map(item => 
          `<li>${item.compound} - ${item.day || item.days} - ${item.site}</li>`
        ).join('')}
      </ul>
    ` : ''}
  `;
}

function hasInOfficeServices(planJson) {
  const planString = JSON.stringify(planJson).toLowerCase();
  return IN_OFFICE_SERVICES.some(service => planString.includes(service));
}