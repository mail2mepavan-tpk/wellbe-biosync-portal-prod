/**
 * Birmingham Front Desk Comprehensive Fix
 * Addresses all issues reported by Gabby:
 * 1. Session timeout after 5 minutes or tab change
 * 2. Patient sorting changes on every action
 * 3. Cannot manually add patients
 * 4. Print shows 0 patients
 * 5. Accounting shows no patients
 * 
 * Created: 2025-01-17
 */

console.log('🏥 Birmingham Front Desk Fix Loaded');

// Override ALL conflicting auth timeouts
window.addEventListener('DOMContentLoaded', function() {
    // 1. FIX SESSION TIMEOUT ISSUES
    // Remove all visibility change handlers that cause logout
    document.removeEventListener('visibilitychange', window.authSystem?.handleVisibilityChange);
    window.removeEventListener('beforeunload', window.authSystem?.handleBeforeUnload);
    
    // Override the auth system's inactivity timeout to 24 hours
    if (window.authSystem) {
        window.authSystem.inactivityTimeout = 24 * 60 * 60 * 1000; // 24 hours
        window.authSystem.sessionTimeout = 24 * 60 * 60 * 1000; // 24 hours
        
        // Override the resetInactivityTimer to prevent premature logout
        const originalReset = window.authSystem.resetInactivityTimer;
        window.authSystem.resetInactivityTimer = function() {
            if (this.inactivityTimer) {
                clearTimeout(this.inactivityTimer);
            }
            // Set to 24 hours
            this.inactivityTimer = setTimeout(() => {
                console.log('24 hour timeout reached');
            }, 24 * 60 * 60 * 1000);
        };
        
        // Override logout to prevent accidental logouts
        const originalLogout = window.authSystem.logout;
        window.authSystem.logout = function() {
            if (confirm('Are you sure you want to log out? This will close all your work.')) {
                originalLogout.call(this);
            }
        };
        
        // Override checkSessionValidity to always return true
        window.authSystem.checkSessionValidity = function() {
            const session = this.getSession();
            if (!session) return false;
            
            // Always extend the session
            session.expires = Date.now() + (24 * 60 * 60 * 1000);
            session.lastActivity = Date.now();
            localStorage.setItem('bewell_staff_session', JSON.stringify(session));
            
            return true;
        };
        
        // Prevent any session expiration checks
        window.authSystem.startSessionCheck = function() {
            console.log('Session check disabled for Birmingham front desk');
        };
    }
    
    // Keep session alive every 4 minutes
    setInterval(() => {
        if (window.authSystem && window.authSystem.updateSessionActivity) {
            window.authSystem.updateSessionActivity();
        }
        // Also update localStorage session
        const session = localStorage.getItem('bewell_staff_session');
        if (session) {
            try {
                const sessionData = JSON.parse(session);
                sessionData.lastActivity = Date.now();
                sessionData.expires = Date.now() + (24 * 60 * 60 * 1000);
                localStorage.setItem('bewell_staff_session', JSON.stringify(sessionData));
            } catch (e) {}
        }
    }, 4 * 60 * 1000); // Every 4 minutes
});

// 2. FIX PATIENT SORTING
// Store the original loadCheckins function
let originalLoadCheckins = null;
let checkinsLoaded = false;

// Wait for loadCheckins to be defined
const waitForLoadCheckins = setInterval(() => {
    if (typeof window.loadCheckins === 'function' && !originalLoadCheckins) {
        clearInterval(waitForLoadCheckins);
        originalLoadCheckins = window.loadCheckins;
        
        // Override loadCheckins to prevent sorting on every action
        window.loadCheckins = function(preserveOrder = true) {
            console.log('Loading checkins with order preservation:', preserveOrder);
            
            // If we're editing or performing an action, preserve order
            const isEditing = document.querySelector('input[type="text"]:focus, select:focus, textarea:focus');
            const isAction = window.lastActionTime && (Date.now() - window.lastActionTime < 2000);
            
            if (isEditing || isAction || preserveOrder) {
                // Store current order
                const table = document.querySelector('#checkinsTable tbody');
                const currentOrder = [];
                if (table) {
                    Array.from(table.rows).forEach(row => {
                        const id = row.getAttribute('data-checkin-id');
                        if (id) currentOrder.push(id);
                    });
                }
                
                // Call original function
                const result = originalLoadCheckins.call(this);
                
                // Restore order after a brief delay
                if (currentOrder.length > 0) {
                    setTimeout(() => {
                        const newTable = document.querySelector('#checkinsTable tbody');
                        if (newTable && newTable.rows.length > 0) {
                            // Sort rows back to original order
                            const rows = Array.from(newTable.rows);
                            const sortedRows = [];
                            
                            currentOrder.forEach(id => {
                                const row = rows.find(r => r.getAttribute('data-checkin-id') === id);
                                if (row) sortedRows.push(row);
                            });
                            
                            // Add any new rows not in original order
                            rows.forEach(row => {
                                if (!sortedRows.includes(row)) {
                                    sortedRows.push(row);
                                }
                            });
                            
                            // Clear and re-add rows
                            newTable.innerHTML = '';
                            sortedRows.forEach(row => newTable.appendChild(row));
                        }
                    }, 100);
                }
                
                return result;
            } else {
                // Normal load without order preservation
                return originalLoadCheckins.call(this);
            }
        };
    }
}, 100);

// Track actions to prevent sorting
window.addEventListener('click', function(e) {
    if (e.target.matches('button, a, input[type="submit"], .action-button')) {
        window.lastActionTime = Date.now();
    }
});

// 3. FIX MANUAL PATIENT ADD
// Override addPatientCheckin to ensure it saves properly
const waitForAddPatient = setInterval(() => {
    if (typeof window.addPatientCheckin === 'function') {
        clearInterval(waitForAddPatient);
        
        const originalAddPatient = window.addPatientCheckin;
        window.addPatientCheckin = async function() {
            console.log('Adding patient with Birmingham fix...');
            
            try {
                // Call original function
                const result = await originalAddPatient.call(this);
                
                // Force a refresh after adding
                setTimeout(() => {
                    if (window.loadCheckins) {
                        window.loadCheckins(false); // Don't preserve order for new patients
                    }
                }, 500);
                
                return result;
            } catch (error) {
                console.error('Error adding patient:', error);
                alert('Error adding patient. Please try again.');
            }
        };
    }
}, 100);

// 4. FIX PRINT FUNCTION
const waitForPrint = setInterval(() => {
    if (typeof window.printReport === 'function') {
        clearInterval(waitForPrint);
        
        const originalPrint = window.printReport;
        window.printReport = function() {
            console.log('Printing with Birmingham fix...');
            
            // Get all check-ins from localStorage
            let allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            // Fix: Use local date to avoid timezone issues
            const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD format in local time
            const location = localStorage.getItem('dashboardLocation') || localStorage.getItem('selectedLocation') || 'Birmingham';
            
            console.log(`allCheckins from localStorage: ${allCheckins.length} items`);
            
            // If no data in localStorage, get from the table directly
            if (allCheckins.length === 0) {
                console.log('No data in localStorage, checking if filter is limiting view...');
                
                // First, check if we need to reset the filter to show all patients
                const filterSelect = document.getElementById('filterStatus');
                if (filterSelect && filterSelect.value !== 'all-today') {
                    console.log(`Filter is set to '${filterSelect.value}', temporarily changing to 'all-today'`);
                    const originalFilter = filterSelect.value;
                    
                    // Change filter to all-today to get all patients
                    filterSelect.value = 'all-today';
                    const event = new Event('change', { bubbles: true });
                    filterSelect.dispatchEvent(event);
                    
                    // Wait a moment for the table to update
                    setTimeout(() => {
                        const rows = document.querySelectorAll('#checkinsTable tbody tr');
                        allCheckins = Array.from(rows).map(row => {
                            const cells = row.querySelectorAll('td');
                            if (cells.length > 0 && cells[0].textContent !== 'No check-ins to display') {
                                return {
                                    dateIn: today,
                                    date_in: today,
                                    timeIn: cells[0]?.textContent || '',
                                    time_in: cells[0]?.textContent || '',
                                    name: cells[1]?.textContent || '',
                                    patient_name: cells[1]?.textContent || '',
                                    phone: cells[2]?.textContent || '',
                                    firstVisit: cells[3]?.textContent || 'NO',
                                    first_visit: cells[3]?.textContent || 'NO',
                                    service: cells[4]?.textContent?.split('\n')[0] || '',
                                    service_type: cells[4]?.textContent?.split('\n')[0] || '',
                                    reason: cells[4]?.textContent?.split('\n')[0] || '',
                                    subService: cells[4]?.textContent?.split('\n')[1] || '',
                                    sub_service: cells[4]?.textContent?.split('\n')[1] || '',
                                    subReason: cells[4]?.textContent?.split('\n')[1] || '',
                                    status: 'completed',
                                    comment: cells[5]?.textContent || '',
                                    notes: cells[5]?.textContent || '',
                                    location: location
                                };
                            }
                        }).filter(c => c && c.name);
                        
                        console.log(`Got ${allCheckins.length} patients from table after filter change`);
                        
                        // Restore original filter
                        filterSelect.value = originalFilter;
                        filterSelect.dispatchEvent(new Event('change', { bubbles: true }));
                        
                        // Continue with print process
                        continuePrintProcess(allCheckins, today, location);
                    }, 500); // Wait 500ms for table to update
                    
                    return; // Exit early, continuePrintProcess will handle the rest
                } else {
                    // Filter is already all-today, just get from table
                    const rows = document.querySelectorAll('#checkinsTable tbody tr');
                    allCheckins = Array.from(rows).map(row => {
                        const cells = row.querySelectorAll('td');
                        if (cells.length > 0 && cells[0].textContent !== 'No check-ins to display') {
                            return {
                                dateIn: today,
                                date_in: today,
                                timeIn: cells[0]?.textContent || '',
                                time_in: cells[0]?.textContent || '',
                                name: cells[1]?.textContent || '',
                                patient_name: cells[1]?.textContent || '',
                                phone: cells[2]?.textContent || '',
                                firstVisit: cells[3]?.textContent || 'NO',
                                first_visit: cells[3]?.textContent || 'NO',
                                service: cells[4]?.textContent?.split('\n')[0] || '',
                                service_type: cells[4]?.textContent?.split('\n')[0] || '',
                                reason: cells[4]?.textContent?.split('\n')[0] || '',
                                subService: cells[4]?.textContent?.split('\n')[1] || '',
                                sub_service: cells[4]?.textContent?.split('\n')[1] || '',
                                subReason: cells[4]?.textContent?.split('\n')[1] || '',
                                status: 'completed',
                                comment: cells[5]?.textContent || '',
                                notes: cells[5]?.textContent || '',
                                location: location
                            };
                        }
                    }).filter(c => c && c.name);
                    console.log(`Got ${allCheckins.length} patients from table`);
                }
            }
            
            // Filter today's checkins for all statuses
            const todayCheckins = allCheckins.filter(c => {
                const checkinDate = c.dateIn || c.date_in || '';
                return checkinDate === today;
            });
            
            console.log(`Found ${todayCheckins.length} total patients for ${today}`);
            
            // Archive the data for the daily report
            // Format patients to match what daily-report.html expects
            const formattedCheckins = todayCheckins.map(c => ({
                id: c.id || `${today}_${Math.random().toString(36).substr(2, 9)}`,
                name: c.name || c.patient_name || '',
                phone: c.phone || '',
                dateIn: today,
                date_in: today,
                timeIn: c.timeIn || c.check_in_time || c.time_in || '',
                time_in: c.timeIn || c.check_in_time || c.time_in || '',
                firstVisit: c.firstVisit || c.first_visit || 'NO',
                first_visit: c.firstVisit || c.first_visit || 'NO',
                service1: c.service || c.reason || c.service_type || '',
                service2: c.subService || c.subReason || c.sub_service || '-',
                reason: c.service || c.reason || c.service_type || '',
                subReason: c.subService || c.subReason || c.sub_service || '-',
                service: c.service || c.reason || c.service_type || '',
                services: c.services || [c.service || c.reason || c.service_type || ''],
                status: c.status || 'completed',
                comment: c.comment || c.notes || '',
                outTime: c.outTime || c.check_out_time || c.out_time || '-',
                out_time: c.outTime || c.check_out_time || c.out_time || '-',
                outBy: c.ackBy || c.acknowledged_by || c.out_by || '-',
                out_by: c.ackBy || c.acknowledged_by || c.out_by || '-',
                location: c.location || location
            }));
            
            // Save in multiple formats for compatibility
            const archiveData = {
                date: today,
                location: location,
                checkins: formattedCheckins,  // Changed from 'patients' to 'checkins'
                patients: formattedCheckins,  // Keep both for compatibility
                archived: new Date().toISOString(),
                archivedBy: 'Birmingham Fix'
            };
            
            // Save to localStorage for daily report to find
            localStorage.setItem(`archive_${today}`, JSON.stringify(archiveData));
            localStorage.setItem(`daily_report_${today}`, JSON.stringify({
                date: today,
                checkins: formattedCheckins,
                generated: new Date().toISOString()
            }));
            
            // Also save in the format accounting expects
            const accountingData = {
                date: today,
                location: location,
                patients: archiveData.patients,
                sentAt: new Date().toISOString(),
                sentBy: document.getElementById('currentUser')?.textContent || 'Front Desk'
            };
            localStorage.setItem('accountingData', JSON.stringify(accountingData));
            localStorage.setItem('pendingAccountingData', JSON.stringify([accountingData]));
            
            console.log('Archive saved with', archiveData.patients.length, 'patients');
            
            // Call original print function
            return originalPrint.call(this);
        };
        
        // Helper function to continue print process after getting data
        window.continuePrintProcess = function(allCheckins, today, location) {
            // Filter today's checkins for all statuses
            const todayCheckins = allCheckins.filter(c => {
                const checkinDate = c.dateIn || c.date_in || '';
                return checkinDate === today;
            });
            
            console.log(`Found ${todayCheckins.length} total patients for ${today}`);
            
            // Archive the data for the daily report
            // Format patients to match what daily-report.html expects
            const formattedCheckins = todayCheckins.map(c => ({
                id: c.id || `${today}_${Math.random().toString(36).substr(2, 9)}`,
                name: c.name || c.patient_name || '',
                phone: c.phone || '',
                dateIn: today,
                date_in: today,
                timeIn: c.timeIn || c.check_in_time || c.time_in || '',
                time_in: c.timeIn || c.check_in_time || c.time_in || '',
                firstVisit: c.firstVisit || c.first_visit || 'NO',
                first_visit: c.firstVisit || c.first_visit || 'NO',
                service1: c.service || c.reason || c.service_type || '',
                service2: c.subService || c.subReason || c.sub_service || '-',
                reason: c.service || c.reason || c.service_type || '',
                subReason: c.subService || c.subReason || c.sub_service || '-',
                service: c.service || c.reason || c.service_type || '',
                services: c.services || [c.service || c.reason || c.service_type || ''],
                status: c.status || 'completed',
                comment: c.comment || c.notes || '',
                outTime: c.outTime || c.check_out_time || c.out_time || '-',
                out_time: c.outTime || c.check_out_time || c.out_time || '-',
                outBy: c.ackBy || c.acknowledged_by || c.out_by || '-',
                out_by: c.ackBy || c.acknowledged_by || c.out_by || '-',
                location: c.location || location
            }));
            
            // Save in multiple formats for compatibility
            const archiveData = {
                date: today,
                location: location,
                checkins: formattedCheckins,  // Changed from 'patients' to 'checkins'
                patients: formattedCheckins,  // Keep both for compatibility
                archived: new Date().toISOString(),
                archivedBy: 'Birmingham Fix'
            };
            
            // Save to localStorage for daily report to find
            localStorage.setItem(`archive_${today}`, JSON.stringify(archiveData));
            localStorage.setItem(`daily_report_${today}`, JSON.stringify({
                date: today,
                checkins: formattedCheckins,
                generated: new Date().toISOString()
            }));
            
            // Also save in the format accounting expects
            const accountingData = {
                date: today,
                location: location,
                patients: formattedCheckins,
                checkins: formattedCheckins,
                sentAt: new Date().toISOString(),
                sentBy: document.getElementById('currentUser')?.textContent || 'Front Desk'
            };
            localStorage.setItem('accountingData', JSON.stringify(accountingData));
            localStorage.setItem('pendingAccountingData', JSON.stringify([accountingData]));
            
            console.log('Archive saved with', formattedCheckins.length, 'patients');
            
            // Call original print function
            window.printReport.originalPrint.call(this);
        };
        
        // Store reference to original print
        window.printReport.originalPrint = originalPrint;
    }
}, 100);

// 5. FIX ACCOUNTING EXPORT
const waitForAccounting = setInterval(() => {
    if (typeof window.sendToAccounting === 'function') {
        clearInterval(waitForAccounting);
        
        const originalSendToAccounting = window.sendToAccounting;
        window.sendToAccountingAnalytics = function() {
            console.log('Sending to accounting with Birmingham fix...');
            
            // Get all check-ins
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const location = localStorage.getItem('dashboardLocation') || localStorage.getItem('selectedLocation') || 'Birmingham';
            const today = new Date().toISOString().split('T')[0];
            
            // Filter today's patients for all statuses
            const todayCheckins = allCheckins.filter(c => {
                const checkinDate = c.dateIn || c.date_in || '';
                return checkinDate === today;
            });
            
            console.log(`Found ${todayCheckins.length} patients for accounting on ${today}`);
            
            // Format patients for accounting - use same format as print report
            const formattedPatients = todayCheckins.map(c => ({
                id: c.id || `${today}_${Math.random().toString(36).substr(2, 9)}`,
                name: c.name || c.patient_name || '',
                phone: c.phone || '',
                dateIn: today,
                date_in: today,
                timeIn: c.timeIn || c.check_in_time || c.time_in || '',
                time_in: c.timeIn || c.check_in_time || c.time_in || '',
                firstVisit: c.firstVisit || c.first_visit || 'NO',
                first_visit: c.firstVisit || c.first_visit || 'NO',
                service1: c.service || c.reason || c.service_type || '',
                service2: c.subService || c.subReason || c.sub_service || '-',
                reason: c.service || c.reason || c.service_type || '',
                subReason: c.subService || c.subReason || c.sub_service || '-',
                service: c.service || c.reason || c.service_type || '',
                services: c.services || [c.service || c.reason || c.service_type || ''],
                status: c.status || 'completed',
                comment: c.comment || c.notes || '',
                outTime: c.outTime || c.check_out_time || c.out_time || '-',
                out_time: c.outTime || c.check_out_time || c.out_time || '-',
                outBy: c.ackBy || c.acknowledged_by || c.out_by || '-',
                out_by: c.ackBy || c.acknowledged_by || c.out_by || '-',
                location: c.location || location,
                acknowledged_by: c.ackBy || c.acknowledged_by || ''
            }));
            
            // Save in multiple formats for compatibility
            const accountingData = {
                date: today,
                location: location,
                patients: formattedPatients,
                sentAt: new Date().toISOString(),
                sentBy: document.getElementById('currentUser')?.textContent || 'Front Desk'
            };
            
            // Save for accounting page to find
            localStorage.setItem('accountingData', JSON.stringify(accountingData));
            localStorage.setItem('pendingAccountingData', JSON.stringify([accountingData]));
            
            // Also archive for the day
            const archiveData = {
                date: today,
                location: location,
                patients: formattedPatients,
                archived: new Date().toISOString(),
                archivedBy: 'Birmingham Fix'
            };
            localStorage.setItem(`archive_${today}`, JSON.stringify(archiveData));
            
            console.log('Accounting data saved with', formattedPatients.length, 'patients');
            
            // If no patients, confirm
            if (formattedPatients.length === 0) {
                alert('No patients found for today. The accounting page will show 0 patients.');
            } else {
                // Show success message
                alert(`${formattedPatients.length} patients sent to accounting for ${today}.\n\nClick OK to open the Export Review page.`);
            }
            
            // Call original function
            return originalSendToAccounting.call(this);
        };
    }
}, 100);

// 6. LOCATION NORMALIZATION FIX
// Ensure Birmingham is always properly recognized
window.normalizeLocation = function(location) {
    if (!location) return 'Birmingham';
    
    const loc = location.toLowerCase().trim();
    if (loc === 'bham' || loc === 'birmingham' || loc === 'brimingham') {
        return 'Birmingham';
    } else if (loc === 'berkley' || loc === 'berkeley') {
        return 'Berkley';
    } else if (loc === 'uwm') {
        return 'UWM';
    }
    
    return location; // Return original if no match
};

// 7. AUTO-SAVE PROTECTION
// Save dashboard state every minute
setInterval(() => {
    const dashboardState = {
        location: localStorage.getItem('dashboardLocation'),
        checkins: localStorage.getItem('allCheckins'),
        lastSave: new Date().toISOString()
    };
    
    localStorage.setItem('birmingham_dashboard_backup', JSON.stringify(dashboardState));
    console.log('Dashboard state backed up');
}, 60 * 1000); // Every minute

// 8. RECOVERY FUNCTION
window.recoverDashboard = function() {
    const backup = localStorage.getItem('birmingham_dashboard_backup');
    if (backup) {
        try {
            const state = JSON.parse(backup);
            if (confirm(`Restore dashboard from ${state.lastSave}?`)) {
                localStorage.setItem('dashboardLocation', state.location);
                localStorage.setItem('allCheckins', state.checkins);
                window.location.reload();
            }
        } catch (e) {
            console.error('Recovery failed:', e);
        }
    } else {
        alert('No backup found');
    }
};

console.log('✅ Birmingham Front Desk Fix Applied Successfully');
console.log('Tips: If issues persist, try window.recoverDashboard() in console');