import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const supabase = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'));
export default async (req) => {
  const url = new URL(req.url);
  const patient_id = url.searchParams.get('patient_id');
  const from = url.searchParams.get('from'); // ISO
  const to   = url.searchParams.get('to');   // ISO
  let q = supabase.from('appointments').select('*').order('start_time', { ascending: true });

  if (patient_id) q = q.eq('patient_id', patient_id);
  if (from) q = q.gte('start_time', from);
  if (to)   q = q.lte('start_time', to);

  const { data, error } = await q;
  if (error) return new Response(JSON.stringify({ ok:false, error: error.message }), { status:500 });
  return new Response(JSON.stringify({ ok:true, appointments: data }), { headers: { 'Content-Type':'application/json' } });
}
