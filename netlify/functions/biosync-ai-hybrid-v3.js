const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');
const OpenAI = require('openai');

// Helper to always return JSON with proper headers
const asJson = (status, obj) => ({
  statusCode: status,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(obj)
});

// Fetch with timeout to prevent 26s Netlify limit
const fetchWithTimeout = async (url, opts = {}, ms = 20000) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  
  try {
    return await fetch(url, { ...opts, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Request timeout after ${ms}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
};

// Safe PDF text extraction
const extractPdfText = async (buffer) => {
  try {
    // Dynamic import to avoid initialization errors
    const pdfParse = require('pdf-parse');
    const data = await pdfParse(buffer, { max: 1 });
    return (data.text || '').trim();
  } catch (err) {
    console.error('[PDF-EXTRACT] Error:', err.message);
    return '';
  }
};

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

    console.log(`[HYBRID-V3] Processing report: ${report_id}`);
    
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
      console.log('[HYBRID-V3] No PDF found, generating basic report');
      const html = generateBasicReport(report);
      await updateReport(supabase, report_id, html, 'Basic (No PDF)');
      return asJson(200, {
        success: true,
        engine: 'basic',
        message: 'No PDF found - basic report generated'
      });
    }

    console.log(`[HYBRID-V3] Found PDF: ${pdf.file_name}`);
    
    // Download PDF with timeout
    let pdfBuffer;
    try {
      const response = await fetchWithTimeout(pdf.file_url, {}, 10000);
      if (!response.ok) {
        throw new Error(`PDF download failed: ${response.status}`);
      }
      const arrayBuffer = await response.arrayBuffer();
      pdfBuffer = Buffer.from(arrayBuffer);
      console.log(`[HYBRID-V3] Downloaded ${pdfBuffer.length} bytes`);
    } catch (err) {
      console.error('[HYBRID-V3] PDF download error:', err);
      return asJson(200, {
        success: true,
        engine: 'basic',
        message: 'PDF download failed - basic report generated',
        error: err.message
      });
    }

    // Extract text (safely)
    const extractedText = await extractPdfText(pdfBuffer);
    console.log(`[HYBRID-V3] Extracted ${extractedText.length} characters`);

    // Try Claude first if we have good text
    if (process.env.ANTHROPIC_API_KEY && extractedText.length > 100) {
      try {
        console.log('[HYBRID-V3] Attempting Claude analysis...');
        
        const anthropic = new Anthropic({
          apiKey: process.env.ANTHROPIC_API_KEY
        });

        const formData = report.form_data || {};
        
        const message = await anthropic.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 3000,
          temperature: 0,
          messages: [{
            role: 'user',
            content: `Analyze this lab report for ${report.patient_name}.
            
Goals: ${formData.primary_goals || 'Not specified'}
Medications: ${formData.medications || 'None'}
Supplements: ${formData.supplements || 'None'}

Lab Report Text:
${extractedText.substring(0, 10000)}

Extract ALL lab values and provide:
1. Complete table of results with values, units, and reference ranges
2. HIGH/LOW indicators with clinical significance
3. Specific recommendations based on abnormal values
4. Priority items requiring immediate attention

Format as clean HTML for a clinical report.`
          }]
        });

        const analysis = message.content[0].text;
        console.log('[HYBRID-V3] Claude analysis successful');

        const html = wrapAnalysis(analysis, report, 'Claude 3.5 Sonnet', pdf.file_name);
        await updateReport(supabase, report_id, html, 'Claude 3.5 Sonnet');
        
        return asJson(200, {
          success: true,
          message: 'PDF analyzed with Claude AI',
          engine: 'claude',
          processingTime: Date.now() - startTime
        });
        
      } catch (claudeError) {
        console.error('[HYBRID-V3] Claude error:', claudeError);
        
        if (claudeError.status === 529 || claudeError.status === 429 || 
            claudeError.error?.type === 'overloaded_error') {
          console.log('[HYBRID-V3] Claude overloaded, trying OpenAI');
        }
      }
    }

    // Try OpenAI if Claude failed or no Claude key
    if (process.env.OPENAI_API_KEY && extractedText.length > 100) {
      try {
        console.log('[HYBRID-V3] Attempting OpenAI analysis...');
        
        const openai = new OpenAI({
          apiKey: process.env.OPENAI_API_KEY
        });

        const formData = report.form_data || {};
        
        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            {
              role: "system",
              content: "You are a medical professional analyzing lab results. Extract all lab values and provide clinical analysis."
            },
            {
              role: "user",
              content: `Analyze this lab report for ${report.patient_name}.
              
Patient Goals: ${formData.primary_goals || 'Not specified'}
Current Medications: ${formData.medications || 'None'}
Supplements: ${formData.supplements || 'None'}

Lab Report Text:
${extractedText.substring(0, 10000)}

Please provide:
1. Complete table of ALL lab results with values, units, and reference ranges
2. List all HIGH and LOW values with clinical significance
3. Specific recommendations based on the abnormal values
4. Priority items requiring immediate attention

Format as clean HTML for a clinical report.`
            }
          ],
          max_tokens: 3000,
          temperature: 0.3
        });

        const analysis = completion.choices[0].message.content;
        console.log('[HYBRID-V3] OpenAI analysis successful');

        const html = wrapAnalysis(analysis, report, 'OpenAI GPT-4o', pdf.file_name);
        await updateReport(supabase, report_id, html, 'OpenAI GPT-4o');
        
        return asJson(200, {
          success: true,
          message: 'PDF analyzed with OpenAI',
          engine: 'openai',
          fallback: true,
          processingTime: Date.now() - startTime
        });
        
      } catch (openaiError) {
        console.error('[HYBRID-V3] OpenAI error:', openaiError);
      }
    }

    // If all else fails, generate enhanced basic report
    console.log('[HYBRID-V3] AI unavailable, generating enhanced report');
    const enhancedHtml = generateEnhancedReport(report, pdf.file_name, extractedText);
    await updateReport(supabase, report_id, enhancedHtml, 'Enhanced Basic');
    
    return asJson(200, {
      success: true,
      message: 'Enhanced basic analysis generated',
      engine: 'basic',
      textLength: extractedText.length,
      processingTime: Date.now() - startTime
    });

  } catch (error) {
    console.error('[HYBRID-V3] Fatal error:', error);
    return asJson(502, {
      error: 'Hybrid function crashed',
      details: String(error?.message || error),
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

function wrapAnalysis(analysis, report, engine, fileName) {
  return `
<div class="biosync-report ai-analysis">
  <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1;">BioSync AI Lab Analysis</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>AI Engine:</strong> ${engine}</p>
    <p><strong>Source:</strong> ${fileName}</p>
  </div>
  
  ${analysis}
  
  <div style="background: #f3f4f6; padding: 15px; border-radius: 6px; margin-top: 20px;">
    <p style="color: #6b7280; font-size: 0.9em;">
      This is an AI-generated analysis. Please consult with your healthcare provider for medical decisions.
    </p>
  </div>
</div>`;
}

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
  const formData = report.form_data || {};
  const hasText = extractedText && extractedText.length > 100;
  
  return `
<div class="biosync-report">
  <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2>BioSync Health Analysis</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
  </div>
  
  <div style="padding: 20px;">
    <h3>Patient Information</h3>
    <p><strong>Primary Goals:</strong> ${formData.primary_goals || 'Not specified'}</p>
    <p><strong>Current Medications:</strong> ${formData.medications || 'None reported'}</p>
    <p><strong>Supplements:</strong> ${formData.supplements || 'None reported'}</p>
  </div>
  
  <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0;">
    <h3>Lab Work Analysis</h3>
    <p><strong>File:</strong> ${fileName}</p>
    <p><strong>Status:</strong> ${hasText ? 
      `Text extracted (${extractedText.split('\n').length} lines)` : 
      'Unable to extract text - may be scanned image'}</p>
    ${hasText ? `
    <p style="margin-top: 15px;">
      <em>AI analysis services temporarily unavailable. Your lab report has been received and will be analyzed as soon as services are restored.</em>
    </p>
    ` : `
    <p style="margin-top: 15px;">
      <em>This appears to be a scanned PDF. Manual review by clinical staff is recommended.</em>
    </p>
    `}
  </div>
  
  <div style="background: #e0e7ff; padding: 15px; border-radius: 6px;">
    <p><strong>Next Steps:</strong> Schedule a consultation to review your lab results and develop a personalized treatment plan.</p>
  </div>
</div>`;
}

async function updateReport(supabase, reportId, html, engine) {
  const { error } = await supabase
    .from('biosync_reports')
    .update({
      clinical_analysis: html,
      clinical_analysis_generated_at: new Date().toISOString(),
      clinical_analysis_by: `AI (${engine})`,
      report_status: 'generated'
    })
    .eq('id', reportId);
    
  if (error) {
    console.error('[HYBRID-V3] Update error:', error);
    throw error;
  }
}