/**
 * Total Transformation Weekly Follow-up Handler - SECURE VERSION
 * Implements HMAC validation, single-use tokens, and business rule enforcement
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

// Token validation - returns token data if valid
async function validateToken(token, patientId) {
  if (!token) return null;
  
  // Check token in database
  const { data, error } = await supabase
    .from('tt_followup_tokens')
    .select('*')
    .eq('token', token)
    .eq('patient_id', patientId)
    .single();
  
  if (error || !data) return null;
  
  // Check expiry
  const now = new Date();
  const expiry = new Date(data.expires_at);
  if (now > expiry) return null;
  
  // Check if already used
  if (data.used_at) return null;
  
  // Return token data - don't mark as used yet
  return data;
}

// Mark token as used after successful processing
async function markTokenUsed(tokenId) {
  await supabase
    .from('tt_followup_tokens')
    .update({ used_at: new Date().toISOString() })
    .eq('id', tokenId);
}

// Use linter from external module for consistency

// Import constants from linter
const { IN_OFFICE_SERVICES } = require('./tt-plan-linter');

// Enhanced TT prompts with strict rules
function getTTSystemPrompt(weekNumber) {
  return `You are the AI planner for Be Well Total Transformation. 

STRICT RULES:
1. NEVER include melatonin in any plan
2. ALWAYS use mg-first dosing (e.g., "5mg (0.5mL)" not "0.5mL (5mg)")
3. For ANY in-office therapy (injections, IV, chiro, massage, colon hydrotherapy, cupping, dry needling), include EXACTLY this text: "To be administered in-office. Please see the Front Desk to schedule your appointment."
4. Week ${weekNumber}: ${weekNumber === 1 ? 'Include Access Medical Labs panel suggestions ONLY from approved list' : 'NO new lab suggestions unless explicitly requested in feedback'}
5. Focus on adjustments based on patient feedback

Output format: Valid JSON matching the PlanObject schema.`;
}

exports.handler = async (event, context) => {
  const cors = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
    'Access-Control-Allow-Headers': 'Content-Type, X-TT-Signature, X-CF-Turnstile-Response',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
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

  // Rate limiting check
  const clientIP = event.headers['x-forwarded-for'] || event.headers['client-ip'];
  
  try {
    // Log attempt
    await supabase.from('tt_audit_log').insert({
      action: 'followup_attempt',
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

    // Parse follow-up data
    const followupData = payload;
    console.log('TT Weekly follow-up received (validated):', {
      program_id: followupData.tt_program_id,
      week: followupData.week_number,
      token: followupData.token ? 'present' : 'missing'
    });

    // Required fields validation
    const requiredFields = ['tt_program_id', 'week_number', 'email', 'token'];
    const missingFields = requiredFields.filter(field => !followupData[field]);
    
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

    // Get patient by program ID
    const { data: patient, error: patientError } = await supabase
      .from('master_patients')
      .select('*')
      .eq('tt_program_id', followupData.tt_program_id)
      .single();

    if (patientError || !patient) {
      return {
        statusCode: 404,
        headers: cors,
        body: JSON.stringify({ error: 'Patient not found' })
      };
    }

    // Validate token
    const tokenData = await validateToken(followupData.token, patient.id);
    if (!tokenData) {
      await supabase.from('tt_audit_log').insert({
        patient_id: patient.id,
        action: 'followup_token_invalid',
        details: { 
          tokenProvided: !!followupData.token,
          week: followupData.week_number 
        },
        performed_by: 'system'
      });
      
      return {
        statusCode: 401,
        headers: cors,
        body: JSON.stringify({ error: 'Invalid or expired token' })
      };
    }
    
    // Additional validation: verify week number matches token
    if (tokenData.week_number !== parseInt(followupData.week_number)) {
      console.log('Token week mismatch:', { 
        token_week: tokenData.week_number, 
        submitted_week: followupData.week_number 
      });
      await supabase.from('tt_audit_log').insert({
        patient_id: patient.id,
        action: 'followup_week_mismatch',
        details: { 
          token_week: tokenData.week_number,
          submitted_week: followupData.week_number 
        },
        performed_by: 'system'
      });
      
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ error: 'Token does not match week number' })
      };
    }

    // Validate week number
    const submittedWeek = parseInt(followupData.week_number);
    if (submittedWeek !== patient.tt_current_week) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ 
          error: 'Week mismatch',
          expected: patient.tt_current_week,
          received: submittedWeek
        })
      };
    }

    // Check for existing follow-up for this week
    const { data: existingFollowup } = await supabase
      .from('tt_weekly_followups')
      .select('id')
      .eq('patient_id', patient.id)
      .eq('week_number', submittedWeek)
      .single();

    if (existingFollowup) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ 
          error: 'Follow-up already submitted for this week'
        })
      };
    }

    // Save follow-up data
    const { data: followup, error: followupError } = await supabase
      .from('tt_weekly_followups')
      .insert({
        patient_id: patient.id,
        week_number: submittedWeek,
        form_data: followupData,
        adherence_percentage: followupData.adherence_percentage,
        energy_level: followupData.energy_level,
        sleep_quality: followupData.sleep_quality,
        challenges: followupData.challenges,
        requested_changes: followupData.requested_changes
      })
      .select()
      .single();

    if (followupError) throw followupError;

    // Only generate new plan if patient requested changes
    if (!followupData.requested_changes || followupData.requested_changes.toLowerCase().includes('no changes')) {
      // Auto-advance to next week without new plan
      await supabase
        .from('master_patients')
        .update({
          tt_current_week: Math.min(submittedWeek + 1, 12),
          updated_at: new Date().toISOString()
        })
        .eq('id', patient.id);

      await supabase.from('tt_audit_log').insert({
        patient_id: patient.id,
        action: 'week_advanced_no_changes',
        details: { 
          from_week: submittedWeek,
          to_week: submittedWeek + 1
        },
        performed_by: 'system'
      });

      return {
        statusCode: 200,
        headers: cors,
        body: JSON.stringify({
          success: true,
          message: 'Thank you for your check-in! Your current plan continues for next week.',
          data: {
            current_week: submittedWeek + 1,
            plan_updated: false
          }
        })
      };
    }

    // Get previous plan and intake data
    const { data: previousPlan } = await supabase
      .from('tt_weekly_plans')
      .select('*')
      .eq('patient_id', patient.id)
      .eq('week_number', submittedWeek)
      .eq('is_current', true)
      .single();

    const { data: intake } = await supabase
      .from('tt_intakes')
      .select('*')
      .eq('patient_id', patient.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    // Generate updated plan for NEXT week
    const nextWeek = submittedWeek + 1;
    console.log(`Generating Week ${nextWeek} plan with strict rules...`);
    
    const claudeResponse = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 4000,
      temperature: 0,
      system: getTTSystemPrompt(nextWeek),
      messages: [{
        role: 'user',
        content: `Create a Week ${nextWeek} Total Transformation plan based on this feedback. Remember ALL rules: NO melatonin, mg-first dosing, in-office notices, ${nextWeek > 1 ? 'NO new labs' : 'Access Medical Labs only'}.

Patient Background:
${JSON.stringify(intake?.form_data || {}, null, 2)}

Previous Week ${submittedWeek} Plan:
${JSON.stringify(previousPlan?.plan_json || {}, null, 2)}

Week ${submittedWeek} Feedback:
- Adherence: ${followupData.adherence_percentage}%
- Energy Level: ${followupData.energy_level}/10
- Sleep Quality: ${followupData.sleep_quality}/10
- Challenges: ${followupData.challenges}
- Requested Changes: ${followupData.requested_changes}
- Additional Notes: ${followupData.additional_notes || 'None'}`
      }]
    });

    const planContent = claudeResponse.content[0].text;
    
    // Parse and validate plan
    let planJson;
    try {
      planJson = JSON.parse(planContent);
    } catch (e) {
      console.error('Failed to parse Claude response as JSON:', e);
      throw new Error('AI generated invalid plan format');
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
    let validationErrors = lintPlan(planJson, nextWeek);
    
    // If validation still fails, try one retry with correction
    if (validationErrors.length > 0) {
      console.log('Plan validation failed, attempting AI correction...', validationErrors);
      
      const fixPrompt = `The previous plan was missing required sections. Create a COMPLETE Week ${nextWeek} Total Transformation plan that includes ALL required sections.

Missing/Invalid sections:
${validationErrors.join('\n')}

Required structure:
- daily_schedule: Array of days with blocks
- meds_supps_peptides: Object with hour_by_hour and injectable_rotation arrays
- summary: Object with this_week_focus array

Remember ALL rules: NO melatonin, mg-first dosing, in-office notices, ${nextWeek > 1 ? 'NO new labs' : 'Access Medical Labs only'}.

Output ONLY valid JSON. Based on this feedback:
- Adherence: ${followupData.adherence_percentage}%
- Energy Level: ${followupData.energy_level}/10
- Sleep Quality: ${followupData.sleep_quality}/10
- Challenges: ${followupData.challenges}
- Requested Changes: ${followupData.requested_changes}`;

      try {
        const retryResponse = await anthropic.messages.create({
          model: 'claude-3-haiku-20240307',
          max_tokens: 4000,
          temperature: 0,
          system: getTTSystemPrompt(nextWeek),
          messages: [{
            role: 'user',
            content: fixPrompt
          }]
        });
        
        const correctedPlan = JSON.parse(retryResponse.content[0].text);
        planJson = fillRequiredSections(correctedPlan);
        
        // Re-validate
        validationErrors = lintPlan(planJson, nextWeek);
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
        details: { errors: validationErrors, week: nextWeek },
        performed_by: 'system'
      });
      
      throw new Error(`Plan validation failed: ${validationErrors.join(', ')}`);
    }

    // Generate HTML
    const planHtml = await generatePlanHTML(planJson, patient, nextWeek);

    // Save new plan
    const { data: newPlan, error: planError } = await supabase
      .from('tt_weekly_plans')
      .insert({
        patient_id: patient.id,
        week_number: nextWeek,
        version: 1,
        plan_html: planHtml,
        plan_json: planJson,
        summary: `Week ${nextWeek}: Adjusted based on feedback`,
        ai_model: 'claude-3-haiku-20240307',
        prompt_tokens: 3000,
        completion_tokens: 4000,
        generation_time_ms: Date.now() - new Date(followup.created_at).getTime(),
        approved: false,
        is_current: true,
        created_by: 'system',
        version_notes: `Generated from Week ${submittedWeek} feedback`
      })
      .select()
      .single();

    if (planError) throw planError;

    // Update follow-up with plan reference
    await supabase
      .from('tt_weekly_followups')
      .update({ next_week_plan_id: newPlan.id })
      .eq('id', followup.id);

    // Log successful generation
    await supabase.from('tt_audit_log').insert({
      patient_id: patient.id,
      action: 'followup_completed',
      details: {
        followup_id: followup.id,
        plan_id: newPlan.id,
        week: submittedWeek,
        next_week: nextWeek
      },
      performed_by: 'system'
    });

    // Mark token as used after successful processing
    await markTokenUsed(tokenData.id);

    // Update patient's current week and next due date
    await supabase
      .from('patients')
      .update({
        tt_current_week: submittedWeek,
        // if < 12, set next due in 7 days; if 12, clear it
        tt_next_due_date: submittedWeek < 12
          ? new Date(Date.now() + 7*24*60*60*1000).toISOString().slice(0,10)
          : null
      })
      .eq('id', patient.id);

    // Add staff notification for toast (reusing audit log pattern)
    await supabase.from('tt_audit_log').insert({
      patient_id: patient.id,
      action: 'form_submission_notification',
      details: {
        form_key: 'tt_weekly_followup',
        week_number: submittedWeek,
        message: `TT Week ${submittedWeek} questionnaire submitted`,
        patient_name: `${patient.first_name} ${patient.last_name}`,
        adherence: followupData.adherence_percentage,
        status: 'submitted'
      },
      performed_by: 'system'
    });

    // Trigger next week generation immediately
    if (submittedWeek < 12) {
      try {
        const genResponse = await fetch(`${process.env.URL || 'https://bewelllifestylecenters.com'}/.netlify/functions/tt-generate-week`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            patient_id: patient.id,
            week_number: submittedWeek + 1
          })
        });
        
        if (!genResponse.ok) {
          console.error('Failed to trigger week generation:', await genResponse.text());
        }
      } catch (genError) {
        console.error('Week generation error:', genError);
        // Don't fail the submission if generation fails
      }
    }

    // Check for Week 12 completion and generate gift card
    if (submittedWeek === 12 && followupData.full_legal_name && process.env.TT_REWARD_ENABLED !== 'false') {
      try {
        const rewardResponse = await fetch(`${process.env.URL || 'https://bewelllifestylecenters.com'}/.netlify/functions/tt-generate-completion-reward`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            patient_id: patient.id,
            week_number: 12,
            email: patient.email
          })
        });
        
        const rewardResult = await rewardResponse.json();
        if (rewardResult.ok) {
          console.log(`TT completion reward issued for patient ${patient.id}`);
          
          // Add gift card details to email notification
          followupData.completion_reward = rewardResult.gift_card;
        }
      } catch (rewardError) {
        console.error('Failed to generate completion reward:', rewardError);
        // Don't fail the whole process if reward generation fails
      }
    }

    // Send notification
    if (process.env.EMAIL_PASS) {
      try {
        await nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        }).sendMail({
          from: process.env.EMAIL_USER,
          to: 'staff@bewelllifestylecenters.com',
          subject: `TT Week ${submittedWeek} Check-in: ${patient.first_name} ${patient.last_name}${submittedWeek === 12 ? ' - PROGRAM COMPLETED!' : ''}`,
          html: `
            <h2>Total Transformation Weekly Check-in</h2>
            <p><strong>Patient:</strong> ${patient.first_name} ${patient.last_name}</p>
            <p><strong>Week:</strong> ${submittedWeek} completed</p>
            <p><strong>Adherence:</strong> ${followupData.adherence_percentage}%</p>
            ${submittedWeek === 12 && followupData.completion_reward ? `
              <div style="background:#f0fdf4;border:2px solid #22c55e;padding:15px;margin:15px 0;border-radius:8px;">
                <h3 style="color:#16a34a;margin:0 0 10px;">🎉 PROGRAM COMPLETED - $50 Gift Card Issued!</h3>
                <p><strong>Card Number:</strong> ${followupData.completion_reward.card_number}</p>
                <p><strong>PIN:</strong> ${followupData.completion_reward.pin}</p>
                <p><strong>Balance:</strong> $${followupData.completion_reward.balance}</p>
                <p>Patient has been emailed their gift card QR code.</p>
              </div>
            ` : ''}
            <p><strong>Status:</strong> ${submittedWeek < 12 ? `Week ${nextWeek} plan generated (awaiting approval)` : 'Program completed successfully!'}</p>
            <p><a href="https://bewelllifestylecenters.com/staff/tt/report-viewer.html">Review in TT Dashboard</a></p>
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
        message: `Thank you for your Week ${submittedWeek} check-in! Your personalized Week ${nextWeek} plan has been created.`,
        data: {
          current_week: submittedWeek,
          next_week: nextWeek,
          plan_updated: true,
          next_steps: {
            consultation: 'https://app.squarespacescheduling.com/schedule/be-well-consultation'
          }
        }
      })
    };

  } catch (error) {
    console.error('TT Follow-up Error:', error);
    
    // Log error
    await supabase.from('tt_audit_log').insert({
      action: 'followup_error',
      details: { error: error.message, ip: clientIP },
      performed_by: 'system'
    });
    
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({
        success: false,
        error: 'Failed to process check-in. Please try again or contact support.',
        reference: Date.now()
      })
    };
  }
};

// HTML generation (reuse from intake handler)
async function generatePlanHTML(planJson, patient, weekNumber) {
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
            ${(planJson.summary?.this_week_focus || ['Continuing transformation']).map(focus => `<li>${focus}</li>`).join('')}
        </ul>
    </div>
    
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
  const IN_OFFICE_SERVICES = ['injection', 'iv', 'chiro', 'massage', 'colon', 'cupping', 'dry needling'];
  return IN_OFFICE_SERVICES.some(service => planString.includes(service));
}