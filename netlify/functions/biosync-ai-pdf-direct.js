const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST' && event.httpMethod !== 'GET') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { report_id: bodyReportId } = event.body ? JSON.parse(event.body) : {};
    const report_id = bodyReportId || event.queryStringParameters?.report_id;
    if (!report_id) return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };

    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

    // 1) Get report data
    const { data: report, error: reportErr } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();
      
    if (reportErr || !report) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Report not found' }) };
    }

    // 2) Get files and find the PDF
    const { data: files, error: filesErr } = await supabase
      .from('biosync_uploaded_files')
      .select('id, file_name, bucket_name, file_path, file_url, mime_type')
      .eq('report_id', report_id)
      .order('created_at', { ascending: false });

    if (filesErr) throw new Error(`files query failed: ${filesErr.message}`);
    
    console.log(`Found ${files?.length || 0} files for report ${report_id}`);
    files?.forEach(f => console.log(`- ${f.file_name} (${f.file_type}): ${f.file_url}`));
    
    const pdf = (files || []).find(f =>
      (f.mime_type && f.mime_type.includes('pdf')) ||
      (f.file_name && f.file_name.toLowerCase().endsWith('.pdf'))
    );
    
    if (!pdf) return { statusCode: 404, body: JSON.stringify({ error: 'No PDF found for this report' }) };

    // 3) Download the PDF from Storage using bucket_name + file_path
    let bucket = pdf.bucket_name;
    let path = pdf.file_path;

    // Fallback: try to parse from file_url if bucket/path not stored
    if ((!bucket || !path) && pdf.file_url) {
      // Example public URL: https://<proj>.supabase.co/storage/v1/object/public/<bucket>/<path...>
      const m = pdf.file_url.match(/storage\/v1\/object\/(?:public|sign\/[\w-]+\/)?([^/]+)\/(.+)$/);
      if (m) { 
        bucket = bucket || m[1]; 
        path = path || decodeURIComponent(m[2]); // Decode the path in case it has URL-encoded spaces
      }
    }

    if (!bucket || !path) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing bucket/path for PDF', pdf }) };
    }

    console.log(`Downloading PDF from bucket: ${bucket}, path: ${path}`);
    
    const { data: blob, error: dlErr } = await supabase.storage.from(bucket).download(path);
    if (dlErr) throw new Error(`storage download failed: ${dlErr.message}`);
    if (!blob) throw new Error('Empty PDF blob');

    // Convert to base64
    const arrayBuffer = await blob.arrayBuffer();
    const pdfBase64 = Buffer.from(arrayBuffer).toString('base64');
    console.log(`PDF converted to base64, length: ${pdfBase64.length}`);

    // 4) Call Anthropic with the PDF
    if (!process.env.ANTHROPIC_API_KEY) {
      return { statusCode: 500, body: JSON.stringify({ error: 'ANTHROPIC_API_KEY missing' }) };
    }

    const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const systemPrompt = `You are analyzing a lab report PDF. Extract ALL lab values with their exact results, units, and reference ranges. 
Identify all HIGH and LOW values. Provide a comprehensive summary of abnormal findings.
Be specific - list exact values, not generic statements.`;

    console.log('Calling Claude with PDF...');
    
    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 3000,
      temperature: 0,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Patient: ${report.patient_name}
Goals: ${report.form_data?.primary_goals || 'Not specified'}
Medications: ${report.form_data?.medications || 'None'}

Please analyze the attached lab report PDF and provide:
1. Summary of ALL abnormal findings with specific values
2. Complete table of all lab tests
3. Clinical significance
4. Recommendations based on actual results`
          },
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: 'application/pdf',
              data: pdfBase64
            }
          }
        ]
      }]
    });

    // 5) Extract the response
    const analysisText = message.content[0].text;
    console.log('Claude analysis complete');

    // 6) Format as BioSync HTML
    const html = `
<div class="ai-clinical-analysis" style="font-family: Arial, sans-serif;">
  <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1;">BioSync AI Clinical Analysis</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Method:</strong> Direct PDF Analysis from Supabase Storage</p>
    <p><strong>PDF File:</strong> ${pdf.file_name}</p>
  </div>

  <div style="background: #fff; padding: 20px; border-radius: 8px;">
    ${analysisText.replace(/\n/g, '<br>')}
  </div>

  <div style="background: #f3f4f6; padding: 12px; border-radius: 6px; margin-top: 20px;">
    <p style="color: #6b7280; font-size: 0.9em;">
      <strong>Source:</strong> Analysis generated from ${pdf.file_name} stored in ${bucket}/${path}
    </p>
  </div>
</div>`;

    // 7) Save to biosync_reports
    const { error: upErr } = await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: html,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI Direct PDF (Supabase Storage)',
        report_status: 'generated'
      })
      .eq('id', report_id);

    if (upErr) throw new Error(`report update failed: ${upErr.message}`);

    return {
      statusCode: 200,
      body: JSON.stringify({ 
        success: true, 
        message: 'PDF analyzed successfully',
        file: { 
          name: pdf.file_name, 
          bucket, 
          path,
          size: pdfBase64.length 
        } 
      })
    };
    
  } catch (err) {
    console.error('PDF Analysis Error:', err);
    return { 
      statusCode: 500, 
      body: JSON.stringify({ error: err.message || 'Failed to analyze PDF' }) 
    };
  }
};