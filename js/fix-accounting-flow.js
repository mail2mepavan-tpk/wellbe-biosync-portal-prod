// Fix for accounting data flow
// This ensures data is saved to the correct localStorage keys

(function() {
    console.log('🔧 Accounting Flow Fix Active');
    
    // Helper to get today's date in YYYY-MM-DD format
    function getToday() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    
    // Fix for Export Review page
    if (window.location.pathname.includes('export-review')) {
        console.log('📄 On Export Review page - enhancing export function');
        
        // Store the original exportToAccounting function if it exists
        const originalExport = window.exportToAccounting;
        
        // Create or override the export function
        window.exportToAccounting = function() {
            console.log('🚀 Fixed Export to Accounting running...');
            
            const today = getToday();
            const exportKey = `accounting_export_${today}`;
            const finalKey = `accounting_final_${today}`;
            const archiveKey = `accounting_archive_${today}`;
            
            // Get the export data
            const exportData = localStorage.getItem(exportKey);
            
            if (!exportData) {
                alert('No export data found! Please complete the export from Front Desk first.');
                return;
            }
            
            try {
                const data = JSON.parse(exportData);
                
                // Ensure we have all required fields
                data.exportedBy = data.exportedBy || 'Gabby';
                data.exportTime = data.exportTime || new Date().toISOString();
                data.date = data.date || today;
                data.location_name = data.location_name || 'Birmingham';
                
                // Calculate totals if not already there
                if (!data.totalRevenue) {
                    let totalRevenue = 0;
                    let totalTips = 0;
                    
                    if (data.checkins) {
                        data.checkins.forEach(patient => {
                            if (patient.services) {
                                patient.services.forEach(service => {
                                    totalRevenue += parseFloat(service.price || 0);
                                    totalTips += parseFloat(service.tip || 0);
                                });
                            }
                        });
                    }
                    
                    data.totalRevenue = totalRevenue;
                    data.totalTips = totalTips;
                    data.grandTotal = totalRevenue + totalTips;
                }
                
                // Add additional revenue if not present
                if (!data.additionalRevenue) {
                    data.additionalRevenue = {
                        cafeSales: 0,
                        retailSales: 0
                    };
                }
                
                // Save to final key (THIS IS CRITICAL - Daily Entry reads this)
                localStorage.setItem(finalKey, JSON.stringify(data));
                console.log(`✅ Saved to ${finalKey}`);
                
                // Also save archive
                const archiveData = {
                    ...data,
                    archivedAt: new Date().toISOString()
                };
                localStorage.setItem(archiveKey, JSON.stringify(archiveData));
                console.log(`✅ Saved to ${archiveKey}`);
                
                // Show success
                alert('Export completed successfully! Opening Daily Entry report...');
                
                // Open daily entry
                const location = data.location_name || 'Birmingham';
                window.open(`/accounting/daily-entry.html?date=${today}&location=${location}`, '_blank');
                
            } catch (e) {
                console.error('Error in export:', e);
                alert('Error exporting data: ' + e.message);
            }
        };
    }
    
    // Fix for Daily Entry page
    if (window.location.pathname.includes('daily-entry')) {
        console.log('📊 On Daily Entry page - checking for data');
        
        // Add a helper function to check data
        window.checkAccountingData = function() {
            const today = getToday();
            const finalKey = `accounting_final_${today}`;
            const data = localStorage.getItem(finalKey);
            
            if (!data) {
                console.error(`❌ No data found in ${finalKey}`);
                
                // Check if there's export data that wasn't finalized
                const exportKey = `accounting_export_${today}`;
                const exportData = localStorage.getItem(exportKey);
                
                if (exportData) {
                    console.log('⚠️ Found export data but not final data - auto-fixing...');
                    localStorage.setItem(finalKey, exportData);
                    window.location.reload();
                }
            } else {
                console.log(`✅ Found data in ${finalKey}`);
            }
        };
        
        // Auto-check on load
        setTimeout(window.checkAccountingData, 100);
    }
    
    // Add global helper to manually fix data
    window.fixAccountingData = function() {
        const today = getToday();
        const exportKey = `accounting_export_${today}`;
        const finalKey = `accounting_final_${today}`;
        
        const exportData = localStorage.getItem(exportKey);
        if (exportData && !localStorage.getItem(finalKey)) {
            localStorage.setItem(finalKey, exportData);
            alert('Data fixed! Refreshing page...');
            window.location.reload();
        } else if (!exportData) {
            alert('No export data found. Please complete Export Review first.');
        } else {
            alert('Data already exists in final key.');
        }
    };
    
    console.log('✅ Accounting Flow Fix Loaded - use fixAccountingData() if needed');
})();