const { createClient } = require('@supabase/supabase-js');

// Direct AI processor - handles both creating job and processing
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const { report_id } = JSON.parse(event.body || '{}');
  if (!report_id) {
    return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };
  }

  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  try {
    // Create job
    const { data: job, error: jobErr } = await sb
      .from('biosync_ai_jobs')
      .insert({ report_id, status: 'running', started_at: new Date().toISOString() })
      .select('id')
      .single();
    
    if (jobErr) throw jobErr;

    // Get report and files
    const { data: report } = await sb.from('biosync_reports').select('*').eq('id', report_id).single();
    const { data: files } = await sb
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id)
      .ilike('file_name', '%.pdf');

    if (!files || files.length === 0) {
      throw new Error('No PDF files found');
    }

    // Get first PDF
    const file = files[0];
    const pdfUrl = file.file_url || `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${file.file_path}`;

    // Download PDF
    const pdfResp = await fetch(pdfUrl);
    if (!pdfResp.ok) throw new Error('Failed to download PDF');
    
    const pdfBuffer = Buffer.from(await pdfResp.arrayBuffer());
    const base64Pdf = pdfBuffer.toString('base64');

    // Call Claude
    const anthropicResp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4000,
        messages: [{
          role: 'user',
          content: [{
            type: 'text',
            text: 'Extract all lab test values from this medical report. Create a detailed HTML analysis with a table of all lab values including: test name, result, units, reference range, and status (high/low/normal). Then provide clinical interpretations.'
          }, {
            type: 'image',
            source: {
              type: 'base64',
              media_type: 'application/pdf',
              data: base64Pdf
            }
          }]
        }]
      })
    });

    const aiResponse = await anthropicResp.json();
    const aiContent = aiResponse.content?.[0]?.text || 'No analysis generated';

    // Save results
    await sb.from('biosync_reports').update({
      clinical_analysis: aiContent,
      clinical_analysis_generated_at: new Date().toISOString(),
      clinical_analysis_by: 'AI',
      report_status: 'generated'
    }).eq('id', report_id);

    await sb.from('biosync_ai_jobs').update({
      status: 'done',
      finished_at: new Date().toISOString(),
      documents_analyzed: 1
    }).eq('id', job.id);

    return {
      statusCode: 200,
      body: JSON.stringify({ success: true, job_id: job.id })
    };

  } catch (error) {
    console.error('AI processing error:', error);
    
    // Try to update job status
    try {
      const { data: jobs } = await sb
        .from('biosync_ai_jobs')
        .select('id')
        .eq('report_id', report_id)
        .eq('status', 'running')
        .order('created_at', { ascending: false })
        .limit(1);
      
      if (jobs?.[0]) {
        await sb.from('biosync_ai_jobs').update({
          status: 'error',
          error_detail: error.message,
          finished_at: new Date().toISOString()
        }).eq('id', jobs[0].id);
      }
    } catch {}

    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};