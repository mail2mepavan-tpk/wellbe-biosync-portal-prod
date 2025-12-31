// Global Task Notification System for Be Well LifeStyle Centers
// This script enables task notifications to appear on any page of the website

(function() {
    // Configuration
    const CHECK_INTERVAL = 60000; // Check every minute
    const NOTIFICATION_SOUND_URL = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSl+zPLaizsIGWm98OScTgwOUKjj8LVmGwU1jdXzzn0vBCF1xe/glEILElyx6OyrWBUIQ5zd8sFuIAUrdM/z248+CRZns+7ws1sSDk6g4/G7aB0GM4ja8siAMgQfcsLu45dGDBFYr+ftrVoZCECY3PLEcSEEInXO8dmNPAkXZLHt8LVdFApMnt/yvmofBDuP1/PNeSsFJHfG7+KaSQ0PWqzn77BcGAU+lNzzxnUkBSh+zPDajzsIGWi57OukUhELTp/l78NwIAUme8vy3YxACBVlr+ztrVwTCkmY3/PGdSQFKHfH8N+VRA0RWqzl7qtWFghAl9z0xngjBCh+z/HajDsHFmm47OyfUBELTKLh8bllHQUvhtXy0HsoBCN2yO7ektAKFFiz5vGpWBUJQpnY88R1KAQleMjw3Y5ABBQ9bu3vsVkSDEml4PG2YR0GLYzX8s+CMgUjdcbv45hLDBFZrOjur1oVCT+W3PLIdycFJHfH8N+UQwsUXLLk7qxXFgdAltv0yHkiBCp90fLajDwHFmiz7uyeVRIKTKLh8blnHwUvh9jw0HkqBSF5y+7dkEAKFFqt5+2uWRUJQZfZ88Z1KAUjecnv345BCRQ+hOXxtGAaBzCJ0vLQeioGI3fH8N+URwsRWqzn7q9ZGQlBltPyxnYkBCh+zPHajz0IF2m36+2hUBEMTKPi8blnHgUuhdjyz3soBSJ3x+/gkUULEVqu5OyqVRUIRJve8sNwIAUogsbv4JNDCRVdr+3trVoXCEOY3vLHcicFJHfH8N+VRAsQWqvn7q9aGAhAltvyxnUkBCh+zPDajz0IF2m37OyfUREKS6Pi8blnHwUvh9jy0HkqBSN3yPDfkUULEVmu5+2sVxYIQpfa88d3KAUmeMny3Y1ACBVlsO3tr1sVCkib3/HGdCYEKHfH8OCVRQsRWq3n7q5aFwlBltv0xnUkBCh+zPDajz0IF2m36+yfUBEMTKPi8blnHgUuh9jy0HkqBSJ3yPDfkUULEVqu5+2sVhYIQpfa88d3KAUmeMny3Y1ACBVlsO3tr1sVCkub3/HGdCYEKHfH8OCVRQsRWq3n7q5aFwlBltv0xnUkBCh+zPDajz0IF2m36+yfUBEMTKPi8blnHgUuh9jy0HkqBSJ3yPDfkUULEVqu5+2sVhYIQpfa88d3KAUmeMny3Y1ACBVlsO3tr1sVCkub3/HGdCYEKHfH8OCVRQsRWq3n7q5aFwlBltv0xnUkBCh+zPDajz0IF2m36+yfUBEMTKPi8blnHgUuh9jy0HkqBSJ3yPDfkUULEVqu5+2sVhYIQpfa88d3KAUmeMny3Y1ACBVlsO3tr1sVCw==';
    
    let lastCheckTime = null;
    let notificationInterval = null;
    let acknowledgedTasks = new Set();
    let audioContext = null;
    let isCheckingTasks = false;
    
    // Load acknowledged tasks from localStorage
    function loadAcknowledgedTasks() {
        const stored = localStorage.getItem('globalAcknowledgedTasks');
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                acknowledgedTasks = new Set(parsed);
                // Clean up old acknowledgments (older than 24 hours)
                const dayAgo = Date.now() - (24 * 60 * 60 * 1000);
                acknowledgedTasks = new Set(
                    Array.from(acknowledgedTasks).filter(id => {
                        const parts = id.split('_');
                        const timestamp = parseInt(parts[parts.length - 1]);
                        return timestamp > dayAgo;
                    })
                );
                saveAcknowledgedTasks();
            } catch (e) {
                acknowledgedTasks = new Set();
            }
        }
    }
    
    // Save acknowledged tasks
    function saveAcknowledgedTasks() {
        localStorage.setItem('globalAcknowledgedTasks', JSON.stringify(Array.from(acknowledgedTasks)));
    }
    
    // Initialize audio context
    function initAudioContext() {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }
    
    // Play notification sound
    function playNotificationSound() {
        try {
            initAudioContext();
            const audio = new Audio(NOTIFICATION_SOUND_URL);
            audio.volume = 0.7;
            audio.play().catch(e => console.log('Could not play notification sound:', e));
        } catch (e) {
            console.log('Error playing notification sound:', e);
        }
    }
    
    // Show browser notification
    function showBrowserNotification(task) {
        if ('Notification' in window && Notification.permission === 'granted') {
            const notification = new Notification('Be Well Task Reminder', {
                body: `${task.description}\nDue: ${new Date(task.due_date).toLocaleString()}`,
                icon: '/logo.png',
                badge: '/logo.png',
                tag: `task-${task.id}`,
                requireInteraction: true,
                renotify: true
            });
            
            notification.onclick = () => {
                window.focus();
                // Navigate to task management if not already there
                if (!window.location.pathname.includes('task-management')) {
                    window.location.href = '/task-management-v2.html';
                }
                notification.close();
            };
            
            // Play sound
            playNotificationSound();
        }
    }
    
    // Create floating notification popup
    function createFloatingNotification(task) {
        // Remove any existing notification
        const existing = document.getElementById('global-task-notification');
        if (existing) {
            existing.remove();
        }
        
        const notification = document.createElement('div');
        notification.id = 'global-task-notification';
        notification.innerHTML = `
            <div style="
                position: fixed;
                top: 20px;
                right: 20px;
                background: linear-gradient(135deg, #f44336, #d32f2f);
                color: white;
                padding: 20px;
                border-radius: 8px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.3);
                z-index: 999999;
                max-width: 400px;
                animation: slideIn 0.3s ease-out, pulse 2s infinite;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            ">
                <style>
                    @keyframes slideIn {
                        from { transform: translateX(400px); opacity: 0; }
                        to { transform: translateX(0); opacity: 1; }
                    }
                    @keyframes pulse {
                        0% { box-shadow: 0 4px 20px rgba(0,0,0,0.3); }
                        50% { box-shadow: 0 4px 30px rgba(244,67,54,0.5); }
                        100% { box-shadow: 0 4px 20px rgba(0,0,0,0.3); }
                    }
                </style>
                <div style="display: flex; align-items: start; gap: 15px;">
                    <div style="font-size: 24px;">⚠️</div>
                    <div style="flex: 1;">
                        <h4 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">
                            Task Reminder - ${task.priority.toUpperCase()} Priority
                        </h4>
                        <p style="margin: 0 0 8px 0; font-size: 14px; line-height: 1.4;">
                            ${task.description}
                        </p>
                        <p style="margin: 0 0 12px 0; font-size: 12px; opacity: 0.9;">
                            Due: ${new Date(task.due_date).toLocaleString()}
                        </p>
                        <div style="display: flex; gap: 10px;">
                            <button onclick="window.globalTaskNotifications.goToTasks('${task.id}')" style="
                                background: white;
                                color: #d32f2f;
                                border: none;
                                padding: 8px 16px;
                                border-radius: 4px;
                                cursor: pointer;
                                font-weight: 500;
                                font-size: 13px;
                                transition: opacity 0.2s;
                            ">View Tasks</button>
                            <button onclick="window.globalTaskNotifications.acknowledgeTask('${task.id}')" style="
                                background: rgba(255,255,255,0.2);
                                color: white;
                                border: 1px solid rgba(255,255,255,0.3);
                                padding: 8px 16px;
                                border-radius: 4px;
                                cursor: pointer;
                                font-size: 13px;
                                transition: opacity 0.2s;
                            ">Dismiss</button>
                        </div>
                    </div>
                    <button onclick="window.globalTaskNotifications.acknowledgeTask('${task.id}')" style="
                        background: none;
                        border: none;
                        color: white;
                        font-size: 20px;
                        cursor: pointer;
                        padding: 0;
                        width: 24px;
                        height: 24px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        opacity: 0.7;
                        transition: opacity 0.2s;
                    ">&times;</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Auto-dismiss after 30 seconds if not interacted with
        setTimeout(() => {
            const elem = document.getElementById('global-task-notification');
            if (elem) {
                elem.style.animation = 'slideOut 0.3s ease-out forwards';
                setTimeout(() => elem.remove(), 300);
            }
        }, 30000);
    }
    
    // Check for overdue tasks
    async function checkForOverdueTasks() {
        if (isCheckingTasks) return;
        isCheckingTasks = true;
        
        try {
            // Check if user is logged in
            const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
            if (!currentUser.username) {
                return;
            }
            
            // Don't check if we're on the task management page (but allow dashboard)
            if (window.location.pathname.includes('task-management')) {
                return;
            }
            
            // Load tasks from Supabase using correct config
            const { createClient } = window.supabase;
            const supabaseUrl = window.BEWELL_CONFIG?.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
            const supabaseAnonKey = window.BEWELL_CONFIG?.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
            
            const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
            
            const { data: tasks, error } = await supabaseClient
                .from('tasks')
                .select('*')
                .eq('completed', false)
                .lte('due_date', new Date().toISOString())
                .order('due_date', { ascending: true });
            
            if (error) {
                console.error('Error fetching tasks:', error);
                return;
            }
            
            // Process overdue tasks
            const now = new Date();
            for (const task of tasks) {
                const dueDate = new Date(task.due_date);
                const taskKey = `${task.id}_${dueDate.getTime()}`;
                
                // Skip if already acknowledged
                if (acknowledgedTasks.has(taskKey)) {
                    continue;
                }
                
                // Only notify for high priority tasks or tasks overdue by more than 1 hour
                const hoursOverdue = (now - dueDate) / (1000 * 60 * 60);
                if (task.priority === 'high' || hoursOverdue > 1) {
                    // Show notification
                    showBrowserNotification(task);
                    createFloatingNotification(task);
                    
                    // Mark as notified (but not acknowledged)
                    break; // Only show one notification at a time
                }
            }
        } catch (error) {
            console.error('Error in global task check:', error);
        } finally {
            isCheckingTasks = false;
        }
    }
    
    // Navigate to task management
    function goToTasks(taskId) {
        window.location.href = `/task-management-v2.html${taskId ? '#task-' + taskId : ''}`;
    }
    
    // Acknowledge a task notification
    function acknowledgeTask(taskId) {
        const notification = document.getElementById('global-task-notification');
        if (notification) {
            notification.remove();
        }
        
        // Add to acknowledged set with timestamp
        const taskKey = `${taskId}_${Date.now()}`;
        acknowledgedTasks.add(taskKey);
        saveAcknowledgedTasks();
    }
    
    // Request notification permission
    function requestPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }
    
    // Initialize the global notification system
    function init(options = {}) {
        // Only initialize if user is logged in
        const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
        if (!currentUser.username) {
            return;
        }
        
        // Don't run on task management page (but allow dashboard)
        if (window.location.pathname.includes('task-management')) {
            return;
        }
        
        console.log('Initializing global task notifications...', options.page || 'unknown');
        
        // Load acknowledged tasks
        loadAcknowledgedTasks();
        
        // Request notification permission
        requestPermission();
        
        // Check for tasks immediately
        setTimeout(checkForOverdueTasks, 5000); // Wait 5 seconds for page to fully load
        
        // Set up periodic check
        if (notificationInterval) {
            clearInterval(notificationInterval); // Clear any existing interval
        }
        notificationInterval = setInterval(checkForOverdueTasks, CHECK_INTERVAL);
        
        // Clean up on page unload
        window.addEventListener('beforeunload', () => {
            if (notificationInterval) {
                clearInterval(notificationInterval);
            }
        });
    }
    
    // Expose functions globally
    window.globalTaskNotifications = {
        init,
        goToTasks,
        acknowledgeTask,
        checkNow: checkForOverdueTasks
    };
    
    // Auto-initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();