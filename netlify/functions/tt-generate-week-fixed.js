// tt-generate-week.js - Generate comprehensive weekly transformation plans (FIXED)
const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
});

// Simple HTTP helper
const http = {
    json: (status, body) => ({
        statusCode: status,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    })
};

// Shared system preamble for all LLM calls
const SYSTEM_PREAMBLE = `You are creating a personalized Total Transformation plan. Follow these rules:
- Use mg for dose; include mL draw volume in a draw_ml field
- Respect wake/bed/work windows from intake
- Respect user's workout constraints and location
- Diet must match dietary_preference and meal_prep_preference
- Never remove existing content; only fill missing fields
- For tesamorelin/ipamorelin: 5mg/5mg vial with 3mL bac water = 1.67mg/mL concentration
- Any in-office item requires "in_office": true
- Return ONLY valid JSON, no prose or explanations`;

// Section-specific prompts
const SECTION_PROMPTS = {
    bloodworkInsights: `Generate bloodwork insights JSON with this exact structure:
{
  "lab_date": "YYYY-MM-DD",
  "insights": [
    { "title": "Finding title", "why_it_matters": "Explanation", "severity": "low|moderate|high" }
  ],
  "recommendations": [
    { "action": "Specific action", "follow_up_labs": ["Lab1", "Lab2"] }
  ]
}`,
    
    dailyStructure: `Generate daily structure JSON:
{
  "wake": "HH:MM",
  "bed": "HH:MM",
  "meals": ["HH:MM", "HH:MM", "HH:MM", "HH:MM"],
  "workout": {
    "days": ["Mon", "Wed", "Fri"],
    "preferred_times": ["HH:MM"],
    "avoid_windows": [["start_HH:MM", "end_HH:MM"]]
  },
  "notes": ["Note about timing"]
}`,
    
    peptideRotation: `Generate peptide rotation JSON:
{
  "days": [
    {
      "day": "Mon",
      "am": [
        { "name": "Peptide name", "dose_mg": 1.5, "draw_ml": 0.90, "route": "SC", "site": "abdomen" }
      ],
      "pm": [
        { "name": "Peptide name", "dose_mg": 1.5, "draw_ml": 0.90, "route": "SC" }
      ]
    }
  ],
  "rotation_notes": ["Rotate sites", "Empty stomach AM"]
}`,
    
    mealStructure: `Generate meal structure JSON:
{
  "diet": "keto|carnivore|vegan|vegetarian|mediterranean",
  "prep": "minimal|moderate|extensive",
  "meals": [
    {
      "label": "Meal 1",
      "time": "HH:MM",
      "recipe": "Recipe name",
      "ingredients": [{"item": "ingredient", "qty": "amount"}],
      "prep_notes": "Quick prep instructions"
    }
  ],
  "snack_optional": {
    "time": "HH:MM",
    "ideas": ["Snack option 1", "Snack option 2"]
  }
}`,
    
    supplementSchedule: `Generate supplement schedule JSON:
{
  "items": [
    {
      "time": "AM (upon waking)",
      "name": "Supplement name",
      "dose": "X mg/g",
      "notes": "With/without food"
    }
  ]
}`,
    
    workoutPlan: `Generate workout plan JSON:
{
  "location": "Gym name or Home",
  "type": "Strength|Cardio|Mixed",
  "style": "bodybuilding|powerlifting|functional|hiit",
  "sessions_per_week": 3,
  "duration": "45-60 min",
  "days": [
    {
      "day": "Mon",
      "name": "Legs & Core",
      "time": "HH:MM",
      "exercises": [
        {"name": "Exercise", "sets": 3, "reps": "8-12", "rest": "90s"}
      ]
    }
  ]
}`,
    
    eveningRoutine: `Generate evening routine JSON:
{
  "red_glasses": "HH:MM (X hours before bed)",
  "screen_cutoff": "HH:MM (X hours before bed)",
  "supplements": [
    {"name": "Supplement", "dose": "X mg", "timing": "X min before bed"}
  ],
  "activities": [
    {"time": "HH:MM", "activity": "Activity description", "duration": "X min"}
  ],
  "prep_tomorrow": ["Task 1", "Task 2"]
}`,
    
    groceryList: `Generate grocery list JSON:
{
  "produce": ["Item 1", "Item 2"],
  "proteins": ["Item 1", "Item 2"],
  "dairy": ["Item 1", "Item 2"],
  "pantry": ["Item 1", "Item 2"],
  "frozen": ["Item 1", "Item 2"],
  "supplements": ["Item 1", "Item 2"]
}`,
    
    supplementGlossary: `Generate supplement glossary JSON:
{
  "Supplement Name": "Brief explanation of benefits and why included",
  "Another Supplement": "Brief explanation"
}`,
    
    weeklyAssessment: `Generate weekly assessment form JSON:
{
  "questions": [
    {
      "id": "q1",
      "category": "adherence|energy|mood|physical",
      "question": "Question text?",
      "type": "rating|yesno|text|multiselect",
      "options": ["Option 1", "Option 2"] // for multiselect only
    }
  ]
}`
};

// Schema definitions for validation
const SCHEMAS = {
    bloodworkInsights: {
        lab_date: 'string|null',
        insights: 'array',
        recommendations: 'array'
    },
    dailyStructure: {
        wake: 'string',
        bed: 'string',
        meals: 'array',
        workout: 'object',
        notes: 'array'
    },
    peptideRotation: {
        days: 'array',
        rotation_notes: 'array'
    },
    mealStructure: {
        diet: 'string',
        prep: 'string',
        meals: 'array',
        snack_optional: 'object'
    },
    supplementSchedule: {
        items: 'array'
    },
    workoutPlan: {
        location: 'string',
        type: 'string',
        style: 'string',
        sessions_per_week: 'number',
        duration: 'string',
        days: 'array'
    },
    eveningRoutine: {
        red_glasses: 'string',
        screen_cutoff: 'string',
        supplements: 'array',
        activities: 'array',
        prep_tomorrow: 'array'
    },
    groceryList: {
        produce: 'array',
        proteins: 'array',
        dairy: 'array',
        pantry: 'array',
        frozen: 'array',
        supplements: 'array'
    },
    supplementGlossary: 'object',
    weeklyAssessment: {
        questions: 'array'
    }
};

// Generate section with AI
async function generateSection(sectionName, context, currentData = {}) {
    // Skip AI if flag is set
    if (process.env.TT_SKIP_AI === 'true') {
        console.log(`Skipping AI for ${sectionName} due to TT_SKIP_AI flag`);
        return getDefaultSection(sectionName, context);
    }

    const prompt = SECTION_PROMPTS[sectionName];
    if (!prompt) {
        console.error(`No prompt defined for section: ${sectionName}`);
        return {};
    }

    const userPrompt = `
Context:
${JSON.stringify(context, null, 2)}

Current data (if any):
${JSON.stringify(currentData, null, 2)}

${prompt}

Remember: Return ONLY valid JSON, no explanations.`;

    try {
        const response = await anthropic.messages.create({
            model: 'claude-3-haiku-20240307',
            max_tokens: 2000,
            temperature: 0.7,
            system: SYSTEM_PREAMBLE,
            messages: [{ role: 'user', content: userPrompt }]
        });

        const content = response.content[0].text.trim();
        
        // Try to parse JSON
        try {
            const parsed = JSON.parse(content);
            
            // Validate against schema
            const schema = SCHEMAS[sectionName];
            if (schema && !validateSchema(parsed, schema)) {
                console.warn(`Schema validation failed for ${sectionName}, using default`);
                return getDefaultSection(sectionName, context);
            }
            
            return parsed;
        } catch (parseError) {
            console.error(`JSON parse error for ${sectionName}:`, parseError);
            console.error('Raw content:', content);
            return getDefaultSection(sectionName, context);
        }
    } catch (error) {
        console.error(`AI generation error for ${sectionName}:`, error);
        return getDefaultSection(sectionName, context);
    }
}

// Simple schema validator
function validateSchema(data, schema) {
    if (schema === 'object') return typeof data === 'object';
    if (schema === 'array') return Array.isArray(data);
    if (schema === 'string') return typeof data === 'string';
    if (schema === 'number') return typeof data === 'number';
    
    if (typeof schema === 'object' && !Array.isArray(schema)) {
        for (const key in schema) {
            if (schema[key].includes('|null') && data[key] === null) continue;
            if (schema[key].includes('|') && data[key] === undefined) continue;
            
            const baseType = schema[key].split('|')[0];
            if (!validateSchema(data[key], baseType)) return false;
        }
    }
    
    return true;
}

// Get default section data
function getDefaultSection(sectionName, context) {
    const defaults = {
        bloodworkInsights: { lab_date: null, insights: [], recommendations: [] },
        dailyStructure: {
            wake: context.intake?.wake_time || '06:30',
            bed: context.intake?.bed_time || '22:00',
            meals: ['08:00', '12:00', '16:00', '19:00'],
            workout: { days: ['Mon', 'Wed', 'Fri'], preferred_times: ['07:00'] },
            notes: ['AI skipped - using defaults']
        },
        peptideRotation: { days: [], rotation_notes: ['No peptides configured'] },
        mealStructure: {
            diet: context.intake?.dietary_preference || 'balanced',
            prep: context.intake?.meal_prep_preference || 'minimal',
            meals: [],
            snack_optional: { time: '15:00', ideas: [] }
        },
        supplementSchedule: { items: [] },
        workoutPlan: {
            location: context.intake?.workout_location || 'Home',
            type: 'Mixed',
            style: 'functional',
            sessions_per_week: 3,
            duration: '45 min',
            days: []
        },
        eveningRoutine: {
            red_glasses: '20:00',
            screen_cutoff: '21:00',
            supplements: [],
            activities: [],
            prep_tomorrow: []
        },
        groceryList: {
            produce: [],
            proteins: [],
            dairy: [],
            pantry: [],
            frozen: [],
            supplements: []
        },
        supplementGlossary: {},
        weeklyAssessment: { questions: [] }
    };
    
    return defaults[sectionName] || {};
}

// Main handler
exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return http.json(405, { error: 'Method not allowed' });
    }

    try {
        // Parse body and check skip flag
        const body = JSON.parse(event.body || "{}");
        const patient_id = body.patient_id;
        const week_number = body.week_number;
        
        // Check SKIP_AI from both env and request
        const SKIP_AI = 
            String(process.env.TT_SKIP_AI || "").toLowerCase() === "true" ||
            body.skip_ai === true;
        
        if (!patient_id || !week_number) {
            return http.json(400, { error: 'Missing patient_id or week_number' });
        }

        // 1. Fetch patient with maybeSingle()
        const { data: patient, error: patientErr } = await supabase
            .from("master_patients")
            .select("id, first_name, last_name, email")
            .eq("id", patient_id)
            .maybeSingle();

        if (patientErr) {
            console.error("patientErr", patientErr);
            return http.json(500, { error: "Patient lookup failed" });
        }
        if (!patient) {
            return http.json(404, { error: "Patient not found" });
        }
        
        const fullName = [patient.first_name, patient.last_name]
            .filter(Boolean)
            .join(" ")
            .trim();

        // 2. Fetch latest intake with maybeSingle()
        const { data: intake, error: intakeErr } = await supabase
            .from("tt_intakes")
            .select(
                "id, patient_id, form_data, wake_time, bed_time, work_schedule, workout_location, meal_prep_preference, dietary_preference, height, weight, primary_goals, created_at"
            )
            .eq("patient_id", patient_id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (intakeErr) {
            console.error("intakeErr", intakeErr);
            return http.json(500, { error: "Intake lookup failed" });
        }
        if (!intake) {
            return http.json(404, { error: "No intake found for patient" });
        }

        // 3. Short-circuit if SKIP_AI
        if (SKIP_AI) {
            console.log("SKIP_AI is true, creating stub plan");
            
            // Minimal deterministic plan stub
            const stubPlan = {
                lab_date: null,
                bloodwork_insights: { findings: [], recommendations: [] },
                daily_structure: {
                    wake_time: intake.wake_time || "06:30",
                    bed_time: intake.bed_time || "22:00",
                    meals: ["08:00", "12:00", "16:00", "19:00"],
                    notes: "AI skipped; stub for pipeline verification."
                },
                peptide_rotation: {},
                meal_structure: {
                    prep_level: intake.meal_prep_preference || "minimal",
                    diet: intake.dietary_preference || "keto",
                    meals: []
                },
                supplement_schedule: [],
                workout_plan: { location: intake.workout_location || "Home", days: [] },
                evening_routine: {},
                grocery_list: {},
                supplement_glossary: {},
                weekly_assessment_form: {},
                html_render: null
            };

            const insert = {
                patient_id: patient_id,
                week_number,
                ...stubPlan,
                created_by: "system",
                is_current: true,
                version: 1
            };

            const { data: created, error: insErr } = await supabase
                .from("tt_structured_plans")
                .insert(insert)
                .select("id")
                .maybeSingle();

            if (insErr) {
                console.error("insertErr", insErr);
                return http.json(500, { error: "Failed to insert stub plan" });
            }

            const preview_url = `${process.env.URL || "https://bewelllifestylecenters.com"}/.netlify/functions/tt-render-week?plan_id=${created.id}`;
            
            return http.json(200, {
                status: "ok",
                plan_id: created.id,
                preview_url,
                skipped_ai: true,
                patient_name: fullName
            });
        }

        // 4. Continue with full AI generation if not skipped
        // Fetch additional data (bloodwork, previous plans, etc.)
        const { data: bloodwork } = await supabase
            .from('biosync_blood_work')
            .select('*')
            .eq('patient_id', patient_id)
            .order('test_date', { ascending: false })
            .limit(1)
            .maybeSingle();

        const { data: previousPlan } = await supabase
            .from('tt_structured_plans')
            .select('*')
            .eq('patient_id', patient_id)
            .eq('week_number', week_number - 1)
            .eq('is_current', true)
            .maybeSingle();

        const { data: latestCheckin } = await supabase
            .from('tt_checkins')
            .select('*')
            .eq('patient_id', patient_id)
            .eq('week_number', week_number - 1)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        // Build context object
        const context = {
            patient: {
                name: fullName,
                age: patient.date_of_birth ? 
                    new Date().getFullYear() - new Date(patient.date_of_birth).getFullYear() : null,
                goals: intake.primary_goals || []
            },
            intake: {
                wake_time: intake.wake_time,
                bed_time: intake.bed_time,
                work_schedule: intake.work_schedule,
                workout_location: intake.workout_location,
                meal_prep_preference: intake.meal_prep_preference,
                dietary_preference: intake.dietary_preference,
                height: intake.height,
                weight: intake.weight
            },
            week_number,
            bloodwork: bloodwork || null,
            previous_plan: previousPlan || null,
            latest_checkin: latestCheckin || null
        };

        console.log('Generating week plan with context:', JSON.stringify(context, null, 2));

        // Generate all sections
        const planData = {
            patient_id,
            week_number,
            lab_date: bloodwork?.test_date || null,
            created_by: 'system',
            version: 1,
            is_current: true
        };

        // Generate each section
        const sections = [
            'bloodworkInsights',
            'dailyStructure',
            'peptideRotation',
            'mealStructure',
            'supplementSchedule',
            'workoutPlan',
            'eveningRoutine',
            'groceryList',
            'supplementGlossary',
            'weeklyAssessment'
        ];

        for (const section of sections) {
            console.log(`Generating section: ${section}`);
            const sectionData = await generateSection(section, context, previousPlan?.[section]);
            
            // Convert camelCase to snake_case for database
            const dbFieldName = section.replace(/([A-Z])/g, '_$1').toLowerCase();
            planData[dbFieldName] = sectionData;
        }

        // Save to database
        const { data: savedPlan, error: saveError } = await supabase
            .from('tt_structured_plans')
            .insert(planData)
            .select('id')
            .single();

        if (saveError) {
            throw new Error(`Failed to save plan: ${saveError.message}`);
        }

        console.log(`Week plan generated successfully: ${savedPlan.id}`);

        // Generate preview URL
        const baseUrl = process.env.URL || 'https://bewelllifestylecenters.com';
        const previewUrl = `${baseUrl}/.netlify/functions/tt-render-week?plan_id=${savedPlan.id}`;

        return http.json(200, {
            status: 'ok',
            plan_id: savedPlan.id,
            preview_url: previewUrl,
            patient_name: fullName,
            week_number
        });

    } catch (error) {
        console.error('Error generating week plan:', error);
        return http.json(500, {
            error: error.message || 'Failed to generate week plan'
        });
    }
};