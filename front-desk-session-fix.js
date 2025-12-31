/**
 * Front Desk Session Persistence Fix
 * Prevents data loss when switching windows or tabs
 * 
 * This fix addresses:
 * 1. Forced re-login when switching windows
 * 2. Deletion of all notes when window loses focus
 * 3. Reset of check-in status back to "waiting"
 */

(function() {
    console.log('🛡️ Front Desk Session Persistence Fix Loading...');
    
    // Store critical data in multiple layers
    const DataPersistence = {
        // Keys that should never be cleared
        protectedKeys: [
            'allCheckins',
            'selectedLocation', 
            'dashboardLocation',
            'deletedToday',
            'recentlyDeleted',
            'permanentlyBlocked',
            'dashboardSort',
            'currentStaffName',
            'sync_performance_metrics'
        ],
        
        // Save critical data to multiple storage layers
        saveSnapshot: function() {
            const snapshot = {
                timestamp: new Date().toISOString(),
                data: {}
            };
            
            // Collect all protected data
            this.protectedKeys.forEach(key => {
                const value = localStorage.getItem(key);
                if (value !== null) {
                    snapshot.data[key] = value;
                }
            });
            
            // Also save today's accounting data
            const today = new Date().toLocaleDateString('en-CA');
            ['accounting_export_', 'accounting_final_', 'accounting_archive_'].forEach(prefix => {
                const key = prefix + today;
                const value = localStorage.getItem(key);
                if (value !== null) {
                    snapshot.data[key] = value;
                }
            });
            
            // Save to multiple storage layers for redundancy
            try {
                // Layer 1: SessionStorage (survives page refresh)
                sessionStorage.setItem('frontDeskSnapshot', JSON.stringify(snapshot));
                
                // Layer 2: IndexedDB (more permanent)
                if (window.indexedDB) {
                    this.saveToIndexedDB(snapshot);
                }
                
                // Layer 3: Cookie (small backup of critical IDs)
                const criticalData = {
                    location: snapshot.data.selectedLocation || snapshot.data.dashboardLocation,
                    checkinsCount: snapshot.data.allCheckins ? JSON.parse(snapshot.data.allCheckins).length : 0,
                    timestamp: snapshot.timestamp
                };
                document.cookie = `frontDeskBackup=${btoa(JSON.stringify(criticalData))}; max-age=86400; path=/`;
                
            } catch (error) {
                console.error('Error saving snapshot:', error);
            }
        },
        
        // Restore data from any available storage layer
        restoreSnapshot: function() {
            console.log('🔄 Attempting to restore front desk data...');
            
            try {
                // Try SessionStorage first
                const sessionSnapshot = sessionStorage.getItem('frontDeskSnapshot');
                if (sessionSnapshot) {
                    const snapshot = JSON.parse(sessionSnapshot);
                    const age = (new Date() - new Date(snapshot.timestamp)) / (1000 * 60 * 60);
                    
                    if (age < 24) { // Less than 24 hours old
                        console.log('📦 Restoring from session storage...');
                        this.restoreFromSnapshot(snapshot);
                        return true;
                    }
                }
                
                // Try IndexedDB if available
                if (window.indexedDB) {
                    this.restoreFromIndexedDB();
                }
                
            } catch (error) {
                console.error('Error restoring snapshot:', error);
            }
            
            return false;
        },
        
        restoreFromSnapshot: function(snapshot) {
            Object.keys(snapshot.data).forEach(key => {
                localStorage.setItem(key, snapshot.data[key]);
            });
            console.log('✅ Restored', Object.keys(snapshot.data).length, 'items');
        },
        
        // IndexedDB operations
        saveToIndexedDB: async function(snapshot) {
            try {
                const db = await this.openDB();
                const tx = db.transaction(['snapshots'], 'readwrite');
                const store = tx.objectStore('snapshots');
                await store.put({
                    id: 'frontDesk',
                    snapshot: snapshot,
                    timestamp: new Date().toISOString()
                });
            } catch (error) {
                console.error('IndexedDB save error:', error);
            }
        },
        
        restoreFromIndexedDB: async function() {
            try {
                const db = await this.openDB();
                const tx = db.transaction(['snapshots'], 'readonly');
                const store = tx.objectStore('snapshots');
                const data = await store.get('frontDesk');
                
                if (data && data.snapshot) {
                    console.log('📦 Restoring from IndexedDB...');
                    this.restoreFromSnapshot(data.snapshot);
                }
            } catch (error) {
                console.error('IndexedDB restore error:', error);
            }
        },
        
        openDB: function() {
            return new Promise((resolve, reject) => {
                const request = indexedDB.open('FrontDeskBackup', 1);
                
                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve(request.result);
                
                request.onupgradeneeded = (event) => {
                    const db = event.target.result;
                    if (!db.objectStoreNames.contains('snapshots')) {
                        db.createObjectStore('snapshots', { keyPath: 'id' });
                    }
                };
            });
        }
    };
    
    // Override auth system timeouts
    const overrideAuthTimeouts = function() {
        if (window.authSystem) {
            // Extend timeouts for front desk
            window.authSystem.sessionTimeout = 24 * 60 * 60 * 1000; // 24 hours
            window.authSystem.inactivityTimeout = 12 * 60 * 60 * 1000; // 12 hours
            
            // Disable page hidden timeout
            const originalSetup = window.authSystem.setupPageCloseDetection;
            window.authSystem.setupPageCloseDetection = function() {
                console.log('🛡️ Page close detection disabled for front desk');
                // Do nothing - disable this feature
            };
            
            // Override the visibility change handler
            document.removeEventListener('visibilitychange', window.authSystem.handleVisibilityChange);
        }
    };
    
    // Prevent localStorage.clear() from wiping critical data
    const protectLocalStorage = function() {
        const originalClear = localStorage.clear;
        const originalRemoveItem = localStorage.removeItem;
        
        localStorage.clear = function() {
            console.warn('⚠️ localStorage.clear() intercepted - saving critical data');
            DataPersistence.saveSnapshot();
            originalClear.call(this);
            
            // Immediately restore critical data if on front desk
            if (window.location.pathname.includes('front-desk')) {
                setTimeout(() => {
                    DataPersistence.restoreSnapshot();
                }, 100);
            }
        };
        
        localStorage.removeItem = function(key) {
            // Prevent removal of critical keys
            if (DataPersistence.protectedKeys.includes(key)) {
                console.warn(`⚠️ Preventing removal of protected key: ${key}`);
                return;
            }
            originalRemoveItem.call(this, key);
        };
    };
    
    // Auto-save on various events
    const setupAutoSave = function() {
        // Save snapshot every 2 minutes
        setInterval(() => {
            DataPersistence.saveSnapshot();
            console.log('💾 Auto-save completed');
        }, 2 * 60 * 1000);
        
        // Save before page unload
        window.addEventListener('beforeunload', () => {
            DataPersistence.saveSnapshot();
        });
        
        // Save when page becomes hidden
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                DataPersistence.saveSnapshot();
                console.log('💾 Saved snapshot - page hidden');
            } else {
                // When page becomes visible, ensure data is still there
                const checkinsCount = JSON.parse(localStorage.getItem('allCheckins') || '[]').length;
                if (checkinsCount === 0) {
                    console.warn('⚠️ Data loss detected - attempting restore');
                    DataPersistence.restoreSnapshot();
                    
                    // Reload the dashboard if loadCheckins is available
                    if (typeof loadCheckins === 'function') {
                        setTimeout(loadCheckins, 500);
                    }
                }
            }
        });
        
        // Save when window loses focus
        window.addEventListener('blur', () => {
            DataPersistence.saveSnapshot();
        });
    };
    
    // Initialize everything
    const initialize = function() {
        // Check if we're on the front desk dashboard
        if (!window.location.pathname.includes('front-desk')) {
            console.log('Not on front desk dashboard - skipping session fix');
            return;
        }
        
        console.log('🚀 Initializing front desk session persistence...');
        
        // First, try to restore any existing backup
        DataPersistence.restoreSnapshot();
        
        // Override auth timeouts
        overrideAuthTimeouts();
        
        // Protect localStorage
        protectLocalStorage();
        
        // Setup auto-save
        setupAutoSave();
        
        // Monitor for auth system changes
        const authMonitor = setInterval(() => {
            if (window.authSystem) {
                overrideAuthTimeouts();
                clearInterval(authMonitor);
            }
        }, 1000);
        
        console.log('✅ Front desk session persistence initialized');
    };
    
    // Start initialization
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }
    
    // Export for debugging
    window.FrontDeskSessionFix = {
        DataPersistence: DataPersistence,
        forceRestore: () => DataPersistence.restoreSnapshot(),
        forceSave: () => DataPersistence.saveSnapshot(),
        checkStatus: () => {
            const checkins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            console.log('Current status:', {
                checkinsCount: checkins.length,
                location: localStorage.getItem('selectedLocation'),
                hasBackup: !!sessionStorage.getItem('frontDeskSnapshot')
            });
        }
    };
    
})();