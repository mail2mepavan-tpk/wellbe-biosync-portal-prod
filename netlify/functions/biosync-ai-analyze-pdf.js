const { createClient } = require('@supabase/supabase-js');
const pdf = require('pdf-parse');

exports.handler = async (event) => {
  console.log('BioSync PDF Analysis started');
  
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
    
    // Get report and files
    const { data: report, error: reportErr } = await sb
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();
      
    if (reportErr || !report) {
      throw new Error('Report not found');
    }
    
    // Get PDF files
    const { data: files } = await sb
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', report_id)
      .eq('file_type', 'bloodwork')
      .order('uploaded_at', { ascending: false });
      
    console.log(`Found ${files?.length || 0} blood work files`);
    
    let labContent = 'No lab results available for analysis.';
    let pdfData = null;
    
    if (files && files.length > 0) {
      const latestFile = files[0];
      console.log('Processing file:', latestFile.file_name);
      
      try {
        // Download the file
        const { data: fileData, error: downloadErr } = await sb.storage
          .from('biosync-uploads')
          .download(latestFile.storage_path);
          
        if (!downloadErr && fileData) {
          console.log('File downloaded, size:', fileData.size);
          
          // Convert to base64 for Claude (like TT does)
          const arrayBuffer = await fileData.arrayBuffer();
          const base64 = Buffer.from(arrayBuffer).toString('base64');
          pdfData = {
            content: base64,
            type: 'application/pdf',
            name: latestFile.file_name
          };
          
          // Try to extract text for preview
          try {
            const pdfText = await pdf(Buffer.from(arrayBuffer));
            labContent = pdfText.text.substring(0, 2000); // First 2000 chars
            console.log('Extracted text preview:', labContent.substring(0, 200));
          } catch (textErr) {
            console.log('Could not extract text, will use image analysis');
            labContent = 'PDF document (text extraction failed - using visual analysis)';
          }
        }
      } catch (err) {
        console.error('Error processing PDF:', err);
      }
    }
    
    // Build analysis with actual data
    const formData = report.form_data || {};
    const goals = formData.primary_goals || formData.goals || 'Not specified';
    const patientAge = formData.dob ? new Date().getFullYear() - new Date(formData.dob).getFullYear() : 'Unknown';
    
    // Call Claude if we have a PDF
    let aiAnalysis = '';
    if (pdfData && process.env.ANTHROPIC_API_KEY) {
      try {
        console.log('Calling Claude for PDF analysis...');
        const anthropic = await import('@anthropic-ai/sdk');
        const client = new anthropic.Anthropic({
          apiKey: process.env.ANTHROPIC_API_KEY
        });
        
        const response = await client.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 2000,
          temperature: 0.3,
          messages: [{
            role: 'user',
            content: [
              {
                type: 'text',
                text: `You are analyzing blood work for a patient. Extract key lab values and provide clinical insights.

Patient: ${report.patient_name}, Age: ${patientAge}
Goals: ${goals}
Current medications: ${formData.medications || 'None'}

Please analyze the attached lab results and provide:
1. Key lab values with reference ranges
2. Clinical significance of abnormal values
3. Specific recommendations based on the patient's goals
4. Suggested follow-up labs or treatments

Format as HTML for a clinical report.`
              },
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: 'application/pdf',
                  data: pdfData.content
                }
              }
            ]
          }]
        });
        
        aiAnalysis = response.content[0].text;
        console.log('Claude analysis complete');
        
      } catch (aiErr) {
        console.error('Claude API error:', aiErr);
        aiAnalysis = `<p style="color: #dc2626;">AI analysis failed: ${aiErr.message}</p>`;
      }
    }
    
    const analysis = `
<div class="ai-clinical-analysis" style="font-family: Arial, sans-serif;">
  <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h2 style="color: #0369a1; margin-bottom: 10px;">AI Clinical Analysis Report</h2>
    <p><strong>Patient:</strong> ${report.patient_name}</p>
    <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
    <p><strong>Report ID:</strong> ${report.submission_id}</p>
  </div>

  ${aiAnalysis || `
  <div style="background: #fefce8; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
    <h3 style="color: #ca8a04;">Lab Results Summary</h3>
    <p>${labContent.substring(0, 500)}${labContent.length > 500 ? '...' : ''}</p>
  </div>
  `}

  <div style="background: #eff6ff; padding: 15px; border-radius: 8px;">
    <h3 style="color: #2563eb;">Next Steps</h3>
    <ul>
      <li>Review complete lab results with provider</li>
      <li>Schedule follow-up consultation</li>
      <li>Consider additional testing based on findings</li>
    </ul>
  </div>
</div>
    `;
    
    // Update report
    const { error: updateErr } = await sb
      .from('biosync_reports')
      .update({
        clinical_analysis: analysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI PDF Analyzer v1.0'
      })
      .eq('id', report_id);
      
    if (updateErr) throw updateErr;
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: true,
        message: 'PDF analysis complete',
        hasLabs: files && files.length > 0,
        usedAI: !!aiAnalysis
      })
    };
    
  } catch (error) {
    console.error('PDF Analysis Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        error: error.message || 'Failed to analyze PDF'
      })
    };
  }
};