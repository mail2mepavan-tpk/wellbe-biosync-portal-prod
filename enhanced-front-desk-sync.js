/**
 * Enhanced Front Desk Sync System
 * Replaces BroadcastChannel with cloud-based sync that works between different computers
 */

class EnhancedFrontDeskSync {
    constructor() {
        this.SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        this.location = this.getLocation();
        this.lastSyncTime = Date.now();
        this.syncInterval = null;
        this.isInitialized = false;
    }

    getLocation() {
        return new URLSearchParams(window.location.search).get('location') || 
               localStorage.getItem('dashboardLocation') || 
               'Birmingham';
    }

    /**
     * Initialize the sync system
     */
    async init() {
        if (this.isInitialized) return;
        
        console.log('🔄 Initializing Enhanced Front Desk Sync...');
        
        // Start polling for changes every 30 seconds
        this.startPolling();
        
        // Also keep BroadcastChannel for same-computer tabs
        this.setupBroadcastChannel();
        
        this.isInitialized = true;
        console.log('✅ Enhanced sync initialized');
    }

    /**
     * Start polling for cloud changes
     */
    startPolling() {
        // Clear any existing interval
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
        }
        
        // Poll every 30 seconds for changes (reduced from 5 to prevent conflicts)
        this.syncInterval = setInterval(() => {
            this.checkForCloudUpdates();
        }, 30000);
        
        // Also check immediately
        this.checkForCloudUpdates();
    }

    /**
     * Check for updates from cloud
     */
    async checkForCloudUpdates() {
        try {
            const today = new Date().toLocaleDateString('en-CA');
            
            // Get cloud data with timestamps after our last sync
            const response = await fetch(
                `${this.SUPABASE_URL}/rest/v1/patient_checkins?date_in=eq.${today}&location=eq.${this.location}&order=updated_at.desc`,
                {
                    headers: {
                        'apikey': this.SUPABASE_ANON_KEY,
                        'Authorization': `Bearer ${this.SUPABASE_ANON_KEY}`
                    }
                }
            );
            
            if (!response.ok) return;
            
            const cloudData = await response.json();
            const localData = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const todayLocal = localData.filter(p => p.dateIn === today);
            
            // Get list of deleted items to prevent resurrection
            const deletedTodayData = JSON.parse(localStorage.getItem('deletedToday') || '[]');
            const deletedIds = new Set(deletedTodayData.map(item => 
                typeof item === 'object' ? String(item.id) : String(item)
            ));
            
            let hasChanges = false;
            
            // Check each cloud patient for updates
            cloudData.forEach(cloudPatient => {
                // Skip if this patient was deleted locally
                if (deletedIds.has(String(cloudPatient.id))) {
                    console.log(`⏭️ Skipping deleted patient: ${cloudPatient.name} (ID: ${cloudPatient.id})`);
                    return;
                }
                
                const localPatient = localData.find(p => p.id === cloudPatient.id);
                
                if (!localPatient) {
                    // Check if a patient with same name and phone already exists (different ID)
                    const duplicatePatient = localData.find(p => 
                        p.name === cloudPatient.name && 
                        p.phone === cloudPatient.phone &&
                        p.dateIn === cloudPatient.date_in
                    );
                    
                    if (duplicatePatient) {
                        console.log(`⚠️ Skipping duplicate patient: ${cloudPatient.name} (already exists with different ID)`);
                        return;
                    }
                    
                    // New patient from cloud
                    localData.push(this.convertCloudToLocal(cloudPatient));
                    hasChanges = true;
                    console.log(`📥 New patient from cloud: ${cloudPatient.name}`);
                } else {
                    // Check if cloud version is newer
                    const cloudUpdated = new Date(cloudPatient.updated_at).getTime();
                    const localUpdated = new Date(localPatient.lastUpdated || localPatient.timestamp || 0).getTime();
                    
                    if (cloudUpdated > localUpdated) {
                        // Smart merge: preserve local edits that may not be in cloud yet
                        const cloudConverted = this.convertCloudToLocal(cloudPatient);
                        
                        // Only update fields that have actually changed in cloud
                        // Preserve local fields if they're newer or not in cloud
                        const merged = { ...localPatient };
                        
                        // Always update status-related fields from cloud
                        merged.status = cloudConverted.status;
                        merged.ackTime = cloudConverted.ackTime;
                        merged.ackBy = cloudConverted.ackBy;
                        merged.outTime = cloudConverted.outTime;
                        merged.outBy = cloudConverted.outBy;
                        merged.lastUpdated = cloudConverted.lastUpdated;
                        
                        // For other fields, only update if cloud has a value and local doesn't
                        // or if the field exists in cloud (not empty)
                        if (cloudConverted.name) merged.name = cloudConverted.name;
                        if (cloudConverted.phone) merged.phone = cloudConverted.phone;
                        if (cloudConverted.reason) merged.reason = cloudConverted.reason;
                        if (cloudConverted.comment) merged.comment = cloudConverted.comment;
                        if (cloudConverted.service1) merged.service1 = cloudConverted.service1;
                        if (cloudConverted.service2) merged.service2 = cloudConverted.service2;
                        if (cloudConverted.notes) merged.notes = cloudConverted.notes;
                        
                        // Update the local patient with merged data
                        Object.assign(localPatient, merged);
                        hasChanges = true;
                        console.log(`🔄 Smart merged from cloud: ${cloudPatient.name} (${cloudPatient.status})`);
                    }
                }
            });
            
            // Check for deletions (local patients not in cloud)
            todayLocal.forEach(localPatient => {
                if (!cloudData.find(c => c.id === localPatient.id)) {
                    const index = localData.findIndex(p => p.id === localPatient.id);
                    if (index !== -1) {
                        localData.splice(index, 1);
                        hasChanges = true;
                        console.log(`🗑️ Removed deleted patient: ${localPatient.name}`);
                    }
                }
            });
            
            if (hasChanges) {
                // Save updated data
                localStorage.setItem('allCheckins', JSON.stringify(localData));
                
                // Trigger UI refresh if loadCheckins function exists
                if (typeof window.loadCheckins === 'function') {
                    window.loadCheckins();
                }
                
                // Update last sync time
                this.lastSyncTime = Date.now();
            }
            
        } catch (error) {
            console.error('Cloud sync error:', error);
        }
    }

    /**
     * Convert cloud format to local format
     */
    convertCloudToLocal(cloudData) {
        return {
            id: cloudData.id,
            name: cloudData.name,
            phone: cloudData.phone,
            firstVisit: cloudData.first_visit === 'YES' ? 'YES' : 'NO',
            reason: cloudData.reason,
            subReason: cloudData.sub_reason || '',
            dateIn: cloudData.date_in,
            timeIn: cloudData.time_in,
            source: cloudData.source,
            location: cloudData.location,
            ackTime: cloudData.ack_time || '',
            ackBy: cloudData.ack_by || '',
            acknowledgedAt: cloudData.ack_time ? new Date().toISOString() : '',
            acknowledgedBy: cloudData.ack_by || '',
            outTime: cloudData.out_time || '',
            outBy: cloudData.out_by || '',
            comment: cloudData.comment || '',
            status: cloudData.status,
            service1: cloudData.service_1 || '',
            service2: cloudData.service_2 || '',
            notes: cloudData.notes || '',
            timestamp: cloudData.timestamp || cloudData.created_at,
            lastUpdated: cloudData.updated_at
        };
    }

    /**
     * Push local changes to cloud immediately
     */
    async pushToCloud(patientId, updates) {
        try {
            // Get the full patient record from localStorage to ensure all data is synced
            const checkins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const patient = checkins.find(c => String(c.id) === String(patientId));
            
            if (!patient) {
                console.error('Patient not found in localStorage:', patientId);
                return;
            }
            
            // Prepare cloud data with ALL patient fields
            const cloudUpdates = {
                name: patient.name,
                phone: patient.phone || '',
                first_visit: patient.firstVisit || 'NO',
                reason: patient.reason || '',
                sub_reason: patient.subReason || '',
                comment: patient.comment || null,
                status: updates.status || patient.status,
                service_1: patient.service1 || null,
                service_2: patient.service2 || null,
                notes: patient.notes || null, // Re-enabled - column should exist
                updated_at: new Date().toISOString()
            };
            
            if (updates.acknowledgedAt || updates.ackTime || patient.ackTime) {
                cloudUpdates.ack_time = updates.ackTime || patient.ackTime;
                cloudUpdates.ack_by = updates.ackBy || updates.acknowledgedBy || patient.ackBy;
            }
            
            if (updates.completedAt || updates.outTime || patient.outTime) {
                cloudUpdates.out_time = updates.outTime || patient.outTime;
                cloudUpdates.out_by = updates.outBy || patient.outBy;
            }
            
            // Update in cloud
            const response = await fetch(
                `${this.SUPABASE_URL}/rest/v1/patient_checkins?id=eq.${patientId}`,
                {
                    method: 'PATCH',
                    headers: {
                        'apikey': this.SUPABASE_ANON_KEY,
                        'Authorization': `Bearer ${this.SUPABASE_ANON_KEY}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(cloudUpdates)
                }
            );
            
            if (response.ok) {
                console.log(`☁️ Pushed to cloud: Patient ${patientId} -> ${updates.status}`);
                
                // Force other computers to sync immediately by updating a sync flag
                this.triggerRemoteSync();
            } else {
                const error = await response.text();
                console.error('Cloud push failed:', error);
            }
            
        } catch (error) {
            console.error('Error pushing to cloud:', error);
        }
    }

    /**
     * Trigger sync on other computers by updating a sync flag
     */
    async triggerRemoteSync() {
        try {
            // Update or insert a sync trigger record
            const syncTrigger = {
                id: `sync_trigger_${this.location}`,
                location: this.location,
                trigger_time: new Date().toISOString(),
                trigger_by: sessionStorage.getItem('currentUser') || 'System'
            };
            
            await fetch(`${this.SUPABASE_URL}/rest/v1/sync_triggers`, {
                method: 'POST',
                headers: {
                    'apikey': this.SUPABASE_ANON_KEY,
                    'Authorization': `Bearer ${this.SUPABASE_ANON_KEY}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=merge-duplicates'
                },
                body: JSON.stringify(syncTrigger)
            });
            
        } catch (error) {
            // Sync triggers are optional, don't break if they fail
            console.log('Sync trigger failed (non-critical):', error);
        }
    }

    /**
     * Setup BroadcastChannel for same-computer sync
     */
    setupBroadcastChannel() {
        try {
            const bc = new BroadcastChannel('checkin_sync');
            
            bc.onmessage = (event) => {
                console.log('📨 BroadcastChannel message:', event.data.type);
                
                // Refresh UI when other tabs make changes
                if (typeof window.loadCheckins === 'function') {
                    window.loadCheckins();
                }
            };
            
            this.broadcastChannel = bc;
        } catch (error) {
            console.log('BroadcastChannel not supported:', error);
        }
    }

    /**
     * Enhanced acknowledge patient with immediate cloud sync
     */
    async acknowledgePatient(patientId) {
        const currentUser = document.getElementById('currentUser')?.textContent || 'Front Desk';
        const currentTime = new Date();
        const timeString = currentTime.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            hour12: true 
        });
        
        const updates = {
            status: 'active',
            acknowledgedAt: currentTime.toISOString(),
            acknowledgedBy: currentUser,
            ackTime: timeString,
            ackBy: currentUser,
            lastUpdated: currentTime.toISOString()
        };
        
        // Update locally first
        const localData = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const patientIndex = localData.findIndex(p => p.id === patientId);
        
        if (patientIndex !== -1) {
            Object.assign(localData[patientIndex], updates);
            localStorage.setItem('allCheckins', JSON.stringify(localData));
            
            // Push to cloud immediately
            await this.pushToCloud(patientId, updates);
            
            // Broadcast to same-computer tabs
            if (this.broadcastChannel) {
                this.broadcastChannel.postMessage({
                    type: 'status_update',
                    patientId: patientId,
                    updates: updates
                });
            }
            
            // Refresh UI
            if (typeof window.loadCheckins === 'function') {
                window.loadCheckins();
            }
            
            return true;
        }
        
        return false;
    }

    /**
     * Enhanced checkout patient with immediate cloud sync
     */
    async checkoutPatient(patientId) {
        const currentUser = document.getElementById('currentUser')?.textContent || 'Front Desk';
        const currentTime = new Date();
        const timeString = currentTime.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            hour12: true 
        });
        
        const updates = {
            status: 'completed',
            completedAt: currentTime.toISOString(),
            outTime: timeString,
            outBy: currentUser,
            lastUpdated: currentTime.toISOString()
        };
        
        // Update locally first
        const localData = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const patientIndex = localData.findIndex(p => p.id === patientId);
        
        if (patientIndex !== -1) {
            Object.assign(localData[patientIndex], updates);
            localStorage.setItem('allCheckins', JSON.stringify(localData));
            
            // Push to cloud immediately
            await this.pushToCloud(patientId, updates);
            
            // Broadcast to same-computer tabs
            if (this.broadcastChannel) {
                this.broadcastChannel.postMessage({
                    type: 'status_update',
                    patientId: patientId,
                    updates: updates
                });
            }
            
            // Refresh UI
            if (typeof window.loadCheckins === 'function') {
                window.loadCheckins();
            }
            
            return true;
        }
        
        return false;
    }

    /**
     * Stop the sync system
     */
    stop() {
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
            this.syncInterval = null;
        }
        
        if (this.broadcastChannel) {
            this.broadcastChannel.close();
            this.broadcastChannel = null;
        }
        
        this.isInitialized = false;
        console.log('🛑 Enhanced sync stopped');
    }
}

// Create global instance
window.enhancedFrontDeskSync = new EnhancedFrontDeskSync();

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EnhancedFrontDeskSync;
}