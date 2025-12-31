const { createClient } = require('@supabase/supabase-js');
const Anthropic = require('@anthropic-ai/sdk');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const { report_id } = JSON.parse(event.body || '{}');
  if (!report_id) {
    return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };
  }

  console.log(`[PDF-ANALYZER] Starting analysis for report: ${report_id}`);
  console.log(`[PDF-ANALYZER] Request body:`, event.body);

  try {
    const sb = createClient(
      process.env.SUPABASE_URL, 
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // 1) Get report data
    const { data: report, error: reportErr } = await sb
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();

    if (reportErr || !report) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Report not found' }) };
    }

    // 2) Get uploaded files
    const { data: files, error: filesErr } = await sb
      .from('biosync_uploaded_files')
      .select('*')  // Get all columns to see what's available
      .eq('report_id', report_id)
      .order('created_at', { ascending: false });

    if (filesErr) {
      console.error('[PDF-ANALYZER] Files query error:', filesErr);
      return { statusCode: 500, body: JSON.stringify({ error: 'Files query failed', details: filesErr.message }) };
    }
    
    if (!files || files.length === 0) {
      console.log('[PDF-ANALYZER] No files found for report:', report_id);
      return { statusCode: 404, body: JSON.stringify({ error: 'No files found', report_id }) };
    }

    // Find PDF
    const pdf = files.find(f => 
      (f.file_name || '').toLowerCase().endsWith('.pdf') ||
      (f.file_name || '').toLowerCase().includes('lab')
    );

    if (!pdf) {
      return { statusCode: 404, body: JSON.stringify({ error: 'No PDF found' }) };
    }

    console.log(`[PDF-ANALYZER] Found PDF: ${pdf.file_name} (${pdf.file_size} bytes)`);

    // 3) Build the correct URL for fetching
    let pdfUrl = pdf.file_url;
    
    // Parse bucket and path from the URL if needed
    let bucket = null;
    let path = null;
    
    if (pdfUrl && pdfUrl.includes('/storage/v1/object/public/')) {
      const match = pdfUrl.match(/\/storage\/v1\/object\/public\/([^\/]+)\/(.+)$/);
      if (match) {
        bucket = match[1];
        path = decodeURIComponent(match[2]);
      }
    }

    if (!pdfUrl) {
      return { statusCode: 400, body: JSON.stringify({ error: 'No valid PDF URL' }) };
    }

    console.log(`[PDF-ANALYZER] Downloading from: ${pdfUrl}`);

    // 4) Download PDF bytes
    const pdfResponse = await fetch(pdfUrl);
    if (!pdfResponse.ok) {
      console.error(`[PDF-ANALYZER] Download failed: ${pdfResponse.status} ${pdfResponse.statusText}`);
      
      // Try signed URL if public URL fails
      if (bucket && path) {
        console.log(`[PDF-ANALYZER] Trying signed URL for bucket: ${bucket}, path: ${path}`);
        const { data: signedData, error: signErr } = await sb.storage
          .from(bucket)
          .createSignedUrl(path, 600); // 10 minute expiry
        
        if (!signErr && signedData?.signedUrl) {
          const signedResponse = await fetch(signedData.signedUrl);
          if (signedResponse.ok) {
            const arrayBuffer = await signedResponse.arrayBuffer();
            const pdfBuffer = Buffer.from(arrayBuffer);
            console.log(`[PDF-ANALYZER] Downloaded via signed URL: ${pdfBuffer.length} bytes`);
            return analyzeWithClaude(pdfBuffer, report, pdf.file_name, sb, report_id);
          }
        }
      }
      
      return { statusCode: 502, body: JSON.stringify({ error: `PDF download failed: ${pdfResponse.status}` }) };
    }

    const arrayBuffer = await pdfResponse.arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuffer);
    
    // Verify it's a PDF
    const pdfHeader = pdfBuffer.slice(0, 5).toString();
    console.log(`[PDF-ANALYZER] Downloaded ${pdfBuffer.length} bytes, header: ${pdfHeader}`);
    
    if (!pdfHeader.startsWith('%PDF')) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Downloaded file is not a PDF' }) };
    }

    // 5) Analyze with Claude
    return analyzeWithClaude(pdfBuffer, report, pdf.file_name, sb, report_id);

  } catch (error) {
    console.error('[PDF-ANALYZER] Error:', error);
    return { 
      statusCode: 500, 
      body: JSON.stringify({ 
        error: error.message,
        stack: error.stack 
      }) 
    };
  }
};

async function analyzeWithClaude(pdfBuffer, report, fileName, sb, reportId) {
  console.log(`[PDF-ANALYZER] Sending ${pdfBuffer.length} bytes to Claude...`);
  
  const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY
  });

  const formData = report.form_data || {};

  const systemPrompt = `You are analyzing lab results for BioSync. Extract ALL lab values and provide clinical analysis.

Return ONLY valid JSON with this exact structure:
{
  "patient_summary": {
    "patient": "patient name",
    "age": "age if available",
    "report_date": "date from PDF"
  },
  "lab_results": {
    "labs": [
      {
        "test_name": "exact test name",
        "value": "numeric value",
        "unit": "unit",
        "reference_range": "range",
        "flag": "high/low/normal"
      }
    ],
    "notes": "any additional lab notes"
  },
  "clinical_overview": {
    "abnormal_values": "List ALL high/low values with exact numbers",
    "key_findings": "Main clinical findings",
    "immediate_concerns": "Any critical values"
  },
  "recommendations": [
    "Specific recommendation 1",
    "Specific recommendation 2"
  ]
}`;

  try {
    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 4096,
      temperature: 0,
      system: systemPrompt,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Patient: ${report.patient_name}
Goals: ${formData.primary_goals || 'Not specified'}
Current Medications: ${formData.medications || 'None'}

Analyze the attached lab PDF and extract ALL values. Return ONLY valid JSON.`
          },
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: 'application/pdf',
              data: pdfBuffer.toString('base64')
            }
          }
        ]
      }]
    });

    const rawResponse = message.content[0]?.text || '{}';
    console.log(`[PDF-ANALYZER] Claude responded with ${rawResponse.length} chars`);

    // Parse JSON
    let analysisData;
    try {
      analysisData = JSON.parse(rawResponse);
    } catch (parseErr) {
      console.error('[PDF-ANALYZER] JSON parse failed:', parseErr);
      // Try to extract JSON from the response
      const jsonMatch = rawResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysisData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Claude did not return valid JSON');
      }
    }

    // Render HTML
    const html = renderBioSyncAnalysis(analysisData, report, fileName);

    // Save to database
    const { error: updateErr } = await sb
      .from('biosync_reports')
      .update({
        clinical_analysis: html,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'Claude AI (PDF Analysis)',
        report_status: 'generated'
      })
      .eq('id', reportId);

    if (updateErr) {
      throw new Error(`Database update failed: ${updateErr.message}`);
    }

    return { 
      statusCode: 200, 
      body: JSON.stringify({ 
        success: true,
        message: 'PDF analyzed successfully',
        bytes_processed: pdfBuffer.length,
        lab_count: analysisData.lab_results?.labs?.length || 0
      }) 
    };

  } catch (claudeError) {
    console.error('[PDF-ANALYZER] Claude error:', claudeError);
    
    // If Claude is overloaded, return a message to try again
    if (claudeError.status === 529) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          success: false,
          error: 'AI service temporarily overloaded',
          retry: true,
          bytes_downloaded: pdfBuffer.length
        })
      };
    }
    
    throw claudeError;
  }
}

function renderBioSyncAnalysis(data, report, fileName) {
  const d = data || {};
  const labs = d.lab_results?.labs || [];
  
  return `
<div class="biosync-ai-analysis" style="font-family: Arial, sans-serif;">
  <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1; margin: 0 0 10px 0;">BioSync AI Lab Analysis</h2>
    <p style="margin: 5px 0;"><strong>Patient:</strong> ${esc(report.patient_name)}</p>
    <p style="margin: 5px 0;"><strong>Analysis Date:</strong> ${new Date().toLocaleString()}</p>
    <p style="margin: 5px 0;"><strong>Source File:</strong> ${esc(fileName)}</p>
  </div>

  ${d.clinical_overview?.immediate_concerns ? `
  <div style="background: #fee2e2; border: 2px solid #dc2626; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h3 style="color: #dc2626; margin: 0 0 10px 0;">⚠️ Immediate Attention Required</h3>
    <p style="margin: 0;">${esc(d.clinical_overview.immediate_concerns)}</p>
  </div>
  ` : ''}

  <div style="background: white; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h3 style="color: #1f2937; margin: 0 0 15px 0;">Lab Results Summary</h3>
    
    ${d.clinical_overview?.abnormal_values ? `
    <div style="background: #fef3c7; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
      <h4 style="color: #92400e; margin: 0 0 10px 0;">Abnormal Values</h4>
      <p style="margin: 0; white-space: pre-line;">${esc(d.clinical_overview.abnormal_values)}</p>
    </div>
    ` : ''}

    ${labs.length > 0 ? `
    <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
      <thead>
        <tr style="background: #f3f4f6;">
          <th style="padding: 8px; text-align: left; border-bottom: 2px solid #e5e7eb;">Test</th>
          <th style="padding: 8px; text-align: left; border-bottom: 2px solid #e5e7eb;">Value</th>
          <th style="padding: 8px; text-align: left; border-bottom: 2px solid #e5e7eb;">Range</th>
          <th style="padding: 8px; text-align: left; border-bottom: 2px solid #e5e7eb;">Flag</th>
        </tr>
      </thead>
      <tbody>
        ${labs.map(lab => `
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${esc(lab.test_name)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${esc(lab.value)} ${esc(lab.unit)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${esc(lab.reference_range)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">
              ${lab.flag === 'high' ? '<span style="color: #dc2626; font-weight: bold;">HIGH</span>' :
                lab.flag === 'low' ? '<span style="color: #2563eb; font-weight: bold;">LOW</span>' :
                '<span style="color: #059669;">Normal</span>'}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    ` : '<p>No lab values extracted from PDF.</p>'}
  </div>

  ${d.clinical_overview?.key_findings ? `
  <div style="background: white; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h3 style="color: #1f2937; margin: 0 0 15px 0;">Clinical Findings</h3>
    <p style="white-space: pre-line;">${esc(d.clinical_overview.key_findings)}</p>
  </div>
  ` : ''}

  ${d.recommendations?.length > 0 ? `
  <div style="background: white; border: 1px solid #e5e7eb; padding: 20px; border-radius: 8px;">
    <h3 style="color: #1f2937; margin: 0 0 15px 0;">Recommendations</h3>
    <ul>
      ${d.recommendations.map(rec => `<li style="margin-bottom: 8px;">${esc(rec)}</li>`).join('')}
    </ul>
  </div>
  ` : ''}

  <div style="background: #f3f4f6; padding: 15px; border-radius: 6px; margin-top: 20px;">
    <p style="color: #6b7280; font-size: 0.9em; margin: 0;">
      This AI-generated analysis is for informational purposes only. 
      Please consult with your healthcare provider for medical decisions.
    </p>
  </div>
</div>`;
}

function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}