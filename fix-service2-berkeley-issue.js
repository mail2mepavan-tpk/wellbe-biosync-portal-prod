/**
 * Fix Service 2 Berkeley Issue
 * Root Cause: Secondary service (subReason) is not being mapped to database fields
 * 
 * The issue is that both Berkeley and Birmingham are failing to map secondary services,
 * but Birmingham might have some legacy data or manual entries that show service2.
 */

console.log('🔧 Service 2 Berkeley Fix Loading...');

// Enhanced service mapping for all sync systems
function fixServiceMapping() {
    console.log('🔧 Fixing service mapping in all sync systems...');
    
    // Override the enhanced checkin cloud push
    if (window.pushToSupabase) {
        const originalPushToSupabase = window.pushToSupabase;
        window.pushToSupabase = async function(checkinData) {
            // Fix the data mapping to include service2
            const enhancedData = {
                ...checkinData,
                service: checkinData.reason || checkinData.service || '',
                service2: checkinData.subReason || checkinData.service2 || '',
                sub_service: checkinData.subReason || checkinData.sub_service || '',
                reason: checkinData.reason || checkinData.service || '',
                subReason: checkinData.subReason || checkinData.service2 || ''
            };
            
            console.log('🔧 Enhanced service mapping applied:', {
                primary: enhancedData.service,
                secondary: enhancedData.service2,
                location: enhancedData.location
            });
            
            return originalPushToSupabase(enhancedData);
        };
    }
    
    // Fix the direct supabase sync push function
    window.pushToSupabaseFixed = async function(checkinData) {
        try {
            const SUPABASE_CONFIG = {
                url: 'https://atkfcwdmmwayzyixlpum.supabase.co',
                key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
            };
            
            // FIXED data mapping - includes ALL service fields
            const data = {
                id: checkinData.id || generateUUID(),
                patient_name: checkinData.name || checkinData.patient_name || 'Unknown',
                service: checkinData.reason || checkinData.service || '',
                service2: checkinData.subReason || checkinData.service2 || '',
                sub_service: checkinData.subReason || checkinData.sub_service || '',
                subReason: checkinData.subReason || '',
                reason: checkinData.reason || checkinData.service || '',
                location: checkinData.location || 'Birmingham',
                status: checkinData.status || 'waiting',
                check_in_time: checkinData.timestamp || new Date().toISOString(),
                created_at: new Date().toISOString(),
                phone: checkinData.phone || '',
                first_visit: checkinData.firstVisit || 'NO'
            };
            
            console.log('🔧 FIXED: Pushing to Supabase with complete service mapping:', {
                patient: data.patient_name,
                primary_service: data.service,
                secondary_service: data.service2,
                location: data.location
            });
            
            const response = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/patient_checkins`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': SUPABASE_CONFIG.key,
                    'Authorization': `Bearer ${SUPABASE_CONFIG.key}`,
                    'Prefer': 'return=minimal,resolution=merge-duplicates'
                },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                console.log('✅ Service 2 data pushed successfully');
                
                // Update the local record to match
                const checkinKey = `checkin_${data.id}`;
                localStorage.setItem(checkinKey, JSON.stringify(data));
                
                return true;
            } else {
                const error = await response.text();
                console.error('❌ Push failed:', error);
                return false;
            }
        } catch (error) {
            console.error('❌ Push error:', error);
            return false;
        }
    };
    
    function generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }
}

// Apply fixes when the page loads
document.addEventListener('DOMContentLoaded', fixServiceMapping);

// Also apply fixes immediately if DOM already loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixServiceMapping);
} else {
    fixServiceMapping();
}

// Monitor for check-in submissions and fix them
setInterval(() => {
    // Check for new check-ins that need fixing
    const latestCheckin = localStorage.getItem('latest_checkin');
    if (latestCheckin) {
        try {
            const checkin = JSON.parse(latestCheckin);
            
            // Check if this checkin has a secondary service but wasn't properly synced
            if (checkin.subReason && checkin.subReason !== '') {
                console.log('🔧 Found check-in with secondary service that needs fixing:', checkin.name, checkin.subReason);
                
                // Use the fixed push function
                if (window.pushToSupabaseFixed) {
                    window.pushToSupabaseFixed(checkin);
                }
            }
        } catch (e) {
            // Ignore parse errors
        }
    }
}, 2000);

console.log('✅ Service 2 Berkeley Fix Applied');

// Test function to verify the fix
window.testService2Fix = function() {
    console.log('🧪 Testing Service 2 fix...');
    
    const testCheckin = {
        id: 'test_' + Date.now(),
        name: 'TEST PATIENT',
        phone: '555-123-4567',
        reason: 'Massage',
        subReason: 'Chiropractic',
        location: 'Berkeley',
        status: 'waiting',
        timestamp: new Date().toISOString()
    };
    
    console.log('🧪 Test check-in data:', testCheckin);
    
    if (window.pushToSupabaseFixed) {
        window.pushToSupabaseFixed(testCheckin);
        console.log('🧪 Test submitted - check Supabase for service2 field');
    } else {
        console.error('🧪 Fix not properly loaded');
    }
};

// Export fix status
window.SERVICE2_FIX_STATUS = {
    applied: true,
    timestamp: new Date().toISOString(),
    version: '1.0.0'
};