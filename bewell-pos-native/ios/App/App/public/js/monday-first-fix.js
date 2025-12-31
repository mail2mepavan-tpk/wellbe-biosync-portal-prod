// Fix to ensure Monday is first day of week everywhere
(function() {
    console.log('Monday-first fix loading...');
    
    // Override loadBusinessHours to show Monday first
    const originalLoadBusinessHours = window.loadBusinessHours;
    window.loadBusinessHours = async function() {
        const content = document.getElementById('settingsContent');
        const user = JSON.parse(localStorage.getItem('bewell_user') || '{}');
        const location = user.location || 'Birmingham';
        
        // Load business hours for location
        const { data: hours, error } = await supabase
            .from('business_hours')
            .select('*')
            .eq('location', location)
            .order('day_of_week');
        
        // Reorder days to start with Monday
        const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const dayOrder = [1, 2, 3, 4, 5, 6, 0]; // Monday=1 through Sunday=0
        
        let html = `
            <div style="margin-bottom: 2rem;">
                <h3 style="margin-bottom: 1rem;">Business Hours - ${location}</h3>
                <p style="color: #666; margin-bottom: 1rem;">Set operating hours for each day of the week</p>
            </div>
            <div style="max-height: 400px; overflow-y: auto;">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f5f5f5;">
                            <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0;">Day</th>
                            <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0;">Open Time</th>
                            <th style="padding: 0.75rem; text-align: left; border-bottom: 2px solid #e0e0e0;">Close Time</th>
                            <th style="padding: 0.75rem; text-align: center; border-bottom: 2px solid #e0e0e0;">Closed</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        // Display days in Monday-first order
        for (let i = 0; i < 7; i++) {
            const dayOfWeek = dayOrder[i];
            const dayName = dayNames[i];
            
            const dayHours = hours?.find(h => h.day_of_week === dayOfWeek) || {
                open_time: '08:00',
                close_time: '18:00',
                is_closed: dayOfWeek === 0 // Sunday closed by default
            };
            
            html += `
                <tr>
                    <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; font-weight: 600;">
                        ${dayName}
                    </td>
                    <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0;">
                        <input type="time" id="open_${dayOfWeek}" value="${dayHours.open_time}" 
                            ${dayHours.is_closed ? 'disabled' : ''}
                            style="padding: 0.25rem; border: 1px solid #e0e0e0; border-radius: 4px;">
                    </td>
                    <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0;">
                        <input type="time" id="close_${dayOfWeek}" value="${dayHours.close_time}" 
                            ${dayHours.is_closed ? 'disabled' : ''}
                            style="padding: 0.25rem; border: 1px solid #e0e0e0; border-radius: 4px;">
                    </td>
                    <td style="padding: 0.75rem; border-bottom: 1px solid #e0e0e0; text-align: center;">
                        <input type="checkbox" id="closed_${dayOfWeek}" 
                            ${dayHours.is_closed ? 'checked' : ''}
                            onchange="toggleDayClosed(${dayOfWeek})">
                    </td>
                </tr>
            `;
        }
        
        html += `
                    </tbody>
                </table>
            </div>
            <div style="margin-top: 1.5rem; text-align: right;">
                <button class="btn btn-primary" onclick="saveBusinessHours()">
                    <i class="fas fa-save"></i> Save Business Hours
                </button>
            </div>
        `;
        
        content.innerHTML = html;
    };
    
    // Function to convert time format to 12-hour with AM/PM
    window.formatTime12Hour = function(time24) {
        const [hours, minutes] = time24.split(':').map(Number);
        const period = hours >= 12 ? 'PM' : 'AM';
        const hours12 = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
        return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
    };
    
    console.log('Monday-first fix loaded!');
})();