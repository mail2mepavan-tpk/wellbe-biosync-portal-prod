/**
 * Dropbox-Style Sync System for Be Well Patient Check-ins
 * 
 * Core Principles:
 * - Supabase is the single source of truth
 * - Local storage provides offline capability
 * - Automatic bidirectional sync
 * - Proper conflict resolution
 * - Works like Dropbox - simple and reliable
 */

class DropboxStyleSync {
    constructor() {
        this.supabase = null;
        this.location = null;
        this.syncInterval = null;
        this.isOnline = navigator.onLine;
        this.syncQueue = [];
        this.lastSyncTime = null;
        this.syncInProgress = false;
        
        // Listen for online/offline events
        window.addEventListener('online', () => this.handleOnline());
        window.addEventListener('offline', () => this.handleOffline());
        
        // Listen for storage events (cross-tab sync)
        window.addEventListener('storage', (e) => this.handleStorageChange(e));
    }

    /**
     * Initialize the sync system
     */
    async init(location) {
        console.log('🚀 Initializing Dropbox-style sync for:', location);
        
        // Initialize Supabase
        if (!window.BEWELL_CONFIG) {
            throw new Error('BEWELL_CONFIG not found');
        }
        
        this.supabase = window.supabase.createClient(
            window.BEWELL_CONFIG.SUPABASE_URL,
            window.BEWELL_CONFIG.SUPABASE_ANON_KEY
        );
        
        this.location = location;
        
        // Load sync queue from localStorage
        this.loadSyncQueue();
        
        // Perform initial sync
        await this.fullSync();
        
        // Set up real-time subscription
        this.setupRealtimeSync();
        
        // Start periodic sync (every 3 seconds)
        this.startPeriodicSync();
        
        console.log('✅ Dropbox-style sync initialized');
    }

    /**
     * Get all patients from local storage
     */
    getLocalPatients() {
        // Use location-specific key for compatibility with existing dashboard
        const locationKey = `patientCheckins_${this.location}`;
        const stored = localStorage.getItem(locationKey) || localStorage.getItem('patientCheckins') || '[]';
        try {
            return JSON.parse(stored);
        } catch (e) {
            console.error('Failed to parse local patients:', e);
            return [];
        }
    }

    /**
     * Save patients to local storage
     */
    saveLocalPatients(patients) {
        // Save to both location-specific and general keys for compatibility
        const locationKey = `patientCheckins_${this.location}`;
        localStorage.setItem(locationKey, JSON.stringify(patients));
        localStorage.setItem('patientCheckins', JSON.stringify(patients));
        localStorage.setItem('lastLocalUpdate', new Date().toISOString());
        
        // Also trigger storage event for cross-tab updates
        window.dispatchEvent(new StorageEvent('storage', {
            key: locationKey,
            newValue: JSON.stringify(patients),
            url: window.location.href
        }));
    }

    /**
     * Get all patients from Supabase for this location
     */
    async getCloudPatients() {
        try {
            const today = new Date().toISOString().split('T')[0];
            
            // First try with deleted_at filter
            let { data, error } = await this.supabase
                .from('patient_checkins')
                .select('*')
                .eq('location', this.location)
                .eq('date_in', today)
                .is('deleted_at', null)
                .order('created_at', { ascending: true });
            
            if (error && error.message && error.message.includes('deleted_at')) {
                // If deleted_at column doesn't exist, try without it
                console.log('deleted_at column not found, fetching without filter');
                const result = await this.supabase
                    .from('patient_checkins')
                    .select('*')
                    .eq('location', this.location)
                    .eq('date_in', today)
                    .order('created_at', { ascending: true });
                
                data = result.data;
                error = result.error;
            }
            
            if (error) throw error;
            
            return data || [];
        } catch (error) {
            console.error('Failed to fetch cloud patients:', error);
            return [];
        }
    }

    /**
     * Perform a full sync between local and cloud
     */
    async fullSync() {
        if (this.syncInProgress) return;
        
        this.syncInProgress = true;
        console.log('🔄 Starting full sync...');
        
        try {
            // Get data from both sources
            const localPatients = this.getLocalPatients();
            const cloudPatients = await this.getCloudPatients();
            
            // Create maps for efficient lookup
            const localMap = new Map(localPatients.map(p => [p.id, p]));
            const cloudMap = new Map(cloudPatients.map(p => [p.id, p]));
            
            // Track what needs to be synced
            const toUpload = [];
            const toUpdate = [];
            const toDownload = [];
            
            // Check local patients
            for (const localPatient of localPatients) {
                const cloudPatient = cloudMap.get(localPatient.id);
                
                if (!cloudPatient) {
                    // Local only - needs upload
                    toUpload.push(localPatient);
                } else {
                    // Exists in both - check which is newer
                    const localTime = new Date(localPatient.updated_at || localPatient.created_at);
                    const cloudTime = new Date(cloudPatient.updated_at || cloudPatient.created_at);
                    
                    if (localTime > cloudTime) {
                        toUpdate.push(localPatient);
                    }
                }
            }
            
            // Get list of locally deleted patients
            const deletedPatients = JSON.parse(localStorage.getItem('deletedPatients') || '[]');
            
            // Check cloud patients
            for (const cloudPatient of cloudPatients) {
                // Skip if locally deleted
                if (deletedPatients.includes(cloudPatient.id)) {
                    continue;
                }
                
                if (!localMap.has(cloudPatient.id)) {
                    // Cloud only - needs download
                    toDownload.push(cloudPatient);
                }
            }
            
            // Apply sync operations
            if (toUpload.length > 0) {
                await this.uploadPatients(toUpload);
            }
            
            if (toUpdate.length > 0) {
                await this.updatePatients(toUpdate);
            }
            
            if (toDownload.length > 0) {
                this.downloadPatients(toDownload);
            }
            
            // Update last sync time
            this.lastSyncTime = new Date().toISOString();
            localStorage.setItem('lastSyncTime', this.lastSyncTime);
            
            console.log('✅ Full sync completed:', {
                uploaded: toUpload.length,
                updated: toUpdate.length,
                downloaded: toDownload.length
            });
            
        } catch (error) {
            console.error('Full sync failed:', error);
        } finally {
            this.syncInProgress = false;
        }
    }

    /**
     * Upload new patients to cloud
     */
    async uploadPatients(patients) {
        const records = patients.map(p => this.convertToCloudFormat(p));
        
        const { error } = await this.supabase
            .from('patient_checkins')
            .insert(records);
        
        if (error) {
            console.error('Failed to upload patients:', error);
            // Add to sync queue for retry
            this.addToSyncQueue('insert', patients);
        }
    }

    /**
     * Update existing patients in cloud
     */
    async updatePatients(patients) {
        for (const patient of patients) {
            const cloudData = this.convertToCloudFormat(patient);
            
            const { error } = await this.supabase
                .from('patient_checkins')
                .update(cloudData)
                .eq('id', patient.id);
            
            if (error) {
                console.error('Failed to update patient:', error);
                this.addToSyncQueue('update', patient);
            }
        }
    }

    /**
     * Download patients to local storage
     */
    downloadPatients(cloudPatients) {
        const localPatients = this.getLocalPatients();
        const localMap = new Map(localPatients.map(p => [p.id, p]));
        
        // Get list of locally deleted patients
        const deletedPatients = JSON.parse(localStorage.getItem('deletedPatients') || '[]');
        
        // Add or update downloaded patients
        for (const cloudPatient of cloudPatients) {
            // Skip if patient was locally deleted
            if (deletedPatients.includes(cloudPatient.id)) {
                console.log('Skipping deleted patient from cloud:', cloudPatient.id);
                continue;
            }
            
            const localFormat = this.convertToLocalFormat(cloudPatient);
            localMap.set(cloudPatient.id, localFormat);
        }
        
        // Save updated list
        const updatedPatients = Array.from(localMap.values());
        this.saveLocalPatients(updatedPatients);
        
        // Trigger UI update
        window.dispatchEvent(new Event('patientsUpdated'));
    }

    /**
     * Convert local format to cloud format
     */
    convertToCloudFormat(localPatient) {
        return {
            id: localPatient.id,
            patient_name: localPatient.name || localPatient.patient_name,
            phone: localPatient.phone,
            first_visit: localPatient.firstVisit || localPatient.first_visit || 'NO',
            date_in: localPatient.dateIn || localPatient.date_in,
            time_in: localPatient.timeIn || localPatient.time_in,
            status: localPatient.status || 'waiting',
            service: localPatient.reason || localPatient.service || '',
            service2: localPatient.subReason || localPatient.service2 || '',
            sub_service: localPatient.subReason || localPatient.sub_service || '',
            subReason: localPatient.subReason || '',
            reason: localPatient.reason || localPatient.service || '',
            services: localPatient.services || [],
            location: this.location,
            created_at: localPatient.created_at || new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
    }

    /**
     * Convert cloud format to local format
     */
    convertToLocalFormat(cloudPatient) {
        return {
            id: cloudPatient.id,
            name: cloudPatient.name || cloudPatient.patient_name,
            patient_name: cloudPatient.patient_name || cloudPatient.name,
            phone: cloudPatient.phone,
            firstVisit: cloudPatient.first_visit,
            dateIn: cloudPatient.date_in,
            timeIn: cloudPatient.time_in,
            status: cloudPatient.status,
            reason: cloudPatient.reason || cloudPatient.service || '',
            subReason: cloudPatient.subReason || cloudPatient.service2 || cloudPatient.sub_service || '',
            service: cloudPatient.service || cloudPatient.reason || '',
            service2: cloudPatient.service2 || cloudPatient.subReason || '',
            sub_service: cloudPatient.sub_service || cloudPatient.service2 || '',
            services: cloudPatient.services,
            location: cloudPatient.location,
            created_at: cloudPatient.created_at,
            updated_at: cloudPatient.updated_at
        };
    }

    /**
     * Set up real-time sync with Supabase
     */
    setupRealtimeSync() {
        const today = new Date().toISOString().split('T')[0];
        
        // Subscribe to changes
        this.subscription = this.supabase
            .channel('patient-changes')
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'patient_checkins',
                filter: `location=eq.${this.location},date_in=eq.${today}`
            }, (payload) => this.handleRealtimeChange(payload))
            .subscribe();
        
        console.log('📡 Real-time sync enabled');
    }

    /**
     * Handle real-time changes from Supabase
     */
    handleRealtimeChange(payload) {
        console.log('📨 Real-time change:', payload.eventType);
        
        const localPatients = this.getLocalPatients();
        const localMap = new Map(localPatients.map(p => [p.id, p]));
        
        switch (payload.eventType) {
            case 'INSERT':
                // Add new patient
                const newPatient = this.convertToLocalFormat(payload.new);
                localMap.set(newPatient.id, newPatient);
                break;
                
            case 'UPDATE':
                // Update existing patient
                const updatedPatient = this.convertToLocalFormat(payload.new);
                localMap.set(updatedPatient.id, updatedPatient);
                break;
                
            case 'DELETE':
                // Remove patient
                localMap.delete(payload.old.id);
                break;
        }
        
        // Save and notify
        const updatedPatients = Array.from(localMap.values());
        this.saveLocalPatients(updatedPatients);
        window.dispatchEvent(new Event('patientsUpdated'));
    }

    /**
     * Start periodic sync
     */
    startPeriodicSync() {
        // Clear any existing interval
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
        }
        
        // Sync every 10 seconds (less aggressive)
        this.syncInterval = setInterval(() => {
            if (this.isOnline && !this.syncInProgress) {
                this.fullSync();
            }
        }, 10000);
    }

    /**
     * Stop periodic sync
     */
    stopPeriodicSync() {
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
            this.syncInterval = null;
        }
    }

    /**
     * Handle going online
     */
    async handleOnline() {
        console.log('🌐 Back online - syncing...');
        this.isOnline = true;
        
        // Process sync queue
        await this.processSyncQueue();
        
        // Perform full sync
        await this.fullSync();
    }

    /**
     * Handle going offline
     */
    handleOffline() {
        console.log('📴 Gone offline - using local storage');
        this.isOnline = false;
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
        
        // Save queue to localStorage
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
     * Process sync queue
     */
    async processSyncQueue() {
        if (this.syncQueue.length === 0) return;
        
        console.log('📤 Processing sync queue:', this.syncQueue.length, 'items');
        
        const processed = [];
        
        for (const item of this.syncQueue) {
            try {
                switch (item.operation) {
                    case 'insert':
                        await this.uploadPatients(Array.isArray(item.data) ? item.data : [item.data]);
                        processed.push(item);
                        break;
                        
                    case 'update':
                        await this.updatePatients(Array.isArray(item.data) ? item.data : [item.data]);
                        processed.push(item);
                        break;
                        
                    case 'delete':
                        await this.deleteFromCloud(item.data);
                        processed.push(item);
                        break;
                }
            } catch (error) {
                console.error('Failed to process queue item:', error);
            }
        }
        
        // Remove processed items
        this.syncQueue = this.syncQueue.filter(item => !processed.includes(item));
        localStorage.setItem('syncQueue', JSON.stringify(this.syncQueue));
    }

    /**
     * Handle cross-tab storage changes
     */
    handleStorageChange(event) {
        if (event.key === 'patientCheckins') {
            // Another tab updated patients - refresh UI
            window.dispatchEvent(new Event('patientsUpdated'));
        }
    }

    /**
     * Add a new patient
     */
    async addPatient(patientData) {
        // Generate ID if not provided
        if (!patientData.id) {
            patientData.id = Date.now().toString();
        }
        
        // Add to local storage immediately
        const localPatients = this.getLocalPatients();
        localPatients.push(patientData);
        this.saveLocalPatients(localPatients);
        
        // Trigger UI update
        window.dispatchEvent(new Event('patientsUpdated'));
        
        // Sync to cloud
        if (this.isOnline) {
            await this.uploadPatients([patientData]);
        } else {
            this.addToSyncQueue('insert', patientData);
        }
        
        return patientData.id;
    }

    /**
     * Update a patient
     */
    async updatePatient(patientId, updates) {
        // Update local storage immediately
        const localPatients = this.getLocalPatients();
        const index = localPatients.findIndex(p => p.id === patientId);
        
        if (index !== -1) {
            localPatients[index] = {
                ...localPatients[index],
                ...updates,
                updated_at: new Date().toISOString()
            };
            
            this.saveLocalPatients(localPatients);
            window.dispatchEvent(new Event('patientsUpdated'));
            
            // Sync to cloud
            if (this.isOnline) {
                await this.updatePatients([localPatients[index]]);
            } else {
                this.addToSyncQueue('update', localPatients[index]);
            }
        }
    }

    /**
     * Delete a patient (with confirmation)
     */
    async deletePatient(patientId) {
        // Find patient for confirmation
        const localPatients = this.getLocalPatients();
        const patient = localPatients.find(p => p.id === patientId);
        
        if (!patient) {
            console.log('Patient already deleted:', patientId);
            
            // Force UI refresh since patient is already gone
            if (typeof window.loadDashboardData === 'function') {
                window.loadDashboardData();
            }
            if (typeof window.refreshPatientList === 'function') {
                window.refreshPatientList();
            }
            
            return;
        }
        
        // Show confirmation dialog
        const confirmed = confirm(`Are you sure you want to delete ${patient.name}?`);
        
        if (!confirmed) {
            return;
        }
        
        // Remove from local storage
        const filtered = localPatients.filter(p => p.id !== patientId);
        this.saveLocalPatients(filtered);
        
        // Track locally deleted patients to prevent re-sync
        const deletedPatients = JSON.parse(localStorage.getItem('deletedPatients') || '[]');
        if (!deletedPatients.includes(patientId)) {
            deletedPatients.push(patientId);
            localStorage.setItem('deletedPatients', JSON.stringify(deletedPatients));
        }
        
        // Trigger multiple update methods for compatibility
        window.dispatchEvent(new Event('patientsUpdated'));
        window.dispatchEvent(new Event('checkinDeleted'));
        
        // Force complete dashboard refresh and UI rebuild
        console.log('Forcing complete dashboard refresh after delete');
        
        // Try all possible refresh methods
        if (typeof window.loadDashboardData === 'function') {
            console.log('Calling loadDashboardData');
            window.loadDashboardData();
        }
        if (typeof window.refreshPatientList === 'function') {
            console.log('Calling refreshPatientList');
            window.refreshPatientList();
        }
        if (typeof window.updateDashboard === 'function') {
            console.log('Calling updateDashboard');
            window.updateDashboard();
        }
        
        // Force rebuild the patient rows to clear stale onclick handlers
        setTimeout(() => {
            if (typeof window.loadCheckins === 'function') {
                console.log('Calling loadCheckins to rebuild UI');
                window.loadCheckins();
            }
            if (typeof window.processCheckins === 'function') {
                console.log('Calling processCheckins to rebuild UI');
                window.processCheckins();
            }
        }, 100);
        
        // Delete from cloud
        if (this.isOnline) {
            await this.deleteFromCloud(patientId);
        } else {
            this.addToSyncQueue('delete', patientId);
        }
        
        alert(`${patient.name} has been removed.`);
    }

    /**
     * Delete from cloud (try soft delete, fallback to hard delete)
     */
    async deleteFromCloud(patientId) {
        try {
            // First try soft delete
            const { error: softError } = await this.supabase
                .from('patient_checkins')
                .update({ 
                    deleted_at: new Date().toISOString()
                })
                .eq('id', patientId);
            
            if (!softError) {
                console.log('✅ Soft deleted from cloud:', patientId);
                return true;
            }
            
            // If soft delete fails (missing column), try hard delete
            console.log('Soft delete failed, trying hard delete for:', patientId);
            const { error: hardError } = await this.supabase
                .from('patient_checkins')
                .delete()
                .eq('id', patientId);
            
            if (!hardError) {
                console.log('✅ Hard deleted from cloud:', patientId);
                return true;
            }
            
            console.error('Both soft and hard delete failed:', hardError);
            return false;
            
        } catch (error) {
            console.error('Cloud delete error:', error);
            return false;
        }
    }

    /**
     * Clean up resources
     */
    destroy() {
        this.stopPeriodicSync();
        
        if (this.subscription) {
            this.subscription.unsubscribe();
        }
        
        window.removeEventListener('online', () => this.handleOnline());
        window.removeEventListener('offline', () => this.handleOffline());
        window.removeEventListener('storage', (e) => this.handleStorageChange(e));
    }
}

// Create and export global instance
window.dropboxSync = new DropboxStyleSync();