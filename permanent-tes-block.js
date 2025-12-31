/**
 * Permanent TES Block System
 * Prevents TES from ever appearing again
 */

(function() {
    console.log('🛡️ Permanent TES Block System Active');
    
    const TES_ID = '1754508846866';
    const BLOCKED_NAMES = ['TES', 'TEST'];
    
    // Block TES from all data sources
    function blockTES() {
        // 1. Remove from allCheckins
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const filteredAll = allCheckins.filter(p => 
            p.id !== TES_ID && !BLOCKED_NAMES.includes(p.name?.toUpperCase())
        );
        if (filteredAll.length < allCheckins.length) {
            localStorage.setItem('allCheckins', JSON.stringify(filteredAll));
            console.log('🗑️ Removed TES from allCheckins');
        }
        
        // 2. Remove from location-specific storage
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
            if (key.includes('checkins') || key.includes('patients')) {
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    if (Array.isArray(data)) {
                        const filtered = data.filter(p => 
                            p.id !== TES_ID && !BLOCKED_NAMES.includes(p.name?.toUpperCase())
                        );
                        if (filtered.length < data.length) {
                            localStorage.setItem(key, JSON.stringify(filtered));
                            console.log(`🗑️ Removed TES from ${key}`);
                        }
                    }
                } catch (e) {}
            }
        });
        
        // 3. Ensure TES is permanently blocked
        const blockedIds = JSON.parse(localStorage.getItem('permanentlyBlockedIds') || '[]');
        if (!blockedIds.includes(TES_ID)) {
            blockedIds.push(TES_ID);
            localStorage.setItem('permanentlyBlockedIds', JSON.stringify(blockedIds));
        }
        
        // 4. Add to all deletion lists
        ['deletedPatients', 'deletedToday', 'blockedPatients'].forEach(listName => {
            const list = JSON.parse(localStorage.getItem(listName) || '[]');
            if (!list.includes(TES_ID)) {
                list.push(TES_ID);
                localStorage.setItem(listName, JSON.stringify(list));
            }
        });
    }
    
    // Override loadCheckins to filter TES
    const originalLoadCheckins = window.loadCheckins;
    if (originalLoadCheckins) {
        window.loadCheckins = async function() {
            // Block TES first
            blockTES();
            
            // Call original function
            const result = await originalLoadCheckins.apply(this, arguments);
            
            // Block TES again after load
            setTimeout(blockTES, 100);
            
            return result;
        };
    }
    
    // Override processCheckins to filter TES
    const originalProcessCheckins = window.processCheckins;
    if (originalProcessCheckins) {
        window.processCheckins = function(checkins) {
            // Filter out TES
            const filtered = checkins.filter(p => 
                p.id !== TES_ID && !BLOCKED_NAMES.includes(p.name?.toUpperCase())
            );
            
            if (filtered.length < checkins.length) {
                console.log(`🛡️ Blocked ${checkins.length - filtered.length} TES/TEST patients`);
            }
            
            // Call original with filtered data
            return originalProcessCheckins.call(this, filtered);
        };
    }
    
    // Monitor for TES resurrection every second
    setInterval(() => {
        const allCheckins = localStorage.getItem('allCheckins');
        if (allCheckins && allCheckins.includes(TES_ID)) {
            console.log('⚠️ TES detected! Removing...');
            blockTES();
            if (window.loadCheckins) {
                window.loadCheckins();
            }
        }
    }, 1000);
    
    // Initial block
    blockTES();
    
    // Block after page load
    window.addEventListener('load', () => {
        setTimeout(blockTES, 1000);
        setTimeout(blockTES, 3000);
        setTimeout(blockTES, 5000);
    });
    
    console.log('✅ TES will be permanently blocked');
})();