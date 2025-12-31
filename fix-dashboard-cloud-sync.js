/**
 * Fix Dashboard to Use Cloud Sync
 * This script overrides the loadCheckins function to pull from Supabase
 */

(function() {
    console.log('🔧 Dashboard Cloud Sync Fix Loading...');
    
    // Wait for the original loadCheckins to be defined
    const originalLoadCheckins = window.loadCheckins;
    
    // Override loadCheckins to pull from cloud
    window.loadCheckins = async function() {
        console.log('☁️ CLOUD SYNC FIX: Intercepting loadCheckins...');
        
        // First call the original to maintain compatibility
        if (originalLoadCheckins) {
            originalLoadCheckins.call(this);
        }
        
        // Now also pull from cloud if sync system is available
        if (window.supabaseSyncSystem && window.supabaseSyncSystem.pullFromCloud) {
            console.log('☁️ CLOUD SYNC FIX: Pulling from Supabase...');
            await window.supabaseSyncSystem.pullFromCloud();
            
            // Refresh the display after cloud pull
            setTimeout(() => {
                if (originalLoadCheckins) {
                    console.log('☁️ CLOUD SYNC FIX: Refreshing display with cloud data...');
                    originalLoadCheckins.call(this);
                }
            }, 500);
        }
    };
    
    // Also ensure the sync system pulls data on load
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(async () => {
            if (window.supabaseSyncSystem && window.supabaseSyncSystem.pullFromCloud) {
                console.log('☁️ CLOUD SYNC FIX: Initial cloud pull on page load...');
                await window.supabaseSyncSystem.pullFromCloud();
                
                // Trigger a refresh
                if (window.loadCheckins) {
                    window.loadCheckins();
                }
            }
        }, 2000); // Give sync system time to initialize
    });
    
    console.log('✅ Dashboard Cloud Sync Fix Applied');
})();