const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  console.log('Simple AI generation started');
  
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const { report_id } = JSON.parse(event.body || '{}');
  if (!report_id) {
    return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };
  }

  try {
    const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    
    // Get report
    const { data: report, error: reportErr } = await sb
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();
      
    if (reportErr || !report) {
      throw new Error('Report not found');
    }
    
    // Get files
    const { data: files } = await sb
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id);
      
    console.log(`Found ${files?.length || 0} files`);
    
    // For now, just generate a simple test analysis
    const simpleAnalysis = `
<div style="background: #f9f9f9; padding: 20px; border-radius: 8px;">
  <h2>AI Clinical Analysis - Test</h2>
  <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
  <p><strong>Patient:</strong> ${report.patient_name}</p>
  <p><strong>Report ID:</strong> ${report_id}</p>
  <p><strong>Files Found:</strong> ${files?.length || 0}</p>
  
  <h3>Test Analysis</h3>
  <p>This is a test analysis to verify the system is working.</p>
  
  ${files && files.length > 0 ? `
  <h3>Uploaded Documents</h3>
  <ul>
    ${files.map(f => `<li>${f.file_name} (${f.file_type})</li>`).join('')}
  </ul>
  ` : ''}
  
  <p style="color: green;">✅ If you see this, the AI generation endpoint is working!</p>
</div>
    `;
    
    // Update report
    const { error: updateErr } = await sb
      .from('biosync_reports')
      .update({
        clinical_analysis: simpleAnalysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'Test System'
      })
      .eq('id', report_id);
      
    if (updateErr) {
      console.error('Update error:', updateErr);
      throw updateErr;
    }
    
    return {
      statusCode: 200,
      body: JSON.stringify({ 
        success: true, 
        message: 'Test analysis generated',
        analysis_preview: simpleAnalysis.substring(0, 100) + '...'
      })
    };
    
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message })
    };
  }
};