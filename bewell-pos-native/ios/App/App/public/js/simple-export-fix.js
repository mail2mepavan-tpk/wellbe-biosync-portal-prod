// Simple Export Fix - Override the exportFinal function
(function() {
    console.log('📦 Simple Export Fix Loading...');
    
    // Wait for page to load
    window.addEventListener('DOMContentLoaded', function() {
        // Override the exportFinal function if it exists
        if (window.exportFinal) {
            console.log('🔄 Overriding exportFinal function');
            
            window.exportFinal = function() {
                const today = new Date().toLocaleDateString('en-CA');
                const exportKey = `accounting_export_${today}`;
                const finalKey = `accounting_final_${today}`;
                
                // Get export data
                const exportDataStr = localStorage.getItem(exportKey);
                
                if (!exportDataStr) {
                    alert('No export data found!');
                    return;
                }
                
                try {
                    const exportData = JSON.parse(exportDataStr);
                    
                    // Simple calculation of totals
                    let totalRevenue = 0;
                    let totalTips = 0;
                    
                    if (exportData.checkins) {
                        exportData.checkins.forEach(patient => {
                            if (patient.services) {
                                patient.services.forEach(service => {
                                    totalRevenue += parseFloat(service.price || 0);
                                    totalTips += parseFloat(service.tip || 0);
                                });
                            }
                        });
                    }
                    
                    // Create simple final data
                    const finalData = {
                        ...exportData,
                        totalRevenue: totalRevenue,
                        totalTips: totalTips,
                        grandTotal: totalRevenue + totalTips,
                        exportedBy: 'Gabby',
                        exportTime: new Date().toISOString()
                    };
                    
                    // Save it
                    localStorage.setItem(finalKey, JSON.stringify(finalData));
                    console.log('✅ Data saved to ' + finalKey);
                    
                    // Also save archive
                    localStorage.setItem(`accounting_archive_${today}`, JSON.stringify({
                        ...finalData,
                        archivedAt: new Date().toISOString()
                    }));
                    
                    alert('Export completed successfully!');
                    
                    // Open daily entry
                    window.open(`/accounting/daily-entry.html?date=${today}&location=${exportData.location_name || 'Birmingham'}`, '_blank');
                    
                } catch (e) {
                    console.error('Export error:', e);
                    alert('Error during export: ' + e.message);
                }
            };
            
            console.log('✅ Simple Export Fix Ready');
        }
    });
})();