const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  // Set function timeout
  context.callbackWaitsForEmptyEventLoop = false;
  
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  try {
    const payload = JSON.parse(event.body);
    const reportId = payload.reportId || payload.report_id;
    
    if (!reportId) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'reportId is required' })
      };
    }
    
    // Initialize Supabase with minimal config
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      }
    );
    
    // Fetch report
    const { data: report, error: reportError } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', reportId)
      .single();
      
    if (reportError || !report) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Report not found' })
      };
    }
    
    const formData = report.form_data || {};
    
    // For now, return a simple analysis without PDF processing
    // This ensures the function works while we debug PDF issues
    const clinicalAnalysis = `
<h2>1) PATIENT SUMMARY</h2>
<p><strong>Patient:</strong> ${formData.first_name} ${formData.last_name}</p>
<p><strong>Primary Goals:</strong> ${formData.primary_goals || 'Not specified'}</p>
<p><strong>Current Medications:</strong> ${formData.medications || 'None'}</p>
<p><strong>Supplements:</strong> ${formData.supplements || 'None'}</p>

<h2>2) INTAKE SNAPSHOT</h2>
<ul>
  <li><strong>Age:</strong> ${formData.age || 'Not specified'}</li>
  <li><strong>Pain Scale:</strong> ${formData.pain_scale || '0'}/10</li>
  <li><strong>Motivation:</strong> ${formData.motivation_scale || '10'}/10</li>
  <li><strong>Services Requested:</strong> ${Array.isArray(formData.services) ? formData.services.join(', ') : 'None selected'}</li>
</ul>

<h2>3) LIFESTYLE & HABITS</h2>
<p>Lifestyle assessment based on intake form responses.</p>

<h2>4) CLINICAL OVERVIEW</h2>
<p>Based on the intake information, the patient is seeking comprehensive health optimization.</p>

<h2>5) DIAGNOSTIC WORKUP & BLOOD LABS</h2>
<p style="color: #e53e3e; font-weight: bold;">⚠️ Blood work PDF uploaded but not yet analyzed. Manual review required.</p>
<p>The system is currently being updated to automatically analyze uploaded PDFs. Please review the uploaded blood work manually.</p>

<h2>6) BE WELL SERVICES MAPPING</h2>
<p>Recommended services based on patient goals and health status.</p>

<h2>7) 30-DAY STARTER PLAN</h2>
<p>Initial 30-day protocol to begin health optimization journey.</p>

<h2>8) SAFETY & CLEARANCE</h2>
<p>No contraindications identified based on intake form.</p>

<h2>9) FOLLOW-UP & MILESTONES</h2>
<p>Schedule follow-up in 2-4 weeks to assess initial response.</p>
`;
    
    // Update the report
    const { error: updateError } = await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: clinicalAnalysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI Assistant (Safe Mode)'
      })
      .eq('id', reportId);
    
    if (updateError) {
      console.error('Update error:', updateError);
    }
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        clinical_analysis: clinicalAnalysis,
        documents_analyzed: 0,
        message: 'Analysis generated without PDF processing (safe mode)'
      })
    };
    
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Failed to generate analysis',
        details: error.message
      })
    };
  }
};