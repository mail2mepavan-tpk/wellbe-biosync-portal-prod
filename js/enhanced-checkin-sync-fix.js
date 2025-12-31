// Enhanced Check-in Sync Fix
// This ensures check-ins are saved properly and trigger dashboard updates

(function() {
    console.log('Enhanced Check-in Sync Fix loaded');
    
    // Store original functions
    const originalCompleteCheckin = window.completeCheckin;
    
    // Override completeCheckin to ensure proper sync
    window.completeCheckin = async function() {
        console.log('🔧 Enhanced sync fix: Intercepting completeCheckin');
        
        // Call original function
        if (originalCompleteCheckin) {
            await originalCompleteCheckin.call(this);
        }
        
        // Ensure dropbox sync is initialized
        const location = window.selectedLocation || localStorage.getItem('kioskLocation') || 'Birmingham';
        
        if (!window.dropboxSync) {
            console.log('🔧 Initializing dropbox sync for location:', location);
            try {
                await window.dropboxSync.init(location);
                console.log('✅ Dropbox sync initialized in fix');
            } catch (error) {
                console.error('Failed to initialize dropbox sync:', error);
            }
        }
        
        // Force a sync after 1 second
        setTimeout(async () => {
            if (window.dropboxSync && window.dropboxSync.fullSync) {
                console.log('🔧 Forcing full sync after check-in');
                try {
                    await window.dropboxSync.fullSync();
                    console.log('✅ Sync completed');
                } catch (error) {
                    console.error('Sync failed:', error);
                }
            }
            
            // Also trigger storage event to notify dashboard
            const allCheckins = localStorage.getItem('allCheckins');
            if (allCheckins) {
                window.dispatchEvent(new StorageEvent('storage', {
                    key: 'allCheckins',
                    newValue: allCheckins,
                    url: window.location.href,
                    storageArea: localStorage
                }));
                console.log('✅ Triggered storage event for dashboard');
            }
        }, 1000);
    };
    
    // Also ensure dropbox sync initializes on page load with correct location
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(async () => {
            const location = window.selectedLocation || 
                           localStorage.getItem('kioskLocation') || 
                           new URLSearchParams(window.location.search).get('location') ||
                           'Birmingham';
            
            if (window.dropboxSync && !window.dropboxSync.location) {
                console.log('🔧 Late initialization of dropbox sync for:', location);
                try {
                    await window.dropboxSync.init(location);
                    console.log('✅ Dropbox sync initialized on page load');
                } catch (error) {
                    console.error('Failed to initialize dropbox sync:', error);
                }
            }
        }, 2000); // Wait 2 seconds for everything to load
    });
    
    // Monitor for check-ins added to localStorage
    let lastCheckCount = JSON.parse(localStorage.getItem('allCheckins') || '[]').length;
    
    setInterval(() => {
        const currentCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        if (currentCheckins.length > lastCheckCount) {
            console.log('🔧 New check-in detected, triggering sync');
            lastCheckCount = currentCheckins.length;
            
            // Trigger sync
            if (window.dropboxSync && window.dropboxSync.fullSync) {
                window.dropboxSync.fullSync().catch(console.error);
            }
        }
    }, 30000); // Check every 30 seconds (reduced from 3 to prevent conflicts)
    
})();