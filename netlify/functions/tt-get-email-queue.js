const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

exports.handler = async (event, context) => {
  const cors = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors };
  }

  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: cors,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    // Get all active TT patients with due dates
    const { data: patients, error } = await supabase
      .from('patients')
      .select('id, first_name, last_name, email, tt_current_week, tt_next_due_date')
      .eq('tt_enrollment_status', 'active')
      .not('tt_current_week', 'is', null)
      .lt('tt_current_week', 12)
      .not('tt_next_due_date', 'is', null)
      .order('tt_next_due_date', { ascending: true });

    if (error) throw error;

    // Get recent scheduler runs for diagnostics
    const { data: recentRuns } = await supabase
      .from('tt_audit_log')
      .select('created_at, details')
      .eq('action', 'scheduler_run')
      .order('created_at', { ascending: false })
      .limit(5);

    // Get today's sent emails to show completion status
    const today = new Date().toISOString().slice(0, 10);
    const { data: sentToday } = await supabase
      .from('tt_audit_log')
      .select('patient_id, action, details')
      .in('action', ['warmup_email_sent', 'followup_email_sent'])
      .gte('created_at', today + 'T00:00:00Z')
      .lt('created_at', today + 'T23:59:59Z');

    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({
        ok: true,
        patients: patients || [],
        recentRuns: recentRuns || [],
        sentToday: sentToday || [],
        timestamp: new Date().toISOString()
      })
    };
  } catch (error) {
    console.error('Error fetching email queue:', error);
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({ error: error.message })
    };
  }
};