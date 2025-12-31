/**
 * Email Form Detection Script
 * Detects if forms are being accessed from email clients or limited environments
 * Shows appropriate warnings and instructions
 */

(function() {
    // Check if we're in a limited environment (email client preview, etc.)
    function detectLimitedEnvironment() {
        // Check for essential features
        const hasLocalStorage = typeof(Storage) !== "undefined";
        const hasFetch = typeof(fetch) !== "undefined";
        const hasPromise = typeof(Promise) !== "undefined";
        
        // Check if JavaScript is fully functional
        let jsFullyFunctional = true;
        try {
            // Test basic operations
            const testArray = [1, 2, 3];
            const mapped = testArray.map(x => x * 2);
            const reduced = mapped.reduce((a, b) => a + b, 0);
            if (reduced !== 12) jsFullyFunctional = false;
        } catch (e) {
            jsFullyFunctional = false;
        }
        
        // Check for common email client indicators
        const userAgent = navigator.userAgent.toLowerCase();
        const isEmailClient = 
            userAgent.includes('outlook') ||
            userAgent.includes('thunderbird') ||
            // Some email clients set specific window properties
            window.location.protocol === 'about:' ||
            window.location.protocol === 'x-webdoc:' ||
            // Check for sandboxed iframes (common in email clients)
            (window.parent !== window && window.location.hostname === '');
        
        return !hasLocalStorage || !hasFetch || !hasPromise || !jsFullyFunctional || isEmailClient;
    }
    
    // Show warning if in limited environment
    function showEnvironmentWarning() {
        const warningHtml = `
            <div style="
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: white;
                z-index: 999999;
                display: flex;
                align-items: center;
                justify-content: center;
                font-family: Arial, sans-serif;
            ">
                <div style="
                    max-width: 600px;
                    padding: 40px;
                    text-align: center;
                    background: #f8f9fa;
                    border-radius: 10px;
                    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
                    margin: 20px;
                ">
                    <div style="
                        width: 80px;
                        height: 80px;
                        background: #ffc107;
                        border-radius: 50%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        margin: 0 auto 20px;
                        font-size: 40px;
                    ">⚠️</div>
                    
                    <h1 style="color: #333; margin-bottom: 20px; font-size: 24px;">
                        Please Open This Form in Your Web Browser
                    </h1>
                    
                    <p style="color: #666; margin-bottom: 30px; line-height: 1.6;">
                        This form requires features that are not available in email applications. 
                        Please click the button below or copy the link to open it in your web browser 
                        (Chrome, Safari, Firefox, or Edge).
                    </p>
                    
                    <a href="${window.location.href}" 
                       target="_blank" 
                       style="
                        display: inline-block;
                        background: #a47c5b;
                        color: white;
                        padding: 15px 30px;
                        text-decoration: none;
                        border-radius: 5px;
                        font-weight: bold;
                        margin-bottom: 20px;
                    ">Open in Web Browser</a>
                    
                    <div style="
                        background: #e9ecef;
                        padding: 15px;
                        border-radius: 5px;
                        margin-top: 20px;
                    ">
                        <p style="margin: 0 0 10px 0; color: #666; font-size: 14px;">
                            <strong>Link to copy:</strong>
                        </p>
                        <code style="
                            display: block;
                            background: white;
                            padding: 10px;
                            border-radius: 3px;
                            word-break: break-all;
                            font-size: 12px;
                            color: #333;
                        ">${window.location.href}</code>
                    </div>
                    
                    <p style="
                        margin-top: 20px;
                        color: #666;
                        font-size: 14px;
                    ">
                        Need help? Call us at <strong>(248) 792-6570</strong>
                    </p>
                </div>
            </div>
        `;
        
        // Insert warning at the beginning of body
        if (document.body) {
            document.body.insertAdjacentHTML('afterbegin', warningHtml);
        } else {
            // If body isn't ready, wait for it
            document.addEventListener('DOMContentLoaded', function() {
                document.body.insertAdjacentHTML('afterbegin', warningHtml);
            });
        }
    }
    
    // Add helper function to check if form is working properly
    window.checkFormEnvironment = function() {
        const issues = [];
        
        if (typeof(Storage) === "undefined") {
            issues.push("Local storage is not available");
        }
        if (typeof(fetch) === "undefined") {
            issues.push("Fetch API is not available");
        }
        if (typeof(Promise) === "undefined") {
            issues.push("Promise support is not available");
        }
        
        if (issues.length > 0) {
            console.warn("Form environment issues detected:", issues);
            return false;
        }
        
        return true;
    };
    
    // Run detection when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            if (detectLimitedEnvironment()) {
                showEnvironmentWarning();
            }
        });
    } else {
        // DOM is already loaded
        if (detectLimitedEnvironment()) {
            showEnvironmentWarning();
        }
    }
    
    // Also check after a short delay (some email clients load scripts asynchronously)
    setTimeout(function() {
        if (detectLimitedEnvironment() && !document.querySelector('[data-email-warning]')) {
            showEnvironmentWarning();
        }
    }, 1000);
    
})();