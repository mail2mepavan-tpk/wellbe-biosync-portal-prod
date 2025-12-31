const { createClient } = require("@supabase/supabase-js");
exports.handler = async (event) => {
  const patientId = (event.queryStringParameters || {}).patientId;
  if (!patientId) return { statusCode: 400, body: "missing patientId" };
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const { data, error } = await supabase
    .from("tt_reports")
    .select("id, week, created_at")
    .eq("patient_id", patientId)
    .order("created_at", { ascending: false });
  if (error) return { statusCode: 500, body: "error" };
  return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ok:true, reports: data }) };
};