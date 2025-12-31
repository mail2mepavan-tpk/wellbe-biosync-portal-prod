/**
 * Get patient history for Total Transformation follow-up form
 * Returns intake data and all previous check-ins for cumulative view
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
);

exports.handler = async (event, context) => {
  const cors = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors };
  }

  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: cors,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { patient_id, token } = JSON.parse(event.body);
    
    if (!patient_id || !token) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ error: 'Missing patient ID or token' })
      };
    }

    // Validate token
    const { data: tokenData } = await supabase
      .from('tt_followup_tokens')
      .select('*')
      .eq('token', token)
      .eq('patient_id', patient_id)
      .single();

    if (!tokenData) {
      return {
        statusCode: 401,
        headers: cors,
        body: JSON.stringify({ error: 'Invalid token' })
      };
    }

    // Check expiry
    const now = new Date();
    const expiry = new Date(tokenData.expires_at);
    if (now > expiry) {
      return {
        statusCode: 401,
        headers: cors,
        body: JSON.stringify({ error: 'Token expired' })
      };
    }

    // Get patient info
    const { data: patient, error: patientError } = await supabase
      .from('master_patients')
      .select('id, first_name, last_name, email, phone, patient_id, preferred_location')
      .eq('id', patient_id)
      .single();

    if (patientError || !patient) {
      return {
        statusCode: 404,
        headers: cors,
        body: JSON.stringify({ error: 'Patient not found' })
      };
    }

    // Get initial intake
    const { data: intake } = await supabase
      .from('tt_intakes')
      .select('*')
      .eq('patient_id', patient_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    // Get all previous follow-ups
    const { data: followups } = await supabase
      .from('tt_weekly_followups')
      .select('*')
      .eq('patient_id', patient_id)
      .order('week_number', { ascending: true });

    // Get all weekly plans for context
    const { data: plans } = await supabase
      .from('tt_weekly_plans')
      .select('week_number, summary, approved, created_at')
      .eq('patient_id', patient_id)
      .eq('is_current', true)
      .order('week_number', { ascending: true });

    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({
        patient,
        intake,
        followups: followups || [],
        plans: plans || [],
        current_week: tokenData.week_number
      })
    };

  } catch (error) {
    console.error('Error fetching patient history:', error);
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({ error: 'Failed to load patient history' })
    };
  }
};