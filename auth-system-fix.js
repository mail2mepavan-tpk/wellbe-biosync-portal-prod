/**
 * Auth System Fix for Front Desk Dashboard
 * Prevents data loss when switching windows
 */

// Override the aggressive auth system behaviors
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔧 Applying auth system fixes for front desk dashboard...');
    
    // 1. Disable the visibility change logout for front desk pages
    if (window.location.pathname.includes('front-desk')) {
        // Remove existing visibility change listeners
        const oldListener = document.visibilitychange;
        document.removeEventListener('visibilitychange', oldListener);
        
        // Add a more lenient visibility handler
        document.addEventListener('visibilitychange', function() {
            if (document.hidden) {
                console.log('📱 Page hidden, but keeping session active for front desk');
                // Update activity timestamp to prevent timeout
                if (window.authSystem && window.authSystem.updateSessionActivity) {
                    window.authSystem.updateSessionActivity();
                }
            } else {
                console.log('📱 Page visible again, refreshing data...');
                // Refresh the dashboard when returning
                if (typeof loadCheckins === 'function') {
                    loadCheckins();
                }
            }
        });
    }
    
    // 2. Override the logout function to preserve patient data
    if (window.authSystem) {
        const originalLogout = window.authSystem.logout;
        
        window.authSystem.logout = function() {
            console.log('🚨 Logout called - preserving patient data...');
            
            // Backup critical data before logout
            const criticalData = {
                allCheckins: localStorage.getItem('allCheckins'),
                selectedLocation: localStorage.getItem('selectedLocation'),
                dashboardLocation: localStorage.getItem('dashboardLocation'),
                deletedToday: localStorage.getItem('deletedToday'),
                recentlyDeleted: localStorage.getItem('recentlyDeleted'),
                accountingData: {}
            };
            
            // Backup accounting data
            const today = new Date().toLocaleDateString('en-CA');
            criticalData.accountingData.export = localStorage.getItem(`accounting_export_${today}`);
            criticalData.accountingData.final = localStorage.getItem(`accounting_final_${today}`);
            criticalData.accountingData.archive = localStorage.getItem(`accounting_archive_${today}`);
            
            // Store backup in sessionStorage (survives page refresh but not browser close)
            sessionStorage.setItem('frontDeskDataBackup', JSON.stringify(criticalData));
            sessionStorage.setItem('frontDeskBackupTime', new Date().toISOString());
            
            // Call original logout
            originalLogout.call(this);
        };
        
        // 3. Extend inactivity timeout for front desk
        if (window.location.pathname.includes('front-desk')) {
            window.authSystem.inactivityTimeout = 8 * 60 * 60 * 1000; // 8 hours for front desk
            console.log('⏰ Extended inactivity timeout to 8 hours for front desk');
        }
        
        // 4. Disable the 10-minute hidden page timeout
        window.authSystem.maxHiddenTime = 24 * 60 * 60 * 1000; // 24 hours
    }
    
    // 5. Restore data after login if backup exists
    const backup = sessionStorage.getItem('frontDeskDataBackup');
    if (backup && window.location.pathname.includes('front-desk')) {
        try {
            const backupData = JSON.parse(backup);
            const backupTime = new Date(sessionStorage.getItem('frontDeskBackupTime'));
            const hoursSinceBackup = (new Date() - backupTime) / (1000 * 60 * 60);
            
            // Only restore if backup is less than 24 hours old
            if (hoursSinceBackup < 24) {
                console.log('📦 Restoring front desk data from backup...');
                
                // Restore critical data
                if (backupData.allCheckins) {
                    localStorage.setItem('allCheckins', backupData.allCheckins);
                }
                if (backupData.selectedLocation) {
                    localStorage.setItem('selectedLocation', backupData.selectedLocation);
                }
                if (backupData.dashboardLocation) {
                    localStorage.setItem('dashboardLocation', backupData.dashboardLocation);
                }
                if (backupData.deletedToday) {
                    localStorage.setItem('deletedToday', backupData.deletedToday);
                }
                if (backupData.recentlyDeleted) {
                    localStorage.setItem('recentlyDeleted', backupData.recentlyDeleted);
                }
                
                // Restore accounting data
                if (backupData.accountingData) {
                    const today = new Date().toLocaleDateString('en-CA');
                    if (backupData.accountingData.export) {
                        localStorage.setItem(`accounting_export_${today}`, backupData.accountingData.export);
                    }
                    if (backupData.accountingData.final) {
                        localStorage.setItem(`accounting_final_${today}`, backupData.accountingData.final);
                    }
                    if (backupData.accountingData.archive) {
                        localStorage.setItem(`accounting_archive_${today}`, backupData.accountingData.archive);
                    }
                }
                
                console.log('✅ Data restored successfully');
                
                // Clear the backup after successful restore
                sessionStorage.removeItem('frontDeskDataBackup');
                sessionStorage.removeItem('frontDeskBackupTime');
                
                // Refresh the dashboard
                if (typeof loadCheckins === 'function') {
                    setTimeout(loadCheckins, 1000);
                }
            }
        } catch (error) {
            console.error('Error restoring backup:', error);
        }
    }
    
    // 6. Add periodic data backup (every 5 minutes)
    if (window.location.pathname.includes('front-desk')) {
        setInterval(function() {
            const backupData = {
                allCheckins: localStorage.getItem('allCheckins'),
                selectedLocation: localStorage.getItem('selectedLocation'),
                dashboardLocation: localStorage.getItem('dashboardLocation'),
                timestamp: new Date().toISOString()
            };
            
            sessionStorage.setItem('frontDeskPeriodicBackup', JSON.stringify(backupData));
            console.log('💾 Periodic backup completed');
        }, 5 * 60 * 1000); // Every 5 minutes
    }
});

// 7. Add beforeunload handler to save state
window.addEventListener('beforeunload', function(e) {
    if (window.location.pathname.includes('front-desk')) {
        // Quick save of critical data
        const quickSave = {
            allCheckins: localStorage.getItem('allCheckins'),
            location: localStorage.getItem('selectedLocation'),
            timestamp: new Date().toISOString()
        };
        sessionStorage.setItem('frontDeskQuickSave', JSON.stringify(quickSave));
    }
});

// 8. Override localStorage.clear to preserve critical data
const originalClear = localStorage.clear;
localStorage.clear = function() {
    console.warn('⚠️ localStorage.clear() called - preserving critical front desk data');
    
    // Save critical data
    const preserve = {
        allCheckins: localStorage.getItem('allCheckins'),
        selectedLocation: localStorage.getItem('selectedLocation'),
        dashboardLocation: localStorage.getItem('dashboardLocation'),
        deletedToday: localStorage.getItem('deletedToday')
    };
    
    // Call original clear
    originalClear.call(this);
    
    // Restore critical data if on front desk page
    if (window.location.pathname.includes('front-desk')) {
        Object.keys(preserve).forEach(key => {
            if (preserve[key] !== null) {
                localStorage.setItem(key, preserve[key]);
            }
        });
        console.log('✅ Critical data preserved');
    }
};

console.log('✅ Auth system fixes applied');