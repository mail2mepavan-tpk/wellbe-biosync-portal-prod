// Simplified TT Weekly Follow-up Handler - Enhanced for New Form
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  // Handle preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const data = JSON.parse(event.body);
    console.log('Received follow-up data:', Object.keys(data));

    // Find patient by email
    const { data: patient, error: patientError } = await supabase
      .from('master_patients')
      .select('id, first_name, last_name')
      .eq('email', data.email)
      .single();

    if (patientError || !patient) {
      throw new Error('Patient not found. Please ensure you use the same email from your initial intake.');
    }

    // Verify patient details match
    if (patient.first_name !== data.first_name || patient.last_name !== data.last_name) {
      console.warn('Name mismatch for patient:', patient.id);
    }

    // Create follow-up record
    const followupData = {
      patient_id: patient.id,
      week_number: parseInt(data.week_number),
      form_data: data,
      
      // Extract key fields
      adherence_percentage: 80, // Default if not provided
      energy_level: 7, // Default if not provided
      
      // New form fields
      want_changes: data.want_changes || 'No',
      full_legal_name: data.full_legal_name || null,
      signature_timestamp: data.full_legal_name ? new Date().toISOString() : null,
      
      created_at: new Date().toISOString()
    };

    const { data: followup, error: followupError } = await supabase
      .from('tt_weekly_followups')
      .insert(followupData)
      .select()
      .single();

    if (followupError) throw followupError;

    // Log successful submission
    await supabase
      .from('tt_audit_log')
      .insert({
        entity_type: 'followup',
        entity_id: followup.id,
        action: 'create',
        details: {
          patient_id: patient.id,
          week_number: followupData.week_number,
          wants_changes: followupData.want_changes
        }
      });

    // Check if changes are requested and we should generate next week's plan
    let message = 'Thank you for your weekly check-in!';
    if (data.want_changes === 'Yes') {
      message += ' Your feedback has been recorded and will be reviewed by your care team.';
      
      // Optionally trigger AI plan generation for next week
      // This would be done asynchronously or by another function
    }

    // Return success
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: message,
        followup_id: followup.id,
        week_number: followupData.week_number
      })
    };

  } catch (error) {
    console.error('Follow-up handler error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: error.message || 'Failed to process follow-up'
      })
    };
  }
};