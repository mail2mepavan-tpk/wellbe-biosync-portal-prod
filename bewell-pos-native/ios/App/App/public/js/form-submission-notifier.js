/**
 * Real-time Form Submission Notifier
 * Provides multiple notification methods for new form submissions
 */

class FormSubmissionNotifier {
    constructor() {
        this.lastCheckTime = new Date();
        this.checkInterval = null;
        this.websocket = null;
        this.audioEnabled = localStorage.getItem('bewell_audio_alerts') !== 'false';
        this.notificationsEnabled = localStorage.getItem('bewell_browser_notifications') !== 'false';
        this.toastContainer = null;
        this.notificationSound = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLWizMGHm7A7OmfWRUMVqzn4rZrIAY+k9n1mHUnBSuByfHeiTsKH2q+6+OlUhYMU6bi6rpqHwU5iM3u2IVFDh9qwOzipFwaCFOo5OivazAGNofP8NqKPwsUYLzq46xWGAhJnt/yxHkeBiyAzPLaizsIGGS56+isUhQKTKPi8LllHgU0iMzw3YlBCxlmueribFYVCkml4vLAajMGNILK79yIOQgUXrTm5axeFAlFoN3yvmggBTGAx+/chEULF2S57OOqVRUKSaPd87hpJAU0gsbv3YNDDhlkvOvjrVUXDEWh3/GzaDEFMIDB69uJPwgZbL7r5adVGApJoeL0v2ooBS9+xOraizsIHGzA7OihVBYISKPh8r1pJwUxgMXu2oo/ChVmvuzhplkVC0ai4PK+azIFMn/G8tiJOQkUY7jq46hVFwxMpuP1xHEcBTJ9xevah0cMF2G25uGmWBkKR6df8sFsJAU2gcby2oo7ChRiu+nkq1kilETABAABIJEJQEJAIUBDYEBAIwQlQCNAI2AjICNAIyQBBAEwEUAQwBBARCAg');
        
        this.init();
    }
    
    init() {
        this.createToastContainer();
        this.requestNotificationPermission();
        this.startPolling();
        this.initializeWebSocket();
        this.addNotificationControls();
    }
    
    // Create toast notification container
    createToastContainer() {
        this.toastContainer = document.createElement('div');
        this.toastContainer.id = 'form-notification-container';
        this.toastContainer.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            pointer-events: none;
        `;
        document.body.appendChild(this.toastContainer);
    }
    
    // Request browser notification permission
    async requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                this.showToast('Browser notifications enabled!', 'success');
            }
        }
    }
    
    // Start polling for new submissions (backup for WebSocket)
    startPolling() {
        // Check every 30 seconds
        this.checkInterval = setInterval(() => {
            this.checkForNewSubmissions();
        }, 30000);
        
        // Initial check
        this.checkForNewSubmissions();
    }
    
    // Initialize WebSocket connection for real-time updates
    initializeWebSocket() {
        // This would connect to a WebSocket endpoint
        // For now, we'll use polling as the primary method
        // WebSocket implementation would go here when backend supports it
    }
    
    // Check for new form submissions
    async checkForNewSubmissions() {
        try {
            const response = await fetch('/.netlify/functions/patient-forms-list', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    since: this.lastCheckTime.toISOString(),
                    limit: 10
                })
            });
            
            if (!response.ok) return;
            
            const data = await response.json();
            
            if (data.forms && data.forms.length > 0) {
                data.forms.forEach(form => {
                    this.notifyNewSubmission(form);
                });
                
                // Update last check time
                this.lastCheckTime = new Date();
            }
        } catch (error) {
            console.error('Error checking for new submissions:', error);
        }
    }
    
    // Send notifications for new submission
    notifyNewSubmission(form) {
        const formTypes = {
            'blood-urine-consent': 'Blood & Urine Testing',
            'chiropractic-intake': 'Chiropractic Intake',
            'colon-therapy-intake': 'Colon Hydrotherapy',
            'massage-intake': 'Massage Therapy',
            'iv-vitamin-peptide-intake': 'IV/Vitamin/Peptide',
            'unified-intake': 'Unified Intake'
        };
        
        const formType = formTypes[form.form_type] || form.form_type;
        const message = `New ${formType} form from ${form.patient_name}`;
        
        // Show toast notification
        this.showToast(message, 'info', form.id);
        
        // Play sound if enabled
        if (this.audioEnabled) {
            this.playNotificationSound();
        }
        
        // Show browser notification if enabled and permitted
        if (this.notificationsEnabled && 'Notification' in window && Notification.permission === 'granted') {
            this.showBrowserNotification(message, form);
        }
    }
    
    // Show toast notification
    showToast(message, type = 'info', formId = null) {
        const toast = document.createElement('div');
        toast.className = `notification-toast ${type}`;
        toast.style.cssText = `
            background: ${type === 'success' ? '#4CAF50' : '#2196F3'};
            color: white;
            padding: 16px 24px;
            margin-bottom: 10px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            cursor: ${formId ? 'pointer' : 'default'};
            pointer-events: all;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            gap: 12px;
            max-width: 350px;
        `;
        
        // Add icon
        const icon = document.createElement('span');
        icon.innerHTML = type === 'success' ? '✓' : '📋';
        icon.style.fontSize = '20px';
        toast.appendChild(icon);
        
        // Add message
        const messageEl = document.createElement('span');
        messageEl.textContent = message;
        messageEl.style.flex = '1';
        toast.appendChild(messageEl);
        
        // Add close button
        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '×';
        closeBtn.style.cssText = `
            background: none;
            border: none;
            color: white;
            font-size: 24px;
            cursor: pointer;
            padding: 0;
            margin-left: 12px;
            opacity: 0.8;
        `;
        closeBtn.onclick = () => this.removeToast(toast);
        toast.appendChild(closeBtn);
        
        // Click to view form
        if (formId) {
            toast.onclick = (e) => {
                if (e.target !== closeBtn) {
                    window.open(`/staff/view-patient-form.html?id=${formId}`, '_blank');
                }
            };
        }
        
        // Add to container
        this.toastContainer.appendChild(toast);
        
        // Animate in
        setTimeout(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(0)';
        }, 10);
        
        // Auto remove after 10 seconds
        setTimeout(() => {
            this.removeToast(toast);
        }, 10000);
    }
    
    // Remove toast with animation
    removeToast(toast) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }
    
    // Play notification sound
    playNotificationSound() {
        this.notificationSound.play().catch(err => {
            console.log('Could not play notification sound:', err);
        });
    }
    
    // Show browser notification
    showBrowserNotification(message, form) {
        const notification = new Notification('New Form Submission', {
            body: message,
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: `form-${form.id}`,
            requireInteraction: false,
            data: { formId: form.id }
        });
        
        // Click to open form
        notification.onclick = (event) => {
            event.preventDefault();
            window.focus();
            window.open(`/staff/view-patient-form.html?id=${form.id}`, '_blank');
            notification.close();
        };
    }
    
    // Add notification control buttons to the page
    addNotificationControls() {
        const controls = document.createElement('div');
        controls.id = 'notification-controls';
        controls.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: white;
            padding: 12px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            display: flex;
            gap: 10px;
            align-items: center;
            z-index: 1000;
        `;
        
        // Sound toggle
        const soundToggle = document.createElement('button');
        soundToggle.innerHTML = this.audioEnabled ? '🔔' : '🔕';
        soundToggle.title = 'Toggle sound notifications';
        soundToggle.style.cssText = `
            background: none;
            border: 1px solid #ddd;
            border-radius: 4px;
            padding: 8px;
            cursor: pointer;
            font-size: 18px;
        `;
        soundToggle.onclick = () => {
            this.audioEnabled = !this.audioEnabled;
            localStorage.setItem('bewell_audio_alerts', this.audioEnabled);
            soundToggle.innerHTML = this.audioEnabled ? '🔔' : '🔕';
            this.showToast(`Sound notifications ${this.audioEnabled ? 'enabled' : 'disabled'}`, 'success');
        };
        
        // Browser notification toggle
        const notifToggle = document.createElement('button');
        notifToggle.innerHTML = this.notificationsEnabled ? '💬' : '🚫';
        notifToggle.title = 'Toggle browser notifications';
        notifToggle.style.cssText = soundToggle.style.cssText;
        notifToggle.onclick = () => {
            this.notificationsEnabled = !this.notificationsEnabled;
            localStorage.setItem('bewell_browser_notifications', this.notificationsEnabled);
            notifToggle.innerHTML = this.notificationsEnabled ? '💬' : '🚫';
            this.showToast(`Browser notifications ${this.notificationsEnabled ? 'enabled' : 'disabled'}`, 'success');
            
            if (this.notificationsEnabled && Notification.permission === 'default') {
                this.requestNotificationPermission();
            }
        };
        
        // Test button
        const testBtn = document.createElement('button');
        testBtn.innerHTML = 'Test Alert';
        testBtn.style.cssText = `
            background: #A47C5B;
            color: white;
            border: none;
            border-radius: 4px;
            padding: 8px 16px;
            cursor: pointer;
            font-size: 14px;
        `;
        testBtn.onclick = () => {
            this.notifyNewSubmission({
                id: 'test-' + Date.now(),
                form_type: 'unified-intake',
                patient_name: 'Test Patient'
            });
        };
        
        controls.appendChild(soundToggle);
        controls.appendChild(notifToggle);
        controls.appendChild(testBtn);
        
        // Only add controls to staff pages
        if (window.location.pathname.includes('/staff/') || window.location.pathname.includes('secure-staff-portal')) {
            document.body.appendChild(controls);
        }
    }
    
    // Cleanup
    destroy() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
        }
        if (this.websocket) {
            this.websocket.close();
        }
        if (this.toastContainer) {
            this.toastContainer.remove();
        }
    }
}

// Auto-initialize on staff pages
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (window.location.pathname.includes('/staff/') || window.location.pathname.includes('secure-staff-portal')) {
            window.formNotifier = new FormSubmissionNotifier();
        }
    });
} else {
    if (window.location.pathname.includes('/staff/') || window.location.pathname.includes('secure-staff-portal')) {
        window.formNotifier = new FormSubmissionNotifier();
    }
}