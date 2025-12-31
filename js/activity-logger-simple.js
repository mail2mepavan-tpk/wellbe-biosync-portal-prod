/**
 * Simplified Activity Logger - No Dependencies
 * Safe fallback version that won't break the page
 */

class SimpleActivityLogger {
    constructor() {
        this.isEnabled = false;
        this.queue = [];
        console.log('📝 Simple Activity Logger initialized (no external dependencies)');
    }

    // Safe initialization that won't fail
    initialize() {
        // Check if we have required dependencies
        if (window.supabase && window.BeWellConfig) {
            try {
                const { createClient } = window.supabase;
                this.supabase = createClient(
                    window.BeWellConfig.api.supabase.url,
                    window.BeWellConfig.api.supabase.anonKey
                );
                this.isEnabled = true;
                console.log('✅ Simple Activity Logger enabled with Supabase');
            } catch (error) {
                console.warn('Activity Logger: Supabase setup failed, continuing without logging');
                this.isEnabled = false;
            }
        } else {
            console.warn('Activity Logger: Dependencies not available, continuing without logging');
            this.isEnabled = false;
        }
    }

    // Safe logging method that never throws errors
    async log(actionType, actionDetails = {}) {
        try {
            // Always try to initialize if not enabled
            if (!this.isEnabled) {
                this.initialize();
            }

            // If still not enabled, just log to console and continue
            if (!this.isEnabled) {
                console.log(`📝 Activity: ${actionType}`, actionDetails);
                return;
            }

            // Queue the log entry for batch processing
            this.queue.push({
                activity_type: actionType,
                activity_description: `${actionType} - ${JSON.stringify(actionDetails)}`,
                created_at: new Date().toISOString(),
                metadata: actionDetails
            });

            // Process queue if it gets too large
            if (this.queue.length > 10) {
                this.flush();
            }

        } catch (error) {
            // Never let logging errors break the main application
            console.warn('Activity logging failed safely:', error.message);
        }
    }

    // Safe flush method
    async flush() {
        if (!this.isEnabled || this.queue.length === 0) {
            return;
        }

        try {
            // Attempt to save to database
            const { error } = await this.supabase
                .from('activity_logs')
                .insert(this.queue);

            if (error) {
                console.warn('Activity logs batch save failed:', error.message);
            } else {
                console.log(`📝 Saved ${this.queue.length} activity logs`);
            }

            // Clear queue regardless of success/failure
            this.queue = [];

        } catch (error) {
            console.warn('Activity flush failed safely:', error.message);
            // Clear queue to prevent memory buildup
            this.queue = [];
        }
    }

    // Error logging that never fails
    logError(error, context = 'unknown') {
        try {
            console.error(`🚨 Error in ${context}:`, error);
            this.log('error', {
                error_message: error.message || error.toString(),
                context: context,
                stack: error.stack || 'no stack trace'
            });
        } catch (e) {
            // Even error logging won't break the app
            console.warn('Error logging failed safely');
        }
    }
}

// Create global instance that's always safe to use
window.activityLogger = new SimpleActivityLogger();

// Auto-initialize after a short delay
setTimeout(() => {
    if (window.activityLogger) {
        window.activityLogger.initialize();
    }
}, 2000);

// Flush logs before page unload
window.addEventListener('beforeunload', () => {
    if (window.activityLogger) {
        window.activityLogger.flush();
    }
});