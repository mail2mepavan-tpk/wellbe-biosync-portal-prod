/**
 * BioSync Comprehensive AI Analysis Generator V2
 * Fixed version using TT's successful approach for PDF handling
 */

const { createClient } = require('@supabase/supabase-js');

// Node.js 18+ has native fetch, no need for node-fetch
// Using the same approach as TT functions

// Supabase will be initialized after env var check in handler
let supabase;

// Helper functions to trim and sanitize data
function pick(obj = {}, keys = []) {
  const out = {};
  for (const k of keys) if (obj[k] != null) out[k] = obj[k];
  return out;
}

function sanitize(str = "", max = 600) {
  str = String(str);
  return str.length > max ? str.slice(0, max) + " …[truncated]" : str;
}

function buildPatientSummary(fd = {}) {
  const keep = pick(fd, [
    "first_name","last_name","dob","gender","preferred_location",
    "primary_goals","goals","reason_for_inquiry","pain_description",
    "health_conditions","previous_treatments","medications","supplements",
    "special_diet","alcohol_use","tobacco_use","motivation_scale","services"
  ]);
  for (const k of Object.keys(keep)) {
    if (Array.isArray(keep[k])) {
      // Trim arrays to prevent payload bloat
      keep[k] = keep[k].slice(0, 20);
    } else {
      keep[k] = sanitize(keep[k]);
    }
  }
  return keep;
}

exports.handler = async (event, context) => {
  // Generate request ID for tracking
  const crypto = require('crypto');
  const reqId = (crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  console.log("[AI-V2] start", { reqId });
  
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  // Check required environment variables upfront
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('ANTHROPIC_API_KEY not configured');
    return { 
      statusCode: 503, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        ok: false, 
        error: 'AI not configured - please set ANTHROPIC_API_KEY' 
      })
    };
  }

  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                     process.env.SUPABASE_SERVICE_ROLE_KEY || 
                     process.env.SUPABASE_ANON_KEY;

  if (!process.env.SUPABASE_URL || !supabaseKey) {
    console.error('Supabase not configured');
    return { 
      statusCode: 503, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        ok: false, 
        error: 'Database not configured - please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY' 
      })
    };
  }

  // Node.js 18+ has native fetch support

  // Initialize Supabase after env check
  supabase = createClient(process.env.SUPABASE_URL, supabaseKey);

  try {
    const payload = JSON.parse(event.body);
    
    // Accept both parameter names
    const id = payload.reportId || payload.report_id;
    const practitioner_name = payload.practitioner_name;
    const force = payload.force || false;
    
    console.log('[AI-V2] Generating comprehensive analysis', { id, reqId, force });
    
    if (!id) {
      return { 
        statusCode: 400, 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ok: false, 
          error: 'reportId is required' 
        })
      };
    }
    
    // Fetch the report data
    const { data: report, error: fetchError } = await supabase
      .from('biosync_reports')
      .select('id, submission_id, form_data, clinical_analysis')
      .eq('id', id)
      .single();
      
    if (fetchError || !report) {
      console.error('Report fetch failed', id, fetchError);
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ok: false, 
          error: 'Report not found', 
          reportId: id 
        })
      };
    }
    
    // Log for correlation
    console.log(`[AI-V2] Processing report_id: ${id}, submission_id: ${report.submission_id}`, { reqId });
    
    // Idempotency check - skip if already has content unless forced
    if (!force) {
      if (report.clinical_analysis && report.clinical_analysis.length > 100) {
        console.log('[AI-V2] Reusing existing analysis', { id, reqId });
        return { 
          statusCode: 200, 
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ 
            success: true, 
            clinical_analysis: report.clinical_analysis, 
            reused: true,
            reqId
          })
        };
      }
    }
    
    // Build simplified patient summary
    const formData = report.form_data || {};
    const patientSummary = buildPatientSummary(formData);
    
    // Calculate age properly
    const calculateAge = (formData) => {
      const dobFields = ['date_of_birth', 'dob', 'birthdate', 'birth_date', 'dateOfBirth'];
      let dob = null;
      
      for (const field of dobFields) {
        if (formData[field]) {
          dob = formData[field];
          break;
        }
      }
      
      if (!dob) return 'Not provided';
      
      try {
        const birthDate = new Date(dob);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
        return age;
      } catch (error) {
        return 'Not provided';
      }
    };
    
    const age = calculateAge(formData);
    
    // Fetch uploaded documents
    console.log('[AI-V2] Fetching uploaded documents for report:', id);
    const { data: uploadedFiles, error: filesError } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', id)
      .order('uploaded_at', { ascending: false });
    
    if (filesError) {
      console.error('[AI-V2] Error fetching uploaded files:', filesError);
    }
    
    console.log(`[AI-V2] Found ${uploadedFiles?.length || 0} uploaded files for report ${id}`);
    if (uploadedFiles && uploadedFiles.length > 0) {
      console.log('[AI-V2] Uploaded files details:');
      uploadedFiles.forEach((f, idx) => {
        console.log(`  ${idx + 1}. ${f.file_name} - Type: ${f.file_type || 'unknown'} - URL: ${f.file_url}`);
      });
    }
    
    // Build messages with trimmed data
    const messageContent = [];
    
    // Process uploaded documents FIRST (like TT does)
    let documentsAnalyzed = 0;
    let hasBloodWork = false;
    
    if (uploadedFiles && uploadedFiles.length > 0) {
      console.log('\n[AI-V2] === Starting Document Processing ===');
      
      // Add header instruction about documents
      messageContent.push({
        type: 'text',
        text: '=== MEDICAL DOCUMENTS PROVIDED FOR ANALYSIS ===\nThe following medical documents have been uploaded. Please analyze them carefully and extract all specific values, especially HIGH and LOW lab results.\n'
      });
      
      for (let i = 0; i < uploadedFiles.length; i++) {
        const file = uploadedFiles[i];
        
        try {
          console.log(`\n[AI-V2] Processing file ${i + 1}/${uploadedFiles.length}: ${file.file_name}`);
          
          // Validate file type
          if (!file.file_name.match(/\.(pdf|png|jpg|jpeg)$/i)) {
            console.log(`[AI-V2] Skipping non-PDF/image file: ${file.file_name}`);
            continue;
          }
          
          // Get the URL - check multiple possible locations
          let fileUrl = file.file_url;
          
          // If file_url is missing or invalid, check metadata
          if (!fileUrl || !fileUrl.startsWith('http')) {
            if (file.metadata && file.metadata.public_url) {
              fileUrl = file.metadata.public_url;
              console.log(`[AI-V2] Using URL from metadata for ${file.file_name}`);
            } else if (file.public_url) {
              fileUrl = file.public_url;
              console.log(`[AI-V2] Using public_url field for ${file.file_name}`);
            }
          }
          
          // If still no valid URL, try to construct it
          if (!fileUrl || !fileUrl.startsWith('http')) {
            if (file.file_path && file.file_path.startsWith('http')) {
              fileUrl = file.file_path;
              console.log(`[AI-V2] Using file_path as URL for ${file.file_name}`);
            } else if (file.bucket_path) {
              // Try to construct URL from bucket path
              const bucketName = file.bucket_name || 'biosync-uploads';
              fileUrl = `https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/${bucketName}/${file.bucket_path}`;
              console.log(`[AI-V2] Constructed URL from bucket path for ${file.file_name}`);
            }
          }
          
          // Final validation
          if (!fileUrl || !fileUrl.startsWith('http')) {
            console.error(`[AI-V2] Could not find valid URL for ${file.file_name}. Available fields:`, {
              file_url: file.file_url,
              public_url: file.public_url,
              file_path: file.file_path,
              bucket_path: file.bucket_path,
              metadata: file.metadata
            });
            continue;
          }
          
          console.log(`[AI-V2] Fetching from URL: ${fileUrl}`);
          
          // Fetch the file
          let fileResponse;
          try {
            fileResponse = await fetch(fileUrl);
          } catch (fetchErr) {
            console.error(`[AI-V2] Fetch error for ${file.file_name}:`, fetchErr.message);
            continue;
          }
          
          if (!fileResponse.ok) {
            console.error(`[AI-V2] Failed to fetch file: ${file.file_name}, Status: ${fileResponse.status} ${fileResponse.statusText}`);
            // Try to get error body
            try {
              const errorText = await fileResponse.text();
              console.error(`[AI-V2] Error response:`, errorText.substring(0, 200));
            } catch {}
            continue;
          }
          
          const contentType = fileResponse.headers.get('content-type');
          console.log(`[AI-V2] Content-Type: ${contentType}`);
          
          // Get the file as an array buffer (native fetch doesn't have .buffer())
          const arrayBuffer = await fileResponse.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          console.log(`[AI-V2] Downloaded ${buffer.length} bytes`);
          
          // Convert to base64
          const base64 = buffer.toString('base64');
          console.log(`[AI-V2] Base64 conversion successful, length: ${base64.length}`);
          
          // Determine media type (like TT does)
          let mediaType = 'application/pdf';
          if (contentType) {
            if (contentType.includes('image/jpeg')) mediaType = 'image/jpeg';
            else if (contentType.includes('image/png')) mediaType = 'image/png';
            else if (contentType.includes('application/pdf')) mediaType = 'application/pdf';
          } else {
            // Fallback to file extension
            if (file.file_name.toLowerCase().endsWith('.jpg') || file.file_name.toLowerCase().endsWith('.jpeg')) {
              mediaType = 'image/jpeg';
            } else if (file.file_name.toLowerCase().endsWith('.png')) {
              mediaType = 'image/png';
            }
          }
          
          console.log(`[AI-V2] Using media type: ${mediaType}`);
          
          // Add document context (like TT does)
          messageContent.push({
            type: 'text',
            text: `\n--- DOCUMENT ${documentsAnalyzed + 1}: ${file.file_name} ---\nType: ${file.file_type || 'Medical Document'}\nDescription: ${file.description || 'No description provided'}\n\nPlease analyze the following document and extract all relevant medical information, especially any lab values marked as HIGH or LOW:\n`
          });
          
          // Add the document as image
          messageContent.push({
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: base64
            }
          });
          
          documentsAnalyzed++;
          
          // Check if it's blood work
          if (file.file_type === 'blood_work' || 
              file.file_name.toLowerCase().includes('blood') || 
              file.file_name.toLowerCase().includes('lab')) {
            hasBloodWork = true;
          }
          
          console.log(`[AI-V2] Successfully added ${file.file_name} to analysis`);
          
        } catch (fileError) {
          console.error(`[AI-V2] Error processing file ${file.file_name}:`, fileError.message);
          console.error('[AI-V2] Stack:', fileError.stack);
        }
      }
      
      console.log(`\n[AI-V2] Document processing complete: ${documentsAnalyzed} of ${uploadedFiles.length} processed`);
      
      if (documentsAnalyzed === 0 && uploadedFiles.length > 0) {
        console.error('[AI-V2] WARNING: No documents were successfully processed!');
        console.error('[AI-V2] Check the logs above for URL resolution or fetch errors');
      }
      
      // Add specific blood work instructions if found
      if (hasBloodWork) {
        messageContent.push({
          type: 'text',
          text: `\n\n=== BLOOD WORK ANALYSIS INSTRUCTIONS ===
Please provide a detailed analysis of the blood work documents above, including:

1. **Abnormal Values Table**: Create a clear table showing:
   - Test Name | Result | Reference Range | Status (HIGH/LOW)
   - Include ALL values marked as HIGH or LOW in the documents
   - Use the exact numbers from the lab reports

2. **Clinical Significance**: Explain what each abnormal value indicates

3. **Recommendations**: Specific dietary, lifestyle, or supplement suggestions

4. **Be Well Services**: Which services would help address these findings

CRITICAL: Use the ACTUAL VALUES from the documents above. Do not use placeholder or example values.`
        });
      }
    }
    
    // Then add the main prompt with patient data
    messageContent.push({ 
      type: "text", 
      text: `\n\n=== PATIENT INFORMATION ===

You are generating a comprehensive health analysis for a Be Well BioSync™ patient.

Patient Age: ${age}

Follow EXACTLY these 9 sections (h2 headers): 
1) PATIENT SUMMARY
2) INTAKE SNAPSHOT
3) LIFESTYLE & HABITS
4) CLINICAL OVERVIEW
5) DIAGNOSTIC WORKUP & BLOOD LABS${hasBloodWork ? ' - MUST include specific values from the uploaded documents above' : ''}
6) BE WELL SERVICES MAPPING
7) 30-DAY STARTER PLAN
8) SAFETY & CLEARANCE
9) FOLLOW-UP & MILESTONES

Rules:
- No diagnoses or doses. Use "consider / if appropriate".
- Base all recommendations on the data provided ONLY.
- Clean HTML only (<h2>, <h3>, <ul><li>, <p>, <table>).
${hasBloodWork ? '- Section 5 MUST include a table of lab values from the uploaded documents with exact numbers.' : ''}
- Do NOT include a PRACTITIONER NOTES section

PATIENT DATA:
${JSON.stringify(patientSummary, null, 2)}`
    });
    
    // Final reminder if documents were analyzed
    if (documentsAnalyzed > 0) {
      messageContent.push({
        type: 'text',
        text: `\n\n=== REMINDER ===\n${documentsAnalyzed} medical document(s) have been provided above. Your analysis MUST include specific findings from these documents, especially in Section 5 (DIAGNOSTIC WORKUP & BLOOD LABS).`
      });
    }
    
    console.log(`\n[AI-V2] Sending to Claude with ${messageContent.length} content blocks`);
    
    const messages = [{
      role: "user",
      content: messageContent
    }];
    
    // Enhanced error handling with timeout
    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("Claude timeout after 25s")), 25000));
    const apiCall = fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-3-5-sonnet-20240620", // Using TT's model version
        max_tokens: 4096,
        temperature: 0,
        messages
      })
    });
    
    let response;
    try {
      response = await Promise.race([apiCall, timeout]);
    } catch (e) {
      console.error("[AI-V2] Anthropic request error:", e, { reqId });
      return {
        statusCode: 503,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ok:false, error:"AI service timeout", details:e.message, reqId })
      };
    }
    
    const raw = await response.text();
    
    // Special case for rate limits
    if (response.status === 429) {
      console.error("[AI-V2] Anthropic rate limit:", raw, { reqId });
      return {
        statusCode: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "20" },
        body: JSON.stringify({ ok:false, error:"AI rate limit. Please retry shortly.", details: raw.slice(0,800), reqId })
      };
    }
    
    if (!response.ok) {
      console.error("[AI-V2] Anthropic non-OK", response.status, raw, { reqId });
      return {
        statusCode: 502,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ok:false, error:"AI generation failed", details:raw.slice(0,800), reqId })
      };
    }
    
    let ai;
    try { ai = JSON.parse(raw); } catch {
      console.error("[AI-V2] Anthropic JSON parse error", raw, { reqId });
      return {
        statusCode: 502,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ok:false, error:"Bad AI response", details: raw.slice(0,800), reqId })
      };
    }
    
    const comprehensiveAnalysis = (ai?.content?.[0]?.text || "").trim();
    if (!comprehensiveAnalysis) {
      return {
        statusCode: 502,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ok:false, error:"Empty AI content", reqId })
      };
    }
    
    console.log('[AI-V2] AI analysis generated successfully');
    
    // Generate the full HTML report with AI analysis
    const fullHtmlReport = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>BioSync Health Report - ${formData.name || 'Patient'}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 1100px; margin: 0 auto; padding: 20px; }
        h1, h2, h3 { color: #667eea; }
        h1 { border-bottom: 3px solid #667eea; padding-bottom: 10px; }
        h2 { margin-top: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px; }
        .header { text-align: center; margin-bottom: 40px; }
        .section { margin-bottom: 30px; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; background: #f7fafc; padding: 20px; border-radius: 8px; }
        .info-item { margin-bottom: 10px; }
        .info-label { font-weight: bold; color: #4a5568; }
        ul { margin-left: 20px; }
        li { margin-bottom: 8px; }
        .clinical-section { background: #f0f4ff; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
        table { border-collapse: collapse; width: 100%; margin: 15px 0; }
        th, td { border: 1px solid #e2e8f0; padding: 8px; text-align: left; }
        th { background-color: #f7fafc; font-weight: bold; }
        .high { color: #e53e3e; font-weight: bold; }
        .low { color: #3182ce; font-weight: bold; }
        @media print { body { max-width: 100%; } }
    </style>
</head>
<body>
    <div class="header">
        <h1>BioSync™ Comprehensive Health Assessment</h1>
        <p>Generated on ${new Date().toLocaleDateString()}</p>
        ${documentsAnalyzed > 0 ? `<p><strong>${documentsAnalyzed} medical document(s) analyzed</strong></p>` : ''}
    </div>
    
    <div class="section">
        <h2>Patient Information</h2>
        <div class="info-grid">
            <div class="info-item">
                <span class="info-label">Name:</span> ${formData.name || 'Not provided'}
            </div>
            <div class="info-item">
                <span class="info-label">Age:</span> ${formData.date_of_birth ? calculateAge(formData.date_of_birth) : 'Not provided'}
            </div>
            <div class="info-item">
                <span class="info-label">Email:</span> ${formData.email || 'Not provided'}
            </div>
            <div class="info-item">
                <span class="info-label">Phone:</span> ${formData.phone || 'Not provided'}
            </div>
        </div>
    </div>
    
    <div class="clinical-section">
        ${comprehensiveAnalysis}
    </div>
    
    <div class="section">
        <p style="text-align: center; color: #718096; margin-top: 40px;">
            This report was generated by Be Well LifeStyle Centers BioSync™ AI System.<br>
            For questions or to schedule a consultation, please contact us at (248) 885-9355.
        </p>
    </div>
</body>
</html>
`;

    // Update the report with both the comprehensive analysis AND the full HTML report
    const { error: updateError } = await supabase
      .from("biosync_reports")
      .update({
        report_html: fullHtmlReport,
        clinical_analysis: comprehensiveAnalysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: practitioner_name || "AI Assistant V2",
        report_status: "generated"
      })
      .eq("id", id);

    if (updateError) {
      console.error("[AI-V2] Supabase update error:", updateError, { reqId });
      console.error("[AI-V2] Update details:", {
        reportId: id,
        errorMessage: updateError.message,
        errorCode: updateError.code,
        errorDetails: updateError.details
      });
      return { statusCode: 500, headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ 
          ok:false, 
          error:"DB update failed", 
          details: updateError.message,
          reqId 
        }) };
    }

    await supabase.from("biosync_notes_audit").insert({
      report_id: id,
      action: "comprehensive_analysis_generated_v2",
      changed_by: practitioner_name || "AI Assistant V2",
      new_value: JSON.stringify({
        model: "claude-3-5-sonnet-20240620",
        prompt_version: "v2.0",
        documents_analyzed: documentsAnalyzed,
        has_blood_work: hasBloodWork,
        req_id: reqId,
        timestamp: new Date().toISOString()
      }),
      created_at: new Date().toISOString()
    });
    
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        success:true, 
        clinical_analysis: comprehensiveAnalysis,
        documents_analyzed: documentsAnalyzed,
        message: `Analysis generated successfully. ${documentsAnalyzed} document(s) analyzed.`
      })
    };

  } catch (error) {
    console.error('[AI-V2] Comprehensive analysis error:', error);
    console.error('[AI-V2] Error stack:', error.stack);
    
    // Return 503 for timeout or service errors
    if (error.message.includes('timeout') || error.message.includes('Claude API')) {
      return {
        statusCode: 503,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ok: false,
          error: 'AI service temporarily unavailable. Please try again.',
          details: error.message,
          stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        })
      };
    }
    
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: false,
        error: 'Failed to generate comprehensive analysis',
        details: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      })
    };
  }
};

// Helper function to calculate age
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