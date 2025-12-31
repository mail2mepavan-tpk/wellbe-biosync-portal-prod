/**
 * Version Display for Be Well LifeStyle Centers
 * Shows current version in bottom corner of all pages
 */

(function() {
    // Current version - UPDATE THIS WITH EACH RELEASE
    const CURRENT_VERSION = 'v3.9.24';
    
    // Create version display element
    function createVersionDisplay() {
        const versionDiv = document.createElement('div');
        versionDiv.id = 'version-display';
        versionDiv.innerHTML = CURRENT_VERSION;
        
        // Apply styles
        versionDiv.style.cssText = `
            position: fixed;
            bottom: 5px;
            right: 10px;
            font-size: 10px;
            color: rgba(0, 0, 0, 0.3);
            font-family: monospace;
            pointer-events: none;
            z-index: 9999;
            user-select: none;
        `;
        
        // Add to page
        document.body.appendChild(versionDiv);
    }
    
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', createVersionDisplay);
    } else {
        createVersionDisplay();
    }
})();