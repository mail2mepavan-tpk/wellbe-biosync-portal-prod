// netlify/functions/checkin-create-get.js - CommonJS version
// UWM-only GET writer for diagnostics. Requires a token query param.
// Example use (from iPad): /checkin-create-get?token=UWMTEST&name=IPAD%20TEST&phone=2487222005
const { createClient } = require('@supabase/supabase-js');

const supa = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'GET') return { statusCode: 405, headers, body: JSON.stringify({ ok:false, error:'Method Not Allowed' }) };

  try {
    const params = new URLSearchParams(event.rawQuery || '');
    const token = params.get('token');
    if (token !== 'UWMTEST') return { statusCode: 403, headers, body: JSON.stringify({ ok:false, error:'forbidden' }) };

    const patient_name = (params.get('name') || 'DIAG IPAD').trim();
    const phone = (params.get('phone') || '').replace(/\D/g,'');
    const service_type = (params.get('service') || 'Chiropractic').trim();
    const location = 'UWM';

    const { data, error } = await supa.rpc('create_or_get_checkin', {
      p_patient_name: patient_name,
      p_phone: phone,
      p_email: '',
      p_service_type: service_type,
      p_location: location,
      p_source: 'diag-get',
      p_device_id: 'diag_get'
    });
    if (error) return { statusCode: 500, headers, body: JSON.stringify({ ok:false, error: error.message }) };

    return { statusCode: 200, headers, body: JSON.stringify({ ok:true, checkin: data }) };
  } catch (e) {
    return { statusCode: 500, headers, body: JSON.stringify({ ok:false, error: String(e.message||e) }) };
  }
};