const { createClient } = require('@supabase/supabase-js');
const pdf = require('pdf-parse');

// IMPORTANT: background function runs to completion even if long.
// We do NOT return early. We do NOT "fire and forget".
exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;

  // Accept both direct report_id or an existing job_id
  const { report_id, job_id } = JSON.parse(event.body || '{}');
  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  // Resolve report
  let reportId = report_id;
  if (!reportId && job_id) {
    const j = await sb.from('biosync_ai_jobs').select('report_id').eq('id', job_id).single();
    reportId = j.data?.report_id;
  }
  if (!reportId) return done(400, { error: 'report_id or job_id required' });

  // Mark job running (create one if absent)
  let jobId = job_id;
  if (!jobId) {
    const ins = await sb.from('biosync_ai_jobs')
      .insert({ report_id: reportId, status: 'running', started_at: new Date().toISOString() })
      .select('id').single();
    jobId = ins.data.id;
  } else {
    await sb.from('biosync_ai_jobs').update({
      status: 'running', started_at: new Date().toISOString()
    }).eq('id', jobId);
  }

  try {
    // 1) Load PDF
    const files = await sb.from('biosync_uploaded_files')
      .select('file_name,file_url,file_path,metadata')
      .eq('report_id', reportId)
      .order('created_at', { ascending: false });
    const pdfFile = (files.data || []).find(f => (f.file_name || '').toLowerCase().endsWith('.pdf'));
    if (!pdfFile) { await finish('No PDF attached.', 0); return done(200, { ok: true }); }

    const url =
      (pdfFile.file_url && pdfFile.file_url.startsWith('http')) ? pdfFile.file_url :
      (pdfFile.metadata?.public_url && pdfFile.metadata.public_url.startsWith('http')) ? pdfFile.metadata.public_url :
      (pdfFile.file_path ? `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${encodeURI(pdfFile.file_path)}` : null);

    if (!url) { await finish('PDF URL could not be resolved.', 0); return done(200, { ok: true }); }

    const res = await fetch(url);
    if (!res.ok) { await error(`fetch ${res.status}`); return done(200, { ok: false }); }

    const ab = await res.arrayBuffer();
    const parsed = await pdf(Buffer.from(ab));
    const pdfText = (parsed.text || '').trim();

    if (!pdfText || pdfText.length < 40) { await finish('PDF parsed but had no readable text.', 0); return done(200, { ok: true }); }

    // 2) Call Claude EXACTLY like TT (text-in). This is faster + reliable.
    const promptHead =
`From the lab report text below:
- Extract ALL analytes as a table: Test | Result | Units | Reference | Flag
- Then provide concise clinical notes focused on highs/lows relevant to BioSync.
- Output CLEAN, MINIMAL HTML only.`;

    const chunks = chunk(pdfText, 12000);
    const body = {
      model: 'claude-3-5-sonnet-latest',
      max_tokens: 2000,
      temperature: 0.2,
      messages: [{
        role: 'user',
        content: [{ type: 'text', text: promptHead }, ...chunks.map(t => ({ type: 'text', text: t }))]
      }]
    };

    const ai = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(body)
    });
    if (!ai.ok) { await error(`ai ${ai.status}`); return done(200, { ok: false }); }
    const out = await ai.json();
    const html = (out?.content?.[0]?.text || '').trim() || '<p>No analysis returned.</p>';

    // 3) Save into BioSync exactly where the editor expects
    await sb.from('biosync_reports').update({
      clinical_analysis: html,
      clinical_analysis_by: 'HALO AI',
      clinical_analysis_generated_at: new Date().toISOString(),
      report_status: 'generated'
    }).eq('id', reportId);

    await sb.from('biosync_ai_jobs').update({
      status: 'done', documents_analyzed: 1, finished_at: new Date().toISOString()
    }).eq('id', jobId);

    return done(200, { ok: true, report_id: reportId, job_id: jobId });

  } catch (e) {
    await sb.from('biosync_ai_jobs').update({
      status: 'error', error_detail: String(e), finished_at: new Date().toISOString()
    }).eq('id', jobId);
    return done(200, { ok: false, error: String(e) });
  }

  async function finish(msg, docs) {
    await sb.from('biosync_ai_jobs').update({
      status: 'done', documents_analyzed: docs, finished_at: new Date().toISOString()
    }).eq('id', jobId);
  }

  async function error(err) {
    await sb.from('biosync_ai_jobs').update({
      status: 'error', error_detail: err, finished_at: new Date().toISOString()
    }).eq('id', jobId);
  }

  function done(code, body) { 
    return { 
      statusCode: code, 
      headers: { 'content-type': 'application/json' }, 
      body: JSON.stringify(body) 
    }; 
  }
  
  function chunk(s, n) { 
    const a = []; 
    for (let i = 0; i < s.length; i += n) {
      a.push(s.slice(i, i + n)); 
    }
    return a; 
  }
};