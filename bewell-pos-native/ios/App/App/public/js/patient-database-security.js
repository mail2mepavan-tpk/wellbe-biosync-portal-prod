// Patient Database Security Module
// Version: 1.0.0
// Date: 2025-01-13
// Purpose: Security enhancements for master patient database including audit logging,
//          encryption, session management, and rate limiting

(function() {
    'use strict';

    // Initialize security module
    const PatientDatabaseSecurity = {
        // Configuration
        config: {
            sessionTimeout: 15 * 60 * 1000, // 15 minutes in milliseconds
            warningTime: 2 * 60 * 1000,     // Show warning 2 minutes before timeout
            encryptionAlgorithm: 'AES-GCM',
            keyDerivationIterations: 100000,
            rateLimitWindow: 60 * 1000,     // 1 minute window
            maxExportsPerWindow: 5,         // Max 5 exports per minute
            auditLogRetention: 90           // Days to retain audit logs
        },

        // State management
        state: {
            encryptionKey: null,
            sessionTimer: null,
            warningTimer: null,
            lastActivity: Date.now(),
            exportCount: 0,
            exportResetTimer: null
        },

        // Initialize all security features
        async init() {
            console.log('Initializing Patient Database Security...');
            
            // Initialize encryption
            await this.initializeEncryption();
            
            // Initialize session management
            this.initializeSessionManagement();
            
            // Initialize audit logging
            this.initializeAuditLogging();
            
            // Initialize rate limiting
            this.initializeRateLimiting();
            
            // Set up event listeners
            this.setupEventListeners();
            
            console.log('Patient Database Security initialized successfully');
        },

        // ========== ENCRYPTION MODULE ==========
        async initializeEncryption() {
            // Generate or retrieve encryption key
            const storedKey = sessionStorage.getItem('pds_key');
            if (storedKey) {
                this.state.encryptionKey = await this.importKey(storedKey);
            } else {
                this.state.encryptionKey = await this.generateEncryptionKey();
                const exportedKey = await this.exportKey(this.state.encryptionKey);
                sessionStorage.setItem('pds_key', exportedKey);
            }
        },

        async generateEncryptionKey() {
            return await crypto.subtle.generateKey(
                {
                    name: this.config.encryptionAlgorithm,
                    length: 256
                },
                true,
                ['encrypt', 'decrypt']
            );
        },

        async importKey(keyData) {
            const keyBuffer = this.base64ToArrayBuffer(keyData);
            return await crypto.subtle.importKey(
                'raw',
                keyBuffer,
                this.config.encryptionAlgorithm,
                true,
                ['encrypt', 'decrypt']
            );
        },

        async exportKey(key) {
            const exported = await crypto.subtle.exportKey('raw', key);
            return this.arrayBufferToBase64(exported);
        },

        async encryptField(plaintext) {
            if (!plaintext || !this.state.encryptionKey) return plaintext;
            
            try {
                const encoder = new TextEncoder();
                const data = encoder.encode(plaintext);
                
                // Generate random IV for each encryption
                const iv = crypto.getRandomValues(new Uint8Array(12));
                
                const encrypted = await crypto.subtle.encrypt(
                    {
                        name: this.config.encryptionAlgorithm,
                        iv: iv
                    },
                    this.state.encryptionKey,
                    data
                );
                
                // Combine IV and encrypted data
                const combined = new Uint8Array(iv.length + encrypted.byteLength);
                combined.set(iv, 0);
                combined.set(new Uint8Array(encrypted), iv.length);
                
                return 'ENC:' + this.arrayBufferToBase64(combined.buffer);
            } catch (error) {
                console.error('Encryption error:', error);
                return plaintext;
            }
        },

        async decryptField(ciphertext) {
            if (!ciphertext || !ciphertext.startsWith('ENC:') || !this.state.encryptionKey) {
                return ciphertext;
            }
            
            try {
                const encryptedData = ciphertext.substring(4);
                const combined = this.base64ToArrayBuffer(encryptedData);
                
                // Extract IV and encrypted data
                const iv = combined.slice(0, 12);
                const data = combined.slice(12);
                
                const decrypted = await crypto.subtle.decrypt(
                    {
                        name: this.config.encryptionAlgorithm,
                        iv: iv
                    },
                    this.state.encryptionKey,
                    data
                );
                
                const decoder = new TextDecoder();
                return decoder.decode(decrypted);
            } catch (error) {
                console.error('Decryption error:', error);
                return ciphertext;
            }
        },

        // Encrypt sensitive patient data
        async encryptPatientData(patient) {
            const encrypted = { ...patient };
            
            // List of fields to encrypt
            const sensitiveFields = ['ssn', 'phone', 'mobile_phone', 'date_of_birth'];
            
            for (const field of sensitiveFields) {
                if (encrypted[field]) {
                    encrypted[field] = await this.encryptField(encrypted[field]);
                }
            }
            
            return encrypted;
        },

        // Decrypt sensitive patient data
        async decryptPatientData(patient) {
            const decrypted = { ...patient };
            
            // List of fields to decrypt
            const sensitiveFields = ['ssn', 'phone', 'mobile_phone', 'date_of_birth'];
            
            for (const field of sensitiveFields) {
                if (decrypted[field] && decrypted[field].startsWith('ENC:')) {
                    decrypted[field] = await this.decryptField(decrypted[field]);
                }
            }
            
            return decrypted;
        },

        // ========== AUDIT LOGGING MODULE ==========
        initializeAuditLogging() {
            // Create audit log if it doesn't exist
            if (!localStorage.getItem('pds_audit_log')) {
                localStorage.setItem('pds_audit_log', JSON.stringify([]));
            }
            
            // Clean old audit logs
            this.cleanOldAuditLogs();
        },

        async logAccess(action, patientId, details = {}) {
            const auditEntry = {
                id: this.generateUUID(),
                timestamp: new Date().toISOString(),
                user: this.getCurrentUser(),
                action: action,
                patientId: patientId,
                details: details,
                ip: await this.getUserIP(),
                userAgent: navigator.userAgent,
                sessionId: sessionStorage.getItem('pds_session_id') || this.generateSessionId()
            };
            
            // Get existing logs
            const logs = JSON.parse(localStorage.getItem('pds_audit_log') || '[]');
            
            // Add new entry
            logs.push(auditEntry);
            
            // Limit logs to prevent quota issues (keep last 500 entries)
            const maxLogs = 500;
            if (logs.length > maxLogs) {
                logs.splice(0, logs.length - maxLogs);
            }
            
            // Try to save updated logs with error handling
            try {
                localStorage.setItem('pds_audit_log', JSON.stringify(logs));
            } catch (e) {
                if (e.name === 'QuotaExceededError') {
                    // If quota exceeded, keep only last 100 entries
                    console.warn('Audit log quota exceeded, trimming to last 100 entries');
                    const trimmedLogs = logs.slice(-100);
                    try {
                        localStorage.setItem('pds_audit_log', JSON.stringify(trimmedLogs));
                    } catch (e2) {
                        // If still failing, clear all logs
                        console.error('Unable to save audit logs, clearing all');
                        localStorage.removeItem('pds_audit_log');
                    }
                }
            }
            
            // Also send to server if available
            this.sendAuditLogToServer(auditEntry);
            
            return auditEntry;
        },

        getCurrentUser() {
            // Try to get user from various sources
            const sources = [
                () => sessionStorage.getItem('current_user'),
                () => localStorage.getItem('user_email'),
                () => document.querySelector('#userEmail')?.textContent,
                () => 'Unknown User'
            ];
            
            for (const source of sources) {
                const user = source();
                if (user) return user;
            }
            
            return 'Unknown User';
        },

        async getUserIP() {
            try {
                // Skip IP detection if we know CSP will block it
                if (window.location.hostname === 'bewelllifestylecenters.com' || 
                    window.location.hostname.includes('localhost')) {
                    return 'CSP-Protected';
                }
                
                // Try to get IP from a service (you may want to use your own endpoint)
                const response = await fetch('https://api.ipify.org?format=json');
                const data = await response.json();
                return data.ip;
            } catch (error) {
                // Silently handle CSP errors
                if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
                    return 'CSP-Protected';
                }
                return 'Unknown';
            }
        },

        generateSessionId() {
            const sessionId = this.generateUUID();
            sessionStorage.setItem('pds_session_id', sessionId);
            return sessionId;
        },

        async sendAuditLogToServer(auditEntry) {
            // Check if Supabase is available
            if (typeof supabase !== 'undefined') {
                try {
                    await supabase
                        .from('patient_audit_logs')
                        .insert([{
                            ...auditEntry,
                            created_at: auditEntry.timestamp
                        }]);
                } catch (error) {
                    console.warn('Failed to send audit log to server:', error);
                }
            }
        },

        cleanOldAuditLogs() {
            const logs = JSON.parse(localStorage.getItem('pds_audit_log') || '[]');
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - this.config.auditLogRetention);
            
            const filteredLogs = logs.filter(log => 
                new Date(log.timestamp) > cutoffDate
            );
            
            localStorage.setItem('pds_audit_log', JSON.stringify(filteredLogs));
        },

        // ========== SESSION MANAGEMENT MODULE ==========
        initializeSessionManagement() {
            this.resetSessionTimer();
            this.trackUserActivity();
        },

        trackUserActivity() {
            const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
            
            events.forEach(event => {
                document.addEventListener(event, () => {
                    this.state.lastActivity = Date.now();
                    this.resetSessionTimer();
                }, { passive: true });
            });
        },

        resetSessionTimer() {
            // Clear existing timers
            if (this.state.sessionTimer) {
                clearTimeout(this.state.sessionTimer);
            }
            if (this.state.warningTimer) {
                clearTimeout(this.state.warningTimer);
            }
            
            // Hide any existing warning
            this.hideSessionWarning();
            
            // Set warning timer
            this.state.warningTimer = setTimeout(() => {
                this.showSessionWarning();
            }, this.config.sessionTimeout - this.config.warningTime);
            
            // Set logout timer
            this.state.sessionTimer = setTimeout(() => {
                this.performAutoLogout();
            }, this.config.sessionTimeout);
        },

        showSessionWarning() {
            // Remove existing warning if any
            this.hideSessionWarning();
            
            const warning = document.createElement('div');
            warning.id = 'session-warning';
            warning.className = 'session-warning';
            warning.innerHTML = `
                <div class="session-warning-content">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Your session will expire in 2 minutes due to inactivity.</p>
                    <button onclick="PatientDatabaseSecurity.extendSession()">
                        Continue Working
                    </button>
                </div>
            `;
            
            document.body.appendChild(warning);
        },

        hideSessionWarning() {
            const warning = document.getElementById('session-warning');
            if (warning) {
                warning.remove();
            }
        },

        extendSession() {
            this.state.lastActivity = Date.now();
            this.resetSessionTimer();
            this.logAccess('SESSION_EXTENDED', null, { 
                reason: 'User requested extension' 
            });
        },

        performAutoLogout() {
            this.logAccess('AUTO_LOGOUT', null, { 
                reason: 'Session timeout',
                duration: Date.now() - this.state.lastActivity
            });
            
            // Clear sensitive data
            sessionStorage.clear();
            
            // Show logout message
            alert('Your session has expired due to inactivity. Please log in again.');
            
            // Redirect to login or reload
            window.location.reload();
        },

        // ========== RATE LIMITING MODULE ==========
        initializeRateLimiting() {
            // Initialize export tracking
            const exportTracking = JSON.parse(
                sessionStorage.getItem('pds_export_tracking') || '{}'
            );
            
            // Clean old entries
            const now = Date.now();
            Object.keys(exportTracking).forEach(timestamp => {
                if (now - parseInt(timestamp) > this.config.rateLimitWindow) {
                    delete exportTracking[timestamp];
                }
            });
            
            sessionStorage.setItem('pds_export_tracking', JSON.stringify(exportTracking));
        },

        checkRateLimit() {
            const exportTracking = JSON.parse(
                sessionStorage.getItem('pds_export_tracking') || '{}'
            );
            
            const now = Date.now();
            const windowStart = now - this.config.rateLimitWindow;
            
            // Count exports in current window
            let count = 0;
            Object.entries(exportTracking).forEach(([timestamp, data]) => {
                if (parseInt(timestamp) > windowStart) {
                    count += data.count || 1;
                }
            });
            
            return {
                allowed: count < this.config.maxExportsPerWindow,
                current: count,
                limit: this.config.maxExportsPerWindow,
                resetIn: this.config.rateLimitWindow - (now - windowStart)
            };
        },

        recordExport(patientCount = 1) {
            const exportTracking = JSON.parse(
                sessionStorage.getItem('pds_export_tracking') || '{}'
            );
            
            const now = Date.now();
            exportTracking[now] = {
                count: patientCount,
                timestamp: new Date().toISOString()
            };
            
            // Clean old entries
            Object.keys(exportTracking).forEach(timestamp => {
                if (now - parseInt(timestamp) > this.config.rateLimitWindow) {
                    delete exportTracking[timestamp];
                }
            });
            
            sessionStorage.setItem('pds_export_tracking', JSON.stringify(exportTracking));
        },

        // ========== UTILITY FUNCTIONS ==========
        generateUUID() {
            return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
                const r = Math.random() * 16 | 0;
                const v = c === 'x' ? r : (r & 0x3 | 0x8);
                return v.toString(16);
            });
        },

        arrayBufferToBase64(buffer) {
            const bytes = new Uint8Array(buffer);
            let binary = '';
            for (let i = 0; i < bytes.byteLength; i++) {
                binary += String.fromCharCode(bytes[i]);
            }
            return btoa(binary);
        },

        base64ToArrayBuffer(base64) {
            const binary = atob(base64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }
            return bytes.buffer;
        },

        // ========== EVENT LISTENERS ==========
        setupEventListeners() {
            // Override existing functions to add security
            this.wrapExistingFunctions();
        },

        wrapExistingFunctions() {
            // Wrap patient view function
            if (typeof window.viewPatient === 'function') {
                const originalViewPatient = window.viewPatient;
                window.viewPatient = async (patientId) => {
                    await this.logAccess('VIEW_PATIENT', patientId);
                    return originalViewPatient(patientId);
                };
            }
            
            // Wrap export function
            if (typeof window.exportToCSV === 'function') {
                const originalExport = window.exportToCSV;
                window.exportToCSV = async () => {
                    const rateLimit = this.checkRateLimit();
                    
                    if (!rateLimit.allowed) {
                        alert(`Export rate limit exceeded. Please wait ${Math.ceil(rateLimit.resetIn / 1000)} seconds.`);
                        return;
                    }
                    
                    // Log the export attempt
                    await this.logAccess('EXPORT_DATA', null, {
                        type: 'CSV',
                        recordCount: window.filteredPatients?.length || 0
                    });
                    
                    // Record for rate limiting
                    this.recordExport(window.filteredPatients?.length || 1);
                    
                    return originalExport();
                };
            }
            
            // Wrap search function
            if (typeof window.filterAndDisplayPatients === 'function') {
                const originalSearch = window.filterAndDisplayPatients;
                window.filterAndDisplayPatients = async () => {
                    const searchTerm = document.getElementById('searchInput')?.value;
                    if (searchTerm && searchTerm.length > 2) {
                        await this.logAccess('SEARCH_PATIENTS', null, {
                            searchTerm: searchTerm.substring(0, 3) + '***' // Log partial search for privacy
                        });
                    }
                    return originalSearch();
                };
            }
        }
    };

    // CSS for session warning
    const style = document.createElement('style');
    style.textContent = `
        .session-warning {
            position: fixed;
            top: 20px;
            right: 20px;
            background: #fff3cd;
            border: 1px solid #ffeeba;
            border-radius: 8px;
            padding: 16px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            animation: slideIn 0.3s ease-out;
        }
        
        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        .session-warning-content {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        
        .session-warning i {
            color: #856404;
            font-size: 24px;
        }
        
        .session-warning p {
            margin: 0;
            color: #856404;
            font-weight: 500;
        }
        
        .session-warning button {
            background: #6B46C1;
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            font-weight: 600;
        }
        
        .session-warning button:hover {
            background: #5936A1;
        }
    `;
    document.head.appendChild(style);

    // Make globally available
    window.PatientDatabaseSecurity = PatientDatabaseSecurity;

    // Auto-initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => PatientDatabaseSecurity.init());
    } else {
        PatientDatabaseSecurity.init();
    }
})();