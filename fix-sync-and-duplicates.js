// Frontend fixes for Be Well sync and duplicate issues
// This script should be included in front-desk-dashboard.html

(function() {
    'use strict';
    
    console.log('🔧 Loading sync and duplicate fixes...');
    
    // 1. Fix duplicate prevention on check-in
    const originalAddCheckin = window.checkinCloudSync?.addCheckin;
    if (originalAddCheckin) {
        window.checkinCloudSync.addCheckin = async function(checkinData) {
            // Generate proper UUID instead of timestamp
            if (!checkinData.id || checkinData.id === Date.now().toString()) {
                checkinData.id = generateUUID();
            }
            
            // Check for duplicates before adding
            const isDuplicate = await checkForDuplicate(checkinData);
            if (isDuplicate) {
                console.warn('🚫 Duplicate check-in prevented:', checkinData.name);
                return null;
            }
            
            // Call original function
            return originalAddCheckin.call(this, checkinData);
        };
    }
    
    // 2. Fix delete to use hard delete
    window.performHardDelete = async function(id) {
        console.log('🗑️ Performing hard delete for ID:', id);
        
        try {
            // Delete from cloud first
            const response = await fetch('/.netlify/functions/checkin-sync-supabase', {
                method: 'DELETE',
                headers: { 
                    'Content-Type': 'application/json',
                    'X-Location': localStorage.getItem('dashboardLocation') || 'Birmingham',
                    'X-User': document.getElementById('currentUser')?.textContent || 'Unknown'
                },
                body: JSON.stringify({ id: id })
            });
            
            if (!response.ok) {
                throw new Error('Cloud delete failed');
            }
            
            // Delete from localStorage
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const filtered = allCheckins.filter(c => c.id !== id);
            localStorage.setItem('allCheckins', JSON.stringify(filtered));
            
            // Remove from display immediately
            const row = document.querySelector(`tr[data-id="${id}"]`);
            if (row) row.remove();
            
            console.log('✅ Hard delete successful');
            return true;
        } catch (error) {
            console.error('❌ Hard delete failed:', error);
            return false;
        }
    };
    
    // 3. Fix location isolation in localStorage
    window.getLocationSpecificKey = function(baseKey) {
        const location = localStorage.getItem('dashboardLocation') || 'Birmingham';
        return `${baseKey}_${location}`;
    };
    
    // Override localStorage methods for location isolation
    const originalGetItem = localStorage.getItem;
    const originalSetItem = localStorage.setItem;
    
    const isolatedKeys = ['allCheckins', 'patientCheckins', 'deletedToday', 'recentlyDeleted'];
    
    Storage.prototype.getItem = function(key) {
        if (isolatedKeys.includes(key)) {
            const locationKey = getLocationSpecificKey(key);
            return originalGetItem.call(this, locationKey);
        }
        return originalGetItem.call(this, key);
    };
    
    Storage.prototype.setItem = function(key, value) {
        if (isolatedKeys.includes(key)) {
            const locationKey = getLocationSpecificKey(key);
            return originalSetItem.call(this, locationKey, value);
        }
        return originalSetItem.call(this, key, value);
    };
    
    // 4. Remove duplicates on page load
    window.removeDuplicatesOnLoad = function() {
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const uniqueMap = new Map();
        
        allCheckins.forEach(checkin => {
            const key = `${checkin.name}_${checkin.dateIn || checkin.date_in}_${checkin.timeIn}_${checkin.location}`;
            if (!uniqueMap.has(key)) {
                uniqueMap.set(key, checkin);
            } else {
                console.log('🧹 Removing duplicate:', checkin.name);
            }
        });
        
        const cleaned = Array.from(uniqueMap.values());
        if (cleaned.length < allCheckins.length) {
            localStorage.setItem('allCheckins', JSON.stringify(cleaned));
            console.log(`✅ Removed ${allCheckins.length - cleaned.length} duplicates`);
        }
    };
    
    // 5. UUID generator
    function generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }
    
    // 6. Check for duplicates
    async function checkForDuplicate(checkinData) {
        // Check localStorage
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const duplicate = allCheckins.find(c => 
            c.name === checkinData.name &&
            (c.dateIn || c.date_in) === (checkinData.dateIn || checkinData.date_in) &&
            c.timeIn === checkinData.timeIn &&
            c.location === checkinData.location
        );
        
        if (duplicate) return true;
        
        // Check cloud
        try {
            const location = checkinData.location || localStorage.getItem('dashboardLocation') || 'Birmingham';
            const date = checkinData.dateIn || checkinData.date_in || new Date().toISOString().split('T')[0];
            
            const response = await fetch(`/.netlify/functions/checkin-sync-supabase?location=${location}&date_in=${date}`);
            if (response.ok) {
                const data = await response.json();
                const cloudDuplicate = data.checkins?.find(c => 
                    c.name === checkinData.name &&
                    c.timeIn === checkinData.timeIn
                );
                return !!cloudDuplicate;
            }
        } catch (error) {
            console.error('Cloud duplicate check failed:', error);
        }
        
        return false;
    }
    
    // 7. Fix sync to respect location boundaries
    window.syncWithLocationCheck = async function() {
        const currentLocation = localStorage.getItem('dashboardLocation') || 'Birmingham';
        
        try {
            const response = await fetch(`/.netlify/functions/checkin-sync-supabase?location=${currentLocation}&date_in=${new Date().toISOString().split('T')[0]}`);
            if (!response.ok) throw new Error('Sync failed');
            
            const data = await response.json();
            if (data.checkins) {
                // Filter to only current location
                const locationFiltered = data.checkins.filter(c => c.location === currentLocation);
                
                // Merge with localStorage, avoiding duplicates
                const localCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
                const merged = mergeCheckinsNoDuplicates(localCheckins, locationFiltered);
                
                localStorage.setItem('allCheckins', JSON.stringify(merged));
                console.log(`✅ Synced ${locationFiltered.length} check-ins for ${currentLocation}`);
            }
        } catch (error) {
            console.error('❌ Location-aware sync failed:', error);
        }
    };
    
    // 8. Merge function that prevents duplicates
    function mergeCheckinsNoDuplicates(local, cloud) {
        const merged = new Map();
        
        // Add local first
        local.forEach(checkin => {
            const key = `${checkin.id}_${checkin.name}_${checkin.timeIn}`;
            merged.set(key, checkin);
        });
        
        // Add cloud, preferring cloud version for conflicts
        cloud.forEach(checkin => {
            const key = `${checkin.id}_${checkin.name}_${checkin.timeIn}`;
            merged.set(key, checkin);
        });
        
        return Array.from(merged.values());
    }
    
    // 9. Auto-run fixes on load
    document.addEventListener('DOMContentLoaded', function() {
        removeDuplicatesOnLoad();
        
        // Replace deletePatient function if it exists
        if (window.deletePatient) {
            const originalDelete = window.deletePatient;
            window.deletePatient = async function(id) {
                const result = await performHardDelete(id);
                if (!result) {
                    // Fallback to original delete
                    return originalDelete(id);
                }
                // Refresh display
                if (window.loadCheckins) {
                    window.loadCheckins();
                }
            };
        }
        
        console.log('✅ Sync and duplicate fixes loaded successfully');
    });
    
    // 10. Expose utility functions for debugging
    window.syncDebug = {
        checkDuplicates: function() {
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const duplicates = [];
            const seen = new Set();
            
            allCheckins.forEach(checkin => {
                const key = `${checkin.name}_${checkin.dateIn || checkin.date_in}_${checkin.timeIn}_${checkin.location}`;
                if (seen.has(key)) {
                    duplicates.push(checkin);
                } else {
                    seen.add(key);
                }
            });
            
            console.table(duplicates);
            return duplicates;
        },
        
        showLocationData: function() {
            const location = localStorage.getItem('dashboardLocation') || 'Birmingham';
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const locationData = allCheckins.filter(c => c.location === location);
            
            console.log(`Location: ${location}`);
            console.log(`Total check-ins: ${allCheckins.length}`);
            console.log(`Location check-ins: ${locationData.length}`);
            console.table(locationData);
        },
        
        cleanupDuplicates: removeDuplicatesOnLoad,
        performHardDelete: performHardDelete,
        syncWithLocationCheck: syncWithLocationCheck
    };
    
})();