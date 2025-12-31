// Enhanced Front Desk Sync - ONE-WAY VERSION (Local → Cloud Only)
// This version ONLY pushes local changes to cloud, NEVER pulls from cloud

class EnhancedFrontDeskSync {
    constructor() {
        this.SUPABASE_URL = window.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        this.syncInterval = null;
        this.isInitialized = false;
        
        console.log('🔄 Initializing Enhanced Front Desk Sync (ONE-WAY VERSION)...');
        this.init();
    }

    async init() {
        try {
            // Check if cloud sync is enabled
            if (localStorage.getItem('cloudSyncDisabled') === 'true' || 
                localStorage.getItem('offlineMode') === 'true') {
                console.log('☁️ Cloud sync is disabled');
                return;
            }

            // Listen for local changes
            this.listenForLocalChanges();
            
            // Start periodic push to cloud (every 5 seconds)
            this.startPeriodicPush();
            
            this.isInitialized = true;
            console.log('✅ Enhanced sync initialized (ONE-WAY: Local → Cloud Only)');
            
        } catch (error) {
            console.error('❌ Failed to initialize enhanced sync:', error);
        }
    }

    listenForLocalChanges() {
        // Listen for storage events
        window.addEventListener('storage', (event) => {
            if (event.key === 'allCheckins') {
                console.log('📝 Local changes detected, will push to cloud');
                this.pushToCloud();
            }
        });

        // Also listen for custom events
        window.addEventListener('checkinsUpdated', () => {
            console.log('📝 Check-ins updated, will push to cloud');
            this.pushToCloud();
        });
    }

    startPeriodicPush() {
        // Push every 5 seconds
        this.syncInterval = setInterval(() => {
            this.pushToCloud();
        }, 5000);
    }

    async pushToCloud() {
        try {
            const localData = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const today = new Date().toLocaleDateString('en-CA');
            const todayCheckins = localData.filter(p => p.dateIn === today || p.date_in === today);
            
            console.log(`🔄 Pushing ${todayCheckins.length} local check-ins to cloud`);
            
            for (const checkin of todayCheckins) {
                await this.pushSingleCheckin(checkin);
            }
            
        } catch (error) {
            console.error('❌ Push to cloud failed:', error);
        }
    }

    async pushSingleCheckin(checkin) {
        try {
            // Convert to cloud format
            const cloudData = this.convertLocalToCloud(checkin);
            
            // Push to cloud using upsert (insert or update)
            const response = await fetch(
                `${this.SUPABASE_URL}/rest/v1/patient_check_ins?on_conflict=id`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': this.SUPABASE_ANON_KEY,
                        'Authorization': `Bearer ${this.SUPABASE_ANON_KEY}`,
                        'Prefer': 'resolution=merge-duplicates,return=representation'
                    },
                    body: JSON.stringify(cloudData)
                }
            );
            
            if (!response.ok) {
                console.error('❌ Failed to push check-in:', checkin.name);
            }
            
        } catch (error) {
            console.error('❌ Error pushing single check-in:', error);
        }
    }

    convertLocalToCloud(localPatient) {
        // Generate proper UUID if needed
        let id = localPatient.id;
        if (!id || typeof id === 'number' || !id.includes('-')) {
            id = this.generateUUID();
        }
        
        return {
            id: id,
            patient_name: localPatient.name || localPatient.patient_name,
            check_in_time: localPatient.timestamp || new Date().toISOString(),
            location: localPatient.location,
            service_type: localPatient.reason || 'Chiropractic',
            status: localPatient.status || 'waiting',
            created_at: localPatient.timestamp || new Date().toISOString(),
            updated_at: new Date().toISOString(),
            // Include all other fields
            phone: localPatient.phone,
            first_visit: localPatient.firstVisit,
            acknowledged_by: localPatient.ackBy,
            acknowledged_time: localPatient.ackTime,
            out_time: localPatient.outTime,
            out_by: localPatient.outBy,
            comment: localPatient.comment
        };
    }

    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    // NO CLOUD PULL METHODS - This is one-way only!
    // No checkForCloudUpdates()
    // No downloadFromCloud()
    // No sync from cloud to local

    destroy() {
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
        }
    }
}

// Initialize if on front desk dashboard
if (window.location.pathname.includes('front-desk-dashboard')) {
    window.enhancedSync = new EnhancedFrontDeskSync();
    
    // Override any existing sync to prevent cloud pulls
    if (window.checkForCloudUpdates) {
        window.checkForCloudUpdates = () => {
            console.log('🚫 Cloud pull disabled - one-way sync only');
        };
    }
}

console.log('✅ Enhanced Front Desk Sync (ONE-WAY VERSION) loaded');