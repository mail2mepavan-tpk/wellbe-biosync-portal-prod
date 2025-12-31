/**
 * BioSync Fix Report Status
 * Fixes reports that have HTML content but status is still 'pending'
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                   process.env.SUPABASE_SERVICE_ROLE_KEY || 
                   process.env.SUPABASE_ANON_KEY;

if (!process.env.SUPABASE_URL || !supabaseKey) {
  console.error('Missing Supabase environment variables');
}

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  supabaseKey || ''
);

exports.handler = async (event, context) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  try {
    console.log('Starting report status fix...');
    
    // Query all reports that have HTML content but status is 'pending'
    const { data: reportsToFix, error: queryError } = await supabase
      .from('biosync_reports')
      .select('id, patient_name, report_status, created_at')
      .eq('report_status', 'pending')
      .not('report_html', 'is', null)
      .not('report_html', 'eq', '');
    
    if (queryError) {
      console.error('Query error:', queryError);
      throw queryError;
    }
    
    console.log(`Found ${reportsToFix?.length || 0} reports to fix`);
    
    if (!reportsToFix || reportsToFix.length === 0) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          success: true,
          message: 'No reports need fixing',
          fixed: 0
        })
      };
    }
    
    // Update all reports in batches
    let fixed = 0;
    const errors = [];
    
    for (const report of reportsToFix) {
      console.log(`Fixing report ${report.id} for ${report.patient_name}`);
      
      const { error: updateError } = await supabase
        .from('biosync_reports')
        .update({ 
          report_status: 'generated',
          report_generated_at: report.created_at // Use original creation date
        })
        .eq('id', report.id);
      
      if (updateError) {
        console.error(`Failed to fix report ${report.id}:`, updateError);
        errors.push({ id: report.id, error: updateError.message });
      } else {
        fixed++;
      }
    }
    
    console.log(`Fixed ${fixed} out of ${reportsToFix.length} reports`);
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: `Fixed ${fixed} reports`,
        total: reportsToFix.length,
        fixed,
        errors: errors.length > 0 ? errors : undefined
      })
    };
    
  } catch (error) {
    console.error('Handler error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        success: false,
        error: 'Internal server error',
        details: error.message
      })
    };
  }
};