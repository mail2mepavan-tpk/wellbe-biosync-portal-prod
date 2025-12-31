/**
 * Manual BioSync Report Generation
 * Generates reports for existing submissions with pending status
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

// Claude Guidelines
const CLAUDE_GUIDELINES = `
You are generating a BioSync Initial Insight Report for Be Well LifeStyle Centers.

CRITICAL RULES:
1. Generate professional, evidence-based recommendations
2. Focus on the patient's stated goals and concerns
3. Recommend specific Be Well services based on their needs
4. Create a clear action plan with priorities
5. Use encouraging, patient-centered language

STRUCTURE YOUR REPORT WITH THESE SECTIONS:
1. Executive Summary (brief overview)
2. Health Goals Assessment
3. Current Health Status
4. Recommended Diagnostic Testing
5. Treatment Recommendations
6. Lifestyle Modifications
7. Follow-up Plan

Be specific about which Be Well services would benefit them most.
`;

// Generate report with Claude
async function generateWithClaude(formData) {
  const prompt = `${CLAUDE_GUIDELINES}

PATIENT DATA:
${JSON.stringify(formData, null, 2)}

Generate a comprehensive health report based on this patient's information.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 4000,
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
    return data.content[0].text;
  } catch (error) {
    console.error('Claude API error:', error);
    throw error;
  }
}

// Main handler
exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { submission_id } = JSON.parse(event.body || '{}');
    
    if (!submission_id) {
      return { 
        statusCode: 400, 
        body: JSON.stringify({ error: 'submission_id is required' }) 
      };
    }

    console.log('Generating report for submission:', submission_id);

    // Get the submission data
    const { data: submission, error: fetchError } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('form_submission_id', submission_id)
      .single();

    if (fetchError || !submission) {
      console.error('Error fetching submission:', fetchError);
      return { 
        statusCode: 404, 
        body: JSON.stringify({ error: 'Submission not found' }) 
      };
    }

    // Check if report already exists
    if (submission.report_status === 'generated' && submission.report_html) {
      return { 
        statusCode: 200, 
        body: JSON.stringify({ 
          success: true, 
          message: 'Report already generated',
          report_id: submission.id 
        }) 
      };
    }

    // Update status to generating
    await supabase
      .from('biosync_reports')
      .update({ report_status: 'generating' })
      .eq('id', submission.id);

    // Generate the report
    const reportHtml = await generateWithClaude(submission.form_data);

    // Create a simple HTML wrapper
    const fullHtml = `
<!DOCTYPE html>
<html>
<head>
    <title>BioSync Report - ${submission.patient_name || 'Patient'}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; margin: 40px; }
        h1, h2, h3 { color: #6B46C1; }
        .report-header { background: #F3F4F6; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
        .section { margin-bottom: 30px; }
        .recommendation { background: #EDE9FE; padding: 15px; border-radius: 8px; margin: 10px 0; }
    </style>
</head>
<body>
    <div class="report-header">
        <h1>BioSync™ Health Assessment Report</h1>
        <p><strong>Patient:</strong> ${submission.patient_name || 'Anonymous'}</p>
        <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        <p><strong>Submission ID:</strong> ${submission_id}</p>
    </div>
    <div class="report-content">
        ${reportHtml}
    </div>
</body>
</html>`;

    // Update the database with the generated report
    const { error: updateError } = await supabase
      .from('biosync_reports')
      .update({
        report_html: fullHtml,
        report_status: 'generated',
        report_generated_at: new Date().toISOString()
      })
      .eq('id', submission.id);

    if (updateError) {
      throw updateError;
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ 
        success: true, 
        message: 'Report generated successfully',
        report_id: submission.id
      })
    };

  } catch (error) {
    console.error('Error in manual report generation:', error);
    
    // Update status to failed if we have a submission ID
    if (event.body) {
      const { submission_id } = JSON.parse(event.body);
      if (submission_id) {
        await supabase
          .from('biosync_reports')
          .update({ report_status: 'failed' })
          .eq('form_submission_id', submission_id);
      }
    }
    
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: 'Failed to generate report', 
        details: error.message 
      })
    };
  }
};