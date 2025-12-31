/**
 * Debug script to diagnose Birmingham check-in sync issues
 * Run this in the browser console at the front desk dashboard
 */

function debugBirminghamCheckins() {
    console.log('=== BIRMINGHAM CHECK-IN DEBUG ===');
    
    // 1. Check all check-ins in localStorage
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    console.log('Total check-ins in localStorage:', allCheckins.length);
    
    // 2. Group by location to see what's actually stored
    const locationGroups = {};
    allCheckins.forEach(c => {
        const loc = c.location || 'NO_LOCATION';
        if (!locationGroups[loc]) locationGroups[loc] = [];
        locationGroups[loc].push(c);
    });
    
    console.log('Check-ins grouped by location:');
    Object.keys(locationGroups).forEach(loc => {
        console.log(`  "${loc}": ${locationGroups[loc].length} check-ins`);
    });
    
    // 3. Show today's Birmingham check-ins with details
    const today = new Date().toISOString().split('T')[0];
    const birminghamToday = allCheckins.filter(c => {
        const checkinDate = c.dateIn || c.date_in;
        const isBirmingham = c.location && (
            c.location === 'Birmingham' ||
            c.location.toLowerCase() === 'birmingham' ||
            c.location === 'BIRMINGHAM' ||
            c.location === 'BHAM'
        );
        return checkinDate === today && isBirmingham;
    });
    
    console.log(`\nToday's Birmingham check-ins: ${birminghamToday.length}`);
    birminghamToday.forEach((c, i) => {
        console.log(`${i + 1}. ${c.name} - Location: "${c.location}" - Time: ${c.timeIn}`);
    });
    
    // 4. Check for location variations
    const locationVariations = new Set();
    allCheckins.forEach(c => {
        if (c.location && c.location.toLowerCase().includes('birm')) {
            locationVariations.add(c.location);
        }
    });
    
    console.log('\nAll Birmingham location variations found:');
    Array.from(locationVariations).forEach(loc => {
        console.log(`  "${loc}"`);
    });
    
    // 5. Check sync status with Supabase
    console.log('\n=== SYNC STATUS ===');
    const syncDisabled = localStorage.getItem('DISABLE_CLOUD_SYNC') === 'true';
    const forceLocal = localStorage.getItem('FORCE_LOCAL_MODE') === 'true';
    console.log('Cloud sync disabled:', syncDisabled);
    console.log('Force local mode:', forceLocal);
    console.log('Last sync time:', localStorage.getItem('lastSyncTime'));
    
    // 6. Test normalization function
    console.log('\n=== TESTING NORMALIZATION ===');
    const testLocations = ['Birmingham', 'birmingham', 'BIRMINGHAM', 'BHAM', 'Bham', ' Birmingham ', 'UWM', 'uwm'];
    
    // Get the normalizeLocation function from the page
    if (typeof normalizeLocation === 'function') {
        testLocations.forEach(loc => {
            console.log(`normalizeLocation("${loc}") = "${normalizeLocation(loc)}"`);
        });
    }
    
    return {
        totalCheckins: allCheckins.length,
        locationGroups: Object.keys(locationGroups).map(k => ({location: k, count: locationGroups[k].length})),
        birminghamToday: birminghamToday.length,
        locationVariations: Array.from(locationVariations)
    };
}

// Run the debug
debugBirminghamCheckins();