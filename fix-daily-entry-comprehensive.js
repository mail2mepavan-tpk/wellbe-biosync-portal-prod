// COMPREHENSIVE DAILY ENTRY FIX - Handles all scenarios
(function() {
    console.log('🔧 Comprehensive Daily Entry Fix - Starting...');
    
    // Get current page parameters
    const urlParams = new URLSearchParams(window.location.search);
    const targetDate = urlParams.get('date') || '2025-09-05';
    const targetLocation = urlParams.get('location') || 'Berkley';
    
    console.log(`Looking for data: ${targetLocation} on ${targetDate}`);
    
    // Helper to convert MM/DD/YYYY to YYYY-MM-DD
    const toISO = (dateStr) => {
        if (!dateStr) return null;
        if (dateStr.includes('-')) return dateStr; // Already ISO
        const parts = dateStr.split('/');
        if (parts.length !== 3) return null;
        return `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
    };
    
    // Helper to convert YYYY-MM-DD to MM/DD/YYYY
    const toMMDD = (iso) => {
        if (!iso) return null;
        const [y, m, d] = iso.split('-');
        return `${m}/${d}/${y}`;
    };
    
    // Scan ALL localStorage for any accounting data
    const scanForData = () => {
        const results = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key || !key.includes('accounting')) continue;
            
            try {
                const data = JSON.parse(localStorage.getItem(key));
                if (data && (data.checkins || data.patients || data.rows)) {
                    const date = data.date || key.match(/\d{4}-\d{2}-\d{2}/)?.[0];
                    const location = data.location || data.location_name || 'Unknown';
                    const count = (data.checkins || data.patients || data.rows || []).length;
                    results.push({ key, date, location, count, data });
                }
            } catch (e) {}
        }
        return results;
    };
    
    const allData = scanForData();
    console.log('📊 Found accounting data:', allData);
    
    // Try to find data for the target date
    let sourceData = null;
    let sourceKey = null;
    
    // First, try exact date match
    for (const item of allData) {
        if (item.date === targetDate) {
            sourceData = item.data;
            sourceKey = item.key;
            console.log(`✅ Found exact match: ${item.key}`);
            break;
        }
    }
    
    // If no exact match, show what's available and ask user
    if (!sourceData && allData.length > 0) {
        console.log('❌ No data for target date. Available data:');
        allData.forEach(item => {
            console.log(`  - ${item.date} at ${item.location}: ${item.count} records`);
        });
        
        const useLatest = confirm(
            `No data found for ${targetLocation} on ${targetDate}.\n\n` +
            `Found ${allData.length} other date(s) with data.\n\n` +
            `Would you like to use the most recent data?\n` +
            `(This will change the date to match the data)`
        );
        
        if (useLatest) {
            // Sort by date descending
            allData.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
            sourceData = allData[0].data;
            sourceKey = allData[0].key;
            console.log(`Using data from ${allData[0].date}`);
        }
    }
    
    if (!sourceData) {
        alert('❌ No accounting data found in localStorage!');
        return;
    }
    
    // Normalize the data structure
    const normalizeData = (data) => {
        let checkins = [];
        const date = data.date || targetDate;
        const location = data.location || data.location_name || targetLocation;
        
        // Handle different data formats
        if (Array.isArray(data.checkins)) {
            checkins = data.checkins;
        } else if (Array.isArray(data.patients)) {
            // Convert patients/services to checkins
            data.patients.forEach(patient => {
                if (patient.services && Array.isArray(patient.services)) {
                    patient.services.forEach(service => {
                        checkins.push({
                            patientName: patient.name || 'Unknown',
                            practitioner: service.practitioner || '',
                            serviceName: service.name || service.service || '',
                            category: (service.name || '').toLowerCase().includes('chiro') ? 'Chiropractic' : 'Massage',
                            duration_min: null,
                            quantity: 1,
                            price: parseFloat(service.price || 0),
                            tip: parseFloat(service.tip || 0),
                            paymentMethod: patient.paymentMethod || '',
                            timeIn: patient.timeIn || '',
                            isNew: patient.newPatient === 'YES'
                        });
                    });
                }
            });
        } else if (Array.isArray(data.rows)) {
            checkins = data.rows;
        }
        
        // Ensure every checkin has required fields
        checkins = checkins.map(checkin => ({
            ...checkin,
            serviceDate: checkin.serviceDate || date,
            location: checkin.location || location,
            date: checkin.date || date,
            price: parseFloat(checkin.price || 0),
            tip: parseFloat(checkin.tip || 0)
        }));
        
        return { checkins, date, location };
    };
    
    const { checkins, date, location } = normalizeData(sourceData);
    
    console.log(`📊 Normalized ${checkins.length} check-ins for ${location} on ${date}`);
    
    // Calculate totals
    const serviceRevenue = checkins.reduce((sum, c) => sum + c.price, 0);
    const tips = checkins.reduce((sum, c) => sum + c.tip, 0);
    
    // Create final data structure
    const finalData = {
        version: 1,
        date: date,
        location: location,
        checkins: checkins,
        totals: {
            serviceRevenue: parseFloat(serviceRevenue.toFixed(2)),
            tips: parseFloat(tips.toFixed(2)),
            grandTotal: parseFloat((serviceRevenue + tips).toFixed(2))
        }
    };
    
    // Save to all possible keys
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
    
    // Update location in localStorage
    localStorage.setItem('selectedLocationName', location);
    localStorage.setItem('currentPracticeLocation', location);
    
    // Make data globally available
    window.__DAILY_ENTRY_DATA = finalData;
    window.ACCOUNTING_DATA = finalData;
    window.dailyReportData = finalData;
    
    // Update URL if date changed
    if (date !== targetDate) {
        const newUrl = `daily-entry.html?date=${date}&location=${location}`;
        window.history.replaceState({}, '', newUrl);
    }
    
    // Update form inputs
    const setInput = (selector, value) => {
        const el = document.querySelector(selector);
        if (el) {
            el.value = value;
            el.dispatchEvent(new Event('change', { bubbles: true }));
        }
    };
    
    setInput('#fromDate', toMMDD(date));
    setInput('#toDate', toMMDD(date));
    setInput('#location', location);
    
    // Try multiple render methods
    console.log('🔄 Attempting to render data...');
    
    // Method 1: Direct render functions
    if (typeof window.renderDailyAccounting === 'function') {
        try {
            console.log('Calling renderDailyAccounting...');
            window.renderDailyAccounting(finalData);
        } catch (e) {
            console.error('renderDailyAccounting failed:', e);
        }
    }
    
    // Method 2: Update report
    if (typeof window.updateReport === 'function') {
        try {
            console.log('Calling updateReport...');
            window.updateReport();
        } catch (e) {
            console.error('updateReport failed:', e);
        }
    }
    
    // Method 3: Click update button
    const updateBtn = document.querySelector('button[onclick*="updateReport"]');
    if (updateBtn) {
        console.log('Clicking update button...');
        updateBtn.click();
    }
    
    // Method 4: Force reload with correct date
    if (window.location.search !== `?date=${date}&location=${location}`) {
        console.log('Reloading with correct parameters...');
        setTimeout(() => {
            window.location.href = `daily-entry.html?date=${date}&location=${location}`;
        }, 500);
    }
    
    console.log('✅ Fix complete!');
    alert(
        `✅ Fixed! ${checkins.length} check-ins loaded.\n\n` +
        `Location: ${location}\n` +
        `Date: ${date}\n\n` +
        `The page should now show the data.`
    );
})();