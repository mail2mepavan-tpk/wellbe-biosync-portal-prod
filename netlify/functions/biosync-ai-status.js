const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  // Handle both GET with query params and POST with body
  let job_id = null;
  
  if (event.httpMethod === 'GET') {
    job_id = (event.queryStringParameters && event.queryStringParameters.job_id) || null;
  } else if (event.httpMethod === 'POST') {
    const body = JSON.parse(event.body || '{}');
    job_id = body.job_id || body.jobId || null;
  }
  
  if (!job_id) return { statusCode: 400, body: JSON.stringify({ error: 'job_id required' }) };
  
  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data: job } = await sb.from('biosync_ai_jobs').select('*').eq('id', job_id).single();
  let report = null;
  if (job?.report_id) {
    const r = await sb.from('biosync_reports').select('id,clinical_analysis').eq('id', job.report_id).single();
    report = r.data || null;
  }
  return { statusCode: 200, body: JSON.stringify({ job, report }) };
};