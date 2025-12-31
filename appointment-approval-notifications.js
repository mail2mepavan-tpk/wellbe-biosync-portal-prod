// Real-time Appointment Approval Popup System for Be Well Front Desk Dashboard
// Replaces the appointment-approvals.html page with popup notifications
// Shows approve/deny buttons when new appointments are made

(function() {
    'use strict';
    
    // Killswitch - easy disable
    if (localStorage.getItem('disableAppointmentAlerts') === 'true') {
        console.log('[AppointmentAlerts] Appointment alerts disabled by killswitch');
        return;
    }

    const POLL_MS = 15000; // 15 seconds - check more frequently than forms
    const KEY = 'appointments:lastSeenAt';
    const host = document.getElementById('notificationHost');
    const bell = document.getElementById('notifBell');
    const badge = document.getElementById('notifBadge');
    let pendingAppointments = 0;
    let unreadTasks = 0; // Track task notifications separately
    let pollTimeout = null;
    let currentPopup = null;
    let realtimeSubscription = null;

    // Initialize Supabase client (reuse existing configuration)
    function getSupabaseClient() {
        if (window.supabase && window.supabase.createClient) {
            const supabaseUrl = 'https://atkfcwdmmwayzyixlpum.supabase.co';
            const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
            return window.supabase.createClient(supabaseUrl, supabaseAnonKey);
        }
        console.error('[AppointmentAlerts] Supabase not available');
        return null;
    }

    // Seed lastSeenAt so we don't back-notify on first load
    function initializeLastSeen() {
        if (!localStorage.getItem(KEY)) {
            localStorage.setItem(KEY, new Date().toISOString());
            console.log('[AppointmentAlerts] Initialized lastSeenAt to prevent back-notifications');
        }
    }

    // Fetch new pending appointments since last check
    async function fetchNewAppointments(sinceIso) {
        const supabase = getSupabaseClient();
        if (!supabase) return [];

        try {
            console.log(`[AppointmentAlerts] Checking for appointments since ${sinceIso}`);
            
            const { data, error } = await supabase
                .from('appointments')
                .select('*')
                .in('status', ['pending', 'confirmed', 'scheduled']) // Use actual enum values from database
                .gt('created_at', sinceIso)
                .order('created_at', { ascending: true });

            if (error) {
                console.error('[AppointmentAlerts] Supabase query error:', error);
                return [];
            }

            console.log(`[AppointmentAlerts] Found ${data?.length || 0} new appointments`);
            return data || [];

        } catch (e) {
            console.error('[AppointmentAlerts] Fetch error:', e);
            return [];
        }
    }

    // Create appointment approval popup
    function createApprovalPopup(appointment) {
        // Remove any existing popup
        if (currentPopup) {
            currentPopup.remove();
            currentPopup = null;
        }

        const firstName = appointment.first_name || appointment.patient_name?.split(' ')[0] || 'Unknown';
        const lastName = appointment.last_name || appointment.patient_name?.split(' ').slice(1).join(' ') || 'Patient';
        const serviceName = appointment.service_name || appointment.service || 'Unknown Service';
        const location = appointment.location || 'Not specified';
        
        // Handle date/time formats
        let appointmentDate = 'Not specified';
        let appointmentTime = 'Not specified';
        
        if (appointment.appointment_date && appointment.appointment_time) {
            appointmentDate = new Date(appointment.appointment_date).toLocaleDateString();
            appointmentTime = appointment.appointment_time;
        } else if (appointment.start_time) {
            const startTime = new Date(appointment.start_time);
            appointmentDate = startTime.toLocaleDateString();
            appointmentTime = startTime.toLocaleTimeString();
        }

        const popup = document.createElement('div');
        popup.id = 'appointment-approval-popup';
        popup.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: white;
            border-radius: 16px;
            padding: 24px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            z-index: 999999;
            max-width: 500px;
            width: 90%;
            border: 3px solid #3E5B3D;
            animation: popupSlideIn 0.4s ease-out;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        `;

        popup.innerHTML = `
            <style>
                @keyframes popupSlideIn {
                    from { 
                        transform: translate(-50%, -50%) scale(0.8); 
                        opacity: 0; 
                    }
                    to { 
                        transform: translate(-50%, -50%) scale(1); 
                        opacity: 1; 
                    }
                }
                @keyframes popupSlideOut {
                    from { 
                        transform: translate(-50%, -50%) scale(1); 
                        opacity: 1; 
                    }
                    to { 
                        transform: translate(-50%, -50%) scale(0.8); 
                        opacity: 0; 
                    }
                }
                .popup-pulse {
                    animation: pulse 2s infinite;
                }
                @keyframes pulse {
                    0% { box-shadow: 0 20px 60px rgba(0,0,0,0.3); }
                    50% { box-shadow: 0 20px 60px rgba(62,91,61,0.4); }
                    100% { box-shadow: 0 20px 60px rgba(0,0,0,0.3); }
                }
            </style>
            
            <!-- Header -->
            <div style="text-align: center; margin-bottom: 20px;">
                <div style="background: linear-gradient(135deg, #3E5B3D, #2c4a2c); color: white; padding: 16px; border-radius: 12px; margin-bottom: 16px;">
                    <h2 style="margin: 0; font-size: 20px; font-weight: 600;">
                        🗓️ New Appointment Request
                    </h2>
                    <p style="margin: 8px 0 0 0; opacity: 0.9; font-size: 14px;">
                        Requires your approval
                    </p>
                </div>
            </div>

            <!-- Patient Info -->
            <div style="background: #f8f9fa; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
                <h3 style="margin: 0 0 12px 0; color: #2d3436; font-size: 18px;">
                    ${firstName} ${lastName}
                </h3>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
                    <div>
                        <div style="color: #6c757d; font-size: 12px; font-weight: 600; text-transform: uppercase; margin-bottom: 4px;">Service</div>
                        <div style="color: #2d3436; font-weight: 500;">${serviceName}</div>
                    </div>
                    <div>
                        <div style="color: #6c757d; font-size: 12px; font-weight: 600; text-transform: uppercase; margin-bottom: 4px;">Location</div>
                        <div style="color: #2d3436; font-weight: 500;">${location}</div>
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                    <div>
                        <div style="color: #6c757d; font-size: 12px; font-weight: 600; text-transform: uppercase; margin-bottom: 4px;">Date</div>
                        <div style="color: #2d3436; font-weight: 500;">${appointmentDate}</div>
                    </div>
                    <div>
                        <div style="color: #6c757d; font-size: 12px; font-weight: 600; text-transform: uppercase; margin-bottom: 4px;">Time</div>
                        <div style="color: #2d3436; font-weight: 500;">${appointmentTime}</div>
                    </div>
                </div>
                
                ${appointment.email ? `
                    <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #e9ecef;">
                        <div style="color: #6c757d; font-size: 12px;">📧 ${appointment.email}</div>
                        ${appointment.phone ? `<div style="color: #6c757d; font-size: 12px;">📱 ${appointment.phone}</div>` : ''}
                    </div>
                ` : ''}
            </div>

            <!-- Action Buttons -->
            <div style="display: flex; gap: 12px; margin-bottom: 16px;">
                <button id="approve-btn" style="
                    flex: 1;
                    background: linear-gradient(135deg, #28a745, #20c997);
                    color: white;
                    border: none;
                    padding: 14px 20px;
                    border-radius: 8px;
                    font-weight: 600;
                    font-size: 14px;
                    cursor: pointer;
                    transition: all 0.3s;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                ">
                    ✅ Approve
                </button>
                <button id="deny-btn" style="
                    flex: 1;
                    background: linear-gradient(135deg, #dc3545, #c82333);
                    color: white;
                    border: none;
                    padding: 14px 20px;
                    border-radius: 8px;
                    font-weight: 600;
                    font-size: 14px;
                    cursor: pointer;
                    transition: all 0.3s;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                ">
                    ❌ Deny
                </button>
            </div>

            <!-- Quick Actions -->
            <div style="display: flex; gap: 8px; justify-content: center;">
                <button id="view-details-btn" style="
                    background: #6c757d;
                    color: white;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 6px;
                    font-size: 12px;
                    cursor: pointer;
                    transition: all 0.3s;
                ">
                    👁️ View Details
                </button>
                <button id="dismiss-btn" style="
                    background: #e9ecef;
                    color: #6c757d;
                    border: none;
                    padding: 8px 16px;
                    border-radius: 6px;
                    font-size: 12px;
                    cursor: pointer;
                    transition: all 0.3s;
                ">
                    Later
                </button>
            </div>
        `;

        // Add event listeners
        popup.querySelector('#approve-btn').addEventListener('click', () => {
            approveAppointment(appointment.id);
        });

        popup.querySelector('#deny-btn').addEventListener('click', () => {
            denyAppointment(appointment.id);
        });

        popup.querySelector('#view-details-btn').addEventListener('click', () => {
            viewAppointmentDetails(appointment.id);
        });

        popup.querySelector('#dismiss-btn').addEventListener('click', () => {
            dismissPopup();
        });

        // Add hover effects
        const buttons = popup.querySelectorAll('button');
        buttons.forEach(btn => {
            btn.addEventListener('mouseenter', () => {
                btn.style.transform = 'translateY(-2px)';
                btn.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
            });
            btn.addEventListener('mouseleave', () => {
                btn.style.transform = 'translateY(0)';
                btn.style.boxShadow = 'none';
            });
        });

        // Add backdrop
        const backdrop = document.createElement('div');
        backdrop.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            z-index: 999998;
            animation: backdropFadeIn 0.3s ease-out;
        `;
        backdrop.innerHTML = `
            <style>
                @keyframes backdropFadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
            </style>
        `;

        document.body.appendChild(backdrop);
        document.body.appendChild(popup);
        
        currentPopup = { popup, backdrop };

        // Add pulse effect
        popup.classList.add('popup-pulse');

        // Auto-dismiss after 2 minutes if no action
        setTimeout(() => {
            if (currentPopup) {
                dismissPopup();
            }
        }, 120000);

        // Play notification sound
        playNotificationSound();
        
        // Show browser notification
        showBrowserNotification(appointment);
    }

    // Approve appointment
    async function approveAppointment(appointmentId) {
        try {
            // Get current user info
            const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
            
            // Call backend handler
            const response = await fetch('/.netlify/functions/appointment-approval-handler', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    appointmentId: appointmentId,
                    action: 'approve',
                    customMessage: null,
                    sendEmail: true, // Default to sending email notification
                    sendSMS: false,
                    staffUser: currentUser.username || 'front-desk'
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.error || 'Failed to approve appointment');
            }

            showToast('✅ Appointment approved successfully!', 'success');
            dismissPopup();
            pendingAppointments = Math.max(0, pendingAppointments - 1);
            updateBadge();

            console.log('[AppointmentAlerts] Appointment approved:', result);

        } catch (error) {
            console.error('[AppointmentAlerts] Error approving appointment:', error);
            showToast('❌ Error approving appointment: ' + error.message, 'error');
        }
    }

    // Deny appointment
    async function denyAppointment(appointmentId) {
        try {
            // Get current user info
            const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
            
            // Call backend handler
            const response = await fetch('/.netlify/functions/appointment-approval-handler', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    appointmentId: appointmentId,
                    action: 'deny',
                    customMessage: null,
                    sendEmail: true, // Default to sending email notification
                    sendSMS: false,
                    staffUser: currentUser.username || 'front-desk'
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.error || 'Failed to deny appointment');
            }

            showToast('❌ Appointment denied successfully!', 'success');
            dismissPopup();
            pendingAppointments = Math.max(0, pendingAppointments - 1);
            updateBadge();

            console.log('[AppointmentAlerts] Appointment denied:', result);

        } catch (error) {
            console.error('[AppointmentAlerts] Error denying appointment:', error);
            showToast('❌ Error denying appointment: ' + error.message, 'error');
        }
    }

    // View appointment details (open original page)
    function viewAppointmentDetails(appointmentId) {
        window.open(`/staff/appointment-approvals.html?appointment_id=${appointmentId}`, '_blank');
        dismissPopup();
    }

    // Dismiss popup
    function dismissPopup() {
        if (currentPopup) {
            const { popup, backdrop } = currentPopup;
            
            popup.style.animation = 'popupSlideOut 0.3s ease-out forwards';
            backdrop.style.animation = 'backdropFadeOut 0.3s ease-out forwards';
            
            setTimeout(() => {
                if (popup.parentNode) popup.remove();
                if (backdrop.parentNode) backdrop.remove();
                currentPopup = null;
            }, 300);
        }
    }

    // Show toast notification
    function showToast(msg, type = 'info') {
        if (window.globalTaskNotifications?.toast) {
            window.globalTaskNotifications.toast(msg, { type });
        } else if (host) {
            const el = document.createElement('div');
            el.style.cssText = `
                background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#3b82f6'};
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
                    <span style="font-size: 18px;">${type === 'success' ? '✅' : type === 'error' ? '❌' : '🗓️'}</span>
                    <span>${msg}</span>
                </div>
            `;
            
            host.appendChild(el);
            
            setTimeout(() => {
                el.style.animation = 'slideOut 0.3s ease-out forwards';
                setTimeout(() => el.remove(), 300);
            }, 4000);
        }
    }

    // Update badge with combined count (tasks + appointments)
    function updateBadge() {
        if (!badge) return;
        
        const total = unreadTasks + pendingAppointments;
        if (total > 0) {
            badge.textContent = String(total);
            badge.hidden = false;
            badge.style.background = pendingAppointments > 0 ? '#28a745' : '#e11d48'; // Green for appointments, red for tasks
        } else {
            badge.hidden = true;
        }
    }

    // Show browser notification
    function showBrowserNotification(appointment) {
        if ('Notification' in window && Notification.permission === 'granted') {
            const firstName = appointment.first_name || appointment.patient_name?.split(' ')[0] || 'Unknown';
            const lastName = appointment.last_name || appointment.patient_name?.split(' ').slice(1).join(' ') || 'Patient';
            const serviceName = appointment.service_name || appointment.service || 'Unknown Service';
            
            new Notification('Be Well - New Appointment Request', {
                body: `${firstName} ${lastName} requested ${serviceName}`,
                icon: '/logo.png',
                badge: '/logo.png',
                tag: 'appointment-approval',
                requireInteraction: true
            });
        }
    }

    // Play notification sound
    function playNotificationSound() {
        try {
            const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSl+zPLaizsIGWm98OScTgwOUKjj8LVmGwU1jdXzzn0vBCF1xe/glEILElyx6OyrWBUIQ5zd8sFuIAUrdM/z248+CRZns+7ws1sSDk6g4/G7aB0GM4ja8siAMgQfcsLu45dGDBFYr+ftrVoZCECY3PLEcSEEInXO8dmNPAkXZLHt8LVdFApMnt/yvmofBDuP1/PNeSsFJHfG7+KaSQ0PWqzn77BcGAU+lNzzxnUkBSh+zPDajzsIGWi57OukUhELTp/l78NwIAUme8vy3YxACBVlr+ztrVwTCkmY3/PGdSQFKHfH8N+VRA0RWqzl7qtWFghAl9z0xngjBCh+z/HajDsHFmm47OyfUBELTKLh8bllHQUvhtXy0HsoBCN2yO7ektAKFFiz5vGpWBUJQpnY88R1KAQleMjw3Y5ABBQ9bu3vsVkSDEml4PG2YR0GLYzX8s+CMgUjdcbv45hLDBFZrOjur1oVCT+W3PLIdycFJHfH8N+UQwsUXLLk7qxXFgdAltv0yHkiBCp90fLajDwHFmiz7uyeVRIKTKLh8blnHwUvh9jw0HkqBSF5y+7dkEAKFFqt5+2uWRUJQZfZ88Z1KAUjecnv345BCRQ+hOXxtGAaBzCJ0vLQeioGI3fH8N+URwsRWqzn7q9ZGQlBltPyxnYkBCh+zPHajz0IF2m36+2hUBEMTKPi8blnHgUuhdjyz3soBSJ3x+/gkUULEVqu5OyqVRUIRJve8sNwIAUogsbv4JNDCRVdr+3trVoXCEOY3vLHcicFJHfH8N+VRAsQWqvn7q9aGAhAltvyxnUkBCh+zPDajz0IF2m37OyfUREKS6Pi8blnHwUvh9jy0HkqBSN3yPDfkUULEVmu5+2sVxYIQpfa88d3KAUmeMny3Y1ACBVlsO3tr1sVCkib3/HGdCYEKHfH8OCVRQsRWq3n7q5aFwlBltv0xnUkBCh+zPDajz0IF2m36+yfUBEMTKPi8blnHgUuh9jy0HkqBSJ3yPDfkUULEVqu5+2sVhYIQpfa88d3KAUmeMny3Y1ACBVlsO3tr1sVCkub3/HGdCYEKHfH8OCVRQsRWq3n7q5aFwlBltv0xnUkBCh+zPDajz0IF2m36+yfUBEMTKPi8blnHgUuh9jy0HkqBSJ3yPDfkUULEVqu5+2sVhYIQpfa88d3KAUmeMny3Y1ACBVlsO3tr1sVCkub3/HGdCYEKHfH8OCVRQsRWq3n7q5aFwlBltv0xnUkBCh+zPDajz0IF2m36+yfUBEMTKPi8blnHgUuh9jy0HkqBSJ3yPDfkUULEVqu5+2sVhYIQpfa88d3KAUmeMny3Y1ACBVlsO3tr1sVCw==');
            audio.volume = 0.6;
            audio.play().catch(e => console.log('Could not play notification sound:', e));
        } catch (e) {
            console.log('Error playing notification sound:', e);
        }
    }

    // Setup real-time subscription for appointments
    async function setupRealtimeSubscription() {
        const supabase = getSupabaseClient();
        if (!supabase) return false;

        try {
            console.log('[AppointmentAlerts] Setting up real-time subscription...');
            
            // Unsubscribe from previous subscription if exists
            if (realtimeSubscription) {
                await realtimeSubscription.unsubscribe();
            }

            // Subscribe to INSERT events for appointments
            realtimeSubscription = supabase
                .channel('appointment-approvals')
                .on(
                    'postgres_changes',
                    {
                        event: 'INSERT',
                        schema: 'public',
                        table: 'appointments'
                    },
                    (payload) => handleNewAppointment(payload.new)
                )
                .on(
                    'postgres_changes',
                    {
                        event: 'UPDATE',
                        schema: 'public',
                        table: 'appointments'
                    },
                    (payload) => handleAppointmentUpdate(payload.new)
                )
                .subscribe((status) => {
                    console.log(`[AppointmentAlerts] Real-time subscription status:`, status);
                });

            return true;
        } catch (error) {
            console.error('[AppointmentAlerts] Real-time subscription error:', error);
            return false;
        }
    }

    // Handle new appointment from real-time subscription
    function handleNewAppointment(appointment) {
        console.log('[AppointmentAlerts] 🆕 New appointment received via real-time:', appointment);
        
        // Only process pending appointments
        if (appointment.status === 'waiting' || appointment.status === 'confirmed' || appointment.status === 'booked') {
            // Update last seen timestamp
            localStorage.setItem(KEY, appointment.created_at);
            
            // Show popup immediately
            createApprovalPopup(appointment);
            
            // Update badge count
            pendingAppointments += 1;
            updateBadge();
            
            console.log(`[AppointmentAlerts] Real-time appointment processed: ${appointment.id}`);
        }
    }

    // Handle appointment updates (for when status changes)
    function handleAppointmentUpdate(appointment) {
        console.log('[AppointmentAlerts] 📝 Appointment updated via real-time:', appointment);
        
        // If appointment was approved/declined, dismiss any open popup for it
        if (currentPopup && (appointment.status === 'approved' || appointment.status === 'declined')) {
            dismissPopup();
            pendingAppointments = Math.max(0, pendingAppointments - 1);
            updateBadge();
        }
    }

    // Main polling function (fallback + initial load)
    async function pollForAppointments() {
        try {
            const sinceIso = localStorage.getItem(KEY);
            const appointments = await fetchNewAppointments(sinceIso);
            
            if (appointments.length > 0) {
                // Update last seen timestamp to most recent appointment
                const latest = appointments[appointments.length - 1];
                localStorage.setItem(KEY, latest.created_at);
                
                // Show popup for the most recent appointment (one at a time)
                const mostRecent = appointments[appointments.length - 1];
                createApprovalPopup(mostRecent);
                
                // Update badge count
                pendingAppointments += appointments.length;
                updateBadge();
                
                console.log(`[AppointmentAlerts] Processed ${appointments.length} new appointments`);
            }
            
        } catch (e) {
            console.warn('[AppointmentAlerts] Poll error:', e);
        } finally {
            // Schedule next poll (longer interval since we have real-time)
            pollTimeout = setTimeout(pollForAppointments, POLL_MS * 4); // 60 seconds instead of 15
        }
    }

    // Reset appointment notifications when bell is clicked
    function handleBellClick() {
        if (pendingAppointments > 0) {
            console.log(`[AppointmentAlerts] Clearing ${pendingAppointments} appointment notifications`);
            pendingAppointments = 0;
            updateBadge();
        }
    }

    // Initialize appointment monitoring
    function init() {
        console.log('[AppointmentAlerts] Initializing appointment approval monitoring...');
        
        // Check if user is logged in (same check as task notifications)
        const currentUser = JSON.parse(sessionStorage.getItem('currentUser') || '{}');
        if (!currentUser.username) {
            console.log('[AppointmentAlerts] User not logged in, skipping appointment alerts');
            return;
        }
        
        // Only run on front desk dashboard
        if (!window.location.pathname.includes('front-desk-dashboard')) {
            console.log('[AppointmentAlerts] Not on front desk dashboard, skipping appointment alerts');
            return;
        }
        
        // Initialize last seen timestamp
        initializeLastSeen();
        
        // Request browser notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().catch(() => {
                console.log('[AppointmentAlerts] Notification permission denied');
            });
        }
        
        // Add bell click handler
        if (bell) {
            bell.addEventListener('click', handleBellClick);
        }
        
        // Setup real-time subscriptions first
        setTimeout(async () => {
            const realtimeSuccess = await setupRealtimeSubscription();
            if (realtimeSuccess) {
                console.log('[AppointmentAlerts] Real-time subscription established');
            } else {
                console.warn('[AppointmentAlerts] Real-time subscription failed, using polling only');
            }
            
            // Start polling for initial load and fallback
            pollForAppointments();
        }, 10000); // Wait 10 seconds for page to fully load
        
        console.log(`[AppointmentAlerts] Appointment approval monitoring active (real-time + ${POLL_MS * 4 / 1000}s polling fallback)`);
    }

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
        if (pollTimeout) {
            clearTimeout(pollTimeout);
        }
        if (currentPopup) {
            dismissPopup();
        }
        if (realtimeSubscription) {
            realtimeSubscription.unsubscribe();
        }
    });

    // Expose for debugging
    window.appointmentApprovalAlerts = {
        checkNow: pollForAppointments,
        disable: () => {
            localStorage.setItem('disableAppointmentAlerts', 'true');
            if (pollTimeout) clearTimeout(pollTimeout);
            console.log('[AppointmentAlerts] Disabled appointment alerts');
        },
        enable: () => {
            localStorage.removeItem('disableAppointmentAlerts');
            location.reload();
        },
        getStatus: () => ({
            pendingAppointments,
            lastSeen: localStorage.getItem(KEY),
            isPolling: !!pollTimeout,
            hasPopup: !!currentPopup,
            hasRealtimeSubscription: !!realtimeSubscription,
            realtimeStatus: realtimeSubscription?.state || 'not_connected'
        }),
        showTestPopup: () => {
            const testAppointment = {
                id: 'test-123',
                first_name: 'John',
                last_name: 'Doe',
                service_name: 'Chiropractic Consultation',
                location: 'Birmingham',
                appointment_date: new Date().toISOString().split('T')[0],
                appointment_time: '2:00 PM',
                email: 'john.doe@example.com',
                phone: '(555) 123-4567'
            };
            createApprovalPopup(testAppointment);
        }
    };

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();