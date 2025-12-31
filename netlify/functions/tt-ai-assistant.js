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
            body: JSON.stringify({ success: false, error: 'Method not allowed' })
        };
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

    if (!supabaseUrl || !supabaseServiceKey || !anthropicApiKey) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ success: false, error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        const { message, intakeId, patientId, reportData } = JSON.parse(event.body);
        
        if (!message || !intakeId || !patientId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Missing required data' 
                })
            };
        }

        // Fetch uploaded documents to provide context
        let documentsContext = '';
        const { data: documents } = await supabase
            .from('tt_documents')
            .select('*')
            .eq('patient_id', patientId)
            .eq('is_active', true);
        
        if (documents && documents.length > 0) {
            documentsContext = '\n\nUploaded documents for this patient:\n';
            documents.forEach(doc => {
                documentsContext += `- ${doc.file_name} (${doc.upload_type || 'General'})\n`;
            });
        }

        // Create AI prompt with context
        const aiPrompt = `You are an AI assistant helping analyze and update a Total Transformation health report. 

Current Report Data:
Patient: ${reportData.form_data.first_name} ${reportData.form_data.last_name}
Age: ${reportData.form_data.age || 'Not specified'}
Goals: ${reportData.form_data.goals || 'General health improvement'}
Medical Conditions: ${reportData.form_data.medical_conditions || 'None reported'}
Medications: ${reportData.form_data.medications || 'None'}
${documentsContext}

Current AI Analysis exists: ${reportData.form_data._ai_analysis ? 'Yes' : 'No'}

User Question: ${message}

IMPORTANT: If the user provides specific lab values (e.g., "testosterone is 280"), provide detailed analysis of those values including:
- Whether the value is high, low, or normal
- Clinical significance
- Specific treatment recommendations
- Which Be Well services would help
- Follow-up testing needed

If they ask to update the report with findings, create a properly formatted section they can add.

Format your response in HTML with proper structure. Be specific and actionable based on any lab values provided.`;

        const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': anthropicApiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                model: 'claude-3-haiku-20240307',
                max_tokens: 2000,
                messages: [{
                    role: 'user',
                    content: aiPrompt
                }]
            })
        });

        if (!anthropicResponse.ok) {
            const errorText = await anthropicResponse.text();
            console.error('Anthropic API error:', errorText);
            throw new Error(`AI API error: ${anthropicResponse.status}`);
        }

        const aiResult = await anthropicResponse.json();
        const aiResponse = aiResult.content[0].text;

        // Check if user wants to update the report
        const updateKeywords = ['update', 'add', 'modify', 'change', 'include', 'insert'];
        const shouldUpdate = updateKeywords.some(keyword => 
            message.toLowerCase().includes(keyword) && 
            message.toLowerCase().includes('report')
        );

        let reportUpdated = false;

        if (shouldUpdate && reportData.form_data._ai_analysis) {
            // Append the AI suggestions to the existing analysis
            const timestamp = new Date().toLocaleString();
            const updatedAnalysis = reportData.form_data._ai_analysis + 
                `\n\n<div style="border-top: 2px solid #667eea; margin-top: 2rem; padding-top: 1rem;">
                <h3>AI Assistant Update - ${timestamp}</h3>
                <p><strong>Request:</strong> ${message}</p>
                ${aiResponse}
                </div>`;

            // Update the report in database
            const { error: updateError } = await supabase
                .from('tt_intakes')
                .update({ 
                    form_data: {
                        ...reportData.form_data,
                        _ai_analysis: updatedAnalysis,
                        _ai_last_updated: new Date().toISOString()
                    }
                })
                .eq('id', intakeId);

            if (!updateError) {
                reportUpdated = true;
            }
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true,
                response: aiResponse,
                reportUpdated: reportUpdated
            })
        };

    } catch (error) {
        console.error('AI Assistant error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false,
                error: error.message || 'Failed to process AI request' 
            })
        };
    }
};