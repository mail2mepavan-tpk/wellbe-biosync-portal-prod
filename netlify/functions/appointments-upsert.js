import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const supabase = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE'));
export default async (req) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status:405 });
  try {
    const body = await req.json();
    const { id, patient_id, start_time, end_time, location, service_key, service_name, provider, notes, status, external_ref, meta } = body;
    if (!patient_id || !start_time || !end_time) return new Response(JSON.stringify({ ok:false, error:'Missing patient_id/start_time/end_time' }), { status:400 });

    const patch = { patient_id, start_time, end_time, location, service_key, service_name, provider, notes, status, external_ref, meta };
    Object.keys(patch).forEach(k => patch[k] === undefined && delete patch[k]);

    let res;
    if (id) {
      res = await supabase.from('appointments').update(patch).eq('id', id).select('*').single();
    } else {
      res = await supabase.from('appointments').insert(patch).select('*').single();
    }
    if (res.error) throw res.error;

    // Optional appointment_services passthrough (array)
    if (Array.isArray(body.services) && body.services.length) {
      const apptId = res.data.id;
      // Clear & re-add for simplicity
      await supabase.from('appointment_services').delete().eq('appointment_id', apptId);
      const svcRows = body.services.map(s => ({ appointment_id: apptId, ...s }));
      const svcRes = await supabase.from('appointment_services').insert(svcRows).select('*');
      if (svcRes.error) throw svcRes.error;
    }

    return new Response(JSON.stringify({ ok:true, appointment: res.data }), { headers: { 'Content-Type':'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ ok:false, error: e.message }), { status:500, headers: { 'Content-Type':'application/json' } });
  }
}
