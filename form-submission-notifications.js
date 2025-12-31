// Form Submission Notifications for Be Well Front Desk Dashboard
// Polls for new form submissions and shows alerts using existing notification system

(function() {
    'use strict';
    
    // Killswitch - easy disable
    if (localStorage.getItem('disableFormAlerts') === 'true') {
        console.log('[FormAlerts] Form alerts disabled by killswitch');
        return;
    }

    const POLL_MS = 30000; // 30 seconds
    const KEY = 'forms:lastSeenAt';
    const host = document.getElementById('notificationHost');
    const bell = document.getElementById('notifBell');
    const badge = document.getElementById('notifBadge');
    let unreadForms = 0;
    let unreadTasks = 0; // Track task notifications separately
    let pollTimeout = null;

    // Initialize Supabase client using global config
    function getSupabaseClient() {
        if (window.supabase && window.supabase.createClient) {
            // Use global configuration from bewell-config.js
            const supabaseUrl = window.BEWELL_CONFIG?.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
            const supabaseAnonKey = window.BEWELL_CONFIG?.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
            return window.supabase.createClient(supabaseUrl, supabaseAnonKey);
        }
        console.error('[FormAlerts] Supabase not available');
        return null;
    }

    // Seed lastSeenAt so we don't back-notify on first load
    function initializeLastSeen() {
        if (!localStorage.getItem(KEY)) {
            localStorage.setItem(KEY, new Date().toISOString());
            console.log('[FormAlerts] Initialized lastSeenAt to prevent back-notifications');
        }
    }

    // Fetch new form submissions since last check
    async function fetchNewSubmissions(sinceIso) {
        const supabase = getSupabaseClient();
        if (!supabase) return [];

        try {
            console.log(`[FormAlerts] Checking for submissions since ${sinceIso}`);
            
            // Use the unified view we created
            const { data, error } = await supabase
                .from('form_submissions_view')
                .select('*')
                .gt('created_at', sinceIso)
                .order('created_at', { ascending: true });

            if (error) {
                console.error('[FormAlerts] Supabase query error:', error);
                return [];
            }

            console.log(`[FormAlerts] Found ${data?.length || 0} new submissions`);
            return data || [];

        } catch (e) {
            console.error('[FormAlerts] Fetch error:', e);
            return [];
        }
    }

    // Show toast notification
    function showToast(msg, type = 'info') {
        if (window.globalTaskNotifications?.toast) {
            // Use existing toast system if available
            window.globalTaskNotifications.toast(msg, { type });
        } else if (host) {
            // Fallback toast using existing notification host
            const el = document.createElement('div');
            el.style.cssText = `
                background: ${type === 'info' ? '#3b82f6' : '#111'};
                color: #fff;
                padding: 12px 16px;
                margin-top: 8px;
                border-radius: 8px;
                box-shadow: 0 6px 20px rgba(0,0,0,0.2);
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                font-size: 14px;
                max-width: 350px;
                word-wrap: break-word;
                animation: slideIn 0.3s ease-out;
            `;
            el.innerHTML = `
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="font-size: 18px;">📄</span>
                    <span>${msg}</span>
                </div>
            `;
            
            host.appendChild(el);
            
            // Auto-remove after 6 seconds
            setTimeout(() => {
                el.style.animation = 'slideOut 0.3s ease-out forwards';
                setTimeout(() => el.remove(), 300);
            }, 6000);
        }
    }

    // Update badge with combined count (tasks + forms)
    function updateBadge() {
        if (!badge) return;
        
        const total = unreadTasks + unreadForms;
        if (total > 0) {
            badge.textContent = String(total);
            badge.hidden = false;
            badge.style.background = unreadForms > 0 ? '#3b82f6' : '#e11d48'; // Blue for forms, red for tasks
        } else {
            badge.hidden = true;
        }
    }

    // Show browser notification
    function showBrowserNotification(count, forms) {
        if ('Notification' in window && Notification.permission === 'granted') {
            const formTypes = [...new Set(forms.map(f => f.specific_form_type))];
            const body = count === 1 
                ? `New ${formTypes[0]} submission from ${forms[0].patient_name}`
                : `${count} new form submissions: ${formTypes.slice(0,2).join(', ')}${formTypes.length > 2 ? '...' : ''}`;
                
            new Notification('Be Well - New Form Submission', {
                body,
                icon: '/logo.png',
                badge: '/logo.png',
                tag: 'form-submission',
                requireInteraction: false
            });
        }
    }

    // Main polling function
    async function pollForSubmissions() {
        try {
            const sinceIso = localStorage.getItem(KEY);
            const submissions = await fetchNewSubmissions(sinceIso);
            
            if (submissions.length > 0) {
                // Update last seen timestamp to most recent submission
                const latest = submissions[submissions.length - 1];
                localStorage.setItem(KEY, latest.created_at);
                
                // Show notifications
                const msg = submissions.length === 1 
                    ? `New form: ${submissions[0].specific_form_type} - ${submissions[0].patient_name}`
                    : `${submissions.length} new form submissions received`;
                    
                showToast(msg, 'info');
                showBrowserNotification(submissions.length, submissions);
                
                // Update badge count
                unreadForms += submissions.length;
                updateBadge();
                
                console.log(`[FormAlerts] Processed ${submissions.length} new submissions`);
            }
            
        } catch (e) {
            console.warn('[FormAlerts] Poll error:', e);
        } finally {
            // Schedule next poll
            pollTimeout = setTimeout(pollForSubmissions, POLL_MS);
        }
    }

    // Reset form notifications when bell is clicked
    function handleBellClick() {
        if (unreadForms > 0) {
            console.log(`[FormAlerts] Clearing ${unreadForms} form notifications`);
            unreadForms = 0;
            updateBadge();
        }
    }

    // Initialize form submission monitoring
    function init() {
        console.log('[FormAlerts] Initializing form submission monitoring...');
        
        // Check if user is logged in (same check as task notifications)
        const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
        if (!currentUser.username) {
            console.log('[FormAlerts] User not logged in, skipping form alerts');
            return;
        }
        
        // Initialize last seen timestamp
        initializeLastSeen();
        
        // Request browser notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().catch(() => {
                console.log('[FormAlerts] Notification permission denied');
            });
        }
        
        // Add bell click handler
        if (bell) {
            bell.addEventListener('click', handleBellClick);
        }
        
        // Start polling after a short delay
        setTimeout(pollForSubmissions, 5000); // Wait 5 seconds for page to fully load
        
        console.log(`[FormAlerts] Form submission monitoring active (${POLL_MS/1000}s intervals)`);
    }

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
        if (pollTimeout) {
            clearTimeout(pollTimeout);
        }
    });

    // Expose for debugging
    window.formSubmissionAlerts = {
        checkNow: pollForSubmissions,
        disable: () => {
            localStorage.setItem('disableFormAlerts', 'true');
            if (pollTimeout) clearTimeout(pollTimeout);
            console.log('[FormAlerts] Disabled form alerts');
        },
        enable: () => {
            localStorage.removeItem('disableFormAlerts');
            location.reload();
        },
        getStatus: () => ({
            unreadForms,
            lastSeen: localStorage.getItem(KEY),
            isPolling: !!pollTimeout
        })
    };

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();