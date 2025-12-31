/**
 * Hide Duplicate Gift Card Balance Display
 * This script identifies and hides duplicate gift card balance sections
 * that appear outside of the main Reserve wallet interface
 */

(function() {
    'use strict';
    
    /**
     * Hide duplicate gift card sections
     */
    function hideDuplicateGiftCardSections() {
        // Find all elements that contain "Gift Card Balance" and "$0.00"
        const allElements = document.querySelectorAll('*');
        const giftCardElements = [];
        
        allElements.forEach(element => {
            const text = element.textContent || '';
            const hasGiftCardBalance = text.includes('Gift Card Balance');
            const hasZeroBalance = text.includes('$0.00');
            
            // Check if this element contains gift card balance text
            if (hasGiftCardBalance && hasZeroBalance) {
                // Make sure it's not part of the Reserve wallet system
                const isReserveWallet = element.closest('#walletBalance, #reserveBreakdown, .reserve-breakdown, .wallet-balance, .balance-breakdown, #reserveCardSection');
                const isWalletManagement = element.closest('.patient-wallet, [id*="patient-wallet"], [class*="wallet-management"]');
                
                if (!isReserveWallet && !isWalletManagement) {
                    giftCardElements.push(element);
                }
            }
        });
        
        // Find the most appropriate parent element to hide
        giftCardElements.forEach(element => {
            // Look for card or section containers
            const cardParent = element.closest('.card, .section, .panel, .box, [class*="card"], [class*="section"]');
            
            if (cardParent) {
                // Double-check this isn't a Reserve wallet component
                const cardText = cardParent.textContent || '';
                const hasReserveKeywords = cardText.includes('Reserve') || 
                                         cardText.includes('Promotional') || 
                                         cardText.includes('Purchased') ||
                                         cardText.includes('wallet');
                
                if (!hasReserveKeywords && cardText.includes('Gift Card Balance')) {
                    console.log('Hiding duplicate gift card section:', cardParent);
                    cardParent.style.display = 'none';
                }
            }
        });
        
        // Also hide any iframes that might contain gift card balance
        const giftCardIframes = document.querySelectorAll('iframe[src*="gift-card"], iframe[src*="gift_card"]');
        giftCardIframes.forEach(iframe => {
            console.log('Hiding gift card iframe:', iframe.src);
            iframe.style.display = 'none';
        });
        
        // Hide specific known selectors
        const selectorsToHide = [
            '.gift-card-balance-section',
            '.gift-card-balance-card',
            '#gift-card-balance-widget',
            '[data-component="gift-card-balance"]',
            '[data-widget="gift-card-balance"]'
        ];
        
        selectorsToHide.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                // Don't hide if it's part of Reserve system
                if (!element.closest('.reserve-breakdown, #walletBalance, #reserveBreakdown')) {
                    console.log('Hiding element with selector:', selector);
                    element.style.display = 'none';
                }
            });
        });
    }
    
    /**
     * Initialize when DOM is ready
     */
    function init() {
        // Run immediately
        hideDuplicateGiftCardSections();
        
        // Run again after a short delay to catch dynamically loaded content
        setTimeout(hideDuplicateGiftCardSections, 1000);
        setTimeout(hideDuplicateGiftCardSections, 3000);
        
        // Watch for dynamic content changes
        if (typeof MutationObserver !== 'undefined') {
            const observer = new MutationObserver(function(mutations) {
                // Debounce to avoid running too frequently
                clearTimeout(window.giftCardHideTimeout);
                window.giftCardHideTimeout = setTimeout(hideDuplicateGiftCardSections, 500);
            });
            
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        }
    }
    
    // Initialize based on document state
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
    // Also run on window load to catch all content
    window.addEventListener('load', function() {
        setTimeout(hideDuplicateGiftCardSections, 500);
    });
    
})();