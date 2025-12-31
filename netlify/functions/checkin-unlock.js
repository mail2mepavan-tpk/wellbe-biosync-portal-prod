// netlify/functions/checkin-unlock.js
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event) => {
  // CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  // Handle preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
    }

    const { id } = JSON.parse(event.body || '{}');
    if (!id) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'id required' }) };
    }

    console.log('Unlocking check-in:', id);

    const { data, error } = await supabase
      .from('patient_check_ins')
      .update({ locked_by: null, lock_expires_at: null })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Unlock error:', error);
      return { 
        statusCode: 500, 
        headers, 
        body: JSON.stringify({ ok: false, error: error.message }) 
      };
    }

    console.log('Unlock successful:', data);

    return { 
      statusCode: 200, 
      headers, 
      body: JSON.stringify({ ok: true, row: data }) 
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