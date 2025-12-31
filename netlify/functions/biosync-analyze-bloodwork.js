// Be Well BioSync Blood Work AI Analysis
// Analyzes blood work results and generates personalized treatment recommendations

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
        const { patient_id, blood_work_id } = JSON.parse(event.body);

        if (!patient_id || !blood_work_id) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing patient_id or blood_work_id' })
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

        // Get blood work data
        const { data: bloodWork, error: bloodWorkError } = await supabase
            .from('biosync_blood_work')
            .select('*')
            .eq('id', blood_work_id)
            .single();

        if (bloodWorkError || !bloodWork) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Blood work not found' })
            };
        }

        // Get patient's intake forms and goals
        const { data: intakeForms } = await supabase
            .from('biosync_intake_forms')
            .select('*')
            .eq('patient_id', patient_id)
            .order('submitted_at', { ascending: false })
            .limit(1);

        // Generate AI analysis
        const analysis = await generateBloodWorkAnalysis(patient, bloodWork, intakeForms?.[0]);

        // Update blood work with AI analysis
        const { error: updateError } = await supabase
            .from('biosync_blood_work')
            .update({ 
                ai_analysis: analysis.summary,
                reviewed_at: new Date().toISOString(),
                reviewed_by: 'AI System'
            })
            .eq('id', blood_work_id);

        if (updateError) {
            console.error('Error updating blood work:', updateError);
        }

        // Create treatment plan based on analysis
        const treatmentPlan = {
            patient_id: patient_id,
            plan_name: `Blood Work Analysis - ${new Date().toLocaleDateString()}`,
            plan_type: 'blood_work_based',
            start_date: new Date().toISOString().split('T')[0],
            plan_details: analysis.recommendations,
            status: 'draft',
            created_by: 'AI System'
        };

        const { data: newPlan, error: planError } = await supabase
            .from('biosync_treatment_plans')
            .insert([treatmentPlan])
            .select()
            .single();

        if (planError) {
            console.error('Error creating treatment plan:', planError);
        }

        // Trigger recommendation update to incorporate all patient data
        try {
            const updateResponse = await fetch(`${process.env.URL}/.netlify/functions/biosync-update-recommendations`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    patient_id: patient_id,
                    trigger_type: 'new_blood_work'
                })
            });

            if (updateResponse.ok) {
                const updateData = await updateResponse.json();
                console.log('Recommendations updated:', updateData);
            }
        } catch (updateError) {
            console.error('Error updating recommendations:', updateError);
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                analysis: analysis.summary,
                treatment_plan_id: newPlan?.id,
                recommendations: analysis.recommendations
            })
        };

    } catch (error) {
        console.error('Error analyzing blood work:', error);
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

async function generateBloodWorkAnalysis(patient, bloodWork, intakeForm) {
    const abnormalResults = findAbnormalResults(bloodWork.results);
    const patientGoals = patient.primary_goals || intakeForm?.form_data?.goals || [];
    const medicalConditions = patient.medical_conditions || intakeForm?.form_data?.medical_conditions || [];
    
    const prompt = `You are a healthcare AI assistant for Be Well LifeStyle Centers. Analyze the following blood work results and provide personalized recommendations based on our services.

Patient Information:
- Name: ${patient.first_name} ${patient.last_name}
- Age: ${calculateAge(patient.date_of_birth)}
- Primary Goals: ${patientGoals.join(', ') || 'Not specified'}
- Medical Conditions: ${medicalConditions.join(', ') || 'None reported'}
- Motivation Level: ${patient.motivation_level || intakeForm?.form_data?.motivation_level || 'Not specified'}/10

Blood Work Results (${bloodWork.test_date}):
${formatBloodWorkResults(bloodWork.results)}

Abnormal Results:
${abnormalResults.length > 0 ? abnormalResults.map(r => `- ${r.test}: ${r.value} ${r.unit} (${r.flag}) [Normal: ${r.range}]`).join('\n') : 'All results within normal range'}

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

Please provide:
1. A brief summary of the blood work findings (2-3 sentences)
2. Specific Be Well services recommendations based on the results
3. Lifestyle recommendations
4. Suggested follow-up timeline

Format your response as JSON with the following structure:
{
    "summary": "Brief summary of findings",
    "recommendations": {
        "immediate": ["Service 1", "Service 2"],
        "shortTerm": ["Service 3", "Service 4"],
        "longTerm": ["Service 5"],
        "lifestyle": ["Recommendation 1", "Recommendation 2"],
        "supplements": ["Supplement 1", "Supplement 2"]
    },
    "followUp": "Suggested timeline for re-testing"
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
                max_tokens: 1000,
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
            summary: "Blood work analysis pending. Please consult with a Be Well provider for personalized recommendations.",
            recommendations: {
                immediate: ["BioSync Consultation"],
                shortTerm: ["Follow-up blood work in 3 months"],
                longTerm: ["Consider Total Transformation Program"],
                lifestyle: ["Maintain balanced diet", "Regular exercise", "Adequate sleep"],
                supplements: ["Consult with provider for personalized recommendations"]
            },
            followUp: "3-6 months"
        };
    }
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