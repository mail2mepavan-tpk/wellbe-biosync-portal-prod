import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const supabase = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'));

export default async (req, context) => {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  const client_id = url.searchParams.get('client_id');
  const email = url.searchParams.get('email');

  let q = supabase.from('patients').select('*').limit(1);
  if (id) q = q.eq('id', id);
  else if (client_id) q = q.eq('client_id', client_id);
  else if (email) q = q.eq('email', email);
  else return new Response(JSON.stringify({ ok:false, error:'Missing id/client_id/email' }), { status: 400 });

  const { data, error } = await q.single();
  if (error) return new Response(JSON.stringify({ ok:false, error: error.message }), { status: 404 });
  return new Response(JSON.stringify({ ok:true, patient: data }), { headers: { 'Content-Type':'application/json' } });
}
