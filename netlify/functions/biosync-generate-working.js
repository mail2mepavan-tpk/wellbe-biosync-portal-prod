const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  console.log('[BIOSYNC-WORKING] Starting');
  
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
    
    // Initialize Supabase
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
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
    
    // Fetch uploaded files
    const { data: files, error: filesError } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', reportId);
      
    console.log(`[BIOSYNC-WORKING] Found ${files?.length || 0} files`);
    
    // Build message for Claude
    const messageContent = [];
    let documentsProcessed = 0;
    
    // Process PDF files
    if (files && files.length > 0) {
      for (const file of files) {
        if (file.file_name && file.file_name.toLowerCase().endsWith('.pdf')) {
          console.log(`[BIOSYNC-WORKING] Processing: ${file.file_name}`);
          
          // Get the URL
          let fileUrl = file.file_url;
          
          // If no direct URL, try metadata
          if (!fileUrl && file.metadata?.public_url) {
            fileUrl = file.metadata.public_url;
          }
          
          // If still no URL, construct it
          if (!fileUrl && file.file_path) {
            fileUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${file.file_path}`;
          }
          
          if (fileUrl && fileUrl.startsWith('http')) {
            try {
              console.log(`[BIOSYNC-WORKING] Fetching: ${fileUrl}`);
              
              const response = await fetch(fileUrl);
              
              if (response.ok) {
                // Convert to arrayBuffer (not buffer)
                const arrayBuffer = await response.arrayBuffer();
                const buffer = Buffer.from(arrayBuffer);
                const base64 = buffer.toString('base64');
                
                console.log(`[BIOSYNC-WORKING] Converted to base64, size: ${buffer.length}`);
                
                // Add instruction for this document
                messageContent.push({
                  type: 'text',
                  text: `Document: ${file.file_name}\nThis is a blood work PDF. Please analyze it and extract ALL lab values, especially those marked as HIGH or LOW.`
                });
                
                // Add the PDF as an image (Claude's multimodal format)
                messageContent.push({
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: 'application/pdf',
                    data: base64
                  }
                });
                
                documentsProcessed++;
              } else {
                console.error(`[BIOSYNC-WORKING] Failed to fetch: ${response.status}`);
              }
            } catch (error) {
              console.error(`[BIOSYNC-WORKING] Error processing ${file.file_name}:`, error.message);
            }
          }
        }
      }
    }
    
    // Add main prompt
    messageContent.push({
      type: 'text',
      text: `Generate a comprehensive health analysis for this Be Well BioSync™ patient.

Patient: ${formData.first_name} ${formData.last_name}

Create these sections using HTML formatting:

<h2>1) PATIENT SUMMARY</h2>
Provide an overview of the patient.

<h2>2) INTAKE SNAPSHOT</h2>
List key information from their intake form.

<h2>3) LIFESTYLE & HABITS</h2>
Discuss lifestyle factors.

<h2>4) CLINICAL OVERVIEW</h2>
Analyze their health status.

<h2>5) DIAGNOSTIC WORKUP & BLOOD LABS</h2>
${documentsProcessed > 0 ? 'CREATE A TABLE showing all lab values from the PDF above. Include: Test Name | Result | Reference Range | Status (HIGH/LOW/NORMAL)' : 'No blood work provided.'}

<h2>6) BE WELL SERVICES MAPPING</h2>
Recommend appropriate services.

<h2>7) 30-DAY STARTER PLAN</h2>
Create an initial plan.

<h2>8) SAFETY & CLEARANCE</h2>
Note any safety considerations.

<h2>9) FOLLOW-UP & MILESTONES</h2>
Set follow-up schedule.

Patient Data:
${JSON.stringify(formData, null, 2)}`
    });
    
    // Call Claude
    console.log(`[BIOSYNC-WORKING] Calling Claude with ${messageContent.length} content blocks`);
    
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20240620',
        max_tokens: 4000,
        temperature: 0,
        messages: [{
          role: 'user',
          content: messageContent
        }]
      })
    });
    
    if (!anthropicResponse.ok) {
      const errorText = await anthropicResponse.text();
      console.error('[BIOSYNC-WORKING] Claude error:', errorText);
      return {
        statusCode: 502,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'AI generation failed', details: errorText })
      };
    }
    
    const aiResult = await anthropicResponse.json();
    const clinicalAnalysis = aiResult.content[0].text;
    
    // Update the report
    await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: clinicalAnalysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI Assistant'
      })
      .eq('id', reportId);
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        clinical_analysis: clinicalAnalysis,
        documents_analyzed: documentsProcessed,
        message: documentsProcessed > 0 ? 'Analysis complete with PDF documents' : 'Analysis complete without documents'
      })
    };
    
  } catch (error) {
    console.error('[BIOSYNC-WORKING] Error:', error);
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