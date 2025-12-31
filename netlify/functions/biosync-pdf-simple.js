const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');

exports.handler = async (event) => {
  console.log('[PDF-SIMPLE] Handler started');
  
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { report_id } = JSON.parse(event.body || '{}');
    if (!report_id) {
      return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };
    }

    console.log(`[PDF-SIMPLE] Processing report: ${report_id}`);
    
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
      console.error('[PDF-SIMPLE] Report not found:', reportErr);
      return { statusCode: 404, body: JSON.stringify({ error: 'Report not found' }) };
    }

    // Get files
    const { data: files, error: filesErr } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id);

    console.log(`[PDF-SIMPLE] Found ${files?.length || 0} files`);

    if (!files || files.length === 0) {
      return { statusCode: 404, body: JSON.stringify({ error: 'No files found' }) };
    }

    // Find PDF
    const pdf = files.find(f => 
      f.file_name?.toLowerCase().includes('lab') || 
      f.file_name?.toLowerCase().endsWith('.pdf')
    );

    if (!pdf) {
      return { statusCode: 404, body: JSON.stringify({ error: 'No PDF found' }) };
    }

    console.log(`[PDF-SIMPLE] Found PDF: ${pdf.file_name}`);
    console.log(`[PDF-SIMPLE] URL: ${pdf.file_url}`);

    // Try to download the PDF
    try {
      const response = await fetch(pdf.file_url);
      console.log(`[PDF-SIMPLE] Download response: ${response.status}`);
      
      if (!response.ok) {
        throw new Error(`Download failed: ${response.status}`);
      }

      const buffer = await response.buffer();
      console.log(`[PDF-SIMPLE] Downloaded ${buffer.length} bytes`);

      // Check if it's a PDF
      const header = buffer.slice(0, 4).toString();
      if (!header.startsWith('%PDF')) {
        throw new Error(`Not a PDF file (header: ${header})`);
      }

      // Send to Claude
      const anthropic = new Anthropic({
        apiKey: process.env.ANTHROPIC_API_KEY
      });

      const base64 = buffer.toString('base64');
      const formData = report.form_data || {};

      console.log('[PDF-SIMPLE] Calling Claude...');
      
      const message = await anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 3000,
        temperature: 0,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Analyze this lab report PDF for ${report.patient_name}.

Current medications: ${formData.medications || 'None'}
Goals: ${formData.primary_goals || 'Not specified'}

Extract ALL lab values and provide:
1. Complete table of results with HIGH/LOW indicators
2. Clinical significance of abnormal values
3. Specific recommendations

Be specific with exact numbers from the PDF.`
            },
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'application/pdf',
                data: base64
              }
            }
          ]
        }]
      });

      const analysis = message.content[0].text;
      
      // Simple HTML wrapper
      const html = `
<div class="biosync-analysis">
  <h2>BioSync Lab Analysis</h2>
  <p><strong>Patient:</strong> ${report.patient_name}</p>
  <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
  <hr>
  ${analysis.replace(/\n/g, '<br>')}
</div>`;

      // Update report
      await supabase
        .from('biosync_reports')
        .update({
          clinical_analysis: html,
          clinical_analysis_generated_at: new Date().toISOString(),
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

    } catch (downloadError) {
      console.error('[PDF-SIMPLE] Download/process error:', downloadError);
      return {
        statusCode: 500,
        body: JSON.stringify({
          error: 'Failed to process PDF',
          details: downloadError.message
        })
      };
    }

  } catch (error) {
    console.error('[PDF-SIMPLE] Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: error.message || 'Unknown error'
      })
    };
  }
};