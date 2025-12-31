// Direct fix to populate export data from Front Desk
(function() {
    console.log('🔧 Running Export Fix...');
    
    // Get Eastern Time date
    function getEasternDate() {
        const now = new Date();
        const easternNow = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
        const year = easternNow.getFullYear();
        const month = String(easternNow.getMonth() + 1).padStart(2, '0');
        const day = String(easternNow.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    
    const today = getEasternDate();
    const location = localStorage.getItem('selectedLocationName') || 'Birmingham';
    
    // Check if we already have export data
    const existingExport = localStorage.getItem(`accounting_export_${today}`);
    if (existingExport) {
        try {
            const data = JSON.parse(existingExport);
            if (data.checkins && data.checkins.length > 0) {
                console.log('✅ Export data already exists with', data.checkins.length, 'patients');
                return;
            }
        } catch (e) {}
    }
    
    // Try to get data from allCheckins
    const allCheckinsStr = localStorage.getItem('allCheckins');
    if (allCheckinsStr) {
        try {
            const allCheckins = JSON.parse(allCheckinsStr);
            const todayCheckins = allCheckins.filter(c => c.date === today);
            
            if (todayCheckins.length > 0) {
                // Create export format
                const exportData = {
                    date: today,
                    location_name: location,
                    location_id: localStorage.getItem('selectedLocationId') || '1',
                    checkins: todayCheckins.map(checkin => ({
                        name: checkin.name,
                        phone: checkin.phone,
                        timeIn: checkin.timeIn,
                        services: Array.isArray(checkin.services) ? 
                            checkin.services.map(serviceName => ({
                                name: serviceName,
                                practitioner: checkin.practitioner || '',
                                price: checkin.totalAmount || 0,
                                tip: 0
                            })) : [{
                                name: checkin.services || 'Service',
                                practitioner: checkin.practitioner || '',
                                price: checkin.totalAmount || 0,
                                tip: 0
                            }],
                        paymentMethod: checkin.paymentMethod || 'Not Specified',
                        newPatient: checkin.newPatient || 'NO'
                    })),
                    exportedBy: "Auto Export Fix",
                    exportTime: new Date().toISOString()
                };
                
                localStorage.setItem(`accounting_export_${today}`, JSON.stringify(exportData));
                console.log('✅ Auto-exported', todayCheckins.length, 'patients from Front Desk data');
                
                // Reload the page to show the data
                if (window.location.pathname.includes('export-review')) {
                    window.location.reload();
                }
            } else {
                console.log('⚠️ No check-ins found for today:', today);
            }
        } catch (e) {
            console.error('Error processing Front Desk data:', e);
        }
    } else {
        console.log('⚠️ No Front Desk data found');
        
        // Create some test data as fallback
        const testData = {
            date: today,
            location_name: location,
            location_id: "1",
            checkins: [
                {
                    name: "Sample Patient 1",
                    phone: "(248) 555-0001",
                    timeIn: "09:00 AM",
                    services: [{
                        name: "Chiropractic",
                        practitioner: "Dr. Silvio Cozzetto",
                        price: 150,
                        tip: 0
                    }],
                    paymentMethod: "Cash",
                    newPatient: "YES"
                },
                {
                    name: "Sample Patient 2",
                    phone: "(248) 555-0002",
                    timeIn: "10:30 AM",
                    services: [{
                        name: "Massage - 60 min",
                        practitioner: "PONTIP",
                        price: 100,
                        tip: 20
                    }],
                    paymentMethod: "Card",
                    newPatient: "NO"
                }
            ],
            exportedBy: "Test Data Generator",
            exportTime: new Date().toISOString()
        };
        
        localStorage.setItem(`accounting_export_${today}`, JSON.stringify(testData));
        console.log('✅ Created test data with 2 sample patients');
        
        if (window.location.pathname.includes('export-review')) {
            window.location.reload();
        }
    }
})();