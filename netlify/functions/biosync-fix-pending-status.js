const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    // Find all reports that have HTML content but status is 'pending'
    const { data: pendingReports, error: fetchError } = await supabase
      .from('biosync_reports')
      .select('id, report_status, report_html')
      .eq('report_status', 'pending')
      .not('report_html', 'is', null);

    if (fetchError) {
      throw fetchError;
    }

    console.log(`Found ${pendingReports.length} reports with pending status but have HTML`);

    // Update each report's status to 'generated'
    let updated = 0;
    for (const report of pendingReports) {
      if (report.report_html && report.report_html.length > 100) {
        const { error: updateError } = await supabase
          .from('biosync_reports')
          .update({
            report_status: 'generated',
            report_generated_at: report.report_generated_at || new Date().toISOString()
          })
          .eq('id', report.id);

        if (!updateError) {
          updated++;
        }
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        message: `Updated ${updated} reports from pending to generated status`,
        total_pending: pendingReports.length,
        updated: updated
      })
    };

  } catch (error) {
    console.error('Error fixing report status:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: false,
        error: error.message
      })
    };
  }
};