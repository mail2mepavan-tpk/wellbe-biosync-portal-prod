/**
 * Production Mode Configuration
 * Controls which features are enabled in production vs experimental
 */

window.PRODUCTION_CONFIG = {
    // Check if production mode is enabled
    isProductionMode: function() {
        return localStorage.getItem('PRODUCTION_MODE') === 'true';
    },
    
    // Check if enhanced check-in should be used
    useEnhancedCheckin: function() {
        return localStorage.getItem('ENHANCED_CHECKIN_ENABLED') !== 'false' && !this.isProductionMode();
    },
    
    // Check which sync systems to use
    getSyncConfig: function() {
        const productionMode = this.isProductionMode();
        
        return {
            useDropboxSync: true, // Always use dropbox sync
            useEnhancedSync: !productionMode && localStorage.getItem('DISABLE_ENHANCED_SYNC') !== 'true',
            useRealtimeSync: !productionMode && localStorage.getItem('DISABLE_REALTIME_SYNC') !== 'true',
        };
    },
    
    // Get check-in URL based on mode
    getCheckinUrl: function() {
        if (this.useEnhancedCheckin()) {
            return '/patient-checkin-enhanced.html';
        }
        return '/patient-checkin.html'; // Production check-in
    },
    
    // Initialize production mode settings
    init: function() {
        // If production mode is enabled, enforce settings
        if (this.isProductionMode()) {
            console.log('🚀 Running in PRODUCTION MODE');
            
            // Disable experimental features
            if (window.enhancedSync) {
                window.enhancedSync.destroy && window.enhancedSync.destroy();
                window.enhancedSync = null;
            }
            
            if (window.realtimeSync) {
                window.realtimeSync.unsubscribe && window.realtimeSync.unsubscribe();
                window.realtimeSync = null;
            }
        } else {
            console.log('⚡ Running with experimental features enabled');
        }
    }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', function() {
    window.PRODUCTION_CONFIG.init();
});