const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');
const pdfParse = require('pdf-parse');

exports.handler = async (event) => {
  try {
    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
    }

    const { report_id } = JSON.parse(event.body || '{}');
    if (!report_id) {
      return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };
    }

    console.log('[PDF-TEXT] Starting for report:', report_id);

    const sb = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Get report
    const { data: report, error: reportErr } = await sb
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();
      
    if (reportErr || !report) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Report not found' }) };
    }

    // Get files
    const { data: files, error: filesErr } = await sb
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id);

    if (!files || files.length === 0) {
      return { statusCode: 404, body: JSON.stringify({ error: 'No files found' }) };
    }

    // Find PDF
    const pdf = files.find(f => 
      f.file_name?.toLowerCase().endsWith('.pdf') ||
      f.file_name?.toLowerCase().includes('lab')
    );

    if (!pdf) {
      return { statusCode: 404, body: JSON.stringify({ error: 'No PDF found' }) };
    }

    console.log(`[PDF-TEXT] Downloading ${pdf.file_name}...`);

    // Download PDF
    const response = await fetch(pdf.file_url);
    if (!response.ok) {
      throw new Error(`Download failed: ${response.status}`);
    }

    const buffer = await response.buffer();
    console.log(`[PDF-TEXT] Downloaded ${buffer.length} bytes`);

    // Extract text from PDF
    const pdfData = await pdfParse(buffer);
    console.log(`[PDF-TEXT] Extracted ${pdfData.text.length} characters`);

    // Send text to Claude
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });

    const formData = report.form_data || {};
    
    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4000,
      temperature: 0,
      system: `You are analyzing lab results text extracted from a PDF. 
The text may have formatting issues but contains lab values.
Extract ALL lab values and provide clinical analysis.

Look for patterns like:
- Test Name ... Value ... Reference Range
- HIGH or LOW indicators
- Units like mg/dL, ng/mL, etc.

Return structured HTML with:
1. Complete lab results table
2. All abnormal values highlighted
3. Clinical significance
4. Recommendations`,
      messages: [{
        role: 'user',
        content: `Patient: ${report.patient_name}
Goals: ${formData.primary_goals || 'Not specified'}
Medications: ${formData.medications || 'None'}

Lab Report Text:
${pdfData.text}

Please extract ALL lab values and provide analysis.`
      }]
    });

    const analysis = message.content[0].text;
    
    // Format HTML
    const html = `
<div class="biosync-lab-analysis">
  <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1;">BioSync Lab Analysis Report</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Analysis Date:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Source:</strong> ${pdf.file_name}</p>
    <p style="color: #6b7280; font-size: 0.9em;">
      <em>Analysis based on text extraction - some formatting may be lost</em>
    </p>
  </div>
  
  <div style="background: white; padding: 20px; border-radius: 8px;">
    ${analysis}
  </div>
</div>`;

    // Save to database
    await sb
      .from('biosync_reports')
      .update({
        clinical_analysis: html,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'Claude AI (Text Extraction)',
        report_status: 'generated'
      })
      .eq('id', report_id);

    return { 
      statusCode: 200, 
      body: JSON.stringify({ 
        success: true,
        message: 'Lab report analyzed successfully',
        method: 'text_extraction',
        characters_extracted: pdfData.text.length
      }) 
    };

  } catch (error) {
    console.error('[PDF-TEXT] Error:', error);
    return { 
      statusCode: 500, 
      body: JSON.stringify({ 
        error: error.message || 'Analysis failed'
      }) 
    };
  }
};