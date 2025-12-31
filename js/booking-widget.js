// Be Well LifeStyle Centers - Booking Widget
// Adds dual booking options to service pages

class BookingWidget {
    constructor(serviceId, serviceName, servicePrice = null) {
        this.serviceId = serviceId;
        this.serviceName = serviceName;
        this.servicePrice = servicePrice;
        this.render();
    }

    render() {
        const widget = document.createElement('div');
        widget.className = 'booking-widget';
        widget.innerHTML = this.getWidgetHTML();
        
        // Try to find existing booking buttons and replace them
        const existingBooking = document.querySelector('.cta-buttons, .hero-buttons, .service-buttons');
        if (existingBooking) {
            existingBooking.parentNode.replaceChild(widget, existingBooking);
        } else {
            // If no existing buttons found, add to hero section or after first h1
            const hero = document.querySelector('.hero, .service-hero, h1');
            if (hero) {
                hero.parentNode.insertBefore(widget, hero.nextSibling);
            }
        }

        this.attachEventListeners();
    }

    getWidgetHTML() {
        return `
            <style>
                .booking-widget {
                    background: linear-gradient(135deg, #2D3436 0%, #636E72 100%);
                    border-radius: 16px;
                    padding: 2rem;
                    margin: 2rem auto;
                    max-width: 600px;
                    text-align: center;
                    box-shadow: 0 8px 32px rgba(0,0,0,0.2);
                    position: relative;
                    overflow: hidden;
                }
                
                .booking-widget::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="white" opacity="0.05"><circle cx="20" cy="20" r="2"/><circle cx="80" cy="20" r="2"/><circle cx="20" cy="80" r="2"/><circle cx="80" cy="80" r="2"/><circle cx="50" cy="50" r="3"/></svg>');
                    pointer-events: none;
                }
                
                .booking-widget-content {
                    position: relative;
                    z-index: 2;
                }
                
                .booking-widget h3 {
                    color: white;
                    font-size: 1.5rem;
                    margin-bottom: 0.5rem;
                    font-weight: 600;
                }
                
                .booking-widget p {
                    color: #B2BEC3;
                    margin-bottom: 2rem;
                    font-size: 1rem;
                    line-height: 1.5;
                }
                
                .booking-options {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 1rem;
                    margin-bottom: 1rem;
                }
                
                .booking-btn {
                    background: linear-gradient(135deg, #74B9FF 0%, #0984e3 100%);
                    color: white;
                    border: none;
                    padding: 1rem 1.5rem;
                    border-radius: 12px;
                    font-weight: 600;
                    font-size: 1rem;
                    cursor: pointer;
                    transition: all 0.3s ease;
                    text-decoration: none;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 0.5rem;
                    position: relative;
                    overflow: hidden;
                }
                
                .booking-btn::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: -100%;
                    width: 100%;
                    height: 100%;
                    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
                    transition: left 0.5s;
                }
                
                .booking-btn:hover::before {
                    left: 100%;
                }
                
                .booking-btn:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 8px 25px rgba(116, 185, 255, 0.4);
                }
                
                .booking-btn.secondary {
                    background: linear-gradient(135deg, #A47C5B 0%, #8B6A47 100%);
                }
                
                .booking-btn.secondary:hover {
                    box-shadow: 0 8px 25px rgba(164, 124, 91, 0.4);
                }
                
                .booking-features {
                    display: flex;
                    justify-content: center;
                    gap: 2rem;
                    margin-top: 1rem;
                    font-size: 0.85rem;
                    color: #B2BEC3;
                }
                
                .booking-features span {
                    display: flex;
                    align-items: center;
                    gap: 0.3rem;
                }
                
                .booking-features i {
                    color: #00B894;
                }
                
                @media (max-width: 768px) {
                    .booking-widget {
                        margin: 1rem;
                        padding: 1.5rem;
                    }
                    
                    .booking-options {
                        grid-template-columns: 1fr;
                    }
                    
                    .booking-features {
                        flex-direction: column;
                        gap: 0.5rem;
                    }
                }
            </style>
            
            <div class="booking-widget-content">
                <h3>📅 Book Your ${this.serviceName}</h3>
                <p>Schedule your appointment with our integrated booking system</p>
                
                <div class="booking-options" style="display: flex; justify-content: center;">
                    <a href="/booking-coming-soon.html" class="booking-btn" id="integrated-booking" style="width: 100%; max-width: 300px;">
                        <i class="fas fa-calendar-alt"></i>
                        Book Appointment
                    </a>
                </div>
                
                <div class="booking-features">
                    <span><i class="fas fa-check"></i> Real-time availability</span>
                    <span><i class="fas fa-check"></i> Instant confirmation</span>
                    <span><i class="fas fa-check"></i> All locations</span>
                </div>
            </div>
        `;
    }

    attachEventListeners() {
        // Track booking method selection
        document.getElementById('integrated-booking').addEventListener('click', () => {
            // Analytics tracking could go here
            console.log(`Integrated booking selected for ${this.serviceName}`);
        });
    }
}

// Auto-initialize based on page
document.addEventListener('DOMContentLoaded', function() {
    // Detect service type from page URL or title
    const url = window.location.pathname;
    const title = document.title.toLowerCase();
    
    let serviceId = '';
    let serviceName = '';
    let servicePrice = null;
    
    // Map URLs to service info
    if (url.includes('chiropractic') || title.includes('chiropractic')) {
        serviceId = 'chiropractic';
        serviceName = 'Chiropractic Adjustment';
        servicePrice = 85;
    } else if (url.includes('massage') || title.includes('massage')) {
        serviceId = 'massage-60';
        serviceName = 'Therapeutic Massage';
        servicePrice = 95;
    } else if (url.includes('iv-therapy') || title.includes('iv therapy')) {
        serviceId = 'iv-therapy';
        serviceName = 'IV Vitamin Therapy';
        servicePrice = 120;
    } else if (url.includes('nad-iv') || title.includes('nad')) {
        serviceId = 'nad-iv';
        serviceName = 'NAD+ IV Infusion';
        servicePrice = 150;
    } else if (url.includes('colon') || title.includes('colon')) {
        serviceId = 'colon-hydrotherapy';
        serviceName = 'Colon Hydrotherapy';
        servicePrice = 85;
    } else if (url.includes('cupping') || title.includes('cupping')) {
        serviceId = 'cupping';
        serviceName = 'Cupping Therapy';
        servicePrice = 65;
    } else if (url.includes('dry-needling') || title.includes('dry needling')) {
        serviceId = 'dry-needling';
        serviceName = 'Dry Needling';
        servicePrice = 75;
    } else if (url.includes('peptide') || title.includes('peptide')) {
        serviceId = 'peptide-therapy';
        serviceName = 'Peptide Therapy';
        servicePrice = 150;
    } else if (url.includes('lab') || title.includes('blood') || title.includes('lab')) {
        serviceId = 'blood-labs';
        serviceName = 'Blood Work & Lab Analysis';
        servicePrice = 200;
    } else if (url.includes('injection') || title.includes('injection')) {
        serviceId = 'injections';
        serviceName = 'Vitamin Injections';
        servicePrice = 50;
    }
    
    // Only initialize if we detected a service
    if (serviceId) {
        new BookingWidget(serviceId, serviceName, servicePrice);
    }
});

// Manual initialization function for custom use
window.BeWellBooking = {
    init: function(serviceId, serviceName, servicePrice) {
        new BookingWidget(serviceId, serviceName, servicePrice);
    }
};