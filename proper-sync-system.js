/**
 * Proper Two-Way Sync System with Sticky Deletions
 * 
 * Key principles:
 * 1. Deletions are absolute - once deleted anywhere, deleted everywhere
 * 2. Local changes push to cloud immediately (or queued if offline)
 * 3. Cloud changes pull to local, but respect local deletions
 * 4. Sync every 5 minutes for robustness
 */

class ProperSyncSystem {
    constructor() {
        this.supabase = null;
        this.location = null;
        this.syncInterval = null;
        this.isInitialized = false;
        this.isSyncing = false;
        this.SYNC_INTERVAL = 5 * 60 * 1000; // 5 minutes
        
        // Track sync state
        this.syncQueue = [];
        this.lastSyncTime = null;
    }

    async init(location) {
        console.log('🚀 Initializing proper sync system for:', location);
        
        // Initialize Supabase
        this.supabase = window.supabase.createClient(
            window.BEWELL_CONFIG.SUPABASE_URL,
            window.BEWELL_CONFIG.SUPABASE_ANON_KEY
        );
        
        this.location = location;
        
        // Load sync queue from localStorage
        this.loadSyncQueue();
        
        // Do initial sync
        await this.sync();
        
        // Set up 5-minute interval
        this.syncInterval = setInterval(() => {
            this.sync();
        }, this.SYNC_INTERVAL);
        
        this.isInitialized = true;
        console.log('✅ Proper sync system initialized');
    }

    /**
     * Main sync function - handles both push and pull
     */
    async sync() {
        if (this.isSyncing) return;
        
        console.log('🔄 Starting sync...');
        this.isSyncing = true;
        
        try {
            // Step 1: Push local changes to cloud
            await this.pushLocalChanges();
            
            // Step 2: Pull cloud changes to local (respecting deletions)
            await this.pullCloudChanges();
            
            // Step 3: Process any queued operations
            await this.processSyncQueue();
            
            this.lastSyncTime = new Date().toISOString();
            localStorage.setItem('lastSyncTime', this.lastSyncTime);
            
            console.log('✅ Sync complete');
            
        } catch (error) {
            console.error('Sync error:', error);
        } finally {
            this.isSyncing = false;
        }
    }

    /**
     * Push all local changes to cloud
     */
    async pushLocalChanges() {
        console.log('⬆️ Pushing local changes...');
        
        const today = new Date().toISOString().split('T')[0];
        const localPatients = this.getLocalPatients();
        
        // Get deleted patients list
        const deletedPatients = this.getDeletedPatients();
        
        // First, handle deletions in cloud
        if (deletedPatients.length > 0) {
            console.log(`🗑️ Deleting ${deletedPatients.length} patients from cloud`);
            
            for (const patientId of deletedPatients) {
                try {
                    // Try soft delete first
                    const { error: softDeleteError } = await this.supabase
                        .from('patient_checkins')
                        .update({ 
                            is_deleted: true,
                            deleted_at: new Date().toISOString()
                        })
                        .eq('id', patientId);
                    
                    if (softDeleteError && softDeleteError.message.includes('is_deleted')) {
                        // If soft delete fails (column doesn't exist), hard delete
                        const { error: hardDeleteError } = await this.supabase
                            .from('patient_checkins')
                            .delete()
                            .eq('id', patientId);
                        
                        if (!hardDeleteError) {
                            console.log(`✅ Hard deleted ${patientId} from cloud`);
                        }
                    } else if (!softDeleteError) {
                        console.log(`✅ Soft deleted ${patientId} from cloud`);
                    }
                } catch (error) {
                    console.error(`Failed to delete ${patientId}:`, error);
                }
            }
        }
        
        // Then, handle new/updated patients
        for (const patient of localPatients) {
            // Skip if in deleted list
            if (deletedPatients.includes(patient.id)) continue;
            
            const cloudData = this.convertToCloud(patient);
            
            try {
                // Check if exists in cloud
                const { data: existing } = await this.supabase
                    .from('patient_checkins')
                    .select('updated_at')
                    .eq('id', patient.id)
                    .single();
                
                if (existing) {
                    // Update if local is newer
                    const localTime = new Date(patient.updated_at || patient.timestamp);
                    const cloudTime = new Date(existing.updated_at);
                    
                    if (localTime > cloudTime) {
                        const { error } = await this.supabase
                            .from('patient_checkins')
                            .update(cloudData)
                            .eq('id', patient.id);
                        
                        if (!error) {
                            console.log(`✅ Updated ${patient.name} in cloud`);
                        }
                    }
                } else {
                    // Insert new patient
                    const { error } = await this.supabase
                        .from('patient_checkins')
                        .insert(cloudData);
                    
                    if (!error) {
                        console.log(`✅ Added ${patient.name} to cloud`);
                    }
                }
            } catch (error) {
                console.error(`Failed to sync ${patient.name}:`, error);
                this.addToSyncQueue('push', patient);
            }
        }
    }

    /**
     * Pull cloud changes to local (respecting deletions)
     */
    async pullCloudChanges() {
        console.log('⬇️ Pulling cloud changes...');
        
        const today = new Date().toISOString().split('T')[0];
        
        try {
            // First try with is_deleted filter
            let query = this.supabase
                .from('patient_checkins')
                .select('*')
                .eq('location', this.location)
                .eq('date_in', today);
            
            // Try to filter out soft-deleted records
            let { data: cloudData, error } = await query.or('is_deleted.is.null,is_deleted.eq.false');
            
            if (error && error.message.includes('is_deleted')) {
                // If is_deleted column doesn't exist, get all
                const result = await this.supabase
                    .from('patient_checkins')
                    .select('*')
                    .eq('location', this.location)
                    .eq('date_in', today);
                
                cloudData = result.data;
                error = result.error;
            }
            
            if (error) {
                console.error('Failed to fetch cloud data:', error);
                return;
            }
            
            // Get local state
            const localPatients = this.getLocalPatients();
            const deletedPatients = this.getDeletedPatients();
            const localMap = new Map(localPatients.map(p => [p.id, p]));
            
            // Filter cloud data - remove any locally deleted patients
            const validCloudData = (cloudData || []).filter(patient => {
                // Skip if locally deleted
                if (deletedPatients.includes(patient.id)) {
                    console.log(`⚠️ Skipping deleted patient ${patient.name} from cloud`);
                    return false;
                }
                // Skip if marked as deleted in cloud
                if (patient.is_deleted) {
                    console.log(`⚠️ Skipping cloud-deleted patient ${patient.name}`);
                    return false;
                }
                return true;
            });
            
            // Build new local dataset
            const newLocalPatients = [];
            const processedIds = new Set();
            
            // Add/update from cloud
            for (const cloudPatient of validCloudData) {
                processedIds.add(cloudPatient.id);
                const localPatient = localMap.get(cloudPatient.id);
                
                if (!localPatient) {
                    // New from cloud
                    newLocalPatients.push(this.convertToLocal(cloudPatient));
                    console.log(`📥 Added ${cloudPatient.name} from cloud`);
                } else {
                    // Compare timestamps
                    const localTime = new Date(localPatient.updated_at || localPatient.timestamp);
                    const cloudTime = new Date(cloudPatient.updated_at);
                    
                    if (cloudTime > localTime) {
                        // Cloud is newer
                        newLocalPatients.push(this.convertToLocal(cloudPatient));
                        console.log(`📥 Updated ${cloudPatient.name} from cloud`);
                    } else {
                        // Keep local version
                        newLocalPatients.push(localPatient);
                    }
                }
            }
            
            // Keep local-only patients (not yet synced)
            for (const [id, localPatient] of localMap) {
                if (!processedIds.has(id) && !deletedPatients.includes(id)) {
                    newLocalPatients.push(localPatient);
                    console.log(`📋 Keeping local-only patient ${localPatient.name}`);
                }
            }
            
            // Save updated dataset
            this.saveLocalPatients(newLocalPatients);
            
            // Refresh UI if needed
            if (window.loadCheckins) {
                window.loadCheckins();
            }
            
        } catch (error) {
            console.error('Pull failed:', error);
        }
    }

    /**
     * Get local patients for current location and date
     */
    getLocalPatients() {
        const key = `checkins_${this.location}_${new Date().toISOString().split('T')[0]}`;
        const allCheckinsKey = 'allCheckins';
        
        // Try location-specific key first
        let patients = JSON.parse(localStorage.getItem(key) || '[]');
        
        // If empty, check allCheckins and filter
        if (patients.length === 0) {
            const allPatients = JSON.parse(localStorage.getItem(allCheckinsKey) || '[]');
            const today = new Date().toISOString().split('T')[0];
            patients = allPatients.filter(p => 
                p.location === this.location && 
                (p.dateIn === today || p.date_in === today)
            );
        }
        
        return patients;
    }

    /**
     * Save patients to local storage
     */
    saveLocalPatients(patients) {
        const key = `checkins_${this.location}_${new Date().toISOString().split('T')[0]}`;
        localStorage.setItem(key, JSON.stringify(patients));
        
        // Also update allCheckins for compatibility
        const allCheckinsKey = 'allCheckins';
        const allPatients = JSON.parse(localStorage.getItem(allCheckinsKey) || '[]');
        const today = new Date().toISOString().split('T')[0];
        
        // Remove today's patients for this location
        const otherPatients = allPatients.filter(p => 
            !(p.location === this.location && (p.dateIn === today || p.date_in === today))
        );
        
        // Add updated patients
        const updatedAll = [...otherPatients, ...patients];
        localStorage.setItem(allCheckinsKey, JSON.stringify(updatedAll));
    }

    /**
     * Get list of deleted patient IDs
     */
    getDeletedPatients() {
        const deletedPatients = JSON.parse(localStorage.getItem('deletedPatients') || '[]');
        const deletedToday = JSON.parse(localStorage.getItem('deletedToday') || '[]');
        
        // Combine and deduplicate
        const allDeleted = [...new Set([...deletedPatients, ...deletedToday])];
        return allDeleted.map(id => String(id)); // Ensure all IDs are strings
    }

    /**
     * Delete a patient (sticky deletion)
     */
    async deletePatient(patientId) {
        console.log('🗑️ Deleting patient:', patientId);
        
        // 1. Remove from local storage immediately
        const patients = this.getLocalPatients();
        const filtered = patients.filter(p => p.id !== patientId);
        this.saveLocalPatients(filtered);
        
        // 2. Add to deleted lists (both for redundancy)
        const deletedPatients = JSON.parse(localStorage.getItem('deletedPatients') || '[]');
        if (!deletedPatients.includes(patientId)) {
            deletedPatients.push(patientId);
            localStorage.setItem('deletedPatients', JSON.stringify(deletedPatients));
        }
        
        const deletedToday = JSON.parse(localStorage.getItem('deletedToday') || '[]');
        if (!deletedToday.includes(patientId)) {
            deletedToday.push(patientId);
            localStorage.setItem('deletedToday', JSON.stringify(deletedToday));
        }
        
        // 3. Delete from cloud immediately (don't wait for sync)
        try {
            // Try soft delete first
            const { error: softError } = await this.supabase
                .from('patient_checkins')
                .update({ 
                    is_deleted: true,
                    deleted_at: new Date().toISOString()
                })
                .eq('id', patientId);
            
            if (softError && softError.message.includes('is_deleted')) {
                // Fall back to hard delete
                const { error: hardError } = await this.supabase
                    .from('patient_checkins')
                    .delete()
                    .eq('id', patientId);
                
                if (!hardError) {
                    console.log('✅ Hard deleted from cloud');
                }
            } else if (!softError) {
                console.log('✅ Soft deleted from cloud');
            }
        } catch (error) {
            console.error('Failed to delete from cloud:', error);
            // Add to sync queue for retry
            this.addToSyncQueue('delete', patientId);
        }
        
        // 4. Refresh UI
        if (window.loadCheckins) {
            window.loadCheckins();
        }
    }

    /**
     * Convert local format to cloud format
     */
    convertToCloud(localPatient) {
        return {
            id: localPatient.id,
            name: localPatient.name,
            phone: localPatient.phone || '',
            first_visit: localPatient.firstVisit || 'NO',
            date_in: localPatient.dateIn || localPatient.date_in,
            time_in: localPatient.timeIn || localPatient.time_in,
            status: localPatient.status || 'waiting',
            location: this.location,
            reason: localPatient.reason || '',
            sub_reason: localPatient.subReason || '',
            comment: localPatient.comment || '',
            services: localPatient.services || [],
            created_at: localPatient.created_at || new Date().toISOString(),
            updated_at: new Date().toISOString(),
            is_deleted: false
        };
    }

    /**
     * Convert cloud format to local format
     */
    convertToLocal(cloudPatient) {
        return {
            id: cloudPatient.id,
            name: cloudPatient.name,
            phone: cloudPatient.phone,
            firstVisit: cloudPatient.first_visit,
            dateIn: cloudPatient.date_in,
            timeIn: cloudPatient.time_in,
            status: cloudPatient.status,
            location: cloudPatient.location,
            reason: cloudPatient.reason,
            subReason: cloudPatient.sub_reason,
            comment: cloudPatient.comment,
            services: cloudPatient.services,
            created_at: cloudPatient.created_at,
            updated_at: cloudPatient.updated_at,
            timestamp: cloudPatient.created_at
        };
    }

    /**
     * Add operation to sync queue
     */
    addToSyncQueue(operation, data) {
        this.syncQueue.push({
            operation,
            data,
            timestamp: new Date().toISOString()
        });
        localStorage.setItem('syncQueue', JSON.stringify(this.syncQueue));
    }

    /**
     * Load sync queue from localStorage
     */
    loadSyncQueue() {
        const stored = localStorage.getItem('syncQueue');
        if (stored) {
            try {
                this.syncQueue = JSON.parse(stored);
            } catch (e) {
                this.syncQueue = [];
            }
        }
    }

    /**
     * Process queued sync operations
     */
    async processSyncQueue() {
        if (this.syncQueue.length === 0) return;
        
        console.log(`📤 Processing ${this.syncQueue.length} queued operations`);
        
        const processed = [];
        
        for (const item of this.syncQueue) {
            try {
                switch (item.operation) {
                    case 'push':
                        // Re-attempt push
                        const { error } = await this.supabase
                            .from('patient_checkins')
                            .upsert(this.convertToCloud(item.data));
                        
                        if (!error) {
                            processed.push(item);
                        }
                        break;
                        
                    case 'delete':
                        // Re-attempt delete
                        const { error: deleteError } = await this.supabase
                            .from('patient_checkins')
                            .delete()
                            .eq('id', item.data);
                        
                        if (!deleteError) {
                            processed.push(item);
                        }
                        break;
                }
            } catch (error) {
                console.error('Queue processing error:', error);
            }
        }
        
        // Remove processed items
        this.syncQueue = this.syncQueue.filter(item => !processed.includes(item));
        localStorage.setItem('syncQueue', JSON.stringify(this.syncQueue));
    }

    /**
     * Force immediate sync
     */
    async forceSync() {
        console.log('⚡ Forcing immediate sync...');
        await this.sync();
    }

    /**
     * Clean up and stop sync
     */
    destroy() {
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
            this.syncInterval = null;
        }
        this.isInitialized = false;
        console.log('🛑 Sync system stopped');
    }
}

// Create global instance
window.properSync = new ProperSyncSystem();