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

  console.log('[BIOSYNC-ASYNC-V5] Creating job for report:', report_id);

  // Create job in queued state
  const { data: job, error } = await supabase
    .from('biosync_ai_jobs')
    .insert({ 
      report_id, 
      status: 'queued',
      created_at: new Date().toISOString()
    })
    .select('id')
    .single();
    
  if (error) {
    console.error('[BIOSYNC-ASYNC-V5] Job creation error:', error);
    return jsonResponse(500, { error: error.message });
  }

  console.log('[BIOSYNC-ASYNC-V5] Job created:', job.id);

  // Try multiple background worker endpoints
  const workers = [
    'biosync-process-job-background',  // New fixed version
    'biosync-ai-worker-background',    // Current version
    'biosync-ai-run-background'        // Original version
  ];

  const origin = process.env.URL || 'https://bewelllifestylecenters.com';
  let workerTriggered = false;

  for (const worker of workers) {
    try {
      console.log(`[BIOSYNC-ASYNC-V5] Attempting to trigger ${worker}`);
      
      const response = await fetch(`${origin}/.netlify/functions/${worker}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: job.id })
      });

      if (response.ok) {
        console.log(`[BIOSYNC-ASYNC-V5] Successfully triggered ${worker}`);
        workerTriggered = true;
        break;
      } else {
        console.log(`[BIOSYNC-ASYNC-V5] ${worker} returned ${response.status}`);
      }
    } catch (err) {
      console.log(`[BIOSYNC-ASYNC-V5] ${worker} error:`, err.message);
    }
  }

  if (!workerTriggered) {
    console.error('[BIOSYNC-ASYNC-V5] Failed to trigger any background worker');
    
    // Update job to error state
    await supabase
      .from('biosync_ai_jobs')
      .update({
        status: 'error',
        error_detail: 'Failed to start background worker',
        finished_at: new Date().toISOString()
      })
      .eq('id', job.id);

    return jsonResponse(500, {
      error: 'Failed to start background processing',
      job_id: job.id
    });
  }

  return jsonResponse(202, { 
    success: true, 
    job_id: job.id,
    message: 'AI analysis started. Check status for results.'
  });
};

function jsonResponse(code, body) { 
  return { 
    statusCode: code, 
    headers: { 'Content-Type': 'application/json' }, 
    body: JSON.stringify(body) 
  }; 
}