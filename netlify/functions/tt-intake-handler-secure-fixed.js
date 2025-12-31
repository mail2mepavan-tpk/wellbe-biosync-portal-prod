// TT Intake Handler - Secure Version with Fixed Bypass
// Handles Total Transformation intake form submissions

const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Initialize Supabase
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

// Verify Turnstile token
async function verifyTurnstileToken(token, remoteIP) {
  const secret = process.env.TURNSTILE_SECRET;
  
  if (!secret) {
    console.error('TURNSTILE_SECRET not configured');
    return false;
  }

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        secret,
        response: token,
        remoteip: remoteIP,
      }),
    });

    const data = await response.json();
    console.log('Turnstile verification response:', {
      success: data.success,
      errorCodes: data['error-codes']
    });
    
    return data.success;
  } catch (error) {
    console.error('Turnstile verification error:', error);
    return false;
  }
}

// Create stub plan when AI fails or is skipped
function createStubWeeklyPlan(intakeData, weekNumber = 1) {
  return {
    week_number: weekNumber,
    focus_area: "Foundation and Assessment Week",
    nutrition_plan: {
      daily_calories: 2000,
      macro_split: { protein: 30, carbs: 40, fats: 30 },
      meal_plan: {
        breakfast: { 
          time: "7:00 AM", 
          foods: ["To be customized by your coach"], 
          calories: 500 
        },
        lunch: { 
          time: "12:00 PM", 
          foods: ["To be customized by your coach"], 
          calories: 600 
        },
        dinner: { 
          time: "6:00 PM", 
          foods: ["To be customized by your coach"], 
          calories: 700 
        },
        snacks: [{ 
          time: "3:00 PM", 
          foods: ["To be customized by your coach"], 
          calories: 200 
        }]
      },
      hydration_goal: "64-80 oz of water daily",
      foods_to_avoid: ["Processed foods", "Added sugars", "Refined grains"],
      special_instructions: "Your personalized nutrition plan will be created during your consultation"
    },
    exercise_plan: {
      weekly_schedule: {
        monday: { 
          type: "Assessment", 
          duration: "30 min", 
          intensity: "Low", 
          details: "Initial fitness assessment with your coach" 
        },
        tuesday: { 
          type: "Rest/Recovery", 
          duration: "N/A", 
          intensity: "N/A", 
          details: "Focus on hydration and nutrition" 
        },
        wednesday: { 
          type: "To be determined", 
          duration: "30-45 min", 
          intensity: "Moderate", 
          details: "Based on assessment results" 
        },
        thursday: { 
          type: "To be determined", 
          duration: "30-45 min", 
          intensity: "Moderate", 
          details: "Based on assessment results" 
        },
        friday: { 
          type: "To be determined", 
          duration: "30-45 min", 
          intensity: "Moderate", 
          details: "Based on assessment results" 
        },
        saturday: { 
          type: "Active Recovery", 
          duration: "20-30 min", 
          intensity: "Low", 
          details: "Light walking or stretching" 
        },
        sunday: { 
          type: "Rest", 
          duration: "N/A", 
          intensity: "N/A", 
          details: "Complete rest and meal prep" 
        }
      },
      equipment_needed: ["To be determined after assessment"],
      modifications: "All exercises will be modified based on your fitness level and any limitations"
    },
    supplement_plan: {
      morning: [{ 
        name: "To be recommended", 
        dosage: "Per consultation", 
        purpose: "Based on your health assessment" 
      }],
      afternoon: [],
      evening: [],
      with_meals: []
    },
    lifestyle_modifications: {
      sleep_schedule: { 
        bedtime: "10:00 PM", 
        wake_time: "6:00 AM", 
        hours: 8 
      },
      stress_management: [
        "Daily 5-minute breathing exercises",
        "Evening wind-down routine"
      ],
      daily_habits: [
        "Track water intake",
        "Log meals in food diary",
        "10,000 steps daily"
      ],
      habits_to_break: [
        "Late night snacking",
        "Skipping meals",
        "Inadequate water intake"
      ]
    },
    weekly_milestones: [
      { 
        day: 1, 
        milestone: "Complete initial consultation", 
        measurement: "Baseline measurements recorded" 
      },
      { 
        day: 3, 
        milestone: "Establish routine", 
        measurement: "3 days of consistent habits" 
      },
      { 
        day: 7, 
        milestone: "Week 1 check-in", 
        measurement: "Progress review with coach" 
      }
    ],
    check_in_protocol: {
      daily_tasks: [
        "Log meals and water intake",
        "Record energy levels (1-10)",
        "Note any challenges"
      ],
      weekly_measurements: [
        "Weight",
        "Body measurements",
        "Energy and mood assessment"
      ],
      progress_photos: "Take front, side, and back photos in consistent lighting",
      coach_check_in: "Schedule your Week 1 check-in with your coach"
    },
    motivational_message: "Welcome to your transformation journey! This week is about establishing your baseline and creating sustainable habits. Your personalized plan will be refined after your initial consultation.",
    red_flags: [
      "Severe fatigue or dizziness",
      "Persistent pain or discomfort",
      "Inability to complete daily activities"
    ],
    success_tips: [
      "Prepare meals in advance",
      "Set reminders for water intake",
      "Keep a journal of your experience",
      "Reach out to your coach with any questions"
    ]
  };
}

// Generate AI plan
async function generateWeeklyPlan(intakeData, weekNumber = 1) {
  try {
    const prompt = `Create a comprehensive Week ${weekNumber} plan for the Total Transformation program based on this patient intake:

Patient: ${intakeData.first_name} ${intakeData.last_name}
Goals: ${intakeData.primary_goals?.join(', ') || 'General wellness'}
Health Conditions: ${intakeData.medical_conditions || 'None reported'}
Current Medications: ${intakeData.medications || 'None'}
Height: ${intakeData.height_inches}" Weight: ${intakeData.weight_lbs}lbs
Body Fat: ${intakeData.body_fat_percentage || 'Not specified'}%
Lifestyle Notes: ${intakeData.lifestyle_notes || 'None provided'}

Create a detailed weekly plan that includes:
1. Nutrition Plan (specific meals, portions, timing)
2. Exercise Plan (specific workouts, duration, intensity)
3. Supplement Recommendations (based on goals and health status)
4. Lifestyle Modifications (sleep, stress management, habits)
5. Weekly Milestones and Check-in Points

Format the response as a valid JSON object with this EXACT structure:
{
  "week_number": ${weekNumber},
  "focus_area": "string describing main focus",
  "nutrition_plan": {
    "daily_calories": number,
    "macro_split": { "protein": number, "carbs": number, "fats": number },
    "meal_plan": {
      "breakfast": { "time": "string", "foods": ["array of foods"], "calories": number },
      "lunch": { "time": "string", "foods": ["array of foods"], "calories": number },
      "dinner": { "time": "string", "foods": ["array of foods"], "calories": number },
      "snacks": [{ "time": "string", "foods": ["array of foods"], "calories": number }]
    },
    "hydration_goal": "string",
    "foods_to_avoid": ["array of foods"],
    "special_instructions": "string"
  },
  "exercise_plan": {
    "weekly_schedule": {
      "monday": { "type": "string", "duration": "string", "intensity": "string", "details": "string" },
      "tuesday": { "type": "string", "duration": "string", "intensity": "string", "details": "string" },
      "wednesday": { "type": "string", "duration": "string", "intensity": "string", "details": "string" },
      "thursday": { "type": "string", "duration": "string", "intensity": "string", "details": "string" },
      "friday": { "type": "string", "duration": "string", "intensity": "string", "details": "string" },
      "saturday": { "type": "string", "duration": "string", "intensity": "string", "details": "string" },
      "sunday": { "type": "string", "duration": "string", "intensity": "string", "details": "string" }
    },
    "equipment_needed": ["array of equipment"],
    "modifications": "string for any limitations"
  },
  "supplement_plan": {
    "morning": [{ "name": "string", "dosage": "string", "purpose": "string" }],
    "afternoon": [{ "name": "string", "dosage": "string", "purpose": "string" }],
    "evening": [{ "name": "string", "dosage": "string", "purpose": "string" }],
    "with_meals": [{ "name": "string", "dosage": "string", "purpose": "string" }]
  },
  "lifestyle_modifications": {
    "sleep_schedule": { "bedtime": "string", "wake_time": "string", "hours": number },
    "stress_management": ["array of techniques"],
    "daily_habits": ["array of habits to implement"],
    "habits_to_break": ["array of habits to eliminate"]
  },
  "weekly_milestones": [
    { "day": number, "milestone": "string", "measurement": "string" }
  ],
  "check_in_protocol": {
    "daily_tasks": ["array of daily check-ins"],
    "weekly_measurements": ["array of measurements to track"],
    "progress_photos": "string instructions",
    "coach_check_in": "string schedule"
  },
  "motivational_message": "string",
  "red_flags": ["array of warning signs to watch for"],
  "success_tips": ["array of tips for the week"]
}`;

    const response = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 4096,
      temperature: 0.3,
      system: "You are a certified health coach creating personalized Total Transformation weekly plans. Always respond with valid JSON only, no markdown formatting.",
      messages: [{
        role: 'user',
        content: prompt
      }]
    });

    // Parse the AI response
    const planText = response.content[0].text;
    // Remove any markdown formatting if present
    const cleanedText = planText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const plan = JSON.parse(cleanedText);
    
    return plan;
  } catch (error) {
    console.error('AI plan generation error:', error);
    throw error;
  }
}

// Email transporter setup
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
    pass: process.env.EMAIL_PASS
  }
});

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
    
    // Parse the body FIRST
    const payload = JSON.parse(rawBody);
    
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
      console.log('Native form submission mode, BYPASS_TURNSTILE:', BYPASS_TURNSTILE);
      
      // Check bypass BEFORE checking for token
      if (!BYPASS_TURNSTILE) {
        console.log('Verifying Turnstile token');
        
        // Check for both possible token field names
        const turnstileToken = payload.turnstile_token || payload['cf-turnstile-response'];
        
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
      } else {
        console.log('[TT] Turnstile verification bypassed for diagnostics');
      }
    }

    // Parse and validate intake data
    const intakeData = payload;
    console.log('TT Intake received (validated):', {
      name: `${intakeData.first_name} ${intakeData.last_name}`,
      email: intakeData.email,
      mode: TT_INPUT_MODE,
      bypass_turnstile: BYPASS_TURNSTILE,
      skip_ai: SKIP_AI
    });
    
    // Log the start of processing
    await supabase.from('tt_audit_log').insert({
      action: 'intake_processing_started',
      details: { 
        email: intakeData.email,
        ip: clientIP,
        mode: TT_INPUT_MODE,
        timestamp: new Date().toISOString()
      },
      performed_by: 'system'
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
      const updateData = {
          patient_type: 'active', // Enrolling in TT makes them active
          tt_enrollment_status: 'active',
          tt_current_week: 1,
          tt_program_id: `TT-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
          tt_start_date: new Date().toISOString().split('T')[0],
          updated_at: new Date().toISOString(),
          // Update first visit info if not already set
          first_visit_date: existingPatient.first_visit_date || new Date().toISOString().split('T')[0],
          first_visit_location: existingPatient.first_visit_location || intakeData.preferred_location || 'Birmingham',
          first_visit_service: existingPatient.first_visit_service || 'Total Transformation'
      };
      
      // Update address fields if provided and not already set
      if (intakeData.address && !existingPatient.address) updateData.address = intakeData.address;
      if (intakeData.city && !existingPatient.city) updateData.city = intakeData.city;
      if (intakeData.state && !existingPatient.state) updateData.state = intakeData.state;
      if (intakeData.zip_code && !existingPatient.zip_code) updateData.zip_code = intakeData.zip_code;
      
      const { data: updatedPatient, error: updateError } = await supabase
        .from('master_patients')
        .update(updateData)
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
          address: intakeData.address || null,
          city: intakeData.city || null,
          state: intakeData.state || null,
          zip_code: intakeData.zip_code || null,
          preferred_location: intakeData.preferred_location || 'Birmingham',
          patient_type: 'active', // They're enrolling in TT, so they're active
          status: 'active', // Account status
          date_added: new Date().toISOString(),
          first_visit_date: new Date().toISOString().split('T')[0],
          first_visit_location: intakeData.preferred_location || 'Birmingham',
          first_visit_service: 'Total Transformation',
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

    // Extract key fields for quick access
    const extractedFields = {
      height_inches: intakeData.height_inches ? parseInt(intakeData.height_inches) : null,
      weight_lbs: intakeData.weight_lbs ? parseFloat(intakeData.weight_lbs) : null,
      body_fat_percentage: intakeData.body_fat_percentage ? parseFloat(intakeData.body_fat_percentage) : null,
      primary_goals: Array.isArray(intakeData.primary_goals) ? intakeData.primary_goals : 
                     (intakeData.primary_goals ? [intakeData.primary_goals] : []),
      medical_conditions: Array.isArray(intakeData.medical_conditions) ? intakeData.medical_conditions :
                         (intakeData.medical_conditions ? intakeData.medical_conditions.split(',').map(s => s.trim()) : []),
      current_medications: Array.isArray(intakeData.medications) ? intakeData.medications :
                          (intakeData.medications ? intakeData.medications.split(',').map(s => s.trim()) : [])
    };

    // Save intake data with extracted fields
    const { data: ttIntake, error: intakeError } = await supabase
      .from('tt_intakes')
      .insert({
        patient_id: patient.id,
        form_data: intakeData,
        processing_status: 'pending',
        ...extractedFields
      })
      .select()
      .single();

    if (intakeError) {
      console.error('Failed to create tt_intakes record:', intakeError);
      throw intakeError;
    }
    
    console.log('Created tt_intakes record:', ttIntake.id);

    // Generate Week 1 plan
    let weeklyPlan = null;
    let planJson = null;
    let planSource = 'ai';
    
    if (!SKIP_AI) {
      try {
        const aiPlan = await generateWeeklyPlan(intakeData, 1);
        
        // Validate the plan has required structure
        const requiredSections = ['nutrition_plan', 'exercise_plan', 'supplement_plan', 'lifestyle_modifications'];
        const validationErrors = [];
        
        for (const section of requiredSections) {
          if (!aiPlan[section]) {
            validationErrors.push(`Missing ${section}`);
          }
        }
        
        if (validationErrors.length > 0) {
          console.error('Plan validation failed:', validationErrors);
          
          // Try once more with a simpler prompt
          const retryPlan = await generateWeeklyPlan(intakeData, 1);
          
          // Validate retry
          const retryErrors = [];
          for (const section of requiredSections) {
            if (!retryPlan[section]) {
              retryErrors.push(`Missing ${section}`);
            }
          }
          
          if (retryErrors.length > 0) {
            throw new Error(`Plan validation failed after retry: ${retryErrors.join(', ')}`);
          }
          
          planJson = retryPlan;
        } else {
          planJson = aiPlan;
        }
      } catch (aiError) {
        console.error('AI plan generation failed, using stub plan:', aiError);
        
        // Log the failure
        await supabase.from('tt_audit_log').insert({
          patient_id: patient.id,
          action: 'plan_generation_failed',
          details: { error: aiError.message, week: 1, fallback: 'stub_plan' },
          performed_by: 'system'
        });
        
        // Use stub plan
        planJson = createStubWeeklyPlan(intakeData, 1);
        planSource = 'stub';
      }
    } else {
      console.log('AI skipped, using stub plan');
      planJson = createStubWeeklyPlan(intakeData, 1);
      planSource = 'stub';
    }
    
    // Always create the weekly plan record
    if (planJson) {
      try {
        // Generate HTML version of the plan
        const planHtml = `
          <div class="tt-weekly-plan">
            <h2>Week ${planJson.week_number}: ${planJson.focus_area}</h2>
            <div class="plan-content">
              <h3>Nutrition Plan</h3>
              <p>Daily Calories: ${planJson.nutrition_plan.daily_calories}</p>
              <p>Hydration Goal: ${planJson.nutrition_plan.hydration_goal}</p>
              
              <h3>Exercise Schedule</h3>
              <ul>
                ${Object.entries(planJson.exercise_plan.weekly_schedule).map(([day, workout]) => 
                  `<li><strong>${day}:</strong> ${workout.type} - ${workout.duration}</li>`
                ).join('')}
              </ul>
              
              <h3>Lifestyle Modifications</h3>
              <p>Sleep: ${planJson.lifestyle_modifications.sleep_schedule.hours} hours (${planJson.lifestyle_modifications.sleep_schedule.bedtime} - ${planJson.lifestyle_modifications.sleep_schedule.wake_time})</p>
              
              <h3>Weekly Milestones</h3>
              <ul>
                ${planJson.weekly_milestones.map(m => 
                  `<li>Day ${m.day}: ${m.milestone}</li>`
                ).join('')}
              </ul>
              
              <div class="motivational-message">
                <p><em>${planJson.motivational_message}</em></p>
              </div>
            </div>
          </div>
        `;
        
        const { data: savedPlan, error: planError } = await supabase
          .from('tt_weekly_plans')
          .insert({
            patient_id: patient.id,
            week_number: 1,
            plan_json: planJson,
            plan_html: planHtml,
            summary: planJson.focus_area,
            is_current: true,
            approved: false,
            created_by: planSource === 'ai' ? 'ai_system' : 'stub_system'
          })
          .select()
          .single();
        
        if (planError) {
          console.error('Failed to save weekly plan:', planError);
          throw planError;
        }
        
        weeklyPlan = savedPlan;
        console.log('Created tt_weekly_plans record:', weeklyPlan.id);
        
        // Update intake with plan reference
        await supabase
          .from('tt_intakes')
          .update({ week_1_plan_id: weeklyPlan.id })
          .eq('id', ttIntake.id);
          
      } catch (saveError) {
        console.error('Failed to save weekly plan:', saveError);
        
        // Log the error but continue - intake is still valid
        await supabase.from('tt_audit_log').insert({
          patient_id: patient.id,
          action: 'plan_save_failed',
          details: { error: saveError.message, week: 1 },
          performed_by: 'system'
        });
      }
    }

    // Update intake status
    const finalStatus = weeklyPlan ? 'completed' : 'completed_no_plan';
    const { error: statusError } = await supabase
      .from('tt_intakes')
      .update({ 
        processing_status: finalStatus
      })
      .eq('id', ttIntake.id);
      
    if (statusError) {
      console.error('Failed to update intake status:', statusError);
    }

    // Send confirmation email to patient
    try {
      const emailHtml = `
        <h2>Welcome to Total Transformation!</h2>
        <p>Dear ${patient.first_name},</p>
        <p>Thank you for taking the first step in your 12-week transformation journey. We're excited to partner with you in achieving your health goals.</p>
        
        <h3>Next Steps:</h3>
        <ol>
          <li><strong>Schedule Your Consultation:</strong> Click the link below to book your initial consultation with one of our Total Transformation specialists.</li>
          <li><strong>Prepare for Success:</strong> We'll review your intake information and create a personalized plan for your journey.</li>
          <li><strong>Get Ready:</strong> Your transformation begins with your first consultation!</li>
        </ol>
        
        <div style="margin: 30px 0; padding: 20px; background: #f5f5f5; border-radius: 8px;">
          <h3 style="color: #A47C5B;">Book Your Consultation</h3>
          <p>Choose your preferred consultation type:</p>
          <a href="https://book.squareup.com/appointments/e33wbu7fkm4mo5/location/101VJFBVK1T29/services" 
             style="display: inline-block; background: #A47C5B; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px 10px 10px 0;">
            Book Appointment
          </a>
        </div>
        
        <p>If you have any questions before your consultation, please don't hesitate to call us at <strong>(248) 792-6570</strong>.</p>
        
        <p>We look forward to supporting you on your transformation journey!</p>
        
        <p>Best regards,<br>
        The Total Transformation Team<br>
        Be Well LifeStyle Centers</p>
      `;

      await transporter.sendMail({
        from: '"Be Well LifeStyle Centers" <info@bewelllifestylecenters.com>',
        to: patient.email,
        subject: 'Welcome to Total Transformation - Next Steps',
        html: emailHtml
      });
    } catch (emailError) {
      console.error('Email send error:', emailError);
      // Continue processing even if email fails
    }

    // Send notification to staff
    try {
      const staffHtml = `
        <h2>New Total Transformation Enrollment</h2>
        <p><strong>Patient:</strong> ${patient.first_name} ${patient.last_name}</p>
        <p><strong>Email:</strong> ${patient.email}</p>
        <p><strong>Phone:</strong> ${patient.phone}</p>
        <p><strong>Program ID:</strong> ${patient.tt_program_id}</p>
        <p><strong>Preferred Location:</strong> ${intakeData.preferred_location || 'Not specified'}</p>
        ${(intakeData.address || intakeData.city || intakeData.state || intakeData.zip_code) ? `
        <p><strong>Address:</strong><br>
        ${intakeData.address ? intakeData.address + '<br>' : ''}
        ${intakeData.city || ''} ${intakeData.state || ''} ${intakeData.zip_code || ''}</p>
        ` : ''}
        
        <h3>Primary Goals:</h3>
        <p>${intakeData.primary_goals?.join(', ') || 'Not specified'}</p>
        
        <h3>Health Information:</h3>
        <ul>
          <li><strong>Height:</strong> ${intakeData.height_inches || 'N/A'}"</li>
          <li><strong>Weight:</strong> ${intakeData.weight_lbs || 'N/A'} lbs</li>
          <li><strong>Body Fat:</strong> ${intakeData.body_fat_percentage || 'N/A'}%</li>
          <li><strong>Medical Conditions:</strong> ${intakeData.medical_conditions || 'None reported'}</li>
          <li><strong>Medications:</strong> ${intakeData.medications || 'None'}</li>
        </ul>
        
        <p><strong>AI Plan Generated:</strong> ${weeklyPlan ? 'Yes' : 'No'}</p>
        
        <p><a href="https://bewelllifestylecenters.com/staff/tt/report-viewer.html" 
              style="display: inline-block; background: #A47C5B; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px;">
           View in TT Reports
        </a></p>
      `;

      await transporter.sendMail({
        from: '"TT System" <info@bewelllifestylecenters.com>',
        to: process.env.OPS_EMAIL || 'ops@bewelllifestylecenters.com',
        subject: `New TT Enrollment: ${patient.first_name} ${patient.last_name}`,
        html: staffHtml
      });
    } catch (staffEmailError) {
      console.error('Staff email error:', staffEmailError);
    }

    // Log successful enrollment
    await supabase.from('tt_audit_log').insert({
      patient_id: patient.id,
      action: 'enrollment_completed',
      details: {
        intake_id: ttIntake.id,
        plan_generated: !!weeklyPlan,
        week_1_plan_id: weeklyPlan?.id
      },
      performed_by: 'system'
    });

    // Final success response with all created records
    const response = {
      success: true,
      message: 'Enrollment successful',
      patient_id: patient.id,
      patient_number: patient.patient_id,
      program_id: patient.tt_program_id,
      intake_id: ttIntake.id,
      plan_id: weeklyPlan?.id || null,
      plan_created: !!weeklyPlan,
      plan_source: weeklyPlan ? (weeklyPlan.created_by === 'ai_system' ? 'ai' : 'stub') : 'none',
      reference: ttIntake.id
    };
    
    console.log('TT Intake completed successfully:', {
      patient_id: patient.id,
      intake_id: ttIntake.id,
      plan_id: weeklyPlan?.id
    });
    
    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify(response)
    };

  } catch (error) {
    console.error('TT Intake error:', error);
    
    // Determine error context
    let errorContext = 'unknown';
    let patientId = null;
    
    if (error.message?.includes('master_patients')) {
      errorContext = 'patient_creation';
    } else if (error.message?.includes('tt_intakes')) {
      errorContext = 'intake_creation';
    } else if (error.message?.includes('tt_weekly_plans')) {
      errorContext = 'plan_creation';
    } else if (error.message?.includes('email')) {
      errorContext = 'email_sending';
    }
    
    // Try to extract patient ID if available
    try {
      if (existingPatient?.id) patientId = existingPatient.id;
      else if (patient?.id) patientId = patient.id;
    } catch (e) {
      // Ignore extraction errors
    }
    
    // Log error with context
    try {
      await supabase.from('tt_audit_log').insert({
        patient_id: patientId,
        action: 'intake_error',
        details: { 
          error: error.message, 
          stack: error.stack,
          context: errorContext,
          ip: clientIP,
          timestamp: new Date().toISOString()
        },
        performed_by: 'system'
      });
    } catch (logError) {
      console.error('Failed to log error:', logError);
    }
    
    // Return appropriate error message
    let userMessage = 'Failed to process enrollment. Please try again or contact support.';
    if (errorContext === 'email_sending') {
      userMessage = 'Enrollment processed but confirmation email failed. Please contact support for next steps.';
    }
    
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({ 
        error: userMessage,
        reference: Date.now(),
        context: errorContext
      })
    };
  }
};