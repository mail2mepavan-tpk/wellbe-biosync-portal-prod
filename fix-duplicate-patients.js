// Fix Duplicate Patients Script
// This resolves the issue where duplicate patients appear when signing in

function fixDuplicatePatients() {
    console.log('🔧 Starting duplicate patient fix...');
    
    // Step 1: Get all current data
    const today = new Date().toLocaleDateString('en-CA');
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    const birminghamCheckins = JSON.parse(localStorage.getItem('birmingham_allCheckins') || '[]');
    const blockedList = JSON.parse(localStorage.getItem('networkBlocked') || '[]');
    
    console.log(`📊 Current state:
    - allCheckins: ${allCheckins.length} patients
    - birmingham_allCheckins: ${birminghamCheckins.length} patients
    - Blocked IDs: ${blockedList.length}
    - Today's date: ${today}`);
    
    // Step 2: Create a map to deduplicate by patient ID
    const patientMap = new Map();
    
    // Process all checkins
    allCheckins.forEach(patient => {
        if (!blockedList.includes(patient.id)) {
            // Keep the most recent version
            if (!patientMap.has(patient.id) || 
                new Date(patient.timestamp || patient.dateIn) > new Date(patientMap.get(patient.id).timestamp || patientMap.get(patient.id).dateIn)) {
                patientMap.set(patient.id, patient);
            }
        }
    });
    
    // Process Birmingham checkins (if different)
    birminghamCheckins.forEach(patient => {
        if (!blockedList.includes(patient.id)) {
            if (!patientMap.has(patient.id) || 
                new Date(patient.timestamp || patient.dateIn) > new Date(patientMap.get(patient.id).timestamp || patientMap.get(patient.id).dateIn)) {
                patientMap.set(patient.id, patient);
            }
        }
    });
    
    // Step 3: Convert back to array and filter for today only
    const cleanedPatients = Array.from(patientMap.values())
        .filter(patient => patient.dateIn === today)
        .sort((a, b) => {
            // Sort by time
            const timeA = new Date(`2000-01-01 ${a.timeIn}`);
            const timeB = new Date(`2000-01-01 ${b.timeIn}`);
            return timeA - timeB;
        });
    
    console.log(`✅ Cleaned data:
    - Unique patients today: ${cleanedPatients.length}
    - Duplicates removed: ${allCheckins.filter(p => p.dateIn === today).length - cleanedPatients.length}`);
    
    // Step 4: Clear blocked lists
    localStorage.removeItem('networkBlocked');
    localStorage.removeItem('permanentlyBlocked');
    localStorage.removeItem('recentlyDeleted');
    localStorage.removeItem('deletedCheckIns');
    
    // Step 5: Save cleaned data
    localStorage.setItem('allCheckins', JSON.stringify(cleanedPatients));
    localStorage.setItem('birmingham_allCheckins', JSON.stringify(cleanedPatients.filter(p => p.location === 'Birmingham')));
    
    // Step 6: Disable cloud sync temporarily to prevent merge issues
    localStorage.setItem('DISABLE_CLOUD_SYNC', 'true');
    
    console.log('✅ Fix complete! Cloud sync disabled. Please reload the page.');
    
    return {
        success: true,
        patientsFixed: cleanedPatients.length,
        duplicatesRemoved: allCheckins.filter(p => p.dateIn === today).length - cleanedPatients.length,
        blockedListsCleared: true,
        cloudSyncDisabled: true
    };
}

// Function to re-enable cloud sync after verification
function enableCloudSyncSafely() {
    // First, backup current clean data
    const today = new Date().toLocaleDateString('en-CA');
    const currentData = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    const todayData = currentData.filter(p => p.dateIn === today);
    
    localStorage.setItem(`backup_before_sync_${today}`, JSON.stringify(todayData));
    
    // Re-enable sync
    localStorage.removeItem('DISABLE_CLOUD_SYNC');
    
    console.log('✅ Cloud sync re-enabled with backup created');
    
    return {
        success: true,
        backupCreated: true,
        patientsBackedUp: todayData.length
    };
}

// Function to check for duplicates
function checkForDuplicates() {
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    const today = new Date().toLocaleDateString('en-CA');
    const todayCheckins = allCheckins.filter(p => p.dateIn === today);
    
    const duplicates = {};
    const seen = new Set();
    
    todayCheckins.forEach(patient => {
        if (seen.has(patient.id)) {
            if (!duplicates[patient.id]) {
                duplicates[patient.id] = [];
            }
            duplicates[patient.id].push(patient);
        } else {
            seen.add(patient.id);
        }
    });
    
    const duplicateCount = Object.keys(duplicates).length;
    
    console.log(`🔍 Duplicate check:
    - Total patients today: ${todayCheckins.length}
    - Unique patients: ${seen.size}
    - Patients with duplicates: ${duplicateCount}`);
    
    if (duplicateCount > 0) {
        console.log('Duplicates found:', duplicates);
    }
    
    return {
        totalPatients: todayCheckins.length,
        uniquePatients: seen.size,
        duplicatePatients: duplicateCount,
        duplicates: duplicates
    };
}

// Export functions for use
window.fixDuplicatePatients = fixDuplicatePatients;
window.enableCloudSyncSafely = enableCloudSyncSafely;
window.checkForDuplicates = checkForDuplicates;