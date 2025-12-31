// Script to mark all patients as completed
// This resolves the issue where Export/Print functions find "ghost" patients

function markAllPatientsCompleted() {
    const today = new Date().toLocaleDateString('en-CA');
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    
    let updatedCount = 0;
    
    allCheckins.forEach(patient => {
        if (patient.dateIn === today && patient.status !== 'completed') {
            patient.status = 'completed';
            patient.outTime = new Date().toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
            patient.outBy = 'System';
            updatedCount++;
        }
    });
    
    localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
    
    console.log(`✅ Marked ${updatedCount} patients as completed`);
    
    return {
        success: true,
        patientsUpdated: updatedCount,
        totalPatients: allCheckins.filter(p => p.dateIn === today).length
    };
}

// Script to clear export data for today
function clearTodayExportData() {
    const today = new Date().toLocaleDateString('en-CA');
    
    const keysToRemove = [
        `accounting_export_${today}`,
        `accounting_final_${today}`,
        `accounting_review_${today}`,
        `daily_report_${today}`
    ];
    
    keysToRemove.forEach(key => {
        localStorage.removeItem(key);
        console.log(`Removed ${key}`);
    });
    
    console.log('✅ Cleared all export data for today');
    
    return {
        success: true,
        keysCleared: keysToRemove
    };
}

// Script to force clear stale patients from yesterday
function clearYesterdayPatients() {
    const today = new Date().toLocaleDateString('en-CA');
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toLocaleDateString('en-CA');
    
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    const todayOnly = allCheckins.filter(p => p.dateIn === today);
    const removed = allCheckins.filter(p => p.dateIn !== today).length;
    
    localStorage.setItem('allCheckins', JSON.stringify(todayOnly));
    
    // Also clear location-specific keys
    const birmingham = JSON.parse(localStorage.getItem('birmingham_allCheckins') || '[]');
    const birminghamToday = birmingham.filter(p => p.dateIn === today);
    localStorage.setItem('birmingham_allCheckins', JSON.stringify(birminghamToday));
    
    console.log(`✅ Removed ${removed} patients from previous days`);
    console.log(`✅ Kept ${todayOnly.length} patients from today`);
    
    return {
        success: true,
        removedCount: removed,
        keptCount: todayOnly.length,
        yesterday: yesterdayStr,
        today: today
    };
}

// Export functions
window.markAllPatientsCompleted = markAllPatientsCompleted;
window.clearTodayExportData = clearTodayExportData;
window.clearYesterdayPatients = clearYesterdayPatients;