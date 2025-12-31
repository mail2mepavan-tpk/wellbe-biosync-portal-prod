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

    console.log(`Hybrid AI Analysis for report: ${report_id}`);
    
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
      // If no PDF, just use the synchronous basic analysis
      const basicResp = await fetch(`${event.headers.origin || 'https://bewelllifestylecenters.com'}/.netlify/functions/biosync-analyze-pdf-sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report_id })
      });
      
      const basicResult = await basicResp.json();
      return {
        statusCode: 200,
        body: JSON.stringify(basicResult)
      };
    }

    // We have a PDF, use the v2 analyzer
    console.log(`Found PDF: ${pdf.file_name}`);
    
    // First try text extraction (most reliable)
    try {
      const textResp = await fetch(`${event.headers.origin || 'https://bewelllifestylecenters.com'}/.netlify/functions/biosync-pdf-text-extract`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report_id })
      });
      
      if (textResp.ok) {
        const result = await textResp.json();
        return {
          statusCode: 200,
          body: JSON.stringify(result)
        };
      }
    } catch (err) {
      console.error('Text extraction error:', err);
    }

    // Try to extract text first
    console.log('Attempting text extraction...');
    const pdfResp = await fetch(pdf.file_url);
    const arrayBuffer = await pdfResp.arrayBuffer();
    
    let extractedText = '';
    try {
      const pdfData = await pdfParse(arrayBuffer);
      extractedText = (pdfData.text || '').trim();
      console.log(`Extracted ${extractedText.length} characters from PDF`);
    } catch (extractErr) {
      console.error('Text extraction failed:', extractErr);
    }
    
    // If we have good text extraction, use Claude with text
    if (process.env.ANTHROPIC_API_KEY && extractedText.length > 100) {
      try {
        console.log('Attempting Claude analysis with extracted text...');
        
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

Lab Report Text:
${extractedText.substring(0, 10000)}

Extract ALL lab values and provide:
1. Complete results table
2. HIGH/LOW values with significance
3. Specific recommendations

Be specific with exact numbers. Format as HTML.`
          }]
        });

        const analysis = message.content[0].text;
        console.log('Claude text analysis successful');

        const html = wrapAnalysis(analysis, report, 'Claude 3.5 Sonnet (Text)', pdf.file_name);
        
        await updateReport(supabase, report_id, html, 'Claude 3.5 Sonnet (Text)');
        
        return {
          statusCode: 200,
          body: JSON.stringify({
            success: true,
            message: 'PDF analyzed with Claude AI using text extraction',
            engine: 'claude-text'
          })
        };
        
      } catch (claudeError) {
        console.error('Claude error:', claudeError);
        
        // If Claude is overloaded (529) or rate limited (429), try OpenAI
        if (claudeError.status === 529 || claudeError.status === 429 || claudeError.code === 'overloaded_error') {
          console.log('Claude overloaded/rate limited, trying OpenAI fallback...');
          
          if (process.env.OPENAI_API_KEY) {
            try {
              // Call OpenAI endpoint
              const openaiResp = await fetch(`${event.headers.origin || 'https://bewelllifestylecenters.com'}/.netlify/functions/biosync-ai-openai-pdf`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ report_id })
              });
              
              const openaiResult = await openaiResp.json();
              
              if (openaiResp.ok && openaiResult.success) {
                return {
                  statusCode: 200,
                  body: JSON.stringify({
                    ...openaiResult,
                    fallback: true,
                    original_error: 'Claude overloaded'
                  })
                };
              }
            } catch (openaiError) {
              console.error('OpenAI fallback error:', openaiError);
            }
          }
        }
        
        // If we get here, both failed
        throw claudeError;
      }
    }

    // No Claude key or Claude failed, try OpenAI
    if (process.env.OPENAI_API_KEY) {
      console.log('Trying OpenAI as primary/fallback...');
      try {
        const openaiResp = await fetch(`${event.headers.origin || 'https://bewelllifestylecenters.com'}/.netlify/functions/biosync-ai-openai-pdf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ report_id })
        });
        
        const openaiResult = await openaiResp.json();
        
        if (openaiResp.ok && openaiResult.success) {
          return {
            statusCode: 200,
            body: JSON.stringify({
              ...openaiResult,
              fallback_used: 'openai'
            })
          };
        }
      } catch (openaiError) {
        console.error('OpenAI error:', openaiError);
      }
    }
    
    // If both AI services fail, generate basic report
    console.log('Both AI services unavailable, generating basic report');
    const basicHtml = generateBasicReport(report, pdf.file_name, extractedText);
    await updateReport(supabase, report_id, basicHtml, 'Basic Analysis');
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'Basic analysis generated (AI services unavailable)',
        engine: 'basic'
      })
    };

  } catch (error) {
    console.error('Hybrid AI Error:', error);
    
    // Fall back to basic analysis
    try {
      const basicResp = await fetch(`${event.headers.origin || 'https://bewelllifestylecenters.com'}/.netlify/functions/biosync-analyze-pdf-sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report_id })
      });
      
      const basicResult = await basicResp.json();
      return {
        statusCode: 200,
        body: JSON.stringify({
          ...basicResult,
          fallback: true,
          original_error: error.message
        })
      };
    } catch (fallbackError) {
      return {
        statusCode: 500,
        body: JSON.stringify({ 
          error: 'All analysis methods failed',
          details: error.message
        })
      };
    }
  }
};

function wrapAnalysis(analysis, report, engine, fileName) {
  return `
<div class="ai-analysis">
  <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1;">BioSync AI Lab Analysis</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>AI Engine:</strong> ${engine}</p>
  </div>
  
  ${analysis}
  
  <div style="background: #f3f4f6; padding: 15px; border-radius: 6px; margin-top: 20px;">
    <p style="color: #6b7280; font-size: 0.9em;">
      Analysis generated from: ${fileName}<br>
      This is an AI-generated analysis. Please consult with your healthcare provider.
    </p>
  </div>
</div>`;
}

async function updateReport(supabase, reportId, html, engine) {
  await supabase
    .from('biosync_reports')
    .update({
      clinical_analysis: html,
      clinical_analysis_generated_at: new Date().toISOString(),
      clinical_analysis_by: `AI (${engine})`,
      report_status: 'generated'
    })
    .eq('id', reportId);
}

function generateBasicReport(report, fileName, extractedText) {
  const formData = report.form_data || {};
  const hasText = extractedText && extractedText.length > 100;
  
  return `
<div class="ai-analysis">
  <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #92400e;">BioSync Basic Analysis</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Status:</strong> AI services temporarily unavailable</p>
  </div>
  
  <div style="background: #f3f4f6; padding: 20px; border-radius: 8px;">
    <h3>Patient Information</h3>
    <p><strong>Goals:</strong> ${formData.primary_goals || 'Not specified'}</p>
    <p><strong>Medications:</strong> ${formData.medications || 'None reported'}</p>
    <p><strong>Supplements:</strong> ${formData.supplements || 'None reported'}</p>
  </div>
  
  <div style="background: #fef3c7; padding: 15px; border-radius: 6px; margin-top: 20px;">
    <p><strong>Lab File:</strong> ${fileName}</p>
    <p><strong>Text Extraction:</strong> ${hasText ? `${extractedText.split('\n').length} lines extracted` : 'Unable to extract text'}</p>
    <p style="margin-top: 10px;"><em>AI analysis will be available once services are restored. Please check back later or contact support.</em></p>
  </div>
</div>`;
}