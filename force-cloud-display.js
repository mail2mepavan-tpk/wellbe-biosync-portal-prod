/**
 * Force Cloud Display - Override the PURE LOCAL SYSTEM
 * This script ensures the dashboard displays data from Supabase
 */

console.log('🚀 Force Cloud Display Loading...');

// Store the original processCheckins function
let originalProcessCheckins = null;

// Override loadCheckins to force cloud data display
const originalLoadCheckins = window.loadCheckins;
window.loadCheckins = async function() {
    console.log('🔧 FORCE CLOUD: Intercepting loadCheckins...');
    
    // Skip the original function that shows local data
    // Just force cloud display directly
    await forceCloudDisplay();
};

async function forceCloudDisplay() {
    try {
        const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        
        const today = new Date().toLocaleDateString('en-CA');
        const location = localStorage.getItem('selectedLocation') || 'Birmingham';
        
        console.log(`🔧 FORCE CLOUD: Pulling ${location} check-ins for ${today}...`);
        
        const url = `${SUPABASE_URL}/rest/v1/patient_check_ins?created_at=gte.${today}T00:00:00&location=eq.${location}&order=created_at.desc`;
        
        const response = await fetch(url, {
            headers: {
                'apikey': SUPABASE_KEY,
                'Authorization': `Bearer ${SUPABASE_KEY}`
            }
        });
        
        if (!response.ok) {
            console.error('Cloud pull failed:', response.status);
            return;
        }
        
        const cloudCheckins = await response.json();
        console.log(`🔧 FORCE CLOUD: Found ${cloudCheckins.length} check-ins in cloud`);
        
        // Convert cloud format to local format
        const localFormat = cloudCheckins.map(cloudCheckin => ({
            id: cloudCheckin.id,
            name: cloudCheckin.patient_name,
            phone: '',  // Not in database
            firstVisit: 'NO',  // Not in database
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
            source: 'Kiosk',
            ackTime: '',
            ackBy: '',
            outTime: '',
            outBy: '',
            comment: ''
        }));
        
        // Force update localStorage with cloud data
        const existingLocal = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const existingToday = existingLocal.filter(c => c.dateIn !== today && c.date_in !== today);
        const merged = [...existingToday, ...localFormat];
        localStorage.setItem('allCheckins', JSON.stringify(merged));
        
        console.log('🔧 FORCE CLOUD: Updated localStorage with cloud data');
        
        // Force refresh the display
        if (window.processCheckins) {
            console.log('🔧 FORCE CLOUD: Refreshing display with cloud data...');
            // Clear the table first
            const tbody = document.querySelector('#patientsTableBody');
            if (tbody) {
                tbody.innerHTML = '';
            }
            // Now display cloud data
            window.processCheckins(localFormat);
            
            // Update the status text to show it's from cloud
            const statusElements = document.querySelectorAll('h3');
            statusElements.forEach(el => {
                if (el.textContent.includes('PURE LOCAL SYSTEM')) {
                    el.textContent = el.textContent.replace('PURE LOCAL SYSTEM', '☁️ CLOUD SYNC ACTIVE');
                }
            });
        }
        
    } catch (error) {
        console.error('Force cloud display error:', error);
    }
}

// Initial cloud pull after page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔧 FORCE CLOUD: Page loaded, forcing initial cloud display...');
    
    // Override the loadCheckins function immediately
    const checkAndOverride = setInterval(() => {
        if (window.loadCheckins && !window.loadCheckinsOverridden) {
            window.loadCheckinsOverridden = true;
            const original = window.loadCheckins;
            window.loadCheckins = async function() {
                console.log('🔧 FORCE CLOUD: Overriding loadCheckins completely');
                await forceCloudDisplay();
            };
            clearInterval(checkAndOverride);
        }
    }, 100);
    
    // Initial pull
    setTimeout(async () => {
        await forceCloudDisplay();
        
        // Set up regular pulls
        setInterval(async () => {
            console.log('🔧 FORCE CLOUD: Regular pull...');
            await forceCloudDisplay();
        }, 10000); // Every 10 seconds
    }, 3000);
});

// Also override the filter to ensure it shows cloud data
const originalFilterByStatus = window.filterByStatus;
window.filterByStatus = function() {
    console.log('🔧 FORCE CLOUD: Filter changed, refreshing from cloud...');
    if (originalFilterByStatus) {
        originalFilterByStatus.call(this);
    }
    setTimeout(async () => {
        await forceCloudDisplay();
    }, 500);
};

console.log('✅ Force Cloud Display Ready!');