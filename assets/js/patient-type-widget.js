/**
 * Patient Type Widget for Service Pages
 * Handles returning vs new patient flow
 */

class PatientTypeWidget {
    constructor(service, bookingUrl) {
        this.service = service;
        this.bookingUrl = bookingUrl;
        this.currentStep = 'selection';
        this.init();
    }

    init() {
        this.render();
        this.attachEventListeners();
    }

    render() {
        // Determine background image based on service
        let backgroundImage = '';
        let backgroundPosition = 'center center';
        let backgroundSize = 'cover';
        
        switch(this.service) {
            case 'chiropractic':
                // No background for chiropractic - using header image instead
                backgroundImage = 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)';
                break;
            case 'massage-therapy':
                // No background for massage - using header image instead
                backgroundImage = 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)';
                break;
            case 'cupping':
                // No background for cupping - using header image instead
                backgroundImage = 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)';
                break;
            case 'dry-needling':
                // No background for dry needling - using header image instead
                backgroundImage = 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)';
                break;
            case 'bio-cleanse':
            case 'colon-hydrotherapy':
                // No background for colon hydrotherapy - using header image instead
                backgroundImage = 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)';
                break;
            case 'iv-therapy':
            case 'iv-nutrition':
                // No background for IV therapy - using header image instead
                backgroundImage = 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)';
                break;
            case 'nad-iv':
            case 'nad-iv-infusion':
                // No background for NAD IV - using header image instead
                backgroundImage = 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)';
                break;
            case 'vitamin-injections':
                // No background for vitamin injections - using header image instead
                backgroundImage = 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)';
                break;
            case 'peptide-therapy':
                // No background for peptide therapy - using header image instead
                backgroundImage = 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)';
                break;
            case 'blood-lab':
            case 'blood-and-urine':
                // No background for blood/urine - using header image instead
                backgroundImage = 'linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)';
                break;
            default:
                // Fallback gradient if no specific image is set
                backgroundImage = 'linear-gradient(135deg, #3e5b3d 0%, #2d442c 100%)';
        }
        
        const widgetHTML = backgroundImage === 'none' ? `
            <div id="patient-type-widget" style="
                margin: 0;
                position: relative;
                overflow: hidden;
                display: flex;
                align-items: center;
                justify-content: center;
                background: transparent;
            ">` : `
            <div id="patient-type-widget" style="
                background-image: ${backgroundImage};
                background-position: ${backgroundPosition};
                background-size: cover;
                background-repeat: no-repeat;
                margin: 0;
                position: relative;
                overflow: hidden;
                min-height: 400px;
                width: 100vw;
                margin-left: calc(-50vw + 50%);
                display: flex;
                align-items: center;
                justify-content: center;
            ">
                <div style="
                    position: relative;
                    z-index: 1;
                    padding: 60px 30px;
                    width: 100%;
                    max-width: 800px;
                    text-align: center;
                ">
                    <div id="selection-step" class="widget-step">
                        <h2 style="
                            color: white;
                            margin-bottom: 10px;
                            font-size: 2.2rem;
                            font-weight: 600;
                            text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
                        ">Welcome to Be Well LifeStyle Centers</h2>
                        <p style="
                            color: rgba(255,255,255,0.9);
                            font-size: 1.1rem;
                            margin-bottom: 40px;
                            font-weight: 300;
                        ">Please select your patient status to continue</p>
                        <div style="
                            display: flex; 
                            gap: 20px; 
                            justify-content: center; 
                            flex-wrap: wrap;
                            background: rgba(0, 0, 0, 0.6);
                            padding: 40px;
                            border-radius: 12px;
                            backdrop-filter: blur(10px);
                            margin-top: 20px;
                        ">
                            <button onclick="patientWidget.selectPatientType('returning')" 
                                    style="
                                        background: rgba(0, 0, 0, 0.5);
                                        color: white;
                                        border: 2px solid rgba(255, 255, 255, 0.5);
                                        padding: 20px 45px;
                                        border-radius: 50px;
                                        font-size: 1.05rem;
                                        cursor: pointer;
                                        transition: all 0.3s;
                                        min-width: 220px;
                                        backdrop-filter: blur(5px);
                                        font-weight: 500;
                                        text-transform: uppercase;
                                        letter-spacing: 0.5px;
                                    "
                                    onmouseover="this.style.background='rgba(0, 0, 0, 0.7)'; this.style.borderColor='rgba(255, 255, 255, 0.8)'; this.style.transform='translateY(-2px)';"
                                    onmouseout="this.style.background='rgba(0, 0, 0, 0.5)'; this.style.borderColor='rgba(255, 255, 255, 0.5)'; this.style.transform='translateY(0)';">
                                <i class="fas fa-user-check" style="margin-right: 10px;"></i>
                                RETURNING PATIENT
                            </button>
                            <button onclick="patientWidget.selectPatientType('new')" 
                                    style="
                                        background: white;
                                        color: #333;
                                        border: 2px solid white;
                                        padding: 20px 45px;
                                        border-radius: 50px;
                                        font-size: 1.05rem;
                                        cursor: pointer;
                                        transition: all 0.3s;
                                        min-width: 220px;
                                        font-weight: 600;
                                        text-transform: uppercase;
                                        letter-spacing: 0.5px;
                                    "
                                    onmouseover="this.style.background='rgba(255, 255, 255, 0.9)'; this.style.transform='translateY(-2px)';"
                                    onmouseout="this.style.background='white'; this.style.transform='translateY(0)';">
                                <i class="fas fa-user-plus" style="margin-right: 10px;"></i>
                                NEW PATIENT
                            </button>
                        </div>
                    </div>

                <div id="new-patient-form" class="widget-step" style="display: none;">
                    <h2 style="
                        color: white;
                        margin-bottom: 10px;
                        font-size: 2rem;
                        font-weight: 600;
                        text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
                    ">New Patient Registration</h2>
                    <p style="
                        color: rgba(255,255,255,0.9);
                        font-size: 1rem;
                        margin-bottom: 30px;
                        font-weight: 300;
                    ">Please provide your contact information to receive the necessary forms</p>
                    <div style="
                        max-width: 450px; 
                        margin: 0 auto;
                        background: rgba(0, 0, 0, 0.6);
                        padding: 40px;
                        border-radius: 12px;
                        backdrop-filter: blur(10px);
                    ">
                        <div style="margin-bottom: 25px;">
                            <input type="text" id="patient-name" placeholder="Full Name" required
                                   style="
                                       width: 100%;
                                       padding: 18px 20px;
                                       border: 2px solid rgba(255,255,255,0.2);
                                       border-radius: 8px;
                                       font-size: 1.05rem;
                                       box-sizing: border-box;
                                       background: rgba(255,255,255,0.95);
                                       transition: all 0.3s;
                                   "
                                   onfocus="this.style.borderColor='#4CAF50'; this.style.background='white';"
                                   onblur="this.style.borderColor='rgba(255,255,255,0.2)'; this.style.background='rgba(255,255,255,0.95)';">
                        </div>
                        <div style="margin-bottom: 25px;">
                            <input type="email" id="patient-email" placeholder="Email Address" required
                                   style="
                                       width: 100%;
                                       padding: 18px 20px;
                                       border: 2px solid rgba(255,255,255,0.2);
                                       border-radius: 8px;
                                       font-size: 1.05rem;
                                       box-sizing: border-box;
                                       background: rgba(255,255,255,0.95);
                                       transition: all 0.3s;
                                   "
                                   onfocus="this.style.borderColor='#4CAF50'; this.style.background='white';"
                                   onblur="this.style.borderColor='rgba(255,255,255,0.2)'; this.style.background='rgba(255,255,255,0.95)';">
                        </div>
                        <div style="margin-bottom: 35px;">
                            <input type="tel" id="patient-phone" placeholder="Phone Number (Optional)"
                                   style="
                                       width: 100%;
                                       padding: 18px 20px;
                                       border: 2px solid rgba(255,255,255,0.2);
                                       border-radius: 8px;
                                       font-size: 1.05rem;
                                       box-sizing: border-box;
                                       background: rgba(255,255,255,0.95);
                                       transition: all 0.3s;
                                   "
                                   onfocus="this.style.borderColor='#4CAF50'; this.style.background='white';"
                                   onblur="this.style.borderColor='rgba(255,255,255,0.2)'; this.style.background='rgba(255,255,255,0.95)';">
                        </div>
                        <div style="display: flex; gap: 20px; justify-content: center;">
                            <button onclick="patientWidget.goBack()" 
                                    style="
                                        background: rgba(255,255,255,0.2);
                                        color: white;
                                        border: 2px solid rgba(255,255,255,0.3);
                                        padding: 18px 35px;
                                        border-radius: 8px;
                                        cursor: pointer;
                                        font-weight: 500;
                                        transition: all 0.3s;
                                    ">
                                <i class="fas fa-arrow-left" style="margin-right: 8px;"></i>
                                Back
                            </button>
                            <button onclick="patientWidget.submitNewPatient()" 
                                    style="
                                        background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
                                        color: white;
                                        border: none;
                                        padding: 18px 40px;
                                        border-radius: 8px;
                                        cursor: pointer;
                                        font-size: 1.05rem;
                                        font-weight: 500;
                                        box-shadow: 0 5px 15px rgba(76, 175, 80, 0.3);
                                        transition: all 0.3s;
                                    ">
                                <i class="fas fa-paper-plane" style="margin-right: 10px;"></i>
                                Submit & Get Forms
                            </button>
                        </div>
                    </div>
                </div>

                <div id="loading-step" class="widget-step" style="display: none;">
                    <div style="color: white; font-size: 1.2rem;">
                        <i class="fas fa-spinner fa-spin" style="margin-right: 10px; font-size: 1.5rem;"></i>
                        Processing...
                    </div>
                </div>

                <div id="result-step" class="widget-step" style="display: none;">
                    <div id="result-content"></div>
                    <button onclick="patientWidget.reset()" 
                            style="background: #666; color: white; border: none; padding: 12px 25px; border-radius: 6px; cursor: pointer; margin-top: 20px;">
                        Start Over
                    </button>
                </div>
            </div>
        </div>
        `;

        // Find the target container and insert the widget
        const targetContainer = document.querySelector('.booking-widget-container') || 
                               document.querySelector('[data-patient-widget]') ||
                               document.querySelector('.quick-booking-section');
        
        if (targetContainer) {
            targetContainer.innerHTML = widgetHTML;
        }
    }

    attachEventListeners() {
        // Add hover effects to buttons
        document.addEventListener('mouseover', (e) => {
            if (e.target.tagName === 'BUTTON' && e.target.style.background) {
                const currentBg = e.target.style.background;
                if (currentBg.includes('#4CAF50') || currentBg.includes('76, 175, 80')) {
                    e.target.style.transform = 'translateY(-3px)';
                    e.target.style.boxShadow = '0 8px 20px rgba(76, 175, 80, 0.4)';
                } else if (currentBg.includes('#2196F3') || currentBg.includes('33, 150, 243')) {
                    e.target.style.transform = 'translateY(-3px)';
                    e.target.style.boxShadow = '0 8px 20px rgba(33, 150, 243, 0.4)';
                }
            }
        });

        document.addEventListener('mouseout', (e) => {
            if (e.target.tagName === 'BUTTON' && e.target.style.background) {
                const currentBg = e.target.style.background;
                if (currentBg.includes('#4CAF50') || currentBg.includes('#45a049') || currentBg.includes('76, 175, 80')) {
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = '0 5px 15px rgba(76, 175, 80, 0.3)';
                } else if (currentBg.includes('#2196F3') || currentBg.includes('#1976D2') || currentBg.includes('33, 150, 243')) {
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = '0 5px 15px rgba(33, 150, 243, 0.3)';
                }
            }
        });
    }

    selectPatientType(type) {
        if (type === 'returning') {
            this.handleReturningPatient();
        } else if (type === 'new') {
            this.showNewPatientForm();
        }
    }

    handleReturningPatient() {
        this.showLoading();
        
        // Simulate brief loading, then redirect
        setTimeout(() => {
            window.open(this.bookingUrl, '_blank', 'noopener,noreferrer');
            this.showResult('success', 'Redirecting to booking page...', 'You should see the booking page in a new tab. If not, please check your popup blocker.');
        }, 1000);
    }

    showNewPatientForm() {
        this.showStep('new-patient-form');
    }

    async submitNewPatient() {
        const name = document.getElementById('patient-name').value.trim();
        const email = document.getElementById('patient-email').value.trim();
        const phone = document.getElementById('patient-phone').value.trim();

        if (!name || !email) {
            alert('Please fill in your name and email address.');
            return;
        }

        if (!this.isValidEmail(email)) {
            alert('Please enter a valid email address.');
            return;
        }

        this.showLoading();

        try {
            const response = await fetch('/.netlify/functions/patient-type-handler', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    patientType: 'new',
                    service: this.service,
                    bookingUrl: this.bookingUrl,
                    patientName: name,
                    patientEmail: email,
                    patientPhone: phone
                })
            });

            const result = await response.json();

            if (result.success) {
                if (result.action === 'email_sent') {
                    this.showResultWithBooking('success', result.message);
                } else if (result.action === 'show_forms') {
                    this.showFormsResult(result.message, result.forms, result.fallback);
                }
            } else {
                this.showResult('error', result.error || 'Something went wrong. Please try again.');
            }
        } catch (error) {
            console.error('Error:', error);
            this.showResult('error', 'Network error. Please check your connection and try again.');
        }
    }

    showFormsResult(message, forms, isFallback = false) {
        const formsHTML = forms.map(form => 
            `<li style="margin: 10px 0;">
                <a href="${form.url}" target="_blank" rel="noopener noreferrer" 
                   style="color: white; text-decoration: underline; font-weight: bold;">
                    ${form.name}
                </a>
            </li>`
        ).join('');

        const resultHTML = `
            <div style="color: white; text-align: center;">
                <div style="margin-bottom: 20px;">
                    <i class="fas fa-${isFallback ? 'exclamation-triangle' : 'check-circle'}" 
                       style="font-size: 3rem; color: ${isFallback ? '#ff9800' : '#4CAF50'}; margin-bottom: 15px;"></i>
                    <p style="font-size: 1.1rem; margin-bottom: 20px;">${message}</p>
                </div>
                <div style="background: rgba(255,255,255,0.1); padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <h3 style="color: white; margin-bottom: 15px;">Required Forms:</h3>
                    <ul style="list-style: none; padding: 0; text-align: left; max-width: 300px; margin: 0 auto;">
                        ${formsHTML}
                    </ul>
                </div>
                <p style="font-size: 0.9rem; opacity: 0.9;">
                    <strong>Important:</strong> Please complete all forms before your appointment.
                </p>
                
                <div style="margin-top: 30px; padding: 20px; background: rgba(255,255,255,0.1); border-radius: 8px;">
                    <p style="font-size: 1rem; margin-bottom: 20px;">
                        <strong>Next Step:</strong> Book your appointment now!
                    </p>
                    <button onclick="window.open('${this.bookingUrl}', '_blank', 'noopener,noreferrer')" 
                            style="background: #4CAF50; color: white; border: none; padding: 15px 40px; border-radius: 8px; font-size: 1.2rem; cursor: pointer; transition: all 0.3s;">
                        <i class="fas fa-calendar-check" style="margin-right: 10px;"></i>
                        Book Your ${this.service.charAt(0).toUpperCase() + this.service.slice(1).replace(/-/g, ' ')} Appointment
                    </button>
                </div>
            </div>
        `;

        document.getElementById('result-content').innerHTML = resultHTML;
        this.showStep('result-step');
    }

    showResultWithBooking(type, message, details = '') {
        const icon = type === 'success' ? 'check-circle' : 'exclamation-triangle';
        const color = type === 'success' ? '#4CAF50' : '#f44336';
        
        const resultHTML = `
            <div style="color: white; text-align: center;">
                <i class="fas fa-${icon}" style="font-size: 3rem; color: ${color}; margin-bottom: 15px;"></i>
                <p style="font-size: 1.1rem; margin-bottom: 10px;">${message}</p>
                ${details ? `<p style="font-size: 0.9rem; opacity: 0.9; margin-bottom: 20px;">${details}</p>` : ''}
                
                <div style="margin-top: 30px; padding: 20px; background: rgba(255,255,255,0.1); border-radius: 8px;">
                    <p style="font-size: 1rem; margin-bottom: 20px;">
                        <strong>Next Step:</strong> Book your appointment now!
                    </p>
                    <button onclick="window.open('${this.bookingUrl}', '_blank', 'noopener,noreferrer')" 
                            style="background: #4CAF50; color: white; border: none; padding: 15px 40px; border-radius: 8px; font-size: 1.2rem; cursor: pointer; transition: all 0.3s;">
                        <i class="fas fa-calendar-check" style="margin-right: 10px;"></i>
                        Book Your ${this.service.charAt(0).toUpperCase() + this.service.slice(1).replace(/-/g, ' ')} Appointment
                    </button>
                </div>
            </div>
        `;

        document.getElementById('result-content').innerHTML = resultHTML;
        this.showStep('result-step');
    }

    showResult(type, message, details = '') {
        const icon = type === 'success' ? 'check-circle' : 'exclamation-triangle';
        const color = type === 'success' ? '#4CAF50' : '#f44336';
        
        const resultHTML = `
            <div style="color: white; text-align: center;">
                <i class="fas fa-${icon}" style="font-size: 3rem; color: ${color}; margin-bottom: 15px;"></i>
                <p style="font-size: 1.1rem; margin-bottom: 10px;">${message}</p>
                ${details ? `<p style="font-size: 0.9rem; opacity: 0.9;">${details}</p>` : ''}
            </div>
        `;

        document.getElementById('result-content').innerHTML = resultHTML;
        this.showStep('result-step');
    }

    showLoading() {
        this.showStep('loading-step');
    }

    showStep(stepId) {
        // Hide all steps
        document.querySelectorAll('.widget-step').forEach(step => {
            step.style.display = 'none';
        });
        
        // Show selected step
        document.getElementById(stepId).style.display = 'block';
        this.currentStep = stepId;
    }

    goBack() {
        this.showStep('selection-step');
    }

    reset() {
        // Clear form fields
        const fields = ['patient-name', 'patient-email', 'patient-phone'];
        fields.forEach(fieldId => {
            const field = document.getElementById(fieldId);
            if (field) field.value = '';
        });
        
        this.showStep('selection-step');
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
}

// Global reference for onclick handlers
let patientWidget = null;

// Initialize widget when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // This will be set by the page that includes this script
    if (typeof WIDGET_CONFIG !== 'undefined') {
        patientWidget = new PatientTypeWidget(WIDGET_CONFIG.service, WIDGET_CONFIG.bookingUrl);
    }
});