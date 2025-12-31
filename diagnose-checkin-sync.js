/**
 * Diagnostic Script for Enhanced Check-in Sync Issues
 * Run this in the browser console on both the enhanced check-in and front desk dashboard
 */

console.log('🔍 DIAGNOSING CHECK-IN SYNC ISSUES...\n');

// 1. Check sync flags
console.log('1️⃣ CHECKING SYNC FLAGS:');
const syncFlags = {
    'LOCAL_ONLY_MODE': localStorage.getItem('LOCAL_ONLY_MODE'),
    'DISABLE_CLOUD_SYNC': localStorage.getItem('DISABLE_CLOUD_SYNC'),
    'FORCE_LOCAL_MODE': localStorage.getItem('FORCE_LOCAL_MODE'),
    'EMERGENCY_DISABLE_SYNC': localStorage.getItem('EMERGENCY_DISABLE_SYNC')
};

let syncDisabled = false;
Object.entries(syncFlags).forEach(([key, value]) => {
    if (value === 'true') {
        console.log(`❌ ${key} is SET to: ${value} - THIS DISABLES SYNC!`);
        syncDisabled = true;
    } else {
        console.log(`✅ ${key}: ${value || 'not set'}`);
    }
});

// 2. Check localStorage data
console.log('\n2️⃣ CHECKING LOCALSTORAGE DATA:');
const allCheckins = localStorage.getItem('allCheckins');
if (allCheckins) {
    try {
        const parsed = JSON.parse(allCheckins);
        console.log(`✅ allCheckins found with ${parsed.length} items`);
        
        // Show today's check-ins
        const today = new Date().toISOString().split('T')[0];
        const todayCheckins = parsed.filter(c => (c.dateIn || c.date_in) === today);
        console.log(`   - Today's check-ins: ${todayCheckins.length}`);
        
        // Group by location
        const byLocation = {};
        todayCheckins.forEach(c => {
            const loc = c.location || 'Unknown';
            byLocation[loc] = (byLocation[loc] || 0) + 1;
        });
        console.log('   - By location:', byLocation);
        
        // Show latest check-in
        if (todayCheckins.length > 0) {
            const latest = todayCheckins[todayCheckins.length - 1];
            console.log('   - Latest check-in:', {
                name: latest.name,
                location: latest.location,
                time: latest.timeIn,
                id: latest.id
            });
        }
    } catch (e) {
        console.error('❌ Error parsing allCheckins:', e);
    }
} else {
    console.log('❌ allCheckins not found in localStorage');
}

// 3. Check location configuration
console.log('\n3️⃣ CHECKING LOCATION CONFIGURATION:');
const locations = {
    'bewell-checkin-location': localStorage.getItem('bewell-checkin-location'),
    'kioskLocation': localStorage.getItem('kioskLocation'),
    'selectedLocation': localStorage.getItem('selectedLocation')
};

Object.entries(locations).forEach(([key, value]) => {
    console.log(`${key}: ${value || 'not set'}`);
});

// 4. Check dropbox sync status
console.log('\n4️⃣ CHECKING DROPBOX SYNC:');
if (window.dropboxSync) {
    console.log('✅ dropboxSync object exists');
    console.log('   - Location:', window.dropboxSync.location || 'not set');
    console.log('   - Is online:', window.dropboxSync.isOnline);
    console.log('   - Sync in progress:', window.dropboxSync.syncInProgress);
    console.log('   - Last sync time:', window.dropboxSync.lastSyncTime || 'never');
} else {
    console.log('❌ dropboxSync not found - sync system not initialized');
}

// 5. Check for common issues
console.log('\n5️⃣ COMMON ISSUES:');

// Check if dropbox-style-sync.js is loaded
const scripts = Array.from(document.scripts).map(s => s.src);
const hasDropboxSync = scripts.some(src => src.includes('dropbox-style-sync.js'));
if (!hasDropboxSync) {
    console.log('❌ dropbox-style-sync.js script not loaded!');
    console.log('   This file should be in the root directory, not in /js/');
} else {
    console.log('✅ dropbox-style-sync.js is loaded');
}

// Check page type
const isEnhancedCheckin = window.location.pathname.includes('patient-checkin-enhanced');
const isFrontDesk = window.location.pathname.includes('front-desk-dashboard');
console.log(`Current page: ${isEnhancedCheckin ? 'Enhanced Check-in' : isFrontDesk ? 'Front Desk Dashboard' : 'Other'}`);

// 6. Fix suggestions
console.log('\n6️⃣ SUGGESTED FIXES:');

if (syncDisabled) {
    console.log('🔧 SYNC IS DISABLED! Run these commands to re-enable:');
    console.log('   localStorage.removeItem("LOCAL_ONLY_MODE");');
    console.log('   localStorage.removeItem("DISABLE_CLOUD_SYNC");');
    console.log('   localStorage.removeItem("FORCE_LOCAL_MODE");');
    console.log('   localStorage.removeItem("EMERGENCY_DISABLE_SYNC");');
    console.log('   location.reload(); // Refresh the page');
}

if (!window.dropboxSync && !syncDisabled) {
    console.log('🔧 Dropbox sync not initialized. Try:');
    console.log('   1. Make sure dropbox-style-sync.js is in the root directory');
    console.log('   2. Check if the file is being loaded with correct path');
    console.log('   3. Initialize manually with: window.dropboxSync.init("Birmingham")');
}

if (!allCheckins) {
    console.log('🔧 No check-in data found. Make sure:');
    console.log('   1. You are checking the same browser/device where check-ins were made');
    console.log('   2. localStorage is not being cleared by privacy settings');
    console.log('   3. The enhanced check-in is saving to the correct key');
}

// 7. Manual sync test
console.log('\n7️⃣ MANUAL SYNC TEST:');
console.log('To manually trigger a sync, run:');
console.log('   window.dropboxSync.fullSync()');
console.log('Then check the front desk dashboard for updates.');

// 8. Create test check-in
console.log('\n8️⃣ CREATE TEST CHECK-IN:');
console.log('To create a test check-in directly, run:');
console.log(`
const testCheckin = {
    id: Date.now().toString(),
    name: "TEST PATIENT",
    phone: "555-555-5555",
    location: "Birmingham",
    firstVisit: "NO",
    reason: "Adjustment",
    dateIn: new Date().toISOString().split('T')[0],
    timeIn: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).slice(0, 5),
    status: "waiting",
    source: "Test"
};

// Add to localStorage
const existing = JSON.parse(localStorage.getItem('allCheckins') || '[]');
existing.push(testCheckin);
localStorage.setItem('allCheckins', JSON.stringify(existing));

// Trigger sync if available
if (window.dropboxSync) {
    window.dropboxSync.addPatient(testCheckin);
}

console.log('Test check-in created!');
`);

console.log('\n✅ Diagnosis complete. Check the output above for issues.');