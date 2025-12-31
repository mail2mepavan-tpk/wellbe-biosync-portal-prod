const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Claude API configuration
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';

// Helper function to calculate age with multiple field name support
function calculateAge(formData) {
    // Try different field names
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
        console.error('Error calculating age:', error);
        return 'Not provided';
    }
}

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers };
    }

    if (event.httpMethod !== 'POST') {
        return { 
            statusCode: 405, 
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { reportId } = JSON.parse(event.body);
        
        if (!reportId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Report ID is required' })
            };
        }

        console.log('Generating report for ID:', reportId);

        // Fetch the report data
        const { data: report, error: reportError } = await supabase
            .from('biosync_reports')
            .select('*')
            .eq('id', reportId)
            .single();

        if (reportError || !report) {
            throw new Error('Report not found');
        }

        // Parse form data
        let formData = {};
        try {
            formData = typeof report.form_data === 'string' 
                ? JSON.parse(report.form_data) 
                : report.form_data;
        } catch (e) {
            console.error('Error parsing form data:', e);
        }

        // Calculate age from birthdate
        const age = calculateAge(formData);
        
        // Extract patient info with fallbacks
        const patientName = report.patient_name || formData.full_name || formData.name || 'Not provided';
        const email = formData.email || 'Not provided';
        const phone = formData.phone || formData.mobile_phone || 'Not provided';

        // NEW: Fetch uploaded documents (blood work, etc.)
        console.log('Fetching uploaded documents for report:', reportId);
        const { data: uploadedFiles, error: filesError } = await supabase
            .from('biosync_uploaded_files')
            .select('*')
            .eq('report_id', reportId)
            .eq('is_active', true);

        if (filesError) {
            console.error('Error fetching uploaded files:', filesError);
        }

        // Build the AI prompt
        let systemPrompt = `You are a functional medicine practitioner creating a comprehensive health assessment report for Be Well LifeStyle Centers. Generate a professional report using the provided patient information and any uploaded lab results.`;

        let messageContent = [
            {
                type: 'text',
                text: `Generate a comprehensive BioSync health assessment report for the following patient:

Patient Information:
- Name: ${patientName}
- Age: ${age}
- Email: ${email}
- Phone: ${phone}

Form Data:
${JSON.stringify(formData, null, 2)}

Please create a detailed report following this exact structure:
1) PATIENT SUMMARY
2) INTAKE SNAPSHOT
3) LIFESTYLE & HABITS
4) CLINICAL OVERVIEW
5) DIAGNOSTIC WORKUP & BLOOD LABS
6) BE WELL SERVICES MAPPING
7) 30-DAY STARTER PLAN
8) SAFETY & CLEARANCE
9) FOLLOW-UP & MILESTONES
10) PRACTITIONER NOTES

${uploadedFiles && uploadedFiles.length > 0 ? '\nIMPORTANT: Blood work and other documents have been uploaded. Please analyze the actual lab values shown in the uploaded documents and provide specific interpretations and recommendations based on the results.' : ''}

Make the report comprehensive, professional, and actionable. Include specific recommendations for Be Well services that align with the patient's goals.`
            }
        ];

        // NEW: Process uploaded documents like TT does
        if (uploadedFiles && uploadedFiles.length > 0) {
            console.log(`Processing ${uploadedFiles.length} uploaded files`);
            
            for (const file of uploadedFiles) {
                try {
                    console.log(`Processing file: ${file.file_name}`);
                    
                    // Determine media type
                    let mediaType = 'image/jpeg';
                    if (file.file_name.toLowerCase().endsWith('.pdf')) {
                        mediaType = 'application/pdf';
                    } else if (file.file_name.toLowerCase().endsWith('.png')) {
                        mediaType = 'image/png';
                    }
                    
                    // Fetch the file
                    const fileResponse = await fetch(file.file_url);
                    if (!fileResponse.ok) {
                        console.error(`Failed to fetch file: ${file.file_name}`);
                        continue;
                    }
                    
                    // Convert to base64
                    const buffer = await fileResponse.buffer();
                    const base64 = buffer.toString('base64');
                    
                    // Add to message content like TT does
                    messageContent.push({
                        type: 'image',
                        source: {
                            type: 'base64',
                            media_type: mediaType,
                            data: base64
                        }
                    });
                    
                    console.log(`Successfully added ${file.file_name} to AI analysis`);
                } catch (fileError) {
                    console.error(`Error processing file ${file.file_name}:`, fileError);
                }
            }
        }

        // Call Claude API
        console.log('Calling Claude API...');
        const claudeResponse = await fetch(ANTHROPIC_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-5-sonnet-20241022',
                max_tokens: 4000,
                messages: [{
                    role: 'user',
                    content: messageContent
                }],
                system: systemPrompt
            })
        });

        if (!claudeResponse.ok) {
            const errorData = await claudeResponse.json();
            console.error('Claude API error:', errorData);
            throw new Error('Failed to generate AI report');
        }

        const aiResponse = await claudeResponse.json();
        const reportContent = aiResponse.content[0].text;

        // Generate HTML report
        const reportHTML = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>BioSync Health Assessment - ${patientName}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background: white;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 2px solid #2c5282;
        }
        .logo {
            max-width: 200px;
            margin-bottom: 20px;
        }
        h1 {
            color: #2c5282;
            margin: 10px 0;
        }
        h2 {
            color: #2d3748;
            margin-top: 30px;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px solid #e2e8f0;
        }
        .info-section {
            background: #f7fafc;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 20px;
        }
        .info-row {
            margin: 5px 0;
        }
        .info-label {
            font-weight: bold;
            color: #2d3748;
            display: inline-block;
            width: 120px;
        }
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            color: #718096;
            font-size: 14px;
        }
        @media print {
            body {
                max-width: 100%;
                margin: 0;
                padding: 15px;
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>BioSync™ Comprehensive Health Assessment</h1>
        <p>Generated on ${new Date().toLocaleDateString()}</p>
    </div>
    
    <div class="info-section">
        <h2>Patient Information</h2>
        <div class="info-row">
            <span class="info-label">Name:</span> ${patientName}
        </div>
        <div class="info-row">
            <span class="info-label">Age:</span> ${age}
        </div>
        <div class="info-row">
            <span class="info-label">Email:</span> ${email}
        </div>
        <div class="info-row">
            <span class="info-label">Phone:</span> ${phone}
        </div>
    </div>
    
    ${reportContent.split('\n').map(line => {
        if (line.match(/^\d+\)/)) {
            return `<h2>${line}</h2>`;
        }
        return `<p>${line}</p>`;
    }).join('\n')}
    
    <div class="footer">
        <p>This report was generated by Be Well LifeStyle Centers BioSync™ AI System.</p>
        <p>For questions or to schedule a consultation, please contact us at (248) 885-9355.</p>
    </div>
</body>
</html>`;

        // Update the report with AI-generated content
        const { error: updateError } = await supabase
            .from('biosync_reports')
            .update({
                report_html: reportHTML,
                clinical_analysis: reportContent,
                report_generated: true,
                generated_at: new Date().toISOString()
            })
            .eq('id', reportId);

        if (updateError) {
            console.error('Error updating report:', updateError);
            throw new Error('Failed to save report');
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: 'Report generated successfully',
                reportId: reportId
            })
        };

    } catch (error) {
        console.error('Error generating report:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to generate report',
                details: error.message
            })
        };
    }
};