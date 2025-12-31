const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  const report_id = event.queryStringParameters?.report_id;
  
  if (!report_id) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'report_id required' })
    };
  }

  try {
    const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    
    // Get report
    const { data: report, error: reportErr } = await sb
      .from('biosync_reports')
      .select('id, submission_id, patient_name, clinical_analysis, clinical_analysis_generated_at')
      .eq('id', report_id)
      .single();
      
    if (reportErr) {
      throw new Error('Report not found: ' + reportErr.message);
    }
    
    // Get recent jobs
    const { data: jobs } = await sb
      .from('biosync_ai_jobs')
      .select('id, status, error_detail, created_at, started_at, finished_at')
      .eq('report_id', report_id)
      .order('created_at', { ascending: false })
      .limit(5);
    
    // Get files with all URL fields
    const { data: files } = await sb
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id);
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report: {
          id: report.id,
          submission_id: report.submission_id,
          patient_name: report.patient_name,
          has_analysis: !!report.clinical_analysis,
          analysis_length: report.clinical_analysis?.length || 0,
          analysis_generated_at: report.clinical_analysis_generated_at
        },
        jobs: jobs || [],
        files: files || [],
        summary: {
          total_jobs: jobs?.length || 0,
          queued_jobs: jobs?.filter(j => j.status === 'queued').length || 0,
          failed_jobs: jobs?.filter(j => j.status === 'error').length || 0,
          total_files: files?.length || 0
        }
      })
    };
    
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: error.message })
    };
  }
};