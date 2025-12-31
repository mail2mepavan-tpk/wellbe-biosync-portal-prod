// Unified Sync System for Be Well
// Replaces all conflicting sync systems with one reliable solution

class UnifiedSyncSystem {
    constructor() {
        this.supabase = null;
        this.location = null;
        this.syncChannel = null;
        this.isInitialized = false;
        this.lastSyncTime = null;
        this.syncQueue = [];
        this.isSyncing = false;
        
        // Disable all other sync systems
        this.disableConflictingSystems();
    }
    
    disableConflictingSystems() {
        // Stop all existing sync intervals
        const intervals = ['syncInterval', 'cleanupInterval', 'pollingInterval', 'realtimeInterval'];
        intervals.forEach(name => {
            if (window[name]) {
                clearInterval(window[name]);
                console.log(`✅ Disabled ${name}`);
            }
        });
        
        // Disable other sync managers
        if (window.syncManager) {
            window.syncManager.stopSync?.();
            window.syncManager = null;
        }
        if (window.cloudSync) {
            window.cloudSync.stopSync?.();
            window.cloudSync = null;
        }
        if (window.realtimeManager) {
            window.realtimeManager.disconnect?.();
            window.realtimeManager = null;
        }
        
        console.log('✅ All conflicting sync systems disabled');
    }
    
    async init() {
        try {
            // Get location
            this.location = this.getLocation();
            if (!this.location) {
                throw new Error('Location not set');
            }
            
            // Initialize Supabase
            const { createClient } = supabase;
            this.supabase = createClient(
                'https://zlmnxqyzyehvpudhrmrc.supabase.co',
                'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpsbW54cXl6eWVodnB1ZGhybXJjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzcwNzI5MjMsImV4cCI6MjA1MjY0ODkyM30.rOZ0bK4njQP9Ntu8qNLDa64YaY4dLOmFJhOsJmTGhb8'
            );
            
            // Set up real-time sync
            await this.setupRealtimeSync();
            
            // Initial sync
            await this.syncWithCloud();
            
            // Set up periodic sync (every 10 seconds as backup)
            setInterval(() => this.syncWithCloud(), 10000);
            
            this.isInitialized = true;
            this.showSyncStatus('✅ Unified sync system active', 'success');
            
            console.log('✅ Unified sync system initialized');
            
        } catch (error) {
            console.error('Failed to initialize unified sync:', error);
            this.showSyncStatus('❌ Sync initialization failed', 'error');
        }
    }
    
    async setupRealtimeSync() {
        // Subscribe to real-time changes
        this.syncChannel = this.supabase
            .channel('checkins-realtime')
            .on('postgres_changes', 
                { 
                    event: '*', 
                    schema: 'public', 
                    table: 'checkins',
                    filter: `location=eq.${this.location}`
                }, 
                async (payload) => {
                    console.log('📡 Real-time update received:', payload);
                    await this.handleRealtimeUpdate(payload);
                }
            )
            .subscribe((status) => {
                console.log('📡 Realtime subscription status:', status);
            });
    }
    
    async handleRealtimeUpdate(payload) {
        const { eventType, new: newRecord, old: oldRecord } = payload;
        
        // Don't process our own changes
        if (newRecord?.last_sync_id === this.getDeviceId()) {
            return;
        }
        
        switch (eventType) {
            case 'INSERT':
                await this.handleRemoteInsert(newRecord);
                break;
            case 'UPDATE':
                await this.handleRemoteUpdate(newRecord);
                break;
            case 'DELETE':
                await this.handleRemoteDelete(oldRecord);
                break;
        }
        
        // Refresh the display
        if (window.loadTodaysCheckins) {
            window.loadTodaysCheckins();
        }
    }
    
    async handleRemoteInsert(record) {
        // Add to local storage
        const checkins = this.getLocalCheckins();
        const exists = checkins.find(c => c.id === record.id);
        
        if (!exists) {
            checkins.push(record);
            this.saveLocalCheckins(checkins);
            this.showSyncStatus('📥 New patient synced', 'info');
        }
    }
    
    async handleRemoteUpdate(record) {
        // Update in local storage
        const checkins = this.getLocalCheckins();
        const index = checkins.findIndex(c => c.id === record.id);
        
        if (index >= 0) {
            // Only update if remote is newer
            const localTime = new Date(checkins[index].updated_at || checkins[index].timestamp);
            const remoteTime = new Date(record.updated_at);
            
            if (remoteTime > localTime) {
                checkins[index] = record;
                this.saveLocalCheckins(checkins);
                this.showSyncStatus('📥 Patient info updated', 'info');
            }
        } else {
            // Doesn't exist locally, add it
            checkins.push(record);
            this.saveLocalCheckins(checkins);
        }
    }
    
    async handleRemoteDelete(record) {
        // Remove from local storage
        const checkins = this.getLocalCheckins();
        const filtered = checkins.filter(c => c.id !== record.id);
        
        if (filtered.length < checkins.length) {
            this.saveLocalCheckins(filtered);
            this.showSyncStatus('📥 Patient removed', 'info');
        }
    }
    
    async syncWithCloud() {
        if (this.isSyncing || !this.isInitialized) return;
        
        try {
            this.isSyncing = true;
            
            // Get local and cloud data
            const localCheckins = this.getLocalCheckins();
            const today = new Date().toISOString().split('T')[0];
            
            const { data: cloudCheckins, error } = await this.supabase
                .from('checkins')
                .select('*')
                .eq('location', this.location)
                .gte('timestamp', today + 'T00:00:00')
                .order('timestamp', { ascending: false });
                
            if (error) throw error;
            
            // Process updates
            await this.processSync(localCheckins, cloudCheckins || []);
            
            this.lastSyncTime = new Date();
            
        } catch (error) {
            console.error('Sync failed:', error);
            this.showSyncStatus('❌ Sync failed', 'error');
        } finally {
            this.isSyncing = false;
        }
    }
    
    async processSync(localData, cloudData) {
        const localMap = new Map(localData.map(item => [item.id, item]));
        const cloudMap = new Map(cloudData.map(item => [item.id, item]));
        
        // Find items to push to cloud
        for (const [id, localItem] of localMap) {
            const cloudItem = cloudMap.get(id);
            
            if (!cloudItem) {
                // New local item, push to cloud
                await this.pushToCloud(localItem);
            } else {
                // Compare timestamps
                const localTime = new Date(localItem.updated_at || localItem.timestamp);
                const cloudTime = new Date(cloudItem.updated_at || cloudItem.timestamp);
                
                if (localTime > cloudTime) {
                    // Local is newer, update cloud
                    await this.updateInCloud(localItem);
                }
            }
        }
        
        // Find items to pull from cloud
        for (const [id, cloudItem] of cloudMap) {
            const localItem = localMap.get(id);
            
            if (!localItem) {
                // New cloud item, add locally
                this.handleRemoteInsert(cloudItem);
            }
        }
        
        // Handle deletions (items marked as deleted in cloud)
        const deletedInCloud = cloudData.filter(item => item.deleted === true);
        for (const item of deletedInCloud) {
            this.handleRemoteDelete(item);
        }
    }
    
    async pushToCloud(checkin) {
        try {
            const dataToSync = {
                ...checkin,
                location: this.location,
                updated_at: new Date().toISOString(),
                last_sync_id: this.getDeviceId()
            };
            
            const { error } = await this.supabase
                .from('checkins')
                .upsert(dataToSync, { onConflict: 'id' });
                
            if (error) throw error;
            
            console.log('✅ Pushed to cloud:', checkin.name);
            
        } catch (error) {
            console.error('Failed to push to cloud:', error);
        }
    }
    
    async updateInCloud(checkin) {
        try {
            const { error } = await this.supabase
                .from('checkins')
                .update({
                    ...checkin,
                    updated_at: new Date().toISOString(),
                    last_sync_id: this.getDeviceId()
                })
                .eq('id', checkin.id);
                
            if (error) throw error;
            
            console.log('✅ Updated in cloud:', checkin.name);
            
        } catch (error) {
            console.error('Failed to update in cloud:', error);
        }
    }
    
    async deleteFromCloud(checkinId) {
        try {
            // Soft delete - mark as deleted
            const { error } = await this.supabase
                .from('checkins')
                .update({ 
                    deleted: true,
                    updated_at: new Date().toISOString(),
                    last_sync_id: this.getDeviceId()
                })
                .eq('id', checkinId);
                
            if (error) throw error;
            
            console.log('✅ Deleted from cloud:', checkinId);
            
        } catch (error) {
            console.error('Failed to delete from cloud:', error);
        }
    }
    
    // Helper methods
    getLocation() {
        const locationElement = document.querySelector('.location-display');
        return locationElement?.textContent?.trim() || 
               localStorage.getItem('selectedLocation') || 
               'Birmingham';
    }
    
    getDeviceId() {
        let deviceId = localStorage.getItem('deviceId');
        if (!deviceId) {
            deviceId = 'device_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('deviceId', deviceId);
        }
        return deviceId;
    }
    
    getLocalCheckins() {
        const key = `checkins_${this.location}_${new Date().toISOString().split('T')[0]}`;
        return JSON.parse(localStorage.getItem(key) || '[]');
    }
    
    saveLocalCheckins(checkins) {
        const key = `checkins_${this.location}_${new Date().toISOString().split('T')[0]}`;
        localStorage.setItem(key, JSON.stringify(checkins));
    }
    
    showSyncStatus(message, type = 'info') {
        const colors = {
            success: '#22c55e',
            error: '#ef4444',
            info: '#3b82f6',
            warning: '#f59e0b'
        };
        
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: ${colors[type]};
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
            z-index: 10000;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 14px;
            animation: slideIn 0.3s ease-out;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUnifiedSync);
} else {
    initUnifiedSync();
}

async function initUnifiedSync() {
    // Create global instance
    window.unifiedSync = new UnifiedSyncSystem();
    await window.unifiedSync.init();
    
    // Override existing sync functions
    window.syncToCloud = async (checkin) => {
        await window.unifiedSync.pushToCloud(checkin);
    };
    
    window.deleteFromCloud = async (checkinId) => {
        await window.unifiedSync.deleteFromCloud(checkinId);
    };
    
    window.updateInCloud = async (checkin) => {
        await window.unifiedSync.updateInCloud(checkin);
    };
    
    console.log('✅ Unified sync system ready');
}

// Add animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);