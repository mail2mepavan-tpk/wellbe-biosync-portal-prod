// Automated backup system for Be Well data
// This runs daily to backup all cloud data

class BeWellBackupSystem {
    constructor() {
        this.backupKey = 'bewell_last_backup';
        this.backupInterval = 24 * 60 * 60 * 1000; // 24 hours
    }

    // Check if backup is needed
    shouldBackup() {
        const lastBackup = localStorage.getItem(this.backupKey);
        if (!lastBackup) return true;
        
        const lastBackupTime = new Date(lastBackup).getTime();
        const now = Date.now();
        
        return (now - lastBackupTime) > this.backupInterval;
    }

    // Create a comprehensive backup
    async createBackup() {
        const backup = {
            timestamp: new Date().toISOString(),
            version: '1.0',
            data: {}
        };

        try {
            // Backup localStorage data
            backup.data.localStorage = this.backupLocalStorage();
            
            // Backup Supabase data if available
            if (window.supabase) {
                backup.data.supabase = await this.backupSupabase();
            }
            
            // Save backup
            this.saveBackup(backup);
            
            // Update last backup time
            localStorage.setItem(this.backupKey, new Date().toISOString());
            
            console.log('✅ Automated backup completed');
            return backup;
        } catch (error) {
            console.error('❌ Backup failed:', error);
            this.notifyBackupFailure(error);
        }
    }

    // Backup all localStorage data
    backupLocalStorage() {
        const data = {};
        const keysToBackup = [
            'staffNotes',
            'bewell_staff_notes',
            'tasks',
            'staff_tasks',
            'created_users',
            'patientCheckins',
            'allOrders',
            'retentionAnalyticsCumulative',
            'weeklyAnalysis',
            'analyticsData'
        ];

        keysToBackup.forEach(key => {
            const value = localStorage.getItem(key);
            if (value) {
                data[key] = value;
            }
        });

        return data;
    }

    // Backup Supabase data
    async backupSupabase() {
        const data = {};
        
        // Define tables to backup
        const tables = ['tasks', 'staff_notes', 'staff'];
        
        for (const table of tables) {
            try {
                const { data: tableData, error } = await window.supabase
                    .from(table)
                    .select('*');
                
                if (!error && tableData) {
                    data[table] = tableData;
                }
            } catch (err) {
                console.error(`Failed to backup ${table}:`, err);
            }
        }
        
        return data;
    }

    // Save backup to multiple locations
    saveBackup(backup) {
        const backupString = JSON.stringify(backup);
        const date = new Date().toISOString().split('T')[0];
        
        // Save to localStorage with date
        localStorage.setItem(`bewell_backup_${date}`, backupString);
        
        // Keep only last 7 backups in localStorage
        this.cleanOldBackups();
        
        // Also save to sessionStorage
        sessionStorage.setItem('bewell_latest_backup', backupString);
        
        // Create downloadable backup
        this.createDownloadableBackup(backup);
    }

    // Clean old backups from localStorage
    cleanOldBackups() {
        const backupKeys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('bewell_backup_')) {
                backupKeys.push(key);
            }
        }
        
        // Sort by date (newest first)
        backupKeys.sort().reverse();
        
        // Keep only the 7 most recent
        if (backupKeys.length > 7) {
            for (let i = 7; i < backupKeys.length; i++) {
                localStorage.removeItem(backupKeys[i]);
            }
        }
    }

    // Create a downloadable backup file
    createDownloadableBackup(backup) {
        const blob = new Blob([JSON.stringify(backup, null, 2)], { 
            type: 'application/json' 
        });
        const url = URL.createObjectURL(blob);
        const date = new Date().toISOString().split('T')[0];
        
        // Store URL for manual download if needed
        window.latestBackupUrl = url;
        window.latestBackupFilename = `bewell-backup-${date}.json`;
    }

    // Restore from backup
    async restoreFromBackup(backupData) {
        try {
            const backup = typeof backupData === 'string' 
                ? JSON.parse(backupData) 
                : backupData;
            
            // Restore localStorage data
            if (backup.data.localStorage) {
                Object.entries(backup.data.localStorage).forEach(([key, value]) => {
                    localStorage.setItem(key, value);
                });
            }
            
            console.log('✅ Backup restored successfully');
            return true;
        } catch (error) {
            console.error('❌ Restore failed:', error);
            return false;
        }
    }

    // Notify about backup failure
    notifyBackupFailure(error) {
        // Log to monitoring service if available
        if (window.Sentry) {
            window.Sentry.captureException(error);
        }
        
        // Show user notification if possible
        if (window.showToast) {
            window.showToast('Automatic backup failed. Please backup manually.', 'error');
        }
    }

    // Manual backup trigger
    triggerManualBackup() {
        return this.createBackup();
    }

    // Download latest backup
    downloadLatestBackup() {
        if (window.latestBackupUrl && window.latestBackupFilename) {
            const a = document.createElement('a');
            a.href = window.latestBackupUrl;
            a.download = window.latestBackupFilename;
            a.click();
        } else {
            // Create new backup and download
            this.createBackup().then(() => {
                if (window.latestBackupUrl) {
                    const a = document.createElement('a');
                    a.href = window.latestBackupUrl;
                    a.download = window.latestBackupFilename;
                    a.click();
                }
            });
        }
    }
}

// Initialize backup system
const backupSystem = new BeWellBackupSystem();

// Check and run backup on page load
document.addEventListener('DOMContentLoaded', () => {
    if (backupSystem.shouldBackup()) {
        console.log('📦 Running automated backup...');
        backupSystem.createBackup();
    }
});

// Run backup before page unload
window.addEventListener('beforeunload', () => {
    // Quick backup of critical data
    const criticalData = {
        timestamp: new Date().toISOString(),
        tasks: localStorage.getItem('tasks'),
        notes: localStorage.getItem('staffNotes'),
        users: localStorage.getItem('created_users')
    };
    sessionStorage.setItem('bewell_critical_backup', JSON.stringify(criticalData));
});

// Export for global use
window.BeWellBackup = backupSystem;