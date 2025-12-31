const { createClient } = require('@supabase/supabase-js');

// Use native fetch if available, otherwise fallback to https module
const fetch = globalThis.fetch || null;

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

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        const { intakeId, patientId, formData } = JSON.parse(event.body);
        
        console.log('Generating AI report for intake:', intakeId);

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
            console.log('Documents found:', documents?.length || 0);
            documents?.forEach(doc => {
                console.log(`- ${doc.file_name} (${doc.upload_type}) URL: ${doc.file_url}`);
            });
        }

        // Prepare the message content for Claude
        const messageContent = [];
        
        // Add the main text prompt
        const mainPrompt = `You are a health optimization specialist creating a comprehensive assessment for the Total Transformation program.

Patient Information:
Name: ${formData.first_name} ${formData.last_name}
Age: ${formData.age || 'Not specified'}
Sex: ${formData.sex || 'Not specified'}
Weight: ${formData.weight || 'Not specified'} lbs
Height: ${formData.height || 'Not specified'}

Current Medications: ${formData.medications || 'None reported'}
Supplements: ${formData.supplements || 'None reported'}
Medical Conditions: ${formData.medical_conditions || 'None reported'}
Allergies: ${formData.allergies || 'None reported'}

Goals: ${formData.goals || 'General health improvement'}
Activity Level: ${formData.activity_level || 'Not specified'}
Motivation: ${formData.motivation || 'N/A'}/10

Create a comprehensive health assessment that includes:
1. Current Health Status Summary
2. Primary Health Optimization Opportunities
3. Recommended Be Well Services (from: Chiropractic, Massage Therapy, Physical Therapy, Nutrition Counseling, Weight Management, Hormone Optimization, Peptide Therapy, IV Therapy, Red Light Therapy)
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
            console.log(`Found ${documents.length} documents to analyze`);
            
            // Add instructions for document analysis
            messageContent.push({
                type: 'text',
                text: '\n\nI am providing you with medical documents to analyze. Please review them carefully and include specific findings in your report.'
            });
            
            // Download and add each document
            for (const doc of documents) {
                if (doc.file_url) {
                    try {
                        console.log(`Processing document: ${doc.file_name} (${doc.upload_type})`);
                        
                        // Download the document
                        console.log(`Attempting to download from URL: ${doc.file_url}`);
                        
                        // Use fetch to download directly from the public URL
                        console.log('Attempting direct HTTP fetch...');
                        
                        if (!fetch) {
                            console.error('Fetch not available in this environment');
                            continue;
                        }
                        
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
                        console.log(`Base64 encoded, length: ${base64.length}`);
                        
                        // Determine media type
                        let mediaType = 'application/pdf';
                        if (doc.file_name.toLowerCase().endsWith('.jpg') || doc.file_name.toLowerCase().endsWith('.jpeg')) {
                            mediaType = 'image/jpeg';
                        } else if (doc.file_name.toLowerCase().endsWith('.png')) {
                            mediaType = 'image/png';
                        }
                        
                        // Add document to message content
                        messageContent.push({
                            type: 'text',
                            text: `\n[Document: ${doc.file_name} - Type: ${doc.upload_type || 'General'}]`
                        });
                        
                        messageContent.push({
                            type: 'image',
                            source: {
                                type: 'base64',
                                media_type: mediaType,
                                data: base64
                            }
                        });
                        
                        if (doc.upload_type === 'blood_work') {
                            hasBloodWork = true;
                        } else if (doc.file_name.toLowerCase().includes('mri')) {
                            hasMRI = true;
                        }
                        
                        documentsProcessed++;
                        console.log(`Successfully added document ${documentsProcessed}: ${doc.file_name}`);
                        
                    } catch (error) {
                        console.error(`Error processing document ${doc.file_name}:`, error);
                        console.error('Stack trace:', error.stack);
                    }
                }
            }
            
            // Add specific instructions based on document types
            if (hasBloodWork) {
                messageContent.push({
                    type: 'text',
                    text: `\n\n6. Blood Work Analysis & Recommendations
                    
CRITICAL: Analyze the blood work documents and create a comprehensive section that includes:

<div style="background: #fef3c7; border: 2px solid #f59e0b; padding: 1rem; border-radius: 8px; margin: 1rem 0;">
<h4 style="color: #d97706; margin-top: 0;">⚠️ Abnormal Lab Values Summary</h4>
<p style="color: #92400e;"><strong>Based on the lab results provided:</strong></p>
<ul style="color: #92400e;">
<li><strong>HIGH Values:</strong> List specific values that are above reference range</li>
<li><strong>LOW Values:</strong> List specific values that are below reference range</li>
<li><strong>ABNORMAL Patterns:</strong> Note concerning trends or combinations</li>
</ul>
</div>

Then provide:
- Specific recommendations for each abnormal value
- Which Be Well services address these findings
- Follow-up testing needed
- Immediate supplement/dietary interventions`
                });
            }
            
            if (hasMRI) {
                messageContent.push({
                    type: 'text',
                    text: `\n\n7. MRI Findings & Treatment Plan
                    
Analyze the MRI report and provide:
- Summary of key findings
- Treatment recommendations for each finding
- Which Be Well services are most appropriate
- Timeline for conservative care
- Any red flags requiring immediate attention`
                });
            }
            
            console.log(`\nDocument processing complete. Processed ${documentsProcessed} of ${documents.length} documents`);
        } else {
            console.log('No documents found or error fetching documents');
        }

        // Add final formatting instruction
        messageContent.push({
            type: 'text',
            text: '\n\nFormat as clean HTML with headers and sections. Use professional medical language while keeping it accessible.'
        });

        // Call Claude API with multimodal content
        const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': anthropicApiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                model: 'claude-3-5-sonnet-20240620',  // Using Sonnet for better document reading
                max_tokens: 4000,
                messages: [{
                    role: 'user',
                    content: messageContent
                }]
            })
        });

        if (!anthropicResponse.ok) {
            const errorText = await anthropicResponse.text();
            console.error('Anthropic API error:', errorText);
            throw new Error(`AI API error: ${anthropicResponse.status}`);
        }

        const aiResult = await anthropicResponse.json();
        const aiAnalysis = aiResult.content[0].text;

        // Update the intake with AI analysis
        const { error: updateError } = await supabase
            .from('tt_intakes')
            .update({ 
                form_data: {
                    ...formData,
                    _ai_analysis: aiAnalysis,
                    _ai_generated_at: new Date().toISOString()
                }
            })
            .eq('id', intakeId);

        if (updateError) {
            console.error('Error updating intake:', updateError);
            throw updateError;
        }

        // Log the generation
        await supabase
            .from('tt_activity_logs')
            .insert({
                patient_id: patientId,
                action: 'ai_report_generated',
                details: {
                    intake_id: intakeId,
                    documents_analyzed: documents?.length || 0,
                    has_blood_work: hasBloodWork,
                    has_mri: hasMRI
                }
            });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true,
                message: 'AI report generated successfully with document analysis'
            })
        };

    } catch (error) {
        console.error('Error generating AI report:', error);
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