const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');
const OpenAI = require('openai');
const pdfParse = require('pdf-parse');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const startTime = Date.now();
  
  try {
    const { report_id } = JSON.parse(event.body || '{}');
    if (!report_id) {
      return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };
    }

    console.log(`[HYBRID-V2] Processing report: ${report_id}`);
    
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Get report and files
    const { data: report } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();
      
    if (!report) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Report not found' }) };
    }

    const { data: files } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id);

    const pdf = files?.find(f => f.mime_type?.includes('pdf'));

    if (!pdf) {
      // No PDF - generate basic report
      console.log('[HYBRID-V2] No PDF found, generating basic report');
      const basicHtml = generateBasicReport(report);
      await updateReport(supabase, report_id, basicHtml, 'Basic (No PDF)');
      return {
        statusCode: 200,
        body: JSON.stringify({ 
          success: true, 
          engine: 'basic',
          message: 'No PDF found - basic report generated'
        })
      };
    }

    console.log(`[HYBRID-V2] Found PDF: ${pdf.file_name}`);
    
    // Download and extract text
    const response = await fetch(pdf.file_url);
    if (!response.ok) {
      throw new Error(`PDF download failed: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    console.log(`[HYBRID-V2] Downloaded ${arrayBuffer.byteLength} bytes`);

    let extractedText = '';
    try {
      const pdfData = await pdfParse(arrayBuffer);
      extractedText = (pdfData.text || '').trim();
      console.log(`[HYBRID-V2] Extracted ${extractedText.length} characters`);
    } catch (err) {
      console.error('[HYBRID-V2] Text extraction failed:', err.message);
    }

    // Try Claude first if we have good text
    if (process.env.ANTHROPIC_API_KEY && extractedText.length > 100) {
      try {
        console.log('[HYBRID-V2] Attempting Claude analysis...');
        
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
        console.log('[HYBRID-V2] Claude analysis successful');

        const html = wrapAnalysis(analysis, report, 'Claude 3.5 Sonnet', pdf.file_name);
        await updateReport(supabase, report_id, html, 'Claude 3.5 Sonnet');
        
        return {
          statusCode: 200,
          body: JSON.stringify({
            success: true,
            message: 'PDF analyzed with Claude AI',
            engine: 'claude',
            processingTime: Date.now() - startTime
          })
        };
        
      } catch (claudeError) {
        console.error('[HYBRID-V2] Claude error:', claudeError);
        
        // Check if overloaded
        if (claudeError.status === 529 || claudeError.status === 429 || 
            claudeError.code === 'overloaded_error' || 
            (claudeError.message && claudeError.message.includes('overloaded'))) {
          console.log('[HYBRID-V2] Claude overloaded, falling back to OpenAI');
        } else {
          // Non-overload error, might still try OpenAI
          console.log('[HYBRID-V2] Claude failed, attempting OpenAI fallback');
        }
      }
    }

    // Try OpenAI
    if (process.env.OPENAI_API_KEY && extractedText.length > 100) {
      try {
        console.log('[HYBRID-V2] Attempting OpenAI analysis...');
        
        const openai = new OpenAI({
          apiKey: process.env.OPENAI_API_KEY
        });

        const formData = report.form_data || {};
        
        const messages = [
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
        ];

        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: messages,
          max_tokens: 3000,
          temperature: 0.3
        });

        const analysis = completion.choices[0].message.content;
        console.log('[HYBRID-V2] OpenAI analysis successful');

        const html = wrapAnalysis(analysis, report, 'OpenAI GPT-4o', pdf.file_name);
        await updateReport(supabase, report_id, html, 'OpenAI GPT-4o');
        
        return {
          statusCode: 200,
          body: JSON.stringify({
            success: true,
            message: 'PDF analyzed with OpenAI',
            engine: 'openai',
            fallback: true,
            processingTime: Date.now() - startTime
          })
        };
        
      } catch (openaiError) {
        console.error('[HYBRID-V2] OpenAI error:', openaiError);
      }
    }

    // If both fail or no text extracted, generate enhanced basic report
    console.log('[HYBRID-V2] AI unavailable, generating enhanced report');
    const enhancedHtml = generateEnhancedReport(report, pdf.file_name, extractedText);
    await updateReport(supabase, report_id, enhancedHtml, 'Enhanced Basic');
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'Enhanced basic analysis generated',
        engine: 'basic',
        textLength: extractedText.length,
        processingTime: Date.now() - startTime
      })
    };

  } catch (error) {
    console.error('[HYBRID-V2] Fatal error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      })
    };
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
    console.error('[HYBRID-V2] Update error:', error);
    throw error;
  }
}