// FINAL FIX FOR DAILY ENTRY - This will ensure the data shows up
(function() {
    console.log('🔧 Final Daily Entry Fix - Starting...');
    
    // First, find any exported data
    const findExportData = () => {
        const keys = Object.keys(localStorage).filter(k => 
            k.includes('accounting_export_') || 
            k.includes('accounting_normalized_') ||
            k.includes('accounting_final_')
        );
        
        for (const key of keys) {
            try {
                const data = JSON.parse(localStorage.getItem(key));
                if (data && (data.checkins || data.patients)) {
                    console.log(`Found data in ${key}`);
                    return { key, data };
                }
            } catch (e) {}
        }
        return null;
    };
    
    const exportInfo = findExportData();
    if (!exportInfo) {
        alert('❌ No export data found! Please go to Export Review first.');
        return;
    }
    
    const { data } = exportInfo;
    const date = data.date || '2025-09-05';
    const location = data.location || data.location_name || 'Berkley';
    
    console.log(`Processing data for ${location} on ${date}`);
    
    // Convert to Daily Entry format
    let checkins = [];
    
    // Handle Export Review format (patients with services)
    if (data.patients && Array.isArray(data.patients)) {
        data.patients.forEach(patient => {
            if (patient.services && Array.isArray(patient.services)) {
                patient.services.forEach(service => {
                    checkins.push({
                        patientName: patient.name,
                        practitioner: service.practitioner,
                        serviceName: service.name,
                        category: service.name,
                        duration_min: null,
                        quantity: 1,
                        price: parseFloat(service.price || 0),
                        tip: parseFloat(service.tip || 0),
                        paymentMethod: patient.paymentMethod,
                        timeIn: patient.timeIn,
                        isNew: patient.newPatient === 'YES',
                        // CRITICAL: Add these fields for filtering
                        serviceDate: date,
                        location: location,
                        date: date  // Some versions check this too
                    });
                });
            }
        });
    }
    // Handle already normalized format
    else if (data.checkins && Array.isArray(data.checkins)) {
        checkins = data.checkins.map(checkin => ({
            ...checkin,
            // Ensure critical fields exist
            serviceDate: checkin.serviceDate || date,
            location: checkin.location || location,
            date: checkin.date || date
        }));
    }
    
    console.log(`Created ${checkins.length} check-ins`);
    
    // Calculate totals
    const serviceRevenue = checkins.reduce((sum, c) => sum + (c.price || 0), 0);
    const tips = checkins.reduce((sum, c) => sum + (c.tip || 0), 0);
    
    // Create final data structure
    const finalData = {
        version: 1,
        date: date,
        location: location,
        checkins: checkins,
        totals: {
            serviceRevenue: serviceRevenue,
            tips: tips,
            grandTotal: serviceRevenue + tips
        }
    };
    
    // Save to ALL possible keys Daily Entry might check
    const keysToSet = [
        `accounting_final_${date}`,
        `accounting_final_${date}_${location}`,
        `accounting_normalized_${date}`,
        `accounting_archive_${date}`
    ];
    
    keysToSet.forEach(key => {
        localStorage.setItem(key, JSON.stringify(finalData));
        console.log(`✅ Saved to ${key}`);
    });
    
    // Also ensure location is properly set
    localStorage.setItem('selectedLocationName', location);
    localStorage.setItem('currentPracticeLocation', location);
    
    // Make data globally available
    window.__DAILY_ENTRY_DATA = finalData;
    window.ACCOUNTING_DATA = finalData;
    
    console.log('✅ Final fix complete!');
    console.log(`Total check-ins: ${checkins.length}`);
    console.log(`Location: ${location}`);
    console.log(`Date: ${date}`);
    
    // If on Daily Entry page, try to trigger render
    if (window.location.pathname.includes('daily-entry')) {
        // Try to find and click update button
        const updateBtn = document.querySelector('button[onclick*="updateReport"]') || 
                         document.querySelector('button[onclick*="loadReport"]');
        if (updateBtn) {
            console.log('Clicking update button...');
            updateBtn.click();
        }
        
        // Try common render functions
        ['renderDailyAccounting', 'updateReport', 'loadReportData'].forEach(fn => {
            if (typeof window[fn] === 'function') {
                try {
                    console.log(`Calling ${fn}...`);
                    window[fn]();
                } catch (e) {}
            }
        });
        
        alert('✅ Fixed! The page should now show the data.\n\nIf not, please reload the page.');
    } else {
        alert(`✅ Fixed! ${checkins.length} check-ins saved.\n\nGo to Daily Entry:\n/accounting/daily-entry.html?date=${date}&location=${location}`);
    }
})();