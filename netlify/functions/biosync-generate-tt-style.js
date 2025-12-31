const { createClient } = require('@supabase/supabase-js');

// Use the exact same approach as TT
const fetch = globalThis.fetch || null;

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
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
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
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
        const { report_id } = JSON.parse(event.body);
        
        console.log('[BIOSYNC-TT] Processing report:', report_id);

        // Get report
        const { data: report, error: reportError } = await supabase
            .from('biosync_reports')
            .select('*')
            .eq('id', report_id)
            .single();
            
        if (reportError) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Report not found' })
            };
        }
        
        const formData = report.form_data || {};

        // Fetch uploaded files
        console.log('[BIOSYNC-TT] Fetching files...');
        const { data: files, error: filesError } = await supabase
            .from('biosync_uploaded_files')
            .select('*')
            .eq('report_id', report_id)
            .order('created_at', { ascending: false });
            
        if (filesError) {
            console.error('[BIOSYNC-TT] Files error:', filesError);
        }

        console.log(`[BIOSYNC-TT] Found ${files?.length || 0} files`);

        // Prepare message content like TT does
        const messageContent = [];
        
        // Main prompt
        const patientName = `${formData.first_name || ''} ${formData.last_name || ''}`.trim();
        const mainPrompt = `You are analyzing blood work for a Be Well BioSync patient.

Patient Information:
Name: ${patientName}
Age: ${calculateAge(formData.dob || formData.date_of_birth)}
Goals: ${formData.primary_goals || 'Health optimization'}
Medications: ${formData.medications || 'None'}
Supplements: ${formData.supplements || 'None'}

Create a comprehensive health report with these sections:`;

        messageContent.push({
            type: 'text',
            text: mainPrompt
        });

        // Process documents if available
        let documentsProcessed = 0;
        
        if (files && files.length > 0) {
            console.log('[BIOSYNC-TT] Processing documents...');
            
            messageContent.push({
                type: 'text',
                text: '\n\nI am providing you with medical documents to analyze. Please review them carefully and extract specific lab values.'
            });
            
            // Process each PDF
            for (const file of files) {
                if (file.file_name && file.file_name.toLowerCase().endsWith('.pdf')) {
                    try {
                        // Get URL like TT does
                        const fileUrl = file.file_url || 
                                       file.metadata?.public_url ||
                                       (file.bucket_path ? `${supabaseUrl}/storage/v1/object/public/biosync-uploads/${file.bucket_path}` : null);
                        
                        if (!fileUrl) {
                            console.log('[BIOSYNC-TT] No URL for:', file.file_name);
                            continue;
                        }
                        
                        console.log(`[BIOSYNC-TT] Fetching: ${fileUrl}`);
                        
                        if (!fetch) {
                            console.error('[BIOSYNC-TT] Fetch not available');
                            continue;
                        }
                        
                        const response = await fetch(fileUrl);
                        
                        if (!response.ok) {
                            console.error(`[BIOSYNC-TT] HTTP error: ${response.status}`);
                            continue;
                        }
                        
                        // Use buffer() like TT does
                        const buffer = await response.buffer();
                        console.log(`[BIOSYNC-TT] Downloaded ${buffer.length} bytes`);
                        
                        // Convert to base64
                        const base64 = buffer.toString('base64');
                        console.log(`[BIOSYNC-TT] Base64 length: ${base64.length}`);
                        
                        // Add to message
                        messageContent.push({
                            type: 'text',
                            text: `\n[Document: ${file.file_name} - Blood Work]`
                        });
                        
                        messageContent.push({
                            type: 'image',
                            source: {
                                type: 'base64',
                                media_type: 'application/pdf',
                                data: base64
                            }
                        });
                        
                        documentsProcessed++;
                        console.log(`[BIOSYNC-TT] Added document ${documentsProcessed}`);
                        
                    } catch (error) {
                        console.error(`[BIOSYNC-TT] Error processing ${file.file_name}:`, error);
                    }
                }
            }
        }

        // Add instructions
        messageContent.push({
            type: 'text',
            text: `
<h2>1) PATIENT SUMMARY</h2>
Brief overview of the patient.

<h2>2) INTAKE SNAPSHOT</h2>
Key information from intake form.

<h2>3) LIFESTYLE & HABITS</h2>
Relevant lifestyle factors.

<h2>4) CLINICAL OVERVIEW</h2>
Overall health assessment.

<h2>5) DIAGNOSTIC WORKUP & BLOOD LABS</h2>
${documentsProcessed > 0 ? `CRITICAL: Extract ALL lab values from the PDF above and create a detailed table:
<table>
<tr><th>Test Name</th><th>Result</th><th>Reference Range</th><th>Status</th></tr>
[Include ALL values, especially HIGH/LOW ones]
</table>` : 'No blood work uploaded.'}

<h2>6) BE WELL SERVICES MAPPING</h2>
Recommend appropriate services.

<h2>7) 30-DAY STARTER PLAN</h2>
Initial protocol.

<h2>8) SAFETY & CLEARANCE</h2>
Any contraindications.

<h2>9) FOLLOW-UP & MILESTONES</h2>
Follow-up schedule.

Format as clean HTML.`
        });

        // Call Claude API exactly like TT
        const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': anthropicApiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                model: 'claude-3-5-sonnet-20240620',  // Same model as TT
                max_tokens: 4000,
                messages: [{
                    role: 'user',
                    content: messageContent
                }]
            })
        });

        if (!anthropicResponse.ok) {
            const errorText = await anthropicResponse.text();
            console.error('[BIOSYNC-TT] Claude error:', errorText);
            throw new Error(`AI API error: ${anthropicResponse.status}`);
        }

        const aiResult = await anthropicResponse.json();
        const aiAnalysis = aiResult.content[0].text;

        // Update report
        const { error: updateError } = await supabase
            .from('biosync_reports')
            .update({
                clinical_analysis: aiAnalysis,
                clinical_analysis_generated_at: new Date().toISOString(),
                clinical_analysis_by: 'AI Assistant (TT Style)',
                report_status: 'generated'
            })
            .eq('id', report_id);

        if (updateError) {
            console.error('[BIOSYNC-TT] Update error:', updateError);
            throw updateError;
        }

        console.log('[BIOSYNC-TT] Success!');

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                clinical_analysis: aiAnalysis,
                documents_analyzed: documentsProcessed,
                message: 'Analysis complete'
            })
        };

    } catch (error) {
        console.error('[BIOSYNC-TT] Error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Processing failed',
                details: error.message
            })
        };
    }
};

function calculateAge(dob) {
    if (!dob) return 'Unknown';
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
}