// netlify/functions/checkin-sync-supabase.js
// Backward-compat shim: accepts legacy kiosk payloads and creates/gets a check-in.
// UWM-only by location filter in payload.

import { createClient } from '@supabase/supabase-js';

const supa = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

const TZ = process.env.TIMEZONE || 'America/Detroit';
function todayDetroit() {
  return new Date().toLocaleDateString('en-CA', { timeZone: TZ }); // YYYY-MM-DD
}

export const handler = async (event) => {
  // CORS + preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST,OPTIONS'
      },
      body: ''
    };
  }
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  };
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok:false, error:'Method Not Allowed' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');

    // Legacy payloads can have various field names — normalize them.
    const patient_name = (body.patient_name || body.name || body.fullName || '').trim();
    const phone = (body.phone || body.patient_phone || body.mobile || '').toString().replace(/\D/g, '');
    const email = (body.email || body.patient_email || '').trim();
    const service_type = (body.service_type || body.reason || body.service || '').trim();
    const location = (body.location || body.kioskLocation || '').trim();
    const device_id = (body.device_id || body.kiosk_id || '').trim();
    const source = (body.source || 'kiosk-legacy').trim();

    // UWM-only safety (don't affect other sites)
    const allowed = ['UWM']; // expand later when rolling out other sites
    const loc = allowed.includes(location) ? location : 'UWM';

    // Call the same RPC we use in checkin-create
    const { data, error } = await supa.rpc('create_or_get_checkin', {
      p_patient_name: patient_name,
      p_phone: phone,
      p_email: email,
      p_service_type: service_type,
      p_location: loc,
      p_source: source,
      p_device_id: device_id
    });

    if (error) {
      return { statusCode: 500, headers, body: JSON.stringify({ ok:false, error: error.message }) };
    }

    // For legacy callers that expect a different shape, include both
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ok: true,
        checkin: data,          // new shape
        data,                   // some old code reads .data.id
        business_date: todayDetroit()
      })
    };
  } catch (e) {
    return { statusCode: 500, headers, body: JSON.stringify({ ok:false, error: String(e.message || e) }) };
  }
};