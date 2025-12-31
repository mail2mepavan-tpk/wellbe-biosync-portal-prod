/**
 * Smart Two-Way Sync
 * Allows local edits while maintaining cloud sync
 */

console.log('🔄 Smart Two-Way Sync Loading...');

const SYNC_CONFIG = {
    url: 'https://atkfcwdmmwayzyixlpum.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI',
    pullInterval: 30000, // 30 seconds - much slower
    pushDelay: 2000 // 2 second delay before pushing changes
};

let pushTimeout = null;
let lastPullTime = 0;
let localChanges = new Map(); // Track local changes

// Track when we're making local changes
window.isLocalEdit = false;

// Override edit functions to track local changes
const originalEditField = window.editField;
if (originalEditField) {
    window.editField = function(id, field, element) {
        window.isLocalEdit = true;
        originalEditField.call(this, id, field, element);
    };
}

// Override saveFieldEdit to push to Supabase
const originalSaveFieldEdit = window.saveFieldEdit;
if (originalSaveFieldEdit) {
    window.saveFieldEdit = async function(checkInId, fieldName, buttonElement) {
        console.log('📝 Smart sync: Saving field edit...');
        window.isLocalEdit = true;
        
        // Call original save function
        await originalSaveFieldEdit.call(this, checkInId, fieldName, buttonElement);
        
        // Get the updated check-in data
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const checkin = allCheckins.find(c => c.id === checkInId);
        
        if (checkin) {
            // Mark as changed for push
            localChanges.set(checkInId, checkin);
            
            // Push this specific change immediately
            await pushSingleChange(checkInId, checkin);
        }
        
        // Allow pulls again after a short delay
        setTimeout(() => {
            window.isLocalEdit = false;
        }, 3000);
    };
}

// Override acknowledge patient to push to cloud
const originalAcknowledgePatient = window.acknowledgePatient;
window.acknowledgePatient = async function(id) {
    console.log('📌 Acknowledging patient:', id);
    window.isLocalEdit = true;
    
    // Update locally first
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    const index = allCheckins.findIndex(c => c.id === id);
    
    if (index !== -1) {
        allCheckins[index].status = 'active';
        allCheckins[index].ackTime = new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
        allCheckins[index].ackBy = document.getElementById('currentUser')?.textContent || 'Staff';
        
        localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
        
        // Mark as changed
        localChanges.set(id, allCheckins[index]);
        
        // Schedule push to cloud
        schedulePush();
        
        // Refresh display
        if (window.loadCheckins) {
            window.loadCheckins();
        }
    }
};

// Override checkout patient
const originalCheckoutPatient = window.checkoutPatient;
window.checkoutPatient = async function(id) {
    console.log('📌 Checking out patient:', id);
    window.isLocalEdit = true;
    
    // Update locally first
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    const index = allCheckins.findIndex(c => c.id === id);
    
    if (index !== -1) {
        allCheckins[index].status = 'completed';
        allCheckins[index].outTime = new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
        allCheckins[index].outBy = document.getElementById('currentUser')?.textContent || 'Staff';
        
        localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
        
        // Mark as changed
        localChanges.set(id, allCheckins[index]);
        
        // Schedule push to cloud
        schedulePush();
        
        // Refresh display
        if (window.loadCheckins) {
            window.loadCheckins();
        }
    }
};

// Schedule a push to cloud (debounced)
function schedulePush() {
    if (pushTimeout) {
        clearTimeout(pushTimeout);
    }
    
    pushTimeout = setTimeout(async () => {
        await pushChangesToCloud();
    }, SYNC_CONFIG.pushDelay);
}

// Push single change immediately
async function pushSingleChange(id, checkin) {
    try {
        // Build update data - include all fields that might have changed
        const cloudData = {
            patient_name: checkin.name || checkin.patient_name,
            service_type: checkin.reason || checkin.service_type,
            status: checkin.status || 'waiting',
            provider: checkin.ackBy || checkin.outBy || checkin.provider
        };
        
        // Add check_out_time if completed
        if (checkin.status === 'completed' && checkin.outTime) {
            cloudData.check_out_time = new Date().toISOString();
        }
        
        console.log(`📤 Pushing single change to Supabase:`, cloudData);
        
        const response = await fetch(`${SYNC_CONFIG.url}/rest/v1/patient_check_ins?id=eq.${id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SYNC_CONFIG.key,
                'Authorization': `Bearer ${SYNC_CONFIG.key}`,
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify(cloudData)
        });
        
        if (response.ok) {
            console.log(`✅ Successfully pushed changes for ${checkin.name} to cloud`);
            localChanges.delete(id);
        } else {
            const error = await response.text();
            console.error(`❌ Failed to push ${checkin.name}:`, error);
        }
    } catch (error) {
        console.error(`❌ Error pushing ${id}:`, error);
    }
}

// Push local changes to cloud
async function pushChangesToCloud() {
    if (localChanges.size === 0) return;
    
    console.log(`☁️ Pushing ${localChanges.size} changes to cloud...`);
    
    for (const [id, checkin] of localChanges) {
        await pushSingleChange(id, checkin);
    }
}

// Smart pull from cloud (only pull new data, preserve local changes)
async function smartPullFromCloud() {
    // Don't pull if we're actively editing
    if (window.isLocalEdit) {
        console.log('🚫 Skipping cloud pull - local edit in progress');
        return;
    }
    
    // Don't pull too frequently
    const now = Date.now();
    if (now - lastPullTime < 10000) { // Minimum 10 seconds between pulls
        return;
    }
    lastPullTime = now;
    
    try {
        const date = new Date().toLocaleDateString('en-CA');
        const location = localStorage.getItem('selectedLocation') || 'Birmingham';
        
        console.log('☁️ Smart pull from cloud...');
        
        const url = `${SYNC_CONFIG.url}/rest/v1/patient_check_ins?created_at=gte.${date}T00:00:00&created_at=lt.${date}T23:59:59&location=eq.${location}&order=created_at.desc`;
        
        const response = await fetch(url, {
            headers: {
                'apikey': SYNC_CONFIG.key,
                'Authorization': `Bearer ${SYNC_CONFIG.key}`
            }
        });
        
        if (!response.ok) {
            console.error('Pull failed:', response.status);
            return;
        }
        
        const cloudCheckins = await response.json();
        const localCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const localById = new Map(localCheckins.map(c => [c.id, c]));
        
        // Smart merge - preserve local changes
        cloudCheckins.forEach(cloudCheckin => {
            const localCheckin = localById.get(cloudCheckin.id);
            
            // If we have local changes for this ID, don't overwrite
            if (localChanges.has(cloudCheckin.id)) {
                console.log(`🔒 Preserving local changes for ${cloudCheckin.patient_name}`);
                return;
            }
            
            // Convert cloud format to local
            const converted = {
                id: cloudCheckin.id,
                name: cloudCheckin.patient_name,
                phone: '',
                firstVisit: 'NO',
                reason: cloudCheckin.service_type,
                dateIn: date,
                date_in: date,
                timeIn: new Date(cloudCheckin.check_in_time).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                }),
                location: cloudCheckin.location,
                status: cloudCheckin.status || 'waiting',
                timestamp: cloudCheckin.created_at,
                source: 'Kiosk',
                ackTime: cloudCheckin.check_out_time ? new Date(cloudCheckin.check_out_time).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                }) : '',
                ackBy: cloudCheckin.provider || '',
                outTime: '',
                outBy: '',
                comment: localCheckin?.comment || '' // Preserve local comments
            };
            
            // Update or add
            localById.set(cloudCheckin.id, converted);
        });
        
        // Convert back to array
        const merged = Array.from(localById.values());
        localStorage.setItem('allCheckins', JSON.stringify(merged));
        
        // Only refresh if not editing
        if (!window.isLocalEdit && window.loadCheckins) {
            window.loadCheckins();
        }
        
    } catch (error) {
        console.error('Smart pull error:', error);
    }
}

// Initialize smart sync
window.addEventListener('load', function() {
    console.log('🚀 Smart Two-Way Sync initialized');
    
    // Initial pull
    setTimeout(() => {
        smartPullFromCloud();
    }, 2000);
    
    // Set up periodic pull (much slower)
    setInterval(() => {
        smartPullFromCloud();
    }, SYNC_CONFIG.pullInterval);
    
    // Reset edit flag when focus returns to window
    window.addEventListener('focus', () => {
        window.isLocalEdit = false;
    });
    
    // Push any pending changes when leaving the page
    window.addEventListener('beforeunload', () => {
        if (localChanges.size > 0) {
            pushChangesToCloud();
        }
    });
});

console.log('✅ Smart Two-Way Sync Ready!');