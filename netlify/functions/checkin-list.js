// netlify/functions/checkin-list.js
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

const TZ = process.env.TIMEZONE || 'America/Detroit';

function todayDetroit() {
  // Returns "YYYY-MM-DD" in Detroit time (en-CA is ISO-like)
  return new Date().toLocaleDateString('en-CA', { timeZone: TZ });
}

exports.handler = async (event) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store'
  };

  // Handle preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
    }

    const { location, since_iso, id } = JSON.parse(event.body || '{}');
    const allowed = ['Birmingham', 'Berkley', 'UWM'];
    const loc = allowed.includes((location || '').trim()) ? location.trim() : 'Birmingham';
    const business_date = todayDetroit();

    console.log('List request:', { location: loc, business_date, since_iso, id });

    let query = supabase.from('patient_check_ins')
      .select('*')
      .eq('location', loc)
      .is('deleted_at', null)
      .eq('business_date', business_date)
      .order('updated_at', { ascending: true });
    
    if (id) {
      query = query.eq('id', id); // support "fetch latest by id"
    }

    // Since guard - be forgiving about since_iso
    const now = new Date();
    let applySince = false;
    if (since_iso) {
      const d = new Date(since_iso);
      if (!isNaN(d) && (now - d) > 120000) { // older than 2 minutes
        applySince = true;
        query = query.gte('updated_at', d.toISOString());
        console.log(`Applying since filter: ${d.toISOString()}`);
      } else {
        console.log(`Ignoring since_iso (too recent or invalid): ${since_iso}`);
      }
    }

    const { data, error } = await query;
    
    if (error) {
      console.error('Query error:', error);
      throw error;
    }

    console.log(`Found ${data?.length || 0} check-ins for ${loc} on ${business_date}`);

    return { 
      statusCode: 200, 
      headers, 
      body: JSON.stringify({ ok: true, rows: data || [] }) 
    };
  } catch (e) {
    console.error('Handler error:', e);
    return { 
      statusCode: 500, 
      headers, 
      body: JSON.stringify({ ok: false, error: String(e.message || e) }) 
    };
  }
};