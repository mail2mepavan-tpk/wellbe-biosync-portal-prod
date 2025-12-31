// netlify/functions/checkin-create.js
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
    console.log('Check-in request received:', body);
    
    // Add detailed logging for debugging iPad issues
    console.log('create hit', { 
      ua: event.headers['user-agent'], 
      loc: body.location, 
      phone: body.phone, 
      name: body.patient_name,
      timestamp: new Date().toISOString()
    });

    // Trust location ONLY from URL on kiosk; whitelist it
    const allowed = ['Birmingham', 'Berkley', 'UWM'];
    const location = allowed.includes((body.location || '').trim()) ? body.location.trim() : 'Birmingham';

    // Clean and validate data with comprehensive sub_service mapping
    const cleanPhone = (body.phone || '').replace(/\D/g,'');
    const toStr = v => (v == null ? '' : String(v)).trim();
    const isNonEmpty = v => toStr(v) !== '';

    let subService =
      body.sub_service ??
      body.service2 ??
      (Array.isArray(body.subReason) ? body.subReason.filter(Boolean).join(', ') : body.subReason) ??
      body.notes?.match(/\bService\s*2\s*:\s*([^\]\n]+)/i)?.[1] ??
      null;

    const row = {
      patient_name: toStr(body.patient_name),
      phone: isNonEmpty(cleanPhone) ? cleanPhone : null,
      email: toStr(body.email),
      service_type: toStr(body.service_type),
      sub_service: isNonEmpty(subService) ? toStr(subService) : null,   // <-- critical
      location: toStr(location) || 'Birmingham',
      status: 'waiting',
      source: body.source || 'enhanced-kiosk',
      device_id: body.device_id || null,
      check_in_time: new Date().toISOString(),
      // business_date is GENERATED - don't insert it
      notes: isNonEmpty(body.notes) ? body.notes : null
    };

    console.log('Creating check-in with:', row);

    // Insert validated record into patient_check_ins table
    const { data, error } = await supabase
      .from('patient_check_ins')
      .insert([row])
      .select()
      .single();
    
    if (error) {
      console.error('Database error:', error);
      throw error;
    }

    console.log('Check-in created:', data);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, checkin: data })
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