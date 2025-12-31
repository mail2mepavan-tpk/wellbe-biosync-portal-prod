/**
 * Secure Error Handler Utility
 * PCI Compliance - XSS Prevention
 * 
 * This utility provides secure error display methods that prevent XSS attacks
 * by properly escaping user input and using safe DOM manipulation methods.
 */

(function(window) {
    'use strict';

    // HTML entity encoding map
    const entityMap = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
        '/': '&#x2F;',
        '`': '&#x60;',
        '=': '&#x3D;'
    };

    /**
     * Escape HTML entities to prevent XSS
     * @param {string} string - The string to escape
     * @returns {string} - The escaped string
     */
    function escapeHtml(string) {
        return String(string).replace(/[&<>"'`=\/]/g, function(s) {
            return entityMap[s];
        });
    }

    /**
     * Sanitize user input by removing potentially dangerous content
     * @param {string} input - The user input to sanitize
     * @returns {string} - The sanitized input
     */
    function sanitizeInput(input) {
        if (typeof input !== 'string') {
            return '';
        }
        
        // Remove any script tags or event handlers
        let sanitized = input
            .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
            .replace(/on\w+\s*=/gi, '')
            .replace(/javascript:/gi, '')
            .replace(/vbscript:/gi, '');
        
        // Escape remaining HTML
        return escapeHtml(sanitized);
    }

    /**
     * Display an error message safely using textContent
     * @param {HTMLElement|string} container - The container element or selector
     * @param {string} message - The error message to display
     * @param {string} className - Optional CSS class for styling
     */
    function displayError(container, message, className = 'error-message') {
        const element = typeof container === 'string' 
            ? document.querySelector(container) 
            : container;
        
        if (!element) {
            console.error('Error container not found');
            return;
        }

        // Create error element
        const errorDiv = document.createElement('div');
        errorDiv.className = className;
        
        // Use textContent to prevent XSS
        errorDiv.textContent = message;
        
        // Clear existing content and append error
        element.innerHTML = '';
        element.appendChild(errorDiv);
    }

    /**
     * Display a sanitized error message with HTML formatting
     * @param {HTMLElement|string} container - The container element or selector
     * @param {string} message - The error message (will be sanitized)
     * @param {Object} options - Display options
     */
    function displayFormattedError(container, message, options = {}) {
        const defaults = {
            className: 'error-message',
            icon: true,
            allowLinks: false
        };
        
        const settings = Object.assign({}, defaults, options);
        const element = typeof container === 'string' 
            ? document.querySelector(container) 
            : container;
        
        if (!element) {
            console.error('Error container not found');
            return;
        }

        // Sanitize the message
        let safeMessage = sanitizeInput(message);
        
        // Optionally allow safe links
        if (settings.allowLinks) {
            safeMessage = safeMessage.replace(
                /\[([^\]]+)\]\(([^)]+)\)/g,
                (match, text, url) => {
                    const safeUrl = escapeHtml(url);
                    const safeText = escapeHtml(text);
                    // Only allow http/https links
                    if (/^https?:\/\//.test(url)) {
                        return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" rel="noopener noreferrer" rel="noopener noreferrer">${safeText}</a>`;
                    }
                    return match;
                }
            );
        }

        // Create error element
        const errorDiv = document.createElement('div');
        errorDiv.className = settings.className;
        
        // Add icon if requested
        if (settings.icon) {
            const icon = document.createElement('span');
            icon.className = 'error-icon';
            icon.textContent = '⚠️ ';
            errorDiv.appendChild(icon);
        }
        
        // Add message
        const messageSpan = document.createElement('span');
        if (settings.allowLinks) {
            messageSpan.innerHTML = safeMessage;
        } else {
            messageSpan.textContent = message;
        }
        errorDiv.appendChild(messageSpan);
        
        // Clear existing content and append error
        element.innerHTML = '';
        element.appendChild(errorDiv);
    }

    /**
     * Log error securely without exposing sensitive data
     * @param {Error|string} error - The error to log
     * @param {Object} context - Additional context (will be sanitized)
     */
    function logError(error, context = {}) {
        const safeContext = {};
        
        // Sanitize context values
        for (const [key, value] of Object.entries(context)) {
            if (typeof value === 'string') {
                safeContext[key] = sanitizeInput(value);
            } else {
                safeContext[key] = value;
            }
        }
        
        // Log to console in development
        if (window.location.hostname === 'localhost' || 
            window.location.hostname === '127.0.0.1') {
            console.error('Secure Error:', error, safeContext);
        }
        
        // Send to error monitoring if available
        if (typeof window.errorMonitor !== 'undefined') {
            window.errorMonitor.logError({
                message: error.message || String(error),
                stack: error.stack,
                context: safeContext,
                timestamp: new Date().toISOString()
            });
        }
    }

    /**
     * Create a safe error handler for async operations
     * @param {HTMLElement|string} container - Error display container
     * @returns {Function} - Error handler function
     */
    function createErrorHandler(container) {
        return function(error) {
            // Generic user-friendly message
            const userMessage = 'An error occurred. Please try again later.';
            
            // Display safe message to user
            displayError(container, userMessage);
            
            // Log detailed error securely
            logError(error, {
                url: window.location.pathname,
                userAgent: navigator.userAgent
            });
        };
    }

    // Export utilities
    window.SecureErrorHandler = {
        escapeHtml,
        sanitizeInput,
        displayError,
        displayFormattedError,
        logError,
        createErrorHandler
    };

})(window);