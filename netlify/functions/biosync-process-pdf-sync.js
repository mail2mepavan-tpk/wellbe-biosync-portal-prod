const { createClient } = require('@supabase/supabase-js');
const pdfParse = require('pdf-parse');

// Synchronous PDF processor - runs within the 10-second limit
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { job_id } = JSON.parse(event.body || '{}');
    if (!job_id) throw new Error('job_id required');

    const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    
    // Get the job
    const { data: job } = await sb.from('biosync_ai_jobs').select('*').eq('id', job_id).single();
    if (!job) throw new Error('Job not found');
    
    // Mark as running
    await sb.from('biosync_ai_jobs').update({ 
      status: 'running', 
      started_at: new Date().toISOString() 
    }).eq('id', job_id);

    // Get files
    const { data: files } = await sb
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', job.report_id)
      .order('created_at', { ascending: false });
      
    const pdfFile = (files || []).find(f => f.file_name?.toLowerCase().endsWith('.pdf'));
    if (!pdfFile) throw new Error('No PDF found');

    // Build URL
    const url = pdfFile.file_url || 
      (pdfFile.file_path ? `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${encodeURI(pdfFile.file_path)}` : null);
    
    if (!url) throw new Error('No valid URL for PDF');

    // Fetch and convert to base64 (the TT way)
    const pdfResponse = await fetch(url);
    if (!pdfResponse.ok) throw new Error(`PDF fetch failed: ${pdfResponse.status}`);
    
    const arrayBuffer = await pdfResponse.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    
    console.log(`PDF size: ${arrayBuffer.byteLength} bytes, base64: ${base64.length} chars`);

    // Call Claude with PDF as image
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4000,
        temperature: 0.2,
        messages: [{
          role: 'user',
          content: [
            { 
              type: 'text', 
              text: `You are analyzing blood work for a Be Well BioSync patient. Please analyze the attached lab report and:
1. Extract ALL lab values into a table with columns: Test Name | Result | Units | Reference Range | Flag
2. Identify all abnormal values
3. Provide clinical interpretation focusing on metabolic health, hormones, inflammation, and nutrients
4. Format as clean HTML with the lab table and clinical notes.
IMPORTANT: Extract the ACTUAL values from the PDF, not placeholder data.`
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
      })
    });

    if (!anthropicResponse.ok) {
      const error = await anthropicResponse.text();
      throw new Error(`Claude API error: ${anthropicResponse.status} - ${error}`);
    }

    const aiResult = await anthropicResponse.json();
    const html = aiResult.content?.[0]?.text || '<p>No analysis generated</p>';

    // Save to database
    await sb.from('biosync_reports').update({
      clinical_analysis: html,
      clinical_analysis_by: 'HALO AI',
      clinical_analysis_generated_at: new Date().toISOString(),
      report_status: 'generated'
    }).eq('id', job.report_id);

    // Mark job as done
    await sb.from('biosync_ai_jobs').update({
      status: 'done',
      documents_analyzed: 1,
      finished_at: new Date().toISOString()
    }).eq('id', job_id);

    return {
      statusCode: 200,
      body: JSON.stringify({ 
        success: true, 
        message: 'PDF analyzed successfully',
        job_id: job_id
      })
    };

  } catch (error) {
    console.error('Error:', error);
    
    // Try to update job status
    try {
      const bodyData = JSON.parse(event.body || '{}');
      if (bodyData.job_id) {
        const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
        await sb.from('biosync_ai_jobs').update({
          status: 'error',
          error_detail: error.message,
          finished_at: new Date().toISOString()
        }).eq('id', bodyData.job_id);
      }
    } catch (e) {}
    
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};