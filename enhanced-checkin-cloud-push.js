/**
 * Enhanced Check-in Cloud Push
 * Ensures enhanced check-ins properly push to Supabase
 */

console.log('🚀 Enhanced Check-in Cloud Push Loading...');

// Direct Supabase configuration
const SUPABASE_CONFIG = {
    url: 'https://atkfcwdmmwayzyixlpum.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
};

// Only run on enhanced check-in page
if (window.location.pathname.includes('enhanced')) {
    console.log('📱 ENHANCED CHECK-IN MODE DETECTED');
    
    // Monitor for form submissions
    let checkingInterval = null;
    
    function startMonitoring() {
        console.log('👀 Starting enhanced check-in monitoring...');
        
        // Check every second for new check-ins
        checkingInterval = setInterval(() => {
            checkForNewCheckins();
        }, 1000);
    }
    
    // Track last processed check-in
    let lastProcessedId = null;
    
    async function checkForNewCheckins() {
        try {
            // Get the latest check-in from localStorage
            const latestCheckin = localStorage.getItem('latest_checkin');
            if (!latestCheckin) return;
            
            const checkinData = JSON.parse(latestCheckin);
            
            // Skip if we already processed this one
            if (checkinData.id === lastProcessedId) return;
            
            console.log('🆕 New enhanced check-in detected:', checkinData.name || checkinData.patient_name);
            
            // Push to Supabase
            await pushToSupabase(checkinData);
            
            // Mark as processed
            lastProcessedId = checkinData.id;
            
        } catch (error) {
            console.error('Error checking for new check-ins:', error);
        }
    }
    
    async function pushToSupabase(checkinData) {
        try {
            // Prepare data for Supabase - FIXED to include service2 mapping
            const data = {
                id: checkinData.id || generateUUID(),
                patient_name: checkinData.name || checkinData.patient_name || 'Unknown',
                service: checkinData.reason || checkinData.service || '',
                service2: checkinData.subReason || checkinData.service2 || '',
                sub_service: checkinData.subReason || checkinData.sub_service || '',
                subReason: checkinData.subReason || '',
                reason: checkinData.reason || checkinData.service || '',
                service_type: checkinData.reason || checkinData.service_type || checkinData.visitReason || '',
                location: checkinData.location || localStorage.getItem('kioskLocation') || 'Birmingham',
                status: checkinData.status || 'waiting',
                check_in_time: checkinData.timestamp || new Date().toISOString(),
                created_at: new Date().toISOString(),
                phone: checkinData.phone || '',
                first_visit: checkinData.firstVisit || 'NO'
            };
            
            console.log('📤 Pushing enhanced check-in to Supabase:', data);
            
            const response = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/patient_check_ins`, {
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
                console.log('✅ Enhanced check-in pushed to cloud successfully');
                
                // Also trigger a storage event to notify other tabs
                localStorage.setItem('cloud_sync_trigger', Date.now().toString());
                
            } else {
                const error = await response.text();
                console.error('❌ Push failed:', error);
                
                // If it's a duplicate key error, try update instead
                if (error.includes('duplicate key')) {
                    await updateInSupabase(data.id, data);
                }
            }
        } catch (error) {
            console.error('❌ Push error:', error);
        }
    }
    
    async function updateInSupabase(id, data) {
        try {
            const response = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/patient_check_ins?id=eq.${id}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': SUPABASE_CONFIG.key,
                    'Authorization': `Bearer ${SUPABASE_CONFIG.key}`,
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                console.log('✅ Enhanced check-in updated in cloud');
            }
        } catch (error) {
            console.error('Update error:', error);
        }
    }
    
    function generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }
    
    // Also intercept the form submission directly
    document.addEventListener('DOMContentLoaded', () => {
        console.log('📱 Enhanced check-in cloud push ready');
        
        // Start monitoring
        startMonitoring();
        
        // Also intercept submit button clicks
        const observer = new MutationObserver(() => {
            const submitButton = document.querySelector('.check-in-btn');
            if (submitButton && !submitButton.hasAttribute('cloud-intercepted')) {
                submitButton.setAttribute('cloud-intercepted', 'true');
                
                submitButton.addEventListener('click', async () => {
                    console.log('🔄 Submit button clicked, will push to cloud after local save');
                    
                    // Wait a bit for local save to complete
                    setTimeout(() => {
                        checkForNewCheckins();
                    }, 500);
                });
            }
        });
        
        observer.observe(document.body, { childList: true, subtree: true });
    });
}

console.log('✅ Enhanced Check-in Cloud Push Ready!');