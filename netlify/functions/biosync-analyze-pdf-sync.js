const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  console.log('BioSync PDF Analysis - Synchronous version');
  
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  try {
    const { report_id } = JSON.parse(event.body || '{}');
    if (!report_id) {
      return { 
        statusCode: 400, 
        body: JSON.stringify({ error: 'report_id required' }) 
      };
    }

    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Get report and files in parallel
    const [reportResult, filesResult] = await Promise.all([
      supabase.from('biosync_reports').select('*').eq('id', report_id).single(),
      supabase.from('biosync_uploaded_files').select('*').eq('report_id', report_id)
    ]);

    if (reportResult.error || !reportResult.data) {
      return { 
        statusCode: 404, 
        body: JSON.stringify({ error: 'Report not found' }) 
      };
    }

    const report = reportResult.data;
    const files = filesResult.data || [];
    
    console.log(`Found ${files.length} files for report ${report_id}`);

    // Find PDF
    const pdf = files.find(f => 
      f.file_name?.toLowerCase().includes('lab') || 
      f.file_type === 'bloodwork'
    );

    if (!pdf) {
      // Generate basic analysis without PDF
      const basicHtml = generateBasicAnalysis(report);
      
      await supabase.from('biosync_reports').update({
        clinical_analysis: basicHtml,
        clinical_analysis_generated_at: new Date().toISOString(),
        report_status: 'generated'
      }).eq('id', report_id);

      return {
        statusCode: 200,
        body: JSON.stringify({
          success: true,
          message: 'Basic analysis generated (no PDF found)'
        })
      };
    }

    // For now, generate enhanced analysis mentioning the PDF
    const enhancedHtml = generateEnhancedAnalysis(report, pdf);
    
    await supabase.from('biosync_reports').update({
      clinical_analysis: enhancedHtml,
      clinical_analysis_generated_at: new Date().toISOString(),
      report_status: 'generated'
    }).eq('id', report_id);

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'Analysis generated with PDF reference',
        pdf_found: pdf.file_name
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

function generateBasicAnalysis(report) {
  const formData = report.form_data || {};
  const date = new Date().toLocaleString();
  
  return `
<div class="biosync-analysis">
  <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1; margin: 0 0 10px 0;">BioSync Health Analysis Report</h2>
    <p style="margin: 5px 0;"><strong>Patient:</strong> ${report.patient_name}</p>
    <p style="margin: 5px 0;"><strong>Generated:</strong> ${date}</p>
    <p style="margin: 5px 0;"><strong>Report ID:</strong> ${report.submission_id}</p>
  </div>

  <div style="background: white; padding: 20px; border-radius: 8px; border: 1px solid #e5e7eb;">
    <h3 style="color: #1f2937; margin-bottom: 15px;">Patient Information Summary</h3>
    
    <h4 style="color: #374151; margin-top: 20px;">Primary Health Goals</h4>
    <p>${formData.primary_goals || formData.goals || 'General health improvement'}</p>
    
    <h4 style="color: #374151; margin-top: 20px;">Current Health Status</h4>
    <ul>
      <li><strong>Health Conditions:</strong> ${formData.health_conditions || 'None reported'}</li>
      <li><strong>Current Medications:</strong> ${formData.medications || 'None reported'}</li>
      <li><strong>Supplements:</strong> ${formData.supplements || 'None reported'}</li>
      <li><strong>Allergies:</strong> ${formData.allergies || 'None reported'}</li>
    </ul>
    
    <h4 style="color: #374151; margin-top: 20px;">Lifestyle Factors</h4>
    <ul>
      <li><strong>Pain Level:</strong> ${formData.pain_scale || 'Not specified'}/10</li>
      <li><strong>Motivation:</strong> ${formData.motivation_scale || 'Not specified'}/10</li>
      <li><strong>Previous Treatments:</strong> ${formData.previous_treatments || 'None reported'}</li>
    </ul>
    
    <h4 style="color: #374151; margin-top: 20px;">Recommended Next Steps</h4>
    <ol>
      <li>Schedule comprehensive consultation with Be Well practitioner</li>
      <li>Complete baseline laboratory testing if not already done</li>
      <li>Begin tracking symptoms and progress</li>
      <li>Consider starting with foundational services based on goals</li>
    </ol>
    
    <h4 style="color: #374151; margin-top: 20px;">Recommended Be Well Services</h4>
    <p>Based on your intake information, the following services may be beneficial:</p>
    <ul>
      ${formData.services?.includes('chiropractic') ? '<li>Chiropractic Care - For musculoskeletal health</li>' : ''}
      ${formData.services?.includes('nutrition') ? '<li>Nutrition Counseling - For dietary optimization</li>' : ''}
      ${formData.services?.includes('hormone') ? '<li>Hormone Optimization - For hormonal balance</li>' : ''}
      ${formData.services?.includes('iv-therapy') ? '<li>IV Therapy - For nutrient optimization</li>' : ''}
      ${formData.services?.includes('peptide') ? '<li>Peptide Therapy - For targeted healing</li>' : ''}
      <li>Additional services to be determined after consultation</li>
    </ul>
    
    <div style="background: #fef3c7; padding: 15px; border-radius: 6px; margin-top: 20px;">
      <p style="color: #92400e; margin: 0;">
        <strong>Note:</strong> This is a preliminary assessment based on your intake form. 
        A comprehensive evaluation including lab work analysis will provide more specific recommendations.
      </p>
    </div>
  </div>
</div>`;
}

function generateEnhancedAnalysis(report, pdf) {
  const basic = generateBasicAnalysis(report);
  const pdfSection = `
    <div style="background: #f0fdf4; padding: 15px; border-radius: 6px; margin: 20px 0;">
      <h4 style="color: #166534; margin: 0 0 10px 0;">📄 Lab Work Uploaded</h4>
      <p style="color: #15803d; margin: 0;">
        <strong>File:</strong> ${pdf.file_name}<br>
        <strong>Status:</strong> Ready for clinical review<br>
        <strong>Next Step:</strong> Your practitioner will review these results during your consultation
      </p>
    </div>
  `;
  
  // Insert PDF section before the note
  return basic.replace('<div style="background: #fef3c7;', pdfSection + '<div style="background: #fef3c7;');
}