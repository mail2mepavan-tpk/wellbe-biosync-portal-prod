const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');

// Helper to always return JSON
const asJson = (status, obj) => ({
  statusCode: status,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(obj)
});

exports.handler = async (event) => {
  const startTime = Date.now();
  
  try {
    if (event.httpMethod !== 'POST') {
      return asJson(405, { error: 'Method Not Allowed' });
    }

    const { report_id } = JSON.parse(event.body || '{}');
    if (!report_id) {
      return asJson(400, { error: 'report_id required' });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return asJson(200, { 
        success: false, 
        message: 'Claude API key not configured',
        engine: 'none'
      });
    }

    console.log(`[VISION] Processing report: ${report_id}`);
    
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Get report and files
    const [reportResult, filesResult] = await Promise.all([
      supabase.from('biosync_reports').select('*').eq('id', report_id).single(),
      supabase.from('biosync_uploaded_files').select('*').eq('report_id', report_id)
    ]);
    
    const report = reportResult.data;
    const files = filesResult.data || [];
    
    if (!report) {
      return asJson(404, { error: 'Report not found' });
    }

    const pdf = files.find(f => f.mime_type?.includes('pdf'));
    
    if (!pdf) {
      console.log('[VISION] No PDF found');
      return asJson(200, {
        success: false,
        message: 'No PDF found',
        engine: 'none'
      });
    }

    console.log(`[VISION] Found PDF: ${pdf.file_name}`);
    
    // Download PDF
    const response = await fetch(pdf.file_url);
    if (!response.ok) {
      throw new Error(`PDF download failed: ${response.status}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuffer);
    const pdfBase64 = pdfBuffer.toString('base64');
    console.log(`[VISION] PDF size: ${pdfBuffer.length} bytes`);

    // Use Claude Vision to read the PDF
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });

    const formData = report.form_data || {};
    
    console.log('[VISION] Sending to Claude Vision API...');
    
    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4000,
      temperature: 0,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: `This is a lab report PDF for ${report.patient_name}. Please analyze it and extract ALL lab values.

Patient Information:
- Goals: ${formData.primary_goals || 'Not specified'}
- Current Medications: ${formData.medications || 'None'}
- Supplements: ${formData.supplements || 'None'}

Please provide:
1. A complete table of ALL lab results with:
   - Test name
   - Patient's value
   - Reference range
   - Units
   - HIGH/LOW indicator if outside range

2. Clinical significance of abnormal values

3. Specific recommendations based on the results and patient's goals

4. Priority items requiring immediate attention

Format as professional HTML for a clinical report. Be very thorough and extract every single lab value you can see.`
          },
          {
            type: 'document',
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
    console.log('[VISION] Claude analysis complete');

    // Wrap in professional HTML
    const html = `
<div class="biosync-report ai-analysis">
  <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1;">BioSync AI Lab Analysis</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>AI Engine:</strong> Claude 3.5 Vision</p>
    <p><strong>Source:</strong> ${pdf.file_name} (scanned)</p>
  </div>
  
  ${analysis}
  
  <div style="background: #f3f4f6; padding: 15px; border-radius: 6px; margin-top: 20px;">
    <p style="color: #6b7280; font-size: 0.9em;">
      This AI analysis was generated from a scanned PDF using vision technology.
      Please consult with your healthcare provider for medical decisions.
    </p>
  </div>
</div>`;

    // Update report
    await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: html,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI (Claude Vision)',
        report_status: 'generated'
      })
      .eq('id', report_id);
    
    return asJson(200, {
      success: true,
      message: 'PDF analyzed with Claude Vision',
      engine: 'claude-vision',
      processingTime: Date.now() - startTime
    });

  } catch (error) {
    console.error('[VISION] Error:', error);
    
    // Check for specific errors
    if (error.status === 429) {
      return asJson(200, {
        success: false,
        message: 'Claude rate limit reached',
        engine: 'none',
        error: 'Too many requests - please try again later'
      });
    }
    
    if (error.status === 529) {
      return asJson(200, {
        success: false,
        message: 'Claude is overloaded',
        engine: 'none',
        error: 'Service temporarily unavailable'
      });
    }
    
    return asJson(500, {
      error: 'Vision analysis failed',
      details: error.message,
      engine: 'none'
    });
  }
};