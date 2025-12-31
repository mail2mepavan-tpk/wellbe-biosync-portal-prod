// netlify/functions/tt-get-intake.js
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);

exports.handler = async (event) => {
  try {
    if (event.httpMethod !== 'GET') {
      return { statusCode: 405, body: 'Method Not Allowed' };
    }
    const patientId = (event.queryStringParameters && event.queryStringParameters.patient_id) || '';
    if (!patientId) return { statusCode: 400, body: 'Missing patient_id' };

    const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false }});

    // newest first
    const { data, error } = await supabase
      .from('tt_intakes')
      .select('id, patient_id, form_data, is_current_version, created_at, version_number, version_notes')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) return { statusCode: 500, body: JSON.stringify({ error: error.message }) };

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        // allow staff portal
        'Access-Control-Allow-Origin': 'https://bewelllifestylecenters.com',
      },
      body: JSON.stringify({ intake: data && data[0] ? data[0] : null })
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e.message }) };
  }
};