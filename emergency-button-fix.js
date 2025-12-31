// Emergency fix for buttons not working
// This ensures the buttons work even if there are JavaScript errors

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚨 Emergency button fix loaded');
    
    // Wait a bit for everything to load
    setTimeout(function() {
        // Make sure the functions exist
        if (typeof window.sendToAccounting !== 'function') {
            console.error('❌ sendToAccounting function not found! Creating fallback...');
            window.sendToAccounting = function() {
                try {
                    const date = new Date().toLocaleDateString('en-CA');
                    const location = localStorage.getItem('selectedLocationName') || 'Birmingham';
                    
                    // Clean up corrupted data first
                    try {
                        localStorage.removeItem(`accounting_final_${date}`);
                        localStorage.removeItem(`accounting_review_${date}`);
                        console.log('🧹 Cleaned up corrupted accounting data');
                    } catch (e) {
                        console.log('Could not clean data:', e);
                    }
                    
                    const url = `accounting/export-review.html?autoImport=1&location=${location}&date=${date}`;
                    console.log('🚑 Emergency sendToAccounting - opening:', url);
                    
                    // Just open the page without trying to save
                    window.open(url, '_blank');
                } catch (e) {
                    alert('Error opening export review: ' + e.message);
                }
            };
        }
        
        if (typeof window.printReport !== 'function') {
            console.error('❌ printReport function not found! Creating fallback...');
            window.printReport = function() {
                try {
                    console.log('🚑 Emergency printReport - opening daily report');
                    window.open('accounting/daily-report.html', '_blank');
                } catch (e) {
                    alert('Error opening print report: ' + e.message);
                }
            };
        }
        
        // Also add direct event listeners as backup
        const sendButton = document.querySelector('button[onclick*="sendToAccounting"]');
        const printButton = document.querySelector('button[onclick*="printReport"]');
        
        if (sendButton) {
            console.log('✅ Found Send to Accounting button');
            // Remove existing onclick and add new one
            sendButton.removeAttribute('onclick');
            sendButton.addEventListener('click', function() {
                console.log('🔄 Button clicked - calling sendToAccounting');
                if (window.sendToAccounting) {
                    window.sendToAccounting();
                } else {
                    // Direct fallback
                    const date = new Date().toLocaleDateString('en-CA');
                    const location = localStorage.getItem('selectedLocationName') || 'Birmingham';
                    window.open(`accounting/export-review.html?autoImport=1&location=${location}&date=${date}`, '_blank');
                }
            });
        }
        
        if (printButton) {
            console.log('✅ Found Print Report button');
            // Remove existing onclick and add new one
            printButton.removeAttribute('onclick');
            printButton.addEventListener('click', function() {
                console.log('🔄 Button clicked - calling printReport');
                if (window.printReport) {
                    window.printReport();
                } else {
                    // Direct fallback
                    window.open('accounting/daily-report.html', '_blank');
                }
            });
        }
        
    }, 1000); // Wait 1 second for everything to load
});

console.log('🚨 Emergency button fix script loaded');