// Emoji Picker Cleanup Script
// This script removes any stray emoji picker content from the email marketing page

(function() {
    'use strict';
    
    // Define patterns to identify stray emoji picker elements
    const EMOJI_PATTERNS = {
        text: ['Select Emoji', 'Popular', 'Hands & Gestures', 'Hearts & Symbols', 'Objects & Activities', 'Food & Drink'],
        emojis: ['😊 😃 😄 😁', '👋 🤚 🖐 ✋', '❤️ 🧡 💛 💚', '🎁 🎈 🎉 🎊', '🍎 🍊 🍋 🍌']
    };
    
    function removeStrayEmojiPicker() {
        // Get all elements on the page
        const allElements = document.querySelectorAll('body > *');
        
        allElements.forEach(element => {
            // Skip essential elements
            if (element.classList.contains('header') || 
                element.classList.contains('container') ||
                element.id === 'emoji-picker-modal' ||
                element.tagName === 'SCRIPT' ||
                element.tagName === 'STYLE') {
                return;
            }
            
            // Check if element contains emoji picker content
            const elementText = element.textContent || '';
            let isEmojiPicker = false;
            
            // Check for emoji picker text patterns
            for (const pattern of EMOJI_PATTERNS.text) {
                if (elementText.includes(pattern)) {
                    isEmojiPicker = true;
                    break;
                }
            }
            
            // Check for emoji sequences
            if (!isEmojiPicker) {
                for (const emojiPattern of EMOJI_PATTERNS.emojis) {
                    if (elementText.includes(emojiPattern)) {
                        isEmojiPicker = true;
                        break;
                    }
                }
            }
            
            // Remove if it's a stray emoji picker
            if (isEmojiPicker) {
                console.log('[Emoji Cleanup] Removing stray element:', element);
                element.remove();
            }
        });
        
        // Also check for any floating divs with emoji content
        const floatingDivs = document.querySelectorAll('div:not([id]):not([class])');
        floatingDivs.forEach(div => {
            const text = div.textContent || '';
            if (text.includes('Select Emoji') && text.includes('Popular')) {
                console.log('[Emoji Cleanup] Removing floating div');
                div.remove();
            }
        });
        
        // Hide any remaining unexpected content via CSS injection
        const style = document.createElement('style');
        style.textContent = `
            /* Hide any stray emoji picker content */
            body > div:not(.header):not(.container):not(#emoji-picker-modal):not([id*="supabase"]) {
                display: none !important;
            }
            
            /* Ensure modal is properly hidden */
            #emoji-picker-modal:not(.active) {
                display: none !important;
            }
        `;
        document.head.appendChild(style);
    }
    
    // Run cleanup on various page load events
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', removeStrayEmojiPicker);
    } else {
        removeStrayEmojiPicker();
    }
    
    // Run cleanup after delays to catch dynamic content
    window.addEventListener('load', () => {
        removeStrayEmojiPicker();
        setTimeout(removeStrayEmojiPicker, 100);
        setTimeout(removeStrayEmojiPicker, 500);
        setTimeout(removeStrayEmojiPicker, 1000);
        setTimeout(removeStrayEmojiPicker, 2000);
    });
    
    // Create mutation observer to catch dynamically added content
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === 1 && node.textContent) { // Element node
                    const text = node.textContent;
                    if (text.includes('Select Emoji') && text.includes('Popular')) {
                        console.log('[Emoji Cleanup] Removing dynamically added emoji picker');
                        node.remove();
                    }
                }
            });
        });
    });
    
    // Start observing the document body
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
    
    // Export cleanup function for manual use
    window.cleanupEmojiPicker = removeStrayEmojiPicker;
})();