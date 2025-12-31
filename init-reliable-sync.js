// Initialize Reliable Sync System for Front Desk Dashboard
// This ensures the delete button works with confirmation dialog

document.addEventListener('DOMContentLoaded', async function() {
    console.log('🚀 Initializing reliable sync for front desk dashboard...');
    
    // Wait a moment for other scripts to load
    setTimeout(async function() {
        try {
            // Check if ReliableSyncSystem class is available
            if (typeof ReliableSyncSystem === 'undefined') {
                console.error('❌ ReliableSyncSystem class not loaded!');
                return;
            }
            
            // Get current location
            const currentLocation = localStorage.getItem('currentLocation') || 'Birmingham';
            console.log('Current location:', currentLocation);
            
            // Create global sync instance
            window.syncSystem = new ReliableSyncSystem();
            
            // Initialize with current location
            await window.syncSystem.init(currentLocation);
            
            console.log('✅ Reliable Sync System initialized successfully');
            
            // Make deletePatient function available globally
            window.deletePatient = async function(patientId) {
                console.log('Delete button clicked for patient:', patientId);
                return await window.syncSystem.deletePatient(patientId);
            };
            
            // Test that delete function is available
            if (typeof window.deletePatient === 'function') {
                console.log('✅ deletePatient function is available globally');
            } else {
                console.error('❌ deletePatient function is NOT available');
            }
            
        } catch (error) {
            console.error('Failed to initialize Reliable Sync System:', error);
        }
        
    }, 1000); // Wait 1 second for all scripts to load
});