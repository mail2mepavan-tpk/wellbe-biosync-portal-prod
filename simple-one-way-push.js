/**
 * Simple One-Way Push to Supabase
 * iPad → localStorage → Supabase (one direction only)
 * NO sync, NO preservation, NO restoration
 */

class SimpleOneWayPush {
    constructor() {
        this.supabaseUrl = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        this.pushInterval = null;
    }

    /**
     * Push a single check-in to Supabase
     * Fire and forget - we don't care about the response
     */
    async pushCheckin(checkinData) {
        try {
            // Don't wait for response, just fire it off
            fetch(`${this.supabaseUrl}/rest/v1/patient_check_ins`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`,
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify({
                    id: checkinData.id,
                    patient_name: checkinData.name,
                    check_in_time: checkinData.timestamp || new Date().toISOString(),
                    location: checkinData.location || 'Birmingham',
                    service_type: checkinData.reason || 'General',
                    status: checkinData.status || 'waiting',
                    phone: checkinData.phone || '',
                    first_visit: checkinData.firstVisit || 'NO',
                    created_at: new Date().toISOString()
                })
            });
            console.log(`🚀 Pushed ${checkinData.name} to cloud`);
        } catch (error) {
            // Don't care about errors - this is fire and forget
            console.log('Push failed, but continuing:', error.message);
        }
    }

    /**
     * Push all today's check-ins to Supabase
     */
    async pushAllCheckins() {
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const today = new Date().toLocaleDateString('en-CA');
        const todayCheckins = allCheckins.filter(c => 
            (c.dateIn || c.date_in) === today
        );

        console.log(`🚀 Pushing ${todayCheckins.length} check-ins to cloud`);
        
        // Push them all, don't wait
        todayCheckins.forEach(checkin => {
            this.pushCheckin(checkin);
        });
    }

    /**
     * Start periodic push (every 5 minutes)
     */
    startPeriodicPush() {
        // Push every 5 minutes
        this.pushInterval = setInterval(() => {
            this.pushAllCheckins();
        }, 5 * 60 * 1000);
        
        // Also push right now
        this.pushAllCheckins();
    }

    /**
     * Stop periodic push
     */
    stopPeriodicPush() {
        if (this.pushInterval) {
            clearInterval(this.pushInterval);
            this.pushInterval = null;
        }
    }

    /**
     * Delete a check-in from Supabase
     * Again, fire and forget
     */
    async deleteCheckin(checkinId) {
        try {
            fetch(`${this.supabaseUrl}/rest/v1/patient_check_ins?id=eq.${checkinId}`, {
                method: 'DELETE',
                headers: {
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`
                }
            });
            console.log(`🗑️ Deleted ${checkinId} from cloud`);
        } catch (error) {
            // Don't care about errors
            console.log('Delete failed, but continuing');
        }
    }

    /**
     * Update a check-in in Supabase
     */
    async updateCheckin(checkinId, updates) {
        try {
            fetch(`${this.supabaseUrl}/rest/v1/patient_check_ins?id=eq.${checkinId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': this.supabaseKey,
                    'Authorization': `Bearer ${this.supabaseKey}`,
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify(updates)
            });
            console.log(`📝 Updated ${checkinId} in cloud`);
        } catch (error) {
            // Don't care about errors
            console.log('Update failed, but continuing');
        }
    }
}

// Create global instance
window.simpleOneWayPush = new SimpleOneWayPush();

// Auto-start if on dashboard
if (window.location.pathname.includes('front-desk-dashboard')) {
    console.log('🚀 Simple one-way push initialized');
    // Start periodic push
    window.simpleOneWayPush.startPeriodicPush();
}