// TEST ACCOUNTING DATA INLINE
// Run this in the browser console to see what's in localStorage

(function() {
    console.log('🔍 TESTING ACCOUNTING DATA...\n');
    
    const date = '2025-09-05';
    const location = 'Berkley';
    
    console.log(`Checking for ${location} on ${date}`);
    console.log('=' . repeat(50));
    
    // Keys to check
    const keys = [
        `accounting_export_${date}`,
        `accounting_final_${date}`,
        `accounting_final_${date}_${location}`,
        `accounting_normalized_${date}`
    ];
    
    keys.forEach(key => {
        const data = localStorage.getItem(key);
        if (data) {
            console.log(`\n✅ FOUND: ${key}`);
            try {
                const parsed = JSON.parse(data);
                console.log(`   Checkins: ${parsed.checkins ? parsed.checkins.length : 'NO CHECKINS'}`);
                
                if (parsed.checkins && parsed.checkins.length > 0) {
                    const first = parsed.checkins[0];
                    console.log(`   First checkin:`);
                    console.log(`     - name field: ${first.name || 'MISSING'}`);
                    console.log(`     - patient_name field: ${first.patient_name || 'MISSING'}`);
                    console.log(`     - location field: ${first.location || 'MISSING'}`);
                    console.log(`     - services: ${first.services ? first.services.join(', ') : 'MISSING'}`);
                }
            } catch (e) {
                console.error(`   Error parsing: ${e.message}`);
            }
        } else {
            console.log(`\n❌ MISSING: ${key}`);
        }
    });
    
    // Show all accounting keys
    console.log('\n\n📋 ALL ACCOUNTING KEYS:');
    console.log('=' . repeat(50));
    const allKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.includes('accounting')) {
            allKeys.push(key);
        }
    }
    allKeys.sort();
    allKeys.forEach(key => {
        const data = localStorage.getItem(key);
        let info = '';
        try {
            const parsed = JSON.parse(data);
            if (parsed.checkins) info = ` (${parsed.checkins.length} checkins)`;
            else if (parsed.patients) info = ` (${parsed.patients.length} patients)`;
        } catch (e) {}
        console.log(`  ${key}${info}`);
    });
    
    // Try Daily Entry's exact loading logic
    console.log('\n\n🔧 DAILY ENTRY LOADING SIMULATION:');
    console.log('=' . repeat(50));
    
    const dataKey = `accounting_final_${date}`;
    const savedData = localStorage.getItem(dataKey);
    
    if (!savedData) {
        console.error('❌ No data at accounting_final key!');
        return;
    }
    
    try {
        const dayData = JSON.parse(savedData);
        console.log('✅ Parsed data successfully');
        console.log(`   Has checkins: ${!!dayData.checkins}`);
        console.log(`   Checkins length: ${dayData.checkins ? dayData.checkins.length : 0}`);
        
        if (dayData.checkins && dayData.checkins.length > 0) {
            // Filter by location
            const filtered = dayData.checkins.filter(c => {
                return c.location === location || 
                       (location === 'Berkeley' && c.location === 'Berkley') ||
                       (location === 'Berkley' && c.location === 'Berkeley');
            });
            
            console.log(`   After location filter: ${filtered.length} checkins`);
            
            if (filtered.length === 0) {
                console.error('❌ All checkins filtered out by location!');
                console.log('   Checkin locations:', dayData.checkins.map(c => c.location));
            }
        }
    } catch (e) {
        console.error('❌ Error:', e);
    }
})();