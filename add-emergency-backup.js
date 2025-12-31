// EMERGENCY BACKUP FEATURE
// Add this to front-desk-dashboard.html to prevent data loss

// 1. Add this function to the <script> section
function emergencyBackup() {
    try {
        // Get all critical data
        const today = new Date().toLocaleDateString('en-CA');
        const backupData = {
            timestamp: new Date().toISOString(),
            location: selectedLocation || 'Unknown',
            checkins: JSON.parse(localStorage.getItem('allCheckins') || '[]'),
            accountingExport: localStorage.getItem(`accounting_export_${today}`),
            accountingFinal: localStorage.getItem(`accounting_final_${today}`),
            allLocalStorageKeys: Object.keys(localStorage)
        };
        
        // Create downloadable file
        const blob = new Blob([JSON.stringify(backupData, null, 2)], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `EMERGENCY-BACKUP-${today}-${Date.now()}.json`;
        a.click();
        
        // Also try to save to Supabase if available
        if (window.supabase) {
            const fileName = `emergency-backups/${today}/${Date.now()}.json`;
            supabase.storage
                .from('archive-data')
                .upload(fileName, blob)
                .then(result => {
                    if (!result.error) {
                        console.log('Backup also saved to cloud:', fileName);
                    }
                });
        }
        
        alert('✅ Emergency backup downloaded successfully!\n\nSave this file somewhere safe.');
        
    } catch (error) {
        alert('❌ Backup failed! Error: ' + error.message);
    }
}

// 2. Add auto-save indicator
function initAutoSaveIndicator() {
    // Create indicator element
    const indicator = document.createElement('div');
    indicator.id = 'autoSaveIndicator';
    indicator.style.cssText = `
        position: fixed;
        top: 70px;
        right: 20px;
        background: #28a745;
        color: white;
        padding: 8px 15px;
        border-radius: 5px;
        display: none;
        z-index: 10000;
        font-weight: bold;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    `;
    document.body.appendChild(indicator);
    
    // Override localStorage.setItem to show indicator
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = function(key, value) {
        originalSetItem.apply(this, arguments);
        
        // Show indicator for important saves
        if (key.includes('checkin') || key.includes('accounting')) {
            indicator.textContent = '💾 Auto-saved';
            indicator.style.display = 'block';
            setTimeout(() => {
                indicator.style.display = 'none';
            }, 2000);
        }
    };
}

// 3. Add data loss prevention
function initDataLossProtection() {
    window.addEventListener('beforeunload', function(e) {
        const checkins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const today = new Date().toLocaleDateString('en-CA');
        const todayCheckins = checkins.filter(c => c.dateIn === today);
        
        if (todayCheckins.length > 0) {
            const message = `You have ${todayCheckins.length} patient check-ins that may not be backed up. Are you sure you want to leave?`;
            e.preventDefault();
            e.returnValue = message;
            return message;
        }
    });
}

// 4. Initialize everything when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Add backup button to header
    const headerButtons = document.querySelector('.button-group') || document.querySelector('.header-controls');
    if (headerButtons) {
        const backupBtn = document.createElement('button');
        backupBtn.innerHTML = '🔴 Emergency Backup';
        backupBtn.onclick = emergencyBackup;
        backupBtn.style.cssText = `
            background: #dc3545;
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 5px;
            cursor: pointer;
            font-weight: bold;
            margin-left: 10px;
        `;
        headerButtons.appendChild(backupBtn);
    }
    
    // Initialize protections
    initAutoSaveIndicator();
    initDataLossProtection();
    
    console.log('✅ Emergency backup features loaded');
});

/* 
INSTALLATION INSTRUCTIONS:
1. Open front-desk-dashboard.html
2. Add this line before </body>:
   <script src="add-emergency-backup.js"></script>
3. Save and test
4. The red backup button will appear automatically
*/