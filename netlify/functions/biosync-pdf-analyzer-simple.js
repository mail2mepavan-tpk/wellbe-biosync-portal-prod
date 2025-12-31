const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  try {
    const { report_id } = JSON.parse(event.body || '{}');
    if (!report_id) {
      return { 
        statusCode: 400, 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'report_id required' }) 
      };
    }

    console.log(`[PDF-SIMPLE] Processing report: ${report_id}`);
    
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Get report
    const { data: report } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();
      
    if (!report) {
      return { 
        statusCode: 404, 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Report not found' }) 
      };
    }

    // Get files
    const { data: files } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id);

    const pdf = files?.find(f => f.mime_type?.includes('pdf'));

    if (!pdf) {
      console.log('[PDF-SIMPLE] No PDF found');
      // Generate basic report without PDF
      const html = generateBasicReport(report);
      await updateReport(supabase, report_id, html, 'Basic Analysis');
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: true, message: 'Basic report generated' })
      };
    }

    console.log(`[PDF-SIMPLE] Found PDF: ${pdf.file_name}`);

    // For now, just acknowledge the PDF exists
    // Real PDF analysis would go here
    const html = generatePDFAcknowledgmentReport(report, pdf);
    await updateReport(supabase, report_id, html, 'PDF Received');
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: true, 
        message: 'PDF received and logged',
        pdf_name: pdf.file_name
      })
    };

  } catch (error) {
    console.error('[PDF-SIMPLE] Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: error.message })
    };
  }
};

function generateBasicReport(report) {
  const formData = report.form_data || {};
  return `
<div class="biosync-report">
  <h2>BioSync Health Analysis</h2>
  <p><strong>Patient:</strong> ${report.patient_name}</p>
  <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
  
  <h3>Patient Goals</h3>
  <p>${formData.primary_goals || formData.goals || 'Not specified'}</p>
  
  <h3>Current Medications</h3>
  <p>${formData.medications || 'None reported'}</p>
  
  <h3>Supplements</h3>
  <p>${formData.supplements || 'None reported'}</p>
  
  <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin-top: 20px;">
    <p><strong>Note:</strong> No lab work uploaded yet. Please upload PDF for analysis.</p>
  </div>
</div>`;
}

function generatePDFAcknowledgmentReport(report, pdf) {
  const formData = report.form_data || {};
  return `
<div class="biosync-report">
  <h2>BioSync Health Analysis</h2>
  <p><strong>Patient:</strong> ${report.patient_name}</p>
  <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
  
  <h3>Lab Work Received</h3>
  <div style="background: #e0f2fe; padding: 15px; border-radius: 8px;">
    <p><strong>File:</strong> ${pdf.file_name}</p>
    <p><strong>Size:</strong> ${Math.round(pdf.file_size / 1024)} KB</p>
    <p><strong>Uploaded:</strong> ${new Date(pdf.created_at).toLocaleString()}</p>
  </div>
  
  <h3>Patient Information</h3>
  <p><strong>Goals:</strong> ${formData.primary_goals || 'Not specified'}</p>
  <p><strong>Medications:</strong> ${formData.medications || 'None reported'}</p>
  <p><strong>Supplements:</strong> ${formData.supplements || 'None reported'}</p>
  
  <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin-top: 20px;">
    <p><strong>Status:</strong> Lab work received. AI analysis will be available soon.</p>
    <p><em>For immediate analysis, please contact the clinic.</em></p>
  </div>
</div>`;
}

async function updateReport(supabase, reportId, html, method) {
  await supabase
    .from('biosync_reports')
    .update({
      clinical_analysis: html,
      clinical_analysis_generated_at: new Date().toISOString(),
      clinical_analysis_by: method,
      report_status: 'generated'
    })
    .eq('id', reportId);
}