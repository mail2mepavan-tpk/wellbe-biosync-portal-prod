import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const supabase = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE'));
export default async (req) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status:405 });
  try {
    const { id, reason } = await req.json();
    if (!id) return new Response(JSON.stringify({ ok:false, error:'Missing id' }), { status:400 });
    const { data, error } = await supabase.from('appointments').update({ status:'canceled', meta: { reason } }).eq('id', id).select('*').single();
    if (error) throw error;
    return new Response(JSON.stringify({ ok:true, appointment: data }), { headers: { 'Content-Type':'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ ok:false, error:e.message }), { status:500, headers: { 'Content-Type':'application/json' } });
  }
}
