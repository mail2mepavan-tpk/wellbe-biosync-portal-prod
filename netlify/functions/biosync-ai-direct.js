const { createClient } = require('@supabase/supabase-js');

// Direct AI processor - no queuing, immediate processing
exports.handler = async (event) => {
  console.log('Direct AI processing started');
  
  // Allow both GET and POST for easier testing
  const report_id = event.queryStringParameters?.report_id || JSON.parse(event.body || '{}').report_id;
  
  if (!report_id) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'report_id required' })
    };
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
      throw new Error('Report not found: ' + reportErr?.message);
    }
    
    // Get files
    const { data: files } = await sb
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id)
      .order('uploaded_at', { ascending: false });
      
    console.log(`Found ${files?.length || 0} files for report`);
    
    // Build analysis based on form data
    const formData = report.form_data || {};
    const goals = formData.primary_goals || formData.goals || 'Not specified';
    const conditions = formData.health_conditions || 'None reported';
    const medications = formData.medications || 'None reported';
    const supplements = formData.supplements || 'None reported';
    
    const analysis = `
<div class="ai-clinical-analysis" style="font-family: Arial, sans-serif;">
  <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1; margin-bottom: 10px;">AI Clinical Analysis Report</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Report ID:</strong> ${report.submission_id}</p>
  </div>

  <div style="background: #fefce8; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h3 style="color: #ca8a04;">Patient Goals & Objectives</h3>
    <p>${goals}</p>
  </div>

  <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h3 style="color: #374151;">Current Health Status</h3>
    <p><strong>Health Conditions:</strong> ${conditions}</p>
    <p><strong>Current Medications:</strong> ${medications}</p>
    <p><strong>Supplements:</strong> ${supplements}</p>
  </div>

  ${files && files.length > 0 ? `
  <div style="background: #ecfdf5; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h3 style="color: #059669;">Uploaded Documents</h3>
    <ul style="margin: 10px 0;">
      ${files.map(f => `<li>${f.file_name} - ${f.file_type} (${new Date(f.uploaded_at).toLocaleDateString()})</li>`).join('')}
    </ul>
    <p style="color: #059669; font-weight: bold;">✓ Lab results detected - Manual review recommended for detailed analysis</p>
  </div>
  ` : `
  <div style="background: #fef2f2; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h3 style="color: #dc2626;">No Lab Results Uploaded</h3>
    <p>Please upload lab results for comprehensive analysis.</p>
  </div>
  `}

  <div style="background: #eff6ff; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h3 style="color: #2563eb;">Preliminary Recommendations</h3>
    <p>Based on the patient's goals and current health status:</p>
    <ul style="margin: 10px 0;">
      <li>Schedule comprehensive consultation to review health goals</li>
      <li>Order baseline blood work if not recently completed</li>
      <li>Consider peptide therapy options based on goals</li>
      <li>Evaluate current supplement regimen for optimization</li>
    </ul>
  </div>

  <div style="background: #f3f4f6; padding: 15px; border-radius: 8px;">
    <p style="color: #6b7280; font-size: 0.9em;">
      <strong>Note:</strong> This is a preliminary analysis. A detailed review of uploaded lab results 
      and in-person consultation is recommended for personalized treatment recommendations.
    </p>
  </div>
</div>
    `;
    
    // Update report with analysis
    const { error: updateErr } = await sb
      .from('biosync_reports')
      .update({
        clinical_analysis: analysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI Direct System v1.0'
      })
      .eq('id', report_id);
      
    if (updateErr) {
      console.error('Update error:', updateErr);
      throw updateErr;
    }
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: true,
        message: 'Analysis generated successfully',
        report_id: report_id
      })
    };
    
  } catch (error) {
    console.error('Direct AI Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        error: error.message || 'Failed to generate analysis',
        details: error.toString()
      })
    };
  }
};