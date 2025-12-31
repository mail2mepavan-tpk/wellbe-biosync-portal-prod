// BioSync Async AI Generation Handler
async function startAsyncAIGeneration(reportId) {
    try {
        // Show initial status
        showToast('Starting AI analysis...', 'info');
        
        // Start the async job
        const startResponse = await fetch('/.netlify/functions/biosync-generate-comprehensive-analysis-async', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ report_id: reportId })
        });
        
        if (!startResponse.ok) {
            throw new Error('Failed to start AI analysis');
        }
        
        const { job_id, message } = await startResponse.json();
        
        if (!job_id) {
            throw new Error('No job ID returned');
        }
        
        showToast(message || 'AI analysis started...', 'info');
        
        // Start polling for status
        pollAIStatus(job_id, reportId);
        
        return job_id;
        
    } catch (error) {
        console.error('Error starting AI analysis:', error);
        showToast('Failed to start AI analysis: ' + error.message, 'error');
        return null;
    }
}

async function pollAIStatus(jobId, reportId, attempts = 0) {
    const maxAttempts = 90; // 3 minutes at 2-second intervals
    
    if (attempts >= maxAttempts) {
        showToast('AI analysis is taking longer than expected. It will complete in the background.', 'warning');
        return;
    }
    
    try {
        const statusResponse = await fetch('/.netlify/functions/biosync-ai-status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ job_id: jobId })
        });
        
        if (!statusResponse.ok) {
            throw new Error('Failed to check status');
        }
        
        const { job, report, message } = await statusResponse.json();
        
        if (!job) {
            throw new Error('Job not found');
        }
        
        // Update UI based on status
        updateAIStatusUI(reportId, job.status, message);
        
        if (job.status === 'done') {
            // Success! Report is ready
            showToast('AI analysis complete!', 'success');
            
            // Update the report display if we have the content
            if (report?.clinical_analysis) {
                updateReportDisplay(reportId, report.clinical_analysis);
            }
            
            // Refresh the page or update the specific report card
            if (typeof refreshReport === 'function') {
                refreshReport(reportId);
            } else {
                // Fallback: reload the page
                setTimeout(() => window.location.reload(), 1500);
            }
            
            return;
        }
        
        if (job.status === 'error') {
            // Failed
            showToast('AI analysis failed: ' + (job.error_detail || 'Unknown error'), 'error');
            updateAIStatusUI(reportId, 'error', job.error_detail);
            return;
        }
        
        // Still processing - continue polling
        setTimeout(() => {
            pollAIStatus(jobId, reportId, attempts + 1);
        }, 2000); // Poll every 2 seconds
        
    } catch (error) {
        console.error('Error polling AI status:', error);
        
        // Retry a few times before giving up
        if (attempts < 5) {
            setTimeout(() => {
                pollAIStatus(jobId, reportId, attempts + 1);
            }, 3000);
        } else {
            showToast('Lost connection to AI processor. Analysis may still complete.', 'warning');
        }
    }
}

function updateAIStatusUI(reportId, status, message) {
    // Update any status indicators on the page
    const statusElement = document.getElementById(`ai-status-${reportId}`);
    if (statusElement) {
        const statusColors = {
            'queued': '#6b7280',
            'running': '#3b82f6',
            'done': '#10b981',
            'error': '#ef4444'
        };
        
        const statusIcons = {
            'queued': 'fa-clock',
            'running': 'fa-spinner fa-spin',
            'done': 'fa-check-circle',
            'error': 'fa-exclamation-circle'
        };
        
        statusElement.innerHTML = `
            <span style="color: ${statusColors[status] || '#6b7280'}">
                <i class="fas ${statusIcons[status] || 'fa-circle'}"></i>
                ${message || status}
            </span>
        `;
    }
}

function updateReportDisplay(reportId, clinicalAnalysis) {
    // Update the report content on the page if possible
    const reportElement = document.getElementById(`report-content-${reportId}`);
    if (reportElement) {
        reportElement.innerHTML = clinicalAnalysis;
    }
}

function showToast(message, type = 'info') {
    // Simple toast notification
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    
    // Add styles if not already defined
    if (!document.getElementById('toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            .toast {
                position: fixed;
                bottom: 20px;
                right: 20px;
                padding: 12px 24px;
                border-radius: 4px;
                color: white;
                font-weight: 500;
                z-index: 10000;
                animation: slideIn 0.3s ease-out;
                max-width: 400px;
            }
            .toast-info { background-color: #3b82f6; }
            .toast-success { background-color: #10b981; }
            .toast-warning { background-color: #f59e0b; }
            .toast-error { background-color: #ef4444; }
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(toast);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

// Export functions for use in other scripts
window.BioSyncAI = {
    startAsyncAIGeneration,
    pollAIStatus,
    updateAIStatusUI,
    showToast
};