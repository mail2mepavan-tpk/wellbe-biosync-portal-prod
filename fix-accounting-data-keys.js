// FINAL FIX: Copy Berkley data to the exact key Daily Entry is looking for
(function() {
    console.log('🔧 FIXING ACCOUNTING DATA KEYS...');
    
    const date = '2025-09-05';
    const location = 'Berkley';
    
    // Keys we need to check
    const sourceKeys = [
        `accounting_export_${date}`,
        `accounting_export_${date}_${location.toLowerCase()}`,
        `accounting_final_${date}_${location}`,
        `accounting_review_${date}`
    ];
    
    // Target key that Daily Entry reads from
    const targetKey = `accounting_final_${date}`;
    
    let sourceData = null;
    let sourceKeyUsed = null;
    
    // Find the source data
    for (const key of sourceKeys) {
        const data = localStorage.getItem(key);
        if (data) {
            try {
                const parsed = JSON.parse(data);
                if (parsed.checkins && parsed.checkins.length > 0) {
                    // Check if it's Berkley data
                    const hasBerkley = parsed.checkins.some(c => 
                        c.location === 'Berkley' || 
                        parsed.location === 'Berkley' ||
                        parsed.location_name === 'Berkley'
                    );
                    
                    if (hasBerkley || key.includes('berkley') || key.includes('Berkley')) {
                        sourceData = parsed;
                        sourceKeyUsed = key;
                        console.log(`✅ Found Berkley data in: ${key}`);
                        break;
                    }
                }
            } catch (e) {
                console.warn(`Error parsing ${key}:`, e);
            }
        }
    }
    
    if (!sourceData) {
        console.error('❌ No Berkley source data found!');
        alert('❌ No Berkley data found to fix. Please export from Front Desk first.');
        return;
    }
    
    // Filter to only Berkley patients
    const berkleyData = {
        ...sourceData,
        location: 'Berkley',
        location_name: 'Berkley',
        checkins: sourceData.checkins.filter(c => {
            const loc = c.location || sourceData.location || sourceData.location_name || '';
            return loc.toLowerCase() === 'berkley';
        })
    };
    
    if (berkleyData.checkins.length === 0) {
        console.error('❌ No Berkley patients found after filtering!');
        console.log('Available locations:', sourceData.checkins.map(c => c.location || 'No location'));
        alert('❌ No Berkley patients found in the data!');
        return;
    }
    
    console.log(`📊 Filtered to ${berkleyData.checkins.length} Berkley patients`);
    
    // Write to the EXACT key that Daily Entry looks for
    localStorage.setItem(targetKey, JSON.stringify(berkleyData));
    console.log(`💾 Saved Berkley data to: ${targetKey}`);
    
    // Also set the location selection
    localStorage.setItem('selectedLocationName', 'Berkley');
    
    console.log('✅ FIX COMPLETE!');
    console.log(`- Source: ${sourceKeyUsed}`);
    console.log(`- Target: ${targetKey}`);
    console.log(`- Patients: ${berkleyData.checkins.length}`);
    
    alert(`✅ Fixed accounting data keys!\n\n${berkleyData.checkins.length} Berkley patients now available in Daily Entry.\n\nPlease go to Daily Entry and select Berkley location.`);
    
    // Show debugging info
    console.log('\n🔍 DEBUGGING INFO:');
    console.log('All accounting keys in localStorage:');
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.includes('accounting')) {
            const data = localStorage.getItem(key);
            try {
                const parsed = JSON.parse(data);
                const count = parsed.checkins ? parsed.checkins.length : 0;
                console.log(`  ${key}: ${count} checkins`);
            } catch (e) {
                console.log(`  ${key}: [Invalid JSON]`);
            }
        }
    }
})();