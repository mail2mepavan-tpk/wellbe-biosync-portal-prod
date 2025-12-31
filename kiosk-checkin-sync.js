// Kiosk Check-in Sync System
// Saves to separate kiosk_checkins table first, then can be pushed to main patient_check_ins

class KioskCheckinSync {
    constructor() {
        this.supabase = null;
        this.initialized = false;
        this.syncInterval = null;
        this.init();
    }

    async init() {
        try {
            // Wait a bit for config to load
            let attempts = 0;
            while ((!window.SUPABASE_URL || !window.SUPABASE_ANON_KEY) && attempts < 10) {
                await new Promise(resolve => setTimeout(resolve, 100));
                attempts++;
            }
            
            // Initialize Supabase client
            if (window.SUPABASE_URL && window.SUPABASE_ANON_KEY) {
                const { createClient } = window.supabase;
                this.supabase = createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
                this.initialized = true;
                console.log('✅ Kiosk sync initialized');
            } else {
                console.error('❌ Supabase config not found. Make sure config.js is loaded.');
                console.error('SUPABASE_URL:', window.SUPABASE_URL ? 'Found' : 'Missing');
                console.error('SUPABASE_ANON_KEY:', window.SUPABASE_ANON_KEY ? 'Found' : 'Missing');
            }
        } catch (error) {
            console.error('❌ Failed to initialize kiosk sync:', error);
        }
    }

    // Save check-in to kiosk table
    async saveKioskCheckin(checkinData) {
        if (!this.initialized || !this.supabase) {
            console.error('❌ Kiosk sync not initialized');
            return false;
        }

        try {
            // Prepare data for kiosk table
            const kioskData = {
                id: checkinData.id || Date.now().toString(),
                name: checkinData.name,
                patient_name: checkinData.patient_name || checkinData.name,
                phone: checkinData.phone,
                first_visit: checkinData.firstVisit || checkinData.first_visit,
                reason: checkinData.reason,
                sub_reason: checkinData.subReason || checkinData.sub_reason || '',
                date_in: checkinData.dateIn || checkinData.date_in,
                time_in: checkinData.timeIn || checkinData.time_in,
                check_in_time: checkinData.check_in_time || checkinData.timeIn,
                source: 'Kiosk',
                location: checkinData.location,
                status: 'pending_review',
                master_patient_id: checkinData.master_patient_id || null,
                is_new_patient: checkinData.is_new_patient || (checkinData.firstVisit === 'YES'),
                comment: checkinData.comment || '',
                timestamp: checkinData.timestamp || new Date().toISOString()
            };

            console.log('📤 Saving to kiosk_checkins:', kioskData);

            // Insert into kiosk_checkins table
            const { data, error } = await this.supabase
                .from('kiosk_checkins')
                .insert([kioskData])
                .select();

            if (error) {
                console.error('❌ Error saving to kiosk table:', error);
                return false;
            }

            console.log('✅ Saved to kiosk_checkins:', data);
            
            // Also save to localStorage as backup
            this.saveToLocalBackup(kioskData);
            
            return true;
        } catch (error) {
            console.error('❌ Failed to save kiosk check-in:', error);
            return false;
        }
    }

    // Save to local storage as backup
    saveToLocalBackup(checkinData) {
        try {
            const kioskBackups = JSON.parse(localStorage.getItem('kioskCheckinsBackup') || '[]');
            kioskBackups.push({
                ...checkinData,
                savedAt: new Date().toISOString()
            });
            
            // Keep only last 100 entries
            if (kioskBackups.length > 100) {
                kioskBackups.splice(0, kioskBackups.length - 100);
            }
            
            localStorage.setItem('kioskCheckinsBackup', JSON.stringify(kioskBackups));
            console.log('💾 Saved to local backup');
        } catch (error) {
            console.error('Failed to save local backup:', error);
        }
    }

    // Get pending kiosk check-ins
    async getPendingCheckins(location = null) {
        if (!this.initialized || !this.supabase) {
            console.error('❌ Kiosk sync not initialized');
            return [];
        }

        try {
            let query = this.supabase
                .from('kiosk_checkins')
                .select('*')
                .eq('pushed_to_front_desk', false)
                .eq('date_in', new Date().toLocaleDateString('en-CA'))
                .order('created_at', { ascending: false });

            if (location) {
                query = query.eq('location', location);
            }

            const { data, error } = await query;

            if (error) {
                console.error('❌ Error fetching pending checkins:', error);
                return [];
            }

            return data || [];
        } catch (error) {
            console.error('❌ Failed to get pending checkins:', error);
            return [];
        }
    }

    // Push single check-in to front desk
    async pushToFrontDesk(kioskId, pushedBy = 'System') {
        if (!this.initialized || !this.supabase) {
            console.error('❌ Kiosk sync not initialized');
            return false;
        }

        try {
            // Call the database function to push to front desk
            const { data, error } = await this.supabase
                .rpc('push_kiosk_to_front_desk', {
                    kiosk_id: kioskId,
                    pushed_by_user: pushedBy
                });

            if (error) {
                console.error('❌ Error pushing to front desk:', error);
                return false;
            }

            console.log('✅ Pushed to front desk:', kioskId);
            return true;
        } catch (error) {
            console.error('❌ Failed to push to front desk:', error);
            return false;
        }
    }

    // Push all pending check-ins for a location
    async pushAllPending(location, pushedBy = 'System') {
        const pending = await this.getPendingCheckins(location);
        let successCount = 0;

        for (const checkin of pending) {
            if (await this.pushToFrontDesk(checkin.id, pushedBy)) {
                successCount++;
            }
        }

        console.log(`✅ Pushed ${successCount} of ${pending.length} check-ins to front desk`);
        return successCount;
    }

    // Start auto-sync for pending check-ins
    startAutoSync(intervalMs = 30000) {
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
        }

        this.syncInterval = setInterval(async () => {
            // Try to sync any failed local backups
            await this.syncLocalBackups();
        }, intervalMs);

        console.log('🔄 Auto-sync started (every', intervalMs / 1000, 'seconds)');
    }

    // Sync local backups to cloud
    async syncLocalBackups() {
        try {
            const backups = JSON.parse(localStorage.getItem('kioskCheckinsBackup') || '[]');
            const pending = backups.filter(b => !b.synced);

            for (const backup of pending) {
                const saved = await this.saveKioskCheckin(backup);
                if (saved) {
                    backup.synced = true;
                }
            }

            localStorage.setItem('kioskCheckinsBackup', JSON.stringify(backups));
        } catch (error) {
            console.error('Failed to sync backups:', error);
        }
    }

    // Stop auto-sync
    stopAutoSync() {
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
            this.syncInterval = null;
            console.log('🛑 Auto-sync stopped');
        }
    }
}

// Create global instance
window.kioskSync = new KioskCheckinSync();

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = KioskCheckinSync;
}