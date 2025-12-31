const { createClient } = require("@supabase/supabase-js");
exports.handler = async (event) => {
  const id = (event.queryStringParameters || {}).id;
  if (!id) return { statusCode: 400, body: "missing id" };
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data, error } = await supabase.from("tt_reports").select("id, patient_id, created_at, week, html").eq("id", id).single();
  if (error || !data) return { statusCode: 404, body: "not found" };
  return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ok:true, report: data }) };
};