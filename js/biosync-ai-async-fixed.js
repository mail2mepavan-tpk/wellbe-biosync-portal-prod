// BioSync AI Generation - Fixed Implementation
async function startAsyncAIGeneration(reportId) {
  const r = await fetch('/.netlify/functions/biosync-generate-comprehensive-analysis', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ report_id: reportId })
  });
  const j = await r.json();
  if (!r.ok || !j.job_id) throw new Error(j.error || 'Failed to start job');
  return { jobId: j.job_id, status: 'queued' };
}

async function pollAIStatus(jobId) {
  const r = await fetch(`/.netlify/functions/biosync-ai-status?job_id=${encodeURIComponent(jobId)}`);
  if (!r.ok) throw new Error('Failed to check status');
  return r.json(); // { job, report, error }
}

async function pollUntilDone(jobId, onUpdate) {
  let attempts = 0;
  const maxAttempts = 120; // 3 minutes at 1.5s intervals
  
  for (;;) {
    const { job, error } = await pollAIStatus(jobId);
    
    if (attempts++ > maxAttempts) {
      throw new Error('Timeout waiting for AI analysis');
    }
    
    if (error && !job) { await wait(1500); continue; }
    if (!job)          { await wait(1500); continue; }
    if (onUpdate) onUpdate({ status: job.status });

    if (job.status === 'done') return true;
    if (job.status === 'error') throw new Error(job.error_detail || 'Background error');
    await wait(1500); // queued/running
  }
}

function wait(ms){ return new Promise(res => setTimeout(res, ms)); }

// Legacy compatibility - the old editor expects these specific function names
window.startAsyncAIGeneration = startAsyncAIGeneration;
window.pollAIStatus = async function(jobId, reportId, attempts = 0) {
  // Legacy function that the editor calls
  try {
    const { job, report } = await pollAIStatus(jobId);
    console.log('Status check:', { job, report });
    
    if (!job) {
      setTimeout(() => window.pollAIStatus(jobId, reportId, attempts + 1), 2000);
      return;
    }
    
    // Update UI if functions exist
    if (window.updateAIStatusUI) {
      window.updateAIStatusUI(reportId, job.status, job.status);
    }
    
    if (job.status === 'done') {
      if (window.showToast) window.showToast('AI analysis complete!', 'success');
      if (report?.clinical_analysis && window.updateReportDisplay) {
        window.updateReportDisplay(reportId, report.clinical_analysis);
      }
      setTimeout(() => window.location.reload(), 1500);
      return;
    }
    
    if (job.status === 'error') {
      if (window.showToast) window.showToast('AI analysis failed: ' + (job.error_detail || 'Unknown error'), 'error');
      return;
    }
    
    // Continue polling
    setTimeout(() => window.pollAIStatus(jobId, reportId, attempts + 1), 2000);
    
  } catch (error) {
    console.error('Error polling AI status:', error);
    if (attempts < 5) {
      setTimeout(() => window.pollAIStatus(jobId, reportId, attempts + 1), 3000);
    }
  }
};

// Export the new cleaner API
window.pollUntilDone = pollUntilDone;