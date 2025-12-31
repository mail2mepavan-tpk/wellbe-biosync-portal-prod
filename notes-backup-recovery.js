// Emergency Notes Backup and Recovery System
// This runs on the notes page to ensure notes are never lost

(function() {
    // Function to backup notes to multiple locations
    function backupNotes() {
        // Check all possible localStorage keys
        const possibleKeys = [
            'bewell_staff_notes',
            'staffNotes',
            'notes',
            'bewellNotes',
            'staff_notes',
            'wellbe_notes'
        ];
        
        let foundNotes = [];
        
        // Find notes in any location
        for (const key of possibleKeys) {
            const data = localStorage.getItem(key);
            if (data) {
                try {
                    const parsed = JSON.parse(data);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        console.log(`Found ${parsed.length} notes in ${key}`);
                        foundNotes = [...foundNotes, ...parsed];
                    }
                } catch (e) {
                    console.error(`Error parsing ${key}:`, e);
                }
            }
        }
        
        if (foundNotes.length > 0) {
            // Remove duplicates based on ID
            const uniqueNotes = Array.from(new Map(foundNotes.map(note => [note.id, note])).values());
            
            // Save to all standard locations
            const backupData = JSON.stringify(uniqueNotes);
            localStorage.setItem('bewell_staff_notes', backupData);
            localStorage.setItem('staffNotes', backupData);
            localStorage.setItem('notes_backup_' + new Date().toISOString().split('T')[0], backupData);
            
            // Also save to sessionStorage as extra backup
            sessionStorage.setItem('notes_emergency_backup', backupData);
            
            console.log(`✅ Backed up ${uniqueNotes.length} notes to multiple locations`);
            
            // Create downloadable backup
            const blob = new Blob([backupData], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `notes-backup-${new Date().toISOString().split('T')[0]}.json`;
            
            // Don't auto-download, but make it available
            window.notesBackupURL = url;
            console.log('📥 Notes backup available for download at window.notesBackupURL');
            
            return uniqueNotes;
        }
        
        return [];
    }
    
    // Function to restore notes from backup
    function restoreNotes() {
        const backup = sessionStorage.getItem('notes_emergency_backup') || 
                      localStorage.getItem('notes_backup_' + new Date().toISOString().split('T')[0]);
        
        if (backup) {
            localStorage.setItem('bewell_staff_notes', backup);
            localStorage.setItem('staffNotes', backup);
            console.log('✅ Notes restored from backup');
            return true;
        }
        return false;
    }
    
    // Auto-backup on page load
    window.addEventListener('DOMContentLoaded', () => {
        console.log('🛡️ Notes backup system activated');
        const backedUpNotes = backupNotes();
        
        if (backedUpNotes.length === 0) {
            console.log('⚠️ No notes found, attempting restore from backup...');
            if (restoreNotes()) {
                location.reload(); // Reload to show restored notes
            }
        }
    });
    
    // Backup before page unload
    window.addEventListener('beforeunload', () => {
        backupNotes();
    });
    
    // Make functions globally available
    window.emergencyBackupNotes = backupNotes;
    window.emergencyRestoreNotes = restoreNotes;
    
    // Add recovery button to page
    const addRecoveryButton = () => {
        const button = document.createElement('button');
        button.innerHTML = '🚨 Emergency Note Recovery';
        button.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 20px;
            background: red;
            color: white;
            padding: 10px 20px;
            border: none;
            border-radius: 6px;
            font-weight: bold;
            cursor: pointer;
            z-index: 9999;
        `;
        button.onclick = () => {
            if (restoreNotes()) {
                alert('Notes restored from backup! Page will reload.');
                location.reload();
            } else {
                alert('No backup found. Opening recovery scanner...');
                window.open('EMERGENCY-RECOVERY.html', '_blank');
            }
        };
        document.body.appendChild(button);
    };
    
    // Add button after DOM loads
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addRecoveryButton);
    } else {
        addRecoveryButton();
    }
})();