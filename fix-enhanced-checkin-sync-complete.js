/**
 * Complete Fix for Enhanced Check-in Sync Issues
 * This script ensures that check-ins from the enhanced kiosk sync properly to the front desk
 */

console.log('🔧 FIXING ENHANCED CHECK-IN SYNC...\n');

// Step 1: Clear any sync-disabling flags
console.log('1️⃣ Clearing sync-disabling flags...');
const flagsToRemove = [
    'LOCAL_ONLY_MODE',
    'DISABLE_CLOUD_SYNC',
    'FORCE_LOCAL_MODE',
    'EMERGENCY_DISABLE_SYNC'
];

flagsToRemove.forEach(flag => {
    if (localStorage.getItem(flag) === 'true') {
        localStorage.removeItem(flag);
        console.log(`✅ Removed ${flag}`);
    }
});

// Step 2: Initialize dropbox sync if not already initialized
console.log('\n2️⃣ Initializing dropbox sync...');
if (window.dropboxSync && !window.dropboxSync.location) {
    // Get location from various sources
    const location = localStorage.getItem('bewell-checkin-location') || 
                    localStorage.getItem('kioskLocation') || 
                    new URLSearchParams(window.location.search).get('location') ||
                    'Birmingham';
    
    console.log(`Initializing dropbox sync for location: ${location}`);
    
    window.dropboxSync.init(location).then(() => {
        console.log('✅ Dropbox sync initialized successfully');
        
        // Force a full sync
        window.dropboxSync.fullSync().then(() => {
            console.log('✅ Full sync completed');
        });
    }).catch(error => {
        console.error('❌ Failed to initialize dropbox sync:', error);
    });
} else if (window.dropboxSync && window.dropboxSync.location) {
    console.log(`✅ Dropbox sync already initialized for: ${window.dropboxSync.location}`);
    
    // Force a sync anyway
    window.dropboxSync.fullSync().then(() => {
        console.log('✅ Full sync completed');
    });
} else {
    console.error('❌ Dropbox sync object not found! Make sure dropbox-style-sync.js is loaded');
}

// Step 3: Fix localStorage data format
console.log('\n3️⃣ Checking localStorage data format...');
const allCheckins = localStorage.getItem('allCheckins');
if (allCheckins) {
    try {
        const parsed = JSON.parse(allCheckins);
        console.log(`✅ Found ${parsed.length} check-ins in localStorage`);
        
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
    } catch (e) {
        console.error('❌ Error parsing allCheckins:', e);
    }
} else {
    console.log('⚠️ No check-ins found in localStorage');
}

// Step 4: Set up cross-tab communication
console.log('\n4️⃣ Setting up cross-tab communication...');

// Listen for storage events
window.addEventListener('storage', (e) => {
    if (e.key === 'allCheckins' || e.key && e.key.startsWith('checkin_')) {
        console.log('📨 Detected check-in update from another tab');
        
        // If on front desk dashboard, trigger refresh
        if (window.location.pathname.includes('front-desk-dashboard')) {
            if (typeof window.loadCheckins === 'function') {
                window.loadCheckins();
            }
            if (typeof window.loadDashboardData === 'function') {
                window.loadDashboardData();
            }
        }
    }
});

console.log('✅ Cross-tab communication set up');

// Step 5: Create test check-in function
window.createTestCheckin = function(location = 'Birmingham') {
    const testCheckin = {
        id: Date.now().toString(),
        name: "TEST PATIENT",
        phone: "555-555-5555",
        location: location,
        firstVisit: "NO",
        reason: "Adjustment",
        dateIn: new Date().toISOString().split('T')[0],
        timeIn: new Date().toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            hour12: false 
        }).slice(0, 5),
        status: "waiting",
        source: "Test",
        timestamp: new Date().toISOString()
    };

    // Add to localStorage
    const existing = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    existing.push(testCheckin);
    localStorage.setItem('allCheckins', JSON.stringify(existing));
    
    console.log('✅ Test check-in created:', testCheckin.name);

    // Sync if available
    if (window.dropboxSync && window.dropboxSync.addPatient) {
        window.dropboxSync.addPatient(testCheckin).then(() => {
            console.log('✅ Test check-in synced to cloud');
        });
    }

    // Trigger storage event
    window.dispatchEvent(new StorageEvent('storage', {
        key: 'allCheckins',
        newValue: JSON.stringify(existing),
        url: window.location.href
    }));
    
    return testCheckin;
};

// Step 6: Monitor sync status
console.log('\n5️⃣ Monitoring sync status...');
setInterval(() => {
    if (window.dropboxSync) {
        const status = {
            location: window.dropboxSync.location,
            isOnline: window.dropboxSync.isOnline,
            syncInProgress: window.dropboxSync.syncInProgress,
            lastSyncTime: window.dropboxSync.lastSyncTime
        };
        console.log('Sync status:', status);
    }
}, 30000); // Every 30 seconds

console.log('\n✅ ENHANCED CHECK-IN SYNC FIX APPLIED');
console.log('\nTo test the sync:');
console.log('1. Run: createTestCheckin("Birmingham")');
console.log('2. Check the front desk dashboard');
console.log('3. If sync works, the test patient should appear immediately');

// Final check for current page
const isEnhancedCheckin = window.location.pathname.includes('patient-checkin-enhanced');
const isFrontDesk = window.location.pathname.includes('front-desk-dashboard');

if (isEnhancedCheckin) {
    console.log('\n📍 You are on the Enhanced Check-in page');
    console.log('Make sure location is set correctly');
} else if (isFrontDesk) {
    console.log('\n📍 You are on the Front Desk Dashboard');
    console.log('Check-ins should appear here automatically');
}

// Export diagnostic function
window.diagnoseSyncIssue = function() {
    console.log('\n🔍 SYNC DIAGNOSTIC:');
    console.log('1. Sync flags:', {
        LOCAL_ONLY_MODE: localStorage.getItem('LOCAL_ONLY_MODE'),
        DISABLE_CLOUD_SYNC: localStorage.getItem('DISABLE_CLOUD_SYNC'),
        FORCE_LOCAL_MODE: localStorage.getItem('FORCE_LOCAL_MODE'),
        EMERGENCY_DISABLE_SYNC: localStorage.getItem('EMERGENCY_DISABLE_SYNC')
    });
    console.log('2. Dropbox sync:', window.dropboxSync ? 'LOADED' : 'NOT LOADED');
    console.log('3. Location:', localStorage.getItem('bewell-checkin-location'));
    console.log('4. Check-ins in localStorage:', JSON.parse(localStorage.getItem('allCheckins') || '[]').length);
};