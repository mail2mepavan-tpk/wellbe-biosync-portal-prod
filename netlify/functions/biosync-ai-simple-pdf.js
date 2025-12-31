const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { report_id } = JSON.parse(event.body || '{}');
    if (!report_id) {
      return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };
    }

    console.log(`Processing report: ${report_id}`);
    
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Get report
    const { data: report, error: reportErr } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();
      
    if (reportErr || !report) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Report not found' }) };
    }

    // Get files
    const { data: files } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id);

    console.log(`Found ${files?.length || 0} files`);

    // Find PDF
    const pdf = files?.find(f => 
      f.file_name?.toLowerCase().endsWith('.pdf') ||
      f.mime_type?.includes('pdf')
    );

    if (!pdf) {
      return { statusCode: 404, body: JSON.stringify({ error: 'No PDF found' }) };
    }

    console.log(`Processing PDF: ${pdf.file_name}`);

    // Download from public URL
    const response = await fetch(pdf.file_url);
    if (!response.ok) {
      throw new Error(`Failed to download PDF: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const pdfBase64 = Buffer.from(arrayBuffer).toString('base64');
    console.log(`PDF size: ${pdfBase64.length} chars`);

    // Prepare Claude request
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });

    const formData = report.form_data || {};
    
    console.log('Calling Claude...');
    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 3000,
      temperature: 0,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Analyze this lab report for ${report.patient_name}.
            
Patient Goals: ${formData.primary_goals || 'Not specified'}
Current Medications: ${formData.medications || 'None'}

Please provide:
1. Summary of all abnormal lab values (HIGH/LOW)
2. Complete lab results table
3. Clinical significance
4. Recommendations

Be specific with exact values from the PDF.`
          },
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: 'application/pdf',
              data: pdfBase64
            }
          }
        ]
      }]
    });

    const analysis = message.content[0].text;
    console.log('Analysis complete');

    // Wrap in HTML
    const html = `
<div class="ai-analysis">
  <h2>BioSync AI Analysis</h2>
  <p><strong>Patient:</strong> ${report.patient_name}</p>
  <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
  <hr>
  ${analysis}
</div>`;

    // Update report
    await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: html,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'Claude AI',
        report_status: 'generated'
      })
      .eq('id', report_id);

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'PDF analyzed successfully'
      })
    };

  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};