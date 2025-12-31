// Fix UWM dates inline
(() => {
    const today = new Date().toISOString().split('T')[0];
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    let updated = 0;
    
    console.log('🔧 Fixing UWM dates...');
    console.log('Today:', today);
    
    // Update all UWM check-ins to today
    allCheckins.forEach(checkin => {
        if (checkin.location === 'UWM') {
            checkin.dateIn = today;
            checkin.date_in = today;
            updated++;
        }
    });
    
    // Save back
    localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
    
    console.log(`✅ Updated ${updated} UWM check-ins to ${today}`);
    console.log('🔄 Reloading page...');
    
    // Reload the page
    window.location.reload();
})();