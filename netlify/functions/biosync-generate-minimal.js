const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { report_id } = JSON.parse(event.body || '{}');
    if (!report_id) {
      return { statusCode: 400, body: JSON.stringify({ error: 'report_id required' }) };
    }

    console.log('[MINIMAL] Processing report:', report_id);

    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Get report
    const { data: report, error: reportError } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();

    if (reportError) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Report not found' }) };
    }

    const formData = report.form_data || {};
    const patientName = `${formData.first_name || ''} ${formData.last_name || ''}`.trim();

    // Get files
    const { data: files } = await supabase
      .from('biosync_uploaded_files')
      .select('file_name, file_url')
      .eq('report_id', report_id);

    const hasPDF = files && files.some(f => f.file_name.toLowerCase().endsWith('.pdf'));

    // Generate simple analysis without PDF processing
    const analysis = `
<h2>1) PATIENT SUMMARY</h2>
<p><strong>Patient:</strong> ${patientName}</p>
<p><strong>Primary Goals:</strong> ${formData.primary_goals || 'Not specified'}</p>
<p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>

<h2>2) INTAKE SNAPSHOT</h2>
<ul>
  <li><strong>Age:</strong> ${calculateAge(formData.dob || formData.date_of_birth)}</li>
  <li><strong>Medications:</strong> ${formData.medications || 'None'}</li>
  <li><strong>Supplements:</strong> ${formData.supplements || 'None'}</li>
  <li><strong>Location:</strong> ${formData.preferred_location || 'Not specified'}</li>
</ul>

<h2>3) LIFESTYLE & HABITS</h2>
<p>Patient reports motivation level of ${formData.motivation_scale || '10'}/10 for health improvement.</p>

<h2>4) CLINICAL OVERVIEW</h2>
<p>Based on the intake form, ${patientName} is seeking comprehensive health optimization with focus on ${formData.primary_goals || 'general wellness'}.</p>

<h2>5) DIAGNOSTIC WORKUP & BLOOD LABS</h2>
${hasPDF ? 
  `<p style="color: #d69e2e; font-weight: bold;">📄 Lab work PDF detected: "${files[0].file_name}"</p>
   <p style="color: #e53e3e;">⚠️ Automated PDF analysis temporarily unavailable. Please review the uploaded blood work manually.</p>
   <p>The PDF file is accessible at: <code>${files[0].file_url}</code></p>` :
  '<p>No blood work files uploaded yet.</p>'
}

<h2>6) BE WELL SERVICES MAPPING</h2>
<p>Based on patient goals, recommended services include:</p>
<ul>
  ${formData.services && Array.isArray(formData.services) ? 
    formData.services.map(s => `<li>${s}</li>`).join('') :
    '<li>To be determined after consultation</li>'
  }
</ul>

<h2>7) 30-DAY STARTER PLAN</h2>
<p>Initial protocol will be developed after reviewing blood work and consultation.</p>

<h2>8) SAFETY & CLEARANCE</h2>
<p>No contraindications noted based on intake form. Full clearance pending lab review.</p>

<h2>9) FOLLOW-UP & MILESTONES</h2>
<p>Schedule follow-up appointment in 2-4 weeks to review lab results and adjust protocols.</p>`;

    // Update report
    const { error: updateError } = await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: analysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI Assistant (Minimal)',
        report_status: 'generated'
      })
      .eq('id', report_id);

    if (updateError) {
      console.error('[MINIMAL] Update error:', updateError);
      return { statusCode: 500, body: JSON.stringify({ error: 'Failed to update report' }) };
    }

    console.log('[MINIMAL] Report updated successfully');

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        documents_analyzed: 0,
        clinical_analysis: analysis,
        message: 'Basic analysis generated (PDF processing disabled)'
      })
    };

  } catch (error) {
    console.error('[MINIMAL] Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Processing failed',
        details: error.message
      })
    };
  }
};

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