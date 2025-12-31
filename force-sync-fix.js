// Force Sync Fix - Aggressive override to ensure only one sync system runs
console.log('🔧 FORCE SYNC FIX - Applying aggressive overrides...');

// 1. Stop ALL intervals and timeouts
(function() {
    // Store original functions
    const originalSetInterval = window.setInterval;
    const originalSetTimeout = window.setTimeout;
    
    // Clear all existing intervals/timeouts
    for (let i = 1; i < 99999; i++) {
        clearInterval(i);
        clearTimeout(i);
    }
    
    // Block enhanced sync from starting
    window.EnhancedFrontDeskSync = class {
        constructor() {
            console.log('❌ Enhanced sync blocked by force fix');
        }
        init() {
            console.log('❌ Enhanced sync init blocked');
            return Promise.resolve();
        }
    };
    
    // Ensure patient sync is the only one
    if (window.patientSync) {
        console.log('✅ Patient sync is active - keeping it');
    }
})();

// 2. Fix the bright green color for YES values
(function() {
    // Create style element with highest priority
    const style = document.createElement('style');
    style.id = 'force-first-visit-colors';
    style.innerHTML = `
        /* Force bright colors for first visit */
        .first-visit-yes {
            color: #00ff00 !important;
            font-weight: 600 !important;
            text-shadow: 0 0 2px rgba(0, 255, 0, 0.5);
        }
        
        .first-visit-no {
            color: #6b7280 !important;
            font-weight: 400 !important;
        }
        
        /* Override any table cell colors */
        td.first-visit-yes {
            color: #00ff00 !important;
        }
        
        td.first-visit-no {
            color: #6b7280 !important;
        }
        
        /* Ensure visibility even in dark themes */
        .table-container td.first-visit-yes,
        .patient-table td.first-visit-yes {
            color: #00ff00 !important;
            background-color: transparent !important;
        }
    `;
    
    // Remove any existing style and add new one
    const existingStyle = document.getElementById('force-first-visit-colors');
    if (existingStyle) {
        existingStyle.remove();
    }
    
    // Add to head to ensure it loads after other styles
    document.head.appendChild(style);
    
    console.log('✅ Forced bright green color for YES values');
})();

// 3. Disable all sync systems except patient sync
(function() {
    const syncSystems = [
        'syncManager',
        'cloudSync', 
        'realtimeManager',
        'unifiedSync',
        'enhancedSync',
        'simpleSync',
        'frontDeskSync'
    ];
    
    syncSystems.forEach(name => {
        if (window[name] && name !== 'patientSync') {
            try {
                window[name].destroy?.();
                window[name].stopSync?.();
                window[name].disconnect?.();
            } catch (e) {}
            delete window[name];
            console.log(`❌ Disabled ${name}`);
        }
    });
})();

// 4. Monitor and re-apply colors if needed
let colorCheckInterval = setInterval(() => {
    const yesElements = document.querySelectorAll('.first-visit-yes');
    yesElements.forEach(el => {
        if (el.style.color !== 'rgb(0, 255, 0)') {
            el.style.color = '#00ff00';
            el.style.fontWeight = '600';
        }
    });
}, 1000);

// Stop monitoring after 10 seconds
setTimeout(() => clearInterval(colorCheckInterval), 10000);

// 5. Fix version display
document.addEventListener('DOMContentLoaded', () => {
    // Update any version displays
    const versionElements = document.querySelectorAll('[class*="version"], [id*="version"]');
    versionElements.forEach(el => {
        if (el.textContent.includes('v3.')) {
            el.textContent = el.textContent.replace(/v3\.\d+\.\d+/, 'v3.7.4');
        }
    });
});

console.log('✅ Force sync fix applied - Only patient sync should be active');
console.log('✅ Bright green colors forced for YES values');
console.log('✅ Run window.patientSync to verify it\'s active');