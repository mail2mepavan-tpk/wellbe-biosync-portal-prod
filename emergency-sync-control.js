/**
 * Emergency Sync Control - PRODUCTION USE ONLY
 * Use this to temporarily disable sync if data conflicts occur
 */

// EMERGENCY: Disable all sync to prevent data loss
function emergencyDisableSync() {
    localStorage.setItem('EMERGENCY_DISABLE_SYNC', 'true');
    console.log('🚨 EMERGENCY: All sync disabled to prevent data loss');
    alert('EMERGENCY SYNC DISABLED - Data conflicts prevented.\nLocal data is preserved.');
}

// Re-enable sync when conflict is resolved
function enableSync() {
    localStorage.removeItem('EMERGENCY_DISABLE_SYNC');
    localStorage.removeItem('DISABLE_CLOUD_SYNC');
    localStorage.removeItem('FORCE_LOCAL_MODE');
    console.log('✅ Sync re-enabled');
    alert('Sync re-enabled. Monitor for conflicts.');
}

// Check current sync status
function checkSyncStatus() {
    const disabled = localStorage.getItem('EMERGENCY_DISABLE_SYNC') === 'true' ||
                    localStorage.getItem('DISABLE_CLOUD_SYNC') === 'true' ||
                    localStorage.getItem('FORCE_LOCAL_MODE') === 'true';
    
    console.log('Sync Status:', disabled ? 'DISABLED' : 'ENABLED');
    return !disabled;
}

// Show current patient count
function showPatientCount() {
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    const today = new Date().toISOString().split('T')[0];
    const todayCheckins = allCheckins.filter(c => 
        (c.dateIn || c.date_in) === today
    );
    
    console.log(`📊 Total patients today: ${todayCheckins.length}`);
    console.log('By location:');
    const byLocation = {};
    todayCheckins.forEach(c => {
        const loc = c.location || 'Unknown';
        byLocation[loc] = (byLocation[loc] || 0) + 1;
    });
    console.table(byLocation);
    
    return todayCheckins.length;
}

// Make functions globally available for emergency use
window.emergencyDisableSync = emergencyDisableSync;
window.enableSync = enableSync;
window.checkSyncStatus = checkSyncStatus;
window.showPatientCount = showPatientCount;

console.log('🆘 Emergency sync control loaded. Available commands:');
console.log('- emergencyDisableSync() - Stop all sync to prevent data loss');
console.log('- enableSync() - Re-enable sync when safe');
console.log('- checkSyncStatus() - Check if sync is enabled/disabled');
console.log('- showPatientCount() - Show current patient counts');