const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  // Allow both GET and POST
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const debug = {
    env: {
      has_supabase_url: !!process.env.SUPABASE_URL,
      has_supabase_key: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      has_anthropic_key: !!process.env.ANTHROPIC_API_KEY,
      url: process.env.URL || 'not set',
      node_env: process.env.NODE_ENV || 'not set'
    },
    function_info: {
      name: process.env.AWS_LAMBDA_FUNCTION_NAME || 'not in lambda',
      memory: process.env.AWS_LAMBDA_FUNCTION_MEMORY_SIZE || 'not set',
      timeout: context?.getRemainingTimeInMillis ? context.getRemainingTimeInMillis() : 'not available'
    }
  };

  // Test Supabase connection
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      );
      
      // Try to count jobs
      const { count, error } = await supabase
        .from('biosync_ai_jobs')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'queued');
      
      debug.supabase_test = {
        connected: !error,
        queued_jobs: count || 0,
        error: error?.message || null
      };
    } catch (e) {
      debug.supabase_test = {
        connected: false,
        error: e.message
      };
    }
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(debug, null, 2)
  };
};