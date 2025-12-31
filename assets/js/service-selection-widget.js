/**
 * Service Selection Widget for Main Navigation
 * Shows all available services when clicking Book Appointment
 */

class ServiceSelectionWidget {
    constructor() {
        this.services = [
            { id: 'chiropractic', name: 'Chiropractic', icon: 'fa-spine', description: 'Spinal adjustments & pain relief' },
            { id: 'massage', name: 'Massage Therapy', icon: 'fa-spa', description: 'Therapeutic & relaxation massage' },
            { id: 'cupping', name: 'Cupping', icon: 'fa-circle', description: 'Traditional healing therapy' },
            { id: 'dry-needling', name: 'Dry Needling', icon: 'fa-syringe', description: 'Trigger point therapy' },
            { id: 'colon-hydrotherapy', name: 'Colon Hydrotherapy', icon: 'fa-water', description: 'Gentle detox therapy' },
            { id: 'iv-therapy', name: 'IV Therapy', icon: 'fa-tint', description: 'Vitamin & hydration infusions' },
            { id: 'nad-iv', name: 'NAD+ IV', icon: 'fa-bolt', description: 'Cellular energy boost' },
            { id: 'injections', name: 'Vitamin Injections', icon: 'fa-vial', description: 'Vitamin & wellness shots' },
            { id: 'peptides', name: 'Peptide Therapy', icon: 'fa-dna', description: 'Advanced peptide therapy' },
            { id: 'lab-analysis', name: 'Blood and Urine', icon: 'fa-vials', description: 'Comprehensive lab testing' },
            { id: 'biosync', name: 'BioSync Elite Discovery', icon: 'fa-heartbeat', description: 'Advanced health assessment' }
        ];
        this.init();
    }

    init() {
        this.createOverlay();
        this.attachEventListeners();
    }

    createOverlay() {
        // Check if overlay already exists
        if (document.getElementById('serviceSelectionOverlay')) {
            return;
        }

        const overlayHTML = `
            <div id="serviceSelectionOverlay" class="service-selection-overlay">
                <div class="service-selection-popup">
                    <button class="service-close-popup" onclick="serviceWidget.close()">
                        <i class="fas fa-times"></i>
                    </button>
                    
                    <div class="service-popup-header">
                        <h2>Book Your Appointment</h2>
                        <p>Select the wellness service you'd like to schedule</p>
                    </div>
                    
                    <div class="service-selection-grid">
                        ${this.services.map(service => `
                            <div class="service-selection-card" onclick="serviceWidget.selectService('${service.id}')">
                                ${service.id === 'chiropractic' ? `
                                    <div class="service-icon-svg">
                                        <svg width="40" height="48" viewBox="0 0 80 160" fill="currentColor">
                                            <!-- Cervical vertebrae (neck) -->
                                            <circle cx="40" cy="15" r="6"/>
                                            <circle cx="40" cy="25" r="6"/>
                                            <circle cx="40" cy="35" r="6"/>
                                            <circle cx="40" cy="45" r="6"/>
                                            <circle cx="40" cy="55" r="6"/>
                                            
                                            <!-- Thoracic vertebrae (upper back) - larger -->
                                            <circle cx="40" cy="70" r="8"/>
                                            <circle cx="40" cy="85" r="8"/>
                                            <circle cx="40" cy="100" r="8"/>
                                            <circle cx="40" cy="115" r="8"/>
                                            
                                            <!-- Lumbar vertebrae (lower back) - largest -->
                                            <circle cx="40" cy="130" r="10"/>
                                            <circle cx="40" cy="145" r="10"/>
                                            
                                            <!-- Sacrum -->
                                            <ellipse cx="40" cy="155" rx="12" ry="6"/>
                                        </svg>
                                    </div>
                                ` : `
                                    <i class="fas ${service.icon}"></i>
                                `}
                                <h3>${service.name}</h3>
                                <p>${service.description}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        // Add styles
        const styles = `
            <style>
                .service-selection-overlay {
                    display: none;
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.85);
                    backdrop-filter: blur(10px);
                    z-index: 99999;
                    animation: servicesFadeIn 0.3s ease;
                }
                
                .service-selection-overlay.active {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                
                .service-selection-popup {
                    background: linear-gradient(135deg, #ffffff 0%, #fafafa 100%);
                    border-radius: 20px;
                    padding: 50px;
                    max-width: 1100px;
                    width: 95%;
                    max-height: 85vh;
                    overflow-y: auto;
                    position: relative;
                    box-shadow: 0 30px 60px rgba(0,0,0,0.4);
                    animation: servicesSlideUp 0.3s ease;
                }
                
                .service-popup-header {
                    text-align: center;
                    margin-bottom: 40px;
                }
                
                .service-popup-header h2 {
                    color: #A47C5B;
                    font-size: 2.5rem;
                    margin-bottom: 15px;
                    font-family: 'Playfair Display', serif;
                    font-weight: 700;
                    letter-spacing: -0.5px;
                }
                
                .service-popup-header p {
                    color: #6b7280;
                    font-size: 1.2rem;
                    font-weight: 400;
                }
                
                .service-selection-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
                    gap: 20px;
                    margin-top: 40px;
                }
                
                .service-selection-card {
                    background: white;
                    border: 2px solid #f3f4f6;
                    border-radius: 16px;
                    padding: 30px 20px;
                    text-align: center;
                    cursor: pointer;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    position: relative;
                    overflow: hidden;
                }
                
                .service-selection-card::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    height: 4px;
                    background: linear-gradient(90deg, #A47C5B 0%, #c89f7d 100%);
                    transform: translateY(-100%);
                    transition: transform 0.3s ease;
                }
                
                .service-selection-card:hover {
                    border-color: #A47C5B;
                    background: linear-gradient(135deg, #fefefe 0%, #faf8f6 100%);
                    transform: translateY(-5px);
                    box-shadow: 0 10px 30px rgba(164, 124, 91, 0.2);
                }
                
                .service-selection-card:hover::before {
                    transform: translateY(0);
                }
                
                .service-selection-card i {
                    font-size: 3rem;
                    background: linear-gradient(135deg, #A47C5B 0%, #c89f7d 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 15px;
                    display: inline-block;
                }
                
                .service-icon-svg {
                    height: 48px;
                    margin-bottom: 15px;
                    display: inline-block;
                }
                
                .service-icon-svg svg {
                    height: 100%;
                    width: auto;
                    fill: #A47C5B;
                }
                
                .service-selection-card h3 {
                    margin: 15px 0 8px;
                    color: #1f2937;
                    font-size: 1.2rem;
                    font-weight: 600;
                    letter-spacing: -0.3px;
                }
                
                .service-selection-card p {
                    font-size: 0.95rem;
                    color: #6b7280;
                    margin: 0;
                    line-height: 1.4;
                }
                
                .service-close-popup {
                    position: absolute;
                    top: 25px;
                    right: 25px;
                    background: #f3f4f6;
                    border: none;
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                    font-size: 1.25rem;
                    color: #6b7280;
                    cursor: pointer;
                    transition: all 0.3s ease;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: 0 2px 5px rgba(0,0,0,0.1);
                }
                
                .service-close-popup:hover {
                    background: #A47C5B;
                    color: white;
                    transform: rotate(90deg);
                }
                
                @keyframes servicesFadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                
                @keyframes servicesSlideUp {
                    from {
                        transform: translateY(50px);
                        opacity: 0;
                    }
                    to {
                        transform: translateY(0);
                        opacity: 1;
                    }
                }
                
                /* Mobile responsiveness */
                @media (max-width: 768px) {
                    .service-selection-popup {
                        padding: 30px 20px;
                        width: 100%;
                        max-width: 100%;
                        height: 100vh;
                        max-height: 100vh;
                        border-radius: 0;
                    }
                    
                    .service-popup-header h2 {
                        font-size: 2rem;
                    }
                    
                    .service-popup-header p {
                        font-size: 1rem;
                    }
                    
                    .service-selection-grid {
                        grid-template-columns: repeat(2, 1fr);
                        gap: 12px;
                    }
                    
                    .service-selection-card {
                        padding: 20px 15px;
                    }
                    
                    .service-selection-card i {
                        font-size: 2.5rem;
                    }
                    
                    .service-icon-svg {
                        height: 40px;
                    }
                    
                    .service-selection-card h3 {
                        font-size: 1rem;
                    }
                    
                    .service-selection-card p {
                        font-size: 0.85rem;
                    }
                    
                    .service-close-popup {
                        top: 15px;
                        right: 15px;
                        width: 35px;
                        height: 35px;
                    }
                }
                
                @media (max-width: 480px) {
                    .service-selection-grid {
                        grid-template-columns: 1fr;
                        gap: 10px;
                    }
                    
                    .service-selection-card {
                        padding: 15px;
                    }
                }
                
                /* Custom scrollbar for the popup */
                .service-selection-popup::-webkit-scrollbar {
                    width: 8px;
                }
                
                .service-selection-popup::-webkit-scrollbar-track {
                    background: #f1f1f1;
                    border-radius: 10px;
                }
                
                .service-selection-popup::-webkit-scrollbar-thumb {
                    background: #A47C5B;
                    border-radius: 10px;
                }
                
                .service-selection-popup::-webkit-scrollbar-thumb:hover {
                    background: #8a6648;
                }
            </style>
        `;

        // Add to page
        document.head.insertAdjacentHTML('beforeend', styles);
        document.body.insertAdjacentHTML('beforeend', overlayHTML);
    }

    attachEventListeners() {
        // Close on overlay click
        const overlay = document.getElementById('serviceSelectionOverlay');
        if (overlay) {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    this.close();
                }
            });
        }

        // ESC key to close
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen()) {
                this.close();
            }
        });
    }

    open() {
        const overlay = document.getElementById('serviceSelectionOverlay');
        if (overlay) {
            overlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    close() {
        const overlay = document.getElementById('serviceSelectionOverlay');
        if (overlay) {
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    isOpen() {
        const overlay = document.getElementById('serviceSelectionOverlay');
        return overlay && overlay.classList.contains('active');
    }

    selectService(serviceId) {
        // Redirect to the coming soon page instead of booking system
        window.location.href = `/booking-coming-soon.html`;
    }
}

// Initialize widget when DOM is ready
let serviceWidget = null;
document.addEventListener('DOMContentLoaded', function() {
    serviceWidget = new ServiceSelectionWidget();
});

// Export for use in other scripts
window.ServiceSelectionWidget = ServiceSelectionWidget;