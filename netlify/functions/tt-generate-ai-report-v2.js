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

        // Fetch uploaded documents
        const { data: documents, error: docError } = await supabase
            .from('tt_documents')
            .select('*')
            .eq('patient_id', patientId)
            .eq('is_active', true)
            .order('uploaded_at', { ascending: false });

        // Build the messages array for Claude
        const messages = [];
        
        // Main text prompt
        let mainPrompt = `You are a health optimization specialist creating a comprehensive assessment for the Total Transformation program.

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
Motivation: ${formData.motivation || 'N/A'}/10`;

        // Check if we have documents to analyze
        let hasDocuments = false;
        const documentPromises = [];
        
        if (!docError && documents && documents.length > 0) {
            hasDocuments = true;
            mainPrompt += '\n\nI will also provide you with uploaded medical documents to analyze.';
            
            // Fetch each document for Claude
            for (const doc of documents) {
                if (doc.file_url && doc.upload_type === 'blood_work') {
                    try {
                        // Fetch the document
                        const response = await fetch(doc.file_url);
                        const arrayBuffer = await response.arrayBuffer();
                        const base64 = Buffer.from(arrayBuffer).toString('base64');
                        
                        // Add as image message for Claude
                        documentPromises.push({
                            type: 'image',
                            source: {
                                type: 'base64',
                                media_type: doc.file_type || 'application/pdf',
                                data: base64
                            }
                        });
                        
                        console.log(`Added document: ${doc.file_name} (${doc.file_type})`);
                    } catch (error) {
                        console.error(`Failed to fetch document ${doc.file_name}:`, error);
                    }
                }
            }
        }

        mainPrompt += `

Create a comprehensive health assessment that includes:
1. Current Health Status Summary
2. Key Areas of Focus
3. Recommended Be Well Services (from: Chiropractic, Massage Therapy, Physical Therapy, Nutrition Counseling, Weight Management, Hormone Optimization, Peptide Therapy, IV Therapy, Red Light Therapy)
4. 12-Week Transformation Milestones
5. Lifestyle Recommendations
${hasDocuments ? '6. Blood Work Analysis (based on the uploaded lab results - provide specific observations about the actual values you can see)' : ''}

Format as clean HTML with headers and sections.`;

        // Build the message content array
        const messageContent = [
            {
                type: 'text',
                text: mainPrompt
            }
        ];

        // Add documents if we have them
        if (documentPromises.length > 0) {
            messageContent.push(...documentPromises);
        }

        // Call Claude API with multimodal content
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
                    content: messageContent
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
            _ai_generated_at: new Date().toISOString(),
            _ai_included_documents: documents ? documents.map(d => d.file_name) : []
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
                analysis: aiAnalysis,
                documentsAnalyzed: documentPromises.length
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