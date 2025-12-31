const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method Not Allowed' });

  const { report_id, reportId } = JSON.parse(event.body || '{}');
  const finalReportId = report_id || reportId;
  
  if (!finalReportId) return json(400, { error: 'report_id required' });

  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  // Create job
  const ins = await sb.from('biosync_ai_jobs')
    .insert({ report_id: finalReportId, status: 'queued' })
    .select('id')
    .single();
  if (ins.error) return json(500, { error: ins.error.message });

  // Call the FIXED background worker
  const origin = process.env.URL || 'https://bewelllifestylecenters.com';
  const r = await fetch(`${origin}/.netlify/functions/biosync-ai-run-background-fixed`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ job_id: ins.data.id })
  });
  
  if (!r.ok) {
    console.error('Failed to start background worker:', await r.text());
    return json(500, { error: 'failed to start background worker' });
  }

  return json(202, { success: true, job_id: ins.data.id });
};

function json(code, body) { 
  return { 
    statusCode: code, 
    headers: { 'content-type': 'application/json' }, 
    body: JSON.stringify(body) 
  }; 
}