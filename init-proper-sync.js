/**
 * Initialize Proper Sync System
 * Disables all old sync systems and starts the proper two-way sync
 */

(function() {
    console.log('🎯 Initializing proper sync system...');
    
    // 1. Disable ALL existing sync systems
    function killAllOldSyncSystems() {
        console.log('🛑 Killing all old sync systems...');
        
        // Stop all intervals and timeouts
        for (let i = 1; i < 99999; i++) {
            clearInterval(i);
            clearTimeout(i);
        }
        
        // Kill all sync-related objects
        const syncObjects = [
            'dropboxSync', 
            'patientSync', 
            'cloudSync', 
            'syncManager', 
            'realtimeSync',
            'enhancedSync',
            'checkinCloudSync',
            'simple5MinSync',
            'unifiedSync',
            'simpleSync'
        ];
        
        syncObjects.forEach(obj => {
            if (window[obj]) {
                try {
                    // Try all possible stop methods
                    window[obj].destroy?.();
                    window[obj].stop?.();
                    window[obj].disconnect?.();
                    window[obj].stopSync?.();
                    window[obj].cleanup?.();
                } catch (e) {
                    console.log(`Failed to stop ${obj}:`, e.message);
                }
                delete window[obj];
            }
        });
        
        // Prevent old sync scripts from running
        window.syncDisabled = true;
        window.disableCloudSync = true;
        window.SYNC_DISABLED = true;
        
        console.log('✅ All old sync systems killed');
    }
    
    // 2. Initialize proper sync when ready
    async function initProperSync() {
        try {
            // Get location
            const location = localStorage.getItem('selectedLocation') || 
                            document.querySelector('.location-display')?.textContent?.trim() || 
                            'Birmingham';
            
            console.log('📍 Initializing for location:', location);
            
            // Initialize proper sync
            await window.properSync.init(location);
            
            // Override global delete function
            window.deletePatient = async function(patientId) {
                const patients = window.properSync.getLocalPatients();
                const patient = patients.find(p => p.id === patientId);
                
                if (!patient) {
                    console.log('Patient already deleted:', patientId);
                    if (window.loadCheckins) {
                        window.loadCheckins();
                    }
                    return;
                }
                
                if (confirm(`Delete ${patient.name}?`)) {
                    await window.properSync.deletePatient(patientId);
                    alert(`${patient.name} has been deleted.`);
                }
            };
            
            // Add manual sync button handler
            window.manualSync = async function() {
                console.log('Manual sync triggered');
                await window.properSync.forceSync();
            };
            
            console.log('✅ Proper sync system ready!');
            console.log('📍 Location:', location);
            console.log('⏰ Auto-sync: Every 5 minutes');
            console.log('🗑️ Deletions: Sticky (never resurrect)');
            console.log('💾 Two-way sync: Local ↔️ Cloud');
            
        } catch (error) {
            console.error('Failed to initialize proper sync:', error);
        }
    }
    
    // 3. Ensure old systems are killed and new one starts
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            killAllOldSyncSystems();
            // Wait a bit to ensure all scripts have loaded
            setTimeout(() => {
                killAllOldSyncSystems(); // Kill again to be sure
                initProperSync();
            }, 2000);
        });
    } else {
        killAllOldSyncSystems();
        setTimeout(() => {
            killAllOldSyncSystems(); // Kill again to be sure
            initProperSync();
        }, 2000);
    }
    
    // 4. Keep killing old systems periodically (for 10 seconds)
    let killCount = 0;
    const killInterval = setInterval(() => {
        killAllOldSyncSystems();
        killCount++;
        if (killCount > 10) {
            clearInterval(killInterval);
        }
    }, 1000);
    
})();