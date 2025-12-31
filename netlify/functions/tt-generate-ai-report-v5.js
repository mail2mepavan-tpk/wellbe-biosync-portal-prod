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

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    try {
        const { intakeId, patientId, formData } = JSON.parse(event.body);
        
        console.log('=== TT AI Report Generation v5 ===');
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

        // Fetch uploaded documents with detailed logging
        console.log('Fetching documents for patient:', patientId);
        const { data: documents, error: docError } = await supabaseAdmin
            .from('tt_documents')
            .select('*')
            .eq('patient_id', patientId)
            .eq('is_active', true)
            .order('uploaded_at', { ascending: false });
            
        if (docError) {
            console.error('Error fetching documents:', docError);
        } else {
            console.log(`Found ${documents?.length || 0} documents`);
            documents?.forEach(doc => {
                console.log(`- ${doc.file_name} (${doc.upload_type})`);
            });
        }

        // Prepare the message content for Claude
        const messageContent = [];
        
        // Add the main text prompt
        const mainPrompt = `You are a health optimization specialist creating a comprehensive assessment for the Total Transformation program.

Patient Information:
Name: ${formData.first_name} ${formData.last_name}
Age: ${formData.age || calculateAge(formData.dateOfBirth)}
Sex: ${formData.gender_at_birth || formData.sex || 'Not specified'}
Weight: ${formData.weight || 'Not specified'} lbs
Height: ${formData.height || 'Not specified'} inches
Phone: ${formData.phone || 'Not provided'}
Email: ${formData.email || 'Not provided'}

Current Medications: ${formData.medications || formData.current_medications || 'None reported'}
Supplements: ${formData.supplements || formData.current_supplements || 'None reported'}
Medical Conditions: ${formData.medical_conditions || formData.health_conditions || 'None reported'}
Allergies: ${formData.allergies || 'None reported'}

Goals: ${formData.overall_goals || formData.primary_reason || 'General health improvement'}
Activity Level: ${formData.activity_level || formData.exercise_frequency || 'Not specified'}
Motivation: ${formData.motivation_level || 'N/A'}/10

Create a comprehensive health assessment that includes:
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
        let hasBloodWork = false;
        let hasMRI = false;
        let documentsProcessed = 0;
        
        if (!docError && documents && documents.length > 0) {
            console.log('Processing documents...');
            
            // Add clear instructions for document analysis
            messageContent.push({
                type: 'text',
                text: '\n\n=== IMPORTANT: MEDICAL DOCUMENTS PROVIDED ===\nI am providing you with medical documents below. You MUST analyze these documents and include specific findings, lab values, and recommendations based on the actual data shown in these documents.\n'
            });
            
            // Process each document
            for (const doc of documents) {
                if (doc.file_url) {
                    try {
                        console.log(`\nProcessing: ${doc.file_name}`);
                        
                        // Get the file path - handle different URL formats
                        let filePath = doc.file_url;
                        
                        // Remove the base URL if present
                        if (filePath.includes('supabase.co/storage/v1/object/public/')) {
                            const urlParts = filePath.split('/storage/v1/object/public/tt-documents/');
                            filePath = urlParts[1] || filePath;
                        } else if (filePath.startsWith('tt-documents/')) {
                            filePath = filePath.replace('tt-documents/', '');
                        } else if (filePath.includes('/tt-documents/')) {
                            const parts = filePath.split('/tt-documents/');
                            filePath = parts[parts.length - 1];
                        }
                        
                        console.log(`Downloading from path: ${filePath}`);
                        
                        // Download the file
                        const { data: fileBlob, error: downloadError } = await supabaseAdmin
                            .storage
                            .from('tt-documents')
                            .download(filePath);
                            
                        if (downloadError) {
                            console.error(`Download error for ${doc.file_name}:`, downloadError);
                            continue;
                        }
                        
                        if (!fileBlob) {
                            console.error(`No data received for ${doc.file_name}`);
                            continue;
                        }
                        
                        console.log(`Downloaded ${doc.file_name}, size: ${fileBlob.size} bytes`);
                        
                        // Convert to base64
                        const arrayBuffer = await fileBlob.arrayBuffer();
                        const base64 = Buffer.from(arrayBuffer).toString('base64');
                        
                        console.log(`Converted to base64, length: ${base64.length}`);
                        
                        // Determine media type
                        let mediaType = 'application/pdf';
                        const fileName = doc.file_name.toLowerCase();
                        if (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg')) {
                            mediaType = 'image/jpeg';
                        } else if (fileName.endsWith('.png')) {
                            mediaType = 'image/png';
                        }
                        
                        // Add document header
                        messageContent.push({
                            type: 'text',
                            text: `\n\n=== DOCUMENT ${documentsProcessed + 1}: ${doc.file_name} ===\nType: ${doc.upload_type || 'General'}\nUploaded: ${new Date(doc.uploaded_at).toLocaleDateString()}\n${doc.description ? `Notes: ${doc.description}\n` : ''}Please analyze this document carefully:\n`
                        });
                        
                        // Add the document as an image
                        messageContent.push({
                            type: 'image',
                            source: {
                                type: 'base64',
                                media_type: mediaType,
                                data: base64
                            }
                        });
                        
                        documentsProcessed++;
                        
                        // Track document types
                        if (doc.upload_type === 'blood_work' || fileName.includes('blood') || fileName.includes('lab')) {
                            hasBloodWork = true;
                        }
                        if (fileName.includes('mri')) {
                            hasMRI = true;
                        }
                        
                        console.log(`Successfully added ${doc.file_name} to AI analysis`);
                        
                    } catch (error) {
                        console.error(`Error processing ${doc.file_name}:`, error);
                    }
                }
            }
            
            console.log(`Total documents processed: ${documentsProcessed} of ${documents.length}`);
            
            // Add specific instructions based on document types
            if (hasBloodWork) {
                messageContent.push({
                    type: 'text',
                    text: `\n\n=== BLOOD WORK ANALYSIS REQUIRED ===
You MUST include a detailed blood work analysis section that contains:

1. **Abnormal Lab Values Summary** (in a highlighted box):
   - List all HIGH values with specific numbers and reference ranges
   - List all LOW values with specific numbers and reference ranges
   - Identify concerning patterns or combinations

2. **Clinical Interpretation**:
   - What each abnormal value indicates
   - Potential underlying causes
   - Health risks if not addressed

3. **Specific Recommendations**:
   - Which Be Well services directly address these findings
   - Supplement recommendations with exact dosages
   - Dietary modifications needed
   - Follow-up testing required

4. **Priority Action Items**:
   - Immediate interventions needed
   - Timeline for improvement
   - Monitoring schedule`
                });
            }
        } else {
            messageContent.push({
                type: 'text',
                text: '\n\n=== NOTE: No Medical Documents Uploaded ===\nNo lab work or diagnostic tests were provided. The following assessment is based solely on the patient information above. To create a more personalized plan, we recommend uploading recent blood work, diagnostic imaging, or other medical documentation.\n'
            });
        }

        // Final instructions
        messageContent.push({
            type: 'text',
            text: '\n\nIMPORTANT: Format your response as clean, professional HTML with proper headings and sections. If documents were provided, you MUST reference specific values and findings from those documents in your analysis. Do not say you cannot see documents if they were provided above.'
        });

        console.log(`Sending to Claude with ${messageContent.length} content blocks`);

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
                messages: [{
                    role: 'user',
                    content: messageContent
                }]
            })
        });

        if (!anthropicResponse.ok) {
            const errorText = await anthropicResponse.text();
            console.error('Claude API error:', {
                status: anthropicResponse.status,
                error: errorText
            });
            throw new Error(`AI API error: ${anthropicResponse.status} - ${errorText}`);
        }

        const aiResult = await anthropicResponse.json();
        const aiAnalysis = aiResult.content[0].text;

        console.log('AI analysis generated successfully');

        // Update the intake with AI analysis
        const { error: updateError } = await supabaseAdmin
            .from('tt_intakes')
            .update({ 
                form_data: {
                    ...formData,
                    _ai_analysis: aiAnalysis,
                    _ai_generated_at: new Date().toISOString(),
                    _ai_version: 'v5',
                    _documents_analyzed: documentsProcessed
                }
            })
            .eq('id', intakeId);

        if (updateError) {
            console.error('Error updating intake:', updateError);
            throw updateError;
        }

        // Log the generation
        await supabaseAdmin
            .from('tt_activity_logs')
            .insert({
                patient_id: patientId,
                action: 'ai_report_generated_v5',
                details: {
                    intake_id: intakeId,
                    documents_found: documents?.length || 0,
                    documents_processed: documentsProcessed,
                    has_blood_work: hasBloodWork,
                    has_mri: hasMRI
                }
            });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true,
                message: `AI report generated successfully. Analyzed ${documentsProcessed} documents.`,
                documentsAnalyzed: documentsProcessed
            })
        };

    } catch (error) {
        console.error('Error in v5 generation:', error);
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
    if (!dateOfBirth) return 'Not specified';
    const birth = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age + ' years';
}