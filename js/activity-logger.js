/**
 * Activity Logger Module for Be Well
 * Tracks all user activities across the application
 */

class ActivityLogger {
    constructor() {
        this.supabase = null;
        this.sessionId = this.generateSessionId();
        this.queue = [];
        this.flushInterval = 5000; // Flush every 5 seconds
        this.maxQueueSize = 50; // Flush if queue reaches 50 items
        this.isInitialized = false;
        
        // Start the flush timer
        this.startFlushTimer();
        
        // Listen for page unload to flush remaining logs
        window.addEventListener('beforeunload', () => this.flush());
    }
    
    async initialize() {
        if (this.isInitialized) return;
        
        try {
            // Wait for dependencies to load
            if (!window.supabase || !window.BeWellConfig) {
                console.warn('Activity logger: Dependencies not ready, retrying...');
                setTimeout(() => this.initialize(), 1000);
                return;
            }
            
            // Initialize Supabase client
            const { createClient } = window.supabase;
            this.supabase = createClient(
                window.BeWellConfig.api.supabase.url,
                window.BeWellConfig.api.supabase.anonKey
            );
            this.isInitialized = true;
            console.log('✅ Activity logger initialized successfully');
        } catch (error) {
            console.error('Failed to initialize activity logger:', error);
            // Don't break the page, just disable logging
            this.isInitialized = false;
        }
    }
    
    generateSessionId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    
    async getUserInfo() {
        const auth = window.authClient;
        if (!auth || !auth.isAuthenticated()) {
            return {
                user_id: 'anonymous',
                user_name: 'Anonymous',
                user_type: 'anonymous',
                user_role: null
            };
        }
        
        const user = auth.getCurrentUser();
        return {
            user_id: user.id || user.username || user.email,
            user_name: user.name || user.username || 'Unknown',
            user_type: user.type || auth.getUserType(),
            user_role: user.role || null
        };
    }
    
    getContextInfo() {
        return {
            page: window.location.href,
            page_title: document.title,
            user_agent: navigator.userAgent,
            session_id: this.sessionId,
            location: this.detectLocation()
        };
    }
    
    detectLocation() {
        // Try to detect location from URL or localStorage
        const urlParams = new URLSearchParams(window.location.search);
        const urlLocation = urlParams.get('location');
        if (urlLocation) return urlLocation;
        
        const storedLocation = localStorage.getItem('selectedLocation');
        if (storedLocation) return storedLocation;
        
        // Check if URL contains location hints
        const url = window.location.href.toLowerCase();
        if (url.includes('birmingham')) return 'birmingham';
        if (url.includes('berkley')) return 'berkley';
        if (url.includes('uwm')) return 'uwm';
        
        return 'unknown';
    }
    
    async getIPAddress() {
        try {
            // This would need a server endpoint to get the real IP
            // For now, return a placeholder
            return 'server-side-required';
        } catch (error) {
            return 'unknown';
        }
    }
    
    async log(actionType, actionDetails = {}) {
        // Skip logging if initialization failed
        if (!this.isInitialized) {
            await this.initialize();
            if (!this.isInitialized) {
                console.warn('Activity logger not available, skipping log');
                return;
            }
        }
        
        try {
            const userInfo = await this.getUserInfo();
            const contextInfo = this.getContextInfo();
            const ipAddress = await this.getIPAddress();
            
            // Build log entry matching database columns exactly
            const logEntry = {
                activity_type: actionType,  // Main action type (checkin, appointment, billing, etc.)
                activity_description: `${userInfo.user_name || 'Unknown'} - ${actionType}`,  // Description text
                patient_id: null,  // This is for patient-specific activities
                patient_name: null,  // This is for patient-specific activities
                location: contextInfo.location || null,
                created_by: userInfo.user_name || 'System',
                metadata: {  // Store all other data in metadata JSONB field
                    user_id: userInfo.user_id,
                    user_role: userInfo.user_role,
                    user_type: userInfo.user_type,
                    action_details: actionDetails,
                    page_url: contextInfo.page,
                    page_title: contextInfo.page_title,
                    ip_address: ipAddress,
                    user_agent: contextInfo.user_agent,
                    session_id: contextInfo.session_id
                }
            };
            
            // Add to queue
            this.queue.push(logEntry);
            
            // Flush if queue is full
            if (this.queue.length >= this.maxQueueSize) {
                await this.flush();
            }
        } catch (error) {
            console.error('Error logging activity:', error);
        }
    }
    
    async flush() {
        if (this.queue.length === 0 || !this.supabase) return;
        
        const logsToFlush = [...this.queue];
        this.queue = [];
        
        try {
            const { error } = await this.supabase
                .from('activity_logs')
                .insert(logsToFlush);
                
            if (error) {
                console.error('Error flushing activity logs:', error);
                // Re-add failed logs to queue
                this.queue.unshift(...logsToFlush);
            }
        } catch (error) {
            console.error('Error flushing activity logs:', error);
            // Re-add failed logs to queue
            this.queue.unshift(...logsToFlush);
        }
    }
    
    startFlushTimer() {
        setInterval(() => this.flush(), this.flushInterval);
    }
    
    // Convenience methods for common actions
    async logLogin(success = true, details = {}) {
        await this.log(success ? 'login' : 'login_failed', details);
    }
    
    async logLogout(details = {}) {
        await this.log('logout', details);
    }
    
    async logPageView(details = {}) {
        await this.log('page_view', {
            referrer: document.referrer,
            ...details
        });
    }
    
    async logButtonClick(buttonText, details = {}) {
        await this.log('button_click', {
            button_text: buttonText,
            ...details
        });
    }
    
    async logCheckin(action, patientInfo = {}) {
        const actionType = `checkin_${action}`;
        await this.log(actionType, {
            patient_name: patientInfo.name,
            patient_id: patientInfo.id,
            service: patientInfo.service,
            practitioner: patientInfo.practitioner,
            ...patientInfo
        });
    }
    
    async logTask(action, taskInfo = {}) {
        const actionType = `task_${action}`;
        await this.log(actionType, {
            task_title: taskInfo.title,
            task_id: taskInfo.id,
            ...taskInfo
        });
    }
    
    async logInventory(action, itemInfo = {}) {
        const actionType = `inventory_${action}`;
        await this.log(actionType, {
            item_name: itemInfo.name,
            quantity: itemInfo.quantity,
            ...itemInfo
        });
    }
    
    async logError(errorMessage, errorDetails = {}) {
        await this.log('error', {
            error_message: errorMessage,
            stack_trace: errorDetails.stack,
            ...errorDetails
        });
    }
}

// Create global instance
window.activityLogger = new ActivityLogger();

// Auto-log page views
window.addEventListener('load', async () => {
    // Initialize the logger
    await window.activityLogger.initialize();
    
    // Log the page view
    window.activityLogger.logPageView();
});

// Auto-log errors
window.addEventListener('error', (event) => {
    window.activityLogger.logError(event.message, {
        filename: event.filename,
        line: event.lineno,
        column: event.colno,
        stack: event.error?.stack
    });
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ActivityLogger;
}