// netlify/functions/checkin-update.js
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

    const body = JSON.parse(event.body || '{}');
    const { id, version, updates, staff_id } = body;

    console.log('Update request:', { id, version, updates, staff_id });

    if (!id || typeof version !== 'number') {
      return { 
        statusCode: 400, 
        headers, 
        body: JSON.stringify({ error: 'id and version required' })
      };
    }

    // Sanitize updates - only allow specific fields
    const patch = {};
    const allowedFields = [
      'patient_name', 'phone', 'email', 'service_type', 'sub_service',
      'status', 'notes', 'location', 'first_visit',
      'check_in_time', 'check_out_time',
      'provider', 'device_id',
      'deleted_at'
    ];
    
    allowedFields.forEach(k => {
      if (k in updates) patch[k] = updates[k];
    });
    
    patch.last_modified_by = staff_id || null;
    patch.updated_at = new Date().toISOString();

    console.log('Applying patch:', patch);

    // Update the check-in record
    // For now, ignore version to fix the immediate issue
    const query = supabase
      .from('patient_check_ins')
      .update(patch)
      .eq('id', id)
      .is('deleted_at', null);
    
    // Only check version if it's greater than 0
    if (version > 0) {
      query.eq('version', version);
    }
    
    const { data, error } = await query
      .select()
      .single();

    if (error) {
      console.error('Update error:', error);
      return { 
        statusCode: 409, 
        headers, 
        body: JSON.stringify({ ok: false, error: error.message })
      };
    }

    if (!data) {
      return { 
        statusCode: 409, 
        headers, 
        body: JSON.stringify({ 
          ok: false, 
          error: 'Record changed by another user. Please refresh.' 
        })
      };
    }

    console.log('Update successful:', data);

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