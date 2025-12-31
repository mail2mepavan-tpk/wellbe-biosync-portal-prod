const { createClient } = require('@supabase/supabase-js');
const pdf = require('pdf-parse');

exports.handler = async (event, context) => {
  // Background function returns immediately to the caller
  context.callbackWaitsForEmptyEventLoop = false;

  const { job_id } = JSON.parse(event.body || '{}');
  if (!job_id) {
    return { statusCode: 200, body: 'ok' };
  }

  console.log('[BIOSYNC-WORKER] Starting job:', job_id);

  const supabase = createClient(
    process.env.SUPABASE_URL, 
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  
  // Helper to update job status
  const updateJob = (patch) => supabase
    .from('biosync_ai_jobs')
    .update(patch)
    .eq('id', job_id);

  try {
    // Mark job as running
    await updateJob({ 
      status: 'running', 
      started_at: new Date().toISOString() 
    });

    // 1) Fetch job + report
    const { data: job, error: jobError } = await supabase
      .from('biosync_ai_jobs')
      .select('report_id')
      .eq('id', job_id)
      .single();
      
    if (jobError || !job) {
      await updateJob({ 
        status: 'error', 
        error_detail: 'Job not found',
        finished_at: new Date().toISOString()
      });
      return { statusCode: 200, body: 'ok' };
    }

    // Get report data
    const { data: report } = await supabase
      .from('biosync_reports')
      .select('form_data')
      .eq('id', job.report_id)
      .single();
      
    const formData = report?.form_data || {};

    // 2) Get uploaded files
    const { data: files } = await supabase
      .from('biosync_uploaded_files')
      .select('file_name, file_url, file_path, metadata, bucket_path')
      .eq('report_id', job.report_id)
      .order('created_at', { ascending: false });

    const pdfFile = (files || []).find(f => 
      (f.file_name || '').toLowerCase().endsWith('.pdf')
    );
    
    if (!pdfFile) {
      console.log('[BIOSYNC-WORKER] No PDF found');
      await finishJob('<p>No PDF file uploaded for analysis.</p>', 0);
      return { statusCode: 200, body: 'ok' };
    }

    // 3) Resolve URL with multiple fallbacks
    const url = 
      (pdfFile.file_url && pdfFile.file_url.startsWith('http')) ? pdfFile.file_url :
      (pdfFile.metadata?.public_url && pdfFile.metadata.public_url.startsWith('http')) ? pdfFile.metadata.public_url :
      (pdfFile.bucket_path ? `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${encodeURI(pdfFile.bucket_path)}` : null) ||
      (pdfFile.file_path ? `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${encodeURI(pdfFile.file_path)}` : null);

    if (!url) {
      console.log('[BIOSYNC-WORKER] Could not resolve PDF URL');
      await finishJob('<p>PDF URL could not be resolved.</p>', 0);
      return { statusCode: 200, body: 'ok' };
    }

    console.log('[BIOSYNC-WORKER] Fetching PDF:', url);

    // 4) Fetch and parse PDF
    const pdfResponse = await fetch(url);
    if (!pdfResponse.ok) {
      await failJob(`PDF fetch failed: ${pdfResponse.status}`);
      return { statusCode: 200, body: 'ok' };
    }
    
    const arrayBuffer = await pdfResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    console.log('[BIOSYNC-WORKER] Parsing PDF...');
    
    let pdfData;
    try {
      pdfData = await pdf(buffer, {
        max: 5, // Process first 5 pages
        version: 'v1.10.100'
      });
    } catch (pdfError) {
      console.error('[BIOSYNC-WORKER] PDF parse error:', pdfError);
      await failJob(`PDF parsing failed: ${pdfError.message}`);
      return { statusCode: 200, body: 'ok' };
    }
    
    const text = pdfData.text || '';
    console.log('[BIOSYNC-WORKER] Extracted text length:', text.length);
    
    if (!text || text.trim().length < 40) {
      await finishJob('<p>PDF parsed but contained no readable text.</p>', 0);
      return { statusCode: 200, body: 'ok' };
    }

    // 5) Call Claude with extracted text
    const analysis = await generateClaudeAnalysis(formData, text);
    
    // 6) Update report with analysis
    await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: analysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI Assistant (Async)',
        report_status: 'generated'
      })
      .eq('id', job.report_id);
    
    await finishJob(analysis, 1);
    console.log('[BIOSYNC-WORKER] Job completed successfully');
    return { statusCode: 200, body: 'ok' };

  } catch (error) {
    console.error('[BIOSYNC-WORKER] Unexpected error:', error);
    await failJob(`Unexpected error: ${error.message}`);
    return { statusCode: 200, body: 'ok' };
  }

  // Helper functions
  async function finishJob(analysis, docsAnalyzed) {
    await updateJob({
      status: 'done',
      documents_analyzed: docsAnalyzed,
      finished_at: new Date().toISOString()
    });
  }

  async function failJob(errorDetail) {
    await updateJob({
      status: 'error',
      error_detail: errorDetail,
      finished_at: new Date().toISOString()
    });
  }
};

async function generateClaudeAnalysis(formData, labText) {
  const patientName = `${formData.first_name || ''} ${formData.last_name || ''}`.trim();
  const age = calculateAge(formData.dob || formData.date_of_birth);
  
  // Split text into chunks if too large
  const chunks = chunkText(labText, 15000);
  const firstChunk = chunks[0] || labText;
  
  const claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-3-5-sonnet-20241022', // Latest fast model
      max_tokens: 3000,
      temperature: 0,
      messages: [{
        role: 'user',
        content: `You are analyzing blood work for a Be Well patient. Extract ALL lab values and create a comprehensive report.

Patient: ${patientName}, Age ${age}
Goals: ${formData.primary_goals || 'Health optimization'}
Medications: ${formData.medications || 'None'}
Supplements: ${formData.supplements || 'None'}

Lab Results Text:
${firstChunk}

Generate a report with these sections using HTML:

<h2>1) PATIENT SUMMARY</h2>
Include name, age, and goals.

<h2>2) INTAKE SNAPSHOT</h2>
Key information in bullet points.

<h2>3) LIFESTYLE & HABITS</h2>
Brief assessment.

<h2>4) CLINICAL OVERVIEW</h2>
Overall health status.

<h2>5) DIAGNOSTIC WORKUP & BLOOD LABS</h2>
CRITICAL: Create a detailed HTML table of ALL lab values found in the text.
<table>
<tr><th>Test Name</th><th>Result</th><th>Reference Range</th><th>Status</th></tr>
[Extract ALL values, especially HIGH/LOW/ABNORMAL ones]
</table>
Add interpretation of findings.

<h2>6) BE WELL SERVICES MAPPING</h2>
Recommend services based on results.

<h2>7) 30-DAY STARTER PLAN</h2>
Initial protocol.

<h2>8) SAFETY & CLEARANCE</h2>
Any contraindications.

<h2>9) FOLLOW-UP & MILESTONES</h2>
Timeline for retest.

Focus on extracting ACTUAL lab values from the text, not placeholders.`
      }]
    })
  });
  
  if (!claudeResponse.ok) {
    const errorText = await claudeResponse.text();
    console.error('[BIOSYNC-WORKER] Claude error:', errorText);
    throw new Error('AI generation failed');
  }
  
  const aiResult = await claudeResponse.json();
  return aiResult?.content?.[0]?.text || generateBasicReport(formData);
}

function calculateAge(dob) {
  if (!dob) return 'Unknown';
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

function chunkText(text, maxLength) {
  const chunks = [];
  for (let i = 0; i < text.length; i += maxLength) {
    chunks.push(text.slice(i, i + maxLength));
  }
  return chunks;
}

function generateBasicReport(formData) {
  const age = calculateAge(formData.dob || formData.date_of_birth);
  
  return `
<h2>1) PATIENT SUMMARY</h2>
<p><strong>Patient:</strong> ${formData.first_name} ${formData.last_name}</p>
<p><strong>Age:</strong> ${age}</p>
<p><strong>Primary Goals:</strong> ${formData.primary_goals || 'Not specified'}</p>

<h2>2) INTAKE SNAPSHOT</h2>
<ul>
  <li><strong>Medications:</strong> ${formData.medications || 'None'}</li>
  <li><strong>Supplements:</strong> ${formData.supplements || 'None'}</li>
</ul>

<h2>3) LIFESTYLE & HABITS</h2>
<p>Based on intake form responses.</p>

<h2>4) CLINICAL OVERVIEW</h2>
<p>Patient seeking comprehensive health optimization.</p>

<h2>5) DIAGNOSTIC WORKUP & BLOOD LABS</h2>
<p>Blood work processing failed. Please review manually.</p>

<h2>6) BE WELL SERVICES MAPPING</h2>
<p>Recommendations pending lab review.</p>

<h2>7) 30-DAY STARTER PLAN</h2>
<p>To be developed after consultation.</p>

<h2>8) SAFETY & CLEARANCE</h2>
<p>No contraindications identified.</p>

<h2>9) FOLLOW-UP & MILESTONES</h2>
<p>Schedule follow-up in 2-4 weeks.</p>`;
}