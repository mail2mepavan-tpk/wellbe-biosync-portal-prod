// Fix for service display in daily accounting reports
// This script ensures the services array is properly included in exported data

(function() {
    console.log('🔧 Service Export Fix - Initializing...');
    
    // Hook into the export process
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = function(key, value) {
        // Intercept accounting export data
        if (key.startsWith('accounting_export_') || key.startsWith('accounting_final_')) {
            try {
                const data = JSON.parse(value);
                
                if (data && data.checkins) {
                    console.log(`📊 Processing ${data.checkins.length} check-ins for ${key}`);
                    
                    // Fix each checkin to ensure services array exists
                    data.checkins = data.checkins.map(checkin => {
                        // If services array doesn't exist but reason does, create it
                        if (!checkin.services && checkin.reason) {
                            checkin.services = [checkin.reason];
                            if (checkin.subReason && checkin.subReason !== '-') {
                                checkin.services.push(checkin.subReason);
                            }
                            console.log(`✅ Created services array for ${checkin.patient_name}: ${JSON.stringify(checkin.services)}`);
                        }
                        
                        // Ensure services is always an array
                        if (!checkin.services) {
                            checkin.services = ['Unknown Service'];
                            console.log(`⚠️ No service data for ${checkin.patient_name}, using default`);
                        }
                        
                        return checkin;
                    });
                    
                    // Update the value with fixed data
                    value = JSON.stringify(data);
                    console.log('✅ Services array fix applied to export data');
                }
            } catch (e) {
                console.error('Error processing accounting data:', e);
            }
        }
        
        // Call original function
        return originalSetItem.call(this, key, value);
    };
    
    // Function to fix existing data
    window.fixExistingAccountingData = function() {
        const keys = Object.keys(localStorage).filter(k => 
            k.startsWith('accounting_export_') || 
            k.startsWith('accounting_final_') ||
            k.startsWith('accounting_review_')
        );
        
        console.log(`🔍 Found ${keys.length} accounting data keys to fix`);
        
        keys.forEach(key => {
            try {
                const data = JSON.parse(localStorage.getItem(key));
                if (data && data.checkins) {
                    let fixed = false;
                    
                    data.checkins = data.checkins.map(checkin => {
                        if (!checkin.services && checkin.reason) {
                            checkin.services = [checkin.reason];
                            if (checkin.subReason && checkin.subReason !== '-') {
                                checkin.services.push(checkin.subReason);
                            }
                            fixed = true;
                        }
                        
                        if (!checkin.services) {
                            checkin.services = ['Unknown Service'];
                            fixed = true;
                        }
                        
                        return checkin;
                    });
                    
                    if (fixed) {
                        localStorage.setItem(key, JSON.stringify(data));
                        console.log(`✅ Fixed services in ${key}`);
                    }
                }
            } catch (e) {
                console.error(`Error fixing ${key}:`, e);
            }
        });
        
        console.log('✅ Finished fixing existing data');
        alert('Service data has been fixed. Please reload the daily report.');
    };
    
    console.log('✅ Service Export Fix loaded. Use fixExistingAccountingData() to fix existing data.');
})();