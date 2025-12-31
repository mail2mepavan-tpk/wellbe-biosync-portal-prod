// Fix for Daily Entry to show the 24 Berkley check-ins
console.log('🔧 Fixing Daily Entry for Berkley...');

// Get the normalized data that was just exported
const normalizedKey = 'accounting_normalized_2025-09-05';
const normalizedData = localStorage.getItem(normalizedKey);

if (normalizedData) {
    // Copy normalized data to the keys Daily Entry checks
    localStorage.setItem('accounting_final_2025-09-05', normalizedData);
    localStorage.setItem('accounting_final_2025-09-05_Berkley', normalizedData);
    
    // Parse and log what we have
    const data = JSON.parse(normalizedData);
    console.log(`✅ Found ${data.checkins ? data.checkins.length : 0} check-ins for ${data.location}`);
    
    // Reload the page to show the data
    if (window.location.pathname.includes('daily-entry')) {
        location.reload();
    } else {
        alert('✅ Fixed! Daily Entry should now show 24 check-ins for Berkley.');
    }
} else {
    // If no normalized data, check for export data
    const exportKey = 'accounting_export_2025-09-05';
    const exportData = localStorage.getItem(exportKey);
    
    if (exportData) {
        // The export data needs to be in final format
        const parsed = JSON.parse(exportData);
        
        // Ensure it's saved to final keys
        localStorage.setItem('accounting_final_2025-09-05', exportData);
        localStorage.setItem('accounting_final_2025-09-05_Berkley', exportData);
        
        console.log('✅ Copied export data to final keys');
        
        if (window.location.pathname.includes('daily-entry')) {
            location.reload();
        } else {
            alert('✅ Fixed! Refresh Daily Entry to see the data.');
        }
    } else {
        alert('❌ No export data found. Please go back to Export Review.');
    }
}