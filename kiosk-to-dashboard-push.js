/**
 * Kiosk to Dashboard Push System
 * Simple one-way push from iPad kiosk to front desk dashboard
 * iPad → localStorage → Supabase → Front Desk
 */

class KioskToDashboardPush {
    constructor() {
        this.supabaseUrl = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
    }

    /**
     * Generate proper UUID v4
     */
    generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    /**
     * Monitor localStorage for new check-ins and push to Supabase
     */
    startMonitoring() {
        console.log('🚀 Kiosk to Dashboard Push: Monitoring started');
        
        // Check every 2 seconds for new check-ins
        setInterval(() => {
            this.pushNewCheckIns();
        }, 2000);
        
        // Also listen for storage events from other tabs
        window.addEventListener('storage', (e) => {
            if (e.key === 'allCheckins') {
                console.log('📱 Cross-tab check-in detected');
                this.pushNewCheckIns();
            }
        });
    }

    /**
     * Push any new check-ins to Supabase
     */
    async pushNewCheckIns() {
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const today = new Date().toLocaleDateString('en-CA');
        
        // Get today's check-ins
        const todayCheckins = allCheckins.filter(c => 
            (c.dateIn || c.date_in) === today
        );

        // Track what we've already pushed
        const pushedIds = JSON.parse(localStorage.getItem('pushedToCloud') || '[]');
        
        for (const checkin of todayCheckins) {
            const checkinId = String(checkin.id);
            
            // Skip if already pushed
            if (pushedIds.includes(checkinId)) {
                continue;
            }

            // Ensure proper UUID format
            if (!checkinId.match(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)) {
                checkin.id = this.generateUUID();
            }

            // Push to Supabase
            const success = await this.pushToSupabase(checkin);
            
            if (success) {
                // Mark as pushed
                pushedIds.push(checkinId);
                localStorage.setItem('pushedToCloud', JSON.stringify(pushedIds));
                console.log(`✅ Pushed ${checkin.name} to cloud`);
            }
        }
    }

    /**
     * Push single check-in to Supabase
     */
    async pushToSupabase(checkin) {
        try {
            const response = await fetch(`${this.supabaseUrl}/rest/v1/patient_check_ins`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`,
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify({
                    id: checkin.id,
                    patient_name: checkin.name,
                    check_in_time: checkin.timestamp || new Date().toISOString(),
                    location: checkin.location || 'Birmingham',
                    service_type: checkin.reason || 'General',
                    status: checkin.status || 'waiting',
                    phone: checkin.phone || '',
                    first_visit: checkin.firstVisit || 'NO',
                    created_at: new Date().toISOString(),
                    comments: checkin.comments || null,
                    services: checkin.services || []
                })
            });

            return response.ok;
        } catch (error) {
            console.error('Push error:', error);
            return false;
        }
    }

    /**
     * Push updates when patient is edited
     */
    async updateCheckin(checkinId, updates) {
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
                console.log(`📝 Updated ${checkinId} in cloud`);
            }
            return response.ok;
        } catch (error) {
            console.error('Update error:', error);
            return false;
        }
    }

    /**
     * Delete from cloud when deleted locally
     */
    async deleteCheckin(checkinId) {
        try {
            const response = await fetch(`${this.supabaseUrl}/rest/v1/patient_check_ins?id=eq.${checkinId}`, {
                method: 'DELETE',
                headers: {
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`
                }
            });

            if (response.ok) {
                console.log(`🗑️ Deleted ${checkinId} from cloud`);
            }
            return response.ok;
        } catch (error) {
            console.error('Delete error:', error);
            return false;
        }
    }
}

// Initialize if on kiosk page
if (window.location.pathname.includes('patient-checkin')) {
    console.log('📱 Kiosk detected - starting push system');
    const kioskPush = new KioskToDashboardPush();
    kioskPush.startMonitoring();
    
    // Make available globally for other scripts
    window.kioskPush = kioskPush;
}