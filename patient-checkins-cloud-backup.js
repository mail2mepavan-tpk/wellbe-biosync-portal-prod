// Patient Check-ins Cloud Backup System
// This handles automatic sync to Supabase for patient check-ins

window.PatientCheckinsCloudBackup = {
    supabase: null,
    initialized: false,
    syncInProgress: false,
    lastSyncTime: null,
    
    // Initialize with Supabase client
    async init(supabaseClient) {
        try {
            this.supabase = supabaseClient;
            this.initialized = true;
            console.log('✅ Patient check-ins cloud backup initialized');
            
            // Migrate existing localStorage data on first run
            await this.migrateFromLocalStorage();
            
            // Set up auto-sync every 30 seconds
            setInterval(() => this.syncToCloud(), 30000);
            
            return true;
        } catch (error) {
            console.error('❌ Failed to initialize patient check-ins cloud backup:', error);
            return false;
        }
    },
    
    // Migrate existing localStorage check-ins to Supabase
    async migrateFromLocalStorage() {
        try {
            // Check if we've already migrated
            const migrated = localStorage.getItem('checkins_migrated_to_supabase');
            if (migrated === 'true') {
                console.log('✅ Check-ins already migrated to Supabase');
                return;
            }
            
            console.log('🔄 Starting migration of localStorage check-ins to Supabase...');
            
            // Get all localStorage check-ins
            const localCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            
            if (localCheckins.length === 0) {
                console.log('No check-ins to migrate');
                localStorage.setItem('checkins_migrated_to_supabase', 'true');
                return;
            }
            
            console.log(`Found ${localCheckins.length} check-ins to migrate`);
            
            // Migrate in batches to avoid overwhelming the API
            const batchSize = 50;
            let migrated = 0;
            
            for (let i = 0; i < localCheckins.length; i += batchSize) {
                const batch = localCheckins.slice(i, i + batchSize);
                
                // Transform check-ins to match Supabase schema
                const transformedBatch = batch.map(checkin => ({
                    patient_name: checkin.name || checkin.patientName,
                    phone_number: checkin.phone || checkin.phoneNumber,
                    service: checkin.service,
                    check_in_time: checkin.checkInTime || checkin.timestamp,
                    location: checkin.location || 'Birmingham',
                    status: checkin.status || 'waiting',
                    wait_time: checkin.waitTime || 0,
                    comments: checkin.comments || checkin.comment || ''
                }));
                
                // Insert batch into Supabase
                const { data, error } = await this.supabase
                    .from('patient_checkins')
                    .insert(transformedBatch);
                
                if (error) {
                    console.error('Error migrating batch:', error);
                } else {
                    migrated += batch.length;
                    console.log(`Migrated ${migrated}/${localCheckins.length} check-ins`);
                }
            }
            
            // Mark as migrated
            localStorage.setItem('checkins_migrated_to_supabase', 'true');
            console.log('✅ Migration complete!');
            
        } catch (error) {
            console.error('❌ Error during migration:', error);
        }
    },
    
    // Save a new check-in to both localStorage and Supabase
    async saveCheckin(checkinData) {
        // Transform data to match Supabase schema
        const supabaseCheckin = {
            patient_name: checkinData.name || checkinData.patientName,
            phone_number: checkinData.phone || checkinData.phoneNumber,
            service: checkinData.service,
            check_in_time: checkinData.checkInTime || new Date().toISOString(),
            location: checkinData.location || 'Birmingham',
            status: 'waiting',
            wait_time: 0,
            comments: checkinData.comments || ''
        };
        
        try {
            // Save to Supabase
            const { data, error } = await this.supabase
                .from('patient_checkins')
                .insert(supabaseCheckin)
                .select()
                .single();
            
            if (error) {
                console.error('Error saving to Supabase:', error);
                // Fall back to localStorage only
                this.saveToLocalStorage(checkinData);
            } else {
                console.log('✅ Check-in saved to cloud:', data);
                // Also save to localStorage for offline access
                checkinData.id = data.id;
                this.saveToLocalStorage(checkinData);
            }
            
        } catch (error) {
            console.error('Error in saveCheckin:', error);
            // Fall back to localStorage only
            this.saveToLocalStorage(checkinData);
        }
    },
    
    // Save to localStorage (fallback)
    saveToLocalStorage(checkinData) {
        try {
            let checkins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            checkins.unshift(checkinData);
            localStorage.setItem('allCheckins', JSON.stringify(checkins));
            localStorage.setItem('patientCheckins', JSON.stringify(checkins));
            console.log('✅ Check-in saved to localStorage');
        } catch (error) {
            console.error('Error saving to localStorage:', error);
        }
    },
    
    // Get today's check-ins from Supabase
    async getTodaysCheckins(location = null) {
        try {
            let query = this.supabase
                .from('todays_checkins')
                .select('*')
                .order('check_in_time', { ascending: false });
            
            if (location) {
                query = query.eq('location', location);
            }
            
            const { data, error } = await query;
            
            if (error) {
                console.error('Error fetching check-ins:', error);
                // Fall back to localStorage
                return this.getFromLocalStorage();
            }
            
            return data || [];
            
        } catch (error) {
            console.error('Error in getTodaysCheckins:', error);
            return this.getFromLocalStorage();
        }
    },
    
    // Get from localStorage (fallback)
    getFromLocalStorage() {
        try {
            const checkins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            // Filter for today's check-ins
            const today = new Date().toDateString();
            return checkins.filter(c => {
                const checkinDate = new Date(c.checkInTime || c.timestamp).toDateString();
                return checkinDate === today;
            });
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return [];
        }
    },
    
    // Update check-in status
    async updateStatus(checkinId, newStatus) {
        try {
            const { data, error } = await this.supabase
                .from('patient_checkins')
                .update({ 
                    status: newStatus,
                    updated_at: new Date().toISOString()
                })
                .eq('id', checkinId)
                .select()
                .single();
            
            if (error) {
                console.error('Error updating status:', error);
            } else {
                console.log('✅ Status updated in cloud:', data);
            }
            
        } catch (error) {
            console.error('Error in updateStatus:', error);
        }
    },
    
    // Delete (soft delete) a check-in
    async deleteCheckin(checkinId) {
        try {
            const { data, error } = await this.supabase
                .from('patient_checkins')
                .update({ 
                    is_deleted: true,
                    updated_at: new Date().toISOString()
                })
                .eq('id', checkinId);
            
            if (error) {
                console.error('Error deleting check-in:', error);
            } else {
                console.log('✅ Check-in deleted in cloud');
            }
            
        } catch (error) {
            console.error('Error in deleteCheckin:', error);
        }
    },
    
    // Archive old check-ins (call at end of day)
    async archiveOldCheckins(daysToKeep = 7) {
        try {
            const { data, error } = await this.supabase
                .rpc('archive_old_checkins', { days_to_keep: daysToKeep });
            
            if (error) {
                console.error('Error archiving check-ins:', error);
            } else {
                console.log(`✅ Archived ${data} check-ins`);
            }
            
        } catch (error) {
            console.error('Error in archiveOldCheckins:', error);
        }
    },
    
    // Sync any offline check-ins to cloud
    async syncToCloud() {
        if (this.syncInProgress || !this.initialized) return;
        
        try {
            this.syncInProgress = true;
            
            // Get unsaved check-ins from localStorage
            const localCheckins = JSON.parse(localStorage.getItem('unsyncedCheckins') || '[]');
            
            if (localCheckins.length === 0) {
                this.syncInProgress = false;
                return;
            }
            
            console.log(`🔄 Syncing ${localCheckins.length} check-ins to cloud...`);
            
            for (const checkin of localCheckins) {
                await this.saveCheckin(checkin);
            }
            
            // Clear unsynced list
            localStorage.removeItem('unsyncedCheckins');
            this.lastSyncTime = new Date();
            console.log('✅ Sync complete');
            
        } catch (error) {
            console.error('Error during sync:', error);
        } finally {
            this.syncInProgress = false;
        }
    },
    
    // Export check-ins for a date range
    async exportCheckins(startDate, endDate) {
        try {
            const { data, error } = await this.supabase
                .from('patient_checkins')
                .select('*')
                .gte('check_in_date', startDate)
                .lte('check_in_date', endDate)
                .eq('is_deleted', false)
                .order('check_in_time', { ascending: false });
            
            if (error) {
                console.error('Error exporting check-ins:', error);
                return null;
            }
            
            return data;
            
        } catch (error) {
            console.error('Error in exportCheckins:', error);
            return null;
        }
    }
};