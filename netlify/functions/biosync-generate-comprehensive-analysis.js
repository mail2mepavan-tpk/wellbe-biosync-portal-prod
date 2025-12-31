const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }
  try {
    const { report_id, reportId } = JSON.parse(event.body || '{}');
    const rid = report_id || reportId;
    if (!rid) return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };

    const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    const { data: job, error } = await sb.from('biosync_ai_jobs').insert({
      report_id: rid, status: 'queued', documents_analyzed: 0
    }).select('id').single();
    if (error) throw error;

    // Try to process immediately in a fire-and-forget way
    const origin = process.env.URL || 'https://bewelllifestylecenters.com';
    fetch(`${origin}/.netlify/functions/biosync-process-pdf-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_id: job.id })
    }).catch(err => {
      console.log('Fire-and-forget processing started');
    });

    return {
      statusCode: 202,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, job_id: job.id })
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};