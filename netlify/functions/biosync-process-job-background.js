const { createClient } = require('@supabase/supabase-js');
const pdf = require('pdf-parse');

// Netlify Background Function - processes BioSync AI jobs
// This function name ends with -background to be recognized by Netlify
exports.handler = async (event, context) => {
  console.log('[BIOSYNC-BACKGROUND] Function invoked');
  
  // Parse request body
  const { job_id, report_id } = JSON.parse(event.body || '{}');
  
  if (!job_id && !report_id) {
    console.log('[BIOSYNC-BACKGROUND] No job_id or report_id provided');
    return {
      statusCode: 202,
      body: JSON.stringify({ error: 'job_id or report_id required' })
    };
  }

  console.log(`[BIOSYNC-BACKGROUND] Processing job_id: ${job_id}, report_id: ${report_id}`);

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  let actualJobId = job_id;
  let actualReportId = report_id;

  try {
    // If only report_id provided, create a job
    if (!actualJobId && actualReportId) {
      const { data, error } = await supabase
        .from('biosync_ai_jobs')
        .insert({
          report_id: actualReportId,
          status: 'running',
          started_at: new Date().toISOString()
        })
        .select('id')
        .single();
      
      if (error) throw error;
      actualJobId = data.id;
    }
    
    // If only job_id provided, get the report_id
    if (actualJobId && !actualReportId) {
      const { data, error } = await supabase
        .from('biosync_ai_jobs')
        .select('report_id')
        .eq('id', actualJobId)
        .single();
      
      if (error || !data) throw new Error('Job not found');
      actualReportId = data.report_id;
    }

    // Update job status to running
    await supabase
      .from('biosync_ai_jobs')
      .update({
        status: 'running',
        started_at: new Date().toISOString()
      })
      .eq('id', actualJobId);

    console.log(`[BIOSYNC-BACKGROUND] Job ${actualJobId} marked as running`);

    // Process the job asynchronously
    processJobAsync(actualJobId, actualReportId, supabase);

    // Return immediately with 202 Accepted
    return {
      statusCode: 202,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        job_id: actualJobId,
        message: 'Background processing started'
      })
    };

  } catch (error) {
    console.error('[BIOSYNC-BACKGROUND] Error:', error);
    
    // Even on error, return 202 for background function
    return {
      statusCode: 202,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: false,
        error: error.message
      })
    };
  }
};

// Async processing function that runs in the background
async function processJobAsync(jobId, reportId, supabase) {
  console.log(`[BIOSYNC-BACKGROUND] Starting async processing for job ${jobId}`);
  
  try {
    // 1) Get report data
    const { data: report } = await supabase
      .from('biosync_reports')
      .select('form_data')
      .eq('id', reportId)
      .single();
    
    const formData = report?.form_data || {};

    // 2) Get uploaded files
    const { data: files } = await supabase
      .from('biosync_uploaded_files')
      .select('file_name, file_url, file_path, metadata, bucket_path')
      .eq('report_id', reportId)
      .order('created_at', { ascending: false });

    const pdfFile = (files || []).find(f => 
      (f.file_name || '').toLowerCase().endsWith('.pdf')
    );
    
    if (!pdfFile) {
      await completeJob(jobId, supabase, 'done', {
        documents_analyzed: 0,
        notes: 'No PDF file found'
      });
      return;
    }

    // 3) Resolve PDF URL
    const url = resolvePdfUrl(pdfFile);
    if (!url) {
      await completeJob(jobId, supabase, 'error', {
        error_detail: 'Could not resolve PDF URL'
      });
      return;
    }

    console.log(`[BIOSYNC-BACKGROUND] Fetching PDF from: ${url}`);

    // 4) Fetch and parse PDF
    const pdfResponse = await fetch(url);
    if (!pdfResponse.ok) {
      await completeJob(jobId, supabase, 'error', {
        error_detail: `PDF fetch failed: HTTP ${pdfResponse.status}`
      });
      return;
    }

    const arrayBuffer = await pdfResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    let pdfData;
    try {
      pdfData = await pdf(buffer, {
        max: 5, // Process first 5 pages
        version: 'v1.10.100'
      });
    } catch (pdfError) {
      console.error('[BIOSYNC-BACKGROUND] PDF parse error:', pdfError);
      await completeJob(jobId, supabase, 'error', {
        error_detail: `PDF parsing failed: ${pdfError.message}`
      });
      return;
    }

    const text = pdfData.text || '';
    console.log(`[BIOSYNC-BACKGROUND] Extracted ${text.length} characters`);

    if (!text || text.trim().length < 40) {
      await completeJob(jobId, supabase, 'done', {
        documents_analyzed: 1,
        notes: 'PDF contained no readable text'
      });
      return;
    }

    // 5) Generate AI analysis
    const analysis = await generateAIAnalysis(formData, text);

    // 6) Update report with analysis
    await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: analysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI Assistant',
        report_status: 'generated'
      })
      .eq('id', reportId);

    // 7) Mark job as complete
    await completeJob(jobId, supabase, 'done', {
      documents_analyzed: 1
    });

    console.log(`[BIOSYNC-BACKGROUND] Job ${jobId} completed successfully`);

  } catch (error) {
    console.error(`[BIOSYNC-BACKGROUND] Job ${jobId} failed:`, error);
    await completeJob(jobId, supabase, 'error', {
      error_detail: error.message
    });
  }
}

function resolvePdfUrl(pdfFile) {
  // Try multiple URL resolution strategies
  if (pdfFile.file_url && pdfFile.file_url.startsWith('http')) {
    return pdfFile.file_url;
  }
  
  if (pdfFile.metadata?.public_url && pdfFile.metadata.public_url.startsWith('http')) {
    return pdfFile.metadata.public_url;
  }
  
  const bucketPath = pdfFile.bucket_path || pdfFile.file_path;
  if (bucketPath) {
    return `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${encodeURI(bucketPath)}`;
  }
  
  return null;
}

async function completeJob(jobId, supabase, status, additionalData = {}) {
  await supabase
    .from('biosync_ai_jobs')
    .update({
      status,
      finished_at: new Date().toISOString(),
      ...additionalData
    })
    .eq('id', jobId);
}

async function generateAIAnalysis(formData, labText) {
  const patientName = `${formData.first_name || ''} ${formData.last_name || ''}`.trim();
  const age = calculateAge(formData.dob || formData.date_of_birth);
  
  // Prepare the prompt
  const prompt = `From the lab report text below:
- Extract ALL analytes as a table: Test | Result | Units | Reference | Flag
- Then provide concise clinical notes focused on highs/lows relevant to BioSync.
- Output CLEAN, MINIMAL HTML only.

Patient: ${patientName}, Age ${age}
Goals: ${formData.primary_goals || 'Health optimization'}

Lab Results:
${labText.substring(0, 15000)}`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 2000,
        temperature: 0.2,
        messages: [{
          role: 'user',
          content: prompt
        }]
      })
    });

    if (!response.ok) {
      throw new Error(`Claude API error: ${response.status}`);
    }

    const result = await response.json();
    return result?.content?.[0]?.text || '<p>Analysis generation failed.</p>';
    
  } catch (error) {
    console.error('[BIOSYNC-BACKGROUND] AI generation error:', error);
    return '<p>AI analysis unavailable. Please review manually.</p>';
  }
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