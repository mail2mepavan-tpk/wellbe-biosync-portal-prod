// FIX FOR ACCOUNTING EXPORT BUTTON
// This fixes the "Send to Accounting" button issue

(function() {
    console.log('🔧 Applying accounting export fix...');
    
    // Wait for page to load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyFix);
    } else {
        applyFix();
    }
    
    function applyFix() {
        // Find the Send to Accounting button
        const buttons = document.querySelectorAll('button');
        let accountingButton = null;
        
        buttons.forEach(btn => {
            if (btn.textContent.includes('Send to Accounting')) {
                accountingButton = btn;
            }
        });
        
        if (accountingButton) {
            console.log('✅ Found Send to Accounting button');
            
            // Replace onclick with direct function call
            accountingButton.onclick = function() {
                console.log('📤 Manual trigger of sendToAccounting...');
                
                try {
                    // Check if function exists
                    if (typeof sendToAccounting === 'function') {
                        sendToAccounting();
                    } else if (typeof window.sendToAccounting === 'function') {
                        window.sendToAccounting();
                    } else {
                        // Fallback: Create emergency export function
                        console.log('⚠️ sendToAccounting not found, using emergency export');
                        emergencyExport();
                    }
                } catch (error) {
                    console.error('❌ Error calling sendToAccounting:', error);
                    alert('Error: ' + error.message + '\n\nTrying emergency export...');
                    emergencyExport();
                }
            };
            
            console.log('✅ Accounting button fix applied');
        } else {
            console.log('❌ Send to Accounting button not found');
        }
    }
    
    // Define getFilteredCheckins if it doesn't exist
    if (typeof window.getFilteredCheckins !== 'function') {
        window.getFilteredCheckins = function() {
            const today = new Date().toLocaleDateString('en-CA');
            const checkins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const selectedLocation = localStorage.getItem('selectedLocation') || localStorage.getItem('dashboardLocation') || 'Birmingham';
            
            return checkins.filter(c => {
                const checkinDate = c.dateIn || c.date_in;
                return checkinDate === today && c.location === selectedLocation;
            });
        };
    }
    
    // Emergency export function as fallback
    function emergencyExport() {
        console.log('🚨 Running emergency export...');
        
        const today = new Date().toLocaleDateString('en-CA');
        const checkins = getFilteredCheckins();
        
        // Check for waiting patients
        const waiting = checkins.filter(c => c.status === 'waiting');
        if (waiting.length > 0) {
            const names = waiting.map(c => `• ${c.name} (${c.location || 'Unknown'})`).join('\n');
            alert(`Cannot send to Accounting!\n${waiting.length} patient(s) are still waiting:\n${names}`);
            return;
        }
        
        // Get location
        const selectedLocation = localStorage.getItem('selectedLocation') || 'Birmingham';
        
        // Create export data
        const exportData = {
            date: today,
            location_name: selectedLocation,
            location_id: selectedLocation === 'Birmingham' ? '1' : selectedLocation === 'Berkley' ? '2' : '3',
            checkins: checkins.map(c => ({
                id: c.id,
                patient_name: c.name,
                phone: c.phone,
                master_patient_id: c.master_patient_id || null,
                dateIn: c.dateIn,
                timeIn: c.timeIn,
                firstVisit: c.firstVisit,
                services: [c.reason, c.subReason].filter(Boolean),
                check_in_time: c.timeIn,
                is_new_patient: c.firstVisit === 'YES',
                status: c.status,
                comment: c.comment || '',
                location: c.location || selectedLocation
            }))
        };
        
        // Save to localStorage
        localStorage.setItem(`accounting_export_${today}`, JSON.stringify(exportData));
        localStorage.setItem(`accounting_final_${today}`, JSON.stringify(exportData));
        
        console.log(`✅ Exported ${checkins.length} patients`);
        alert(`Exported ${checkins.length} check-ins for ${today}. Click OK to open Export Review.`);
        
        // Open export review
        const url = `/accounting/export-review.html?autoImport=1&location=${selectedLocation}&date=${today}`;
        window.open(url, '_blank');
    }
    
    // Make emergency export available globally
    window.emergencyAccountingExport = emergencyExport;
})();

/* 
QUICK FIX INSTRUCTIONS:
1. Add this to front-desk-dashboard.html before </body>:
   <script src="fix-accounting-export-button.js"></script>

OR

2. Run this in the browser console on the Front Desk Dashboard:
   - Press F12 to open console
   - Copy all this code
   - Paste and press Enter
   
OR

3. If nothing works, type this in console:
   window.emergencyAccountingExport()
*/