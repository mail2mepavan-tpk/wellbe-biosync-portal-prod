const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  console.log('BioSync AI with PDF Analysis started');
  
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
      throw new Error('Report not found');
    }
    
    // Get files
    const { data: files } = await sb
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id)
      .order('uploaded_at', { ascending: false });
      
    console.log(`Found ${files?.length || 0} files for report`);
    
    // Extract form data
    const formData = report.form_data || {};
    const goals = formData.primary_goals || formData.goals || 'Not specified';
    const conditions = formData.health_conditions || 'None reported';
    const medications = formData.medications || 'None reported';
    const supplements = formData.supplements || 'None reported';
    
    // Check if we have Claude API key
    if (!process.env.ANTHROPIC_API_KEY) {
      console.log('No Claude API key, generating basic analysis');
      
      const basicAnalysis = `
<div class="ai-clinical-analysis">
  <h2 style="color: #0369a1;">AI Clinical Analysis Report</h2>
  <p><strong>Patient:</strong> ${report.patient_name}</p>
  <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
  
  <h3>Patient Goals</h3>
  <p>${goals}</p>
  
  <h3>Current Status</h3>
  <p><strong>Conditions:</strong> ${conditions}</p>
  <p><strong>Medications:</strong> ${medications}</p>
  <p><strong>Supplements:</strong> ${supplements}</p>
  
  ${files && files.length > 0 ? `
  <h3>Uploaded Documents</h3>
  <ul>${files.map(f => `<li>${f.file_name}</li>`).join('')}</ul>
  <p style="color: #dc2626;">⚠️ PDF analysis requires Claude API configuration</p>
  ` : ''}
</div>`;
      
      await sb.from('biosync_reports').update({
        clinical_analysis: basicAnalysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'Basic System'
      }).eq('id', report_id);
      
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: true, message: 'Basic analysis generated' })
      };
    }
    
    // Process with Claude
    console.log('Preparing Claude API request...');
    const messageContent = [];
    
    // Add main prompt
    messageContent.push({
      type: 'text',
      text: `You are analyzing a BioSync health assessment for a patient. Provide a comprehensive clinical analysis.

Patient: ${report.patient_name}
Goals: ${goals}
Current Health Conditions: ${conditions}
Current Medications: ${medications}
Supplements: ${supplements}

Please provide:
1. Summary of current health status
2. Analysis of medications and supplements
3. Recommendations based on patient goals
4. Suggested lab tests or follow-up
5. Potential treatment options

Format your response as HTML for a clinical report.`
    });
    
    // Process PDF files if available
    let hasLabWork = false;
    if (files && files.length > 0) {
      for (const file of files) {
        if (file.file_type === 'bloodwork' || file.file_name.toLowerCase().includes('lab')) {
          try {
            console.log(`Processing ${file.file_name}...`);
            
            // Download file from storage
            const { data: fileData, error: downloadErr } = await sb.storage
              .from('biosync-uploads')
              .download(file.file_path || file.storage_path);
              
            if (!downloadErr && fileData) {
              // Convert to base64
              const buffer = await fileData.arrayBuffer();
              const base64 = Buffer.from(buffer).toString('base64');
              
              console.log(`Converted ${file.file_name} to base64, length: ${base64.length}`);
              
              // Add to message
              messageContent.push({
                type: 'text',
                text: `\n\n[Lab Document: ${file.file_name}]`
              });
              
              messageContent.push({
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: 'application/pdf',
                  data: base64
                }
              });
              
              hasLabWork = true;
            }
          } catch (err) {
            console.error(`Error processing ${file.file_name}:`, err);
          }
        }
      }
    }
    
    if (hasLabWork) {
      messageContent.push({
        type: 'text',
        text: `\n\n6. Lab Results Analysis
        
IMPORTANT: Analyze the lab work document(s) above and provide:
- List all abnormal values (HIGH or LOW)
- Clinical significance of each abnormal result
- Specific recommendations for each finding
- Priority items that need immediate attention
- Follow-up labs recommended`
      });
    }
    
    // Call Claude
    console.log('Calling Claude API...');
    const anthropic = await import('@anthropic-ai/sdk');
    const client = new anthropic.Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });
    
    const response = await client.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 3000,
      temperature: 0.3,
      messages: [{
        role: 'user',
        content: messageContent
      }]
    });
    
    const aiAnalysis = response.content[0].text;
    console.log('Claude analysis complete');
    
    // Wrap in container
    const finalAnalysis = `
<div class="ai-clinical-analysis" style="font-family: Arial, sans-serif;">
  <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1;">BioSync AI Clinical Analysis</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Report ID:</strong> ${report.submission_id}</p>
  </div>
  
  ${aiAnalysis}
</div>`;
    
    // Update report
    const { error: updateErr } = await sb
      .from('biosync_reports')
      .update({
        clinical_analysis: finalAnalysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'Claude 3.5 Sonnet'
      })
      .eq('id', report_id);
      
    if (updateErr) throw updateErr;
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: true,
        message: 'AI analysis with PDF complete',
        hasLabWork: hasLabWork,
        filesProcessed: files?.length || 0
      })
    };
    
  } catch (error) {
    console.error('AI Analysis Error:', error);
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