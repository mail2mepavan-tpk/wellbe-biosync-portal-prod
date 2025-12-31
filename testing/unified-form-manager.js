/**
 * Unified Form Manager for Be Well LifeStyle Centers
 * Manages dynamic service selection and form flow
 */

const UnifiedFormManager = {
    // Service configuration mapping
    services: {
        'chiropractic': {
            name: 'Chiropractic Care',
            steps: [
                { name: 'Current Symptoms', id: 'chiro-symptoms' },
                { name: 'Medical History', id: 'chiro-medical' },
                { name: 'Insurance', id: 'chiro-insurance' },
                { name: 'Treatment Consent', id: 'chiro-consent' },
                { name: 'Legal & Financial', id: 'chiro-legal' }
            ],
            formType: 'chiropractic-intake'
        },
        'massage': {
            name: 'Massage Therapy',
            steps: [
                { name: 'Health History', id: 'massage-health' },
                { name: 'Medical Information', id: 'massage-medical' },
                { name: 'Massage Preferences', id: 'massage-preferences' },
                { name: 'Consent', id: 'massage-consent' }
            ],
            formType: 'massage-intake'
        },
        'cupping': {
            name: 'Cupping Therapy',
            steps: [
                { name: 'Health History', id: 'cupping-health' },
                { name: 'Skin Conditions', id: 'cupping-skin' },
                { name: 'Understanding & Consent', id: 'cupping-consent' }
            ],
            formType: 'cupping-consent'
        },
        'dry-needling': {
            name: 'Dry Needling',
            steps: [
                { name: 'Health History', id: 'dry-needling-health' },
                { name: 'Trigger Points & Pain', id: 'dry-needling-pain' },
                { name: 'Understanding & Risks', id: 'dry-needling-consent' }
            ],
            formType: 'dry-needling-consent'
        },
        'colon-therapy': {
            name: 'Colon Hydrotherapy',
            steps: [
                { name: 'Medical History', id: 'colon-medical' },
                { name: 'Contraindications', id: 'colon-contraindications' },
                { name: 'Understanding & Consent', id: 'colon-consent' }
            ],
            formType: 'colon-therapy-consent'
        },
        'iv-therapy': {
            name: 'IV Nutrition Therapy',
            steps: [
                { name: 'Medical History', id: 'iv-medical' },
                { name: 'IV/Injection Specifics', id: 'iv-specifics' },
                { name: 'Risks & Acknowledgments', id: 'iv-consent' }
            ],
            formType: 'iv-therapy-consent'
        },
        'nad-iv': {
            name: 'NAD+ IV Infusion',
            steps: [], // Uses IV therapy form
            formType: 'iv-therapy-consent',
            parentService: 'iv-therapy'
        },
        'vitamin-injection': {
            name: 'Vitamin Injections',
            steps: [], // Uses IV therapy form
            formType: 'iv-therapy-consent',
            parentService: 'iv-therapy'
        },
        'peptide': {
            name: 'Peptide Therapy',
            steps: [], // Uses IV therapy form
            formType: 'iv-therapy-consent',
            parentService: 'iv-therapy'
        },
        'blood-urine': {
            name: 'Blood & Urine Testing',
            steps: [
                { name: 'Testing Details', id: 'lab-details' },
                { name: 'Medical History', id: 'lab-medical' },
                { name: 'Understanding & Consent', id: 'lab-consent' }
            ],
            formType: 'blood-urine-consent'
        }
    },

    // State management
    selectedServices: [],
    currentStep: 1,
    totalSteps: 1,
    formData: {},
    stepOrder: [],

    // Initialize the form
    init() {
        console.log('Initializing Unified Form Manager');
        
        // Set today's date
        const today = new Date().toISOString().split('T')[0];
        const dateField = document.getElementById('date');
        if (dateField) {
            dateField.value = today;
        }
        
        // Parse URL parameters
        this.parseUrlParams();
        
        // Build form structure
        this.buildFormStructure();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Update initial display
        this.updateDisplay();
        
        // Update debug panel
        this.updateDebugPanel();
    },

    // Parse URL parameters for service selection
    parseUrlParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const service = urlParams.get('service');
        const services = urlParams.get('services');
        
        if (service) {
            this.selectedServices = [service];
        } else if (services) {
            this.selectedServices = services.split(',').filter(s => this.services[s]);
        } else {
            // Default to no services selected
            this.selectedServices = [];
        }
        
        // Pre-fill patient data if provided
        const fields = ['first_name', 'last_name', 'email', 'mobile_phone', 'patient_id'];
        fields.forEach(field => {
            const value = urlParams.get(field);
            if (value) {
                const input = document.querySelector(`[name="${field}"]`);
                if (input) {
                    input.value = decodeURIComponent(value);
                }
            }
        });
    },

    // Build the form structure based on selected services
    buildFormStructure() {
        // Clear existing dynamic steps
        this.stepOrder = ['personal-info']; // Always start with personal info
        
        // Add steps for each selected service
        this.selectedServices.forEach(serviceCode => {
            const service = this.services[serviceCode];
            if (service && !service.parentService) {
                // Get all form steps for this service
                const serviceSteps = document.querySelectorAll(`[data-service="${serviceCode}"]`);
                serviceSteps.forEach(step => {
                    const stepNum = parseInt(step.dataset.step);
                    if (!isNaN(stepNum)) {
                        this.stepOrder.push(stepNum);
                    }
                });
            }
        });
        
        // Add review step at the end
        this.stepOrder.push(99); // Review & Submit
        
        // Sort steps
        this.stepOrder = [...new Set(this.stepOrder)].sort((a, b) => {
            if (a === 'personal-info') return -1;
            if (b === 'personal-info') return 1;
            return a - b;
        });
        
        this.totalSteps = this.stepOrder.length;
        
        // Update service name display
        this.updateServiceNameDisplay();
    },

    // Update service name display
    updateServiceNameDisplay() {
        const nameSpan = document.getElementById('currentServiceName');
        if (nameSpan && this.selectedServices.length > 0) {
            const serviceNames = this.selectedServices.map(code => {
                const service = this.services[code];
                return service ? service.name : code;
            });
            nameSpan.textContent = serviceNames.join(', ');
        }
    },

    // Setup event listeners
    setupEventListeners() {
        // Navigation buttons
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const submitBtn = document.getElementById('submitBtn');
        
        if (prevBtn) {
            prevBtn.addEventListener('click', () => this.previousStep());
        }
        
        if (nextBtn) {
            nextBtn.addEventListener('click', () => this.nextStep());
        }
        
        if (submitBtn) {
            submitBtn.addEventListener('click', () => this.submitForm());
        }
        
        // Handle pregnancy conditional field for massage
        const massagePregnant = document.querySelector('[name="massage_pregnant"]');
        if (massagePregnant) {
            massagePregnant.addEventListener('change', (e) => {
                const weeksGroup = document.getElementById('pregnancyWeeksGroup');
                if (weeksGroup) {
                    weeksGroup.style.display = e.target.value === 'yes' ? 'block' : 'none';
                }
            });
        }
        
        // Handle recent labs conditional field for IV therapy
        const recentLabs = document.querySelector('[name="recent_labs"]');
        if (recentLabs) {
            recentLabs.addEventListener('change', (e) => {
                const labDateGroup = document.getElementById('labDateGroup');
                if (labDateGroup) {
                    labDateGroup.style.display = e.target.value === 'yes' ? 'block' : 'none';
                }
            });
        }
        
        // Auto-save on input
        document.querySelectorAll('input, select, textarea').forEach(field => {
            field.addEventListener('change', () => this.saveFormData());
        });
    },

    // Toggle additional services selection
    toggleAdditionalServices(radio) {
        const additionalDiv = document.getElementById('additionalServicesSelection');
        if (additionalDiv) {
            additionalDiv.style.display = radio.value === 'yes' ? 'block' : 'none';
            
            if (radio.value === 'yes' && additionalDiv.innerHTML.trim() === '') {
                // Generate service checkboxes excluding already selected ones
                const availableServices = Object.entries(this.services)
                    .filter(([code, service]) => !this.selectedServices.includes(code) && !service.parentService)
                    .map(([code, service]) => `
                        <div class="service-checkbox">
                            <input type="checkbox" id="service_${code}" name="additional_services[]" value="${code}" onchange="UnifiedFormManager.updateSelectedServices()">
                            <label for="service_${code}">${service.name}</label>
                        </div>
                    `).join('');
                
                const container = document.getElementById('additionalServiceOptions');
                if (container) {
                    container.innerHTML = availableServices;
                }
            }
        }
    },

    // Update selected services from checkboxes
    updateSelectedServices() {
        const checkboxes = document.querySelectorAll('[name="additional_services[]"]:checked');
        const additionalServices = Array.from(checkboxes).map(cb => cb.value);
        
        // Combine with initially selected services
        const allServices = [...new Set([...this.selectedServices, ...additionalServices])];
        
        if (allServices.length !== this.selectedServices.length) {
            this.selectedServices = allServices;
            this.buildFormStructure();
            this.updateDisplay();
            this.updateDebugPanel();
        }
    },

    // Navigate to previous step
    previousStep() {
        if (this.currentStep > 1) {
            this.saveFormData();
            this.currentStep--;
            this.updateDisplay();
        }
    },

    // Navigate to next step
    nextStep() {
        if (this.validateCurrentStep()) {
            this.saveFormData();
            
            if (this.currentStep < this.totalSteps) {
                this.currentStep++;
                this.updateDisplay();
            }
        }
    },

    // Validate current step
    validateCurrentStep() {
        const currentStepElement = this.getCurrentStepElement();
        if (!currentStepElement) return true;
        
        // Find all required fields in current step that are visible
        const requiredFields = currentStepElement.querySelectorAll('[required]');
        let isValid = true;
        let firstError = null;
        
        requiredFields.forEach(field => {
            // Check if field is in an active service section
            const serviceSection = field.closest('.service-section');
            if (serviceSection && !this.isServiceSelected(serviceSection.dataset.service)) {
                return; // Skip validation for non-selected services
            }
            
            // Clear previous error
            field.classList.remove('error');
            
            // Validate based on field type
            if (field.type === 'checkbox') {
                if (!field.checked) {
                    isValid = false;
                    field.classList.add('error');
                    if (!firstError) firstError = field;
                }
            } else if (field.value.trim() === '') {
                isValid = false;
                field.classList.add('error');
                if (!firstError) firstError = field;
            }
        });
        
        if (!isValid && firstError) {
            firstError.focus();
            alert('Please complete all required fields before proceeding.');
        }
        
        return isValid;
    },

    // Check if a service is selected
    isServiceSelected(serviceCode) {
        if (!serviceCode) return true; // Common sections
        
        // Check if service or its parent is selected
        const service = this.services[serviceCode];
        if (service && service.parentService) {
            return this.selectedServices.includes(service.parentService);
        }
        
        return this.selectedServices.includes(serviceCode);
    },

    // Get current step element
    getCurrentStepElement() {
        const stepIndex = this.currentStep - 1;
        if (stepIndex < 0 || stepIndex >= this.stepOrder.length) return null;
        
        const stepId = this.stepOrder[stepIndex];
        
        if (stepId === 'personal-info') {
            return document.querySelector('[data-step="1"]');
        } else {
            return document.querySelector(`[data-step="${stepId}"]`);
        }
    },

    // Update form display
    updateDisplay() {
        // Hide all steps
        document.querySelectorAll('.form-step').forEach(step => {
            step.classList.remove('active');
        });
        
        // Show current step
        const currentStepElement = this.getCurrentStepElement();
        if (currentStepElement) {
            currentStepElement.classList.add('active');
        }
        
        // Update navigation buttons
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const submitBtn = document.getElementById('submitBtn');
        
        if (prevBtn) {
            prevBtn.style.display = this.currentStep > 1 ? 'block' : 'none';
        }
        
        if (nextBtn && submitBtn) {
            const isLastStep = this.currentStep === this.totalSteps;
            nextBtn.style.display = isLastStep ? 'none' : 'block';
            submitBtn.style.display = isLastStep ? 'block' : 'none';
        }
        
        // Update progress
        this.updateProgress();
        
        // Show/hide service sections
        this.updateServiceSections();
        
        // Update selected services display
        this.updateSelectedServicesDisplay();
        
        // If on review step, generate review content
        if (this.currentStep === this.totalSteps) {
            this.generateReviewContent();
        }
    },

    // Update service sections visibility
    updateServiceSections() {
        // Hide all service sections by default
        document.querySelectorAll('.service-section').forEach(section => {
            section.style.display = 'none';
        });
        
        // Show sections for selected services
        this.selectedServices.forEach(serviceCode => {
            const service = this.services[serviceCode];
            const actualService = service.parentService || serviceCode;
            
            document.querySelectorAll(`[data-service="${actualService}"]`).forEach(section => {
                // Check if this step is in our step order
                const stepNum = parseInt(section.dataset.step);
                if (this.stepOrder.includes(stepNum)) {
                    section.style.display = 'block';
                }
            });
        });
    },

    // Update progress bar and steps
    updateProgress() {
        const progressFill = document.getElementById('progressFill');
        const progressSteps = document.getElementById('progressSteps');
        
        if (progressFill) {
            const percentage = (this.currentStep / this.totalSteps) * 100;
            progressFill.style.width = `${percentage}%`;
        }
        
        if (progressSteps) {
            // Generate step labels
            const stepLabels = this.stepOrder.map((stepId, index) => {
                let label = '';
                
                if (stepId === 'personal-info') {
                    label = 'Personal Info';
                } else if (stepId === 99) {
                    label = 'Review & Submit';
                } else {
                    const stepElement = document.querySelector(`[data-step="${stepId}"]`);
                    if (stepElement) {
                        label = stepElement.dataset.stepName || `Step ${index + 1}`;
                    }
                }
                
                const isActive = index + 1 === this.currentStep;
                const isCompleted = index + 1 < this.currentStep;
                
                return `
                    <div class="progress-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}">
                        ${label}
                    </div>
                `;
            }).join('');
            
            progressSteps.innerHTML = stepLabels;
        }
    },

    // Update selected services display
    updateSelectedServicesDisplay() {
        const display = document.getElementById('selectedServicesDisplay');
        const container = document.getElementById('serviceTagsContainer');
        
        if (display && container && this.selectedServices.length > 0) {
            display.style.display = 'block';
            
            const tags = this.selectedServices.map(code => {
                const service = this.services[code];
                return `<span class="service-tag">${service ? service.name : code}</span>`;
            }).join('');
            
            container.innerHTML = tags;
        } else if (display) {
            display.style.display = 'none';
        }
    },

    // Save form data
    saveFormData() {
        const formElement = document.getElementById('unifiedIntakeForm');
        if (!formElement) return;
        
        const formData = new FormData(formElement);
        
        // Convert FormData to object
        for (let [key, value] of formData.entries()) {
            if (key.endsWith('[]')) {
                // Handle array fields
                const cleanKey = key.slice(0, -2);
                if (!this.formData[cleanKey]) {
                    this.formData[cleanKey] = [];
                }
                if (!this.formData[cleanKey].includes(value)) {
                    this.formData[cleanKey].push(value);
                }
            } else {
                this.formData[key] = value;
            }
        }
        
        // Save to localStorage for recovery
        localStorage.setItem('unifiedFormData', JSON.stringify(this.formData));
        localStorage.setItem('unifiedFormServices', JSON.stringify(this.selectedServices));
    },

    // Generate review content
    generateReviewContent() {
        const reviewDiv = document.getElementById('reviewContent');
        if (!reviewDiv) return;
        
        let html = '<h3>Please review your information:</h3>';
        
        // Personal Information
        html += '<div class="review-section"><h4>Personal Information</h4><ul>';
        const personalFields = ['first_name', 'last_name', 'email', 'mobile_phone', 'preferred_location'];
        personalFields.forEach(field => {
            if (this.formData[field]) {
                const label = field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                html += `<li><strong>${label}:</strong> ${this.formData[field]}</li>`;
            }
        });
        html += '</ul></div>';
        
        // Selected Services
        html += '<div class="review-section"><h4>Selected Services</h4><ul>';
        this.selectedServices.forEach(code => {
            const service = this.services[code];
            if (service) {
                html += `<li>${service.name}</li>`;
            }
        });
        html += '</ul></div>';
        
        reviewDiv.innerHTML = html;
    },

    // Submit form
    async submitForm() {
        if (!this.validateCurrentStep()) {
            return;
        }
        
        this.saveFormData();
        
        // Show loading state
        const submitBtn = document.getElementById('submitBtn');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Submitting...';
        }
        
        try {
            // Submit for each selected service
            const submissions = [];
            
            for (const serviceCode of this.selectedServices) {
                const service = this.services[serviceCode];
                if (service) {
                    const submission = await this.submitServiceForm(serviceCode, service);
                    submissions.push(submission);
                }
            }
            
            // All submissions complete
            alert(`Thank you! Your intake form${this.selectedServices.length > 1 ? 's have' : ' has'} been submitted successfully.`);
            
            // Clear saved data
            localStorage.removeItem('unifiedFormData');
            localStorage.removeItem('unifiedFormServices');
            
            // Redirect or show success message
            window.location.href = '/thank-you.html';
            
        } catch (error) {
            console.error('Form submission error:', error);
            alert('There was an error submitting your form. Please try again.');
            
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Form';
            }
        }
    },

    // Submit individual service form
    async submitServiceForm(serviceCode, service) {
        // Prepare form data for this specific service
        const formData = {
            ...this.formData,
            form_type: service.formType,
            selected_services: this.selectedServices.join(','),
            service_submitted: serviceCode
        };
        
        // In production, this would submit to:
        // /.netlify/functions/patient-forms-handler
        
        console.log(`Submitting ${service.name} form:`, formData);
        
        // Simulate API call
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({ success: true, serviceCode });
            }, 500);
        });
    },

    // Update debug panel
    updateDebugPanel() {
        document.getElementById('debugStep').textContent = this.currentStep;
        document.getElementById('debugServices').textContent = this.selectedServices.join(', ') || 'None';
        document.getElementById('debugTotalSteps').textContent = this.totalSteps;
        
        const params = new URLSearchParams(window.location.search);
        document.getElementById('debugParams').textContent = params.toString() || 'None';
    }
};

// Global function for toggle
window.toggleAdditionalServices = function(radio) {
    UnifiedFormManager.toggleAdditionalServices(radio);
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    UnifiedFormManager.init();
});