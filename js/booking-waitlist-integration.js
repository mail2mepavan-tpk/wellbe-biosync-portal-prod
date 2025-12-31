/**
 * Booking Waitlist Integration
 * 
 * This module integrates the waitlist functionality into the booking flow
 * When no convenient appointments are available, it offers the waitlist option
 */

class BookingWaitlistIntegration {
    constructor() {
        this.waitlistUrl = '/customer/waitlist-form.html';
        this.checkAvailabilityUrl = '/.netlify/functions/waitlist-check-availability';
    }

    /**
     * Show waitlist option when no appointments are available
     * @param {object} searchParams - The appointment search parameters
     * @param {HTMLElement} targetElement - Where to display the waitlist option
     */
    showWaitlistOption(searchParams, targetElement) {
        const waitlistHTML = `
            <div class="no-availability-container">
                <div class="no-availability-message">
                    <i class="fas fa-calendar-times"></i>
                    <h3>No Convenient Times Available?</h3>
                    <p>We understand your schedule is important. Join our waitlist and we'll notify you as soon as an appointment matching your preferences becomes available.</p>
                </div>
                
                <div class="waitlist-benefits">
                    <div class="benefit-item">
                        <i class="fas fa-bell"></i>
                        <span>Get notified when spots open up</span>
                    </div>
                    <div class="benefit-item">
                        <i class="fas fa-clock"></i>
                        <span>Set multiple time preferences</span>
                    </div>
                    <div class="benefit-item">
                        <i class="fas fa-user-check"></i>
                        <span>Choose your preferred practitioner</span>
                    </div>
                </div>
                
                <button class="join-waitlist-btn" onclick="bookingWaitlist.joinWaitlist(${JSON.stringify(searchParams).replace(/"/g, '&quot;')})">
                    <i class="fas fa-clipboard-list"></i>
                    Join Waitlist
                </button>
                
                <p class="waitlist-note">
                    <i class="fas fa-info-circle"></i>
                    You'll receive an email or text when an appointment becomes available
                </p>
            </div>
        `;

        // Add styles if not already present
        if (!document.getElementById('waitlist-integration-styles')) {
            const styles = `
                <style id="waitlist-integration-styles">
                    .no-availability-container {
                        background: #f8f9fa;
                        border: 2px dashed #dee2e6;
                        border-radius: 12px;
                        padding: 30px;
                        text-align: center;
                        margin: 20px 0;
                    }
                    
                    .no-availability-message i {
                        font-size: 48px;
                        color: #6c757d;
                        margin-bottom: 20px;
                    }
                    
                    .no-availability-message h3 {
                        color: #333;
                        margin-bottom: 15px;
                    }
                    
                    .no-availability-message p {
                        color: #666;
                        max-width: 600px;
                        margin: 0 auto 30px;
                    }
                    
                    .waitlist-benefits {
                        display: flex;
                        justify-content: center;
                        gap: 30px;
                        margin-bottom: 30px;
                        flex-wrap: wrap;
                    }
                    
                    .benefit-item {
                        display: flex;
                        align-items: center;
                        gap: 10px;
                        color: #28a745;
                    }
                    
                    .benefit-item i {
                        font-size: 20px;
                    }
                    
                    .join-waitlist-btn {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        border: none;
                        padding: 15px 40px;
                        border-radius: 8px;
                        font-size: 18px;
                        font-weight: bold;
                        cursor: pointer;
                        transition: all 0.3s;
                        display: inline-flex;
                        align-items: center;
                        gap: 10px;
                    }
                    
                    .join-waitlist-btn:hover {
                        transform: translateY(-2px);
                        box-shadow: 0 10px 20px rgba(0,0,0,0.1);
                    }
                    
                    .waitlist-note {
                        margin-top: 20px;
                        color: #666;
                        font-size: 14px;
                    }
                    
                    .waitlist-note i {
                        color: #17a2b8;
                        margin-right: 5px;
                    }
                    
                    /* Booking flow integration */
                    .booking-no-results {
                        padding: 40px 20px;
                    }
                    
                    .suggested-times-section {
                        background: white;
                        padding: 20px;
                        border-radius: 8px;
                        margin-bottom: 20px;
                    }
                    
                    .suggested-times-section h4 {
                        color: #333;
                        margin-bottom: 15px;
                    }
                    
                    .suggested-times-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
                        gap: 10px;
                        margin-bottom: 20px;
                    }
                    
                    .suggested-time-slot {
                        background: #f8f9fa;
                        padding: 12px;
                        border-radius: 8px;
                        border: 2px solid #e9ecef;
                        cursor: pointer;
                        transition: all 0.3s;
                    }
                    
                    .suggested-time-slot:hover {
                        border-color: #667eea;
                        background: #f0f4ff;
                    }
                    
                    .suggested-time-slot .date {
                        font-weight: bold;
                        color: #333;
                        margin-bottom: 5px;
                    }
                    
                    .suggested-time-slot .time {
                        color: #666;
                    }
                    
                    @media (max-width: 768px) {
                        .waitlist-benefits {
                            flex-direction: column;
                            align-items: center;
                            gap: 15px;
                        }
                        
                        .suggested-times-grid {
                            grid-template-columns: 1fr;
                        }
                    }
                </style>
            `;
            document.head.insertAdjacentHTML('beforeend', styles);
        }

        targetElement.innerHTML = waitlistHTML;
    }

    /**
     * Redirect to waitlist form with pre-filled data
     * @param {object} params - The search parameters
     */
    joinWaitlist(params) {
        const queryParams = new URLSearchParams();
        
        if (params.service) queryParams.set('service', params.service);
        if (params.staff) queryParams.set('staff', params.staff);
        if (params.location) queryParams.set('location', params.location);
        if (params.name) queryParams.set('name', params.name);
        if (params.email) queryParams.set('email', params.email);
        if (params.phone) queryParams.set('phone', params.phone);
        
        window.location.href = `${this.waitlistUrl}?${queryParams.toString()}`;
    }

    /**
     * Check if there are waitlist matches when a new slot opens
     * @param {object} slotDetails - Details of the available slot
     */
    async checkWaitlistMatches(slotDetails) {
        try {
            const response = await fetch(this.checkAvailabilityUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(slotDetails)
            });

            const result = await response.json();
            
            if (result.success && result.matches > 0) {
                console.log(`Found ${result.matches} waitlist matches for this slot`);
                return result.topMatches;
            }
            
            return [];
        } catch (error) {
            console.error('Error checking waitlist matches:', error);
            return [];
        }
    }

    /**
     * Show suggested alternative times when exact match not available
     * @param {object} searchParams - Original search parameters
     * @param {array} alternatives - Alternative time slots
     * @param {HTMLElement} targetElement - Where to display
     */
    showAlternativesWithWaitlist(searchParams, alternatives, targetElement) {
        let html = '';

        // Show suggested alternatives if any
        if (alternatives && alternatives.length > 0) {
            html += `
                <div class="suggested-times-section">
                    <h4><i class="fas fa-lightbulb"></i> Suggested Alternative Times</h4>
                    <div class="suggested-times-grid">
                        ${alternatives.map(slot => `
                            <div class="suggested-time-slot" onclick="bookingSystem.selectSlot('${slot.id}')">
                                <div class="date">${this.formatDate(slot.date)}</div>
                                <div class="time">${slot.time}</div>
                                ${slot.practitioner ? `<div class="practitioner">${slot.practitioner}</div>` : ''}
                            </div>
                        `).join('')}
                    </div>
                    <p style="text-align: center; color: #666; margin-top: 20px;">
                        None of these times work for you?
                    </p>
                </div>
            `;
        }

        // Always show waitlist option
        html += `
            <div class="no-availability-container">
                <h3><i class="fas fa-clock"></i> Need Different Times?</h3>
                <p>Join our waitlist and we'll notify you when your preferred times become available.</p>
                
                <button class="join-waitlist-btn" onclick="bookingWaitlist.joinWaitlist(${JSON.stringify(searchParams).replace(/"/g, '&quot;')})">
                    <i class="fas fa-bell"></i>
                    Join Waitlist for Preferred Times
                </button>
            </div>
        `;

        targetElement.innerHTML = html;
    }

    /**
     * Format date for display
     * @param {string} dateStr - Date string
     * @returns {string} Formatted date
     */
    formatDate(dateStr) {
        const date = new Date(dateStr);
        const options = { weekday: 'short', month: 'short', day: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    }

    /**
     * Initialize waitlist integration in booking flow
     */
    init() {
        // Listen for booking system events
        document.addEventListener('bookingNoResults', (event) => {
            const { searchParams, targetElement } = event.detail;
            this.showWaitlistOption(searchParams, targetElement);
        });

        document.addEventListener('bookingAlternatives', (event) => {
            const { searchParams, alternatives, targetElement } = event.detail;
            this.showAlternativesWithWaitlist(searchParams, alternatives, targetElement);
        });

        console.log('Waitlist integration initialized');
    }
}

// Create global instance
window.bookingWaitlist = new BookingWaitlistIntegration();

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.bookingWaitlist.init();
    });
} else {
    window.bookingWaitlist.init();
}