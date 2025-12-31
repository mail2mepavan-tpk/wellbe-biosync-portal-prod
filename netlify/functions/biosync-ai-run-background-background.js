const { createClient } = require('@supabase/supabase-js');
const pdfParse = require('pdf-parse');

async function fetchAsBase64(url) {
  const resp = await fetch(url, { redirect: 'follow' });
  if (!resp.ok) throw new Error(`Fetch failed ${resp.status} ${resp.statusText}`);
  const ab = await resp.arrayBuffer();
  return Buffer.from(ab).toString('base64');
}

function safeJson(text) { 
  try { 
    return JSON.parse(text); 
  } catch { 
    return { raw: text }; 
  } 
}

exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  try {
    const { job_id, report_id } = JSON.parse(event.body || '{}');
    const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

    // Load job
    let job;
    if (job_id) {
      const j = await sb.from('biosync_ai_jobs').select('*').eq('id', job_id).single();
      job = j.data;
    }
    const rid = report_id || job?.report_id;
    if (!rid) throw new Error('report_id missing');

    // Mark running
    await sb.from('biosync_ai_jobs').update({ status: 'running', started_at: new Date().toISOString() }).eq('id', job_id);

    // Load report + files
    const rep = await sb.from('biosync_reports').select('*').eq('id', rid).single();
    const report = rep.data;
    const filesRes = await sb.from('biosync_uploaded_files')
      .select('id,file_name,file_url,file_path,metadata')
      .eq('report_id', rid);
    const files = (filesRes.data || []).filter(f => f.file_name?.toLowerCase().endsWith('.pdf'));
    if (!files.length) throw new Error('No PDFs found for report');

    // Build direct URLs (prefer file_url, else construct)
    const directUrl = (f) =>
      (f.file_url && f.file_url.startsWith('http'))
        ? f.file_url
        : `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${encodeURI(f.file_path || '')}`;

    // Try text-first; fallback to vision
    let extracted = '';
    const base64Docs = [];
    let docsAnalyzed = 0;

    for (const f of files) {
      const url = directUrl(f);
      // Attempt text extract (fast path)
      try {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error('pdf fetch failed');
        const ab = await resp.arrayBuffer();
        const buf = Buffer.from(ab);
        const parsed = await pdfParse(buf).catch(() => null);
        const text = parsed?.text?.trim() || '';
        if (text.length > 500) {
          extracted += `\n\n=== FILE: ${f.file_name} ===\n${text}`;
          docsAnalyzed++;
          continue;
        }
      } catch { /* ignore and fallback */ }

      // Fallback: send the actual PDF as document to the model
      const b64 = await fetchAsBase64(url);
      base64Docs.push({ filename: f.file_name, base64: b64, media_type: 'application/pdf' });
      docsAnalyzed++;
    }

    // Build prompt/content
    const system = `You are a clinical assistant. Extract actual lab values (name, value, unit, reference range, H/L flags) from the provided content. Output an HTML report with a Labs table and interpretations.`;
    const userBlocks = [];

    if (extracted) {
      userBlocks.push({ type: 'text', text: `Extract lab values from the following text:\n${extracted.slice(0, 150000)}` });
    }
    for (const d of base64Docs) {
      userBlocks.push({
        type: 'image',
        source: { type: 'base64', media_type: d.media_type, data: d.base64 }
      });
    }

    if (userBlocks.length === 0) throw new Error('No content to analyze');

    // === CALL YOUR MODEL HERE ===
    // Example Anthropic Messages:
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20240620',
        max_tokens: 2000,
        system,
        messages: [{ role: 'user', content: userBlocks }]
      })
    });

    const textResp = await res.text();
    const data = safeJson(textResp);
    const aiHtml =
      data?.content?.[0]?.type === 'text' ? data.content[0].text :
      data?.raw || '<p>AI returned no content.</p>';

    // Save to report
    await sb.from('biosync_reports').update({
      clinical_analysis: aiHtml,
      clinical_analysis_generated_at: new Date().toISOString(),
      clinical_analysis_by: 'AI (PDF vision/text hybrid)',
      report_status: 'generated'
    }).eq('id', rid);

    // Finalize job
    await sb.from('biosync_ai_jobs').update({
      status: 'done',
      finished_at: new Date().toISOString(),
      documents_analyzed: docsAnalyzed
    }).eq('id', job_id);

    return { statusCode: 200, body: JSON.stringify({ ok: true, documents_analyzed: docsAnalyzed }) };
  } catch (e) {
    try {
      const { job_id } = JSON.parse(event.body || '{}');
      if (job_id) {
        const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
        await sb.from('biosync_ai_jobs').update({
          status: 'error', error_detail: e.message, finished_at: new Date().toISOString()
        }).eq('id', job_id);
      }
    } catch {}
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};