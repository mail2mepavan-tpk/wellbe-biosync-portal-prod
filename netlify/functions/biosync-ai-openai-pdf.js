const { createClient } = require('@supabase/supabase-js');
const OpenAI = require('openai');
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

    // Check if OpenAI API key exists
    if (!process.env.OPENAI_API_KEY) {
      console.log('No OpenAI API key configured');
      return { 
        statusCode: 200, 
        body: JSON.stringify({ 
          success: false, 
          message: 'OpenAI not configured - using basic analysis' 
        }) 
      };
    }

    console.log(`[OPENAI] Processing report: ${report_id}`);
    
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

    console.log(`[OPENAI] Found ${files?.length || 0} files`);

    // Find PDF
    const pdf = files?.find(f => 
      f.file_name?.toLowerCase().endsWith('.pdf') ||
      f.mime_type?.includes('pdf')
    );

    if (!pdf) {
      return { statusCode: 404, body: JSON.stringify({ error: 'No PDF found' }) };
    }

    console.log(`[OPENAI] Processing PDF: ${pdf.file_name}`);

    // Download from public URL
    const response = await fetch(pdf.file_url);
    if (!response.ok) {
      throw new Error(`Failed to download PDF: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    console.log(`[OPENAI] PDF size: ${arrayBuffer.byteLength} bytes`);

    // Extract text from PDF
    let extractedText = '';
    try {
      const pdfData = await pdfParse(arrayBuffer);
      extractedText = (pdfData.text || '').trim();
      console.log(`[OPENAI] Extracted ${extractedText.length} characters from PDF`);
    } catch (extractError) {
      console.error('[OPENAI] PDF extraction error:', extractError.message);
      return {
        statusCode: 200,
        body: JSON.stringify({
          success: false,
          message: 'Failed to extract text from PDF',
          error: extractError.message
        })
      };
    }

    if (extractedText.length < 100) {
      console.log('[OPENAI] Insufficient text extracted from PDF');
      return {
        statusCode: 200,
        body: JSON.stringify({
          success: false,
          message: 'PDF appears to be empty or scanned - insufficient text extracted'
        })
      };
    }

    // Initialize OpenAI
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });

    const formData = report.form_data || {};
    
    console.log('[OPENAI] Calling GPT-4 for analysis...');
    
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
      model: "gpt-4o", // Updated to use gpt-4o as shown in user's code
      messages: messages,
      max_tokens: 3000,
      temperature: 0.3
    });

    const analysis = completion.choices[0].message.content;
    console.log('[OPENAI] Analysis complete');

    // Wrap in HTML
    const html = `
<div class="ai-analysis" style="font-family: Arial, sans-serif;">
  <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1;">BioSync AI Analysis - Lab Results</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Analysis Engine:</strong> OpenAI GPT-4o</p>
  </div>
  
  ${analysis}
  
  <div style="background: #f3f4f6; padding: 15px; border-radius: 6px; margin-top: 20px;">
    <p style="color: #6b7280; font-size: 0.9em;">
      Analysis generated from: ${pdf.file_name}<br>
      This is an AI-generated analysis. Please consult with your healthcare provider for medical decisions.
    </p>
  </div>
</div>`;

    // Update report
    const { error: updateErr } = await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: html,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'OpenAI GPT-4o',
        report_status: 'generated'
      })
      .eq('id', report_id);
      
    if (updateErr) {
      console.error('[OPENAI] Update error:', updateErr);
      throw updateErr;
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'PDF analyzed successfully with OpenAI',
        engine: 'openai-gpt4o'
      })
    };

  } catch (error) {
    console.error('[OPENAI] Error:', error);
    
    // Check if it's an OpenAI-specific error
    if (error.status === 401) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          success: false,
          message: 'OpenAI API key invalid',
          error: 'Please configure OPENAI_API_KEY in Netlify environment'
        })
      };
    }
    
    if (error.status === 429) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          success: false,
          message: 'OpenAI rate limit reached',
          error: 'Too many requests - please try again later'
        })
      };
    }
    
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: error.message,
        details: error.toString()
      })
    };
  }
};