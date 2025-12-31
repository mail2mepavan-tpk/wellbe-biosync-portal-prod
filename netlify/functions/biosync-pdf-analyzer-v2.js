const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');

exports.handler = async (event) => {
  try {
    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
    }

    const { report_id } = JSON.parse(event.body || '{}');
    if (!report_id) {
      return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };
    }

    console.log('[PDF-ANALYZER] start', { report_id });

    // 1) Supabase client from env; hard-fail if missing
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return { statusCode: 500, body: JSON.stringify({ error: 'Supabase env vars missing' }) };
    }
    
    const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

    // Get report data first
    const { data: report, error: reportErr } = await sb
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();
      
    if (reportErr || !report) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Report not found' }) };
    }

    // 2) Fetch files for this report
    const { data: files, error: filesErr } = await sb
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id)
      .order('created_at', { ascending: false });

    if (filesErr) {
      console.error('[PDF-ANALYZER] Files query error:', filesErr);
      return { statusCode: 500, body: JSON.stringify({ error: 'Files query failed' }) };
    }
    if (!files || files.length === 0) {
      console.log('[PDF-ANALYZER] No files found for report', report_id);
      return { statusCode: 404, body: JSON.stringify({ error: 'No files found' }) };
    }

    // 3) Pick a PDF and resolve URL → if public fetch fails, create signed URL
    const pdf = files.find(f =>
      (f.file_name || '').toLowerCase().endsWith('.pdf') ||
      (f.file_type || '').includes('pdf') ||
      (f.mime_type || '').includes('pdf')
    ) || files[0];

    let pdfUrl = pdf.file_url || pdf.public_url || pdf.url || null;
    let bucket = null, path = null;
    if (pdfUrl && pdfUrl.includes('/storage/v1/object/public/')) {
      const m = pdfUrl.match(/\/storage\/v1\/object\/public\/([^\/]+)\/(.+)$/);
      if (m) { bucket = m[1]; path = decodeURIComponent(m[2]); }
    }

    const tryFetch = async (url) => {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`Fetch ${r.status} ${r.statusText}`);
      const ab = await r.arrayBuffer();
      return Buffer.from(ab);
    };

    let pdfBytes = null;
    try {
      if (!pdfUrl) throw new Error('No public URL');
      pdfBytes = await tryFetch(pdfUrl);
    } catch (e) {
      console.warn('[PDF-ANALYZER] Public fetch failed, trying signed URL', e.message);
      if (bucket && path) {
        const { data: signed, error: signErr } = await sb.storage.from(bucket).createSignedUrl(path, 600);
        if (signErr || !signed?.signedUrl) {
          console.error('[PDF-ANALYZER] Signed URL failed', signErr);
          return { statusCode: 502, body: JSON.stringify({ error: 'PDF fetch failed' }) };
        }
        pdfBytes = await tryFetch(signed.signedUrl);
      } else {
        return { statusCode: 502, body: JSON.stringify({ error: 'PDF URL not resolvable' }) };
      }
    }

    // Quick validation
    if (!pdfBytes || pdfBytes.length < 8 || !pdfBytes.slice(0,4).equals(Buffer.from('%PDF'))) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid PDF content' }) };
    }

    console.log(`[PDF-ANALYZER] Got ${pdfBytes.length} bytes of valid PDF`);

    // 4) Send to Claude
    if (!process.env.ANTHROPIC_API_KEY) {
      return { statusCode: 500, body: JSON.stringify({ error: 'ANTHROPIC_API_KEY not configured' }) };
    }

    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });

    const formData = report.form_data || {};
    const base64 = pdfBytes.toString('base64');

    console.log('[PDF-ANALYZER] Calling Claude...');
    
    // Claude now supports PDFs through the beta header
    const message = await anthropic.beta.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 3000,
      temperature: 0,
      betas: ['pdfs-2024-09-25'],
      system: `You are analyzing lab results. Extract ALL lab values and provide clinical analysis.
Return a structured analysis with:
1. Complete lab results table with values, units, and reference ranges
2. All HIGH and LOW values clearly marked
3. Clinical significance of abnormal results
4. Specific recommendations`,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Patient: ${report.patient_name}
Goals: ${formData.primary_goals || 'Not specified'}
Medications: ${formData.medications || 'None'}

Analyze the attached lab report and extract ALL values.`
          },
          {
            type: 'document',
            source: {
              type: 'base64',
              media_type: 'application/pdf',
              data: base64
            }
          }
        ]
      }]
    });

    const analysis = message.content[0].text;
    
    // Format as HTML
    const html = `
<div class="biosync-ai-analysis">
  <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1;">BioSync AI Lab Analysis</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Source:</strong> ${pdf.file_name}</p>
  </div>
  
  <div style="white-space: pre-line;">
    ${analysis}
  </div>
</div>`;

    // Update report
    await sb
      .from('biosync_reports')
      .update({
        clinical_analysis: html,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'Claude AI',
        report_status: 'generated'
      })
      .eq('id', report_id);

    return { 
      statusCode: 200, 
      body: JSON.stringify({ 
        success: true, 
        bytes: pdfBytes.length,
        message: 'PDF analyzed successfully'
      }) 
    };

  } catch (err) {
    console.error('[PDF-ANALYZER] Uncaught error', err);
    return { 
      statusCode: 500, 
      body: JSON.stringify({ 
        error: 'Analyzer crashed', 
        details: String(err?.message || err) 
      }) 
    };
  }
};