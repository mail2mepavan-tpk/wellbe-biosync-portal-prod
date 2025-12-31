const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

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

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

    if (!supabaseUrl || !supabaseServiceKey || !anthropicApiKey) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    });

    try {
        const { intakeId, patientId, formData } = JSON.parse(event.body);
        
        console.log('Generating AI report for intake:', intakeId);

        if (!intakeId || !patientId || !formData) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Fetch any uploaded documents for this patient
        let documentsInfo = '';
        let hasBloodWork = false;
        try {
            const { data: documents, error: docError } = await supabase
                .from('tt_documents')
                .select('*')
                .eq('patient_id', patientId)
                .eq('is_active', true)
                .order('uploaded_at', { ascending: false });
            
            if (!docError && documents && documents.length > 0) {
                documentsInfo = '\n\nUploaded Documents (Note: Document content not yet extracted - practitioner should review actual files):\n';
                documents.forEach(doc => {
                    documentsInfo += `- ${doc.file_name} (${doc.upload_type || 'General'}, uploaded ${new Date(doc.uploaded_at).toLocaleDateString()})`;
                    if (doc.description) {
                        documentsInfo += ` - Notes: ${doc.description}`;
                    }
                    documentsInfo += '\n';
                    
                    if (doc.upload_type === 'blood_work') {
                        hasBloodWork = true;
                    }
                });
                
                if (hasBloodWork) {
                    documentsInfo += '\n**IMPORTANT**: Blood work documents have been uploaded but the actual lab values are not yet extracted. Please ask the practitioner to manually review the uploaded blood work and enter key values (CBC, metabolic panel, hormones, etc.) in the practitioner notes for comprehensive analysis.\n';
                }
            }
        } catch (error) {
            console.log('Could not fetch documents:', error);
        }

        // Generate AI analysis using Claude
        const aiPrompt = `You are a health optimization specialist creating a comprehensive assessment for the Total Transformation program.

Patient Information:
- Name: ${formData.first_name} ${formData.last_name}
- Age: ${formData.dob ? new Date().getFullYear() - new Date(formData.dob).getFullYear() : 'Unknown'}
- Location: ${formData.preferred_location}

Health Metrics:
- Height: ${formData.height_inches || 'N/A'} inches
- Weight: ${formData.weight_lbs || 'N/A'} lbs
- Body Fat: ${formData.body_fat_percentage || 'N/A'}%
- Muscle Mass: ${formData.muscle_mass_lbs || 'N/A'} lbs
- Visceral Fat: ${formData.visceral_fat_level || 'N/A'}
- Metabolic Age: ${formData.metabolic_age || 'N/A'}

Medical History:
- Conditions: ${formData.medical_conditions || 'None reported'}
- Medications: ${formData.medications || 'None'}
- Supplements: ${formData.supplements || 'None'}
- Allergies: ${formData.allergies || 'None'}

Goals: ${formData.goals || 'General health improvement'}
Activity Level: ${formData.activity_level || 'Not specified'}
Motivation: ${formData.motivation || 'N/A'}/10${documentsInfo}

Create a comprehensive health assessment that includes:
1. Current Health Status Summary
2. Key Areas of Focus
3. Recommended Be Well Services (from: Chiropractic, Massage Therapy, Physical Therapy, Nutrition Counseling, Weight Management, Hormone Optimization, Peptide Therapy, IV Therapy, Red Light Therapy)
4. 12-Week Transformation Milestones
5. Lifestyle Recommendations
6. Document Review Section (if documents were uploaded)

${hasBloodWork ? `
IMPORTANT: Blood work has been uploaded but the actual lab values are not available in this system. In your report, include a section titled "Blood Work Review Required" that states:
- Blood work documents have been uploaded and need manual review
- Recommend the practitioner review the uploaded lab results and enter key findings
- Suggest specific lab values to look for based on the patient's goals and conditions
- Provide general recommendations for common lab abnormalities that might be found
` : ''}

Format as clean HTML with headers and sections. If documents are mentioned, always clarify that manual review is needed.`;

        const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': anthropicApiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-haiku-20240307',
                max_tokens: 4000,
                messages: [{
                    role: 'user',
                    content: aiPrompt
                }]
            })
        });

        if (!anthropicResponse.ok) {
            const errorText = await anthropicResponse.text();
            console.error('Claude API error:', errorText);
            throw new Error('AI generation failed');
        }

        const aiResult = await anthropicResponse.json();
        const aiAnalysis = aiResult.content[0].text;

        // Get current intake to preserve existing data
        const { data: currentIntake, error: fetchError } = await supabase
            .from('tt_intakes')
            .select('*')
            .eq('id', intakeId)
            .single();

        if (fetchError) {
            console.error('Error fetching intake:', fetchError);
            throw new Error('Failed to fetch current intake data');
        }

        // Update the intake by storing AI analysis in form_data
        const updatedFormData = {
            ...currentIntake.form_data,
            _ai_analysis: aiAnalysis,
            _ai_generated_at: new Date().toISOString()
        };

        const { error: updateError } = await supabase
            .from('tt_intakes')
            .update({ 
                form_data: updatedFormData
            })
            .eq('id', intakeId);

        if (updateError) throw updateError;

        return {
            statusCode: 200,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                success: true, 
                message: 'AI analysis generated successfully',
                analysis: aiAnalysis
            })
        };

    } catch (error) {
        console.error('Error:', error);
        return {
            statusCode: 500,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};