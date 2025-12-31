// IMMEDIATE FIX: Add this to front-desk-dashboard.html to fix service export
// This ensures services are properly included in accounting export

// Find the sendToAccounting function and update the check-in data mapping
// to include proper service information

function fixServiceExport() {
    // This fix ensures services are captured when sending to accounting
    const originalSendToAccounting = window.sendToAccounting;
    
    window.sendToAccounting = function() {
        console.log('🔧 Applying service export fix...');
        
        // Get all check-ins
        const checkins = getFilteredCheckins();
        
        // Fix each check-in to ensure services are included
        const fixedCheckins = checkins.map(checkin => {
            // Ensure services array exists
            if (!checkin.services || checkin.services.length === 0) {
                checkin.services = [];
                
                // Add primary service
                if (checkin.reason) {
                    checkin.services.push(checkin.reason);
                }
                
                // Add secondary service
                if (checkin.sub_reason) {
                    checkin.services.push(checkin.sub_reason);
                }
            }
            
            // Ensure practitioner is captured
            if (!checkin.practitioner && checkin.ack_by) {
                checkin.practitioner = checkin.ack_by;
            }
            
            return checkin;
        });
        
        // Continue with original function
        return originalSendToAccounting.apply(this, arguments);
    };
    
    console.log('✅ Service export fix applied!');
}

// Apply the fix when page loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixServiceExport);
} else {
    fixServiceExport();
}