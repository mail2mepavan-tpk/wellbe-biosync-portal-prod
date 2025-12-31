/**
 * Patient Form Local Backup System
 * Provides failsafe local storage backup for patient forms
 * to prevent data loss during network issues
 */

const PatientFormBackup = {
    // Storage keys prefix to avoid conflicts
    STORAGE_PREFIX: 'bewell_form_backup_',
    MAX_BACKUP_AGE: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
    
    /**
     * Save form data to localStorage as backup
     * @param {string} formType - Type of form (e.g., 'blood_urine_consent')
     * @param {object} formData - Form data to backup
     * @returns {boolean} Success status
     */
    saveBackup: function(formType, formData) {
        try {
            const backupData = {
                formType: formType,
                data: formData,
                timestamp: new Date().toISOString(),
                patientName: `${formData.first_name || ''} ${formData.last_name || ''}`.trim(),
                status: 'pending'
            };
            
            const key = this.STORAGE_PREFIX + formType + '_' + Date.now();
            localStorage.setItem(key, JSON.stringify(backupData));
            
            console.log('Form backup saved:', key);
            return true;
        } catch (error) {
            console.error('Failed to save form backup:', error);
            return false;
        }
    },
    
    /**
     * Mark a backup as successfully submitted
     * @param {string} formType - Type of form
     * @param {object} formData - Form data to match
     */
    markAsSubmitted: function(formType, formData) {
        try {
            const backups = this.getBackups(formType);
            const patientName = `${formData.first_name || ''} ${formData.last_name || ''}`.trim();
            
            backups.forEach(backup => {
                if (backup.data.patientName === patientName && 
                    backup.data.status === 'pending') {
                    backup.data.status = 'submitted';
                    localStorage.setItem(backup.key, JSON.stringify(backup.data));
                }
            });
        } catch (error) {
            console.error('Failed to mark backup as submitted:', error);
        }
    },
    
    /**
     * Get all backups for a specific form type
     * @param {string} formType - Type of form
     * @returns {array} Array of backup objects
     */
    getBackups: function(formType) {
        const backups = [];
        const now = Date.now();
        
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            
            if (key && key.startsWith(this.STORAGE_PREFIX + formType)) {
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    const age = now - new Date(data.timestamp).getTime();
                    
                    // Only return backups less than MAX_BACKUP_AGE old
                    if (age < this.MAX_BACKUP_AGE) {
                        backups.push({ key, data });
                    } else {
                        // Clean up old backups
                        localStorage.removeItem(key);
                    }
                } catch (error) {
                    console.error('Error reading backup:', key, error);
                }
            }
        }
        
        return backups;
    },
    
    /**
     * Get pending (unsubmitted) backups
     * @param {string} formType - Type of form
     * @returns {array} Array of pending backup objects
     */
    getPendingBackups: function(formType) {
        return this.getBackups(formType).filter(b => b.data.status === 'pending');
    },
    
    /**
     * Clear a specific backup
     * @param {string} key - Storage key to remove
     */
    clearBackup: function(key) {
        try {
            localStorage.removeItem(key);
            console.log('Backup cleared:', key);
        } catch (error) {
            console.error('Failed to clear backup:', error);
        }
    },
    
    /**
     * Check if there are any pending backups and notify user
     * @param {string} formType - Type of form
     */
    checkForPendingBackups: function(formType) {
        const pending = this.getPendingBackups(formType);
        
        if (pending.length > 0) {
            const latestBackup = pending[pending.length - 1];
            const data = latestBackup.data;
            
            // Create a non-intrusive notification
            const notification = document.createElement('div');
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: #f59e0b;
                color: white;
                padding: 15px 20px;
                border-radius: 8px;
                box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                z-index: 9999;
                max-width: 350px;
                font-size: 14px;
                line-height: 1.5;
            `;
            
            notification.innerHTML = `
                <div style="font-weight: bold; margin-bottom: 5px;">
                    <i class="fas fa-exclamation-triangle"></i> Unsaved Form Found
                </div>
                <div style="margin-bottom: 10px;">
                    We found an incomplete submission for ${data.patientName} 
                    from ${new Date(data.timestamp).toLocaleString()}.
                </div>
                <div style="display: flex; gap: 10px;">
                    <button onclick="PatientFormBackup.restoreBackup('${latestBackup.key}')" 
                            style="background: white; color: #f59e0b; border: none; padding: 5px 15px; 
                                   border-radius: 4px; cursor: pointer; font-weight: bold;">
                        Restore
                    </button>
                    <button onclick="this.parentElement.parentElement.remove()" 
                            style="background: transparent; color: white; border: 1px solid white; 
                                   padding: 5px 15px; border-radius: 4px; cursor: pointer;">
                        Dismiss
                    </button>
                </div>
            `;
            
            document.body.appendChild(notification);
            
            // Auto-hide after 30 seconds
            setTimeout(() => {
                if (notification.parentElement) {
                    notification.remove();
                }
            }, 30000);
        }
    },
    
    /**
     * Restore a backup to the form
     * @param {string} key - Storage key of backup to restore
     */
    restoreBackup: function(key) {
        try {
            const backup = JSON.parse(localStorage.getItem(key));
            if (!backup || !backup.data) return;
            
            const formData = backup.data;
            
            // Fill in all form fields
            Object.keys(formData).forEach(fieldName => {
                const field = document.getElementById(fieldName.replace(/_/g, '-'));
                if (field && field.type !== 'file') {
                    field.value = formData[fieldName] || '';
                }
            });
            
            // Remove the notification
            const notifications = document.querySelectorAll('div[style*="position: fixed"]');
            notifications.forEach(n => n.remove());
            
            // Show success message
            alert('Form data has been restored. Please review and submit.');
            
            // Mark this backup as restored
            backup.status = 'restored';
            localStorage.setItem(key, JSON.stringify(backup));
            
        } catch (error) {
            console.error('Failed to restore backup:', error);
            alert('Failed to restore form data. Please try again.');
        }
    },
    
    /**
     * Clean up old backups
     */
    cleanupOldBackups: function() {
        const now = Date.now();
        const keysToRemove = [];
        
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            
            if (key && key.startsWith(this.STORAGE_PREFIX)) {
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    const age = now - new Date(data.timestamp).getTime();
                    
                    // Remove backups older than MAX_BACKUP_AGE or already submitted
                    if (age > this.MAX_BACKUP_AGE || data.status === 'submitted') {
                        keysToRemove.push(key);
                    }
                } catch (error) {
                    // Remove corrupted entries
                    keysToRemove.push(key);
                }
            }
        }
        
        keysToRemove.forEach(key => localStorage.removeItem(key));
        
        if (keysToRemove.length > 0) {
            console.log(`Cleaned up ${keysToRemove.length} old form backups`);
        }
    }
};

// Make it globally available
window.PatientFormBackup = PatientFormBackup;

// Clean up old backups when the script loads
if (typeof window !== 'undefined') {
    PatientFormBackup.cleanupOldBackups();
}