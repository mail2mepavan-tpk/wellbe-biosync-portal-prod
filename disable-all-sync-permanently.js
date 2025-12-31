/**
 * EMERGENCY SCRIPT: Disable ALL Sync Mechanisms Permanently
 * Run this in the browser console on any Be Well page to ensure complete local-only operation
 */

console.log('🚨 STARTING COMPLETE SYNC DISABLE PROCEDURE...');

// Step 1: Set ALL sync-related localStorage flags
console.log('📝 Step 1: Setting all localStorage flags...');
localStorage.setItem('LOCAL_ONLY_MODE', 'true');
localStorage.setItem('FORCE_LOCAL_MODE', 'true');
localStorage.setItem('DISABLE_CLOUD_SYNC', 'true');
localStorage.setItem('EMERGENCY_DISABLE_SYNC', 'true');
localStorage.setItem('cloudSyncDisabled', 'true');
localStorage.setItem('offlineMode', 'true');
localStorage.setItem('SYNC_GLOBALLY_DISABLED', 'true');

// Step 2: Kill all known sync intervals
console.log('🔪 Step 2: Killing all sync intervals...');
const intervals = [
    'syncInterval',
    'dropboxSyncInterval', 
    'enhancedSyncInterval',
    'pollingInterval',
    'cloudSyncInterval'
];

intervals.forEach(intervalName => {
    if (window[intervalName]) {
        clearInterval(window[intervalName]);
        window[intervalName] = null;
        console.log(`   ✅ Killed ${intervalName}`);
    }
});

// Also clear all numeric intervals (brute force)
for (let i = 1; i < 10000; i++) {
    clearInterval(i);
}

// Step 3: Disable sync objects
console.log('🛑 Step 3: Disabling sync objects...');
if (window.enhancedFrontDeskSync) {
    try {
        window.enhancedFrontDeskSync.stop();
        window.enhancedFrontDeskSync = null;
        console.log('   ✅ Stopped Enhanced Front Desk Sync');
    } catch (e) {
        console.log('   ⚠️ Error stopping enhanced sync:', e);
    }
}

if (window.dropboxSync) {
    try {
        window.dropboxSync.stop();
        window.dropboxSync = null;
        console.log('   ✅ Stopped Dropbox Style Sync');
    } catch (e) {
        console.log('   ⚠️ Error stopping dropbox sync:', e);
    }
}

if (window.supabaseRealtimeSync) {
    try {
        if (window.supabaseRealtimeSync.channel) {
            window.supabaseRealtimeSync.channel.unsubscribe();
        }
        window.supabaseRealtimeSync = null;
        console.log('   ✅ Stopped Supabase Realtime Sync');
    } catch (e) {
        console.log('   ⚠️ Error stopping realtime sync:', e);
    }
}

// Step 4: Override critical sync functions
console.log('🔒 Step 4: Overriding sync functions...');
window.checkForCloudUpdates = function() {
    console.log('🚫 checkForCloudUpdates() BLOCKED - Local only mode');
};

window.pushToCloud = function() {
    console.log('🚫 pushToCloud() BLOCKED - Local only mode');
};

window.syncWithCloud = function() {
    console.log('🚫 syncWithCloud() BLOCKED - Local only mode');
};

window.startPolling = function() {
    console.log('🚫 startPolling() BLOCKED - Local only mode');
};

// Step 5: Override fetch to block Supabase calls
console.log('🌐 Step 5: Blocking cloud API calls...');
const originalFetch = window.fetch;
window.fetch = function(...args) {
    const url = args[0];
    
    // Block Supabase API calls
    if (url && url.includes('supabase.co')) {
        console.log('🚫 BLOCKED Supabase call:', url);
        return Promise.reject(new Error('Supabase calls blocked in local-only mode'));
    }
    
    // Allow all other calls
    return originalFetch.apply(this, args);
};

// Step 6: Verify protection is active
console.log('🔍 Step 6: Verifying protection...');
function verifyLocalOnlyMode() {
    const results = {
        localStorageFlags: {
            LOCAL_ONLY_MODE: localStorage.getItem('LOCAL_ONLY_MODE'),
            DISABLE_CLOUD_SYNC: localStorage.getItem('DISABLE_CLOUD_SYNC'),
            FORCE_LOCAL_MODE: localStorage.getItem('FORCE_LOCAL_MODE'),
            EMERGENCY_DISABLE_SYNC: localStorage.getItem('EMERGENCY_DISABLE_SYNC')
        },
        activeIntervals: {
            syncInterval: !!window.syncInterval,
            dropboxSyncInterval: !!window.dropboxSyncInterval,
            enhancedSyncInterval: !!window.enhancedSyncInterval
        },
        syncObjects: {
            enhancedFrontDeskSync: !!window.enhancedFrontDeskSync,
            dropboxSync: !!window.dropboxSync,
            supabaseRealtimeSync: !!window.supabaseRealtimeSync
        }
    };
    
    return results;
}

// Step 7: Create persistent protection
console.log('🛡️ Step 7: Installing persistent protection...');
setInterval(() => {
    // Re-set flags every 5 seconds
    localStorage.setItem('LOCAL_ONLY_MODE', 'true');
    localStorage.setItem('DISABLE_CLOUD_SYNC', 'true');
    
    // Kill any new intervals
    if (window.syncInterval) {
        clearInterval(window.syncInterval);
        window.syncInterval = null;
    }
    if (window.dropboxSyncInterval) {
        clearInterval(window.dropboxSyncInterval);
        window.dropboxSyncInterval = null;
    }
}, 5000);

// Final verification
const verification = verifyLocalOnlyMode();
console.log('✅ SYNC DISABLE COMPLETE!');
console.log('📊 Verification Results:', verification);

// Display summary
console.log(`
╔════════════════════════════════════════╗
║     🛡️ LOCAL-ONLY MODE ACTIVE 🛡️      ║
╠════════════════════════════════════════╣
║ ✅ All sync intervals cleared          ║
║ ✅ All sync flags set                  ║
║ ✅ Cloud API calls blocked             ║
║ ✅ Sync functions overridden           ║
║ ✅ Persistent protection installed     ║
╚════════════════════════════════════════╝

Your data will now remain LOCAL ONLY.
To re-enable sync, you must reload the page.
`);

// Alert user
alert('✅ LOCAL-ONLY MODE ACTIVATED\n\nAll cloud sync has been disabled.\nYour data will remain local only.');