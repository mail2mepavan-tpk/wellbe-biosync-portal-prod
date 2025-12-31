// Auto Storage Cleanup for Be Well
// Prevents localStorage quota exceeded errors
// 
// IMPORTANT: Archives are retained for 2 YEARS (730 days)
// This may cause localStorage to fill up quickly (5MB limit)
// Consider implementing cloud storage for long-term archive retention

(function() {
    'use strict';
    
    // Check storage usage on page load
    function checkStorageHealth() {
        try {
            // Test if we can write to localStorage
            const testKey = '_storage_test_' + Date.now();
            localStorage.setItem(testKey, 'test');
            localStorage.removeItem(testKey);
            
            // Calculate total storage size
            let totalSize = 0;
            for (let key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    totalSize += localStorage[key].length + key.length;
                }
            }
            
            // If over 4MB (80% of typical 5MB limit), run cleanup
            // More aggressive threshold to prevent offline issues
            if (totalSize > 4 * 1024 * 1024) {
                console.warn('Storage usage high:', (totalSize / 1024 / 1024).toFixed(2) + 'MB');
                autoCleanup();
            }
            
        } catch (e) {
            if (e.name === 'QuotaExceededError') {
                console.error('Storage quota exceeded! Running emergency cleanup...');
                emergencyCleanup();
            }
        }
    }
    
    // Automatic cleanup of old data
    function autoCleanup() {
        console.log('Running automatic storage cleanup...');
        
        let cleaned = 0;
        
        // 1. Remove ALL monitoring data (major space hog)
        const monitoringKeys = [
            'monitoring_events',
            'monitoring_errors', 
            'monitoring_performance',
            'error_monitoring_queue',
            'monitoring_session'
        ];
        
        monitoringKeys.forEach(key => {
            if (localStorage.getItem(key)) {
                localStorage.removeItem(key);
                cleaned++;
            }
        });
        
        // 2. Remove old broadcast messages
        const broadcastKeys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('broadcast_')) {
                broadcastKeys.push(key);
            }
        }
        
        broadcastKeys.forEach(key => {
            localStorage.removeItem(key);
            cleaned++;
        });
        
        // 3. Remove archives older than 2 years (730 days)
        const twoYearsAgo = new Date();
        twoYearsAgo.setDate(twoYearsAgo.getDate() - 730);
        
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith('archive_') || 
                       key.startsWith('daily_report_') ||
                       key.startsWith('accounting_export_') ||
                       key.startsWith('accounting_final_'))) {
                const dateMatch = key.match(/\d{4}-\d{2}-\d{2}/);
                if (dateMatch) {
                    const keyDate = new Date(dateMatch[0]);
                    if (keyDate < twoYearsAgo) {
                        localStorage.removeItem(key);
                        cleaned++;
                    }
                }
            }
            
            // Always remove sort backups - they're temporary and can be huge
            if (key && key.startsWith('sort_backup_')) {
                localStorage.removeItem(key);
                cleaned++;
            }
        }
        
        // 4. Compact allCheckins to last 30 days (retain 1 month for performance)
        try {
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];
            
            const recentCheckins = allCheckins.filter(c => {
                const checkInDate = c.dateIn || c.date_in || c.date || c.checkInDate;
                return checkInDate >= thirtyDaysAgoStr;
            });
            
            if (recentCheckins.length < allCheckins.length) {
                localStorage.setItem('allCheckins', JSON.stringify(recentCheckins));
                console.log(`Compacted allCheckins: ${allCheckins.length} -> ${recentCheckins.length}`);
                cleaned++;
            }
        } catch (e) {
            console.error('Error compacting allCheckins:', e);
        }
        
        // 4. Clear temporary backups
        const tempKeys = ['lastDeleteBackup', 'sessionBackup', 'tempData', 'lastCloudPull'];
        tempKeys.forEach(key => {
            if (localStorage.getItem(key)) {
                localStorage.removeItem(key);
                cleaned++;
            }
        });
        
        // 5. Limit deletedToday to last 100 entries
        try {
            const deletedToday = JSON.parse(localStorage.getItem('deletedToday') || '[]');
            if (deletedToday.length > 100) {
                localStorage.setItem('deletedToday', JSON.stringify(deletedToday.slice(-100)));
                cleaned++;
            }
        } catch (e) {
            console.error('Error cleaning deletedToday:', e);
        }
        
        console.log(`Auto cleanup complete. Removed ${cleaned} items.`);
    }
    
    // Emergency cleanup when quota is exceeded
    function emergencyCleanup() {
        console.error('EMERGENCY CLEANUP INITIATED');
        
        // Save critical data
        const critical = {};
        const criticalKeys = ['authUser', 'localUsers', 'selectedLocationName', 'deviceLocation'];
        criticalKeys.forEach(key => {
            const value = localStorage.getItem(key);
            if (value) critical[key] = value;
        });
        
        // Save today's checkins only
        const today = new Date().toISOString().split('T')[0];
        let todayCheckins = [];
        try {
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            todayCheckins = allCheckins.filter(c => {
                const checkInDate = c.dateIn || c.date_in;
                return checkInDate === today;
            });
        } catch (e) {
            console.error('Error saving today checkins:', e);
        }
        
        // Clear everything
        localStorage.clear();
        
        // Restore critical data
        Object.keys(critical).forEach(key => {
            localStorage.setItem(key, critical[key]);
        });
        
        // Restore today's checkins
        if (todayCheckins.length > 0) {
            localStorage.setItem('allCheckins', JSON.stringify(todayCheckins));
        }
        
        console.log('Emergency cleanup complete. Only critical data and today\'s checkins preserved.');
        
        // Show alert to user
        alert('Storage was full. Old data has been cleared. You may need to refresh the page.');
    }
    
    // Run cleanup before any localStorage write
    window.safeSetItem = function(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (e) {
            if (e.name === 'QuotaExceededError') {
                console.error('Quota exceeded on setItem. Running cleanup...');
                autoCleanup();
                
                // Try again
                try {
                    localStorage.setItem(key, value);
                } catch (e2) {
                    // If still failing, run emergency cleanup
                    emergencyCleanup();
                    localStorage.setItem(key, value);
                }
            } else {
                throw e;
            }
        }
    };
    
    // Check storage health on load
    checkStorageHealth();
    
    // Check periodically (every 30 minutes)
    setInterval(checkStorageHealth, 30 * 60 * 1000);
    
    // Export for debugging
    window.storageHealth = {
        check: checkStorageHealth,
        autoCleanup: autoCleanup,
        emergencyCleanup: emergencyCleanup,
        getSize: function() {
            let totalSize = 0;
            for (let key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    totalSize += localStorage[key].length + key.length;
                }
            }
            return (totalSize / 1024 / 1024).toFixed(2) + 'MB';
        }
    };
    
    console.log('Storage health monitor active. Current usage:', window.storageHealth.getSize());
})();