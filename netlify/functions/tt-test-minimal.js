exports.handler = async (event, context) => {
  console.log('TT Test Minimal function called');
  
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      message: 'TT Test Minimal function is working',
      timestamp: new Date().toISOString(),
      method: event.httpMethod,
      env: {
        TT_BYPASS_TURNSTILE: process.env.TT_BYPASS_TURNSTILE || 'not set',
        TT_SKIP_AI: process.env.TT_SKIP_AI || 'not set'
      }
    })
  };
};