// FIX SYNC SYSTEM - Emergency Patch
// This script fixes the broken synchronization between local and cloud data

console.log('🔧 SYNC SYSTEM FIX - Starting emergency patch...');

// 1. Disable auto-cleanup that's deleting data
if (window.cleanupInterval) {
    clearInterval(window.cleanupInterval);
    console.log('✅ Disabled auto-cleanup interval');
}

// 2. Create proper sync function
window.fixedCloudSync = {
    supabase: null,
    
    async init() {
        const { createClient } = window.supabase;
        this.supabase = createClient(
            'https://atkfcwdmmwayzyixlpum.supabase.co',
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
        );
        console.log('✅ Fixed sync initialized');
    },
    
    // Push all local changes to cloud
    async pushAllLocalToCloud() {
        try {
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            console.log(`📤 Found ${allCheckins.length} local records to sync`);
            
            let successCount = 0;
            let errorCount = 0;
            
            for (const checkin of allCheckins) {
                try {
                    // Map fields properly
                    const cloudData = {
                        id: checkin.id,
                        name: checkin.name,
                        phone: checkin.phone || '',
                        date_in: checkin.dateIn || checkin.date_in,
                        time_in: checkin.timeIn || checkin.time_in,
                        first_visit: checkin.firstVisit || checkin.first_visit || 'NO',
                        reason: checkin.reason || '',
                        sub_reason: checkin.subReason || checkin.sub_reason || '',
                        status: checkin.status || 'waiting',
                        location: checkin.location,
                        ack_time: checkin.ackTime || checkin.ack_time || '',
                        ack_by: checkin.ackBy || checkin.ack_by || '',
                        out_time: checkin.outTime || checkin.out_time || '',
                        out_by: checkin.outBy || checkin.out_by || '',
                        comment: checkin.comment || '',
                        source: checkin.source || 'Kiosk'
                    };
                    
                    // Use upsert to handle both new and existing records
                    const { error } = await this.supabase
                        .from('patient_checkins')
                        .upsert(cloudData, { 
                            onConflict: 'id',
                            ignoreDuplicates: false 
                        });
                    
                    if (error) {
                        console.error(`❌ Failed to sync ${checkin.name}:`, error);
                        errorCount++;
                    } else {
                        successCount++;
                    }
                } catch (err) {
                    console.error(`❌ Error syncing ${checkin.name}:`, err);
                    errorCount++;
                }
            }
            
            console.log(`✅ Sync complete: ${successCount} success, ${errorCount} errors`);
            return { successCount, errorCount };
            
        } catch (error) {
            console.error('❌ Push to cloud failed:', error);
            throw error;
        }
    },
    
    // Fix field updates to actually sync
    async updateCheckin(id, updates) {
        try {
            // Update localStorage first
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const index = allCheckins.findIndex(c => c.id === id);
            
            if (index !== -1) {
                allCheckins[index] = { ...allCheckins[index], ...updates };
                localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
            }
            
            // Map fields for cloud update
            const cloudUpdates = {};
            if (updates.name !== undefined) cloudUpdates.name = updates.name;
            if (updates.phone !== undefined) cloudUpdates.phone = updates.phone;
            if (updates.reason !== undefined) cloudUpdates.reason = updates.reason;
            if (updates.subReason !== undefined) cloudUpdates.sub_reason = updates.subReason;
            if (updates.status !== undefined) cloudUpdates.status = updates.status;
            if (updates.ackTime !== undefined) cloudUpdates.ack_time = updates.ackTime;
            if (updates.ackBy !== undefined) cloudUpdates.ack_by = updates.ackBy;
            if (updates.outTime !== undefined) cloudUpdates.out_time = updates.outTime;
            if (updates.outBy !== undefined) cloudUpdates.out_by = updates.outBy;
            if (updates.comment !== undefined) cloudUpdates.comment = updates.comment;
            
            // Push to cloud with retry
            let retries = 3;
            while (retries > 0) {
                const { error } = await this.supabase
                    .from('patient_checkins')
                    .update(cloudUpdates)
                    .eq('id', id);
                
                if (!error) {
                    console.log(`✅ Synced update for ${id} to cloud`);
                    return true;
                }
                
                console.warn(`⚠️ Sync failed, retries left: ${retries - 1}`, error);
                retries--;
                await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second before retry
            }
            
            throw new Error('Failed to sync after 3 retries');
            
        } catch (error) {
            console.error('❌ Update sync failed:', error);
            // Show user-visible error
            alert(`Failed to sync changes to cloud. Please check your connection and try again.`);
            throw error;
        }
    },
    
    // Load data from cloud to localStorage (for recovery)
    async pullFromCloud(date) {
        try {
            const { data, error } = await this.supabase
                .from('patient_checkins')
                .select('*')
                .eq('date_in', date)
                .order('time_in', { ascending: true });
            
            if (error) throw error;
            
            console.log(`📥 Pulled ${data.length} records from cloud for ${date}`);
            
            // Merge with existing localStorage data
            const existingCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const existingIds = new Set(existingCheckins.map(c => c.id));
            
            // Add cloud records that don't exist locally
            data.forEach(cloudRecord => {
                if (!existingIds.has(cloudRecord.id)) {
                    existingCheckins.push({
                        id: cloudRecord.id,
                        name: cloudRecord.name,
                        phone: cloudRecord.phone,
                        dateIn: cloudRecord.date_in,
                        timeIn: cloudRecord.time_in,
                        firstVisit: cloudRecord.first_visit,
                        reason: cloudRecord.reason,
                        subReason: cloudRecord.sub_reason,
                        status: cloudRecord.status,
                        location: cloudRecord.location,
                        ackTime: cloudRecord.ack_time,
                        ackBy: cloudRecord.ack_by,
                        outTime: cloudRecord.out_time,
                        outBy: cloudRecord.out_by,
                        comment: cloudRecord.comment,
                        source: cloudRecord.source
                    });
                }
            });
            
            localStorage.setItem('allCheckins', JSON.stringify(existingCheckins));
            console.log(`✅ Merged cloud data into localStorage`);
            
            return data;
            
        } catch (error) {
            console.error('❌ Pull from cloud failed:', error);
            throw error;
        }
    }
};

// 3. Replace broken sync with fixed version
if (window.checkinCloudSync) {
    console.log('🔄 Replacing broken sync system...');
    window.checkinCloudSync.updateCheckin = window.fixedCloudSync.updateCheckin.bind(window.fixedCloudSync);
}

// 4. Initialize fixed sync
window.fixedCloudSync.init();

// 5. Add recovery functions to window for easy access
window.syncAllToCloud = () => window.fixedCloudSync.pushAllLocalToCloud();
window.pullFromCloud = (date) => window.fixedCloudSync.pullFromCloud(date);

console.log('✅ SYNC FIX COMPLETE - Available commands:');
console.log('   - syncAllToCloud() : Push all local data to cloud');
console.log('   - pullFromCloud("2025-08-05") : Pull specific date from cloud');
console.log('   - fixedCloudSync.updateCheckin(id, updates) : Sync individual updates');