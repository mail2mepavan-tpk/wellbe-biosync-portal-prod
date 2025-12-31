// Remove TES patient - run this in browser console
(async function() {
    console.log('🗑️ Removing TES patient...');
    
    // Initialize Supabase
    const supabase = window.supabase.createClient(
        window.BEWELL_CONFIG.SUPABASE_URL,
        window.BEWELL_CONFIG.SUPABASE_ANON_KEY
    );
    
    // TES patient ID
    const tesId = '1754508846866';
    
    // 1. Remove from all localStorage keys
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
        if (key.includes('checkin') || key.includes('patient')) {
            const stored = localStorage.getItem(key);
            try {
                const data = JSON.parse(stored);
                if (Array.isArray(data)) {
                    const filtered = data.filter(p => p.id !== tesId && !p.name?.includes('TES'));
                    if (filtered.length !== data.length) {
                        localStorage.setItem(key, JSON.stringify(filtered));
                        console.log(`✅ Removed TES from ${key}`);
                    }
                }
            } catch (e) {
                // Not JSON, skip
            }
        }
    });
    
    // 2. Hard delete from Supabase
    try {
        const { error } = await supabase
            .from('patient_checkins')
            .delete()
            .eq('id', tesId);
        
        if (!error) {
            console.log('✅ Hard deleted TES from Supabase');
        }
    } catch (e) {
        console.log('Supabase delete failed:', e);
    }
    
    // 3. Add to deleted list
    const deletedPatients = JSON.parse(localStorage.getItem('deletedPatients') || '[]');
    if (!deletedPatients.includes(tesId)) {
        deletedPatients.push(tesId);
        localStorage.setItem('deletedPatients', JSON.stringify(deletedPatients));
        console.log('✅ Added TES to deleted list');
    }
    
    // 4. Clear any individual keys
    Object.keys(localStorage).forEach(key => {
        if (key.includes(tesId)) {
            localStorage.removeItem(key);
            console.log(`✅ Removed key: ${key}`);
        }
    });
    
    console.log('🎉 TES removed completely!');
    window.location.reload();
})();