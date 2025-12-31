// Notes Cloud Backup System
// Provides manual export/import functionality for notes data

window.NotesBackup = {
    // Export all notes to JSON file
    async exportNotes(supabase, username) {
        try {
            console.log('📥 Starting notes export...');
            
            // Fetch all notes from Supabase
            const { data, error } = await supabase
                .from('notes')
                .select('*')
                .eq('user_id', username)
                .order('created_at', { ascending: false });
            
            if (error) {
                console.error('❌ Export error:', error);
                alert('Failed to export notes. Please try again.');
                return;
            }
            
            // Create backup object
            const backup = {
                version: '1.0',
                exportDate: new Date().toISOString(),
                user: username,
                noteCount: data.length,
                notes: data
            };
            
            // Create and download file
            const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `be-well-notes-backup-${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);
            
            console.log(`✅ Successfully exported ${data.length} notes`);
            alert(`Successfully exported ${data.length} notes to file`);
        } catch (error) {
            console.error('❌ Export failed:', error);
            alert('Failed to export notes. Please try again.');
        }
    },
    
    // Import notes from JSON file
    async importNotes(supabase, username, file) {
        try {
            console.log('📤 Starting notes import...');
            
            const text = await file.text();
            const backup = JSON.parse(text);
            
            if (!backup.notes || !Array.isArray(backup.notes)) {
                throw new Error('Invalid backup file format');
            }
            
            let imported = 0;
            let skipped = 0;
            
            for (const note of backup.notes) {
                try {
                    // Check if note already exists
                    const { data: existing } = await supabase
                        .from('notes')
                        .select('id')
                        .eq('user_id', username)
                        .eq('title', note.title)
                        .eq('content', note.content)
                        .single();
                    
                    if (existing) {
                        skipped++;
                        continue;
                    }
                    
                    // Import the note
                    const { error } = await supabase
                        .from('notes')
                        .insert({
                            user_id: username,
                            title: note.title,
                            content: note.content,
                            color: note.color || 'yellow',
                            created_at: note.created_at || new Date().toISOString(),
                            is_deleted: note.is_deleted || false
                        });
                    
                    if (error) {
                        console.error('Failed to import note:', error);
                    } else {
                        imported++;
                    }
                } catch (e) {
                    console.error('Import error:', e);
                }
            }
            
            console.log(`✅ Import complete: ${imported} imported, ${skipped} skipped`);
            alert(`Import complete:\n${imported} notes imported\n${skipped} duplicates skipped`);
            
            return true;
        } catch (error) {
            console.error('❌ Import failed:', error);
            alert('Failed to import notes. Please check the file format.');
            return false;
        }
    },
    
    // Add backup/restore UI to notes page
    addBackupUI() {
        const container = document.querySelector('.notes-actions');
        if (!container) return;
        
        // Add export button
        const exportBtn = document.createElement('button');
        exportBtn.className = 'btn';
        exportBtn.innerHTML = '<i class="fas fa-download"></i> Export Notes';
        exportBtn.onclick = async () => {
            if (window.supabase && window.currentUser) {
                await this.exportNotes(window.supabase, window.currentUser.username);
            } else {
                alert('Please wait for the page to fully load');
            }
        };
        
        // Add import button
        const importBtn = document.createElement('button');
        importBtn.className = 'btn';
        importBtn.innerHTML = '<i class="fas fa-upload"></i> Import Notes';
        importBtn.onclick = () => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            input.onchange = async (e) => {
                const file = e.target.files[0];
                if (file && window.supabase && window.currentUser) {
                    const success = await this.importNotes(window.supabase, window.currentUser.username, file);
                    if (success) {
                        // Reload notes
                        if (window.loadNotes) {
                            await window.loadNotes();
                        }
                    }
                }
            };
            input.click();
        };
        
        container.appendChild(exportBtn);
        container.appendChild(importBtn);
    }
};

// Auto-add backup UI when page loads
window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        window.NotesBackup.addBackupUI();
    }, 1000);
});