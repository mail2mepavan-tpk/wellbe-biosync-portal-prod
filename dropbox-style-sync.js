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
        
        // Check if cloud sync is manually disabled
        if (localStorage.getItem('DISABLE_CLOUD_SYNC') === 'true') {
            console.log('⚠️ Cloud sync is manually disabled');
        }
        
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
        // Use allCheckins as the primary source
        const allCheckins = localStorage.getItem('allCheckins') || '[]';
        try {
            const parsed = JSON.parse(allCheckins);
            // Filter by location and today's date
            const today = new Date().toISOString().split('T')[0];
            return parsed.filter(c => {
                const checkinDate = c.dateIn || c.date_in;
                const checkinLocation = c.location;
                return checkinDate === today && checkinLocation === this.location;
            });
        } catch (e) {
            console.error('Failed to parse local patients:', e);
            return [];
        }
    }

    /**
     * Save patients to local storage
     */
    saveLocalPatients(patients) {
        // Update allCheckins with the new data
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const today = new Date().toISOString().split('T')[0];
        
        // Remove today's entries for this location
        const otherCheckins = allCheckins.filter(c => {
            const checkinDate = c.dateIn || c.date_in;
            return !(checkinDate === today && c.location === this.location);
        });
        
        // Add the updated patients
        const updatedCheckins = [...otherCheckins, ...patients];
        
        try {
            localStorage.setItem('allCheckins', JSON.stringify(updatedCheckins));
        } catch (e) {
            if (e.name === 'QuotaExceededError') {
                console.warn('Storage full, running aggressive cleanup...');
                // Run aggressive cleanup
                if (typeof aggressiveStorageCleanup === 'function') {
                    aggressiveStorageCleanup();
                }
                // Try again with just today's data
                const todayOnly = updatedCheckins.filter(c => {
                    const checkinDate = c.dateIn || c.date_in;
                    return checkinDate === today;
                });
                localStorage.setItem('allCheckins', JSON.stringify(todayOnly));
            }
        }
        
        // Skip legacy keys if quota issues
        try {
            const locationKey = `patientCheckins_${this.location}`;
            localStorage.setItem(locationKey, JSON.stringify(patients));
            localStorage.setItem('patientCheckins', JSON.stringify(patients));
            localStorage.setItem('lastLocalUpdate', new Date().toISOString());
        } catch (e) {
            // Ignore legacy key errors
            console.warn('Could not update legacy keys:', e.message);
        }
        
        // Trigger storage event for cross-tab updates
        window.dispatchEvent(new StorageEvent('storage', {
            key: 'allCheckins',
            newValue: JSON.stringify(updatedCheckins),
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
        // Check if sync is disabled
        if (localStorage.getItem('DISABLE_CLOUD_SYNC') === 'true' || 
            localStorage.getItem('FORCE_LOCAL_MODE') === 'true') {
            console.log('⚠️ Cloud sync is disabled - working in local mode only');
            return { uploaded: 0, updated: 0, downloaded: 0 };
        }
        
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
            name: localPatient.name,
            phone: localPatient.phone,
            first_visit: localPatient.firstVisit || localPatient.first_visit || 'NO',
            date_in: localPatient.dateIn || localPatient.date_in,
            time_in: localPatient.timeIn || localPatient.time_in,
            status: localPatient.status || 'waiting',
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
            name: cloudPatient.name,
            phone: cloudPatient.phone,
            firstVisit: cloudPatient.first_visit,
            dateIn: cloudPatient.date_in,
            timeIn: cloudPatient.time_in,
            status: cloudPatient.status,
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
        
        // Sync every 3 seconds
        this.syncInterval = setInterval(() => {
            if (this.isOnline && !this.syncInProgress) {
                this.fullSync();
            }
        }, 3000);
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
        try {
            this.syncQueue.push({
                operation,
                data,
                timestamp: new Date().toISOString()
            });
            
            // Limit queue size to prevent quota issues
            if (this.syncQueue.length > 50) {
                this.syncQueue = this.syncQueue.slice(-50);
            }
            
            // Save queue to localStorage
            localStorage.setItem('syncQueue', JSON.stringify(this.syncQueue));
        } catch (e) {
            if (e.name === 'QuotaExceededError') {
                console.warn('Sync queue full, clearing old items...');
                this.syncQueue = this.syncQueue.slice(-10);
                try {
                    localStorage.setItem('syncQueue', JSON.stringify(this.syncQueue));
                } catch (e2) {
                    // If still failing, clear the queue entirely
                    this.syncQueue = [];
                    localStorage.removeItem('syncQueue');
                }
            }
        }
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
            console.error('Patient not found:', patientId);
            return;
        }
        
        // Show confirmation dialog
        const confirmed = confirm(`Are you sure you want to delete ${patient.name}?`);
        
        if (!confirmed) {
            return;
        }
        
        // Remove from local storage - need to update allCheckins directly
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const filteredAll = allCheckins.filter(p => String(p.id) !== String(patientId));
        localStorage.setItem('allCheckins', JSON.stringify(filteredAll));
        
        // Also update the filtered list for this location/date
        const filtered = localPatients.filter(p => p.id !== patientId);
        this.saveLocalPatients(filtered);
        
        // Track locally deleted patients to prevent re-sync
        const deletedToday = JSON.parse(localStorage.getItem('deletedToday') || '[]');
        deletedToday.push({
            id: String(patientId),
            name: patient.name || patient.patient_name,
            deletedAt: new Date().toISOString(),
            deletedBy: document.getElementById('currentUser')?.textContent || 'Unknown'
        });
        localStorage.setItem('deletedToday', JSON.stringify(deletedToday));
        
        // Trigger multiple update methods for compatibility
        window.dispatchEvent(new Event('patientsUpdated'));
        window.dispatchEvent(new Event('checkinDeleted'));
        
        // Force dashboard refresh if function exists
        if (typeof window.loadCheckins === 'function') {
            console.log('Calling loadCheckins after delete');
            window.loadCheckins();
        }
        if (typeof window.loadDashboardData === 'function') {
            console.log('Calling loadDashboardData after delete');
            window.loadDashboardData();
        }
        if (typeof window.refreshPatientList === 'function') {
            console.log('Calling refreshPatientList after delete');
            window.refreshPatientList();
        }
        if (typeof window.updateDashboard === 'function') {
            console.log('Calling updateDashboard after delete');
            window.updateDashboard();
        }
        
        // Delete from cloud
        if (this.isOnline) {
            await this.deleteFromCloud(patientId);
        } else {
            this.addToSyncQueue('delete', patientId);
        }
        
        alert(`${patient.name} has been removed.`);
    }

    /**
     * Delete from cloud (soft delete)
     */
    async deleteFromCloud(patientId) {
        try {
            const { error } = await this.supabase
                .from('patient_checkins')
                .update({ 
                    deleted_at: new Date().toISOString()
                })
                .eq('id', patientId);
            
            if (error) {
                console.error('Failed to delete from cloud:', error);
                // Don't throw - deletion worked locally, just log the cloud error
                return false;
            }
            
            console.log('✅ Deleted from cloud:', patientId);
            return true;
        } catch (error) {
            console.error('Cloud delete error:', error);
            // Don't throw - deletion worked locally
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