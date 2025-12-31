/**
 * Total Transformation Staff Dashboard Integration
 * Add this to your TT reports page for easy plan generation
 */

// Add to your existing TT reports page
async function generateWeekPlan(patientId, weekNumber = 1) {
    try {
        // Show loading state
        const button = event.target;
        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = 'Generating...';

        // Call the function
        const response = await fetch('/.netlify/functions/tt-generate-week', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ patient_id: patientId, week_number: weekNumber })
        });

        const result = await response.json();
        
        if (result.status === 'ok' && result.plan_id) {
            // Success! Open in new tab
            window.open(result.preview_url, '_blank');
            
            // Show copy link button
            showCopyLinkButton(result.plan_id, button);
        } else {
            // Error handling
            console.error('Generation failed:', result);
            alert(`Failed to generate plan: ${result.error || 'Unknown error'}`);
        }
    } catch (error) {
        console.error('Network error:', error);
        alert('Network error. Check console for details.');
    } finally {
        // Reset button
        if (button) {
            button.disabled = false;
            button.textContent = originalText;
        }
    }
}

// Copy shareable link function
function copyPlanUrl(planId) {
    const url = `${location.origin}/plan/${planId}`;
    navigator.clipboard.writeText(url)
        .then(() => {
            // Show success toast
            showToast('Plan URL copied to clipboard!', 'success');
        })
        .catch(err => {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = url;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            showToast('Plan URL copied!', 'success');
        });
}

// Show copy link button after generation
function showCopyLinkButton(planId, originalButton) {
    const copyBtn = document.createElement('button');
    copyBtn.className = 'btn btn-sm btn-secondary ml-2';
    copyBtn.innerHTML = '📋 Copy Link';
    copyBtn.onclick = () => copyPlanUrl(planId);
    
    originalButton.parentNode.insertBefore(copyBtn, originalButton.nextSibling);
    
    // Auto-remove after 30 seconds
    setTimeout(() => copyBtn.remove(), 30000);
}

// Toast notification helper
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#22c55e' : '#3b82f6'};
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 9999;
        animation: slideIn 0.3s ease;
    `;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Add CSS animations
if (!document.getElementById('tt-animations')) {
    const style = document.createElement('style');
    style.id = 'tt-animations';
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
        .btn-secondary {
            background: #6b7280;
            color: white;
            border: none;
            padding: 6px 12px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
        }
        .btn-secondary:hover {
            background: #4b5563;
        }
        .ml-2 {
            margin-left: 8px;
        }
    `;
    document.head.appendChild(style);
}

// Quick console test function
window.testTTGeneration = async (patientId) => {
    console.log('🧪 Testing TT Generation...');
    try {
        const response = await fetch('/.netlify/functions/tt-generate-week', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ patient_id: patientId, week_number: 1 })
        });
        const result = await response.json();
        console.log('✅ Result:', result);
        if (result.preview_url) {
            console.log('🔗 Preview URL:', result.preview_url);
            console.log('🔗 Pretty URL:', `${location.origin}/plan/${result.plan_id}`);
        }
        return result;
    } catch (error) {
        console.error('❌ Error:', error);
        throw error;
    }
};

// Add button to patient card (example)
function addGenerateButton(patientCard, patientId) {
    const actionsDiv = patientCard.querySelector('.actions') || patientCard;
    
    const generateBtn = document.createElement('button');
    generateBtn.className = 'btn btn-primary';
    generateBtn.innerHTML = '🚀 Generate Week Plan';
    generateBtn.onclick = () => generateWeekPlan(patientId, 1);
    
    actionsDiv.appendChild(generateBtn);
}

console.log('✅ TT Staff Integration loaded. Use testTTGeneration(patientId) to test.');