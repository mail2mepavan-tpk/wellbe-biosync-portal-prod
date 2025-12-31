// BioSync AI Direct Processing - Simple and reliable
window.generateAIAnalysisDirect = async function(reportId) {
  if (!reportId) {
    console.error('No report ID provided');
    return false;
  }
  
  try {
    console.log('Starting direct AI analysis for report:', reportId);
    
    // Try vision analysis first for scanned PDFs
    let response = await fetch('/.netlify/functions/biosync-ai-vision', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ report_id: reportId })
    });
    
    // If vision fails or returns no success, try hybrid v3
    if (!response.ok || response.status === 502) {
      console.log('Vision analysis failed, trying hybrid v3...');
      response = await fetch('/.netlify/functions/biosync-ai-hybrid-v3', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ report_id: reportId })
      });
    }
    
    // Better error handling
    const ct = response.headers.get('content-type') || '';
    let result;
    
    if (!ct.includes('application/json')) {
      const text = await response.text();
      console.log('Non-JSON response:', text);
      
      // Try to parse it anyway in case it's JSON without proper content-type
      try {
        result = JSON.parse(text);
      } catch (e) {
        console.error('Failed to parse response as JSON');
        throw new Error(`Server returned ${response.status}. See logs.`);
      }
    } else {
      result = await response.json();
    }
    
    if (!response.ok && result) {
      console.error('Analyzer error:', result);
      throw new Error(result.error || `HTTP ${response.status}`);
    }
    
    console.log('AI response:', result);
    
    if (response.ok && (result.success || result.ok)) {
      console.log('AI analysis generated successfully');
      return true;
    } else {
      console.error('AI analysis failed:', result.error || 'Unknown error');
      return false;
    }
    
  } catch (error) {
    console.error('Network error during AI analysis:', error);
    return false;
  }
};

// Override the problematic async functions
window.startAsyncAIGeneration = async function(reportId) {
  console.log('Redirecting to direct AI processing...');
  const success = await window.generateAIAnalysisDirect(reportId);
  if (success) {
    // Return fake job ID to satisfy the UI
    return { jobId: 'direct-' + Date.now(), status: 'done' };
  }
  throw new Error('Direct AI processing failed');
};

window.pollUntilDone = async function(jobId, onUpdate) {
  console.log('Skipping polling for direct processing');
  // For direct processing, we're already done
  if (onUpdate) onUpdate({ status: 'done' });
  return true;
};

window.pollAIStatus = async function(jobId) {
  console.log('Skipping status check for direct processing');
  // Return success for direct processing
  return {
    job: { 
      id: jobId,
      status: 'done',
      error_detail: null
    }
  };
};