/**
 * BioSync Simple AI Analysis - Minimal version for debugging
 */

const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  console.log("[AI-SIMPLE] Starting");
  
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  if (!process.env.ANTHROPIC_API_KEY || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { 
      statusCode: 503, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Service not configured' })
    };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL, 
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  try {
    const payload = JSON.parse(event.body);
    const id = payload.reportId || payload.report_id;
    
    console.log('[AI-SIMPLE] Report ID:', id);
    
    // Fetch report
    const { data: report, error: fetchError } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', id)
      .single();
      
    if (fetchError || !report) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Report not found' })
      };
    }
    
    const formData = report.form_data || {};
    
    // Fetch files
    console.log('[AI-SIMPLE] Fetching files...');
    const { data: files } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', id);
    
    console.log(`[AI-SIMPLE] Found ${files?.length || 0} files`);
    
    // Build simple message
    const messageContent = [];
    let documentsProcessed = 0;
    
    // Try to process Amanda's file specifically
    if (files && files.length > 0) {
      for (const file of files) {
        if (file.file_name.toLowerCase().includes('.pdf')) {
          console.log(`[AI-SIMPLE] Processing PDF: ${file.file_name}`);
          console.log(`[AI-SIMPLE] URL: ${file.file_url}`);
          
          if (file.file_url && file.file_url.startsWith('http')) {
            try {
              const response = await fetch(file.file_url);
              console.log(`[AI-SIMPLE] Fetch status: ${response.status}`);
              
              if (response.ok) {
                const arrayBuffer = await response.arrayBuffer();
                const buffer = Buffer.from(arrayBuffer);
                const base64 = buffer.toString('base64');
                
                console.log(`[AI-SIMPLE] PDF converted, size: ${buffer.length}`);
                
                messageContent.push({
                  type: 'text',
                  text: `Document: ${file.file_name}\nThis is a blood work PDF. Please analyze it.`
                });
                
                messageContent.push({
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: 'application/pdf',
                    data: base64
                  }
                });
                
                documentsProcessed++;
              }
            } catch (err) {
              console.error('[AI-SIMPLE] Fetch error:', err.message);
            }
          }
        }
      }
    }
    
    // Add main prompt
    messageContent.push({
      type: 'text',
      text: `Generate a health report for ${formData.first_name} ${formData.last_name}. 
      
Include these sections:
1) Patient Summary
2) Blood Labs - ${documentsProcessed > 0 ? 'CREATE A TABLE with the lab values from the PDF above' : 'No labs provided'}
3) Recommendations

Use HTML formatting.`
    });
    
    console.log(`[AI-SIMPLE] Calling Claude with ${messageContent.length} blocks`);
    
    // Call Claude
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20240620',
        max_tokens: 2000,
        temperature: 0,
        messages: [{
          role: 'user',
          content: messageContent
        }]
      })
    });
    
    if (!anthropicResponse.ok) {
      const errorText = await anthropicResponse.text();
      console.error('[AI-SIMPLE] Claude error:', errorText);
      return {
        statusCode: 502,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'AI failed', details: errorText })
      };
    }
    
    const aiResult = await anthropicResponse.json();
    const analysis = aiResult.content[0].text;
    
    // Update report
    await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: analysis,
        clinical_analysis_generated_at: new Date().toISOString()
      })
      .eq('id', id);
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: true,
        clinical_analysis: analysis,
        documents_analyzed: documentsProcessed
      })
    };
    
  } catch (error) {
    console.error('[AI-SIMPLE] Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        error: 'Failed',
        details: error.message
      })
    };
  }
};