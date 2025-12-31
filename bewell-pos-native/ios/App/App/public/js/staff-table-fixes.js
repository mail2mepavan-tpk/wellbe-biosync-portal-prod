// Fix staff table display issues
(function() {
    console.log('Staff table fixes loading...');
    
    // Override loadStaffSettings function to fix display issues
    const originalLoadStaffSettings = window.loadStaffSettings;
    window.loadStaffSettings = async function() {
        const content = document.getElementById('settingsContent');
        const user = JSON.parse(localStorage.getItem('bewell_user') || '{}');
        const location = user.location || 'Birmingham';
        
        // Load all staff from database
        const { data: allStaff, error } = await supabase
            .from('staff_members')
            .select('*')
            .eq('location', location)
            .order('first_name');
        
        let html = `
            <div style="margin-bottom: 2rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <h3 style="margin: 0;">Staff Management - ${location}</h3>
                    <button class="btn btn-primary" onclick="showAddStaff()">
                        <i class="fas fa-plus"></i> Add New Staff Member
                    </button>
                </div>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f5f5f5;">
                                <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0;">Name</th>
                                <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0;">Role</th>
                                <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0;">Email</th>
                                <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0; white-space: nowrap;">Phone</th>
                                <th style="padding: 0.75rem; text-align: center; border-bottom: 2px solid #e0e0e0;">Active</th>
                                <th style="padding: 0.75rem; text-align: right; border-bottom: 2px solid #e0e0e0;">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            if (allStaff && allStaff.length > 0) {
                allStaff.forEach(staff => {
                    html += `
                        <tr>
                            <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; white-space: nowrap;">
                                ${staff.first_name} ${staff.last_name}
                            </td>
                            <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0;">${staff.role || ''}</td>
                            <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0;">${staff.email || ''}</td>
                            <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; white-space: nowrap;">${formatPhone(staff.phone) || ''}</td>
                            <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; text-align: center;">
                                <input type="checkbox" ${staff.is_active ? 'checked' : ''} 
                                    onchange="toggleStaffActive('${staff.id}', this.checked)">
                            </td>
                            <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; text-align: right; white-space: nowrap;">
                                <button class="btn-icon" onclick="editStaff('${staff.id}')" 
                                    style="padding: 0.3rem 0.5rem; font-size: 0.7rem; margin-right: 0.2rem; background: #6B46C1; color: white; border: none; border-radius: 3px; cursor: pointer;"
                                    title="Edit">
                                    <i class="fas fa-edit" style="font-size: 0.65rem;"></i> Edit
                                </button>
                                <button class="btn-icon" onclick="deleteStaff('${staff.id}', '${staff.first_name} ${staff.last_name}')" 
                                    style="padding: 0.3rem 0.5rem; font-size: 0.7rem; background: #ef4444; color: white; border: none; border-radius: 3px; cursor: pointer;"
                                    title="Delete">
                                    <i class="fas fa-trash" style="font-size: 0.65rem;"></i> Delete
                                </button>
                            </td>
                        </tr>
                    `;
                });
            } else {
                html += `
                    <tr>
                        <td colspan="6" style="padding: 2rem; text-align: center; color: #657;">
                            No staff members found. Click "Add New Staff Member" to get started.
                        </td>
                    </tr>
                `;
            }
            
            html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        
        content.innerHTML = html;
    };
    
    // Format phone number to be on one line
    window.formatPhone = function(phone) {
        if (!phone) return '';
        // Remove all non-numeric characters
        const cleaned = phone.replace(/\D/g, '');
        // Format as xxx-xxx-xxxx
        if (cleaned.length === 10) {
            return cleaned.slice(0, 3) + '-' + cleaned.slice(3, 6) + '-' + cleaned.slice(6);
        }
        return phone;
    };
    
    console.log('Staff table fixes loaded!');
})();