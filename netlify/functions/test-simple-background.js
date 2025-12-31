// Simple test background function for Netlify
exports.handler = async (event, context) => {
  console.log('[TEST-BACKGROUND] Function started');
  
  // Parse input
  const { test_id, delay = 5000 } = JSON.parse(event.body || '{}');
  
  console.log(`[TEST-BACKGROUND] Test ID: ${test_id}, Delay: ${delay}ms`);
  
  // Simulate work with a delay
  await new Promise(resolve => setTimeout(resolve, delay));
  
  console.log('[TEST-BACKGROUND] Work completed after delay');
  
  // Background functions should return immediately with 202
  return {
    statusCode: 202,
    body: JSON.stringify({
      message: 'Background job started',
      test_id: test_id
    })
  };
};