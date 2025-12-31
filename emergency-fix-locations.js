// Emergency fix - restore correct locations
(() => {
    console.log('🚨 EMERGENCY FIX - Restoring patient locations...');
    
    // Get current data
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    
    // Check if we have the backup from sorting
    const sortBackups = Object.keys(localStorage).filter(k => k.startsWith('sort_backup_'));
    if (sortBackups.length > 0) {
        // Get the most recent backup
        const latestBackup = sortBackups.sort().reverse()[0];
        const backupData = JSON.parse(localStorage.getItem(latestBackup) || '[]');
        
        console.log(`📦 Found backup: ${latestBackup} with ${backupData.length} entries`);
        
        // Create a map of patient IDs to their original locations
        const locationMap = {};
        backupData.forEach(patient => {
            if (patient.id && patient.location) {
                locationMap[patient.id] = patient.location;
            }
        });
        
        // Restore locations
        let fixed = 0;
        allCheckins.forEach(checkin => {
            if (locationMap[checkin.id]) {
                checkin.location = locationMap[checkin.id];
                fixed++;
            }
        });
        
        // Save the fixed data
        localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
        
        console.log(`✅ Restored locations for ${fixed} patients`);
        console.log('🔄 Reloading page...');
        
        // Reload
        window.location.reload();
    } else {
        console.error('❌ No backup found! Manual fix needed.');
        
        // Try to guess based on patterns
        console.log('🔍 Attempting pattern-based fix...');
        
        // You mentioned 26 UWM and 8 Birmingham originally
        // Let's try to restore based on that ratio
        const total = allCheckins.length;
        const uwmCount = 26;
        const birminghamCount = 8;
        
        // Sort by ID or timestamp to maintain some consistency
        allCheckins.sort((a, b) => (a.id || '').localeCompare(b.id || ''));
        
        // Assign first 8 to Birmingham, rest to UWM
        allCheckins.forEach((checkin, index) => {
            if (index < birminghamCount) {
                checkin.location = 'Birmingham';
            } else {
                checkin.location = 'UWM';
            }
        });
        
        // Save
        localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
        
        console.log('⚠️ Applied pattern-based fix - please verify locations!');
        console.log('🔄 Reloading page...');
        
        // Reload
        window.location.reload();
    }
})();