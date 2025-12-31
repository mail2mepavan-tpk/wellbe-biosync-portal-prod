// Live stats updater for unified dashboard
// This fetches real data from Supabase and updates the dashboard cards

class DashboardLiveStats {
    constructor() {
        this.SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        this.supabase = null;
        this.userLocation = null;
    }

    async init() {
        try {
            const { createClient } = window.supabase;
            this.supabase = createClient(this.SUPABASE_URL, this.SUPABASE_KEY);
            
            // Get user's location from localStorage
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            this.userLocation = localStorage.getItem('userLocation') || user.location || null;
            
            // Start updating stats
            this.updateAllStats();
            
            // Update every 30 seconds
            setInterval(() => this.updateAllStats(), 30000);
        } catch (error) {
            console.error('Failed to initialize dashboard stats:', error);
        }
    }

    async updateAllStats() {
        // Update Front Desk stats
        this.updateFrontDeskStats();
        // Update other stats
        this.updateBillingStats();
        this.updateActivityStats();
        this.updatePatientBalanceStats();
    }

    async updateFrontDeskStats() {
        try {
            const today = new Date().toISOString().split('T')[0];
            
            // Query patient check-ins
            let query = this.supabase
                .from('patient_check_ins')
                .select('*')
                .gte('created_at', today + 'T00:00:00')
                .lte('created_at', today + 'T23:59:59');
            
            // Filter by location if user has one
            if (this.userLocation) {
                query = query.eq('location', this.userLocation);
            }
            
            const { data: checkins, error } = await query;
            
            if (!error && checkins) {
                const total = checkins.length;
                const waiting = checkins.filter(c => c.status === 'waiting').length;
                
                // Update the Front Desk card stats
                const frontDeskCard = document.querySelector('.visual-card:has(.fa-desktop)');
                if (frontDeskCard) {
                    const stats = frontDeskCard.querySelectorAll('.stat-value');
                    if (stats[0]) stats[0].textContent = total; // Total check-ins
                    if (stats[1]) stats[1].textContent = waiting; // Waiting
                    
                    // Update location display
                    const locationStat = frontDeskCard.querySelector('.stat-label:last-child');
                    if (locationStat && this.userLocation) {
                        locationStat.textContent = this.userLocation;
                    }
                }
            }
        } catch (error) {
            console.error('Error updating front desk stats:', error);
        }
    }

    async updateBillingStats() {
        try {
            const { data: inquiries, error } = await this.supabase
                .from('billing_inquiries')
                .select('status')
                .or('status.eq.pending,status.eq.in_process');
            
            if (!error && inquiries) {
                const active = inquiries.filter(i => i.status === 'in_process').length;
                const pending = inquiries.filter(i => i.status === 'pending').length;
                
                // Update Billing card
                const billingCard = document.querySelector('.visual-card:has(.fa-file-invoice-dollar)');
                if (billingCard) {
                    const stats = billingCard.querySelectorAll('.stat-value');
                    if (stats[0]) stats[0].textContent = active;
                    if (stats[1]) stats[1].textContent = pending;
                }
            }
        } catch (error) {
            console.error('Error updating billing stats:', error);
        }
    }

    async updateActivityStats() {
        try {
            const today = new Date().toISOString().split('T')[0];
            const lastHour = new Date(Date.now() - 60 * 60 * 1000).toISOString();
            
            let query = this.supabase
                .from('activity_logs')
                .select('id, location')
                .gte('created_at', today + 'T00:00:00');
            
            // Filter by location if user has one
            if (this.userLocation) {
                query = query.eq('location', this.userLocation);
            }
            
            const { data: todayActivities, error } = await query;
            
            if (!error && todayActivities) {
                const todayCount = todayActivities.length;
                const hourCount = todayActivities.filter(a => 
                    new Date(a.created_at) > new Date(lastHour)
                ).length;
                
                // Update Activity card
                const activityCard = document.querySelector('.visual-card:has(.fa-chart-line)');
                if (activityCard) {
                    const stats = activityCard.querySelectorAll('.stat-value');
                    if (stats[0]) stats[0].textContent = todayCount;
                    if (stats[1]) stats[1].textContent = hourCount;
                }
            }
        } catch (error) {
            console.error('Error updating activity stats:', error);
        }
    }

    async updatePatientBalanceStats() {
        try {
            const { data: appointments, error } = await this.supabase
                .from('appointments')
                .select('patient_id, balance_due')
                .gt('balance_due', 0);
            
            if (!error && appointments) {
                const uniquePatients = new Set(appointments.map(a => a.patient_id)).size;
                const totalBalance = appointments.reduce((sum, a) => sum + (a.balance_due || 0), 0);
                
                // Update Patient Balances card
                const balanceCard = document.querySelector('.visual-card:has(.fa-dollar-sign)');
                if (balanceCard) {
                    const stats = balanceCard.querySelectorAll('.stat-value');
                    if (stats[0]) stats[0].textContent = uniquePatients;
                    if (stats[1]) stats[1].textContent = `$${totalBalance.toFixed(2)}`;
                }
            }
        } catch (error) {
            console.error('Error updating balance stats:', error);
        }
    }
}

// Initialize when document is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        const liveStats = new DashboardLiveStats();
        liveStats.init();
    });
} else {
    const liveStats = new DashboardLiveStats();
    liveStats.init();
}