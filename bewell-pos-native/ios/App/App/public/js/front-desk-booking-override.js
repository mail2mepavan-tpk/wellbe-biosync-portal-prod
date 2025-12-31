/**
 * Front Desk Booking Override Capabilities
 * 
 * What I meant by "override booking rules":
 * - Online bookings must follow all rules (2-hour notice, business hours, etc.)
 * - Front desk staff can bypass these rules when needed for:
 *   1. Emergency appointments
 *   2. VIP clients
 *   3. Special circumstances
 *   4. Walk-ins
 *   5. Squeeze-in appointments
 * 
 * This gives front desk flexibility while maintaining order for online bookings
 */

class FrontDeskBookingOverrides {
    constructor() {
        this.overrideReasons = [
            'Emergency appointment',
            'VIP client request',
            'Doctor referral - urgent',
            'Walk-in availability',
            'Rescheduling due to our error',
            'Special accommodation needed',
            'Other (specify in notes)'
        ];
    }

    /**
     * Check if current user is front desk staff with override permissions
     */
    async canOverrideBookingRules() {
        const userRole = localStorage.getItem('userRole');
        const allowedRoles = ['admin', 'front_desk', 'manager'];
        return allowedRoles.includes(userRole);
    }

    /**
     * Book appointment with rule overrides
     * Front desk can:
     * - Book past the normal advance notice (e.g., same-day appointments)
     * - Book outside business hours
     * - Double-book a provider if necessary
     * - Book beyond capacity limits
     * - Skip deposit requirements
     */
    async bookWithOverride(appointmentData, overrideOptions) {
        if (!await this.canOverrideBookingRules()) {
            throw new Error('Insufficient permissions for booking override');
        }

        // Track what rules were overridden
        const overriddenRules = [];

        // Check each rule and mark overrides
        if (overrideOptions.skipAdvanceNotice) {
            overriddenRules.push('advance_notice');
            appointmentData.override_advance_notice = true;
        }

        if (overrideOptions.allowOutsideHours) {
            overriddenRules.push('business_hours');
            appointmentData.override_business_hours = true;
        }

        if (overrideOptions.allowDoubleBooking) {
            overriddenRules.push('double_booking');
            appointmentData.override_conflicts = true;
        }

        if (overrideOptions.skipDeposit) {
            overriddenRules.push('deposit_requirement');
            appointmentData.override_deposit = true;
        }

        if (overrideOptions.exceedCapacity) {
            overriddenRules.push('capacity_limit');
            appointmentData.override_capacity = true;
        }

        // Add override metadata
        appointmentData.booking_overrides = {
            rules_overridden: overriddenRules,
            override_reason: overrideOptions.reason,
            override_by: await this.getCurrentUser(),
            override_timestamp: new Date().toISOString(),
            override_notes: overrideOptions.notes
        };

        // Book the appointment with override flag
        appointmentData.is_override_booking = true;

        return appointmentData;
    }

    /**
     * Show override UI when rules are violated
     */
    showOverrideDialog(violations) {
        const dialog = document.createElement('div');
        dialog.className = 'override-dialog';
        dialog.innerHTML = `
            <div class="override-content">
                <h3>Booking Rule Violations Detected</h3>
                <div class="violations-list">
                    ${violations.map(v => `
                        <div class="violation-item">
                            <i class="fas fa-exclamation-triangle"></i>
                            <span>${v.message}</span>
                        </div>
                    `).join('')}
                </div>
                
                <div class="override-section">
                    <h4>Override Booking Rules?</h4>
                    <p>As front desk staff, you can override these rules for special circumstances.</p>
                    
                    <label>Reason for Override:</label>
                    <select id="overrideReason" class="form-select">
                        ${this.overrideReasons.map(r => `<option value="${r}">${r}</option>`).join('')}
                    </select>
                    
                    <label>Additional Notes:</label>
                    <textarea id="overrideNotes" class="form-textarea" rows="3" 
                        placeholder="Explain why this override is necessary..."></textarea>
                    
                    <div class="override-warnings">
                        <p><strong>Warning:</strong> All overrides are logged and may require manager review.</p>
                    </div>
                    
                    <div class="dialog-actions">
                        <button class="btn btn-secondary" onclick="this.closest('.override-dialog').remove()">
                            Cancel
                        </button>
                        <button class="btn btn-warning" onclick="confirmOverride()">
                            <i class="fas fa-exclamation-circle"></i> Override and Book
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(dialog);
    }

    /**
     * Log override for audit trail
     */
    async logOverride(appointmentId, overrideData) {
        try {
            await fetch('/.netlify/functions/log-booking-override', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    appointment_id: appointmentId,
                    ...overrideData,
                    timestamp: new Date().toISOString()
                })
            });
        } catch (error) {
            console.error('Failed to log override:', error);
        }
    }

    /**
     * Get current user info
     */
    async getCurrentUser() {
        return {
            id: localStorage.getItem('userId'),
            name: localStorage.getItem('userName'),
            role: localStorage.getItem('userRole')
        };
    }
}

// Example usage in the booking form
async function handleFrontDeskBooking(formData) {
    const overrides = new FrontDeskBookingOverrides();
    
    // First check availability normally
    const availabilityCheck = await checkAvailability(formData);
    
    if (!availabilityCheck.available) {
        // Show violations to front desk
        const violations = availabilityCheck.violations || [];
        
        if (await overrides.canOverrideBookingRules()) {
            // Front desk can override
            overrides.showOverrideDialog(violations);
        } else {
            // Regular user - cannot override
            showErrorMessage('This time slot is not available: ' + availabilityCheck.reason);
        }
    } else {
        // No violations - proceed with normal booking
        proceedWithBooking(formData);
    }
}

// Handle override confirmation
window.confirmOverride = async function() {
    const reason = document.getElementById('overrideReason').value;
    const notes = document.getElementById('overrideNotes').value;
    
    const overrideOptions = {
        skipAdvanceNotice: true,
        allowOutsideHours: true,
        allowDoubleBooking: true,
        skipDeposit: true,
        exceedCapacity: true,
        reason: reason,
        notes: notes
    };
    
    // Get the original form data
    const formData = getCurrentFormData();
    
    // Apply overrides
    const overrides = new FrontDeskBookingOverrides();
    const bookingData = await overrides.bookWithOverride(formData, overrideOptions);
    
    // Proceed with booking
    proceedWithBooking(bookingData);
    
    // Close dialog
    document.querySelector('.override-dialog').remove();
};

// Export for use in other files
window.FrontDeskBookingOverrides = FrontDeskBookingOverrides;