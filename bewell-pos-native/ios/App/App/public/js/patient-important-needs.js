// Patient Important Needs Management System
// Safe implementation that extends the existing notes system without breaking it

// Add important need function
window.addImportantNeed = async function(patientId) {
    const textarea = document.getElementById(`important-need-textarea-${patientId}`);
    const initialsInput = document.getElementById(`important-need-initials-${patientId}`);
    const needText = textarea.value.trim();
    const userName = initialsInput.value.trim();
    
    if (!needText) {
        showToast('Please enter an important need', 'error');
        return;
    }
    
    if (!userName) {
        showToast('Please enter your name or initials', 'error');
        initialsInput.focus();
        return;
    }
    
    try {
        // Check existing count of active important needs
        const { data: existingNeeds, error: countError } = await supabase
            .from('master_patient_notes')
            .select('id')
            .eq('patient_id', patientId)
            .eq('is_important_need', true)
            .eq('need_completed', false);
        
        if (countError) throw countError;
        
        if (existingNeeds && existingNeeds.length >= 3) {
            showToast('Maximum of 3 active important needs allowed per patient', 'error');
            return;
        }
        
        // Store the name for next time
        localStorage.setItem('important_needs_last_name', userName);
        
        // Create the important need
        const { data, error } = await supabase
            .from('master_patient_notes')
            .insert({
                patient_id: patientId,
                note_text: needText,
                note_type: 'Important Need',
                created_by: userName,
                created_at: new Date().toISOString(),
                is_important_need: true,
                need_completed: false
            })
            .select()
            .single();
        
        if (error) throw error;
        
        // Clear the textarea
        textarea.value = '';
        
        // Reload important needs display
        await loadImportantNeeds(patientId);
        
        showToast('Important need added successfully', 'success');
        
        // Log activity
        await logActivity('important_need_added', patientId, {
            need_id: data.id,
            need_text: needText
        });
        
    } catch (error) {
        console.error('Error adding important need:', error);
        showToast('Failed to add important need: ' + error.message, 'error');
    }
};

// Mark important need as completed
window.completeImportantNeed = async function(needId, patientId) {
    try {
        const userName = localStorage.getItem('userName') || 'Staff';
        
        const { error } = await supabase
            .from('master_patient_notes')
            .update({
                need_completed: true,
                need_completed_date: new Date().toISOString(),
                need_completed_by: userName
            })
            .eq('id', needId);
        
        if (error) throw error;
        
        // Reload important needs display
        await loadImportantNeeds(patientId);
        
        showToast('Need marked as completed', 'success');
        
        // Log activity
        await logActivity('important_need_completed', patientId, {
            need_id: needId,
            completed_by: userName
        });
        
    } catch (error) {
        console.error('Error completing important need:', error);
        showToast('Failed to complete need: ' + error.message, 'error');
    }
};

// Delete important need
window.deleteImportantNeed = async function(needId, patientId) {
    if (!confirm('Are you sure you want to delete this important need?')) {
        return;
    }
    
    try {
        const { error } = await supabase
            .from('master_patient_notes')
            .delete()
            .eq('id', needId);
        
        if (error) throw error;
        
        // Reload important needs display
        await loadImportantNeeds(patientId);
        
        showToast('Important need deleted', 'success');
        
    } catch (error) {
        console.error('Error deleting important need:', error);
        showToast('Failed to delete need: ' + error.message, 'error');
    }
};

// Load important needs for a patient
window.loadImportantNeeds = async function(patientId) {
    const container = document.getElementById(`important-needs-list-${patientId}`);
    if (!container) return;
    
    try {
        const { data: needs, error } = await supabase
            .from('master_patient_notes')
            .select('*')
            .eq('patient_id', patientId)
            .eq('is_important_need', true)
            .order('need_completed', { ascending: true })
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        if (!needs || needs.length === 0) {
            container.innerHTML = '<p style="color: #657; margin: 5px 0; font-style: italic;">No important needs recorded.</p>';
            return;
        }
        
        // Separate active and completed needs
        const activeNeeds = needs.filter(n => !n.need_completed);
        const completedNeeds = needs.filter(n => n.need_completed);
        
        let html = '';
        
        // Active needs first
        if (activeNeeds.length > 0) {
            html += '<div style="margin-bottom: 15px;">';
            html += '<h5 style="color: #dc2626; font-size: 0.85rem; margin-bottom: 8px;">Active Needs (' + activeNeeds.length + '/3)</h5>';
            activeNeeds.forEach((need, index) => {
                const date = new Date(need.created_at).toLocaleString();
                html += `
                    <div style="background: #fee2e2; border: 1px solid #fca5a5; padding: 10px; border-radius: 6px; margin-bottom: 8px;">
                        <div style="display: flex; justify-content: space-between; align-items: start; gap: 10px;">
                            <div style="flex: 1;">
                                <div style="color: #7f1d1d; font-weight: 500;">${need.note_text}</div>
                                <div style="font-size: 0.75rem; color: #991b1b; margin-top: 4px;">
                                    Added by ${need.created_by} on ${date}
                                </div>
                            </div>
                            <div style="display: flex; gap: 5px; align-items: center;">
                                <button onclick="completeImportantNeed('${need.id}', '${patientId}')" 
                                        class="btn btn-sm" 
                                        style="background: #22c55e; color: white; padding: 4px 8px; font-size: 0.75rem;"
                                        title="Mark as completed">
                                    <i class="fas fa-check"></i>
                                </button>
                                <button onclick="deleteImportantNeed('${need.id}', '${patientId}')" 
                                        class="btn btn-sm" 
                                        style="background: #ef4444; color: white; padding: 4px 8px; font-size: 0.75rem;"
                                        title="Delete need">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });
            html += '</div>';
        }
        
        // Completed needs
        if (completedNeeds.length > 0) {
            html += '<div>';
            html += '<h5 style="color: #059669; font-size: 0.85rem; margin-bottom: 8px;">Completed Needs</h5>';
            completedNeeds.forEach(need => {
                const createdDate = new Date(need.created_at).toLocaleDateString();
                const completedDate = new Date(need.need_completed_date).toLocaleDateString();
                html += `
                    <div style="background: #f0fdf4; border: 1px solid #86efac; padding: 8px; border-radius: 6px; margin-bottom: 6px; opacity: 0.8;">
                        <div style="text-decoration: line-through; color: #14532d;">${need.note_text}</div>
                        <div style="font-size: 0.7rem; color: #15803d; margin-top: 4px;">
                            Added ${createdDate} • Completed by ${need.need_completed_by} on ${completedDate}
                        </div>
                    </div>
                `;
            });
            html += '</div>';
        }
        
        container.innerHTML = html;
        
    } catch (error) {
        console.error('Error loading important needs:', error);
        container.innerHTML = '<p style="color: #dc2626;">Error loading important needs</p>';
    }
};

// Log activity helper
async function logActivity(action, patientId, details) {
    try {
        await supabase
            .from('activity_logs')
            .insert({
                user_name: localStorage.getItem('userName') || 'System',
                action: action,
                details: JSON.stringify(details),
                patient_id: patientId,
                timestamp: new Date().toISOString()
            });
    } catch (error) {
        console.error('Error logging activity:', error);
    }
}