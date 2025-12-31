// DEBUG DAILY ENTRY - See exactly what's happening
(function() {
    console.log('🔍 DEBUGGING DAILY ENTRY...');
    
    // Check what's in localStorage
    const key = 'accounting_final_2025-09-05';
    const data = localStorage.getItem(key);
    
    console.log('1. Checking localStorage key:', key);
    console.log('2. Data exists?', data !== null);
    
    if (data) {
        try {
            const parsed = JSON.parse(data);
            console.log('3. Parsed data:', parsed);
            console.log('4. Has checkins?', parsed.checkins !== undefined);
            console.log('5. Checkins count:', parsed.checkins ? parsed.checkins.length : 0);
            
            if (parsed.checkins && parsed.checkins.length > 0) {
                console.log('6. First checkin:', parsed.checkins[0]);
                console.log('7. Checkin locations:', parsed.checkins.map(c => c.location));
            }
        } catch (e) {
            console.error('Parse error:', e);
        }
    }
    
    // Check the date formatting
    const currentDate = new Date('2025-09-05');
    console.log('8. Date object:', currentDate);
    console.log('9. toLocaleDateString("en-CA"):', currentDate.toLocaleDateString('en-CA'));
    
    // Check what Daily Entry is actually doing
    console.log('10. Current URL:', window.location.href);
    console.log('11. URL params:', Object.fromEntries(new URLSearchParams(window.location.search)));
    
    // Try the exact logic Daily Entry uses
    const office = 'Berkley';
    const dateStr = '2025-09-05';
    const dataKey = `accounting_final_${dateStr}`;
    const savedData = localStorage.getItem(dataKey);
    
    console.log('12. Daily Entry would look for key:', dataKey);
    console.log('13. Found data?', savedData !== null);
    
    if (savedData) {
        const dayData = JSON.parse(savedData);
        console.log('14. Day data has checkins?', dayData.checkins !== undefined);
        
        if (dayData.checkins) {
            console.log('15. Filtering for office:', office);
            const filteredCheckins = dayData.checkins.filter(c => {
                const match = c.location === office || 
                    (office === 'Berkeley' && c.location === 'Berkley') ||
                    (office === 'Berkley' && c.location === 'Berkley');
                console.log(`   Checkin location "${c.location}" vs Office "${office}": ${match}`);
                return match;
            });
            console.log('16. Filtered count:', filteredCheckins.length);
        }
    }
    
    // Check if loadDailyReport is available
    console.log('17. loadDailyReport function exists?', typeof window.loadDailyReport === 'function');
    
    // Force a manual load attempt
    if (typeof window.loadDailyReport === 'function') {
        console.log('18. Calling loadDailyReport...');
        window.loadDailyReport();
    }
})();