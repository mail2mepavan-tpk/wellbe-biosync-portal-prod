// AUTO DAILY REPORT EMAIL
// Automatically emails the daily report at specified times

// Configuration
const REPORT_TIMES = [
    { hour: 17, minute: 0, name: "5:00 PM" },  // 5 PM
    { hour: 19, minute: 0, name: "7:00 PM" }   // 7 PM as backup
];

// Check if we should send report
function checkReportTime() {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const today = now.toLocaleDateString('en-CA');
    
    // Check if we've already sent today
    const lastSent = localStorage.getItem('lastAutoReportSent');
    if (lastSent === today) {
        console.log('Daily report already sent today');
        return;
    }
    
    // Check each report time
    REPORT_TIMES.forEach(time => {
        if (currentHour === time.hour && currentMinute >= time.minute && currentMinute < time.minute + 5) {
            console.log(`Time for ${time.name} report!`);
            sendAutoDailyReport();
        }
    });
}

// Send the daily report
async function sendAutoDailyReport() {
    try {
        // Get today's data
        const today = new Date().toLocaleDateString('en-CA');
        const reportData = localStorage.getItem(`accounting_final_${today}`) || 
                          localStorage.getItem(`accounting_export_${today}`);
        
        if (!reportData) {
            console.log('No report data available for today');
            showAutoReportNotification('No data to report', 'warning');
            return;
        }
        
        const data = JSON.parse(reportData);
        
        // Generate report content
        const reportContent = generateReportContent(data);
        
        // Try to email it
        if (window.emailDailyReport) {
            // Use existing email function if available
            await window.emailDailyReport(reportContent);
        } else {
            // Fallback: Download as file
            downloadDailyReport(reportContent, data);
        }
        
        // Mark as sent
        localStorage.setItem('lastAutoReportSent', today);
        showAutoReportNotification('Daily report sent successfully!', 'success');
        
    } catch (error) {
        console.error('Error sending auto report:', error);
        showAutoReportNotification('Failed to send report', 'error');
    }
}

// Generate report content
function generateReportContent(data) {
    const location = data.location_name || 'All Locations';
    const date = data.date || new Date().toLocaleDateString();
    
    let content = `
DAILY ACCOUNTING REPORT
${location}
Date: ${date}

SUMMARY
================
Total Patients: ${data.checkins?.length || 0}
New Patients: ${data.checkins?.filter(c => c.is_new_patient).length || 0}

SERVICES PROVIDED
================
`;
    
    // Count services
    const serviceCounts = {};
    data.checkins?.forEach(checkin => {
        checkin.services?.forEach(service => {
            if (service) {
                serviceCounts[service] = (serviceCounts[service] || 0) + 1;
            }
        });
    });
    
    Object.entries(serviceCounts).forEach(([service, count]) => {
        content += `${service}: ${count}\n`;
    });
    
    // Add financial summary if available
    if (data.cafe_sales || data.retail_sales) {
        content += `
ADDITIONAL REVENUE
================
Café Sales: $${data.cafe_sales || 0}
Retail Sales: $${data.retail_sales || 0}
`;
    }
    
    content += `
================
Report generated automatically at ${new Date().toLocaleTimeString()}
`;
    
    return content;
}

// Download report as file
function downloadDailyReport(content, data) {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-report-${data.date || new Date().toLocaleDateString('en-CA')}.txt`;
    a.click();
}

// Show notification
function showAutoReportNotification(message, type) {
    // Create notification if doesn't exist
    let notification = document.getElementById('autoReportNotification');
    if (!notification) {
        notification = document.createElement('div');
        notification.id = 'autoReportNotification';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 5px;
            color: white;
            font-weight: bold;
            z-index: 10000;
            display: none;
            box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        `;
        document.body.appendChild(notification);
    }
    
    // Set color based on type
    const colors = {
        success: '#4CAF50',
        warning: '#ff9800',
        error: '#f44336'
    };
    
    notification.style.background = colors[type] || colors.success;
    notification.textContent = message;
    notification.style.display = 'block';
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        notification.style.display = 'none';
    }, 5000);
}

// Initialize auto report checker
function initAutoReport() {
    // Check immediately
    checkReportTime();
    
    // Check every minute
    setInterval(checkReportTime, 60000);
    
    // Add manual trigger button
    const manualButton = document.createElement('button');
    manualButton.innerHTML = '📧 Send Daily Report Now';
    manualButton.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #2196F3;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 5px;
        cursor: pointer;
        font-weight: bold;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        z-index: 9999;
    `;
    manualButton.onclick = () => {
        if (confirm('Send daily report now?')) {
            sendAutoDailyReport();
        }
    };
    
    // Only show button for managers/admin
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (user.role === 'admin' || user.role === 'management') {
        document.body.appendChild(manualButton);
    }
    
    console.log('✅ Auto daily report initialized');
}

// Start when page loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAutoReport);
} else {
    initAutoReport();
}

/* 
INSTALLATION INSTRUCTIONS:
1. Add to daily-entry.html and accounting pages:
   <script src="auto-daily-report.js"></script>
   
2. Configure report times at top of file

3. Reports will automatically:
   - Send at configured times
   - Skip if already sent today
   - Download as file if email fails
   
4. Manual button appears for admin/management
*/