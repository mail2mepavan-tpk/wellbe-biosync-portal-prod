// Try to recover from backups
(() => {
    console.log('🔍 Searching for backups...');
    
    // Look for sort backups
    const sortBackups = Object.keys(localStorage).filter(k => k.startsWith('sort_backup_'));
    console.log(`Found ${sortBackups.length} sort backups`);
    
    // Look for other backup keys
    const uwmBackup = localStorage.getItem('uwm_allCheckins');
    const bewellBackup = localStorage.getItem('bewell_backup_2025-07-21');
    const bewellBackup2 = localStorage.getItem('bewell_backup_2025-07-15');
    
    let recovered = false;
    let checkins = [];
    
    // Try UWM backup first
    if (uwmBackup) {
        try {
            checkins = JSON.parse(uwmBackup);
            console.log(`✅ Found UWM backup with ${checkins.length} entries`);
            recovered = true;
        } catch (e) {
            console.log('❌ UWM backup corrupted');
        }
    }
    
    // Try BeWell backups
    if (!recovered && bewellBackup) {
        try {
            const backup = JSON.parse(bewellBackup);
            if (backup.allCheckins) {
                checkins = backup.allCheckins;
                console.log(`✅ Found BeWell backup from 2025-07-21 with ${checkins.length} entries`);
                recovered = true;
            }
        } catch (e) {
            console.log('❌ BeWell 07-21 backup corrupted');
        }
    }
    
    if (!recovered && bewellBackup2) {
        try {
            const backup = JSON.parse(bewellBackup2);
            if (backup.allCheckins) {
                checkins = backup.allCheckins;
                console.log(`✅ Found BeWell backup from 2025-07-15 with ${checkins.length} entries`);
                recovered = true;
            }
        } catch (e) {
            console.log('❌ BeWell 07-15 backup corrupted');
        }
    }
    
    // Try sort backups
    if (!recovered && sortBackups.length > 0) {
        // Try each backup starting from most recent
        const sortedBackups = sortBackups.sort().reverse();
        for (const backupKey of sortedBackups) {
            try {
                const data = JSON.parse(localStorage.getItem(backupKey));
                if (Array.isArray(data) && data.length > 0) {
                    checkins = data;
                    console.log(`✅ Recovered from ${backupKey} with ${checkins.length} entries`);
                    recovered = true;
                    break;
                }
            } catch (e) {
                // Continue to next backup
            }
        }
    }
    
    if (recovered && checkins.length > 0) {
        // Update all dates to today
        const today = new Date().toISOString().split('T')[0];
        checkins.forEach(c => {
            c.dateIn = today;
            c.date_in = today;
        });
        
        // Save recovered data
        localStorage.setItem('allCheckins', JSON.stringify(checkins));
        console.log(`🎉 Recovered and saved ${checkins.length} check-ins`);
        console.log('🔄 Reloading page...');
        window.location.reload();
    } else {
        console.error('❌ No backups found with data');
        console.log('Available keys:', Object.keys(localStorage).filter(k => 
            k.includes('checkin') || k.includes('backup') || k.includes('allCheckins')
        ));
    }
})();