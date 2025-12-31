const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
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
        console.error('Missing required environment variables');
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        const { intakeId, patientId, formData } = JSON.parse(event.body);
        
        console.log('=== TT AI Report Generation v6 ===');
        console.log('Intake ID:', intakeId);
        console.log('Patient ID:', patientId);

        if (!intakeId || !patientId || !formData) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Missing required data' 
                })
            };
        }

        // Fetch uploaded documents
        console.log('Fetching documents for patient:', patientId);
        const { data: documents, error: docError } = await supabase
            .from('tt_documents')
            .select('*')
            .eq('patient_id', patientId)
            .eq('is_active', true)
            .order('uploaded_at', { ascending: false });
            
        if (docError) {
            console.error('Error fetching documents:', docError);
        } else {
            console.log(`Found ${documents?.length || 0} documents`);
            if (documents && documents.length > 0) {
                documents.forEach(doc => {
                    console.log(`- ${doc.file_name} (${doc.upload_type}) - URL: ${doc.file_url}`);
                });
            }
        }

        // Build the AI prompt
        const messageContent = [];
        
        // Main prompt with patient info
        const patientAge = formData.dateOfBirth ? calculateAge(formData.dateOfBirth) : 
                          formData.age || 'Not specified';
        
        const mainPrompt = `You are a health optimization specialist creating a comprehensive assessment for the Total Transformation program.

PATIENT INFORMATION:
Name: ${formData.first_name} ${formData.last_name}
Age: ${patientAge}
Sex: ${formData.gender_at_birth || formData.sex || 'Not specified'}
Phone: ${formData.phone || 'Not provided'}
Email: ${formData.email || 'Not provided'}
Location: ${formData.preferred_location || 'Not specified'}

HEALTH METRICS:
Weight: ${formData.weight || 'Not specified'} lbs
Height: ${formData.height || 'Not specified'} inches
Body Fat %: ${formData.body_fat_percentage || 'Not specified'}
Muscle Mass: ${formData.muscle_mass || 'Not specified'} lbs
Visceral Fat Level: ${formData.visceral_fat_level || 'Not specified'}
Metabolic Age: ${formData.metabolic_age || 'Not specified'}

MEDICAL INFORMATION:
Current Medications: ${formData.medications || formData.current_medications || 'None reported'}
Supplements: ${formData.supplements || formData.current_supplements || 'None reported'}
Medical Conditions: ${formData.medical_conditions || formData.health_conditions || 'None reported'}
Allergies: ${formData.allergies || 'None reported'}

GOALS & LIFESTYLE:
Primary Goals: ${formData.overall_goals || formData.primary_goals || formData.primary_reason || 'General health improvement'}
Activity Level: ${formData.activity_level || formData.exercise_frequency || 'Not specified'}
Motivation Level: ${formData.motivation_level || 'Not specified'}/10

Please create a comprehensive health assessment including:
1. Current Health Status Summary
2. Primary Health Optimization Opportunities
3. Recommended Be Well Services
4. 12-Week Transformation Milestones
5. Lifestyle Recommendations`;

        messageContent.push({
            type: 'text',
            text: mainPrompt
        });

        // Process documents if available
        let documentsAnalyzed = 0;
        let hasBloodWork = false;
        
        if (!docError && documents && documents.length > 0) {
            console.log('\n=== Starting Document Processing ===');
            
            // Add document analysis header
            messageContent.push({
                type: 'text',
                text: '\n\n=== MEDICAL DOCUMENTS PROVIDED FOR ANALYSIS ===\nThe following medical documents have been uploaded. Please analyze them carefully and include specific findings in your assessment.\n'
            });
            
            // Process each document
            for (const doc of documents) {
                if (!doc.file_url) {
                    console.log(`Skipping document without URL: ${doc.file_name}`);
                    continue;
                }
                
                try {
                    console.log(`\nProcessing: ${doc.file_name}`);
                    console.log(`URL: ${doc.file_url}`);
                    
                    // Use fetch to download directly from the public URL
                    const response = await fetch(doc.file_url);
                    
                    if (!response.ok) {
                        console.error(`HTTP error downloading ${doc.file_name}: ${response.status} ${response.statusText}`);
                        continue;
                    }
                    
                    const contentType = response.headers.get('content-type');
                    console.log(`Content-Type: ${contentType}`);
                    
                    // Get the file as a buffer
                    const buffer = await response.buffer();
                    console.log(`Downloaded ${buffer.length} bytes`);
                    
                    // Convert to base64
                    const base64 = buffer.toString('base64');
                    console.log(`Base64 length: ${base64.length}`);
                    
                    // Determine media type for Claude
                    let mediaType = 'application/pdf';
                    if (contentType) {
                        if (contentType.includes('image/jpeg')) mediaType = 'image/jpeg';
                        else if (contentType.includes('image/png')) mediaType = 'image/png';
                        else if (contentType.includes('application/pdf')) mediaType = 'application/pdf';
                    }
                    
                    // Add document context
                    messageContent.push({
                        type: 'text',
                        text: `\n--- DOCUMENT ${documentsAnalyzed + 1}: ${doc.file_name} ---\nType: ${doc.upload_type || 'General'}\nDescription: ${doc.description || 'No description'}\n\nPlease analyze the following document:\n`
                    });
                    
                    // Add the document
                    messageContent.push({
                        type: 'image',
                        source: {
                            type: 'base64',
                            media_type: mediaType,
                            data: base64
                        }
                    });
                    
                    documentsAnalyzed++;
                    
                    // Track document types
                    if (doc.upload_type === 'blood_work' || 
                        doc.file_name.toLowerCase().includes('blood') || 
                        doc.file_name.toLowerCase().includes('lab')) {
                        hasBloodWork = true;
                    }
                    
                    console.log(`Successfully processed ${doc.file_name}`);
                    
                } catch (error) {
                    console.error(`Error processing ${doc.file_name}:`, error.message);
                    console.error(error.stack);
                }
            }
            
            console.log(`\nTotal documents processed: ${documentsAnalyzed} of ${documents.length}`);
            
            // Add specific instructions for blood work
            if (hasBloodWork) {
                messageContent.push({
                    type: 'text',
                    text: `\n\n=== BLOOD WORK ANALYSIS INSTRUCTIONS ===
Please provide a detailed analysis of the blood work including:

1. **Abnormal Values Summary**: Create a highlighted box listing:
   - All HIGH values with exact numbers and reference ranges
   - All LOW values with exact numbers and reference ranges
   - Any concerning patterns

2. **Clinical Significance**: Explain what each abnormal value means

3. **Recommendations**: Specific interventions based on the lab results

4. **Be Well Services**: Which services would address these findings

IMPORTANT: Use the actual values from the documents above. Do not use placeholder text.`
                });
            }
        } else {
            messageContent.push({
                type: 'text',
                text: '\n\n=== NOTE: No Medical Documents Available ===\nNo lab work or diagnostic tests were uploaded. This assessment is based on the patient information provided above.'
            });
        }

        // Final formatting instructions
        messageContent.push({
            type: 'text',
            text: '\n\nFormat your response as professional HTML with clear sections and headers. If documents were provided above, reference specific values and findings from those documents.'
        });

        console.log(`\nSending to Claude with ${messageContent.length} content blocks`);
        console.log(`Documents analyzed: ${documentsAnalyzed}`);

        // Call Claude API
        const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': anthropicApiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                model: 'claude-3-5-sonnet-20240620',
                max_tokens: 4096,
                temperature: 0,
                messages: [{
                    role: 'user',
                    content: messageContent
                }]
            })
        });

        if (!anthropicResponse.ok) {
            const errorText = await anthropicResponse.text();
            console.error('Claude API error:', errorText);
            throw new Error(`AI API error: ${anthropicResponse.status}`);
        }

        const aiResult = await anthropicResponse.json();
        
        if (!aiResult.content || !aiResult.content[0] || !aiResult.content[0].text) {
            console.error('Unexpected AI response format:', aiResult);
            throw new Error('Invalid AI response format');
        }
        
        const aiAnalysis = aiResult.content[0].text;
        console.log('AI analysis generated successfully');

        // Update the intake with AI analysis
        const { error: updateError } = await supabase
            .from('tt_intakes')
            .update({ 
                form_data: {
                    ...formData,
                    _ai_analysis: aiAnalysis,
                    _ai_generated_at: new Date().toISOString(),
                    _ai_version: 'v6',
                    _documents_analyzed: documentsAnalyzed
                }
            })
            .eq('id', intakeId);

        if (updateError) {
            console.error('Error updating intake:', updateError);
            throw updateError;
        }

        // Log the activity
        await supabase
            .from('tt_activity_logs')
            .insert({
                patient_id: patientId,
                action: 'ai_report_generated_v6',
                details: {
                    intake_id: intakeId,
                    documents_found: documents?.length || 0,
                    documents_analyzed: documentsAnalyzed,
                    has_blood_work: hasBloodWork
                }
            });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true,
                message: `AI report generated successfully. Analyzed ${documentsAnalyzed} documents.`,
                documentsAnalyzed: documentsAnalyzed
            })
        };

    } catch (error) {
        console.error('Error in v6 generation:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false,
                error: error.message || 'Failed to generate AI report' 
            })
        };
    }
};

function calculateAge(dateOfBirth) {
    if (!dateOfBirth) return null;
    const birth = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age;
}