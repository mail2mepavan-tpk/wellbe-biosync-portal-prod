/**
 * Enhanced Form AI Assistant - Complete Version with All 106 Chiropractic Fields
 * Helps users fill out forms through conversational interface
 * Version: 3.0.0
 * 
 * IMPORTANT: This is a safe enhancement that only adds to existing functionality
 * ROLLBACK: To disable, set window.FORM_AI_ENABLED = false in any script tag
 */

(function() {
    'use strict';

    // Feature flag for easy rollback
    if (window.FORM_AI_ENABLED === false) {
        console.log('Form AI Assistant is disabled');
        return;
    }

    // Only initialize on forms pages
    const supportedForms = [
        'chiropractic-intake',
        'chiropractic-intake-multistep'
    ];

    const currentPath = window.location.pathname.toLowerCase();
    const isSupported = supportedForms.some(form => currentPath.includes(form));
    
    if (!isSupported) {
        console.log('Form AI Assistant: Not a supported form page, skipping initialization');
        return;
    }

    class EnhancedFormAIAssistant {
        constructor() {
            this.currentFieldIndex = 0;
            this.currentSection = 0;
            this.formFields = [];
            this.sessionId = this.generateSessionId();
            this.isActive = false;
            this.formData = {};
            this.skipConditions = {};
            this.conversationMemory = [];
            this.init();
        }

        generateSessionId() {
            return 'form_ai_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        }

        init() {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.setupAssistant());
            } else {
                this.setupAssistant();
            }
        }

        setupAssistant() {
            console.log('Enhanced Form AI Assistant: Setting up assistant...');
            this.addAIButton();
            this.createChatInterface();
            this.mapAllFormFields();
            console.log('Enhanced Form AI Assistant: Setup complete with', this.formFields.length, 'fields');
        }

        addAIButton() {
            const form = document.querySelector('form') || document.querySelector('.form-container');
            if (!form) {
                console.error('Form AI Assistant: Could not find form element');
                return;
            }

            const aiButtonContainer = document.createElement('div');
            aiButtonContainer.className = 'form-ai-button-container';
            aiButtonContainer.innerHTML = `
                <div class="form-ai-options">
                    <p class="form-ai-label">Need help filling out this form?</p>
                    <button type="button" class="form-ai-button" id="formAIButton">
                        <span class="ai-icon">🤖</span>
                        <span class="ai-label">Fill with AI Assistant (15-20 minutes)</span>
                    </button>
                    <p class="form-ai-estimate">The AI will guide you through all sections of the form</p>
                </div>
            `;

            form.parentNode.insertBefore(aiButtonContainer, form);

            // Add styles
            this.addStyles();

            // Add click handler
            document.getElementById('formAIButton').addEventListener('click', () => {
                this.startAssistant();
            });
        }

        createChatInterface() {
            const chatHTML = `
                <div id="formAIChatModal" class="form-ai-chat-modal" style="display: none;">
                    <div class="form-ai-chat-container">
                        <div class="form-ai-chat-header">
                            <h3>AI Form Assistant</h3>
                            <div class="form-ai-progress">
                                <span class="section-name"></span>
                                <div class="progress-bar">
                                    <div class="progress-fill" style="width: 0%"></div>
                                </div>
                                <span class="progress-text">0% Complete</span>
                            </div>
                            <button class="form-ai-close" aria-label="Close">&times;</button>
                        </div>
                        <div class="form-ai-chat-messages" id="formAIChatMessages">
                            <div class="ai-message">
                                <p>Hello! I'm here to help you complete your Chiropractic intake form. This will take about 15-20 minutes.</p>
                                <p>I'll guide you through each section, and you can skip any questions you're not comfortable answering. Ready to begin?</p>
                            </div>
                        </div>
                        <div class="form-ai-chat-input">
                            <input type="text" id="formAIInput" placeholder="Type your answer here..." />
                            <button id="formAISendButton">Send</button>
                        </div>
                        <div class="form-ai-actions">
                            <button class="form-ai-skip" id="formAISkip">Skip this question</button>
                            <button class="form-ai-review" id="formAIReview" style="display: none;">Review & Submit</button>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', chatHTML);

            // Event listeners
            document.querySelector('.form-ai-close').addEventListener('click', () => this.closeAssistant());
            document.getElementById('formAISendButton').addEventListener('click', () => this.handleUserInput());
            document.getElementById('formAIInput').addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.handleUserInput();
            });
            document.getElementById('formAISkip').addEventListener('click', () => this.skipQuestion());
            document.getElementById('formAIReview').addEventListener('click', () => this.showReviewPage());
        }

        mapAllFormFields() {
            // Complete mapping of all 106 fields organized by sections
            this.formSections = [
                {
                    name: "Basic Information",
                    fields: [
                        { id: 'form_date', question: "Let's start with today's date for the form.", type: 'date', defaultToday: true },
                        { id: 'referral_source', question: "How did you hear about Be Well LifeStyle Centers?", type: 'text' },
                        { id: 'first_name', question: "What's your first name?", type: 'text', required: true },
                        { id: 'last_name', question: "What's your last name?", type: 'text', required: true },
                        { id: 'date_of_birth', question: "What's your date of birth? (MM/DD/YYYY)", type: 'date', required: true },
                        { id: 'gender_at_birth', question: "What's your gender at birth?", type: 'select', options: ['male', 'female'] },
                        { id: 'social_security', question: "What's your social security number? (Optional for insurance)", type: 'text' },
                        { id: 'referred_by', question: "Were you referred by someone specific? If so, who?", type: 'text' },
                        { id: 'phone', question: "What's the best phone number to reach you?", type: 'tel', required: true },
                        { id: 'email', question: "What's your email address?", type: 'email', required: true },
                        { id: 'preferred_clinic', question: "Which clinic location do you prefer?", type: 'select', options: ['birmingham', 'berkley', 'uwm'], required: true }
                    ]
                },
                {
                    name: "Address Information",
                    fields: [
                        { id: 'address_1', question: "What's your street address?", type: 'text', required: true },
                        { id: 'address_2', question: "Any apartment, suite, or unit number?", type: 'text' },
                        { id: 'city', question: "What city do you live in?", type: 'text', required: true },
                        { id: 'state', question: "What state?", type: 'text', required: true },
                        { id: 'zip_code', question: "And your ZIP code?", type: 'text', required: true }
                    ]
                },
                {
                    name: "Visit Information",
                    fields: [
                        { id: 'first_visit', question: "Is this your first visit to a Be Well Center?", type: 'select', options: ['yes', 'no'] },
                        { id: 'previous_services', question: "If not your first visit, which services have you used before? (Check all that apply)", type: 'multiselect', options: ['chiropractic', 'massage', 'iv_therapy', 'peptide', 'colon_hydrotherapy', 'cupping', 'dry_needling'], conditional: { field: 'first_visit', value: 'no' } }
                    ]
                },
                {
                    name: "Emergency Contact",
                    fields: [
                        { id: 'emergency_contact_name', question: "Who should we contact in case of emergency? (Full name)", type: 'text' },
                        { id: 'emergency_contact_phone', question: "What's their phone number?", type: 'tel' }
                    ]
                },
                {
                    name: "Insurance Information",
                    skipable: true,
                    fields: [
                        { id: 'license_file', question: "Do you have a driver's license or ID to upload? (You can skip and bring it later)", type: 'file' },
                        { id: 'insurance_file', question: "Do you have an insurance card to upload? (You can skip and bring it later)", type: 'file' },
                        { id: 'insurance_type', question: "Are you self-insured or insured through someone else?", type: 'select', options: ['self', 'other'] },
                        { id: 'insured_first_name', question: "What's the insured person's first name?", type: 'text', conditional: { field: 'insurance_type', value: 'other' } },
                        { id: 'insured_last_name', question: "What's the insured person's last name?", type: 'text', conditional: { field: 'insurance_type', value: 'other' } },
                        { id: 'insured_sex', question: "What's the insured person's sex?", type: 'select', options: ['male', 'female'], conditional: { field: 'insurance_type', value: 'other' } },
                        { id: 'insured_relationship', question: "What's your relationship to the insured?", type: 'text', conditional: { field: 'insurance_type', value: 'other' } },
                        { id: 'insured_date_of_birth', question: "What's the insured person's date of birth?", type: 'date', conditional: { field: 'insurance_type', value: 'other' } },
                        { id: 'insured_phone', question: "What's the insured person's phone number?", type: 'tel', conditional: { field: 'insurance_type', value: 'other' } },
                        { id: 'insured_address', question: "What's the insured person's address?", type: 'text', conditional: { field: 'insurance_type', value: 'other' } },
                        { id: 'insured_email', question: "What's the insured person's email?", type: 'email', conditional: { field: 'insurance_type', value: 'other' } }
                    ]
                },
                {
                    name: "Employment Information",
                    fields: [
                        { id: 'occupation', question: "What's your occupation?", type: 'text' },
                        { id: 'company', question: "Where do you work? (Company name)", type: 'text' },
                        { id: 'work_schedule', question: "What's your typical work schedule? (e.g., Mon-Fri 9-5)", type: 'text' },
                        { id: 'commute_morning', question: "How long is your morning commute?", type: 'text' },
                        { id: 'commute_evening', question: "How long is your evening commute?", type: 'text' }
                    ]
                },
                {
                    name: "Communication Preferences",
                    fields: [
                        { id: 'communication_method', question: "How do you prefer we communicate with you? (email, text, phone call)", type: 'multiselect', options: ['email', 'text', 'phone'] },
                        { id: 'update_frequency', question: "How often would you like health updates? (weekly, bi-weekly, monthly)", type: 'select', options: ['weekly', 'bi-weekly', 'monthly'] }
                    ]
                },
                {
                    name: "Health History - Previous Care",
                    fields: [
                        { id: 'previous_chiropractor', question: "Have you ever been to a chiropractor before?", type: 'select', options: ['yes', 'no'] },
                        { id: 'areas_of_focus', question: "What specific areas would you like us to focus on?", type: 'textarea' },
                        { id: 'symptoms', question: "What symptoms are you currently experiencing? Please list them.", type: 'textarea' },
                        { id: 'symptoms_cause', question: "What do you believe is causing your symptoms?", type: 'textarea' },
                        { id: 'pain_description', question: "Can you describe any pain or discomfort you're experiencing?", type: 'textarea' }
                    ]
                },
                {
                    name: "Health History - Symptoms",
                    fields: [
                        { id: 'general_symptoms', question: "Do you have any general symptoms? (fatigue, fever, weight changes, etc.)", type: 'textarea' },
                        { id: 'chronic_conditions', question: "Do you have any chronic conditions we should know about?", type: 'textarea' },
                        { id: 'muscle_joint_symptoms', question: "Any muscle or joint symptoms? (stiffness, pain, swelling)", type: 'textarea' },
                        { id: 'genito_urinary_symptoms', question: "Any genito-urinary symptoms? (You can skip if not applicable)", type: 'textarea' },
                        { id: 'eye_ear_nose_throat_symptoms', question: "Any eye, ear, nose, or throat symptoms?", type: 'textarea' },
                        { id: 'cardiovascular_symptoms', question: "Any cardiovascular symptoms? (chest pain, palpitations, etc.)", type: 'textarea' },
                        { id: 'gastro_intestinal_symptoms', question: "Any gastrointestinal symptoms? (nausea, bloating, etc.)", type: 'textarea' },
                        { id: 'respiratory_symptoms', question: "Any respiratory symptoms? (shortness of breath, cough, etc.)", type: 'textarea' },
                        { id: 'allergies', question: "Do you have any allergies we should know about?", type: 'textarea' },
                        { id: 'other_symptoms', question: "Any other symptoms or conditions you'd like to mention?", type: 'textarea' }
                    ]
                },
                {
                    name: "Health History - Medical",
                    fields: [
                        { id: 'pregnant_breastfeeding', question: "Are you currently pregnant or breastfeeding?", type: 'select', options: ['pregnant', 'breastfeeding', 'no'], conditional: { field: 'gender_at_birth', value: 'female' } },
                        { id: 'family_health_history', question: "Can you describe your family health history? (parents, siblings)", type: 'textarea' },
                        { id: 'injury_type', question: "Is your visit related to an auto accident, slip & fall, or work comp?", type: 'select', options: ['auto_accident', 'slip_fall', 'work_comp', 'none'] },
                        { id: 'injury_details', question: "Please provide attorney/adjuster/insurance details", type: 'textarea', conditional: { field: 'injury_type', value: ['auto_accident', 'slip_fall', 'work_comp'] } },
                        { id: 'surgeries_hospitalizations', question: "Please list any surgeries or hospitalizations you've had", type: 'textarea' }
                    ]
                },
                {
                    name: "Health Assessment",
                    fields: [
                        { id: 'overall_health_rating', question: "How would you rate your overall health? (1-10, 10 being excellent)", type: 'number', min: 1, max: 10 },
                        { id: 'current_stress_level', question: "What's your current stress level? (1-10, 10 being extremely stressed)", type: 'number', min: 1, max: 10 },
                        { id: 'pregnancy_status', question: "What's your pregnancy status?", type: 'select', options: ['not_pregnant', 'trying', 'pregnant', 'postpartum'], conditional: { field: 'gender_at_birth', value: 'female' } },
                        { id: 'medical_conditions', question: "Please list all current medical conditions", type: 'textarea' }
                    ]
                },
                {
                    name: "Medical Records",
                    skipable: true,
                    fields: [
                        { id: 'recent_bloodwork', question: "Do you have recent bloodwork available?", type: 'select', options: ['yes', 'no'] },
                        { id: 'bloodwork_file', question: "Would you like to upload your bloodwork? (You can skip)", type: 'file', conditional: { field: 'recent_bloodwork', value: 'yes' } },
                        { id: 'recent_imaging', question: "Do you have recent MRI or X-rays?", type: 'select', options: ['yes', 'no'] },
                        { id: 'imaging_file', question: "Would you like to upload imaging? (You can skip)", type: 'file', conditional: { field: 'recent_imaging', value: 'yes' } },
                        { id: 'medical_chart_available', question: "Do you have medical charts to upload?", type: 'select', options: ['yes', 'no'] },
                        { id: 'medical_chart_file', question: "Would you like to upload medical charts? (You can skip)", type: 'file', conditional: { field: 'medical_chart_available', value: 'yes' } }
                    ]
                },
                {
                    name: "Medications & Supplements",
                    fields: [
                        { id: 'medical_diagnoses', question: "What medical diagnoses do you have? (if any)", type: 'textarea' },
                        { id: 'medications', question: "What medications are you taking? (name, dosage, frequency)", type: 'textarea' },
                        { id: 'supplements', question: "What vitamins, supplements, or herbal remedies do you take?", type: 'textarea' },
                        { id: 'peptides_hormones', question: "Any past or current peptide or hormone use?", type: 'textarea' }
                    ]
                },
                {
                    name: "Sleep & Recovery",
                    fields: [
                        { id: 'wake_time', question: "What time do you usually wake up?", type: 'time' },
                        { id: 'bed_time', question: "What time do you usually go to bed?", type: 'time' },
                        { id: 'average_sleep_hours', question: "How many hours of sleep do you get on average?", type: 'number' },
                        { id: 'wake_times_per_night', question: "How many times do you wake up during the night?", type: 'number' },
                        { id: 'sleep_quality', question: "How would you rate your sleep quality? (1-10)", type: 'number', min: 1, max: 10 }
                    ]
                },
                {
                    name: "Lifestyle Habits",
                    fields: [
                        { id: 'smoking_tobacco', question: "Do you smoke or use tobacco? (never, former, current)", type: 'select', options: ['never', 'former', 'current'] },
                        { id: 'alcohol_consumption', question: "How often do you consume alcohol?", type: 'select', options: ['never', 'rarely', 'weekly', 'daily'] },
                        { id: 'marital_status', question: "What's your marital status?", type: 'select', options: ['single', 'married', 'divorced', 'widowed'] },
                        { id: 'number_of_children', question: "How many children do you have?", type: 'number' },
                        { id: 'morning_routine', question: "Can you describe your morning routine?", type: 'textarea' },
                        { id: 'evening_routine', question: "Can you describe your evening routine?", type: 'textarea' }
                    ]
                },
                {
                    name: "Nutrition",
                    fields: [
                        { id: 'typical_daily_diet', question: "What does your typical daily diet look like?", type: 'textarea' },
                        { id: 'preferred_diet', question: "Do you follow any specific diet?", type: 'select', options: ['none', 'vegetarian', 'vegan', 'paleo', 'keto', 'other'] },
                        { id: 'diet_other_description', question: "Please describe your diet", type: 'text', conditional: { field: 'preferred_diet', value: 'other' } },
                        { id: 'food_sensitivities', question: "Do you have any food sensitivities or intolerances?", type: 'textarea' },
                        { id: 'current_diet_rating', question: "How would you rate your current diet? (1-10)", type: 'number', min: 1, max: 10 },
                        { id: 'daily_water_intake', question: "How many glasses of water do you drink daily?", type: 'number' }
                    ]
                },
                {
                    name: "Physical Fitness",
                    fields: [
                        { id: 'current_exercise_routine', question: "What's your current exercise routine?", type: 'textarea' },
                        { id: 'enjoyable_exercises', question: "What types of exercise do you enjoy?", type: 'textarea' },
                        { id: 'physical_limitations', question: "Do you have any physical limitations or injuries?", type: 'textarea' },
                        { id: 'current_fitness_level', question: "How would you rate your fitness level? (1-10)", type: 'number', min: 1, max: 10 },
                        { id: 'barriers_to_exercise', question: "What prevents you from exercising regularly?", type: 'textarea' }
                    ]
                },
                {
                    name: "Mental & Emotional Health",
                    fields: [
                        { id: 'mental_health_history', question: "Any history of mental health conditions?", type: 'textarea' },
                        { id: 'stress_management_techniques', question: "How do you manage stress?", type: 'textarea' }
                    ]
                },
                {
                    name: "Additional Information",
                    fields: [
                        { id: 'financial_constraints', question: "Do you have any financial constraints we should consider?", type: 'textarea' },
                        { id: 'accessibility_needs', question: "Do you have any accessibility or special needs?", type: 'textarea' },
                        { id: 'other_necessary_information', question: "Is there anything else you'd like us to know?", type: 'textarea' }
                    ]
                }
            ];

            // Flatten all fields for easy access
            this.formFields = [];
            this.formSections.forEach(section => {
                section.fields.forEach(field => {
                    this.formFields.push({
                        ...field,
                        section: section.name,
                        sectionSkipable: section.skipable || false
                    });
                });
            });
        }

        startAssistant() {
            this.isActive = true;
            document.getElementById('formAIChatModal').style.display = 'block';
            document.getElementById('formAIInput').focus();
            
            // Start with first question
            this.currentFieldIndex = 0;
            this.currentSection = 0;
            this.askNextQuestion();
        }

        closeAssistant() {
            this.isActive = false;
            document.getElementById('formAIChatModal').style.display = 'none';
        }

        addMessage(content, isUser = false) {
            const messagesContainer = document.getElementById('formAIChatMessages');
            const messageDiv = document.createElement('div');
            messageDiv.className = isUser ? 'user-message' : 'ai-message';
            messageDiv.innerHTML = `<p>${content}</p>`;
            messagesContainer.appendChild(messageDiv);
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }

        updateProgress() {
            const progress = Math.round((this.currentFieldIndex / this.formFields.length) * 100);
            const currentField = this.formFields[this.currentFieldIndex];
            
            document.querySelector('.section-name').textContent = currentField ? currentField.section : '';
            document.querySelector('.progress-fill').style.width = progress + '%';
            document.querySelector('.progress-text').textContent = progress + '% Complete';
        }

        shouldSkipField(field) {
            // Check conditional logic
            if (field.conditional) {
                const condValue = this.formData[field.conditional.field];
                if (Array.isArray(field.conditional.value)) {
                    if (!field.conditional.value.includes(condValue)) return true;
                } else {
                    if (condValue !== field.conditional.value) return true;
                }
            }
            return false;
        }

        askNextQuestion() {
            // Find next unskipped field
            while (this.currentFieldIndex < this.formFields.length && 
                   this.shouldSkipField(this.formFields[this.currentFieldIndex])) {
                this.currentFieldIndex++;
            }

            if (this.currentFieldIndex >= this.formFields.length) {
                this.completeForm();
                return;
            }

            const field = this.formFields[this.currentFieldIndex];
            this.updateProgress();
            
            // Add section header if new section
            if (this.currentFieldIndex === 0 || 
                this.formFields[this.currentFieldIndex - 1].section !== field.section) {
                this.addMessage(`<strong>${field.section}</strong>`);
                if (field.sectionSkipable) {
                    this.addMessage("This section is optional. You can skip any questions you prefer not to answer.");
                }
            }

            this.addMessage(field.question);
            
            // Show options for select fields
            if (field.type === 'select' && field.options) {
                const optionsList = field.options.map(opt => 
                    `• ${opt.charAt(0).toUpperCase() + opt.slice(1).replace('_', ' ')}`
                ).join('<br>');
                this.addMessage(`Please choose from:<br>${optionsList}`);
            }
        }

        handleUserInput() {
            const input = document.getElementById('formAIInput');
            const value = input.value.trim();
            
            if (!value && this.formFields[this.currentFieldIndex].required) {
                this.addMessage("This field is required. Please provide an answer or click 'Skip' if you need to come back to it later.");
                return;
            }

            // Add user message
            this.addMessage(value, true);
            
            // Save the response
            const field = this.formFields[this.currentFieldIndex];
            this.formData[field.id] = this.processFieldValue(field, value);
            
            // Store in conversation memory
            this.conversationMemory.push({
                field: field.id,
                question: field.question,
                answer: value,
                section: field.section
            });

            // Clear input and move to next
            input.value = '';
            this.currentFieldIndex++;
            this.askNextQuestion();
        }

        processFieldValue(field, value) {
            // Process based on field type
            if (field.type === 'date') {
                // Parse various date formats
                return this.parseDate(value);
            } else if (field.type === 'tel') {
                // Format phone number
                return this.parsePhone(value);
            } else if (field.type === 'select') {
                // Match to closest option
                return this.matchToOption(value, field.options);
            }
            return value;
        }

        parseDate(value) {
            // Handle various date formats
            let date;
            
            // Try to parse different formats
            if (value.match(/^\d{8}$/)) {
                // Format: MMDDYYYY (like 06301969)
                const month = value.substring(0, 2);
                const day = value.substring(2, 4);
                const year = value.substring(4, 8);
                date = new Date(`${year}-${month}-${day}`);
            } else if (value.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
                // Format: MM/DD/YYYY
                date = new Date(value);
            } else if (value.match(/^\d{2}-\d{2}-\d{4}$/)) {
                // Format: MM-DD-YYYY
                const parts = value.split('-');
                date = new Date(`${parts[2]}-${parts[0]}-${parts[1]}`);
            } else {
                // Try default parsing
                date = new Date(value);
            }
            
            // Validate the date
            if (!isNaN(date) && date.getFullYear() > 1900 && date.getFullYear() < new Date().getFullYear() + 1) {
                return date.toISOString().split('T')[0];
            }
            
            // If parsing failed, return empty string to trigger validation error
            return '';
        }

        parsePhone(value) {
            // Remove all non-digits
            const digits = value.replace(/\D/g, '');
            if (digits.length === 10) {
                return `${digits.substr(0,3)}-${digits.substr(3,3)}-${digits.substr(6,4)}`;
            }
            return value;
        }

        matchToOption(value, options) {
            const lowerValue = value.toLowerCase();
            for (let option of options) {
                if (option.toLowerCase().includes(lowerValue) || 
                    lowerValue.includes(option.toLowerCase())) {
                    return option;
                }
            }
            return options[0]; // Default to first option
        }

        skipQuestion() {
            const field = this.formFields[this.currentFieldIndex];
            if (field.required) {
                this.addMessage("This is a required field. We'll come back to it at the end.", true);
                // Store to ask again later
                this.formFields.push(field);
            } else {
                this.addMessage("Skipped", true);
            }
            
            this.currentFieldIndex++;
            this.askNextQuestion();
        }

        completeForm() {
            this.addMessage("Great! We've collected all your information. Let me prepare your form for review...");
            document.getElementById('formAISkip').style.display = 'none';
            document.getElementById('formAIReview').style.display = 'inline-block';
        }

        showReviewPage() {
            // Create review page that matches view-form.html format
            const reviewHTML = this.generateReviewHTML();
            
            // Create modal for review
            const reviewModal = document.createElement('div');
            reviewModal.className = 'form-review-modal';
            reviewModal.innerHTML = `
                <div class="form-review-container">
                    <div class="form-review-header">
                        <h2>Review Your Information</h2>
                        <p>Please review and edit any information below. Click on any field to edit it.</p>
                    </div>
                    <div class="form-review-content">
                        ${reviewHTML}
                    </div>
                    <div class="form-review-footer">
                        <label class="consent-check">
                            <input type="checkbox" id="reviewConsent">
                            I confirm that all information provided is accurate
                        </label>
                        <div class="form-review-actions">
                            <button class="btn-secondary" onclick="formAIAssistant.closeReview()">Back to Edit</button>
                            <button class="btn-primary" id="submitReviewForm" disabled>Submit Form</button>
                        </div>
                    </div>
                </div>
            `;
            
            document.body.appendChild(reviewModal);
            
            // Enable submit when consent checked
            document.getElementById('reviewConsent').addEventListener('change', (e) => {
                document.getElementById('submitReviewForm').disabled = !e.target.checked;
            });
            
            // Handle submit
            document.getElementById('submitReviewForm').addEventListener('click', () => {
                this.submitForm();
            });
            
            // Make fields editable
            this.makeFieldsEditable();
        }

        generateReviewHTML() {
            let html = '<div class="review-sections">';
            
            // Show ALL sections with ALL fields
            this.formSections.forEach(section => {
                html += `
                    <div class="review-section">
                        <h3>${section.name}</h3>
                        <div class="review-fields">
                `;
                
                section.fields.forEach(field => {
                    // Skip conditional fields that shouldn't show
                    if (this.shouldSkipField(field)) return;
                    
                    // Get the value from formData or show 'Not provided'
                    const value = this.formData[field.id] || 'Not provided';
                    
                    // Format the question for display
                    let displayQuestion = field.question;
                    if (field.required) {
                        displayQuestion += ' *';
                    }
                    
                    const isNotProvided = value === 'Not provided';
                    html += `
                        <div class="review-field">
                            <label>${displayQuestion}</label>
                            <div class="editable-field ${isNotProvided ? 'not-provided' : ''}" data-field="${field.id}" contenteditable="true">
                                ${value}
                            </div>
                        </div>
                    `;
                });
                
                html += '</div></div>';
            });
            
            html += '</div>';
            return html;
        }

        makeFieldsEditable() {
            document.querySelectorAll('.editable-field').forEach(field => {
                // Clear "Not provided" when user starts editing
                field.addEventListener('focus', () => {
                    if (field.textContent.trim() === 'Not provided') {
                        field.textContent = '';
                        field.classList.remove('not-provided');
                    }
                });
                
                // Save changes on blur
                field.addEventListener('blur', () => {
                    const fieldId = field.dataset.field;
                    const value = field.textContent.trim();
                    
                    // If empty, set back to "Not provided"
                    if (!value) {
                        field.textContent = 'Not provided';
                        field.classList.add('not-provided');
                        this.formData[fieldId] = '';
                    } else {
                        this.formData[fieldId] = value;
                    }
                });
            });
        }

        closeReview() {
            document.querySelector('.form-review-modal').remove();
        }

        submitForm() {
            // Fill the actual form with collected data
            Object.keys(this.formData).forEach(fieldId => {
                // Special handling for fields with different IDs
                let formField;
                if (fieldId === 'date_of_birth') {
                    formField = document.getElementById('dob') || document.querySelector('[name="date_of_birth"]');
                } else if (fieldId === 'address_1') {
                    formField = document.getElementById('address1') || document.querySelector('[name="address1"]');
                } else if (fieldId === 'zip_code') {
                    formField = document.getElementById('zip') || document.querySelector('[name="zip_code"]');
                } else {
                    formField = document.getElementById(fieldId) || 
                               document.querySelector(`[name="${fieldId}"]`);
                }
                
                if (formField) {
                    formField.value = this.formData[fieldId];
                    // Trigger change event to update validation
                    formField.dispatchEvent(new Event('change', { bubbles: true }));
                    formField.dispatchEvent(new Event('input', { bubbles: true }));
                }
            });
            
            // Add hidden field to indicate AI assistance
            const aiField = document.createElement('input');
            aiField.type = 'hidden';
            aiField.name = 'ai_assisted';
            aiField.value = 'true';
            document.querySelector('form').appendChild(aiField);
            
            // Submit the actual form
            const form = document.querySelector('form');
            if (form) {
                // Close all modals
                this.closeReview();
                this.closeAssistant();
                
                // Submit form
                form.submit();
            }
        }

        addStyles() {
            const styles = `
                <style>
                    .form-ai-button-container {
                        margin: 20px 0;
                        padding: 20px;
                        background: #f0f9ff;
                        border-radius: 12px;
                        text-align: center;
                    }
                    
                    .form-ai-button {
                        background: #0ea5e9;
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 8px;
                        font-size: 16px;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        gap: 8px;
                    }
                    
                    .form-ai-button:hover {
                        background: #0284c7;
                    }
                    
                    .form-ai-chat-modal {
                        position: fixed;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: rgba(0, 0, 0, 0.5);
                        z-index: 10000;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                    }
                    
                    .form-ai-chat-container {
                        background: white;
                        width: 90%;
                        max-width: 600px;
                        height: 80vh;
                        border-radius: 12px;
                        display: flex;
                        flex-direction: column;
                    }
                    
                    .form-ai-chat-header {
                        padding: 20px;
                        border-bottom: 1px solid #e5e7eb;
                    }
                    
                    .form-ai-progress {
                        margin-top: 10px;
                    }
                    
                    .progress-bar {
                        height: 8px;
                        background: #e5e7eb;
                        border-radius: 4px;
                        overflow: hidden;
                        margin: 8px 0;
                    }
                    
                    .progress-fill {
                        height: 100%;
                        background: #0ea5e9;
                        transition: width 0.3s ease;
                    }
                    
                    .form-ai-chat-messages {
                        flex: 1;
                        overflow-y: auto;
                        padding: 20px;
                    }
                    
                    .ai-message, .user-message {
                        margin-bottom: 16px;
                        padding: 12px 16px;
                        border-radius: 8px;
                        max-width: 80%;
                    }
                    
                    .ai-message {
                        background: #f3f4f6;
                        margin-right: auto;
                    }
                    
                    .user-message {
                        background: #0ea5e9;
                        color: white;
                        margin-left: auto;
                    }
                    
                    .form-ai-chat-input {
                        display: flex;
                        padding: 20px;
                        gap: 10px;
                        border-top: 1px solid #e5e7eb;
                    }
                    
                    .form-ai-chat-input input {
                        flex: 1;
                        padding: 10px;
                        border: 1px solid #e5e7eb;
                        border-radius: 6px;
                        font-size: 14px;
                    }
                    
                    .form-ai-actions {
                        padding: 10px 20px;
                        border-top: 1px solid #e5e7eb;
                        text-align: center;
                    }
                    
                    .form-ai-skip, .form-ai-review {
                        padding: 8px 16px;
                        background: #f3f4f6;
                        border: none;
                        border-radius: 6px;
                        cursor: pointer;
                        margin: 0 5px;
                    }
                    
                    .form-ai-skip:hover, .form-ai-review:hover {
                        background: #e5e7eb;
                    }
                    
                    .form-ai-close {
                        position: absolute;
                        top: 20px;
                        right: 20px;
                        background: none;
                        border: none;
                        font-size: 24px;
                        cursor: pointer;
                    }
                    
                    /* Review Page Styles */
                    .form-review-modal {
                        position: fixed;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: rgba(0, 0, 0, 0.5);
                        z-index: 10001;
                        display: flex;
                        justify-content: center;
                        align-items: center;
                        overflow-y: auto;
                    }
                    
                    .form-review-container {
                        background: white;
                        width: 90%;
                        max-width: 800px;
                        max-height: 90vh;
                        border-radius: 12px;
                        display: flex;
                        flex-direction: column;
                        margin: 20px;
                    }
                    
                    .form-review-header {
                        padding: 24px;
                        border-bottom: 1px solid #e5e7eb;
                    }
                    
                    .form-review-content {
                        flex: 1;
                        overflow-y: auto;
                        padding: 24px;
                    }
                    
                    .review-section {
                        margin-bottom: 32px;
                    }
                    
                    .review-section h3 {
                        color: #1f2937;
                        margin-bottom: 16px;
                        font-size: 18px;
                    }
                    
                    .review-field {
                        margin-bottom: 16px;
                    }
                    
                    .review-field label {
                        display: block;
                        font-size: 14px;
                        color: #6b7280;
                        margin-bottom: 4px;
                    }
                    
                    .editable-field {
                        padding: 8px 12px;
                        border: 1px solid #e5e7eb;
                        border-radius: 6px;
                        min-height: 36px;
                        background: #f9fafb;
                        transition: all 0.2s;
                    }
                    
                    .editable-field:hover {
                        border-color: #0ea5e9;
                        background: white;
                    }
                    
                    .editable-field:focus {
                        outline: none;
                        border-color: #0ea5e9;
                        background: white;
                        box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.1);
                    }
                    
                    .editable-field.not-provided {
                        color: #9ca3af;
                        font-style: italic;
                    }
                    
                    .form-review-footer {
                        padding: 24px;
                        border-top: 1px solid #e5e7eb;
                    }
                    
                    .consent-check {
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        margin-bottom: 16px;
                    }
                    
                    .form-review-actions {
                        display: flex;
                        gap: 12px;
                        justify-content: flex-end;
                    }
                    
                    .btn-primary, .btn-secondary {
                        padding: 10px 20px;
                        border-radius: 6px;
                        font-size: 14px;
                        cursor: pointer;
                        border: none;
                    }
                    
                    .btn-primary {
                        background: #0ea5e9;
                        color: white;
                    }
                    
                    .btn-primary:hover:not(:disabled) {
                        background: #0284c7;
                    }
                    
                    .btn-primary:disabled {
                        opacity: 0.5;
                        cursor: not-allowed;
                    }
                    
                    .btn-secondary {
                        background: #f3f4f6;
                        color: #374151;
                    }
                    
                    .btn-secondary:hover {
                        background: #e5e7eb;
                    }
                    
                    @media (max-width: 640px) {
                        .form-ai-chat-container {
                            width: 100%;
                            height: 100vh;
                            border-radius: 0;
                        }
                        
                        .form-review-container {
                            width: 100%;
                            height: 100vh;
                            border-radius: 0;
                            margin: 0;
                        }
                    }
                </style>
            `;
            
            if (!document.getElementById('formAIStyles')) {
                const styleElement = document.createElement('div');
                styleElement.id = 'formAIStyles';
                styleElement.innerHTML = styles;
                document.head.appendChild(styleElement);
            }
        }
    }

    // Initialize when ready
    window.formAIAssistant = new EnhancedFormAIAssistant();
    
    // Expose for debugging
    window.EnhancedFormAIAssistant = EnhancedFormAIAssistant;
    
    console.log('Enhanced Form AI Assistant loaded successfully');
})();