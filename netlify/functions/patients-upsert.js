/**
 * Upsert patient core fields (includes new columns).
 * Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE env for server-side writes.
 */
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabase = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE'));

export default async (req, context) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });
  try {
    const body = await req.json();

    // Expect either id or unique email+name combo; adjust to your keying strategy
    const {
      id,
      client_id,
      legacy_id,
      name,
      first_name,
      last_name,
      email,
      phone,
      address_street,
      address_city,
      address_state,
      address_zip,
      patient_status,
      account_status,

      nickname,
      title,
      birth_date,
      company,
      email_opt_in,
      sms_opt_in,
      memo,
      cancellation_list,
      first_clinical_service_complete,
      first_clinical_service_date,
      membership_status,
      membership_start_date,
      membership_type,
      phone_work,
      phone_mobile,
      resources,
      notes,
    } = body;

    const patch = {
      client_id, legacy_id, name, first_name, last_name, email, phone,
      address_street, address_city, address_state, address_zip,
      patient_status, account_status,

      nickname, title, birth_date, company,
      email_opt_in, sms_opt_in, memo, cancellation_list,
      first_clinical_service_complete, first_clinical_service_date,
      membership_status, membership_start_date, membership_type,
      phone_work, phone_mobile, resources, notes,
    };

    // Remove undefined keys
    Object.keys(patch).forEach(k => patch[k] === undefined && delete patch[k]);

    let res;
    if (id) {
      res = await supabase.from('patients').update(patch).eq('id', id).select('*').single();
    } else if (client_id) {
      res = await supabase.from('patients').upsert({ client_id, ...patch }, { onConflict: 'client_id' }).select('*').single();
    } else if (email) {
      res = await supabase.from('patients').upsert({ email, ...patch }, { onConflict: 'email' }).select('*').single();
    } else {
      return new Response(JSON.stringify({ ok:false, error:'Missing identifier (id/client_id/email)' }), { status: 400 });
    }

    if (res.error) throw res.error;
    return new Response(JSON.stringify({ ok:true, patient: res.data }), { headers: { 'Content-Type':'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ ok:false, error: e.message }), { status: 500, headers: { 'Content-Type':'application/json' } });
  }
}
