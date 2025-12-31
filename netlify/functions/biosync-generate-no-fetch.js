/**
 * BioSync AI Analysis without file fetching
 * This version tells the AI about uploaded files without fetching them
 */

const { createClient } = require('@supabase/supabase-js');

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
      keep[k] = keep[k].slice(0, 20);
    } else {
      keep[k] = sanitize(keep[k]);
    }
  }
  return keep;
}

exports.handler = async (event, context) => {
  console.log("[NO-FETCH] Function started");
  
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  try {
    // Check required environment variables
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
          error: 'Database not configured' 
        })
      };
    }

    // Initialize Supabase
    supabase = createClient(process.env.SUPABASE_URL, supabaseKey);

    const payload = JSON.parse(event.body);
    const id = payload.reportId || payload.report_id;
    
    console.log('[NO-FETCH] Report ID:', id);
    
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
      .select('id, submission_id, form_data')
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
    
    // Calculate age
    const formData = report.form_data || {};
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
    
    // Fetch uploaded documents info
    console.log('Fetching uploaded documents for report:', id);
    const { data: uploadedFiles, error: filesError } = await supabase
      .from('biosync_uploaded_files')
      .select('*')
      .eq('report_id', id);
    
    if (filesError) {
      console.error('Error fetching uploaded files:', filesError);
    }
    
    console.log(`[NO-FETCH] Found ${uploadedFiles?.length || 0} uploaded files`);
    
    // Build patient summary
    const patientSummary = buildPatientSummary(formData);
    
    // Build the prompt
    let prompt = `You are generating a comprehensive health analysis for a Be Well BioSync™ patient.

Patient Age: ${age}

`;

    // Add info about uploaded files
    if (uploadedFiles && uploadedFiles.length > 0) {
      prompt += `IMPORTANT: The following blood work documents have been uploaded:
`;
      uploadedFiles.forEach(file => {
        prompt += `- ${file.file_name} (${file.file_type})\n`;
      });
      prompt += `
Since I cannot directly access the uploaded PDFs in this version, please note in Section 5 that blood work has been uploaded and requires manual review by the practitioner.

`;
    }

    prompt += `Follow EXACTLY these 10 sections (h2 headers): 
1) PATIENT SUMMARY
2) INTAKE SNAPSHOT
3) LIFESTYLE & HABITS
4) CLINICAL OVERVIEW
5) DIAGNOSTIC WORKUP & BLOOD LABS
6) BE WELL SERVICES MAPPING
7) 30-DAY STARTER PLAN
8) SAFETY & CLEARANCE
9) FOLLOW-UP & MILESTONES
10) PRACTITIONER NOTES

Rules:
- No diagnoses or doses. Use "consider / if appropriate".
- Base all recs on the data below ONLY. DO NOT invent or hallucinate any information.
- Clean HTML only (<h2>, <h3>, <ul><li>, <p>).
${uploadedFiles && uploadedFiles.length > 0 ? '- For Section 5: Note that blood work documents have been uploaded and require practitioner review.' : ''}
- For section 10 (PRACTITIONER NOTES): Output ONLY this exact content:
  <h2>10) PRACTITIONER NOTES</h2>
  <p><em>Practitioner notes will be added here after consultation.</em></p>

PATIENT DATA (JSON):
${JSON.stringify(patientSummary, null, 2)}`;

    // Call Claude API
    console.log('Calling Claude API...');
    const anthropicResponse = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 4000,
        messages: [{
          role: "user",
          content: prompt
        }]
      })
    });

    if (!anthropicResponse.ok) {
      const errorText = await anthropicResponse.text();
      console.error('Claude API error:', errorText);
      throw new Error(`AI API error: ${anthropicResponse.status}`);
    }

    const aiResult = await anthropicResponse.json();
    
    if (!aiResult.content || !aiResult.content[0] || !aiResult.content[0].text) {
      console.error('Unexpected AI response format:', aiResult);
      throw new Error('Invalid AI response format');
    }
    
    const comprehensiveAnalysis = aiResult.content[0].text;
    
    // Generate the full HTML report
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
        @media print { body { max-width: 100%; } }
    </style>
</head>
<body>
    <div class="header">
        <h1>BioSync™ Comprehensive Health Assessment</h1>
        <p>Generated on ${new Date().toLocaleDateString()}</p>
    </div>
    
    <div class="section">
        <h2>Patient Information</h2>
        <div class="info-grid">
            <div class="info-item">
                <span class="info-label">Name:</span> ${formData.name || 'Not provided'}
            </div>
            <div class="info-item">
                <span class="info-label">Age:</span> ${age}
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

    // Update the report
    const { error: updateError } = await supabase
      .from("biosync_reports")
      .update({
        report_html: fullHtmlReport,
        clinical_analysis: comprehensiveAnalysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: "AI Assistant (No-Fetch)",
        report_status: "generated"
      })
      .eq("id", id);

    if (updateError) {
      console.error("Supabase update error:", updateError);
      return { 
        statusCode: 500, 
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ ok:false, error:"DB update failed" }) 
      };
    }
    
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        success: true, 
        clinical_analysis: comprehensiveAnalysis,
        message: 'Analysis generated without file fetching'
      })
    };

  } catch (error) {
    console.error('[NO-FETCH] Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        success: false,
        error: 'Failed to generate analysis',
        details: error.message
      })
    };
  }
};