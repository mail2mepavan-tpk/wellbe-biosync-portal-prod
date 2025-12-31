/**
 * Direct Supabase Sync - Simple one-way sync
 * iPad Kiosk → Supabase → Front Desk Dashboard → Supabase
 */

// Direct Supabase configuration
const SUPABASE_CONFIG = {
    url: 'https://atkfcwdmmwayzyixlpum.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
};

console.log('🚀 Direct Supabase Sync Loading...');

// For KIOSK/iPad - Push to Supabase when check-in happens
if (window.location.pathname.includes('patient-checkin') || window.location.pathname.includes('enhanced')) {
    console.log('📱 KIOSK MODE DETECTED - Setting up push to cloud');
    console.log('📱 Current page:', window.location.pathname);
    
    // Monitor for new check-ins
    let lastCount = JSON.parse(localStorage.getItem('allCheckins') || '[]').length;
    console.log('📱 Starting with', lastCount, 'check-ins in localStorage');
    
    // Also monitor latest_checkin (enhanced uses this)
    let lastLatestCheckin = localStorage.getItem('latest_checkin');
    
    setInterval(async () => {
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        
        // Method 1: Check if count increased
        if (allCheckins.length > lastCount) {
            console.log('📱 New check-in detected via count change!');
            
            // Get the newest check-ins
            const newCheckins = allCheckins.slice(lastCount);
            
            for (const checkin of newCheckins) {
                console.log('📱 Processing new check-in:', checkin.name || checkin.patient_name);
                await pushToSupabase(checkin);
            }
            
            lastCount = allCheckins.length;
        }
        
        // Method 2: Check latest_checkin (enhanced specific)
        const currentLatestCheckin = localStorage.getItem('latest_checkin');
        if (currentLatestCheckin && currentLatestCheckin !== lastLatestCheckin) {
            console.log('📱 New check-in detected via latest_checkin!');
            try {
                const checkin = JSON.parse(currentLatestCheckin);
                await pushToSupabase(checkin);
            } catch (e) {
                console.error('Error parsing latest_checkin:', e);
            }
            lastLatestCheckin = currentLatestCheckin;
        }
    }, 1000); // Check every second
}

// For DASHBOARD - Pull from Supabase
if (window.location.pathname.includes('front-desk-dashboard')) {
    console.log('🖥️ DASHBOARD MODE DETECTED - Setting up pull from cloud');
    
    // Override the pure local system
    setInterval(async () => {
        await pullFromSupabase();
    }, 5000); // Pull every 5 seconds
    
    // Initial pull
    setTimeout(async () => {
        console.log('🔄 Initial cloud pull...');
        await pullFromSupabase();
    }, 2000);
}

// Push function for kiosk
async function pushToSupabase(checkinData) {
    try {
        // FIXED: Include ALL service fields for proper service2 mapping
        const data = {
            id: checkinData.id || generateUUID(),
            patient_name: checkinData.name || checkinData.patient_name || 'Unknown',
            service: checkinData.reason || checkinData.service || '',
            service2: checkinData.subReason || checkinData.service2 || '',
            sub_service: checkinData.subReason || checkinData.sub_service || '',
            subReason: checkinData.subReason || '',
            reason: checkinData.reason || checkinData.service || '',
            service_type: checkinData.reason || checkinData.service_type || '',
            location: checkinData.location || 'Birmingham',
            status: checkinData.status || 'waiting',
            check_in_time: checkinData.timestamp || new Date().toISOString(),
            created_at: new Date().toISOString(),
            phone: checkinData.phone || '',
            first_visit: checkinData.firstVisit || 'NO'
        };
        
        console.log('📤 Pushing to Supabase:', data.patient_name);
        
        const response = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/patient_check_ins`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SUPABASE_CONFIG.key,
                'Authorization': `Bearer ${SUPABASE_CONFIG.key}`,
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            console.log('✅ Pushed to cloud:', data.patient_name);
        } else {
            const error = await response.text();
            console.error('❌ Push failed:', error);
        }
    } catch (error) {
        console.error('❌ Push error:', error);
    }
}

// Pull function for dashboard
async function pullFromSupabase() {
    try {
        const today = new Date().toLocaleDateString('en-CA');
        const location = localStorage.getItem('selectedLocation') || 'Birmingham';
        
        const url = `${SUPABASE_CONFIG.url}/rest/v1/patient_check_ins?created_at=gte.${today}T00:00:00&location=eq.${location}&order=created_at.desc`;
        
        const response = await fetch(url, {
            headers: {
                'apikey': SUPABASE_CONFIG.key,
                'Authorization': `Bearer ${SUPABASE_CONFIG.key}`
            }
        });
        
        if (!response.ok) {
            console.error('Pull failed:', response.status);
            return;
        }
        
        const cloudCheckins = await response.json();
        console.log(`☁️ Found ${cloudCheckins.length} check-ins in cloud for ${location}`);
        
        // Get current local check-ins
        const localCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const localIds = new Set(localCheckins.map(c => String(c.id)));
        let added = 0;
        
        // Add new check-ins from cloud
        for (const cloudCheckin of cloudCheckins) {
            if (!localIds.has(String(cloudCheckin.id))) {
                const localFormat = {
                    id: cloudCheckin.id,
                    name: cloudCheckin.patient_name,
                    phone: '',  // Not in database
                    firstVisit: 'NO',  // Not in database, default to NO
                    reason: cloudCheckin.service_type,
                    dateIn: today,
                    date_in: today,
                    timeIn: new Date(cloudCheckin.check_in_time).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                    }),
                    location: cloudCheckin.location,
                    status: cloudCheckin.status || 'waiting',
                    timestamp: cloudCheckin.created_at,
                    source: 'Kiosk'
                };
                
                localCheckins.push(localFormat);
                added++;
                console.log(`✅ Added from cloud: ${localFormat.name}`);
            }
        }
        
        if (added > 0) {
            // Save updated list
            localStorage.setItem('allCheckins', JSON.stringify(localCheckins));
            
            // Trigger refresh
            if (typeof window.loadCheckins === 'function') {
                console.log('🔄 Refreshing dashboard display...');
                window.loadCheckins();
            }
            
            console.log(`✅ Added ${added} new check-ins from cloud`);
        }
    } catch (error) {
        console.error('Pull error:', error);
    }
}

// Helper function
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// For dashboard updates back to cloud
if (window.location.pathname.includes('front-desk-dashboard')) {
    // Override update functions to push back to cloud
    const originalUpdateStatus = window.updateStatus;
    window.updateStatus = async function(checkinId, newStatus) {
        // Call original
        if (originalUpdateStatus) {
            originalUpdateStatus.call(this, checkinId, newStatus);
        }
        
        // Push to cloud
        await updateInSupabase(checkinId, { status: newStatus });
    };
}

// Update function
async function updateInSupabase(checkinId, updates) {
    try {
        const response = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/patient_check_ins?id=eq.${checkinId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'apikey': SUPABASE_CONFIG.key,
                'Authorization': `Bearer ${SUPABASE_CONFIG.key}`,
                'Prefer': 'return=minimal'
            },
            body: JSON.stringify(updates)
        });
        
        if (response.ok) {
            console.log(`☁️ Updated in cloud: ${checkinId}`);
        }
    } catch (error) {
        console.error('Update error:', error);
    }
}

console.log('✅ Direct Supabase Sync Ready!');