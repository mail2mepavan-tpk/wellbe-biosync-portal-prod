// Force sync deletions from cloud
// Run this on the Front Desk Dashboard that's not showing the deletions

(async () => {
    console.log('🔄 Checking for deleted patients in cloud...');
    
    try {
        // Get current localStorage data
        const localCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const localIds = localCheckins.map(c => c.id);
        console.log(`📊 Local storage has ${localCheckins.length} patients`);
        console.log('Local IDs:', localIds);
        
        // Get today's data from cloud
        const today = new Date().toISOString().split('T')[0];
        const response = await fetch(`/.netlify/functions/checkin-sync-supabase?date_in=${today}&location=UWM`);
        const data = await response.json();
        
        if (data.success && data.checkins) {
            const cloudIds = data.checkins.map(c => c.id);
            console.log(`☁️ Cloud has ${data.checkins.length} patients for today`);
            console.log('Cloud IDs:', cloudIds);
            
            // Find patients that are in local but not in cloud (deleted)
            const deletedIds = localIds.filter(id => !cloudIds.includes(id));
            console.log(`🗑️ Found ${deletedIds.length} deleted patients:`, deletedIds);
            
            if (deletedIds.length > 0) {
                // Remove deleted patients from local
                const filtered = localCheckins.filter(c => !deletedIds.includes(c.id));
                localStorage.setItem('allCheckins', JSON.stringify(filtered));
                
                console.log(`✅ Removed ${deletedIds.length} deleted patients from local storage`);
                console.log('🔄 Reloading page...');
                window.location.reload();
            } else {
                console.log('✅ Local storage is already in sync with cloud');
            }
        } else {
            console.error('❌ Failed to get cloud data:', data.error);
        }
    } catch (error) {
        console.error('❌ Sync error:', error);
    }
})();