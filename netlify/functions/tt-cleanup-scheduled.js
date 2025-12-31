/**
 * Scheduled function to clean up expired TT tokens and old logs
 * Schedule: Daily at 3 AM (configured in netlify.toml)
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
);

exports.handler = async (event) => {
  // Netlify scheduled functions receive a specific event type
  if (event.httpMethod && event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    console.log('Starting TT cleanup job...');
    
    // Delete expired or used tokens older than 7 days
    const { data: tokenData, error: tokenError } = await supabase
      .from('tt_followup_tokens')
      .delete()
      .or(`expires_at.lt.${new Date().toISOString()},and(used_at.not.is.null,used_at.lt.${new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()})`)
      .select('id');
    
    const tokensDeleted = tokenData ? tokenData.length : 0;
    
    // Delete old audit logs (keep 90 days)
    const cutoffDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
    const { data: logData, error: logError } = await supabase
      .from('tt_audit_log')
      .delete()
      .lt('performed_at', cutoffDate)
      .not('action', 'in', '("enrollment_completed","plan_generation_failed")')
      .select('id');
    
    const logsDeleted = logData ? logData.length : 0;
    
    // Log cleanup action
    await supabase.from('tt_audit_log').insert({
      action: 'cleanup_completed',
      details: {
        tokens_deleted: tokensDeleted,
        logs_deleted: logsDeleted,
        timestamp: new Date().toISOString()
      },
      performed_by: 'system_cron'
    });
    
    console.log(`Cleanup completed: ${tokensDeleted} tokens, ${logsDeleted} logs deleted`);
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        tokens_deleted: tokensDeleted,
        logs_deleted: logsDeleted
      })
    };
    
  } catch (error) {
    console.error('Cleanup error:', error);
    
    // Log error
    await supabase.from('tt_audit_log').insert({
      action: 'cleanup_error',
      details: { error: error.message },
      performed_by: 'system_cron'
    });
    
    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        error: 'Cleanup failed',
        details: error.message
      })
    };
  }
};