// Auto-cleanup script for email marketing page
// This removes any JavaScript code that's appearing as text

(function() {
    'use strict';
    
    // Function to check if text looks like JavaScript code
    function looksLikeJavaScript(text) {
        const jsPatterns = [
            /function\s*\(/,
            /document\./,
            /window\./,
            /const\s+\w+\s*=/,
            /let\s+\w+\s*=/,
            /var\s+\w+\s*=/,
            /\}\s*\)/,
            /addEventListener/,
            /getElementById/,
            /querySelector/,
            /async\s+function/,
            /=>\s*{/,
            /console\.log/,
            /try\s*{/,
            /catch\s*\(/,
            /formatText/,
            /insertEmoji/,
            /checkAuth/,
            /loadTemplates/
        ];
        
        return jsPatterns.some(pattern => pattern.test(text));
    }
    
    // Walk through all text nodes and clean them
    function cleanTextNodes(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent;
            // Check if this text node contains JavaScript
            if (text.trim().length > 50 && looksLikeJavaScript(text)) {
                console.log('Removing JavaScript text:', text.substring(0, 50) + '...');
                node.textContent = ''; // Clear the text
                return true;
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            // Don't clean inside script, style, or contenteditable elements
            if (node.tagName !== 'SCRIPT' && 
                node.tagName !== 'STYLE' && 
                node.tagName !== 'TEXTAREA' &&
                node.contentEditable !== 'true' &&
                !node.classList.contains('richtext-editor')) {
                
                const children = Array.from(node.childNodes);
                children.forEach(child => cleanTextNodes(child));
            }
        }
        return false;
    }
    
    // Clean function to run on page load
    function cleanPage() {
        console.log('Auto-cleaning email marketing page...');
        
        // Clean all text nodes in the body
        cleanTextNodes(document.body);
        
        // Remove any divs that contain only JavaScript code
        const allDivs = document.querySelectorAll('div:not(.modal):not(.container):not(.header)');
        allDivs.forEach(div => {
            // Skip if div has important children
            if (div.querySelector('button, input, select, textarea, table, form')) {
                return;
            }
            
            const text = div.innerText || '';
            if (text.trim().length > 100 && looksLikeJavaScript(text)) {
                console.log('Removing div with JavaScript:', text.substring(0, 50) + '...');
                div.remove();
            }
        });
        
        // Remove any standalone text that might be JavaScript
        const allTextNodes = [];
        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: function(node) {
                    // Skip if inside script or style tags
                    if (node.parentElement && 
                        (node.parentElement.tagName === 'SCRIPT' || 
                         node.parentElement.tagName === 'STYLE')) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );
        
        let node;
        while (node = walker.nextNode()) {
            allTextNodes.push(node);
        }
        
        allTextNodes.forEach(textNode => {
            const text = textNode.textContent;
            if (text.trim().length > 50 && looksLikeJavaScript(text)) {
                textNode.textContent = '';
            }
        });
        
        console.log('Email marketing page cleaned!');
    }
    
    // Run cleanup when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', cleanPage);
    } else {
        // DOM is already loaded
        setTimeout(cleanPage, 100);
    }
    
    // Also run cleanup after a delay to catch any dynamically added content
    setTimeout(cleanPage, 1000);
    setTimeout(cleanPage, 3000);
    
})();