const { createClient } = require("@supabase/supabase-js");

exports.handler = async (event, context) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };

  try {
    const { patientId, week = 1 } = JSON.parse(event.body || "{}");
    if (!patientId) return { statusCode: 400, body: "Missing patientId" };

    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

    // fetch patient
    const { data: patient, error: pErr } = await supabase
      .from("patients")
      .select("*")
      .eq("id", patientId)
      .single();
    if (pErr || !patient) return { statusCode: 404, body: "Patient not found" };

    // Build normalized object (keep light; extend later)
    const normalized = {
      patient: {
        client_id: patient.client_id,
        legacy_id: patient.legacy_id,
        name: { first: patient.first_name, last: patient.last_name, nickname: patient.nickname || "", title: patient.title || "" },
        email: patient.email,
        phones: { mobile: patient.mobile_phone || patient.phone || "", work: patient.work_phone || "", primary: "mobile" },
        dob: patient.dob || null,
        address: { street: patient.street || "", city: patient.city || "", state: patient.state || "", zip: patient.zip || "" },
        status: patient.status || "active",
        marketing: { email_opt_in: !!patient.email_opt_in, sms_opt_in: !!patient.sms_opt_in },
        flags: { cancellation_list: !!patient.cancellation_list },
        memberships: patient.memberships || [],
        system: { date_added: patient.date_added || patient.created_at, account_status: patient.account_status || "active" }
      },
      tt: {
        first_clinical_service_completed: !!patient.tt_first_clinical_service_completed,
        first_clinical_service_date: patient.tt_first_clinical_service_date || null,
        goals: patient.tt_goals || [],
        dietary: patient.tt_dietary || { allergies: [], preferences: [], avoid: [] },
        activity: patient.tt_activity || { level: "moderate", constraints: [] },
        supplements_current: patient.tt_supplements_current || [],
        medications: patient.tt_medications || [],
        labs: patient.tt_labs || { available: false, notes: "" },
        coach_notes: patient.tt_coach_notes || ""
      },
      _meta: { week }
    };

    // Embedded templates for Netlify serverless environment
    const tpl = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Total Transformation – Report (Week {{WEEK}})</title>
  <link rel="stylesheet" href="/assets/tt/css/print.css">
</head>
<body>
  <section id="client-summary">
    <h1>Client Summary</h1>
    <table class="kv">
      <tr><th>Client ID</th><td>{{CLIENT_ID}}</td></tr>
      <tr><th>Name</th><td>{{PATIENT_NAME}}</td></tr>
      <tr><th>Email</th><td>{{EMAIL}}</td></tr>
      <tr><th>Phone</th><td>{{PHONE}}</td></tr>
      <tr><th>Status</th><td>{{STATUS}}</td></tr>
    </table>
  </section>

  <section id="schedule"><h2>Daily Schedule (Week {{WEEK}})</h2>{{DAILY_SCHEDULE_HTML}}</section>
  <section id="meals"><h2>Meals & Smoothies</h2>{{MEALS_HTML}}</section>
  <section id="peptides"><h2>Peptides & Injections</h2>{{PEPTIDES_TABLE_HTML}}</section>
  <section id="supplements"><h2>Supplements</h2>{{SUPPLEMENTS_TABLE_HTML}}</section>
  <section id="workouts"><h2>Workouts & Movement</h2>{{WORKOUTS_HTML}}</section>
  <section id="grocery"><h2>Grocery / Shopping List</h2>{{GROCERY_HTML}}</section>
  <section id="bloodwork"><h2>Bloodwork: Targets & Rationale</h2>{{BLOODWORK_HTML}}</section>
  <section id="feedback"><h2>Coaching Feedback Loop</h2>{{FEEDBACK_HTML}}</section>
  <section id="disclaimer">{{DISCLAIMER_HTML}}</section>
</body>
</html>`;
    
    const disclaimer = `<p><strong>Disclaimer:</strong> This program is educational and not a substitute for individualized medical care. Always consult your licensed healthcare provider before changing medications, supplements, diet, or exercise.</p>`;

    // very basic templating (server-side)
    function slot(html, key, val){ return html.replaceAll(`{{${key}}}`, String(val ?? "")); }

    // minimal stubs (extend later)
    const meals = "<ul><li>Breakfast smoothie (customized)</li><li>Protein + greens lunch</li><li>Lean protein + veg dinner</li></ul>";
    const peptides = "<table class='kv'><tr><th>Compound</th><th>Dose (mg)</th><th>mL</th><th>Timing</th></tr><tr><td>—</td><td>—</td><td>—</td><td>—</td></tr></table>";
    const supplements = "<table class='kv'><tr><th>Supplement</th><th>AM</th><th>PM</th><th>Notes</th></tr><tr><td>—</td><td>—</td><td>—</td><td>—</td></tr></table>";
    const workouts = "<ul><li>Walk 30–45 min daily</li><li>2–3 light resistance sessions/week</li></ul>";
    const grocery = "<ul><li>Lean proteins</li><li>Leafy greens</li><li>Berries</li><li>Healthy fats</li></ul>";
    const bloodwork = normalized.tt.labs.available ? "<p>See attached lab interpretation.</p>" : "<p>Pending – baseline panel recommended.</p>";
    const feedback = "<ul><li>Weekly: weight trend, energy, sleep, appetite, adherence.</li></ul>";

    let html = tpl;
    html = slot(html, "WEEK", normalized._meta.week);
    html = slot(html, "CLIENT_ID", normalized.patient.client_id || "");
    html = slot(html, "PATIENT_NAME", `${normalized.patient.name.first || ""} ${normalized.patient.name.last || ""}`.trim());
    html = slot(html, "EMAIL", normalized.patient.email || "");
    html = slot(html, "PHONE", normalized.patient.phones.mobile || normalized.patient.phones.work || "");
    html = slot(html, "STATUS", normalized.patient.status || "active");

    html = slot(html, "DAILY_SCHEDULE_HTML", "<ul><li>Wake 7:00</li><li>Breakfast 8:00</li><li>Movement 12:00</li><li>Dinner 18:00</li></ul>");
    html = slot(html, "MEALS_HTML", meals);
    html = slot(html, "PEPTIDES_TABLE_HTML", peptides);
    html = slot(html, "SUPPLEMENTS_TABLE_HTML", supplements);
    html = slot(html, "WORKOUTS_HTML", workouts);
    html = slot(html, "GROCERY_HTML", grocery);
    html = slot(html, "BLOODWORK_HTML", bloodwork);
    html = slot(html, "FEEDBACK_HTML", feedback);
    html = slot(html, "DISCLAIMER_HTML", disclaimer);

    // Save report
    const payload = { patient_id: patient.id, html, json: normalized, week: week };
    const { data: saved, error: sErr } = await supabase.from("tt_reports").insert(payload).select().single();
    if (sErr) return { statusCode: 500, body: "Save error" };

    // Update patient linkage (append id)
    const ttIds = Array.isArray(patient.tt_report_ids) ? patient.tt_report_ids.slice() : [];
    ttIds.push(saved.id);
    await supabase.from("patients").update({
      tt_latest_report_id: saved.id,
      tt_report_ids: ttIds
    }).eq("id", patient.id);

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ok: true, id: saved.id })
    };
  } catch (e) {
    return { statusCode: 500, body: e.message || "error" };
  }
};