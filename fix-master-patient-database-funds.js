// Fix script for Master Patient Database Add/Remove Funds functionality

// This script contains the corrected implementations for:
// 1. Add Reserve Funds form submission
// 2. Remove Reserve Funds form submission  
// 3. Transaction History display

// IMPORTANT: These functions need to be updated in master-patient-database.html

// ===========================================
// 1. FIX FOR ADD RESERVE FUNDS FORM SUBMISSION
// ===========================================
// Replace the existing addReserveFundsForm submit handler (around line 10656) with:

document.getElementById('addReserveFundsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const patientId = document.getElementById('addFundsPatientId').value;
    const fundType = document.getElementById('fundType').value;
    const amount = parseFloat(document.getElementById('addAmount').value);
    const reason = document.getElementById('addReason').value;
    
    try {
        const response = await fetch('/.netlify/functions/reserve-adjust', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                patient_id: patientId,
                direction: 'credit', // FIXED: Added required direction field
                bucket: fundType,
                amount_cents: Math.round(amount * 100),
                reason: reason,
                staff_id: 'master-patient-database',
                staff_name: currentUser || 'Staff',
                type: 'staff_load', // FIXED: Added type field
                source: 'MPD' // FIXED: Added source field
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to add funds');
        }
        
        showToast('Funds added successfully', 'success');
        closeAddReserveFundsModal();
        
        // Reload the patient data to update the Reserve balance display
        await loadPatientData(patientId);
        
    } catch (error) {
        console.error('Add funds error:', error);
        showToast(error.message || 'Failed to add funds', 'error');
    }
});

// ===========================================
// 2. FIX FOR REMOVE RESERVE FUNDS FORM SUBMISSION
// ===========================================
// Replace the existing removeReserveFundsForm submit handler (around line 10695) with:

document.getElementById('removeReserveFundsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const patientId = document.getElementById('removeFundsPatientId').value;
    const fundType = document.getElementById('removeFundType').value;
    const amount = parseFloat(document.getElementById('removeAmount').value);
    const reason = document.getElementById('removeReason').value;
    
    if (!confirm(`Are you sure you want to remove $${amount.toFixed(2)} from ${fundType.replace('_cents', '').replace(/_/g, ' ')}?`)) {
        return;
    }
    
    try {
        const response = await fetch('/.netlify/functions/reserve-adjust', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                patient_id: patientId,
                direction: 'debit', // FIXED: Use 'debit' for removals
                bucket: fundType,
                amount_cents: Math.round(amount * 100), // FIXED: Keep positive, direction handles removal
                reason: reason,
                staff_id: 'master-patient-database',
                staff_name: currentUser || 'Staff',
                type: 'staff_adjustment', // FIXED: Added type field
                source: 'MPD' // FIXED: Added source field
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to remove funds');
        }
        
        showToast('Funds removed successfully', 'success');
        closeRemoveReserveFundsModal();
        
        // Reload the patient data to update the Reserve balance display  
        await loadPatientData(patientId);
        
        // Reload the current balances display in the modal
        await loadCurrentBalances(patientId);
        
    } catch (error) {
        console.error('Remove funds error:', error);
        showToast(error.message || 'Failed to remove funds', 'error');
    }
});

// ===========================================
// 3. ADD TRANSACTION HISTORY DISPLAY
// ===========================================
// Add this function to display transaction history in a modal

async function showReserveTransactionHistory(patientId) {
    try {
        const patient = currentPatientsData.find(p => p.id === patientId);
        if (!patient) return;
        
        // Create modal if it doesn't exist
        let modal = document.getElementById('reserveHistoryModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'reserveHistoryModal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content">
                    <span class="close" onclick="document.getElementById('reserveHistoryModal').style.display='none'">&times;</span>
                    <h2><i class="fas fa-history"></i> Reserve Transaction History</h2>
                    <div id="reserveHistoryPatientInfo" style="margin-bottom: 20px; padding: 15px; background: #f5f5f5; border-radius: 8px;">
                        <strong id="reserveHistoryPatientName"></strong>
                    </div>
                    <div id="reserveHistoryLoading" style="text-align: center; padding: 40px;">
                        <i class="fas fa-spinner fa-spin fa-2x"></i>
                        <p>Loading transactions...</p>
                    </div>
                    <div id="reserveHistoryContent" style="display: none;">
                        <div style="overflow-x: auto;">
                            <table class="table">
                                <thead>
                                    <tr>
                                        <th>Date/Time</th>
                                        <th>Type</th>
                                        <th>Bucket</th>
                                        <th>Amount</th>
                                        <th>Balance After</th>
                                        <th>Reason</th>
                                    </tr>
                                </thead>
                                <tbody id="reserveHistoryTableBody">
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }
        
        // Show modal and set patient info
        modal.style.display = 'block';
        document.getElementById('reserveHistoryPatientName').textContent = `${patient.first_name} ${patient.last_name}`;
        document.getElementById('reserveHistoryLoading').style.display = 'block';
        document.getElementById('reserveHistoryContent').style.display = 'none';
        
        // Fetch transaction history
        const response = await fetch(`/.netlify/functions/reserve-history?patient_id=${patientId}&limit=100`);
        if (!response.ok) {
            throw new Error('Failed to fetch transaction history');
        }
        
        const data = await response.json();
        const transactions = data.transactions || [];
        
        // Populate table
        const tbody = document.getElementById('reserveHistoryTableBody');
        tbody.innerHTML = '';
        
        if (transactions.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #666;">No transactions found</td></tr>`;
        } else {
            transactions.forEach(tx => {
                const row = tbody.insertRow();
                const isCredit = tx.direction === 'credit';
                const amountClass = isCredit ? 'text-success' : 'text-danger';
                const amountSign = isCredit ? '+' : '-';
                
                row.innerHTML = `
                    <td>${new Date(tx.created_at).toLocaleString()}</td>
                    <td><span class="badge badge-${isCredit ? 'success' : 'warning'}">${tx.type || 'adjustment'}</span></td>
                    <td>${tx.bucket.replace(/_/g, ' ')}</td>
                    <td class="${amountClass}" style="font-weight: bold;">
                        ${amountSign}$${(Math.abs(tx.amount_cents) / 100).toFixed(2)}
                    </td>
                    <td style="font-weight: bold;">
                        $${((tx.balance_after_cents || 0) / 100).toFixed(2)}
                    </td>
                    <td style="font-size: 0.85rem;">${tx.reason || '-'}</td>
                `;
            });
        }
        
        // Hide loading, show content
        document.getElementById('reserveHistoryLoading').style.display = 'none';
        document.getElementById('reserveHistoryContent').style.display = 'block';
        
    } catch (error) {
        console.error('Transaction history error:', error);
        showToast('Failed to load transaction history', 'error');
    }
}

// ===========================================
// 4. ADD BUTTON TO VIEW TRANSACTION HISTORY
// ===========================================
// Add this button in the patient row actions (where the Add/Remove funds buttons are)
// This should be added to the generatePatientRow function around line 2760:

`<button class="btn btn-info" onclick="showReserveTransactionHistory('${patient.id}')" style="font-size: 0.85rem; padding: 8px 16px; flex: 1; min-width: 120px;">
    <i class="fas fa-history"></i> Transaction History
</button>`

// ===========================================
// 5. OPTIONAL: UPDATE loadPatientData FUNCTION
// ===========================================
// If there's a loadPatientData function, ensure it refreshes the Reserve balance display
// This function should reload the patient row data to show updated balances

async function loadPatientData(patientId) {
    try {
        // Get latest patient data
        const { data: patient, error } = await supabase
            .from('master_patients')
            .select('*')
            .eq('id', patientId)
            .single();
            
        if (error) throw error;
        
        // Get latest Reserve balance
        const reserveResponse = await fetch(`/.netlify/functions/reserve-balance?patient_id=${patientId}`);
        if (reserveResponse.ok) {
            const reserveData = await reserveResponse.json();
            patient.reserve_balance = reserveData.balance;
        }
        
        // Update the patient in currentPatientsData
        const index = currentPatientsData.findIndex(p => p.id === patientId);
        if (index !== -1) {
            currentPatientsData[index] = patient;
        }
        
        // Re-render the patient row
        const row = document.querySelector(`tr[data-patient-id="${patientId}"]`);
        if (row) {
            row.outerHTML = generatePatientRow(patient);
        }
        
    } catch (error) {
        console.error('Error loading patient data:', error);
    }
}