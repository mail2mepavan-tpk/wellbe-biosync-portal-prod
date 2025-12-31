// tt-check-patient-status.js - Check patient TT completion status
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { patient_id } = JSON.parse(event.body || '{}');
    
    if (!patient_id) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing patient_id' }) };
    }

    // Get patient TT completion status
    const { data: patient, error } = await supabase
      .from('patients')
      .select('tt_enrollment_status, tt_completion_reward_issued, tt_completion_reward_date, tt_current_week')
      .eq('id', patient_id)
      .single();

    if (error || !patient) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Patient not found' }) };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tt_enrollment_status: patient.tt_enrollment_status || 'not_enrolled',
        tt_current_week: patient.tt_current_week || 0,
        tt_completion_reward_issued: patient.tt_completion_reward_issued || false,
        tt_completion_reward_date: patient.tt_completion_reward_date || null
      })
    };

  } catch (error) {
    console.error('Status check error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};