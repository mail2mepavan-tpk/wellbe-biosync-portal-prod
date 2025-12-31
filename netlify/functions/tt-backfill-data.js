// TT Backfill Data - Creates missing intakes and week 1 plans for enrolled patients
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL || '',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
);

// Stub week 1 plan that satisfies validation
const STUB_WEEK1_PLAN = {
  week_number: 1,
  focus_area: "Foundation Building - Establishing Healthy Habits",
  nutrition_plan: {
    daily_calories: 2000,
    macro_split: { protein: 30, carbs: 40, fats: 30 },
    meal_plan: {
      breakfast: { time: "7:00 AM", foods: ["Protein shake", "Whole grain toast", "Berries"], calories: 500 },
      lunch: { time: "12:00 PM", foods: ["Grilled chicken salad", "Quinoa", "Mixed vegetables"], calories: 600 },
      dinner: { time: "6:00 PM", foods: ["Salmon", "Sweet potato", "Steamed broccoli"], calories: 700 },
      snacks: [{ time: "3:00 PM", foods: ["Greek yogurt", "Almonds"], calories: 200 }]
    },
    hydration_goal: "64 oz minimum",
    foods_to_avoid: ["Processed foods", "Added sugars", "Excessive caffeine"],
    special_instructions: "Focus on whole foods and meal timing consistency"
  },
  exercise_plan: {
    weekly_schedule: {
      monday: { type: "Cardio", duration: "30 min", intensity: "Moderate", details: "Brisk walk or bike" },
      tuesday: { type: "Strength", duration: "45 min", intensity: "Light", details: "Full body circuit" },
      wednesday: { type: "Active Recovery", duration: "20 min", intensity: "Light", details: "Yoga or stretching" },
      thursday: { type: "Cardio", duration: "30 min", intensity: "Moderate", details: "Swimming or elliptical" },
      friday: { type: "Strength", duration: "45 min", intensity: "Light", details: "Upper body focus" },
      saturday: { type: "Outdoor Activity", duration: "60 min", intensity: "Varied", details: "Hiking or sports" },
      sunday: { type: "Rest", duration: "N/A", intensity: "N/A", details: "Complete rest day" }
    },
    equipment_needed: ["Resistance bands", "Light dumbbells", "Yoga mat"],
    modifications: "Start slowly and build intensity gradually"
  },
  supplement_plan: {
    morning: [{ name: "Multivitamin", dosage: "1 tablet", purpose: "General nutrition support" }],
    afternoon: [],
    evening: [{ name: "Magnesium", dosage: "200-400mg", purpose: "Sleep and recovery support" }],
    with_meals: [{ name: "Omega-3", dosage: "1000mg", purpose: "Anti-inflammatory support" }]
  },
  lifestyle_modifications: {
    sleep_schedule: { bedtime: "10:00 PM", wake_time: "6:00 AM", hours: 8 },
    stress_management: ["Daily meditation 10 min", "Deep breathing exercises", "Nature walks"],
    daily_habits: ["Morning hydration", "Food journaling", "Evening wind-down routine"],
    habits_to_break: ["Late night snacking", "Excessive screen time", "Skipping meals"]
  },
  weekly_milestones: [
    { day: 3, milestone: "Complete 3 days of meal plan", measurement: "Food journal entries" },
    { day: 7, milestone: "Establish sleep routine", measurement: "7+ hours for 5 nights" }
  ],
  check_in_protocol: {
    daily_tasks: ["Log meals", "Track water intake", "Note energy levels"],
    weekly_measurements: ["Weight", "Body measurements", "Progress photos"],
    progress_photos: "Front, side, and back views in consistent lighting",
    coach_check_in: "Weekly video call scheduled for end of week"
  },
  motivational_message: "Week 1 is about building a strong foundation. Focus on consistency over perfection!",
  red_flags: ["Severe fatigue", "Persistent pain", "Digestive issues lasting >3 days"],
  success_tips: ["Prep meals on Sunday", "Set reminders for water intake", "Find an accountability partner"]
};

// Convert plan to HTML
function generatePlanHTML(plan) {
  return `
    <div class="tt-weekly-plan">
      <h1>Week ${plan.week_number}: ${plan.focus_area}</h1>
      
      <section class="nutrition-section">
        <h2>Nutrition Plan</h2>
        <p>Daily Calories: ${plan.nutrition_plan.daily_calories}</p>
        <p>Macro Split: ${plan.nutrition_plan.macro_split.protein}% Protein, ${plan.nutrition_plan.macro_split.carbs}% Carbs, ${plan.nutrition_plan.macro_split.fats}% Fats</p>
        
        <h3>Daily Meal Schedule</h3>
        <div class="meal-plan">
          <div><strong>${plan.nutrition_plan.meal_plan.breakfast.time} - Breakfast:</strong> ${plan.nutrition_plan.meal_plan.breakfast.foods.join(', ')}</div>
          <div><strong>${plan.nutrition_plan.meal_plan.lunch.time} - Lunch:</strong> ${plan.nutrition_plan.meal_plan.lunch.foods.join(', ')}</div>
          <div><strong>${plan.nutrition_plan.meal_plan.dinner.time} - Dinner:</strong> ${plan.nutrition_plan.meal_plan.dinner.foods.join(', ')}</div>
        </div>
      </section>
      
      <section class="exercise-section">
        <h2>Exercise Plan</h2>
        <div class="weekly-schedule">
          ${Object.entries(plan.exercise_plan.weekly_schedule).map(([day, workout]) => 
            `<div><strong>${day.charAt(0).toUpperCase() + day.slice(1)}:</strong> ${workout.type} - ${workout.duration} (${workout.details})</div>`
          ).join('')}
        </div>
      </section>
      
      <section class="supplement-section">
        <h2>Supplement Plan</h2>
        <div>Morning: ${plan.supplement_plan.morning.map(s => `${s.name} (${s.dosage})`).join(', ') || 'None'}</div>
        <div>Evening: ${plan.supplement_plan.evening.map(s => `${s.name} (${s.dosage})`).join(', ') || 'None'}</div>
      </section>
      
      <div class="motivational-message">${plan.motivational_message}</div>
    </div>
  `;
}

exports.handler = async (event, context) => {
  const cors = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
    'Access-Control-Allow-Headers': 'Content-Type',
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

  try {
    const { patient_id } = JSON.parse(event.body);
    
    if (!patient_id) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ error: 'Patient ID required' })
      };
    }

    // Get patient details
    const { data: patient, error: patientError } = await supabase
      .from('master_patients')
      .select('*')
      .eq('id', patient_id)
      .single();

    if (patientError || !patient) {
      return {
        statusCode: 404,
        headers: cors,
        body: JSON.stringify({ error: 'Patient not found' })
      };
    }

    // Check if patient is enrolled
    if (patient.tt_enrollment_status !== 'active') {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ error: 'Patient not enrolled in Total Transformation' })
      };
    }

    const results = {
      patient: `${patient.first_name} ${patient.last_name}`,
      intake_created: false,
      plan_created: false,
      errors: []
    };

    // Check for existing intake
    const { data: existingIntake } = await supabase
      .from('tt_intakes')
      .select('id')
      .eq('patient_id', patient_id)
      .single();

    if (!existingIntake) {
      // Create intake record
      const intakeData = {
        patient_id: patient_id,
        form_data: {
          first_name: patient.first_name,
          last_name: patient.last_name,
          email: patient.email,
          phone: patient.phone,
          dob: patient.date_of_birth,
          preferred_location: patient.preferred_location || 'Birmingham',
          backfilled: true,
          backfilled_at: new Date().toISOString()
        },
        submission_source: 'backfill',
        processing_status: 'completed',
        processed_at: new Date().toISOString()
      };

      const { error: intakeError } = await supabase
        .from('tt_intakes')
        .insert(intakeData);

      if (intakeError) {
        results.errors.push(`Intake creation failed: ${intakeError.message}`);
      } else {
        results.intake_created = true;
      }
    }

    // Check for existing week 1 plan
    const { data: existingPlan } = await supabase
      .from('tt_weekly_plans')
      .select('id')
      .eq('patient_id', patient_id)
      .eq('week_number', 1)
      .single();

    if (!existingPlan) {
      // Create week 1 plan
      const planHtml = generatePlanHTML(STUB_WEEK1_PLAN);
      
      const { error: planError } = await supabase
        .from('tt_weekly_plans')
        .insert({
          patient_id: patient_id,
          week_number: 1,
          plan_json: STUB_WEEK1_PLAN,
          plan_html: planHtml,
          is_current: true,
          approved: false,
          created_by: 'backfill'
        });

      if (planError) {
        results.errors.push(`Plan creation failed: ${planError.message}`);
      } else {
        results.plan_created = true;
      }
    }

    // Log the backfill
    await supabase.from('tt_audit_log').insert({
      patient_id: patient_id,
      action: 'backfill_data',
      details: results,
      performed_by: 'system'
    });

    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({
        success: true,
        ...results
      })
    };

  } catch (error) {
    console.error('Backfill error:', error);
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({ 
        error: 'Failed to backfill data',
        details: error.message
      })
    };
  }
};