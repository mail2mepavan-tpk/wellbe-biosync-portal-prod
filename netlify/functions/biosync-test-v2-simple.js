/**
 * Simple test endpoint for BioSync V2 AI generation
 * Tests the function with minimal overhead
 */

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  try {
    const { report_id } = JSON.parse(event.body);
    
    console.log('[TEST] Starting V2 test for report:', report_id);
    
    // Import and call the V2 function
    const v2Handler = require('./biosync-generate-comprehensive-analysis-v2');
    
    // Create a mock event
    const mockEvent = {
      httpMethod: 'POST',
      body: JSON.stringify({
        report_id: report_id,
        force: true
      })
    };
    
    // Call the V2 handler
    const result = await v2Handler.handler(mockEvent, context);
    
    console.log('[TEST] V2 result status:', result.statusCode);
    
    // Parse the result
    const body = JSON.parse(result.body);
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: result.statusCode === 200,
        status: result.statusCode,
        documents_analyzed: body.documents_analyzed || 0,
        message: body.message || body.error || 'Unknown result',
        has_analysis: !!(body.clinical_analysis && body.clinical_analysis.length > 100)
      })
    };
    
  } catch (error) {
    console.error('[TEST] Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        error: 'Test failed',
        details: error.message 
      })
    };
  }
};