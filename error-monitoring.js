// Error Monitoring System for Be Well Lifestyle Centers
// This script provides comprehensive error tracking and monitoring

class ErrorMonitor {
    constructor(options = {}) {
        this.projectId = options.projectId || 'bewellcenters';
        this.environment = options.environment || 'production';
        this.userId = options.userId || null;
        this.apiEndpoint = options.apiEndpoint || null;
        this.enableConsoleLogging = options.enableConsoleLogging === true; // Disabled by default
        this.enableSentry = options.enableSentry !== false;
        
        this.init();
    }

    init() {
        // Initialize Sentry if enabled
        if (this.enableSentry && window.Sentry) {
            this.initSentry();
        }

        // Set up global error handlers
        this.setupGlobalErrorHandlers();

        // Set up performance monitoring
        this.setupPerformanceMonitoring();

        // Set up user session tracking
        this.setupSessionTracking();

        // console.log('🔍 Error monitoring initialized');
    }

    initSentry() {
        // Only initialize Sentry if a valid DSN is provided
        const sentryDsn = ""; // Add your actual Sentry DSN here when available
        
        if (!sentryDsn || sentryDsn.includes("your-sentry-dsn")) {
            // console.log('Sentry monitoring disabled - no valid DSN configured');
            return;
        }
        
        window.Sentry.init({
            dsn: sentryDsn,
            environment: this.environment,
            beforeSend: (event) => {
                // Filter out noise and sensitive data
                if (event.exception) {
                    const error = event.exception.values[0];
                    if (error.value && error.value.includes('Script error')) {
                        return null; // Don't send generic script errors
                    }
                }
                return event;
            },
            tracesSampleRate: 0.1, // 10% of transactions
        });

        if (this.userId) {
            window.Sentry.setUser({ id: this.userId });
        }
    }

    setupGlobalErrorHandlers() {
        // Handle uncaught JavaScript errors
        window.onerror = (message, source, lineno, colno, error) => {
            this.logError({
                type: 'javascript_error',
                message: message,
                source: source,
                line: lineno,
                column: colno,
                error: error ? error.stack : null,
                url: window.location.href,
                userAgent: navigator.userAgent,
                timestamp: new Date().toISOString()
            });
            return false; // Don't prevent default error handling
        };

        // Handle unhandled promise rejections
        window.onunhandledrejection = (event) => {
            this.logError({
                type: 'unhandled_promise_rejection',
                message: event.reason ? event.reason.toString() : 'Unknown promise rejection',
                error: event.reason ? event.reason.stack : null,
                url: window.location.href,
                userAgent: navigator.userAgent,
                timestamp: new Date().toISOString()
            });
        };

        // Handle fetch errors
        this.monitorFetchErrors();
    }

    monitorFetchErrors() {
        const originalFetch = window.fetch;
        window.fetch = async (...args) => {
            try {
                const response = await originalFetch(...args);
                
                if (!response.ok) {
                    this.logError({
                        type: 'fetch_error',
                        message: `HTTP ${response.status} - ${response.statusText}`,
                        url: args[0],
                        status: response.status,
                        statusText: response.statusText,
                        timestamp: new Date().toISOString()
                    });
                }
                
                return response;
            } catch (error) {
                this.logError({
                    type: 'fetch_network_error',
                    message: error.message,
                    url: args[0],
                    error: error.stack,
                    timestamp: new Date().toISOString()
                });
                throw error;
            }
        };
    }

    setupPerformanceMonitoring() {
        // Monitor page load performance
        window.addEventListener('load', () => {
            setTimeout(() => {
                const perfData = performance.getEntriesByType('navigation')[0];
                if (perfData) {
                    this.logPerformance({
                        type: 'page_load',
                        loadTime: perfData.loadEventEnd - perfData.fetchStart,
                        domContentLoaded: perfData.domContentLoadedEventEnd - perfData.fetchStart,
                        firstPaint: this.getFirstPaint(),
                        url: window.location.href,
                        timestamp: new Date().toISOString()
                    });
                }
            }, 1000);
        });

        // Monitor long tasks
        if ('PerformanceObserver' in window) {
            try {
                const observer = new PerformanceObserver((list) => {
                    list.getEntries().forEach((entry) => {
                        if (entry.duration > 50) { // Log tasks longer than 50ms
                            this.logPerformance({
                                type: 'long_task',
                                duration: entry.duration,
                                startTime: entry.startTime,
                                url: window.location.href,
                                timestamp: new Date().toISOString()
                            });
                        }
                    });
                });
                observer.observe({ entryTypes: ['longtask'] });
            } catch (e) {
                console.warn('Performance monitoring not available');
            }
        }
    }

    getFirstPaint() {
        const perfEntries = performance.getEntriesByType('paint');
        const firstPaint = perfEntries.find(entry => entry.name === 'first-paint');
        return firstPaint ? firstPaint.startTime : null;
    }

    setupSessionTracking() {
        // Track page views
        this.trackPageView();

        // Track user interactions
        this.trackUserInteractions();

        // Track time on page
        this.trackTimeOnPage();
    }

    trackPageView() {
        this.logEvent({
            type: 'page_view',
            url: window.location.href,
            referrer: document.referrer,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent
        });
    }

    trackUserInteractions() {
        // Track button clicks
        document.addEventListener('click', (event) => {
            if (event.target.tagName === 'BUTTON' || event.target.closest('button')) {
                const button = event.target.tagName === 'BUTTON' ? event.target : event.target.closest('button');
                this.logEvent({
                    type: 'button_click',
                    buttonText: button.textContent.trim(),
                    buttonId: button.id,
                    buttonClass: button.className,
                    url: window.location.href,
                    timestamp: new Date().toISOString()
                });
            }
        });

        // Track form submissions
        document.addEventListener('submit', (event) => {
            const form = event.target;
            this.logEvent({
                type: 'form_submit',
                formId: form.id,
                formClass: form.className,
                url: window.location.href,
                timestamp: new Date().toISOString()
            });
        });
    }

    trackTimeOnPage() {
        const startTime = Date.now();
        
        window.addEventListener('beforeunload', () => {
            const timeOnPage = Date.now() - startTime;
            this.logEvent({
                type: 'time_on_page',
                duration: timeOnPage,
                url: window.location.href,
                timestamp: new Date().toISOString()
            });
        });
    }

    logError(errorData) {
        // Send to Sentry if available
        if (window.Sentry) {
            window.Sentry.captureException(new Error(errorData.message), {
                extra: errorData
            });
        }

        // Console logging for development
        if (this.enableConsoleLogging) {
            console.error('🚨 Error logged:', errorData);
        }

        // Send to custom endpoint if configured
        if (this.apiEndpoint) {
            this.sendToEndpoint('error', errorData);
        }

        // Store locally for debugging
        this.storeLocally('errors', errorData);
    }

    logPerformance(perfData) {
        if (this.enableConsoleLogging) {
            console.log('📊 Performance logged:', perfData);
        }

        if (this.apiEndpoint) {
            this.sendToEndpoint('performance', perfData);
        }

        this.storeLocally('performance', perfData);
    }

    logEvent(eventData) {
        if (this.enableConsoleLogging) {
            console.log('📈 Event logged:', eventData);
        }

        if (this.apiEndpoint) {
            this.sendToEndpoint('event', eventData);
        }

        this.storeLocally('events', eventData);
    }

    sendToEndpoint(type, data) {
        fetch(this.apiEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                type: type,
                data: data,
                projectId: this.projectId,
                environment: this.environment,
                userId: this.userId
            })
        }).catch(error => {
            console.warn('Failed to send monitoring data:', error);
        });
    }

    storeLocally(type, data) {
        try {
            const key = `monitoring_${type}`;
            const existing = JSON.parse(localStorage.getItem(key) || '[]');
            existing.push(data);
            
            // Keep only last 50 entries to prevent storage bloat
            if (existing.length > 50) {
                existing.splice(0, existing.length - 50);
            }
            
            localStorage.setItem(key, JSON.stringify(existing));
        } catch (error) {
            console.warn('Failed to store monitoring data locally:', error);
        }
    }

    // Public methods for manual logging
    captureError(error, context = {}) {
        this.logError({
            type: 'manual_error',
            message: error.message,
            error: error.stack,
            context: context,
            url: window.location.href,
            timestamp: new Date().toISOString()
        });
    }

    captureMessage(message, level = 'info', context = {}) {
        this.logEvent({
            type: 'manual_message',
            message: message,
            level: level,
            context: context,
            url: window.location.href,
            timestamp: new Date().toISOString()
        });
    }

    setUser(userId, userData = {}) {
        this.userId = userId;
        if (window.Sentry) {
            window.Sentry.setUser({ id: userId, ...userData });
        }
    }

    // Debug methods
    getStoredErrors() {
        return JSON.parse(localStorage.getItem('monitoring_errors') || '[]');
    }

    getStoredPerformance() {
        return JSON.parse(localStorage.getItem('monitoring_performance') || '[]');
    }

    getStoredEvents() {
        return JSON.parse(localStorage.getItem('monitoring_events') || '[]');
    }

    clearStoredData() {
        localStorage.removeItem('monitoring_errors');
        localStorage.removeItem('monitoring_performance');
        localStorage.removeItem('monitoring_events');
        console.log('🧹 Monitoring data cleared');
    }
}

// Initialize global error monitor
window.errorMonitor = new ErrorMonitor({
    projectId: 'bewellcenters',
    environment: window.location.hostname === 'localhost' ? 'development' : 'production',
    enableConsoleLogging: false, // Disable console logging
    enableSentry: true
});

// Export for manual usage
window.ErrorMonitor = ErrorMonitor;