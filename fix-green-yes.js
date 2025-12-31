// Fix Green YES Display - Direct injection approach
console.log('🎨 Fixing green YES display...');

// Function to apply green color
function applyGreenYes() {
    // Method 1: Direct style injection into head
    const styleId = 'green-yes-override';
    let styleElement = document.getElementById(styleId);
    
    if (!styleElement) {
        styleElement = document.createElement('style');
        styleElement.id = styleId;
        document.head.appendChild(styleElement);
    }
    
    styleElement.innerHTML = `
        /* Override all possible selectors for YES */
        .first-visit-yes,
        td.first-visit-yes,
        .patient-table td.first-visit-yes,
        .table-container td.first-visit-yes,
        .dashboard-container .first-visit-yes,
        body .first-visit-yes {
            color: #00ff00 !important;
            font-weight: 600 !important;
            text-shadow: 0 0 1px #00ff00 !important;
        }
        
        /* Make sure it overrides dark mode */
        .dark-mode .first-visit-yes,
        .dark .first-visit-yes,
        [data-theme="dark"] .first-visit-yes {
            color: #00ff00 !important;
        }
        
        /* Override any inherited styles */
        * .first-visit-yes {
            color: #00ff00 !important;
        }
    `;
    
    // Method 2: Direct DOM manipulation
    const yesElements = document.querySelectorAll('.first-visit-yes');
    yesElements.forEach(element => {
        element.style.cssText = 'color: #00ff00 !important; font-weight: 600 !important;';
    });
    
    // Method 3: Find by text content as backup
    const allTds = document.querySelectorAll('td');
    allTds.forEach(td => {
        if (td.textContent.trim() === 'YES' && td.previousElementSibling?.textContent.includes(':')) {
            td.style.cssText = 'color: #00ff00 !important; font-weight: 600 !important;';
            td.classList.add('first-visit-yes');
        }
    });
    
    console.log(`✅ Applied green to ${yesElements.length} YES elements`);
}

// Apply immediately
applyGreenYes();

// Apply on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyGreenYes);
} else {
    setTimeout(applyGreenYes, 100);
}

// Apply after table updates
const originalLoadCheckins = window.loadTodaysCheckins;
if (originalLoadCheckins) {
    window.loadTodaysCheckins = function(...args) {
        const result = originalLoadCheckins.apply(this, args);
        setTimeout(applyGreenYes, 100);
        return result;
    };
}

// Monitor for changes
const observer = new MutationObserver(() => {
    applyGreenYes();
});

// Start observing when ready
setTimeout(() => {
    const tableContainer = document.querySelector('.table-container') || document.querySelector('.patient-table') || document.body;
    observer.observe(tableContainer, {
        childList: true,
        subtree: true
    });
}, 1000);

// Re-apply periodically for first 5 seconds
let applyCount = 0;
const interval = setInterval(() => {
    applyGreenYes();
    applyCount++;
    if (applyCount > 10) {
        clearInterval(interval);
    }
}, 500);

console.log('✅ Green YES fix active - monitoring for changes');