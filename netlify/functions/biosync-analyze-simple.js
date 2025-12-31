const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');
const pdfParse = require('pdf-parse');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { report_id } = JSON.parse(event.body || '{}');
    if (!report_id) {
      return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };
    }

    console.log('[SIMPLE] Starting analysis for:', report_id);
    
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Get report
    const { data: report } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();
      
    if (!report) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Report not found' }) };
    }

    // Get files
    const { data: files } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id);

    if (!files || files.length === 0) {
      // No files - generate basic report
      const basicHtml = generateBasicReport(report);
      await saveReport(supabase, report_id, basicHtml, 'Basic Analysis');
      return { statusCode: 200, body: JSON.stringify({ success: true, method: 'basic' }) };
    }

    // Find PDF
    const pdf = files.find(f => f.file_name?.toLowerCase().includes('.pdf'));
    if (!pdf) {
      const basicHtml = generateBasicReport(report);
      await saveReport(supabase, report_id, basicHtml, 'Basic Analysis (No PDF)');
      return { statusCode: 200, body: JSON.stringify({ success: true, method: 'basic_no_pdf' }) };
    }

    console.log('[SIMPLE] Found PDF:', pdf.file_name);

    // Download PDF
    const response = await fetch(pdf.file_url);
    if (!response.ok) {
      throw new Error(`PDF download failed: ${response.status}`);
    }

    const buffer = await response.buffer();
    console.log('[SIMPLE] Downloaded', buffer.length, 'bytes');

    // Try to extract text
    let extractedText = '';
    try {
      const pdfData = await pdfParse(buffer);
      extractedText = pdfData.text;
      console.log('[SIMPLE] Extracted', extractedText.length, 'characters');
    } catch (err) {
      console.log('[SIMPLE] Text extraction failed, using OCR fallback');
      extractedText = 'Unable to extract text from PDF - may be scanned image';
    }

    // Generate analysis
    if (process.env.ANTHROPIC_API_KEY && extractedText.length > 100) {
      try {
        const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
        
        const message = await anthropic.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 3000,
          temperature: 0,
          messages: [{
            role: 'user',
            content: `Analyze this lab report text for ${report.patient_name}.

Lab Report Text:
${extractedText.substring(0, 8000)}

Extract all lab values and provide:
1. Table of results with values and ranges
2. HIGH/LOW indicators
3. Clinical significance
4. Recommendations

Format as HTML.`
          }]
        });

        const analysis = message.content[0].text;
        const html = wrapAnalysis(analysis, report, pdf.file_name, 'Claude (Text)');
        await saveReport(supabase, report_id, html, 'Claude Text Analysis');
        
        return { statusCode: 200, body: JSON.stringify({ success: true, method: 'claude_text' }) };
        
      } catch (err) {
        console.error('[SIMPLE] Claude error:', err.message);
      }
    }

    // Fallback to enhanced basic report
    const enhancedHtml = generateEnhancedReport(report, pdf.file_name, extractedText);
    await saveReport(supabase, report_id, enhancedHtml, 'Enhanced Basic');
    
    return { 
      statusCode: 200, 
      body: JSON.stringify({ 
        success: true, 
        method: 'enhanced_basic',
        text_length: extractedText.length 
      }) 
    };

  } catch (error) {
    console.error('[SIMPLE] Error:', error);
    return { 
      statusCode: 500, 
      body: JSON.stringify({ error: error.message }) 
    };
  }
};

function generateBasicReport(report) {
  const formData = report.form_data || {};
  return `
<div class="biosync-report">
  <h2>BioSync Health Analysis</h2>
  <p><strong>Patient:</strong> ${report.patient_name}</p>
  <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
  
  <h3>Patient Goals</h3>
  <p>${formData.primary_goals || formData.goals || 'Not specified'}</p>
  
  <h3>Current Medications</h3>
  <p>${formData.medications || 'None reported'}</p>
  
  <h3>Supplements</h3>
  <p>${formData.supplements || 'None reported'}</p>
  
  <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin-top: 20px;">
    <p><strong>Note:</strong> Upload lab work PDF for detailed analysis.</p>
  </div>
</div>`;
}

function generateEnhancedReport(report, fileName, extractedText) {
  const basic = generateBasicReport(report);
  const pdfSection = `
  <div style="background: #f0fdf4; padding: 15px; border-radius: 8px; margin: 20px 0;">
    <h3>Lab Work Analysis</h3>
    <p><strong>File:</strong> ${fileName}</p>
    <p><strong>Status:</strong> ${extractedText.length > 100 ? 'Text extracted' : 'Unable to extract text'}</p>
    ${extractedText.length > 100 ? `
    <p style="margin-top: 10px;">Lab report contains ${extractedText.split('\n').length} lines of data.</p>
    <p>Request clinical review for detailed analysis.</p>
    ` : `
    <p>This appears to be a scanned PDF. Manual review required.</p>
    `}
  </div>`;
  
  return basic.replace('</div>', pdfSection + '</div>');
}

function wrapAnalysis(analysis, report, fileName, method) {
  return `
<div class="biosync-report">
  <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2>BioSync Lab Analysis</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Source:</strong> ${fileName}</p>
    <p><strong>Method:</strong> ${method}</p>
  </div>
  
  ${analysis}
</div>`;
}

async function saveReport(supabase, reportId, html, method) {
  await supabase
    .from('biosync_reports')
    .update({
      clinical_analysis: html,
      clinical_analysis_generated_at: new Date().toISOString(),
      clinical_analysis_by: method,
      report_status: 'generated'
    })
    .eq('id', reportId);
}