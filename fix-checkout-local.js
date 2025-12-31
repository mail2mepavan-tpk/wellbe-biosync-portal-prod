/**
 * FIX CHECKOUT LOCAL ONLY
 * Version: v3.5.8
 * Date: 2025-08-06
 * Purpose: Override all checkout functions to use local storage only
 */

(function() {
    console.log('🚨 FIX CHECKOUT LOCAL - Overriding all cloud functions');
    
    // Override the checkout function completely
    window.checkOutPatient = function(patientId) {
        console.log('📤 LOCAL CHECKOUT:', patientId);
        
        try {
            // Get today's checkins
            const todayKey = `checkins_${new Date().toDateString()}`;
            const todayCheckins = JSON.parse(localStorage.getItem(todayKey) || '[]');
            
            // Also check allCheckins for compatibility
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            
            // Find patient in today's list
            let patientIndex = todayCheckins.findIndex(p => String(p.id) === String(patientId));
            let patient = todayCheckins[patientIndex];
            
            // If not found in today's, check allCheckins
            if (!patient) {
                const allIndex = allCheckins.findIndex(p => String(p.id) === String(patientId));
                if (allIndex >= 0) {
                    patient = allCheckins[allIndex];
                }
            }
            
            if (patient) {
                // Update status
                patient.status = 'Checked Out';
                patient.checkedOutTime = new Date().toISOString();
                patient.outTime = new Date().toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit', 
                    hour12: true,
                    timeZone: 'America/New_York'
                });
                patient.outBy = document.getElementById('currentUser')?.textContent || 'Front Desk';
                
                // Save back to today's list
                if (patientIndex >= 0) {
                    todayCheckins[patientIndex] = patient;
                    localStorage.setItem(todayKey, JSON.stringify(todayCheckins));
                }
                
                // Also update allCheckins
                const allIndex = allCheckins.findIndex(p => String(p.id) === String(patientId));
                if (allIndex >= 0) {
                    allCheckins[allIndex] = patient;
                    localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
                }
                
                console.log('✅ Patient checked out locally:', patient.name);
                
                // Force UI refresh
                if (typeof window.loadDashboardData === 'function') {
                    window.loadDashboardData();
                } else if (typeof window.loadCheckins === 'function') {
                    window.loadCheckins();
                }
                
                return true;
            } else {
                console.error('❌ Patient not found for checkout:', patientId);
                alert('Patient not found. Please refresh and try again.');
                return false;
            }
        } catch (error) {
            console.error('❌ Checkout error:', error);
            alert('Error checking out patient. Please try again.');
            return false;
        }
    };
    
    // Override acknowledge patient function
    window.acknowledgePatient = async function(patientId) {
        console.log('👋 LOCAL ACKNOWLEDGE:', patientId);
        
        try {
            // Get today's checkins
            const todayKey = `checkins_${new Date().toDateString()}`;
            const todayCheckins = JSON.parse(localStorage.getItem(todayKey) || '[]');
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            
            // Find patient
            let patientIndex = todayCheckins.findIndex(p => String(p.id) === String(patientId));
            let patient = todayCheckins[patientIndex];
            
            if (!patient) {
                const allIndex = allCheckins.findIndex(p => String(p.id) === String(patientId));
                if (allIndex >= 0) {
                    patient = allCheckins[allIndex];
                }
            }
            
            if (patient) {
                // Update status
                const currentUser = document.getElementById('currentUser')?.textContent || 'Front Desk';
                patient.status = 'active';
                patient.ackTime = new Date().toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit', 
                    hour12: true,
                    timeZone: 'America/New_York'
                });
                patient.ackBy = currentUser;
                patient.acknowledgedBy = currentUser;
                
                // Save back
                if (patientIndex >= 0) {
                    todayCheckins[patientIndex] = patient;
                    localStorage.setItem(todayKey, JSON.stringify(todayCheckins));
                }
                
                const allIndex = allCheckins.findIndex(p => String(p.id) === String(patientId));
                if (allIndex >= 0) {
                    allCheckins[allIndex] = patient;
                    localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
                }
                
                console.log('✅ Patient acknowledged locally:', patient.name);
                
                // Force UI refresh
                if (typeof window.loadDashboardData === 'function') {
                    window.loadDashboardData();
                } else if (typeof window.loadCheckins === 'function') {
                    window.loadCheckins();
                }
            } else {
                console.error('❌ Patient not found for acknowledge:', patientId);
                alert('Patient not found. Please refresh and try again.');
            }
        } catch (error) {
            console.error('❌ Acknowledge error:', error);
            alert('Error acknowledging patient. Please try again.');
        }
    };
    
    // Override the load function to use local data only
    const originalLoadCheckins = window.loadCheckins;
    window.loadCheckins = async function() {
        console.log('📂 LOADING LOCAL DATA ONLY');
        
        try {
            // Get today's date
            const today = new Date().toDateString();
            const todayKey = `checkins_${today}`;
            
            // Get today's checkins from localStorage
            let todayCheckins = JSON.parse(localStorage.getItem(todayKey) || '[]');
            
            // Also check allCheckins for today's entries
            const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
            const todayFromAll = allCheckins.filter(c => {
                const checkinDate = new Date(c.dateIn || c.date_in || c.timestamp).toDateString();
                return checkinDate === today;
            });
            
            // Merge and deduplicate
            const allTodayIds = new Set(todayCheckins.map(c => String(c.id)));
            todayFromAll.forEach(c => {
                if (!allTodayIds.has(String(c.id))) {
                    todayCheckins.push(c);
                }
            });
            
            // Filter by location
            const location = localStorage.getItem('dashboardLocation') || 'Birmingham';
            const locationCheckins = todayCheckins.filter(c => c.location === location);
            
            console.log(`📍 Showing ${locationCheckins.length} patients for ${location}`);
            
            // Process and display
            if (typeof window.processCheckins === 'function') {
                window.processCheckins(locationCheckins);
            } else {
                // Direct display if processCheckins not available
                displayCheckins(locationCheckins);
            }
        } catch (error) {
            console.error('❌ Load error:', error);
            // Show empty state
            displayCheckins([]);
        }
    };
    
    // Simple display function
    function displayCheckins(checkins) {
        const tbody = document.getElementById('checkinsTableBody');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        if (checkins.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="11" style="text-align: center; padding: 40px; color: #9ca3af;">
                        No check-ins recorded
                    </td>
                </tr>
            `;
            return;
        }
        
        checkins.forEach(checkin => {
            const row = document.createElement('tr');
            const statusClass = checkin.status === 'waiting' ? 'status-waiting' : 
                               checkin.status === 'active' ? 'status-active' : 
                               'status-completed';
            
            row.innerHTML = `
                <td>${checkin.name || checkin.patient_name || 'Unknown'}</td>
                <td>${checkin.phone || ''}</td>
                <td>${checkin.firstVisit ? '✓' : ''}</td>
                <td>${checkin.reason || ''}</td>
                <td>${checkin.subReason || ''}</td>
                <td>${checkin.timeIn || checkin.check_in_time || ''}</td>
                <td>${checkin.ackTime || ''}</td>
                <td>${checkin.ackBy || ''}</td>
                <td>${checkin.outTime || ''}</td>
                <td><span class="status-badge ${statusClass}">${checkin.status || 'waiting'}</span></td>
                <td>
                    ${checkin.status === 'waiting' ? 
                        `<button class="action-btn acknowledge" onclick="acknowledgePatient('${checkin.id}')">Check In</button>` : ''}
                    ${checkin.status === 'active' ? 
                        `<button class="action-btn checkout" onclick="checkOutPatient('${checkin.id}')">Check Out</button>` : ''}
                    <button class="action-btn delete" onclick="deletePatient('${checkin.id}')">Delete</button>
                </td>
            `;
            tbody.appendChild(row);
        });
        
        // Update stats
        document.getElementById('totalStat').textContent = checkins.length;
        document.getElementById('waitingStat').textContent = checkins.filter(c => c.status === 'waiting').length;
        document.getElementById('activeStat').textContent = checkins.filter(c => c.status === 'active').length;
        document.getElementById('completedStat').textContent = checkins.filter(c => c.status === 'Checked Out' || c.status === 'completed').length;
    }
    
    // Auto-refresh every 30 seconds
    setInterval(() => {
        if (typeof window.loadCheckins === 'function') {
            console.log('🔄 Auto-refresh (local only)');
            window.loadCheckins();
        }
    }, 30000);
    
    console.log('✅ Local-only checkout system active');
})();