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
    stepCategories: {},
    totalCategories: 4,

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
        
        // Update hidden form fields
        const selectedServicesField = document.getElementById('selected_services');
        if (selectedServicesField) {
            selectedServicesField.value = this.selectedServices.join(',');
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
        
        // Add common consent step and review step at the end
        this.stepOrder.push(98); // Legal & Financial
        this.stepOrder.push(99); // Review
        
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
            // Generate step labels with icons to match individual forms
            const stepLabels = this.stepOrder.map((stepId, index) => {
                let label = '';
                let icon = '';
                
                if (stepId === 'personal-info' || stepId === 1) {
                    label = 'Personal Info';
                    icon = '<i class="fas fa-user"></i>';
                } else if (stepId === 99) {
                    label = 'Review';
                    icon = '<i class="fas fa-check-circle"></i>';
                } else {
                    const stepElement = document.querySelector(`[data-step="${stepId}"]`);
                    if (stepElement) {
                        label = stepElement.dataset.stepName || `Step ${index + 1}`;
                        
                        // Add icons based on step type and service
                        const service = stepElement.dataset.service;
                        if (service === 'chiropractic') {
                            switch(stepId) {
                                case 2:
                                    icon = '<i class="fas fa-notes-medical"></i>';
                                    break;
                                case 3:
                                    icon = '<i class="fas fa-heartbeat"></i>';
                                    break;
                                case 4:
                                    icon = '<i class="fas fa-shield-alt"></i>';
                                    break;
                                case 5:
                                    icon = '<i class="fas fa-briefcase-medical"></i>';
                                    break;
                                case 6:
                                    icon = '<i class="fas fa-file-contract"></i>';
                                    break;
                                default:
                                    icon = '<i class="fas fa-clipboard"></i>';
                            }
                        } else if (service === 'massage') {
                            switch(stepId) {
                                case 11:
                                    icon = '<i class="fas fa-heart"></i>';
                                    break;
                                case 12:
                                    icon = '<i class="fas fa-notes-medical"></i>';
                                    break;
                                case 13:
                                    icon = '<i class="fas fa-hand-paper"></i>';
                                    break;
                                case 14:
                                    icon = '<i class="fas fa-file-signature"></i>';
                                    break;
                                default:
                                    icon = '<i class="fas fa-clipboard"></i>';
                            }
                        } else {
                            // Default icons for other services
                            icon = '<i class="fas fa-clipboard"></i>';
                        }
                    }
                }
                
                const isActive = index + 1 === this.currentStep;
                const isCompleted = index + 1 < this.currentStep;
                
                return `
                    <div class="progress-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}" data-step-index="${index + 1}">
                        ${icon} ${label}
                    </div>
                `;
            }).join('');
            
            progressSteps.innerHTML = stepLabels;
            
            // Add click handlers for tab navigation
            progressSteps.querySelectorAll('.progress-step').forEach((step, index) => {
                step.style.cursor = 'pointer';
                step.addEventListener('click', () => {
                    const targetStep = index + 1;
                    // Allow navigation to any step (completed or next)
                    if (targetStep !== this.currentStep) {
                        this.goToStep(targetStep);
                    }
                });
            });
        }
    },
    
    // Go to specific step
    goToStep(stepIndex) {
        if (stepIndex >= 1 && stepIndex <= this.totalSteps && stepIndex !== this.currentStep) {
            // Save current step data before navigation
            this.saveFormData();
            
            // Update current step
            this.currentStep = stepIndex;
            this.updateDisplay();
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
        
        let html = '<h3>Please review all your information:</h3>';
        
        // Personal Information Section
        html += '<div class="review-section" style="margin-bottom: 30px; padding: 20px; background: #f8f9fa; border-radius: 8px;">';
        html += '<h4 style="color: #3e5b3d; margin-bottom: 15px;">Personal Information</h4>';
        html += '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 10px;">';
        
        // All personal fields
        const personalFieldsMap = {
            'date': 'Date',
            'referral_source': 'How did you hear about us',
            'referred_by': 'Referred By',
            'first_name': 'First Name',
            'last_name': 'Last Name',
            'date_of_birth': 'Date of Birth',
            'sex': 'Sex',
            'mobile_phone': 'Mobile Phone',
            'email': 'Email',
            'address_1': 'Address 1',
            'address_2': 'Address 2',
            'city': 'City',
            'state': 'State',
            'zip_code': 'Zip Code',
            'emergency_contact_name': 'Emergency Contact Name',
            'emergency_contact_phone': 'Emergency Contact Phone',
            'preferred_location': 'Preferred Clinic Location',
            'first_visit': 'First Visit'
        };
        
        Object.entries(personalFieldsMap).forEach(([field, label]) => {
            if (this.formData[field]) {
                html += `<div><strong>${label}:</strong> ${this.formData[field]}</div>`;
            }
        });
        html += '</div></div>';
        
        // Selected Services
        html += '<div class="review-section" style="margin-bottom: 30px; padding: 20px; background: #e8f5e9; border-radius: 8px;">';
        html += '<h4 style="color: #3e5b3d; margin-bottom: 15px;">Selected Services</h4>';
        html += '<ul style="list-style-type: none; padding: 0;">';
        this.selectedServices.forEach(code => {
            const service = this.services[code];
            if (service) {
                html += `<li style="padding: 5px 0;"><i class="fas fa-check" style="color: #4caf50; margin-right: 10px;"></i>${service.name}</li>`;
            }
        });
        html += '</ul></div>';
        
        // Service-specific information for each selected service
        this.selectedServices.forEach(serviceCode => {
            const service = this.services[serviceCode];
            if (service) {
                html += `<div class="review-section" style="margin-bottom: 30px; padding: 20px; background: #f8f9fa; border-radius: 8px;">`;
                html += `<h4 style="color: #3e5b3d; margin-bottom: 15px;">${service.name} Information</h4>`;
                html += '<div style="display: grid; gap: 10px;">';
                
                // Get all fields related to this service
                const serviceFields = this.getServiceFields(serviceCode);
                serviceFields.forEach(({ field, label }) => {
                    if (this.formData[field]) {
                        const value = Array.isArray(this.formData[field]) ? this.formData[field].join(', ') : this.formData[field];
                        html += `<div><strong>${label}:</strong> ${value}</div>`;
                    }
                });
                
                html += '</div></div>';
            }
        });
        
        // Consent and Signature Information
        html += '<div class="review-section" style="margin-bottom: 30px; padding: 20px; background: #fff3cd; border-radius: 8px;">';
        html += '<h4 style="color: #856404; margin-bottom: 15px;">Consents and Signatures</h4>';
        html += '<div style="display: grid; gap: 10px;">';
        
        // Check for various consent fields
        const consentFields = {
            'treatment_consent_agree': 'Treatment Consent Agreement',
            'legal_financial_agree': 'Legal & Financial Agreement',
            'legal_consent': 'Legal Consent',
            'hipaa_consent': 'HIPAA Consent',
            'signature': 'Signature',
            'chiro_treatment_consent_signature': 'Chiropractic Treatment Consent Signature',
            'chiro_legal_financial_signature': 'Chiropractic Legal & Financial Signature',
            'chiro_consent_date': 'Consent Date',
            'minor_name': 'Minor\'s Name (if applicable)',
            'last_menstrual_period': 'Last Menstrual Period'
        };
        
        Object.entries(consentFields).forEach(([field, label]) => {
            if (this.formData[field]) {
                const value = field.includes('_agree') || field.includes('consent') && this.formData[field] === 'on' ? 'Agreed' : this.formData[field];
                html += `<div><strong>${label}:</strong> ${value}</div>`;
            }
        });
        
        html += '</div></div>';
        
        reviewDiv.innerHTML = html;
    },
    
    // Get service-specific fields
    getServiceFields(serviceCode) {
        const fields = [];
        
        switch(serviceCode) {
            case 'chiropractic':
                fields.push(
                    { field: 'primary_complaint', label: 'Primary Complaint' },
                    { field: 'pain_level', label: 'Pain Level' },
                    { field: 'symptom_duration', label: 'Symptom Duration' },
                    { field: 'pain_areas', label: 'Areas of Pain' },
                    { field: 'previous_treatment', label: 'Previous Treatment' },
                    { field: 'primary_physician', label: 'Primary Physician' },
                    { field: 'pregnant', label: 'Pregnant' },
                    { field: 'current_medications', label: 'Current Medications' },
                    { field: 'blood_thinners', label: 'Taking Blood Thinners' },
                    { field: 'allergies', label: 'Allergies' },
                    { field: 'conditions', label: 'Medical Conditions' },
                    { field: 'previous_surgeries', label: 'Previous Surgeries' },
                    { field: 'family_history', label: 'Family History' },
                    { field: 'insurance_type', label: 'Insurance Type' },
                    { field: 'insured_first_name', label: 'Insured First Name' },
                    { field: 'insured_last_name', label: 'Insured Last Name' },
                    { field: 'insured_relationship', label: 'Relationship to Patient' },
                    // Additional chiropractic fields
                    { field: 'chiropractic.areas_of_focus', label: 'Areas of Focus' },
                    { field: 'chiropractic.symptoms', label: 'Symptoms' },
                    { field: 'chiropractic.symptoms_cause', label: 'Symptoms Cause' },
                    { field: 'chiropractic.pain_description', label: 'Pain Description' },
                    { field: 'chiropractic.occupation', label: 'Occupation' },
                    { field: 'chiropractic.company', label: 'Company' },
                    { field: 'chiropractic.work_schedule', label: 'Work Schedule' },
                    { field: 'chiropractic.injury_details', label: 'Injury Details' },
                    { field: 'chiropractic.general_symptoms', label: 'General Symptoms' },
                    { field: 'chiropractic.muscle_joint_symptoms', label: 'Muscle/Joint Symptoms' },
                    { field: 'chiropractic.cardiovascular_symptoms', label: 'Cardiovascular Symptoms' },
                    { field: 'chiropractic.gastro_intestinal_symptoms', label: 'Gastrointestinal Symptoms' },
                    { field: 'chiropractic.respiratory_symptoms', label: 'Respiratory Symptoms' }
                );
                break;
                
            case 'massage':
                fields.push(
                    { field: 'massage_reason', label: 'Reason for Visit' },
                    { field: 'massage_pain_areas', label: 'Pain Areas' },
                    { field: 'massage_pain_level', label: 'Pain Level' },
                    { field: 'massage_conditions', label: 'Health Conditions' },
                    { field: 'massage_pregnant', label: 'Pregnant' },
                    { field: 'pregnancy_weeks', label: 'Pregnancy Weeks' },
                    { field: 'massage_before', label: 'Had Massage Before' },
                    { field: 'massage_types', label: 'Massage Types Interested In' },
                    { field: 'pressure_preference', label: 'Pressure Preference' },
                    { field: 'focus_areas', label: 'Areas to Focus On' },
                    { field: 'avoid_areas', label: 'Areas to Avoid' },
                    // Additional massage fields
                    { field: 'massage.previous_massage', label: 'Previous Massage Experience' },
                    { field: 'massage.massage_timeframe', label: 'Last Massage Timeframe' },
                    { field: 'massage.massage_expectation', label: 'Expectations from Massage' },
                    { field: 'massage.pressure_preference', label: 'Pressure Preference' }
                );
                break;
                
            case 'colon-therapy':
                fields.push(
                    { field: 'colon_reason', label: 'Reason for Colon Therapy' },
                    { field: 'digestive_symptoms', label: 'Digestive Symptoms' },
                    { field: 'bowel_frequency', label: 'Bowel Movement Frequency' },
                    { field: 'laxative_use', label: 'Laxative Use' },
                    { field: 'colon_medications', label: 'Current Medications' },
                    { field: 'abdominal_surgeries', label: 'Abdominal Surgeries' },
                    { field: 'colon_pregnant', label: 'Pregnant' },
                    { field: 'last_colonoscopy', label: 'Last Colonoscopy' },
                    { field: 'colon_conditions', label: 'Contraindications' },
                    { field: 'other_conditions', label: 'Other Conditions' }
                );
                break;
                
            case 'iv-therapy':
            case 'nad-iv':
            case 'vitamin-injection':
            case 'peptide':
                fields.push(
                    { field: 'iv_conditions', label: 'Medical Conditions' },
                    { field: 'iv_medications', label: 'Current Medications' },
                    { field: 'iv_allergies', label: 'Allergies' },
                    { field: 'iv_pregnant_breastfeeding', label: 'Pregnant/Breastfeeding' },
                    { field: 'prior_iv', label: 'Prior IV/Injection Therapy' },
                    { field: 'iv_reactions', label: 'Adverse Reactions' },
                    { field: 'iv_conditions_list', label: 'Specific Conditions' },
                    { field: 'therapy_type', label: 'Therapy Type' },
                    { field: 'health_goals', label: 'Health Goals' },
                    { field: 'recent_labs', label: 'Recent Lab Work' },
                    { field: 'lab_date', label: 'Lab Date' },
                    { field: 'current_symptoms', label: 'Current Symptoms' },
                    { field: 'water_intake', label: 'Daily Water Intake' },
                    { field: 'alcohol_consumption', label: 'Alcohol Consumption' }
                );
                break;
                
            case 'cupping':
                fields.push(
                    { field: 'cupping_reason', label: 'Reason for Cupping' },
                    { field: 'pain_tension_areas', label: 'Pain/Tension Areas' },
                    { field: 'condition_duration', label: 'Condition Duration' },
                    { field: 'cupping_pain_level', label: 'Pain Level' },
                    { field: 'cupping_medications', label: 'Current Medications' },
                    { field: 'cupping_blood_thinners', label: 'Taking Blood Thinners' },
                    { field: 'cupping_pregnant', label: 'Pregnant' },
                    { field: 'cupping_conditions', label: 'Medical Conditions' },
                    { field: 'sensitive_skin', label: 'Sensitive Skin' },
                    { field: 'bruise_easily', label: 'Bruise Easily' },
                    { field: 'skin_conditions', label: 'Skin Conditions' },
                    { field: 'avoid_areas_cupping', label: 'Areas to Avoid' },
                    { field: 'oil_lotion_allergies', label: 'Oil/Lotion Allergies' }
                );
                break;
                
            case 'dry-needling':
                fields.push(
                    { field: 'dry_needling_reason', label: 'Reason for Dry Needling' },
                    { field: 'trigger_point_areas', label: 'Trigger Point Areas' },
                    { field: 'dry_needling_duration', label: 'Condition Duration' },
                    { field: 'dry_needling_pain_level', label: 'Pain Level' },
                    { field: 'previous_treatments', label: 'Previous Treatments' },
                    { field: 'dry_needling_medications', label: 'Current Medications' },
                    { field: 'dry_needling_blood_thinners', label: 'Taking Blood Thinners' },
                    { field: 'dry_needling_pregnant', label: 'Pregnant' },
                    { field: 'dry_needling_conditions', label: 'Medical Conditions' },
                    { field: 'pain_description', label: 'Pain Description' },
                    { field: 'pain_worse', label: 'What Makes Pain Worse' },
                    { field: 'pain_relief', label: 'What Provides Relief' },
                    { field: 'movement_restrictions', label: 'Movement Restrictions' },
                    { field: 'had_dry_needling', label: 'Had Dry Needling Before' },
                    { field: 'needle_concerns', label: 'Needle Concerns' }
                );
                break;
                
            case 'blood-urine':
                fields.push(
                    { field: 'testing_reason', label: 'Reason for Testing' },
                    { field: 'fasting_status', label: 'Fasting Status' },
                    { field: 'last_meal_time', label: 'Last Meal Time' },
                    { field: 'physician_tests', label: 'Tests Requested' },
                    { field: 'ordering_physician', label: 'Ordering Physician' },
                    { field: 'physician_phone', label: 'Physician Phone' },
                    { field: 'testing_types', label: 'Type of Testing' },
                    { field: 'lab_medications', label: 'Current Medications' },
                    { field: 'lab_allergies', label: 'Allergies' },
                    { field: 'lab_pregnant', label: 'Pregnant' },
                    { field: 'bleeding_disorders', label: 'Bleeding Disorders' },
                    { field: 'lab_conditions', label: 'Relevant Conditions' },
                    { field: 'lab_additional_info', label: 'Additional Information' }
                );
                break;
        }
        
        return fields;
    },

    // Submit form
    async submitForm() {
        if (!this.validateCurrentStep()) {
            return;
        }
        
        this.saveFormData();
        
        // Show loading state
        const submitBtn = document.getElementById('submitBtn');
        let submissionStatus = null;
        
        // Create submission status overlay
        const createStatusOverlay = () => {
            const overlay = document.createElement('div');
            overlay.id = 'submissionOverlay';
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.8);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 9999;
            `;
            
            const statusBox = document.createElement('div');
            statusBox.style.cssText = `
                background: white;
                padding: 40px;
                border-radius: 10px;
                text-align: center;
                max-width: 400px;
                width: 90%;
            `;
            
            statusBox.innerHTML = `
                <div style="font-size: 48px; color: #1a472a; margin-bottom: 20px;">
                    <i class="fas fa-spinner fa-spin"></i>
                </div>
                <h2 style="color: #1a472a; margin-bottom: 10px;">Submitting Your Form</h2>
                <p style="color: #666; margin-bottom: 20px;">Please wait while we process your information...</p>
                <div id="submissionProgress" style="background: #e0e0e0; height: 6px; border-radius: 3px; overflow: hidden;">
                    <div style="background: #1a472a; height: 100%; width: 0%; transition: width 0.5s ease;">
                    </div>
                </div>
                <p id="submissionStatus" style="color: #666; margin-top: 10px; font-size: 14px;">Preparing submission...</p>
            `;
            
            overlay.appendChild(statusBox);
            document.body.appendChild(overlay);
            
            return {
                overlay,
                progressBar: statusBox.querySelector('#submissionProgress > div'),
                statusText: statusBox.querySelector('#submissionStatus')
            };
        };
        
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Submitting...';
            submissionStatus = createStatusOverlay();
        }
        
        try {
            // Submit ONE unified form with all selected services
            console.log('Submitting unified form with services:', this.selectedServices);
            
            // Update status
            if (submissionStatus) {
                submissionStatus.progressBar.style.width = '20%';
                submissionStatus.statusText.textContent = 'Collecting form data...';
            }
            
            // Small delay to show progress
            await new Promise(resolve => setTimeout(resolve, 500));
            
            if (submissionStatus) {
                submissionStatus.progressBar.style.width = '50%';
                submissionStatus.statusText.textContent = 'Sending to server...';
            }
            
            const unifiedSubmission = await this.submitUnifiedForm();
            
            if (submissionStatus) {
                submissionStatus.progressBar.style.width = '100%';
                submissionStatus.statusText.textContent = 'Submission complete!';
            }
            
            // Small delay to show completion
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Remove overlay
            if (submissionStatus && submissionStatus.overlay) {
                submissionStatus.overlay.remove();
            }
            
            // Submission complete
            alert(`Thank you! Your unified intake form has been submitted successfully for: ${this.selectedServices.map(s => this.services[s]?.name || s).join(', ')}.`);
            
            // Clear saved data
            localStorage.removeItem('unifiedFormData');
            localStorage.removeItem('unifiedFormServices');
            
            // Redirect to thank you page
            window.location.href = '/forms/thank-you.html';
            
        } catch (error) {
            console.error('Form submission error:', error);
            
            // Remove overlay on error
            if (submissionStatus && submissionStatus.overlay) {
                submissionStatus.overlay.remove();
            }
            
            let errorMessage = 'There was an error submitting your form. ';
            if (error.name === 'AbortError') {
                errorMessage += 'The submission timed out. Please check your internet connection and try again.';
            } else if (error.message.includes('NetworkError') || error.message.includes('fetch')) {
                errorMessage += 'Network error. Please check your internet connection and try again.';
            } else {
                errorMessage += 'Please try again. If the problem persists, contact support.';
            }
            
            alert(errorMessage);
            
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Form';
            }
        }
    },

    // Submit individual service form
    async submitServiceForm(serviceCode, service) {
        // Prepare form data for this specific service
        const formDataObj = {
            ...this.formData,
            form_type: service.formType,
            selected_services: this.selectedServices.join(','),
            service_submitted: serviceCode,
            submission_timestamp: new Date().toISOString()
        };
        
        // Create FormData object for submission
        const formData = new FormData();
        Object.keys(formDataObj).forEach(key => {
            if (Array.isArray(formDataObj[key])) {
                formDataObj[key].forEach(value => {
                    formData.append(key, value);
                });
            } else if (formDataObj[key] !== undefined && formDataObj[key] !== null) {
                formData.append(key, formDataObj[key]);
            }
        });
        
        // Submit to Netlify function
        try {
            const response = await fetch('/.netlify/functions/patient-forms-handler', {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`Submission failed: ${response.statusText}`);
            }
            
            const result = await response.json();
            console.log(`${service.name} form submitted successfully:`, result);
            
            return { success: true, serviceCode, result };
            
        } catch (error) {
            console.error(`Error submitting ${service.name} form:`, error);
            throw error;
        }
    },

    // Collect all form data
    collectAllFormData() {
        const formElement = document.getElementById('unifiedIntakeForm');
        if (!formElement) {
            console.error('Form not found');
            return {};
        }
        
        // Start with saved form data
        const collectedData = { ...this.formData };
        
        // Get all form inputs, selects, and textareas
        const elements = formElement.querySelectorAll('input, select, textarea');
        
        elements.forEach(element => {
            const name = element.name;
            if (!name) return;
            
            // Handle different input types
            if (element.type === 'checkbox') {
                if (name.endsWith('[]')) {
                    // Handle checkbox arrays
                    const cleanName = name.slice(0, -2);
                    if (!collectedData[cleanName]) {
                        collectedData[cleanName] = [];
                    }
                    if (element.checked) {
                        collectedData[cleanName].push(element.value);
                    }
                } else {
                    // Single checkbox
                    collectedData[name] = element.checked;
                }
            } else if (element.type === 'radio') {
                // Only add radio button value if it's checked
                if (element.checked) {
                    collectedData[name] = element.value;
                }
            } else if (element.type === 'file') {
                // Skip file inputs for now
                return;
            } else {
                // For all other inputs (text, email, tel, number, select, textarea, etc.)
                // Always capture the value, even if empty
                collectedData[name] = element.value || '';
            }
        });
        
        // Ensure all radio button groups have a value
        const radioGroups = new Set();
        formElement.querySelectorAll('input[type="radio"]').forEach(radio => {
            if (radio.name) radioGroups.add(radio.name);
        });
        
        radioGroups.forEach(groupName => {
            if (!collectedData.hasOwnProperty(groupName)) {
                collectedData[groupName] = '';
            }
        });
        
        // Add metadata
        collectedData._meta = {
            createdAt: new Date().toISOString(),
            formVersion: '2.0',
            userAgent: navigator.userAgent,
            isMobile: /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
        };
        
        // Add form date if not present
        if (!collectedData.form_date) {
            collectedData.form_date = new Date().toISOString().split('T')[0];
        }
        
        // Add submission timestamp
        collectedData.submission_timestamp = new Date().toISOString();
        
        console.log('Form data collected:', Object.keys(collectedData).length + ' fields');
        
        return collectedData;
    },

    // Submit unified form (single submission for all services)
    async submitUnifiedForm() {
        console.log('Preparing unified form submission...');
        
        const formData = this.collectAllFormData();
        
        // Add unified form metadata
        formData.form_type = 'unified-intake';
        formData.selectedServices = this.selectedServices;
        formData.submission_type = 'unified';
        formData.selected_services = this.selectedServices.join(',');
        
        // Get service-specific fields for each selected service
        for (const serviceCode of this.selectedServices) {
            const serviceFields = this.getServiceSpecificFields(serviceCode, formData);
            
            // Add service-prefixed fields
            Object.entries(serviceFields).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    formData[`${serviceCode}.${key}`] = value;
                }
            });
        }
        
        console.log('Unified form data being submitted:', formData);
        
        // Submit to unified handler with timeout and retry
        const submitWithRetry = async (attemptNumber = 1) => {
            const maxAttempts = 3;
            const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
            const timeoutMs = isMobile ? 45000 : 30000; // Longer timeout for mobile
            
            try {
                // Check network connectivity first
                if (!navigator.onLine) {
                    throw new Error('No internet connection. Please check your network and try again.');
                }
                
                // Create an AbortController for timeout
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
                
                console.log(`Submission attempt ${attemptNumber}/${maxAttempts}...`);
                
                // Compress form data if it's too large
                const formDataString = JSON.stringify(formData);
                console.log(`Form data size: ${formDataString.length} bytes`);
                
                const response = await fetch('/.netlify/functions/patient-forms-handler', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: formDataString,
                    signal: controller.signal
                });
                
                clearTimeout(timeoutId);
                
                if (!response.ok) {
                    throw new Error(`Unified form submission failed: ${response.statusText}`);
                }
                
                const result = await response.json();
                console.log('Unified form submitted successfully:', result);
                
                return { success: true, result };
                
            } catch (error) {
                if (error.name === 'AbortError') {
                    console.error(`Submission attempt ${attemptNumber} timed out after ${timeoutMs}ms`);
                } else {
                    console.error(`Submission attempt ${attemptNumber} failed:`, error);
                }
                
                if (attemptNumber < maxAttempts) {
                    console.log(`Retrying submission in 2 seconds...`);
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    return submitWithRetry(attemptNumber + 1);
                }
                
                throw error;
            }
        };
        
        return await submitWithRetry();
    },

    // Get service-specific fields for a service
    getServiceSpecificFields(serviceCode, allFormData) {
        const serviceFields = {};
        
        // Define which fields belong to each service
        const serviceFieldMappings = {
            'chiropractic': [
                'occupation', 'primary_complaint', 'pain_level', 'injury_type', 
                'injury_details', 'previous_treatment', 'areas_of_focus'
            ],
            'massage': [
                'pressure_preference', 'areas_avoid', 'massage_experience', 
                'preferred_pressure', 'music_preference', 'aromatherapy'
            ],
            'cupping': [
                'understand_marks', 'cupping_experience', 'areas_focus'
            ],
            'bloodUrine': [
                'testing_reason', 'fasting_status', 'requested_tests', 
                'physician_name', 'test_types', 'last_meal_time'
            ],
            'ivTherapy': [
                'therapy_goals', 'wellness_goals', 'iv_experience',
                'health_objectives', 'treatment_goals'
            ],
            'peptide': [
                'peptide_goals', 'therapy_objectives', 'wellness_objectives',
                'treatment_experience', 'health_goals'
            ],
            'colonHydrotherapy': [
                'bowel_frequency', 'laxative_use', 'last_colonoscopy',
                'contraindications', 'digestive_issues'
            ],
            'dryNeedling': [
                'trigger_points', 'understand_procedure', 'needle_experience',
                'pain_areas', 'treatment_areas'
            ]
        };
        
        const fieldsForService = serviceFieldMappings[serviceCode] || [];
        
        // Extract relevant fields from form data
        fieldsForService.forEach(fieldName => {
            if (allFormData[fieldName] !== undefined) {
                serviceFields[fieldName] = allFormData[fieldName];
            }
        });
        
        return serviceFields;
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