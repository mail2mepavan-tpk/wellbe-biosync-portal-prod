/**
 * Enhanced acknowledge patient function that ensures proper status synchronization
 * This fixes the issue where two computers show different check-in statuses
 */

// Enhanced acknowledge patient function with proper timestamp handling
async function acknowledgePatientEnhanced(id) {
    console.log('🔧 Enhanced acknowledge - Checking in patient with ID:', id);
    
    const currentUser = document.getElementById('currentUser').textContent || 'Front Desk';
    const currentTime = new Date();
    const timeString = currentTime.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit', 
        hour12: true 
    });
    
    // Update data object with all necessary fields
    const updateData = {
        status: 'active',
        acknowledged_by: currentUser,
        acknowledged_at: currentTime.toISOString(), // ISO format for cloud
        acknowledgedAt: currentTime.toISOString(), // Also set this field
        acknowledgedBy: currentUser,
        ackTime: timeString, // Human-readable time
        ackBy: currentUser
    };
    
    // Try cloud update first
    try {
        const response = await fetch('/.netlify/functions/checkin-sync-supabase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'update',
                id: id,
                updates: updateData
            })
        });
        
        const result = await response.json();
        if (result.success) {
            console.log('✅ Patient acknowledged in Supabase with timestamp');
            
            // Also update localStorage to ensure consistency
            updateLocalStorage(id, updateData);
            
            // Broadcast the update to other tabs
            broadcastStatusUpdate(id, updateData);
            
            await loadCheckins(); // Refresh display
            return;
        } else {
            throw new Error(result.error || 'Failed to acknowledge patient');
        }
    } catch (error) {
        console.error('Failed to acknowledge patient in cloud:', error);
        
        // Fallback to localStorage update
        updateLocalStorage(id, updateData);
        
        // Still broadcast the update
        broadcastStatusUpdate(id, updateData);
        
        await loadCheckins();
    }
}

// Helper function to update localStorage with proper timestamp
function updateLocalStorage(id, updateData) {
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    const index = allCheckins.findIndex(c => String(c.id) === String(id));
    
    if (index !== -1) {
        // Update all relevant fields
        Object.assign(allCheckins[index], updateData);
        
        localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
        console.log('✅ Patient acknowledged in localStorage with timestamp:', allCheckins[index].name);
    } else {
        console.error('❌ Could not find patient in localStorage with ID:', id);
    }
}

// Broadcast status update to ensure all tabs/windows are synchronized
function broadcastStatusUpdate(id, updateData) {
    // Use BroadcastChannel for cross-tab communication
    const bc = new BroadcastChannel('checkin_sync');
    bc.postMessage({
        type: 'status_update',
        patientId: id,
        updates: updateData,
        timestamp: Date.now()
    });
    
    // Also use localStorage event for older browsers
    const broadcastKey = `status_update_${Date.now()}`;
    localStorage.setItem(broadcastKey, JSON.stringify({
        patientId: id,
        updates: updateData
    }));
    
    // Clean up after 5 seconds
    setTimeout(() => {
        localStorage.removeItem(broadcastKey);
    }, 5000);
}

// Listen for status updates from other tabs/windows
const bc = new BroadcastChannel('checkin_sync');
bc.onmessage = (event) => {
    if (event.data.type === 'status_update') {
        console.log('📨 Received status update from another tab:', event.data);
        
        // Update local data
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const index = allCheckins.findIndex(c => String(c.id) === String(event.data.patientId));
        
        if (index !== -1) {
            Object.assign(allCheckins[index], event.data.updates);
            localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
            
            // Refresh display if on dashboard
            if (typeof loadCheckins === 'function') {
                loadCheckins();
            }
        }
    }
};

// Also listen for localStorage changes (fallback for older browsers)
window.addEventListener('storage', (e) => {
    if (e.key && e.key.startsWith('status_update_')) {
        try {
            const update = JSON.parse(e.newValue);
            console.log('📨 Received status update via localStorage:', update);
            
            // Update local data
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const index = allCheckins.findIndex(c => String(c.id) === String(update.patientId));
            
            if (index !== -1) {
                Object.assign(allCheckins[index], update.updates);
                localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
                
                // Refresh display if on dashboard
                if (typeof loadCheckins === 'function') {
                    loadCheckins();
                }
            }
        } catch (error) {
            console.error('Error processing status update:', error);
        }
    }
});

// Enhanced checkout function with proper timestamp
async function checkoutPatientEnhanced(id) {
    console.log('🔧 Enhanced checkout - Checking out patient with ID:', id);
    
    const currentUser = document.getElementById('currentUser').textContent || 'Front Desk';
    const currentTime = new Date();
    const timeString = currentTime.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit', 
        hour12: true 
    });
    
    // Update data object with all necessary fields
    const updateData = {
        status: 'completed',
        completed_at: currentTime.toISOString(),
        completedAt: currentTime.toISOString(),
        outTime: timeString,
        outBy: currentUser
    };
    
    // Try cloud update first
    try {
        const response = await fetch('/.netlify/functions/checkin-sync-supabase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'update',
                id: id,
                updates: updateData
            })
        });
        
        const result = await response.json();
        if (result.success) {
            console.log('✅ Patient checked out in Supabase with timestamp');
            
            // Also update localStorage
            updateLocalStorage(id, updateData);
            
            // Broadcast the update
            broadcastStatusUpdate(id, updateData);
            
            await loadCheckins();
            return;
        } else {
            throw new Error(result.error || 'Failed to checkout patient');
        }
    } catch (error) {
        console.error('Failed to checkout patient in cloud:', error);
        
        // Fallback to localStorage
        updateLocalStorage(id, updateData);
        broadcastStatusUpdate(id, updateData);
        
        await loadCheckins();
    }
}

// Export functions for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        acknowledgePatientEnhanced,
        checkoutPatientEnhanced,
        updateLocalStorage,
        broadcastStatusUpdate
    };
}