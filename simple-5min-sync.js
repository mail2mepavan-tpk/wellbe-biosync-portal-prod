/**
 * Simple 5-Minute Sync System
 * Local storage syncs to Supabase every 5 minutes
 * Each computer maintains its own local data
 */

class Simple5MinSync {
    constructor() {
        this.supabase = null;
        this.location = null;
        this.syncInterval = null;
        this.isInitialized = false;
        this.SYNC_INTERVAL = 5 * 60 * 1000; // 5 minutes
    }

    async init(location) {
        console.log('🚀 Initializing 5-minute sync for:', location);
        
        // Initialize Supabase
        this.supabase = window.supabase.createClient(
            window.BEWELL_CONFIG.SUPABASE_URL,
            window.BEWELL_CONFIG.SUPABASE_ANON_KEY
        );
        
        this.location = location;
        
        // Do initial sync
        await this.sync();
        
        // Set up 5-minute interval
        this.syncInterval = setInterval(() => {
            this.sync();
        }, this.SYNC_INTERVAL);
        
        this.isInitialized = true;
        console.log('✅ 5-minute sync initialized');
    }

    async sync() {
        console.log('🔄 Starting 5-minute sync...');
        
        try {
            const today = new Date().toISOString().split('T')[0];
            
            // Get local data
            const localPatients = this.getLocalPatients();
            
            // Get cloud data for today
            const { data: cloudData, error } = await this.supabase
                .from('patient_checkins')
                .select('*')
                .eq('location', this.location)
                .eq('date_in', today);
            
            if (error) {
                console.error('Cloud fetch error:', error);
                return;
            }
            
            // Get deleted list
            const deletedPatients = JSON.parse(localStorage.getItem('deletedPatients') || '[]');
            const deletedIds = new Set(deletedPatients);
            
            // Filter out deleted patients from cloud data
            const validCloudData = (cloudData || []).filter(p => !deletedIds.has(p.id));
            
            // Create maps for comparison
            const localMap = new Map(localPatients.map(p => [p.id, p]));
            const cloudMap = new Map(validCloudData.map(p => [p.id, p]));
            
            // Find what needs to be synced
            const toUpload = [];
            const toUpdate = [];
            const toDownload = [];
            
            // Check local patients
            for (const [id, localPatient] of localMap) {
                // Skip if deleted
                if (deletedIds.has(id)) continue;
                
                const cloudPatient = cloudMap.get(id);
                
                if (!cloudPatient) {
                    // Only in local - upload it
                    toUpload.push(localPatient);
                } else {
                    // In both - check which is newer
                    const localTime = new Date(localPatient.updated_at || localPatient.timestamp);
                    const cloudTime = new Date(cloudPatient.updated_at);
                    
                    if (localTime > cloudTime) {
                        toUpdate.push(localPatient);
                    }
                }
            }
            
            // Check cloud patients
            for (const [id, cloudPatient] of cloudMap) {
                if (!localMap.has(id) && !deletedIds.has(id)) {
                    // Only in cloud - download it
                    toDownload.push(cloudPatient);
                }
            }
            
            // Upload new patients
            if (toUpload.length > 0) {
                const { error } = await this.supabase
                    .from('patient_checkins')
                    .insert(toUpload.map(p => this.convertToCloud(p)));
                
                if (!error) {
                    console.log(`✅ Uploaded ${toUpload.length} new patients`);
                }
            }
            
            // Update existing patients
            for (const patient of toUpdate) {
                const { error } = await this.supabase
                    .from('patient_checkins')
                    .update(this.convertToCloud(patient))
                    .eq('id', patient.id);
                
                if (!error) {
                    console.log(`✅ Updated patient: ${patient.name}`);
                }
            }
            
            // Download new patients
            if (toDownload.length > 0) {
                const updatedLocal = [...localPatients];
                for (const cloudPatient of toDownload) {
                    updatedLocal.push(this.convertToLocal(cloudPatient));
                }
                this.saveLocalPatients(updatedLocal);
                console.log(`✅ Downloaded ${toDownload.length} new patients`);
                
                // Refresh UI
                if (window.loadCheckins) {
                    window.loadCheckins();
                }
            }
            
            console.log('✅ 5-minute sync complete');
            
        } catch (error) {
            console.error('Sync error:', error);
        }
    }

    getLocalPatients() {
        const key = `checkins_${this.location}_${new Date().toISOString().split('T')[0]}`;
        return JSON.parse(localStorage.getItem(key) || '[]');
    }

    saveLocalPatients(patients) {
        const key = `checkins_${this.location}_${new Date().toISOString().split('T')[0]}`;
        localStorage.setItem(key, JSON.stringify(patients));
    }

    convertToCloud(localPatient) {
        return {
            id: localPatient.id,
            name: localPatient.name,
            phone: localPatient.phone,
            first_visit: localPatient.firstVisit,
            date_in: localPatient.dateIn,
            time_in: localPatient.timeIn,
            status: localPatient.status,
            location: this.location,
            created_at: localPatient.created_at || new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
    }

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
            created_at: cloudPatient.created_at,
            updated_at: cloudPatient.updated_at
        };
    }

    // Delete patient locally and mark for cloud deletion
    async deletePatient(patientId) {
        // Remove from local
        const patients = this.getLocalPatients();
        const filtered = patients.filter(p => p.id !== patientId);
        this.saveLocalPatients(filtered);
        
        // Add to deleted list
        const deletedPatients = JSON.parse(localStorage.getItem('deletedPatients') || '[]');
        if (!deletedPatients.includes(patientId)) {
            deletedPatients.push(patientId);
            localStorage.setItem('deletedPatients', JSON.stringify(deletedPatients));
        }
        
        // Delete from cloud
        try {
            await this.supabase
                .from('patient_checkins')
                .delete()
                .eq('id', patientId);
            
            console.log('✅ Deleted from cloud:', patientId);
        } catch (error) {
            console.error('Failed to delete from cloud:', error);
        }
    }

    destroy() {
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
            this.syncInterval = null;
        }
        this.isInitialized = false;
        console.log('🛑 5-minute sync stopped');
    }
}

// Create global instance
window.simple5MinSync = new Simple5MinSync();