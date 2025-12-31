const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    // Get location and date from query parameters
    const { location, date } = event.queryStringParameters || {};
    
    if (!date) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Date parameter is required' })
      };
    }

    console.log(`📍 Fetching patients for location: ${location || 'all'}, date: ${date}`);

    // Build query
    let query = supabase
      .from('patient_checkins')
      .select('*')
      .eq('date_in', date)
      .is('deleted_at', null)
      .order('time_in', { ascending: true });

    // Add location filter if specified
    if (location && location !== 'all') {
      query = query.eq('location', location);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Supabase error:', error);
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'Failed to fetch patient data' })
      };
    }

    // Transform data to match expected format
    const checkins = data.map(row => ({
      id: row.id,
      patient_name: row.name,
      phone: row.phone,
      dateIn: row.date_in,
      timeIn: row.time_in,
      firstVisit: row.first_visit,
      services: [row.service1, row.service2].filter(s => s && s !== '-'),
      check_in_time: row.time_in,
      is_new_patient: row.first_visit === 'YES',
      waitTime: row.wait_time,
      status: row.status,
      acknowledgedBy: row.acknowledged_by || '',
      comment: row.comment || '',
      location: row.location,
      practitioner_assignments: row.practitioner_assignments || {},
      service_amounts: row.service_amounts || {},
      service_tips: row.service_tips || {},
      service_payments: row.service_payments || {}
    }));

    console.log(`✅ Found ${checkins.length} patients for ${location || 'all locations'} on ${date}`);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        date,
        location,
        checkins
      })
    };
  } catch (err) {
    console.error('Server error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};