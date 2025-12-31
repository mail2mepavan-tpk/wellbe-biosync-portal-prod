// Aggressive cleanup for email marketing page
(function() {
    'use strict';
    
    console.log('Starting aggressive cleanup...');
    
    // Remove all text nodes that contain JavaScript code
    function removeJavaScriptText() {
        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            null,
            false
        );
        
        const nodesToRemove = [];
        let node;
        
        while (node = walker.nextNode()) {
            const text = node.textContent.trim();
            
            // Check if this looks like JavaScript
            if (text.length > 20 && (
                text.includes('function') ||
                text.includes('document.') ||
                text.includes('window.') ||
                text.includes('const ') ||
                text.includes('let ') ||
                text.includes('var ') ||
                text.includes('addEventListener') ||
                text.includes('getElementById') ||
                text.includes('querySelector') ||
                text.includes('forEach') ||
                text.includes('=>') ||
                text.includes('async ') ||
                text.includes('await ') ||
                text.includes('console.log') ||
                text.includes('// ') ||
                text.includes('/*') ||
                text.includes('formatText') ||
                text.includes('insertEmoji') ||
                text.includes('checkAuth') ||
                text.includes('loadTemplates')
            )) {
                // Skip if it's inside a script tag, style tag, or editable area
                const parent = node.parentElement;
                if (parent && 
                    parent.tagName !== 'SCRIPT' && 
                    parent.tagName !== 'STYLE' &&
                    parent.contentEditable !== 'true' &&
                    !parent.classList.contains('richtext-editor') &&
                    !parent.classList.contains('form-input') &&
                    !parent.classList.contains('form-textarea')) {
                    nodesToRemove.push(node);
                }
            }
        }
        
        // Remove all the JavaScript text nodes
        nodesToRemove.forEach(node => {
            if (node.parentNode) {
                node.parentNode.removeChild(node);
            }
        });
        
        console.log(`Removed ${nodesToRemove.length} JavaScript text nodes`);
    }
    
    // Remove any divs that only contain JavaScript
    function removeJavaScriptDivs() {
        const allDivs = document.querySelectorAll('div');
        let removedCount = 0;
        
        allDivs.forEach(div => {
            // Skip important divs
            if (div.id || 
                div.className.includes('modal') || 
                div.className.includes('container') || 
                div.className.includes('header') ||
                div.className.includes('tab') ||
                div.className.includes('form') ||
                div.querySelector('button, input, select, textarea, table, h1, h2, h3')) {
                return;
            }
            
            const text = div.innerText || '';
            if (text.includes('function ') || 
                text.includes('document.') || 
                text.includes('window.') ||
                text.includes('// Simple rich text editor')) {
                div.remove();
                removedCount++;
            }
        });
        
        console.log(`Removed ${removedCount} divs containing JavaScript`);
    }
    
    // Clean up any remaining mess
    function finalCleanup() {
        // Remove any text that starts with "// Simple rich text editor"
        document.body.innerHTML = document.body.innerHTML.replace(
            /\/\/ Simple rich text editor[\s\S]*?(?=<|$)/g, 
            ''
        );
        
        // Remove any standalone JavaScript snippets
        document.body.innerHTML = document.body.innerHTML.replace(
            /function\s+\w+\s*\([^)]*\)\s*{[\s\S]*?}\s*(?=<|$)/g,
            ''
        );
    }
    
    // Run all cleanup functions
    function runCleanup() {
        removeJavaScriptText();
        removeJavaScriptDivs();
        finalCleanup();
        console.log('Cleanup complete!');
    }
    
    // Run immediately
    runCleanup();
    
    // Run again after DOM updates
    setTimeout(runCleanup, 500);
    setTimeout(runCleanup, 1500);
    
    // Watch for any new JavaScript text being added
    const observer = new MutationObserver(function(mutations) {
        let foundJavaScript = false;
        mutations.forEach(function(mutation) {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach(function(node) {
                    if (node.nodeType === Node.TEXT_NODE) {
                        const text = node.textContent;
                        if (text.includes('function') || text.includes('document.')) {
                            foundJavaScript = true;
                        }
                    }
                });
            }
        });
        
        if (foundJavaScript) {
            console.log('New JavaScript text detected, cleaning...');
            setTimeout(runCleanup, 100);
        }
    });
    
    // Start observing
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
    
})();