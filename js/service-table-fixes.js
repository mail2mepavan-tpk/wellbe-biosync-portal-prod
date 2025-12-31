// Fix service table button sizes to match staff table
(function() {
    console.log('Service table fixes loading...');
    
    // Override loadServicesSettings function to fix button sizes
    const originalLoadServicesSettings = window.loadServicesSettings;
    window.loadServicesSettings = async function() {
        const content = document.getElementById('settingsContent');
        const user = JSON.parse(localStorage.getItem('bewell_user') || '{}');
        const location = user.location || 'Birmingham';
        
        // Load all services
        const { data: services, error } = await supabase
            .from('services')
            .select('*')
            .order('name');
        
        let html = `
            <div style="margin-bottom: 2rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <h3 style="margin: 0;">Service Management</h3>
                    <button class="btn btn-primary" onclick="showAddService()">
                        <i class="fas fa-plus"></i> Add New Service
                    </button>
                </div>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f5f5f5;">
                                <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0;">Service</th>
                                <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0;">Key</th>
                                <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0;">Duration</th>
                                <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0;">Price</th>
                                <th style="padding: 0.75rem; text-align: center; border-bottom: 2px solid #e0e0e0;">Color</th>
                                <th style="padding: 0.75rem; text-align: center; border-bottom: 2px solid #e0e0e0;">Active</th>
                                <th style="padding: 0.75rem; text-align: right; border-bottom: 2px solid #e0e0e0;">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
        `;
        
        if (services && services.length > 0) {
            services.forEach(service => {
                html += `
                    <tr>
                        <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; font-weight: 600;">
                            ${service.name}
                        </td>
                        <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; font-family: monospace; font-size: 0.875rem;">
                            ${service.key}
                        </td>
                        <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0;">
                            ${service.duration_minutes} min
                        </td>
                        <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0;">
                            ${service.price ? '$' + service.price.toFixed(2) : '-'}
                        </td>
                        <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; text-align: center;">
                            <div style="display: inline-block; width: 24px; height: 24px; background: ${service.color}; border-radius: 4px; border: 1px solid #e0e0e0;"></div>
                        </td>
                        <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; text-align: center;">
                            <input type="checkbox" ${service.is_active ? 'checked' : ''} 
                                onchange="toggleServiceActive('${service.id}', this.checked)">
                        </td>
                        <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; text-align: right; white-space: nowrap;">
                            <button class="btn-icon" onclick="editService('${service.id}')" 
                                style="padding: 0.3rem 0.5rem; font-size: 0.7rem; margin-right: 0.2rem; background: #6B46C1; color: white; border: none; border-radius: 3px; cursor: pointer;"
                                title="Edit">
                                <i class="fas fa-edit" style="font-size: 0.65rem;"></i> Edit
                            </button>
                            <button class="btn-icon" onclick="deleteService('${service.id}', '${service.name}')" 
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
                    <td colspan="7" style="padding: 2rem; text-align: center; color: #657;">
                        No services found. Click "Add New Service" to get started.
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
    
    console.log('Service table fixes loaded!');
})();