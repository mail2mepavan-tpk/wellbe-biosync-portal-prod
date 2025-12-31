exports.handler = async (event) => {
  try {
    // Test 1: Check if fetch exists
    const fetchExists = typeof fetch !== 'undefined';
    
    // Test 2: Try to fetch a simple URL
    let fetchWorked = false;
    let fetchError = null;
    
    try {
      const response = await fetch('https://httpbin.org/get');
      fetchWorked = response.ok;
    } catch (e) {
      fetchError = e.message;
    }
    
    // Test 3: Check Node version
    const nodeVersion = process.version;
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fetchExists,
        fetchWorked,
        fetchError,
        nodeVersion,
        env: {
          hasSupabaseUrl: !!process.env.SUPABASE_URL,
          hasSupabaseKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
          hasAnthropicKey: !!process.env.ANTHROPIC_API_KEY
        }
      })
    };
  } catch (error) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: error.message,
        stack: error.stack
      })
    };
  }
};