const { createClient } = require('@supabase/supabase-js');
const pdf = require('pdf-parse');

// This function processes a job synchronously within the 10-second limit
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const { job_id } = JSON.parse(event.body || '{}');
  if (!job_id) {
    return { statusCode: 400, body: JSON.stringify({ error: 'job_id required' }) };
  }

  console.log('[BIOSYNC-PROCESS] Processing job:', job_id);

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  try {
    // Update job to running
    await supabase
      .from('biosync_ai_jobs')
      .update({ 
        status: 'running', 
        started_at: new Date().toISOString() 
      })
      .eq('id', job_id);

    // Get job details
    const { data: job } = await supabase
      .from('biosync_ai_jobs')
      .select('report_id')
      .eq('id', job_id)
      .single();

    if (!job) {
      throw new Error('Job not found');
    }

    // Get report and files
    const { data: report } = await supabase
      .from('biosync_reports')
      .select('form_data')
      .eq('id', job.report_id)
      .single();

    const { data: files } = await supabase
      .from('biosync_uploaded_files')
      .select('file_name, file_url')
      .eq('report_id', job.report_id)
      .order('created_at', { ascending: false });

    const pdfFile = (files || []).find(f => 
      (f.file_name || '').toLowerCase().endsWith('.pdf')
    );

    if (!pdfFile || !pdfFile.file_url) {
      throw new Error('No PDF file found');
    }

    console.log('[BIOSYNC-PROCESS] Fetching PDF:', pdfFile.file_url);

    // Fetch and parse PDF (simplified for speed)
    const pdfResponse = await fetch(pdfFile.file_url);
    if (!pdfResponse.ok) {
      throw new Error(`PDF fetch failed: ${pdfResponse.status}`);
    }

    const arrayBuffer = await pdfResponse.arrayBuffer();
    const pdfData = await pdf(Buffer.from(arrayBuffer), {
      max: 2 // Only first 2 pages for speed
    });

    const text = pdfData.text || '';
    console.log('[BIOSYNC-PROCESS] Extracted text length:', text.length);

    if (text.length < 50) {
      throw new Error('PDF contains no readable text');
    }

    // Quick Claude call
    const formData = report?.form_data || {};
    const analysis = await generateQuickAnalysis(formData, text.slice(0, 10000));

    // Update report
    await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: analysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI Assistant (Quick)'
      })
      .eq('id', job.report_id);

    // Mark job complete
    await supabase
      .from('biosync_ai_jobs')
      .update({
        status: 'done',
        documents_analyzed: 1,
        finished_at: new Date().toISOString()
      })
      .eq('id', job_id);

    console.log('[BIOSYNC-PROCESS] Job completed successfully');

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        job_id,
        message: 'PDF processed successfully'
      })
    };

  } catch (error) {
    console.error('[BIOSYNC-PROCESS] Error:', error);
    
    // Mark job as failed
    await supabase
      .from('biosync_ai_jobs')
      .update({
        status: 'error',
        error_detail: error.message,
        finished_at: new Date().toISOString()
      })
      .eq('id', job_id);

    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error.message
      })
    };
  }
};

async function generateQuickAnalysis(formData, labText) {
  const patientName = `${formData.first_name || ''} ${formData.last_name || ''}`.trim();
  
  const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-3-haiku-20240307',
      max_tokens: 2000,
      temperature: 0,
      messages: [{
        role: 'user',
        content: `Extract lab values from this blood work and create a brief report.

Patient: ${patientName}
Goals: ${formData.primary_goals || 'Health optimization'}

Lab Text (first 10000 chars):
${labText}

Create these sections:
<h2>1) PATIENT SUMMARY</h2>
Name and goals.

<h2>5) DIAGNOSTIC WORKUP & BLOOD LABS</h2>
Create a table of abnormal values:
<table>
<tr><th>Test</th><th>Result</th><th>Range</th><th>Status</th></tr>
[Extract HIGH/LOW values]
</table>

<h2>6) BE WELL SERVICES</h2>
Brief recommendations.

Return clean HTML only.`
      }]
    })
  });

  if (!claudeRes.ok) {
    throw new Error('Claude API failed');
  }

  const result = await claudeRes.json();
  return result?.content?.[0]?.text || '<p>Analysis failed</p>';
}