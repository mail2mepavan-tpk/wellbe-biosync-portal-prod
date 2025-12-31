// Fix for Accounting Date Issue
// Ensures consistent date handling across timezones

(function() {
    'use strict';
    
    console.log('[Date Fix] Initializing accounting date fix...');
    
    // Helper function to get consistent local date
    window.getConsistentLocalDate = function() {
        const now = new Date();
        // Get the local date components
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        
        // Return in YYYY-MM-DD format
        const localDate = `${year}-${month}-${day}`;
        console.log(`[Date Fix] Current local date: ${localDate}`);
        return localDate;
    };
    
    // Override toLocaleDateString for consistency
    const originalToLocaleDateString = Date.prototype.toLocaleDateString;
    Date.prototype.toLocaleDateString = function(locale, options) {
        if (locale === 'en-CA') {
            // For en-CA (used throughout the app), ensure we get local date
            const year = this.getFullYear();
            const month = String(this.getMonth() + 1).padStart(2, '0');
            const day = String(this.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        }
        // For other locales, use original method
        return originalToLocaleDateString.call(this, locale, options);
    };
    
    // Fix for sendToAccounting function
    if (window.sendToAccounting) {
        const originalSendToAccounting = window.sendToAccounting;
        window.sendToAccounting = async function() {
            console.log('[Date Fix] Intercepting sendToAccounting...');
            
            // Get the current date consistently
            const date = window.getConsistentLocalDate();
            console.log(`[Date Fix] Using date: ${date}`);
            
            // Store the correct date for export-review
            sessionStorage.setItem('accountingExportDate', date);
            
            // Call original function
            return originalSendToAccounting.apply(this, arguments);
        };
    }
    
    // Fix for export-review.html date loading
    if (window.location.pathname.includes('export-review.html')) {
        // Override the date loading logic
        const originalLoadExportData = window.loadExportData;
        if (originalLoadExportData) {
            window.loadExportData = function() {
                console.log('[Date Fix] Intercepting loadExportData...');
                
                // Check if we have a stored date from sendToAccounting
                const storedDate = sessionStorage.getItem('accountingExportDate');
                if (storedDate) {
                    console.log(`[Date Fix] Using stored date: ${storedDate}`);
                    // Update URL to reflect correct date
                    const url = new URL(window.location);
                    url.searchParams.set('date', storedDate);
                    window.history.replaceState({}, '', url);
                }
                
                // Call original function
                return originalLoadExportData.apply(this, arguments);
            };
        }
    }
    
    // Add date display to PDF generation
    if (window.generateReportPreview) {
        const originalGenerateReportPreview = window.generateReportPreview;
        window.generateReportPreview = function() {
            console.log('[Date Fix] Adding date to report preview...');
            
            // Call original function
            const result = originalGenerateReportPreview.apply(this, arguments);
            
            // Add date to report header if not already present
            setTimeout(() => {
                const reportHeader = document.querySelector('.report-header, .header, h1');
                if (reportHeader && window.exportData) {
                    const dateElement = document.createElement('div');
                    dateElement.style.cssText = 'font-size: 1.2em; margin-top: 10px; color: #666;';
                    dateElement.textContent = `Report Date: ${window.exportData.date}`;
                    
                    // Check if date not already added
                    if (!reportHeader.querySelector('[data-report-date]')) {
                        dateElement.setAttribute('data-report-date', 'true');
                        reportHeader.appendChild(dateElement);
                    }
                }
            }, 100);
            
            return result;
        };
    }
    
    console.log('[Date Fix] Accounting date fix initialized');
})();