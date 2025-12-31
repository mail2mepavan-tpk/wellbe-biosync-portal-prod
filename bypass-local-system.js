/**
 * Bypass Local System - Forces dashboard to use cloud data
 * This completely replaces the local-only behavior
 */

console.log('🚀 Bypass Local System Loading...');

// Wait for the page to load
window.addEventListener('load', function() {
    console.log('🔄 Bypassing local system, forcing cloud sync...');
    
    // Remove the local-only mode flag
    localStorage.removeItem('LOCAL_ONLY_MODE');
    localStorage.setItem('CLOUD_SYNC_ENABLED', 'true');
    
    // Override the loadCheckins function completely
    window.loadCheckins = async function() {
        console.log('☁️ Loading check-ins from CLOUD...');
        
        const date = document.getElementById('dateSelect')?.value || new Date().toLocaleDateString('en-CA');
        const location = localStorage.getItem('selectedLocation') || 'Birmingham';
        
        try {
            const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
            const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
            
            const url = `${SUPABASE_URL}/rest/v1/patient_check_ins?created_at=gte.${date}T00:00:00&created_at=lt.${date}T23:59:59&location=eq.${location}&order=created_at.desc`;
            
            const response = await fetch(url, {
                headers: {
                    'apikey': SUPABASE_KEY,
                    'Authorization': `Bearer ${SUPABASE_KEY}`
                }
            });
            
            if (!response.ok) {
                console.error('Failed to load from cloud:', response.status);
                return;
            }
            
            const cloudCheckins = await response.json();
            console.log(`☁️ Loaded ${cloudCheckins.length} check-ins from cloud`);
            
            // Convert to local format
            const localFormat = cloudCheckins.map(cloudCheckin => ({
                id: cloudCheckin.id,
                name: cloudCheckin.patient_name,
                phone: '',
                firstVisit: 'NO',
                reason: cloudCheckin.service_type,
                dateIn: date,
                date_in: date,
                timeIn: new Date(cloudCheckin.check_in_time).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                }),
                location: cloudCheckin.location,
                status: cloudCheckin.status || 'waiting',
                timestamp: cloudCheckin.created_at,
                source: 'Kiosk',
                ackTime: cloudCheckin.check_out_time ? new Date(cloudCheckin.check_out_time).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                }) : '',
                ackBy: cloudCheckin.provider || '',
                outTime: '',
                outBy: '',
                comment: ''
            }));
            
            // Update localStorage with cloud data
            const existingLocal = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const otherDates = existingLocal.filter(c => c.dateIn !== date && c.date_in !== date);
            const merged = [...otherDates, ...localFormat];
            localStorage.setItem('allCheckins', JSON.stringify(merged));
            
            // Display the cloud data
            if (window.processCheckins) {
                window.processCheckins(localFormat);
            }
            
            // Update any status text
            document.querySelectorAll('h3, .status-text').forEach(el => {
                if (el.textContent.includes('PURE LOCAL SYSTEM') || el.textContent.includes('LOCAL ONLY')) {
                    el.innerHTML = '<i class="fas fa-cloud"></i> CLOUD SYNC ACTIVE - ' + location;
                }
            });
            
        } catch (error) {
            console.error('Error loading from cloud:', error);
        }
    };
    
    // Set the filter to "All Patients Today"
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.value = 'all-today';
    }
    
    // Trigger initial load
    if (window.loadCheckins) {
        window.loadCheckins();
    }
    
    // Set up auto-refresh
    setInterval(() => {
        if (window.loadCheckins) {
            window.loadCheckins();
        }
    }, 5000); // Every 5 seconds
});

console.log('✅ Bypass Local System Ready!');