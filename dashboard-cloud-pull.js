/**
 * Dashboard Cloud Pull System
 * Simple one-way pull from Supabase to front desk dashboard
 * iPad → Supabase → Dashboard
 */

class DashboardCloudPull {
    constructor() {
        this.supabaseUrl = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        this.lastPullTime = null;
    }

    /**
     * Start polling for new check-ins from cloud
     */
    startPolling() {
        console.log('☁️ Dashboard Cloud Pull: Starting to monitor cloud check-ins');
        
        // Pull immediately on start
        this.pullFromCloud();
        
        // Then poll every 5 seconds
        setInterval(() => {
            this.pullFromCloud();
        }, 5000);
    }

    /**
     * Pull check-ins from Supabase
     */
    async pullFromCloud() {
        try {
            const today = new Date().toLocaleDateString('en-CA');
            
            // Get dashboard location
            const dashboardLocation = localStorage.getItem('selectedLocation') || 
                                    localStorage.getItem('dashboardLocation') || 
                                    'Birmingham';

            // Build query - today's check-ins for this location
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
                        timeIn: new Date(cloudCheckin.check_in_time).toLocaleTimeString('en-US', {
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
     * Push local updates back to cloud
     */
    async pushUpdate(checkinId, updates) {
        try {
            const response = await fetch(`${this.supabaseUrl}/rest/v1/patient_check_ins?id=eq.${checkinId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`,
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify(updates)
            });

            if (response.ok) {
                console.log(`☁️ Pushed update for ${checkinId} to cloud`);
            }
        } catch (error) {
            console.error('Push update error:', error);
        }
    }

    /**
     * Push deletion to cloud
     */
    async pushDelete(checkinId) {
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
            }
        } catch (error) {
            console.error('Push delete error:', error);
        }
    }
}

// Initialize if on dashboard page and not in local-only mode
if (window.location.pathname.includes('front-desk-dashboard')) {
    // Check if we're in local-only mode
    if (localStorage.getItem('LOCAL_ONLY_MODE') === 'true') {
        console.log('🚨 LOCAL-ONLY MODE: Dashboard cloud pull disabled');
    } else {
        console.log('📊 Dashboard detected - starting cloud pull');
        const dashboardPull = new DashboardCloudPull();
        dashboardPull.startPolling();
        
        // Make available globally for other scripts
        window.dashboardPull = dashboardPull;
    }
}