const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method Not Allowed' });
  }
  
  const { report_id } = JSON.parse(event.body || '{}');
  if (!report_id) {
    return jsonResponse(400, { error: 'report_id required' });
  }

  const supabase = createClient(
    process.env.SUPABASE_URL, 
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  console.log('[BIOSYNC-ASYNC] Creating job for report:', report_id);

  // Create job row
  const { data, error } = await supabase
    .from('biosync_ai_jobs')
    .insert({ 
      report_id, 
      status: 'queued',
      created_at: new Date().toISOString()
    })
    .select('id')
    .single();
    
  if (error) {
    console.error('[BIOSYNC-ASYNC] Job creation error:', error);
    return jsonResponse(500, { error: error.message });
  }

  console.log('[BIOSYNC-ASYNC] Job created:', data.id);

  // Kick off background worker (fire-and-forget)
  const workerUrl = `${process.env.URL || 'https://bewelllifestylecenters.com'}/.netlify/functions/biosync-ai-worker-background`;
  
  fetch(workerUrl, {
    method: 'POST', 
    headers: { 'content-type': 'application/json' }, 
    body: JSON.stringify({ job_id: data.id })
  }).catch(err => {
    console.log('[BIOSYNC-ASYNC] Worker dispatch (fire-and-forget):', err.message);
  });

  return jsonResponse(202, { 
    success: true, 
    job_id: data.id,
    message: 'AI analysis started. Check status for results.'
  });
};

function jsonResponse(code, body) { 
  return { 
    statusCode: code, 
    headers: { 'content-type': 'application/json' }, 
    body: JSON.stringify(body) 
  }; 
}