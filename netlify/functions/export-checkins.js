const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const { date, locationId } = JSON.parse(event.body);
    
    const { data, error } = await supabase
      .from('patient_checkins')
      .select('*')
      .eq('location_id', locationId)
      .gte('created_at', `${date}T00:00:00`)
      .lte('created_at', `${date}T23:59:59`);

    if (error) throw error;

    const transformed = data.map(ci => ({
      patient_name: ci.patient_name,
      services: ci.services,
      check_in_time: ci.created_at,
      is_new_patient: ci.is_new_patient,
      // add these fields if available
      payment_method: ci.payment_method || null,
      payer_name:     ci.payer_name     || null
    }));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        date,
        location_id: locationId,
        checkins: transformed
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
};