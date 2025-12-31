/**
 * BioSync AI Clinical Analysis Generator
 * Generates the 4-section clinical analysis using Claude
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                   process.env.SUPABASE_SERVICE_ROLE_KEY || 
                   process.env.SUPABASE_ANON_KEY;

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  supabaseKey || ''
);

// Claude Guidelines for Clinical Analysis
const CLAUDE_CLINICAL_GUIDELINES = `
You are generating the AI Clinical Analysis block for a Be Well BioSync™ report.
Use ONLY the data provided in the payload. Do not infer or invent.
Write client-friendly, concise bullets. No diagnoses or disease claims. Use "consider/if appropriate" language.
Never mention cancer or any contraindication unless it appears in safety.flags.
If a field is missing, write "Not provided" or omit that line.

Output format (HTML fragments only — no <html>/<body> wrappers)

Render exactly these sections in this order:

1) Clinical Overview
    • 3–6 bullets summarizing the key picture from intake + lifestyle + labs.
    • Use plain language. If labs include ranges, cite value and unit (and "low/hi/optimal" if the range is in payload).
    • If everything is normal, say "Overall within optimal ranges; minor opportunities: …".

2) Suggested Recommendations

Organize as short bullet groups (max 8 bullets total):
    • Lifestyle: sleep routine, stress skills, movement/training frequency based on reported data (sleep hours, stress level 1–10, training/week).
    • Nutrition: simple adds/subs aligned with dietary preferences/restrictions.
    • Be Well services: map to interest + safety (e.g., red light, massage, chiropractic).
    • Follow-up labs (optional): only if relevant to goals/symptoms; name the test, don't over-order.

3) Summary for Clinical Discussion
    • 2–3 sentences tying the person's goals to the recommended next steps; no medical claims.

4) Practitioner Notes
    • Output a small header "📝 Practitioner Notes" and a 1-line italic placeholder: "Add provider notes here."
    • If practitioner.note is provided, show it as a quoted block under the header.
    • If practitioner.add_ai_note === true, append a clearly labeled block:
      --- AI Assistant Addition (YYYY-MM-DD HH:mm, by {practitioner.name}) ---
      {brief, 3–5 bullet recap of what changed or why}
      --- End AI Addition ---

Data rules
    • Read from these objects only: intake, lifestyle, labs, goals, safety, practitioner.
    • Lifestyle fields may include: sleep_hours, stress_level_1_10, training_sessions_per_week, diet_type_or_prefs, food_restrictions, injury_history, menopause_status (or hormonal_status), alcohol_use, tobacco_use. If absent, say "Not provided."
    • Labs: summarize only supplied markers. Do not infer missing markers. Do not give treatment doses.
    • Services: recommend only items in intake.services_selected and mark others as "discuss at intake" if not selected.
    • Safety: if safety.flags is empty → include one green line "No contraindications reported." If not empty → list them briefly and use "hold until cleared" wording.

Tone & length
    • Bullets ≤ 20 words each. Avoid jargon.
    • Max ~180 words across sections 1–3 (notes excluded).

Return only the four sections as HTML fragments.
`;

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const payload = JSON.parse(event.body);
    console.log('Generating AI Clinical Analysis for:', payload.report_id);
    
    const { report_id, practitioner_name, practitioner_note, add_ai_note } = payload;
    
    if (!report_id) {
      throw new Error('Report ID required');
    }
    
    // Fetch the report data
    const { data: report, error: fetchError } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', report_id)
      .single();
      
    if (fetchError || !report) {
      throw new Error('Report not found');
    }
    
    // Build the payload for Claude
    const formData = report.form_data || {};
    
    // Extract lifestyle data from form
    const lifestyle = {
      sleep_hours: formData.sleep_hours || "Not provided",
      stress_level_1_10: formData.stress_level || formData.stress_scale || "Not provided",
      training_sessions_per_week: formData.training_days_per_week || formData.exercise_frequency || "Not provided",
      diet_type_or_prefs: formData.dietary_pattern || formData.diet_preferences || "Not provided",
      food_restrictions: formData.restrictions || formData.allergies || "None",
      injury_history: formData.injury_history || formData.previous_injuries || "Not provided",
      menopause_status: formData.menopause_status || "Not applicable",
      alcohol_use: formData.alcohol_use || formData.alcohol_frequency || "Not provided",
      tobacco_use: formData.tobacco_use || "None"
    };
    
    // Extract lab data if available
    const labs = {
      summary: "Patient-provided lab data",
      markers: [] // This would be populated from uploaded blood work
    };
    
    // If there's blood work data, parse it
    if (report.blood_work_data) {
      try {
        const bloodWork = JSON.parse(report.blood_work_data);
        labs.markers = bloodWork.markers || [];
      } catch (e) {
        console.log('No structured blood work data available');
      }
    }
    
    // Build the Claude payload
    const claudePayload = {
      intake: {
        name: `${formData.first_name || ''} ${formData.last_name || ''}`.trim(),
        dob: formData.dob,
        phone: formData.phone || formData.mobile_phone,
        email: formData.email,
        location: formData.preferred_location,
        services_selected: formData.services || [],
        primary_goals: formData.primary_goals,
        timeline: formData.timeline
      },
      lifestyle,
      labs,
      goals: formData.primary_goals ? formData.primary_goals.split(',').map(g => g.trim()) : [],
      safety: { flags: report.safety_flags || [] },
      practitioner: {
        name: practitioner_name || "Staff",
        note: practitioner_note,
        add_ai_note: add_ai_note || false
      }
    };
    
    // Call Claude API
    console.log('Calling Claude API with clinical analysis request...');
    
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: `${CLAUDE_CLINICAL_GUIDELINES}\n\nPatient Data:\n${JSON.stringify(claudePayload, null, 2)}`
        }]
      })
    });

    if (!response.ok) {
      console.error('Claude API error:', response.status);
      const errorText = await response.text();
      console.error('Error details:', errorText);
      throw new Error('Failed to generate clinical analysis');
    }

    const data = await response.json();
    const clinicalAnalysis = data.content[0].text;
    
    // Update the report with the new clinical analysis
    const { error: updateError } = await supabase
      .from('biosync_reports')
      .update({
        clinical_analysis: clinicalAnalysis,
        clinical_analysis_generated_at: new Date().toISOString(),
        clinical_analysis_by: practitioner_name || 'AI Assistant'
      })
      .eq('id', report_id);
      
    if (updateError) {
      console.error('Failed to update report:', updateError);
      throw updateError;
    }
    
    // Log the update in audit trail
    await supabase
      .from('biosync_notes_audit')
      .insert({
        report_id,
        action: 'clinical_analysis_generated',
        changed_by: practitioner_name || 'AI Assistant',
        new_value: clinicalAnalysis,
        metadata: {
          add_ai_note,
          timestamp: new Date().toISOString()
        }
      });
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        clinical_analysis: clinicalAnalysis,
        report_id,
        message: 'Clinical analysis generated successfully'
      })
    };

  } catch (error) {
    console.error('Clinical analysis error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        success: false,
        error: 'Failed to generate clinical analysis',
        details: error.message
      })
    };
  }
};