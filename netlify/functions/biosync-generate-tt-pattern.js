/**
 * BioSync AI Report Generator - TT Pattern
 * Simplified version using TT's successful PDF processing approach
 */

const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    console.log('[BioSync-TT] AI report generation started');
    
    if (event.httpMethod !== 'POST') {
        return { 
            statusCode: 405, 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method Not Allowed' }) 
        };
    }

    // Check environment variables
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 
                       (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
    const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

    if (!supabaseUrl || !supabaseKey || !anthropicApiKey) {
        console.error('Missing required environment variables');
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Missing configuration' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    try {
        const { reportId, report_id } = JSON.parse(event.body);
        const id = reportId || report_id;
        
        console.log('[BioSync-TT] Processing report:', id);
        
        if (!id) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: 'reportId is required' })
            };
        }

        // Fetch the report
        const { data: report, error: reportError } = await supabase
            .from('biosync_reports')
            .select('*')
            .eq('id', id)
            .single();

        if (reportError || !report) {
            console.error('Report fetch error:', reportError);
            return {
                statusCode: 404,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: 'Report not found' })
            };
        }

        const formData = report.form_data || {};

        // Fetch uploaded files - SIMPLE QUERY like TT
        console.log('[BioSync-TT] Fetching uploaded files');
        const { data: uploadedFiles, error: filesError } = await supabase
            .from('biosync_uploaded_files')
            .select('*')
            .eq('report_id', id)
            .order('uploaded_at', { ascending: false });

        if (filesError) {
            console.error('Files fetch error:', filesError);
        }

        console.log(`[BioSync-TT] Found ${uploadedFiles?.length || 0} files`);
        
        // Build the AI prompt
        const messageContent = [];
        
        // Process documents FIRST (like TT does)
        let documentsAnalyzed = 0;
        let hasBloodWork = false;
        
        if (uploadedFiles && uploadedFiles.length > 0) {
            console.log('\n[BioSync-TT] === Starting Document Processing ===');
            
            // Add document header
            messageContent.push({
                type: 'text',
                text: '=== MEDICAL DOCUMENTS PROVIDED ===\nPlease analyze the following medical documents carefully:\n'
            });
            
            // Process each document
            for (const file of uploadedFiles) {
                // SIMPLE URL CHECK - like TT
                if (!file.file_url || !file.file_url.startsWith('http')) {
                    console.log(`[BioSync-TT] Skipping file without valid URL: ${file.file_name}`);
                    continue;
                }
                
                try {
                    console.log(`[BioSync-TT] Processing: ${file.file_name}`);
                    console.log(`[BioSync-TT] URL: ${file.file_url}`);
                    
                    // SIMPLE FETCH - exactly like TT
                    const response = await fetch(file.file_url);
                    
                    if (!response.ok) {
                        console.error(`[BioSync-TT] HTTP error: ${response.status} ${response.statusText}`);
                        continue;
                    }
                    
                    const contentType = response.headers.get('content-type');
                    console.log(`[BioSync-TT] Content-Type: ${contentType}`);
                    
                    // Get buffer - using arrayBuffer + Buffer.from pattern
                    const arrayBuffer = await response.arrayBuffer();
                    const buffer = Buffer.from(arrayBuffer);
                    console.log(`[BioSync-TT] Downloaded ${buffer.length} bytes`);
                    
                    // Convert to base64
                    const base64 = buffer.toString('base64');
                    console.log(`[BioSync-TT] Base64 length: ${base64.length}`);
                    
                    // Determine media type
                    let mediaType = 'application/pdf';
                    if (contentType) {
                        if (contentType.includes('image/jpeg')) mediaType = 'image/jpeg';
                        else if (contentType.includes('image/png')) mediaType = 'image/png';
                        else if (contentType.includes('application/pdf')) mediaType = 'application/pdf';
                    }
                    
                    // Add document context
                    messageContent.push({
                        type: 'text',
                        text: `\n--- DOCUMENT ${documentsAnalyzed + 1}: ${file.file_name} ---\nType: ${file.file_type || 'Medical Document'}\n\nPlease analyze this document:\n`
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
                    
                    // Track if blood work
                    if (file.file_type === 'bloodwork' || 
                        file.file_name.toLowerCase().includes('blood') || 
                        file.file_name.toLowerCase().includes('lab')) {
                        hasBloodWork = true;
                    }
                    
                    console.log(`[BioSync-TT] Successfully processed ${file.file_name}`);
                    
                } catch (error) {
                    console.error(`[BioSync-TT] Error processing ${file.file_name}:`, error.message);
                }
            }
            
            console.log(`[BioSync-TT] Documents processed: ${documentsAnalyzed} of ${uploadedFiles.length}`);
        }
        
        // Add main prompt with patient info
        const patientAge = calculateAge(formData);
        
        const mainPrompt = `
=== PATIENT INFORMATION ===

You are creating a comprehensive health analysis for Be Well BioSync.

Patient Information:
Name: ${formData.first_name || ''} ${formData.last_name || ''}
Age: ${patientAge}
Gender: ${formData.gender || formData.sex || 'Not specified'}

Health Information:
Primary Goals: ${formData.primary_goals || formData.goals || 'General health improvement'}
Health Conditions: ${formData.health_conditions || formData.medical_conditions || 'None reported'}
Medications: ${formData.medications || formData.current_medications || 'None reported'}
Supplements: ${formData.supplements || formData.current_supplements || 'None reported'}

Please create a comprehensive analysis including:
1. Current Health Status Summary
2. Key Findings from Lab Work (if provided)
3. Recommended Be Well Services
4. Personalized Health Optimization Plan
5. Next Steps

${hasBloodWork ? '\nIMPORTANT: Include a table of all HIGH and LOW values from the blood work with exact numbers and reference ranges.' : ''}

Format your response as professional HTML with clear sections and headers.`;

        messageContent.push({
            type: 'text',
            text: mainPrompt
        });

        console.log(`[BioSync-TT] Sending to Claude with ${messageContent.length} content blocks`);
        console.log(`[BioSync-TT] Documents analyzed: ${documentsAnalyzed}`);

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
        
        const clinicalAnalysis = aiResult.content[0].text;
        console.log('[BioSync-TT] AI analysis generated successfully');

        // Update the report
        const { error: updateError } = await supabase
            .from('biosync_reports')
            .update({ 
                clinical_analysis: clinicalAnalysis,
                clinical_analysis_generated_at: new Date().toISOString(),
                clinical_analysis_by: 'AI (TT Pattern)',
                report_status: 'generated'
            })
            .eq('id', id);

        if (updateError) {
            console.error('Update error:', updateError);
            throw updateError;
        }

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                success: true,
                clinical_analysis: clinicalAnalysis,
                documentsAnalyzed: documentsAnalyzed,
                message: `Analysis complete. Processed ${documentsAnalyzed} documents.`
            })
        };

    } catch (error) {
        console.error('[BioSync-TT] Error:', error);
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                error: error.message || 'Failed to generate analysis' 
            })
        };
    }
};

function calculateAge(formData) {
    const dobFields = ['date_of_birth', 'dob', 'birthdate', 'birth_date', 'dateOfBirth'];
    let dob = null;
    
    for (const field of dobFields) {
        if (formData[field]) {
            dob = formData[field];
            break;
        }
    }
    
    if (!dob) return 'Not provided';
    
    try {
        const birthDate = new Date(dob);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age;
    } catch (error) {
        return 'Not provided';
    }
}