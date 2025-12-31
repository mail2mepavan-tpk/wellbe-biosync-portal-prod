exports.handler = async (event) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  // Check environment variables
  const checks = {
    ANTHROPIC_API_KEY: !!process.env.ANTHROPIC_API_KEY,
    SUPABASE_URL: !!process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_SERVICE_KEY: !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY),
    SUPABASE_ANON_KEY: !!process.env.SUPABASE_ANON_KEY
  };

  // Test Anthropic API if key exists
  let anthropicTest = { status: 'not tested', error: null };
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Test' }]
        })
      });
      
      anthropicTest.status = response.ok ? 'working' : 'failed';
      if (!response.ok) {
        const error = await response.text();
        anthropicTest.error = error;
      }
    } catch (error) {
      anthropicTest.status = 'error';
      anthropicTest.error = error.message;
    }
  }

  // Test Supabase connection if URL exists
  let supabaseTest = { status: 'not tested', error: null };
  if (process.env.SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY))) {
    try {
      const { createClient } = require('@supabase/supabase-js');
      const supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
      );
      
      const { count, error } = await supabase
        .from('biosync_reports')
        .select('id', { count: 'exact', head: true });
      
      supabaseTest.status = error ? 'failed' : 'working';
      supabaseTest.error = error;
    } catch (error) {
      supabaseTest.status = 'error';
      supabaseTest.error = error.message;
    }
  }

  return {
    statusCode: 200,
    body: JSON.stringify({
      environment_variables: checks,
      anthropic_test: anthropicTest,
      supabase_test: supabaseTest,
      message: 'API key check complete'
    }, null, 2)
  };
};