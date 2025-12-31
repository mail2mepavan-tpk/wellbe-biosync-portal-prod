/**
 * BioSync Comprehensive AI Analysis Generator V4
 * Ultimate fix - handles all URL scenarios and ensures PDF reading
 */

const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  const reqId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  console.log("[AI-V4] Starting - Ultimate PDF fix", { reqId });
  
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  if (!process.env.ANTHROPIC_API_KEY || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { 
      statusCode: 503, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Service not configured' })
    };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL, 
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  try {
    const payload = JSON.parse(event.body);
    const id = payload.reportId || payload.report_id;
    const force = payload.force || false;
    
    console.log('[AI-V4] Processing report:', id);
    
    if (!id) {
      return { 
        statusCode: 400, 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'reportId is required' })
      };
    }
    
    // Fetch report
    const { data: report, error: fetchError } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', id)
      .single();
      
    if (fetchError || !report) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Report not found' })
      };
    }
    
    // Check if we should reuse
    if (!force && report.clinical_analysis && report.clinical_analysis.length > 100) {
      console.log('[AI-V4] Reusing existing analysis');
      return { 
        statusCode: 200, 
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ 
          success: true, 
          clinical_analysis: report.clinical_analysis, 
          reused: true
        })
      };
    }
    
    const formData = report.form_data || {};
    
    // Calculate age
    const calculateAge = (dob) => {
      if (!dob) return 'Unknown';
      const birthDate = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    };
    
    const age = calculateAge(formData.dob || formData.date_of_birth);
    
    // Fetch uploaded files
    console.log('[AI-V4] Fetching uploaded files...');
    const { data: uploadedFiles, error: filesError } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', id);
    
    if (filesError) {
      console.error('[AI-V4] Error fetching files:', filesError);
    }
    
    console.log(`[AI-V4] Found ${uploadedFiles?.length || 0} files`);
    
    // Build message content
    const messageContent = [];
    let documentsProcessed = 0;
    let hasBloodWork = false;
    
    // Process files with aggressive URL resolution
    if (uploadedFiles && uploadedFiles.length > 0) {
      console.log('[AI-V4] Processing uploaded documents...');
      
      messageContent.push({
        type: 'text',
        text: '=== IMPORTANT: UPLOADED MEDICAL DOCUMENTS ===\n\nThe following medical documents contain blood work and lab results. You MUST analyze them and extract specific values.\n\n'
      });
      
      for (const file of uploadedFiles) {
        console.log(`[AI-V4] Processing: ${file.file_name}`);
        
        if (!file.file_name.match(/\.(pdf|png|jpg|jpeg)$/i)) {
          continue;
        }
        
        // Try EVERY possible URL location
        let fileUrl = null;
        
        // Try 1: file_url field
        if (file.file_url && file.file_url.startsWith('http')) {
          fileUrl = file.file_url;
          console.log('[AI-V4] Using file_url:', fileUrl);
        }
        // Try 2: metadata.public_url
        else if (file.metadata?.public_url && file.metadata.public_url.startsWith('http')) {
          fileUrl = file.metadata.public_url;
          console.log('[AI-V4] Using metadata.public_url:', fileUrl);
        }
        // Try 3: Construct from bucket_path
        else if (file.bucket_path) {
          const bucket = file.bucket_name || 'biosync-uploads';
          fileUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/${bucket}/${file.bucket_path}`;
          console.log('[AI-V4] Constructed URL:', fileUrl);
        }
        // Try 4: Construct from file_path if it looks like a path
        else if (file.file_path && !file.file_path.startsWith('http')) {
          fileUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${file.file_path}`;
          console.log('[AI-V4] Constructed from file_path:', fileUrl);
        }
        
        if (!fileUrl) {
          console.error('[AI-V4] Could not determine URL for:', file.file_name);
          console.error('[AI-V4] File data:', JSON.stringify(file, null, 2));
          continue;
        }
        
        try {
          console.log(`[AI-V4] Fetching: ${fileUrl}`);
          
          let response = await fetch(fileUrl);
          
          if (!response.ok) {
            console.error(`[AI-V4] Fetch failed: ${response.status} ${response.statusText}`);
            
            // Try alternative URL construction
            const altUrl = fileUrl.replace('/biosync-uploads/', '/biosync-files/');
            console.log(`[AI-V4] Trying alternative URL: ${altUrl}`);
            const altResponse = await fetch(altUrl);
            
            if (altResponse.ok) {
              response = altResponse;
            } else {
              continue;
            }
          }
          
          console.log('[AI-V4] Fetch successful, converting to base64...');
          
          const arrayBuffer = await response.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          const base64 = buffer.toString('base64');
          
          console.log(`[AI-V4] Base64 conversion complete, length: ${base64.length}`);
          
          // Determine media type
          let mediaType = 'application/pdf';
          if (file.file_name.toLowerCase().endsWith('.png')) {
            mediaType = 'image/png';
          } else if (file.file_name.toLowerCase().endsWith('.jpg') || file.file_name.toLowerCase().endsWith('.jpeg')) {
            mediaType = 'image/jpeg';
          }
          
          // Add clear instruction for this document
          messageContent.push({
            type: 'text',
            text: `\n--- Document ${documentsProcessed + 1}: ${file.file_name} ---\nThis is a ${file.file_type || 'medical'} document. Please extract ALL lab values, especially those marked as HIGH or LOW.\n`
          });
          
          // Add the document
          messageContent.push({
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: base64
            }
          });
          
          documentsProcessed++;
          hasBloodWork = true;
          
          console.log(`[AI-V4] Successfully added document ${documentsProcessed}`);
          
        } catch (error) {
          console.error(`[AI-V4] Error processing ${file.file_name}:`, error.message);
        }
      }
      
      console.log(`[AI-V4] Processed ${documentsProcessed} of ${uploadedFiles.length} files`);
      
      if (documentsProcessed === 0) {
        console.error('[AI-V4] WARNING: No documents were successfully processed!');
      }
    }
    
    // Add main prompt with clear instructions
    const patientSummary = {
      name: `${formData.first_name || ''} ${formData.last_name || ''}`.trim(),
      age: age,
      goals: formData.primary_goals || formData.goals || 'Not specified',
      medications: formData.medications || 'None',
      supplements: formData.supplements || 'None',
      conditions: formData.health_conditions || formData.medical_conditions || 'None reported'
    };
    
    messageContent.push({
      type: 'text',
      text: `=== PATIENT HEALTH ANALYSIS REQUEST ===

You are generating a comprehensive health analysis for a Be Well BioSync™ patient.

Patient: ${patientSummary.name}, Age ${patientSummary.age}

${hasBloodWork ? 'CRITICAL: Blood work documents have been provided above. You MUST analyze them and include specific lab values in your report.' : ''}

Generate a report with these 9 sections. Use proper HTML formatting:

<h2>1) PATIENT SUMMARY</h2>
Provide a comprehensive overview of the patient.

<h2>2) INTAKE SNAPSHOT</h2>
Use bullet points to list key information.

<h2>3) LIFESTYLE & HABITS</h2>
Discuss lifestyle factors affecting health.

<h2>4) CLINICAL OVERVIEW</h2>
Analyze the patient's clinical picture.

<h2>5) DIAGNOSTIC WORKUP & BLOOD LABS</h2>
${hasBloodWork ? 'CREATE A TABLE showing all abnormal lab values from the documents above. Include: Test Name | Result | Reference Range | Status (HIGH/LOW)' : 'Recommend appropriate diagnostic tests.'}

<h2>6) BE WELL SERVICES MAPPING</h2>
Recommend appropriate Be Well services.

<h2>7) 30-DAY STARTER PLAN</h2>
Create a detailed 30-day plan.

<h2>8) SAFETY & CLEARANCE</h2>
Note any safety considerations.

<h2>9) FOLLOW-UP & MILESTONES</h2>
Set follow-up schedule and milestones.

Use proper HTML throughout: <p> for paragraphs, <ul><li> for lists, <table> for lab values.

Patient Information:
${JSON.stringify(patientSummary, null, 2)}

Full Form Data:
${JSON.stringify(formData, null, 2)}`
    });
    
    if (hasBloodWork) {
      messageContent.push({
        type: 'text',
        text: '\n\n=== REMINDER ===\nBlood work has been uploaded above. Section 5 MUST include a detailed analysis with specific lab values in a table format. Do NOT say the documents were not provided.'
      });
    }
    
    // Call Claude
    console.log('[AI-V4] Calling Claude API with', messageContent.length, 'content blocks');
    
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
      console.error('[AI-V4] Claude error:', errorText);
      return {
        statusCode: 502,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'AI generation failed', details: errorText })
      };
    }
    
    const aiResult = await anthropicResponse.json();
    const clinicalAnalysis = aiResult.content[0].text;
    
    console.log('[AI-V4] AI analysis generated successfully');
    
    // Generate full HTML report
    const fullHtmlReport = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>BioSync Health Report - ${patientSummary.name}</title>
    <style>
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            max-width: 1100px; 
            margin: 0 auto; 
            padding: 20px; 
        }
        h1, h2, h3 { color: #667eea; }
        h1 { border-bottom: 3px solid #667eea; padding-bottom: 10px; }
        h2 { margin-top: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; }
        .header { text-align: center; margin-bottom: 40px; }
        .info-grid { 
            display: grid; 
            grid-template-columns: 1fr 1fr; 
            gap: 20px; 
            background: #f7fafc; 
            padding: 20px; 
            border-radius: 8px; 
            margin-bottom: 30px;
        }
        .info-item { margin-bottom: 10px; }
        .info-label { font-weight: bold; color: #4a5568; }
        table { 
            border-collapse: collapse; 
            width: 100%; 
            margin: 15px 0; 
        }
        th, td { 
            border: 1px solid #e2e8f0; 
            padding: 8px 12px; 
            text-align: left; 
        }
        th { 
            background-color: #f7fafc; 
            font-weight: bold;
            color: #4a5568;
        }
        .high { color: #dc2626; font-weight: bold; }
        .low { color: #2563eb; font-weight: bold; }
        .clinical-section { 
            background: #fafafa; 
            padding: 20px; 
            border-radius: 8px; 
            margin: 20px 0; 
        }
        ul { margin: 10px 0 10px 20px; }
        li { margin-bottom: 8px; }
        p { margin: 10px 0; }
    </style>
</head>
<body>
    <div class="header">
        <h1>BioSync™ Comprehensive Health Assessment</h1>
        <p>Generated on ${new Date().toLocaleDateString()}</p>
        ${documentsProcessed > 0 ? `<p><strong>${documentsProcessed} medical document(s) analyzed</strong></p>` : ''}
    </div>
    
    <div class="info-grid">
        <div class="info-item">
            <span class="info-label">Patient:</span> ${patientSummary.name}
        </div>
        <div class="info-item">
            <span class="info-label">Age:</span> ${age}
        </div>
        <div class="info-item">
            <span class="info-label">Email:</span> ${formData.email || 'Not provided'}
        </div>
        <div class="info-item">
            <span class="info-label">Phone:</span> ${formData.phone || formData.mobile_phone || 'Not provided'}
        </div>
    </div>
    
    <div class="clinical-section">
        ${clinicalAnalysis}
    </div>
    
    <div style="text-align: center; color: #718096; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
        <p>This report was generated by Be Well LifeStyle Centers BioSync™ AI System.<br>
        For questions or to schedule a consultation, please contact us at (248) 885-9355.</p>
    </div>
</body>
</html>`;
    
    // Update report
    const { error: updateError } = await supabase
      .from('biosync_reports')
      .update({
        report_html: fullHtmlReport,
        clinical_analysis: clinicalAnalysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: 'AI Assistant V4',
        report_status: 'generated'
      })
      .eq('id', id);
    
    if (updateError) {
      console.error('[AI-V4] Update error:', updateError);
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Failed to save report', details: updateError.message })
      };
    }
    
    console.log('[AI-V4] Report updated successfully');
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: true,
        clinical_analysis: clinicalAnalysis,
        documents_analyzed: documentsProcessed,
        message: documentsProcessed > 0 ? 'Analysis complete with documents' : 'Analysis complete without documents'
      })
    };
    
  } catch (error) {
    console.error('[AI-V4] Fatal error:', error);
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