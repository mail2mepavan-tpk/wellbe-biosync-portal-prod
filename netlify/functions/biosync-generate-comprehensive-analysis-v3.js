/**
 * BioSync Comprehensive AI Analysis Generator V3
 * Simplified version using TT's exact PDF reading approach
 */

const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  const reqId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  console.log("[AI-V3] Starting - using TT pattern", { reqId });
  
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  // Check environment variables
  if (!process.env.ANTHROPIC_API_KEY) {
    return { 
      statusCode: 503, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'AI not configured' })
    };
  }

  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!process.env.SUPABASE_URL || !supabaseKey) {
    return { 
      statusCode: 503, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Database not configured' })
    };
  }

  const supabase = createClient(process.env.SUPABASE_URL, supabaseKey);

  try {
    const payload = JSON.parse(event.body);
    const id = payload.reportId || payload.report_id;
    const force = payload.force || false;
    
    console.log('[AI-V3] Processing report:', id);
    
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
    
    // Check if we should reuse existing analysis
    if (!force && report.clinical_analysis && report.clinical_analysis.length > 100) {
      console.log('[AI-V3] Reusing existing analysis');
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
    
    // Fetch uploaded files - EXACTLY like TT does it
    console.log('[AI-V3] Fetching uploaded files...');
    const { data: uploadedFiles, error: filesError } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', id)
      .order('uploaded_at', { ascending: false });
    
    if (filesError) {
      console.error('[AI-V3] Error fetching files:', filesError);
    }
    
    console.log(`[AI-V3] Found ${uploadedFiles?.length || 0} files`);
    
    // Build message content
    const messageContent = [];
    let documentsProcessed = 0;
    let hasBloodWork = false;
    
    // Process files FIRST - exactly like TT
    if (uploadedFiles && uploadedFiles.length > 0) {
      console.log('[AI-V3] Processing uploaded documents...');
      
      // Add header about documents
      messageContent.push({
        type: 'text',
        text: '=== UPLOADED MEDICAL DOCUMENTS ===\nThe following documents have been uploaded for analysis. Please carefully review them and extract all relevant medical information, especially lab values.\n'
      });
      
      for (const file of uploadedFiles) {
        console.log(`[AI-V3] Processing: ${file.file_name}`);
        
        // Skip non-PDF/image files
        if (!file.file_name.match(/\.(pdf|png|jpg|jpeg)$/i)) {
          console.log(`[AI-V3] Skipping non-document file: ${file.file_name}`);
          continue;
        }
        
        // Use file_url directly - like TT does
        const fileUrl = file.file_url;
        
        if (!fileUrl) {
          console.error(`[AI-V3] No URL for file: ${file.file_name}`);
          continue;
        }
        
        try {
          console.log(`[AI-V3] Fetching from: ${fileUrl}`);
          
          // Simple fetch - like TT
          const response = await fetch(fileUrl);
          
          if (!response.ok) {
            console.error(`[AI-V3] Failed to fetch ${file.file_name}: ${response.status}`);
            continue;
          }
          
          // Convert to base64 - like TT
          const arrayBuffer = await response.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          const base64 = buffer.toString('base64');
          
          console.log(`[AI-V3] Successfully converted ${file.file_name} to base64`);
          
          // Determine media type
          let mediaType = 'application/pdf';
          if (file.file_name.toLowerCase().endsWith('.png')) {
            mediaType = 'image/png';
          } else if (file.file_name.toLowerCase().endsWith('.jpg') || file.file_name.toLowerCase().endsWith('.jpeg')) {
            mediaType = 'image/jpeg';
          }
          
          // Add document header
          messageContent.push({
            type: 'text',
            text: `\n--- Document: ${file.file_name} ---\n`
          });
          
          // Add document as image
          messageContent.push({
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: base64
            }
          });
          
          documentsProcessed++;
          
          if (file.file_type === 'bloodwork' || file.file_name.toLowerCase().includes('lab') || file.file_name.toLowerCase().includes('blood')) {
            hasBloodWork = true;
          }
          
        } catch (error) {
          console.error(`[AI-V3] Error processing ${file.file_name}:`, error.message);
        }
      }
      
      console.log(`[AI-V3] Processed ${documentsProcessed} documents`);
      
      if (hasBloodWork) {
        messageContent.push({
          type: 'text',
          text: '\n\n=== BLOOD WORK ANALYSIS REQUIRED ===\nPlease analyze the blood work documents above and create a detailed table showing:\n- Test Name | Result | Reference Range | Status (HIGH/LOW/NORMAL)\n- Include ALL abnormal values\n- Use the EXACT numbers from the lab reports\n\n'
        });
      }
    }
    
    // Add main prompt
    const patientSummary = {
      name: formData.first_name + ' ' + formData.last_name,
      age: age,
      goals: formData.primary_goals || formData.goals,
      medications: formData.medications,
      supplements: formData.supplements,
      conditions: formData.health_conditions || formData.medical_conditions,
      services: formData.services
    };
    
    messageContent.push({
      type: 'text',
      text: `=== PATIENT INFORMATION ===

Generate a comprehensive health analysis for this Be Well BioSync™ patient.

Patient: ${patientSummary.name}, Age ${patientSummary.age}

Create these 9 sections using proper HTML formatting with <h2> tags:
<h2>1) PATIENT SUMMARY</h2>
<h2>2) INTAKE SNAPSHOT</h2>
<h2>3) LIFESTYLE & HABITS</h2>
<h2>4) CLINICAL OVERVIEW</h2>
<h2>5) DIAGNOSTIC WORKUP & BLOOD LABS</h2> ${hasBloodWork ? '- Include specific values from documents above' : ''}
<h2>6) BE WELL SERVICES MAPPING</h2>
<h2>7) 30-DAY STARTER PLAN</h2>
<h2>8) SAFETY & CLEARANCE</h2>
<h2>9) FOLLOW-UP & MILESTONES</h2>

Use proper HTML tags throughout: <p> for paragraphs, <ul><li> for lists, <strong> for emphasis.

${hasBloodWork ? 'CRITICAL: Section 5 MUST include a table with actual lab values from the uploaded documents.' : ''}

Patient Data:
${JSON.stringify(patientSummary, null, 2)}

Additional Details:
${JSON.stringify(formData, null, 2)}`
    });
    
    // Call Claude - using same model as TT
    console.log('[AI-V3] Calling Claude API...');
    
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20240620', // Same as TT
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
      console.error('[AI-V3] Claude error:', errorText);
      return {
        statusCode: 502,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'AI generation failed' })
      };
    }
    
    const aiResult = await anthropicResponse.json();
    const clinicalAnalysis = aiResult.content[0].text;
    
    console.log('[AI-V3] AI analysis generated successfully');
    
    // Generate full HTML report
    const fullHtmlReport = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>BioSync Health Report</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 1100px; margin: 0 auto; padding: 20px; }
        h1, h2, h3 { color: #667eea; }
        h1 { border-bottom: 3px solid #667eea; padding-bottom: 10px; }
        h2 { margin-top: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; }
        .header { text-align: center; margin-bottom: 40px; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; background: #f7fafc; padding: 20px; border-radius: 8px; }
        table { border-collapse: collapse; width: 100%; margin: 15px 0; }
        th, td { border: 1px solid #e2e8f0; padding: 8px; text-align: left; }
        th { background-color: #f7fafc; }
        .high { color: #dc2626; font-weight: bold; }
        .low { color: #2563eb; font-weight: bold; }
    </style>
</head>
<body>
    <div class="header">
        <h1>BioSync™ Comprehensive Health Assessment</h1>
        <p>Generated on ${new Date().toLocaleDateString()}</p>
        ${documentsProcessed > 0 ? `<p><strong>${documentsProcessed} medical document(s) analyzed</strong></p>` : ''}
    </div>
    
    <div class="info-grid">
        <div><strong>Patient:</strong> ${formData.first_name} ${formData.last_name}</div>
        <div><strong>Age:</strong> ${age}</div>
        <div><strong>Email:</strong> ${formData.email}</div>
        <div><strong>Phone:</strong> ${formData.phone || formData.mobile_phone}</div>
    </div>
    
    <div style="margin-top: 30px;">
        ${clinicalAnalysis}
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
        clinical_analysis_by: 'AI Assistant V3',
        report_status: 'generated'
      })
      .eq('id', id);
    
    if (updateError) {
      console.error('[AI-V3] Update error:', updateError);
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Failed to save report' })
      };
    }
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: true,
        clinical_analysis: clinicalAnalysis,
        documents_analyzed: documentsProcessed
      })
    };
    
  } catch (error) {
    console.error('[AI-V3] Error:', error);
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