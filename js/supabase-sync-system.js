/**
 * Supabase One-Way Sync System
 * Flow: iPad Check-in → Supabase → Dashboard → Supabase
 * 
 * This system ensures:
 * 1. iPad check-ins immediately push to Supabase
 * 2. Dashboard pulls from Supabase every 5 seconds
 * 3. Dashboard changes push back to Supabase
 */

class SupabaseSyncSystem {
    constructor() {
        this.supabaseUrl = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        this.isInitialized = false;
        this.isDashboard = window.location.pathname.includes('front-desk-dashboard');
        this.isKiosk = window.location.pathname.includes('patient-checkin') || 
                       window.location.pathname.includes('birmingham-checkin') || 
                       window.location.pathname.includes('uwm-checkin');
    }

    /**
     * Initialize the sync system based on page type
     */
    init() {
        // Check if cloud sync is enabled
        if (localStorage.getItem('LOCAL_ONLY_MODE') === 'true' && 
            localStorage.getItem('CLOUD_SYNC_ENABLED') !== 'true') {
            console.log('🚨 LOCAL-ONLY MODE: Cloud sync disabled');
            return;
        }

        console.log('☁️ CLOUD SYNC SYSTEM: Initializing...');
        
        if (this.isKiosk) {
            console.log('📱 KIOSK MODE: Setting up push to Supabase');
            this.setupKioskPush();
        } else if (this.isDashboard) {
            console.log('🖥️ DASHBOARD MODE: Setting up pull from Supabase');
            this.setupDashboardSync();
        }

        this.isInitialized = true;
    }

    /**
     * Generate UUID for check-ins
     */
    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    /**
     * KIOSK SIDE: Push check-ins to Supabase
     */
    setupKioskPush() {
        // Override the saveCheckin function to also push to cloud
        const originalSaveCheckin = window.saveCheckin;
        const self = this;

        window.saveCheckin = function(checkinData) {
            // Call original save function if it exists
            if (originalSaveCheckin) {
                originalSaveCheckin.call(this, checkinData);
            }

            // Push to Supabase
            self.pushCheckinToSupabase(checkinData);
        };

        // Monitor localStorage for new check-ins
        window.addEventListener('storage', (e) => {
            if (e.key === 'lastCheckin' && e.newValue) {
                const checkin = JSON.parse(e.newValue);
                this.pushCheckinToSupabase(checkin);
            }
            
            // Also monitor for changes to allCheckins
            if (e.key === 'allCheckins' && e.newValue) {
                console.log('📱 Detected allCheckins change from another tab');
                this.checkForNewCheckins();
            }
            
            // Monitor for latest_checkin (enhanced check-in uses this)
            if (e.key === 'latest_checkin' && e.newValue) {
                const checkin = JSON.parse(e.newValue);
                console.log('📱 Detected latest_checkin from enhanced kiosk');
                this.pushCheckinToSupabase(checkin);
            }
            
            // Monitor broadcast events
            if (e.key && e.key.startsWith('broadcast_') && e.newValue) {
                try {
                    const broadcast = JSON.parse(e.newValue);
                    if (broadcast.type === 'checkin_add') {
                        console.log('📱 Detected broadcast checkin event');
                        this.pushCheckinToSupabase(broadcast.data);
                    }
                } catch (err) {
                    // Ignore parse errors
                }
            }
        });

        console.log('✅ Kiosk push system ready');
        
        // For enhanced check-in, also monitor localStorage directly
        this.lastCheckinCount = JSON.parse(localStorage.getItem('allCheckins') || '[]').length;
        
        // Check for new check-ins every 2 seconds
        setInterval(() => {
            this.checkForNewCheckins();
        }, 2000);
    }
    
    /**
     * Check for new check-ins in localStorage
     */
    checkForNewCheckins() {
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const currentCount = allCheckins.length;
        
        if (currentCount > this.lastCheckinCount) {
            console.log('📱 New check-in detected in localStorage');
            
            // Get the newest check-ins
            const newCheckins = allCheckins.slice(this.lastCheckinCount);
            
            // Push each new check-in to Supabase
            newCheckins.forEach(checkin => {
                console.log('📤 Pushing new check-in:', checkin.name);
                this.pushCheckinToSupabase(checkin);
            });
            
            this.lastCheckinCount = currentCount;
        }
    }

    /**
     * Push a check-in to Supabase
     */
    async pushCheckinToSupabase(checkinData) {
        try {
            // Ensure checkin has an ID
            if (!checkinData.id) {
                checkinData.id = this.generateUUID();
            }

            // Prepare data for Supabase
            const supabaseData = {
                id: checkinData.id,
                patient_name: checkinData.name || checkinData.patient_name,
                phone: checkinData.phone || '',
                first_visit: checkinData.firstVisit || 'NO',
                service_type: checkinData.reason || checkinData.service_type || '',
                location: checkinData.location || 'Birmingham',
                status: checkinData.status || 'waiting',
                check_in_time: checkinData.timestamp || new Date().toISOString(),
                created_at: new Date().toISOString(),
                comments: checkinData.comments || '',
                services: checkinData.services || [],
                metadata: {
                    source: 'kiosk',
                    dateIn: checkinData.dateIn || new Date().toLocaleDateString('en-CA'),
                    timeIn: checkinData.timeIn || new Date().toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                    })
                }
            };

            console.log('📤 Pushing check-in to Supabase:', supabaseData.patient_name);

            const response = await fetch(`${this.supabaseUrl}/rest/v1/patient_check_ins`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`,
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify(supabaseData)
            });

            if (response.ok) {
                console.log('✅ Check-in pushed to cloud:', supabaseData.patient_name);
                
                // Log activity
                if (window.logActivity) {
                    window.logActivity('patient_checkin_cloud', `Pushed ${supabaseData.patient_name} to cloud`, {
                        location: supabaseData.location,
                        checkin_id: supabaseData.id
                    });
                }
            } else {
                const error = await response.text();
                console.error('❌ Failed to push check-in:', error);
            }
        } catch (error) {
            console.error('❌ Error pushing to Supabase:', error);
        }
    }

    /**
     * DASHBOARD SIDE: Setup sync from Supabase
     */
    setupDashboardSync() {
        // Start pulling from cloud
        this.startCloudPull();

        // Override update/delete functions to push changes back
        this.overrideDashboardFunctions();

        console.log('✅ Dashboard sync system ready');
    }

    /**
     * Pull check-ins from Supabase
     */
    async startCloudPull() {
        // Initial pull
        await this.pullFromCloud();

        // Set up polling every 5 seconds
        setInterval(() => {
            this.pullFromCloud();
        }, 5000);
    }

    /**
     * Pull today's check-ins from cloud
     */
    async pullFromCloud() {
        try {
            const today = new Date().toLocaleDateString('en-CA');
            const dashboardLocation = localStorage.getItem('selectedLocation') || 
                                    localStorage.getItem('dashboardLocation') || 
                                    'Birmingham';

            // Build query
            let query = `${this.supabaseUrl}/rest/v1/patient_check_ins?`;
            query += `created_at=gte.${today}T00:00:00`;
            query += `&location=eq.${dashboardLocation}`;
            query += `&order=created_at.desc`;

            const response = await fetch(query, {
                headers: {
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`
                }
            });

            if (!response.ok) {
                console.error('Cloud pull failed:', response.status);
                return;
            }

            const cloudCheckins = await response.json();
            console.log(`☁️ Found ${cloudCheckins.length} check-ins in cloud for ${dashboardLocation}`);

            // Get current local check-ins
            const localCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const todayLocal = localCheckins.filter(c => 
                (c.dateIn || c.date_in) === today && 
                c.location === dashboardLocation
            );

            // Find new check-ins from cloud
            const localIds = new Set(todayLocal.map(c => String(c.id)));
            let newCount = 0;

            for (const cloudCheckin of cloudCheckins) {
                if (!localIds.has(String(cloudCheckin.id))) {
                    // Convert cloud format to local format
                    const localFormat = {
                        id: cloudCheckin.id,
                        name: cloudCheckin.patient_name,
                        phone: cloudCheckin.phone,
                        firstVisit: cloudCheckin.first_visit || 'NO',
                        reason: cloudCheckin.service_type,
                        subReason: '',
                        dateIn: today,
                        date_in: today,
                        timeIn: cloudCheckin.metadata?.timeIn || new Date(cloudCheckin.check_in_time).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit'
                        }),
                        source: 'Kiosk',
                        location: cloudCheckin.location,
                        status: cloudCheckin.status || 'waiting',
                        comments: cloudCheckin.comments || '',
                        services: cloudCheckin.services || [],
                        timestamp: cloudCheckin.created_at
                    };

                    // Add to local storage
                    localCheckins.push(localFormat);
                    newCount++;
                    console.log(`✅ Added ${localFormat.name} from cloud`);
                }
            }

            if (newCount > 0) {
                // Save updated list
                localStorage.setItem('allCheckins', JSON.stringify(localCheckins));
                
                // Trigger UI refresh if loadCheckins is available
                if (typeof window.loadCheckins === 'function') {
                    window.loadCheckins();
                }
                
                console.log(`☁️ Pulled ${newCount} new check-ins from cloud`);
            }

        } catch (error) {
            console.error('Cloud pull error:', error);
        }
    }

    /**
     * Override dashboard functions to push changes to cloud
     */
    overrideDashboardFunctions() {
        const self = this;

        // Override updateStatus if it exists
        if (window.updateStatus) {
            const originalUpdateStatus = window.updateStatus;
            window.updateStatus = function(checkinId, newStatus) {
                // Call original function
                originalUpdateStatus.call(this, checkinId, newStatus);
                
                // Push to cloud
                self.pushUpdateToCloud(checkinId, { status: newStatus });
            };
        }

        // Override deleteCheckin if it exists
        if (window.deleteCheckin) {
            const originalDeleteCheckin = window.deleteCheckin;
            window.deleteCheckin = function(checkinId) {
                // Call original function
                originalDeleteCheckin.call(this, checkinId);
                
                // Push delete to cloud
                self.pushDeleteToCloud(checkinId);
            };
        }

        // Override any other update functions
        if (window.updateCheckinField) {
            const originalUpdate = window.updateCheckinField;
            window.updateCheckinField = function(checkinId, field, value) {
                originalUpdate.call(this, checkinId, field, value);
                
                const updates = {};
                updates[field] = value;
                self.pushUpdateToCloud(checkinId, updates);
            };
        }
    }

    /**
     * Push updates to cloud
     */
    async pushUpdateToCloud(checkinId, updates) {
        try {
            // Map local fields to cloud fields if needed
            const cloudUpdates = {
                ...updates,
                updated_at: new Date().toISOString()
            };

            const response = await fetch(`${this.supabaseUrl}/rest/v1/patient_check_ins?id=eq.${checkinId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`,
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify(cloudUpdates)
            });

            if (response.ok) {
                console.log(`☁️ Pushed update for ${checkinId} to cloud`);
            } else {
                console.error('Failed to push update:', await response.text());
            }
        } catch (error) {
            console.error('Push update error:', error);
        }
    }

    /**
     * Push deletion to cloud
     */
    async pushDeleteToCloud(checkinId) {
        try {
            const response = await fetch(`${this.supabaseUrl}/rest/v1/patient_check_ins?id=eq.${checkinId}`, {
                method: 'DELETE',
                headers: {
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`
                }
            });

            if (response.ok) {
                console.log(`☁️ Pushed delete for ${checkinId} to cloud`);
            } else {
                console.error('Failed to push delete:', await response.text());
            }
        } catch (error) {
            console.error('Push delete error:', error);
        }
    }
}

// Initialize the sync system when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        const syncSystem = new SupabaseSyncSystem();
        syncSystem.init();
        window.supabaseSyncSystem = syncSystem;
    });
} else {
    const syncSystem = new SupabaseSyncSystem();
    syncSystem.init();
    window.supabaseSyncSystem = syncSystem;
}