// EMERGENCY: Disable ALL sync systems immediately
console.log('🚨 EMERGENCY SYNC DISABLE ACTIVATED');

// Kill all sync intervals immediately
if (window.syncInterval) {
    clearInterval(window.syncInterval);
    console.log('🚫 Killed syncInterval');
}

if (window.dropboxSyncInterval) {
    clearInterval(window.dropboxSyncInterval);
    console.log('🚫 Killed dropboxSyncInterval');
}

if (window.enhancedSyncInterval) {
    clearInterval(window.enhancedSyncInterval);
    console.log('🚫 Killed enhancedSyncInterval');
}

// Disable real-time sync
if (window.supabaseRealtimeSync && window.supabaseRealtimeSync.channel) {
    window.supabaseRealtimeSync.channel.unsubscribe();
    console.log('🚫 Unsubscribed from real-time sync');
}

// Override loadCheckins to prevent data reloading
const originalLoadCheckins = window.loadCheckins;
if (originalLoadCheckins) {
    window.loadCheckins = function() {
        if (window.isEditingOrCommenting || window.isSorting) {
            console.log('🚫 BLOCKED loadCheckins() - user is editing');
            return;
        }
        console.log('✅ Allowing loadCheckins() - user not editing');
        return originalLoadCheckins.apply(this, arguments);
    };
    console.log('🔒 loadCheckins() override installed');
}

// Block the Enhanced Front Desk Sync completely
if (window.enhancedFrontDeskSync) {
    window.enhancedFrontDeskSync.stop();
    console.log('🚫 Stopped Enhanced Front Desk Sync');
}

// Set global flag to disable all sync
window.SYNC_GLOBALLY_DISABLED = true;

console.log('✅ EMERGENCY SYNC DISABLE COMPLETE');