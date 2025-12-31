// Be Well BioSync - Update Recommendations Based on New Data
// This function updates patient recommendations when new diagnostic data is available

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Claude API configuration
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';

// CORS headers
const headers = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

exports.handler = async (event, context) => {
    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { patient_id, trigger_type } = JSON.parse(event.body);

        if (!patient_id) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing patient_id' })
            };
        }

        // Get patient data
        const { data: patient, error: patientError } = await supabase
            .from('biosync_patients')
            .select('*')
            .eq('patient_id', patient_id)
            .single();

        if (patientError || !patient) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Patient not found' })
            };
        }

        // Get all patient's intake forms
        const { data: intakeForms } = await supabase
            .from('biosync_intake_forms')
            .select('*')
            .eq('patient_id', patient_id)
            .order('submitted_at', { ascending: false });

        // Get all blood work
        const { data: bloodWork } = await supabase
            .from('biosync_blood_work')
            .select('*')
            .eq('patient_id', patient_id)
            .order('test_date', { ascending: false });

        // Get existing treatment plans
        const { data: existingPlans } = await supabase
            .from('biosync_treatment_plans')
            .select('*')
            .eq('patient_id', patient_id)
            .order('created_at', { ascending: false });

        // Get initial BioSync submission from main database
        const { data: bioSyncSubmissions } = await supabase
            .from('biosync_submissions')
            .select('*')
            .eq('email', patient.email)
            .order('submitted_at', { ascending: false });

        // Generate updated recommendations
        const updatedAnalysis = await generateUpdatedRecommendations({
            patient,
            intakeForms,
            bloodWork,
            existingPlans,
            bioSyncSubmissions,
            triggerType: trigger_type || 'manual_update'
        });

        // Create new treatment plan with updated recommendations
        const newPlan = {
            patient_id: patient_id,
            plan_name: `Updated Recommendations - ${new Date().toLocaleDateString()}`,
            plan_type: 'updated_recommendations',
            start_date: new Date().toISOString().split('T')[0],
            plan_details: updatedAnalysis.recommendations,
            status: 'draft',
            created_by: 'AI System',
            previous_plan_id: existingPlans?.[0]?.id || null,
            update_reason: updatedAnalysis.update_reason,
            key_changes: updatedAnalysis.key_changes
        };

        const { data: newPlanData, error: planError } = await supabase
            .from('biosync_treatment_plans')
            .insert([newPlan])
            .select()
            .single();

        if (planError) {
            console.error('Error creating updated plan:', planError);
        }

        // Log activity
        await supabase
            .from('biosync_activity_log')
            .insert([{
                patient_id: patient_id,
                action: 'recommendations_updated',
                details: {
                    trigger: trigger_type || 'manual_update',
                    plan_id: newPlanData?.id,
                    changes_made: updatedAnalysis.key_changes
                },
                performed_by: 'AI System'
            }]);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                plan_id: newPlanData?.id,
                analysis: updatedAnalysis.summary,
                key_changes: updatedAnalysis.key_changes,
                recommendations: updatedAnalysis.recommendations
            })
        };

    } catch (error) {
        console.error('Error updating recommendations:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Internal server error', 
                message: error.message 
            })
        };
    }
};

async function generateUpdatedRecommendations(data) {
    const { patient, intakeForms, bloodWork, existingPlans, bioSyncSubmissions } = data;
    
    // Get the most recent data
    const latestIntake = intakeForms?.[0];
    const latestBloodWork = bloodWork?.[0];
    const latestPlan = existingPlans?.[0];
    const initialSubmission = bioSyncSubmissions?.[0];

    // Build comprehensive patient profile
    const prompt = `You are a healthcare AI assistant for Be Well LifeStyle Centers. A patient's health data has been updated, and you need to revise their recommendations based on all available information.

PATIENT PROFILE:
- Name: ${patient.first_name} ${patient.last_name}
- Age: ${calculateAge(patient.date_of_birth)}
- Initial Goals: ${patient.primary_goals?.join(', ') || 'Not specified'}
- Medical Conditions: ${patient.medical_conditions?.join(', ') || 'None reported'}

INITIAL BIOSYNC SUBMISSION (${initialSubmission?.submitted_at ? new Date(initialSubmission.submitted_at).toLocaleDateString() : 'N/A'}):
${initialSubmission ? formatInitialSubmission(initialSubmission.form_data) : 'No initial submission found'}

PREVIOUS RECOMMENDATIONS:
${latestPlan ? formatPreviousRecommendations(latestPlan.plan_details) : 'No previous recommendations'}

NEW DATA AVAILABLE:
${latestBloodWork ? `
LATEST BLOOD WORK (${new Date(latestBloodWork.test_date).toLocaleDateString()}):
${formatBloodWorkResults(latestBloodWork.results)}
Abnormal Results: ${findAbnormalResults(latestBloodWork.results).map(r => `${r.test}: ${r.value} ${r.unit} (${r.flag})`).join(', ') || 'None'}
` : 'No blood work available'}

${latestIntake && latestIntake.submitted_at > (latestPlan?.created_at || '2000-01-01') ? `
UPDATED PATIENT INFORMATION:
${JSON.stringify(latestIntake.form_data, null, 2)}
` : ''}

Be Well Services Available:
- Chiropractic Care & Dry Needling
- Massage Therapy & Cupping
- IV Therapy (NAD+, Myers Cocktail, Vitamin C, Glutathione)
- Vitamin Injections (B12, B Complex, Vitamin D, CoQ10)
- Peptide Therapy (BPC-157, TB-500, Ipamorelin, Sermorelin)
- Hormone Optimization
- Nutritional Counseling
- Colon Hydrotherapy
- BioSync Consultation
- Total Transformation Program (12-week comprehensive)

Please provide UPDATED recommendations based on ALL available data. Compare with previous recommendations and highlight what has changed and why.

Format your response as JSON:
{
    "summary": "Brief summary of key findings and changes",
    "update_reason": "Why recommendations are being updated",
    "key_changes": ["Change 1", "Change 2", "Change 3"],
    "recommendations": {
        "immediate": ["Updated recommendation 1", "Updated recommendation 2"],
        "shortTerm": ["Updated recommendation 3", "Updated recommendation 4"],
        "longTerm": ["Updated recommendation 5"],
        "lifestyle": ["Updated lifestyle recommendation 1", "Updated lifestyle recommendation 2"],
        "supplements": ["Updated supplement 1", "Updated supplement 2"],
        "services": {
            "maintain": ["Service to continue"],
            "add": ["New service to add"],
            "modify": ["Service to modify"],
            "discontinue": ["Service to stop"]
        }
    },
    "followUp": "Updated follow-up timeline",
    "notes": "Any additional clinical notes or observations"
}`;

    try {
        const response = await fetch(ANTHROPIC_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-haiku-20240307',
                max_tokens: 1500,
                temperature: 0.3,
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
        const content = data.content[0].text;
        
        // Parse JSON response
        const analysis = JSON.parse(content);
        
        return analysis;
    } catch (error) {
        console.error('Error calling Claude API:', error);
        // Return a fallback analysis
        return {
            summary: "Updated recommendations pending provider review.",
            update_reason: "New diagnostic data available",
            key_changes: ["Blood work results require provider review"],
            recommendations: {
                immediate: ["Schedule follow-up consultation"],
                shortTerm: ["Continue current plan pending review"],
                longTerm: ["To be determined after consultation"],
                lifestyle: ["Maintain current lifestyle modifications"],
                supplements: ["Continue current supplements"],
                services: {
                    maintain: ["All current services"],
                    add: [],
                    modify: [],
                    discontinue: []
                }
            },
            followUp: "Within 1 week",
            notes: "Automated analysis unavailable - provider review required"
        };
    }
}

function formatInitialSubmission(formData) {
    if (!formData) return 'No data';
    
    // Extract key information from initial form
    const key_fields = [
        'health_goals', 'current_symptoms', 'medical_history', 
        'medications', 'sleep_quality', 'stress_level', 
        'exercise_frequency', 'diet_description'
    ];
    
    let formatted = '';
    key_fields.forEach(field => {
        if (formData[field]) {
            formatted += `${field.replace(/_/g, ' ').toUpperCase()}: ${formData[field]}\n`;
        }
    });
    
    return formatted || 'No relevant data found';
}

function formatPreviousRecommendations(recommendations) {
    if (!recommendations) return 'None';
    
    let formatted = '';
    if (recommendations.immediate) {
        formatted += `IMMEDIATE: ${recommendations.immediate.join(', ')}\n`;
    }
    if (recommendations.shortTerm) {
        formatted += `SHORT-TERM: ${recommendations.shortTerm.join(', ')}\n`;
    }
    if (recommendations.lifestyle) {
        formatted += `LIFESTYLE: ${recommendations.lifestyle.join(', ')}\n`;
    }
    
    return formatted;
}

function formatBloodWorkResults(results) {
    if (!results) return 'No results available';
    
    let formatted = '';
    Object.entries(results).forEach(([category, tests]) => {
        formatted += `\n${category}:\n`;
        Object.entries(tests).forEach(([testName, result]) => {
            formatted += `  - ${testName}: ${result.value} ${result.unit || ''} [${result.range || 'N/A'}] ${result.flag ? `(${result.flag})` : ''}\n`;
        });
    });
    
    return formatted;
}

function findAbnormalResults(results) {
    const abnormal = [];
    
    Object.entries(results || {}).forEach(([category, tests]) => {
        Object.entries(tests).forEach(([testName, result]) => {
            if (result.flag && result.flag !== 'normal' && result.flag !== 'unknown') {
                abnormal.push({
                    category,
                    test: testName,
                    value: result.value,
                    unit: result.unit,
                    flag: result.flag,
                    range: result.range
                });
            }
        });
    });
    
    return abnormal;
}

function calculateAge(dateOfBirth) {
    if (!dateOfBirth) return 'Unknown';
    
    const birth = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    
    return age;
}