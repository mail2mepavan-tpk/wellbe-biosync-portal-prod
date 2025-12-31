/**
 * Form AI Assistant - Complete Version with All 106 Fields
 * Helps users fill out forms through conversational interface
 * Version: 2.0.0
 * 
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
        // Add more forms here as we expand
    ];

    const currentPath = window.location.pathname.toLowerCase();
    const isSupported = supportedForms.some(form => currentPath.includes(form));
    
    console.log('Form AI Assistant: Current path:', currentPath);
    console.log('Form AI Assistant: Is supported:', isSupported);
    
    if (!isSupported) {
        console.log('Form AI Assistant: Not a supported form page, skipping initialization');
        return;
    }

    class FormAIAssistant {
        constructor() {
            this.currentFieldIndex = 0;
            this.formFields = [];
            this.sessionId = this.generateSessionId();
            this.isActive = false;
            this.formData = {};
            this.init();
        }

        generateSessionId() {
            return 'form_ai_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        }

        init() {
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.setupAssistant());
            } else {
                this.setupAssistant();
            }
        }

        setupAssistant() {
            console.log('Form AI Assistant: Setting up assistant...');
            
            // Add AI button to form
            this.addAIButton();
            
            // Create chat interface
            this.createChatInterface();
            
            // Map form fields
            this.mapFormFields();
            
            console.log('Form AI Assistant: Setup complete');
        }

        addAIButton() {
            // Find the form or a suitable place to add the button
            const form = document.querySelector('form') || document.querySelector('.form-container') || document.querySelector('.form-section');
            
            console.log('Form AI Assistant: Looking for form element...', form);
            
            if (!form) {
                console.error('Form AI Assistant: Could not find form element to attach button');
                return;
            }

            // Create AI assistant button container
            const aiButtonContainer = document.createElement('div');
            aiButtonContainer.className = 'form-ai-button-container';
            aiButtonContainer.innerHTML = `
                <div class="form-ai-options">
                    <p class="form-ai-label">Need help filling out this form?</p>
                    <button type="button" class="form-ai-button" id="formAIButton">
                        <span class="ai-icon">🤖</span>
                        <span class="ai-label">Fill with AI Assistant</span>
                    </button>
                </div>
            `;

            // Insert before the form
            form.parentNode.insertBefore(aiButtonContainer, form);

            // Add click handler
            document.getElementById('formAIButton').addEventListener('click', () => {
                this.startAIAssistant();
            });
        }

        createChatInterface() {
            // Create chat widget
            const chatHTML = `
                <div class="form-ai-overlay" id="formAIOverlay" style="display: none;">
                    <div class="form-ai-chat">
                        <div class="form-ai-header">
                            <div class="form-ai-title">
                                <span class="form-ai-avatar">🤖</span>
                                <h3>Be Well Form Assistant</h3>
                            </div>
                            <button class="form-ai-close" id="formAIClose">×</button>
                        </div>

                        <div class="form-ai-progress">
                            <div class="form-ai-progress-bar">
                                <div class="form-ai-progress-fill" id="formAIProgress" style="width: 0%"></div>
                            </div>
                            <div class="form-ai-progress-text" id="formAIProgressText">Getting started...</div>
                        </div>

                        <div class="form-ai-messages" id="formAIMessages">
                            <!-- Messages will appear here -->
                        </div>

                        <div class="form-ai-input-area">
                            <div class="form-ai-quick-options" id="formAIQuickOptions" style="display: none;">
                                <!-- Quick response buttons will appear here -->
                            </div>
                            <div class="form-ai-input-wrapper">
                                <input 
                                    type="text" 
                                    class="form-ai-input" 
                                    id="formAIInput" 
                                    placeholder="Type your answer..."
                                    autocomplete="off"
                                >
                                <button class="form-ai-send" id="formAISend">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                                        <path d="M22 2L11 13M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            // Add to body
            document.body.insertAdjacentHTML('beforeend', chatHTML);

            // Cache DOM elements
            this.overlay = document.getElementById('formAIOverlay');
            this.messagesEl = document.getElementById('formAIMessages');
            this.input = document.getElementById('formAIInput');
            this.sendBtn = document.getElementById('formAISend');
            this.closeBtn = document.getElementById('formAIClose');
            this.progressBar = document.getElementById('formAIProgress');
            this.progressText = document.getElementById('formAIProgressText');
            this.quickOptions = document.getElementById('formAIQuickOptions');

            // Attach event listeners
            this.closeBtn.addEventListener('click', () => this.closeAssistant());
            this.sendBtn.addEventListener('click', () => this.sendMessage());
            this.input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.sendMessage();
            });

            // Close on overlay click
            this.overlay.addEventListener('click', (e) => {
                if (e.target === this.overlay) this.closeAssistant();
            });
        }

        mapFormFields() {
            // Map ALL chiropractic form fields - all 106 fields
            this.formFields = [
                // Section 1: Basic Information
                {
                    id: 'first_name',
                    altIds: ['firstName', 'first-name'],
                    question: "Let's start with your first name. What should I call you?",
                    type: 'text',
                    required: true,
                    validation: /^[a-zA-Z\s'-]{2,}$/,
                    error: "Please enter a valid first name"
                },
                {
                    id: 'last_name',
                    altIds: ['lastName', 'last-name'],
                    question: "Thanks! And your last name?",
                    type: 'text',
                    required: true,
                    validation: /^[a-zA-Z\s'-]{2,}$/,
                    error: "Please enter a valid last name"
                },
                {
                    id: 'dateOfBirth',
                    altIds: ['dob', 'date-of-birth'],
                    question: "What's your date of birth? You can type it like MM/DD/YYYY or Month Day, Year.",
                    type: 'date',
                    required: true,
                    parse: this.parseDate.bind(this),
                    error: "Please enter a valid date"
                },
                {
                    id: 'gender_at_birth',
                    altIds: ['gender', 'sex'],
                    question: "What's your gender at birth?",
                    type: 'select',
                    options: ['Male', 'Female'],
                    required: false
                },
                {
                    id: 'phone',
                    altIds: ['mobile_phone', 'mobile'],
                    question: "What's the best phone number to reach you at?",
                    type: 'tel',
                    required: true,
                    parse: this.parsePhone.bind(this),
                    validation: /^[\d\s\(\)\-\+\.]{10,}$/,
                    error: "Please enter a valid phone number"
                },
                {
                    id: 'email',
                    question: "What's your email address?",
                    type: 'email',
                    required: true,
                    validation: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    error: "Please enter a valid email address"
                },
                {
                    id: 'street_address',
                    altIds: ['address1', 'address'],
                    question: "What's your home address? (Street address)",
                    type: 'text',
                    required: false
                },
                {
                    id: 'apartment_suite',
                    altIds: ['address2', 'apt'],
                    question: "Do you have an apartment, suite, or floor number?",
                    type: 'text',
                    required: false,
                    skipIfEmpty: ['no', 'none', 'n/a']
                },
                {
                    id: 'city',
                    question: "Which city do you live in?",
                    type: 'text',
                    required: false
                },
                {
                    id: 'state',
                    question: "And the state?",
                    type: 'text',
                    required: false,
                    parse: this.parseState.bind(this)
                },
                {
                    id: 'zip_code',
                    altIds: ['zip', 'zipcode'],
                    question: "What's your ZIP code?",
                    type: 'text',
                    required: false,
                    validation: /^\d{5}(-\d{4})?$/,
                    error: "Please enter a valid ZIP code"
                },
                {
                    id: 'preferred_location',
                    question: "Which Be Well location do you prefer? Birmingham, Berkley, or UWM?",
                    type: 'select',
                    options: ['Birmingham', 'Berkley', 'UWM'],
                    required: true
                },
                
                // Section 2: Emergency Contact
                {
                    id: 'emergency_contact_name',
                    altIds: ['emergency-name'],
                    question: "Who should we contact in case of emergency? Please provide their full name.",
                    type: 'text',
                    required: false
                },
                {
                    id: 'emergency_contact_phone',
                    altIds: ['emergency-phone'],
                    question: "And what's the best phone number for your emergency contact?",
                    type: 'tel',
                    required: false,
                    parse: this.parsePhone.bind(this),
                    validation: /^[\d\s\(\)\-\+\.]{10,}$/,
                    error: "Please enter a valid phone number"
                },
                
                // Section 3: Work & Goals
                {
                    id: 'occupation',
                    question: "What's your occupation?",
                    type: 'text',
                    required: false
                },
                {
                    id: 'company_name',
                    question: "Where do you work? (Company name)",
                    type: 'text',
                    required: false,
                    skipIfEmpty: ['none', 'n/a', 'unemployed', 'retired']
                },
                {
                    id: 'work_schedule',
                    question: "What's your typical work schedule? (e.g., Monday-Friday 9-5)",
                    type: 'text',
                    required: false
                },
                {
                    id: 'overall_goals',
                    question: "What are your overall health and wellness goals for our program?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'primary_reason',
                    question: "What's the primary reason you're joining our program?",
                    type: 'textarea',
                    required: false
                },
                
                // Section 4: Motivation & Mindset
                {
                    id: 'has_previous_plans',
                    question: "Have you had structured health plans before?",
                    type: 'select',
                    options: ['Yes', 'No'],
                    required: false
                },
                {
                    id: 'previous_plans',
                    question: "Could you describe your previous health plans?",
                    type: 'textarea',
                    required: false,
                    conditional: { field: 'has_previous_plans', value: 'Yes' }
                },
                {
                    id: 'helpful_aspects',
                    question: "What makes having a structured plan helpful for you?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'motivation_factors',
                    question: "What motivates you to stay on track with your health goals?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'abandonment_reasons',
                    question: "What has caused you to abandon health plans in the past?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'program_expectations',
                    question: "What do you expect from this program?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'change_motivation',
                    question: "Why are you motivated to make changes now?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'biggest_obstacles',
                    question: "What are your biggest obstacles or challenges to achieving your health goals?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'progress_measurement',
                    question: "How will you measure your progress?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'expected_timeline',
                    question: "What's your expected timeline for seeing results?",
                    type: 'text',
                    required: false
                },
                
                // Section 5: Communication Preferences
                {
                    id: 'preferred_communication',
                    question: "How do you prefer we communicate with you?",
                    type: 'select',
                    options: ['Email', 'Phone', 'Text', 'In-Person'],
                    required: false
                },
                {
                    id: 'checkin_frequency',
                    question: "How often would you like check-ins?",
                    type: 'select',
                    options: ['Weekly', 'Bi-weekly', 'Monthly'],
                    required: false
                },
                
                // Section 6: Health History
                {
                    id: 'focus_areas',
                    question: "What specific health areas would you like to focus on?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'support_expectations',
                    question: "On a scale of 0-10, how much support do you expect from our team?",
                    type: 'number',
                    min: 0,
                    max: 10,
                    required: false
                },
                {
                    id: 'has_chronic_conditions',
                    question: "Do you have any chronic health conditions?",
                    type: 'select',
                    options: ['Yes', 'No'],
                    required: false
                },
                {
                    id: 'chronic_conditions',
                    question: "Please describe your chronic conditions:",
                    type: 'textarea',
                    required: false,
                    conditional: { field: 'has_chronic_conditions', value: 'Yes' }
                },
                {
                    id: 'surgeries',
                    question: "Have you had any surgeries or hospitalizations? Please describe:",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['no', 'none']
                },
                {
                    id: 'overall_health_rating',
                    question: "How would you rate your overall health?",
                    type: 'select',
                    options: ['Excellent', 'Very Good', 'Good', 'Fair', 'Poor'],
                    required: false
                },
                {
                    id: 'current_stress_level',
                    question: "On a scale of 1-10, what's your current stress level?",
                    type: 'number',
                    min: 1,
                    max: 10,
                    required: false
                },
                {
                    id: 'has_pain_discomfort',
                    question: "Do you experience any pain or discomfort?",
                    type: 'select',
                    options: ['Yes', 'No'],
                    required: false
                },
                {
                    id: 'pain_discomfort',
                    question: "Please describe your pain or discomfort:",
                    type: 'textarea',
                    required: false,
                    conditional: { field: 'has_pain_discomfort', value: 'Yes' }
                },
                {
                    id: 'pregnancy_status',
                    question: "What is your pregnancy status?",
                    type: 'select',
                    options: ['Not Applicable', 'Not Pregnant', 'Pregnant', 'Trying to Conceive', 'Postpartum'],
                    required: false
                },
                {
                    id: 'bloodwork_available',
                    question: "Do you have recent bloodwork available?",
                    type: 'select',
                    options: ['Yes', 'No'],
                    required: false
                },
                
                // Section 7: Medications, Supplements & Peptides
                {
                    id: 'medical_diagnoses',
                    question: "Please list all your medical diagnoses:",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['none', 'n/a']
                },
                {
                    id: 'medications_detailed',
                    question: "Please list all medications you're taking with dosage and frequency:",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['none', 'n/a']
                },
                {
                    id: 'supplements_vitamins',
                    question: "What vitamins, supplements, or herbal remedies do you take?",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['none', 'n/a']
                },
                {
                    id: 'peptide_use',
                    question: "Do you have any history of peptide use? Please describe:",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['no', 'none']
                },
                
                // Section 8: Sleep & Recovery
                {
                    id: 'wake_time',
                    question: "What time do you typically wake up?",
                    type: 'time',
                    required: false
                },
                {
                    id: 'bed_time',
                    question: "What time do you typically go to bed?",
                    type: 'time',
                    required: false
                },
                {
                    id: 'average_hours_sleep',
                    question: "How many hours of sleep do you get on average?",
                    type: 'select',
                    options: ['Less than 4', '4-5', '5-6', '6-7', '7-8', '8-9', '9-10', 'More than 10'],
                    required: false
                },
                {
                    id: 'times_waking_per_night',
                    question: "How many times do you wake up during the night?",
                    type: 'select',
                    options: ['0', '1', '2', '3', '4', '5 or more'],
                    required: false
                },
                {
                    id: 'sleep_quality',
                    question: "How would you rate your sleep quality?",
                    type: 'select',
                    options: ['Excellent', 'Good', 'Fair', 'Poor', 'Very Poor'],
                    required: false
                },
                
                // Section 9: Lifestyle Habits
                {
                    id: 'smoking_tobacco',
                    question: "Do you smoke or use tobacco?",
                    type: 'select',
                    options: ['Never', 'Former', 'Current'],
                    required: false
                },
                {
                    id: 'alcohol_consumption',
                    question: "How often do you consume alcohol?",
                    type: 'select',
                    options: ['Never', 'Rarely', 'Occasionally', 'Regularly', 'Daily'],
                    required: false
                },
                {
                    id: 'morning_routine',
                    question: "Describe your typical morning routine:",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'evening_routine',
                    question: "Describe your typical evening routine:",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'shower_preference',
                    question: "When do you prefer to shower?",
                    type: 'select',
                    options: ['Morning', 'Evening', 'Both', 'Varies'],
                    required: false
                },
                
                // Section 10: Nutrition
                {
                    id: 'commute_morning',
                    question: "How long is your morning commute?",
                    type: 'text',
                    required: false
                },
                {
                    id: 'commute_evening',
                    question: "How long is your evening commute?",
                    type: 'text',
                    required: false
                },
                {
                    id: 'typical_diet',
                    question: "Describe your typical daily diet:",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'preferred_diet',
                    question: "What type of diet do you prefer to follow?",
                    type: 'select',
                    options: ['Keto', 'Carnivore', 'Vegan', 'Vegetarian', 'Mediterranean', 'Paleo', 'Other'],
                    required: false
                },
                {
                    id: 'preferred_diet_other',
                    question: "Please specify your diet preference:",
                    type: 'text',
                    required: false,
                    conditional: { field: 'preferred_diet', value: 'Other' }
                },
                {
                    id: 'favorite_foods',
                    question: "What are your favorite foods?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'disliked_foods',
                    question: "What foods do you dislike or avoid?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'problematic_foods',
                    question: "Are there any foods that don't sit well with you?",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['no', 'none']
                },
                {
                    id: 'digestive_aids',
                    question: "Do you use any digestive aids?",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['no', 'none']
                },
                {
                    id: 'food_symptoms',
                    question: "Do you experience any symptoms related to food? (bloating, gas, etc.)",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['no', 'none']
                },
                {
                    id: 'food_allergies',
                    question: "Do you have any food allergies or intolerances?",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['no', 'none']
                },
                {
                    id: 'current_diet_rating',
                    question: "How would you rate your current diet?",
                    type: 'select',
                    options: ['Excellent', 'Good', 'Fair', 'Poor', 'Very Poor'],
                    required: false
                },
                {
                    id: 'water_intake',
                    question: "How much water do you drink daily? (in ounces or cups)",
                    type: 'text',
                    required: false
                },
                {
                    id: 'food_prep_challenges',
                    question: "What challenges do you face with food preparation?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'meals_per_day',
                    question: "How many meals do you eat per day?",
                    type: 'select',
                    options: ['1', '2', '3', '4', '5 or more'],
                    required: false
                },
                {
                    id: 'meal_prep_style',
                    question: "How do you typically prepare your meals?",
                    type: 'select',
                    options: ['Daily', 'Weekly', 'No Prep', 'Mixed'],
                    required: false
                },
                {
                    id: 'eating_out_habits',
                    question: "How many times per week do you eat out?",
                    type: 'select',
                    options: ['0', '1-2', '3-4', '5-6', '7 or more'],
                    required: false
                },
                
                // Section 11: Fitness
                {
                    id: 'current_exercise_routine',
                    question: "Describe your current exercise routine:",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['none', 'n/a', 'no exercise']
                },
                {
                    id: 'enjoyable_exercises',
                    question: "What types of exercise do you enjoy?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'disliked_exercises_will_do',
                    question: "What exercises do you dislike but are willing to do?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'disliked_exercises_wont_do',
                    question: "What exercises do you dislike and won't do?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'physical_limitations',
                    question: "Do you have any physical limitations or injuries?",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['no', 'none']
                },
                {
                    id: 'current_fitness_level',
                    question: "How would you describe your current fitness level?",
                    type: 'select',
                    options: ['Sedentary', 'Beginner', 'Intermediate', 'Advanced', 'Athletic'],
                    required: false
                },
                {
                    id: 'workout_location_details',
                    question: "Where do you work out and what equipment do you have access to?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'unavailable_workout_days',
                    question: "What days can you NOT work out?",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['none', 'available all days']
                },
                {
                    id: 'preferred_rest_days',
                    question: "What are your preferred rest days?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'preferred_workout_time',
                    question: "What's your preferred time to work out?",
                    type: 'select',
                    options: ['Early Morning (5-7am)', 'Morning (7-10am)', 'Midday (10am-2pm)', 'Afternoon (2-5pm)', 'Evening (5-8pm)', 'Night (8pm+)'],
                    required: false
                },
                {
                    id: 'secondary_workout_time',
                    question: "What's your secondary preferred workout time?",
                    type: 'select',
                    options: ['Early Morning (5-7am)', 'Morning (7-10am)', 'Midday (10am-2pm)', 'Afternoon (2-5pm)', 'Evening (5-8pm)', 'Night (8pm+)', 'None'],
                    required: false
                },
                {
                    id: 'exercise_history',
                    question: "Describe your exercise history:",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'exercise_barriers',
                    question: "What barriers prevent you from exercising regularly?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'recovery_routine',
                    question: "What's your recovery routine after exercise?",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['none', 'n/a']
                },
                
                // Section 12: Hormone and Metabolic Function
                {
                    id: 'has_recent_symptoms',
                    question: "Have you experienced any recent symptoms that concern you?",
                    type: 'select',
                    options: ['Yes', 'No'],
                    required: false
                },
                {
                    id: 'recent_symptoms',
                    question: "Please describe your recent symptoms:",
                    type: 'textarea',
                    required: false,
                    conditional: { field: 'has_recent_symptoms', value: 'Yes' }
                },
                {
                    id: 'has_hormone_therapy',
                    question: "Are you currently on any hormone therapy?",
                    type: 'select',
                    options: ['Yes', 'No'],
                    required: false
                },
                {
                    id: 'hormone_therapy',
                    question: "Please describe your hormone therapy:",
                    type: 'textarea',
                    required: false,
                    conditional: { field: 'has_hormone_therapy', value: 'Yes' }
                },
                {
                    id: 'has_imbalance_suspicions',
                    question: "Do you suspect any thyroid or adrenal imbalances?",
                    type: 'select',
                    options: ['Yes', 'No'],
                    required: false
                },
                {
                    id: 'imbalance_suspicions',
                    question: "Please describe your suspicions about thyroid/adrenal imbalances:",
                    type: 'textarea',
                    required: false,
                    conditional: { field: 'has_imbalance_suspicions', value: 'Yes' }
                },
                
                // Section 13: Mental & Emotional Well-being
                {
                    id: 'mental_emotional_health',
                    question: "How would you rate your mental and emotional health?",
                    type: 'select',
                    options: ['Extremely Poor', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'],
                    required: false
                },
                {
                    id: 'significant_stressors',
                    question: "What are your significant life stressors right now?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'has_mental_health_history',
                    question: "Do you have a history of mental health conditions?",
                    type: 'select',
                    options: ['Yes', 'No'],
                    required: false
                },
                {
                    id: 'mental_health_history',
                    question: "Please describe your mental health history:",
                    type: 'textarea',
                    required: false,
                    conditional: { field: 'has_mental_health_history', value: 'Yes' }
                },
                {
                    id: 'stress_management',
                    question: "How do you currently manage stress?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'stress_triggers',
                    question: "What are your main stress triggers?",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'support_system',
                    question: "Describe your support system (family, friends, etc.):",
                    type: 'textarea',
                    required: false
                },
                {
                    id: 'open_to_stress_techniques',
                    question: "How open are you to learning new stress management techniques?",
                    type: 'select',
                    options: ['Very Open', 'Open', 'Neutral', 'Hesitant', 'Not Open'],
                    required: false
                },
                
                // Section 14: Logistics
                {
                    id: 'has_financial_constraints',
                    question: "Do you have any financial constraints we should be aware of?",
                    type: 'select',
                    options: ['Yes', 'No'],
                    required: false
                },
                {
                    id: 'financial_constraints',
                    question: "Please describe your financial constraints:",
                    type: 'textarea',
                    required: false,
                    conditional: { field: 'has_financial_constraints', value: 'Yes' }
                },
                {
                    id: 'has_accessibility_needs',
                    question: "Do you have any accessibility needs?",
                    type: 'select',
                    options: ['Yes', 'No'],
                    required: false
                },
                {
                    id: 'accessibility_needs',
                    question: "Please describe your accessibility needs:",
                    type: 'textarea',
                    required: false,
                    conditional: { field: 'has_accessibility_needs', value: 'Yes' }
                },
                
                // Section 15: Anything Else
                {
                    id: 'other_info',
                    question: "Is there anything else you'd like us to know about you?",
                    type: 'textarea',
                    required: false,
                    skipIfEmpty: ['no', 'nothing']
                },
                
                // Section 16: Signature (handled separately in form)
                // Note: full_legal_name, date, timestamp, and turnstile_token are handled by the form itself
            ];

            // Filter out conditional fields based on previous responses
            this.activeFields = [];
        }

        parseDate(input) {
            // Parse various date formats
            const cleaned = input.replace(/[^\d\/\-\s\w]/g, '');
            const date = new Date(cleaned);
            if (!isNaN(date.getTime())) {
                // Return in YYYY-MM-DD format for input[type="date"]
                return date.toISOString().split('T')[0];
            }
            return null;
        }

        parsePhone(input) {
            // Extract numbers and format
            const numbers = input.replace(/\D/g, '');
            if (numbers.length === 10) {
                return `(${numbers.substr(0,3)}) ${numbers.substr(3,3)}-${numbers.substr(6,4)}`;
            }
            return input;
        }

        parseState(input) {
            // Handle state abbreviations
            const states = {
                'alabama': 'AL', 'al': 'AL',
                'alaska': 'AK', 'ak': 'AK',
                'arizona': 'AZ', 'az': 'AZ',
                'arkansas': 'AR', 'ar': 'AR',
                'california': 'CA', 'ca': 'CA',
                'colorado': 'CO', 'co': 'CO',
                'connecticut': 'CT', 'ct': 'CT',
                'delaware': 'DE', 'de': 'DE',
                'florida': 'FL', 'fl': 'FL',
                'georgia': 'GA', 'ga': 'GA',
                'hawaii': 'HI', 'hi': 'HI',
                'idaho': 'ID', 'id': 'ID',
                'illinois': 'IL', 'il': 'IL',
                'indiana': 'IN', 'in': 'IN',
                'iowa': 'IA', 'ia': 'IA',
                'kansas': 'KS', 'ks': 'KS',
                'kentucky': 'KY', 'ky': 'KY',
                'louisiana': 'LA', 'la': 'LA',
                'maine': 'ME', 'me': 'ME',
                'maryland': 'MD', 'md': 'MD',
                'massachusetts': 'MA', 'ma': 'MA',
                'michigan': 'MI', 'mi': 'MI',
                'minnesota': 'MN', 'mn': 'MN',
                'mississippi': 'MS', 'ms': 'MS',
                'missouri': 'MO', 'mo': 'MO',
                'montana': 'MT', 'mt': 'MT',
                'nebraska': 'NE', 'ne': 'NE',
                'nevada': 'NV', 'nv': 'NV',
                'new hampshire': 'NH', 'nh': 'NH',
                'new jersey': 'NJ', 'nj': 'NJ',
                'new mexico': 'NM', 'nm': 'NM',
                'new york': 'NY', 'ny': 'NY',
                'north carolina': 'NC', 'nc': 'NC',
                'north dakota': 'ND', 'nd': 'ND',
                'ohio': 'OH', 'oh': 'OH',
                'oklahoma': 'OK', 'ok': 'OK',
                'oregon': 'OR', 'or': 'OR',
                'pennsylvania': 'PA', 'pa': 'PA',
                'rhode island': 'RI', 'ri': 'RI',
                'south carolina': 'SC', 'sc': 'SC',
                'south dakota': 'SD', 'sd': 'SD',
                'tennessee': 'TN', 'tn': 'TN',
                'texas': 'TX', 'tx': 'TX',
                'utah': 'UT', 'ut': 'UT',
                'vermont': 'VT', 'vt': 'VT',
                'virginia': 'VA', 'va': 'VA',
                'washington': 'WA', 'wa': 'WA',
                'west virginia': 'WV', 'wv': 'WV',
                'wisconsin': 'WI', 'wi': 'WI',
                'wyoming': 'WY', 'wy': 'WY'
            };
            const lower = input.toLowerCase().trim();
            return states[lower] || input.toUpperCase();
        }

        startAIAssistant() {
            this.isActive = true;
            this.currentFieldIndex = 0;
            this.overlay.style.display = 'flex';
            this.messagesEl.innerHTML = '';
            
            // Reset form data
            this.formData = {};
            
            // Filter fields to only include non-conditional ones initially
            this.activeFields = this.formFields.filter(field => !field.conditional);
            
            // Initial greeting
            this.addMessage('assistant', "Hi! I'm your Be Well form assistant. I'll help you fill out your comprehensive chiropractic intake form. This will take about 15-20 minutes and covers everything from basic information to your health history, lifestyle, and wellness goals. Ready to get started?");
            
            // Add quick yes/no options
            this.showQuickOptions(['Yes, let\'s start!', 'I have questions first']);
            
            this.input.focus();
        }

        closeAssistant() {
            this.isActive = false;
            this.overlay.style.display = 'none';
            
            // Show completion status if form was partially filled
            if (this.currentFieldIndex > 0) {
                const completed = Math.round((this.currentFieldIndex / this.activeFields.length) * 100);
                if (completed < 100) {
                    alert(`You've completed ${completed}% of the form. Your progress has been saved in the form fields.`);
                }
            }
        }

        addMessage(type, content) {
            const messageDiv = document.createElement('div');
            messageDiv.className = `form-ai-message form-ai-message-${type}`;
            
            if (type === 'assistant') {
                messageDiv.innerHTML = `
                    <div class="message-avatar">🤖</div>
                    <div class="message-content">${content}</div>
                `;
            } else {
                messageDiv.innerHTML = `
                    <div class="message-content">${content}</div>
                `;
            }
            
            this.messagesEl.appendChild(messageDiv);
            this.scrollToBottom();
        }

        showQuickOptions(options) {
            this.quickOptions.innerHTML = options.map((opt, index) => 
                `<button class="quick-option-btn" data-option="${index}">${opt}</button>`
            ).join('');
            this.quickOptions.style.display = 'flex';
            
            // Add event listeners to quick option buttons
            this.quickOptions.querySelectorAll('.quick-option-btn').forEach((btn, index) => {
                btn.addEventListener('click', () => this.quickResponse(options[index]));
            });
        }

        hideQuickOptions() {
            this.quickOptions.style.display = 'none';
        }

        quickResponse(response) {
            this.input.value = response;
            this.sendMessage();
        }

        sendMessage() {
            const message = this.input.value.trim();
            if (!message) return;

            // Add user message
            this.addMessage('user', message);
            this.input.value = '';
            this.hideQuickOptions();

            // Process response
            this.processResponse(message);
        }

        async processResponse(response) {
            // Show typing indicator
            this.showTyping();

            // Simulate processing time
            await this.delay(800);

            this.hideTyping();

            // Handle initial confirmation
            if (this.currentFieldIndex === 0 && response.toLowerCase().includes('question')) {
                this.addMessage('assistant', "Of course! I'm here to help. You can ask me anything about the form or the process. What would you like to know?");
                return;
            }

            if (this.currentFieldIndex === 0) {
                this.addMessage('assistant', "Perfect! Let's begin. I'll guide you through each section. You can skip any non-required fields by saying 'skip' or 'none'.");
                await this.delay(500);
                this.askNextQuestion();
                return;
            }

            // Process field response
            const currentField = this.activeFields[this.currentFieldIndex - 1];
            if (!currentField) return;

            // Check if user wants to skip
            if (response.toLowerCase() === 'skip' && !currentField.required) {
                this.formData[currentField.id] = '';
                this.addMessage('assistant', 'Skipped.');
                await this.delay(500);
                this.handleConditionalFields(currentField.id, '');
                this.updateProgress();
                this.askNextQuestion();
                return;
            }

            // Validate and fill field
            let isValid = true;
            let processedValue = response;

            // Check for skip phrases
            if (!currentField.required && currentField.skipIfEmpty && currentField.skipIfEmpty.includes(response.toLowerCase())) {
                processedValue = '';
                isValid = true;
            } else if (currentField.parse) {
                processedValue = currentField.parse(response);
                isValid = processedValue !== null;
            } else if (currentField.validation) {
                isValid = currentField.validation.test(response);
            } else if (currentField.type === 'number') {
                const num = parseFloat(response);
                if (!isNaN(num)) {
                    if (currentField.min !== undefined && num < currentField.min) isValid = false;
                    if (currentField.max !== undefined && num > currentField.max) isValid = false;
                    processedValue = num;
                } else {
                    isValid = false;
                }
            } else if (currentField.type === 'select' && currentField.options) {
                // Check if response matches one of the options (case-insensitive)
                const matched = currentField.options.find(opt => 
                    opt.toLowerCase() === response.toLowerCase()
                );
                if (matched) {
                    processedValue = matched;
                } else {
                    isValid = false;
                }
            }

            if (!isValid) {
                this.addMessage('assistant', currentField.error || 'I didn\'t quite get that. Could you please try again?');
                if (currentField.options) {
                    this.showQuickOptions(currentField.options);
                }
                return;
            }

            // Fill the form field - check main ID and alternatives
            let formElement = document.getElementById(currentField.id) || 
                             document.querySelector(`[name="${currentField.id}"]`);
            
            // Check alternative IDs if main ID not found
            if (!formElement && currentField.altIds) {
                for (const altId of currentField.altIds) {
                    formElement = document.getElementById(altId) || 
                                 document.querySelector(`[name="${altId}"]`);
                    if (formElement) break;
                }
            }
            
            if (formElement) {
                if (formElement.type === 'checkbox') {
                    formElement.checked = processedValue === 'Yes' || processedValue === 'true';
                } else if (formElement.type === 'radio') {
                    const radioButton = document.querySelector(`input[name="${currentField.id}"][value="${processedValue}"]`);
                    if (radioButton) radioButton.checked = true;
                } else {
                    formElement.value = processedValue;
                }
                formElement.classList.add('ai-filled');
                
                // Trigger change event
                formElement.dispatchEvent(new Event('change', { bubbles: true }));
                formElement.dispatchEvent(new Event('input', { bubbles: true }));
            } else {
                console.warn('Form AI Assistant: Could not find field:', currentField.id);
            }

            // Store in form data
            this.formData[currentField.id] = processedValue;

            // Show confirmation
            const confirmations = ['Got it!', 'Perfect!', 'Great!', 'Excellent!', 'Thank you!'];
            this.addMessage('assistant', confirmations[Math.floor(Math.random() * confirmations.length)]);

            // Handle conditional fields
            this.handleConditionalFields(currentField.id, processedValue);

            // Update progress
            this.updateProgress();

            // Ask next question
            await this.delay(500);
            this.askNextQuestion();
        }

        handleConditionalFields(fieldId, value) {
            // Find conditional fields that depend on this field
            const conditionalFields = this.formFields.filter(field => 
                field.conditional && 
                field.conditional.field === fieldId
            );

            conditionalFields.forEach(field => {
                const shouldInclude = field.conditional.value === value;
                const currentIndex = this.activeFields.findIndex(f => f.id === field.id);
                
                if (shouldInclude && currentIndex === -1) {
                    // Add field to active fields at the right position
                    const originalIndex = this.formFields.findIndex(f => f.id === field.id);
                    let insertIndex = this.currentFieldIndex;
                    
                    // Find the best position to insert
                    for (let i = this.currentFieldIndex; i < this.activeFields.length; i++) {
                        const activeFieldOriginalIndex = this.formFields.findIndex(f => f.id === this.activeFields[i].id);
                        if (activeFieldOriginalIndex > originalIndex) {
                            insertIndex = i;
                            break;
                        }
                    }
                    
                    this.activeFields.splice(insertIndex, 0, field);
                } else if (!shouldInclude && currentIndex !== -1) {
                    // Remove field from active fields
                    this.activeFields.splice(currentIndex, 1);
                }
            });
        }

        askNextQuestion() {
            if (this.currentFieldIndex >= this.activeFields.length) {
                this.completeForm();
                return;
            }

            const field = this.activeFields[this.currentFieldIndex];
            
            // Add section headers for better context
            const sectionHeaders = {
                'first_name': '📋 Let\'s start with your basic information.',
                'emergency_contact_name': '🚨 Now I need your emergency contact information.',
                'occupation': '💼 Let\'s talk about your work and goals.',
                'has_previous_plans': '🎯 Now let\'s discuss your motivation and mindset.',
                'preferred_communication': '📞 How would you like us to communicate?',
                'focus_areas': '🏥 Let\'s review your health history.',
                'medical_diagnoses': '💊 Tell me about your medications and supplements.',
                'wake_time': '😴 Let\'s discuss your sleep patterns.',
                'smoking_tobacco': '🚬 Now some questions about lifestyle habits.',
                'commute_morning': '🥗 Let\'s talk about your nutrition.',
                'current_exercise_routine': '💪 Tell me about your fitness routine.',
                'has_recent_symptoms': '🧬 Let\'s discuss hormone and metabolic function.',
                'mental_emotional_health': '🧠 How\'s your mental and emotional well-being?',
                'has_financial_constraints': '📊 Just a couple of logistical questions.',
                'other_info': '📝 Almost done! Any final information?'
            };

            if (sectionHeaders[field.id]) {
                this.addMessage('assistant', sectionHeaders[field.id]);
                setTimeout(() => {
                    this.addMessage('assistant', field.question);
                    if (field.options) {
                        this.showQuickOptions(field.options);
                    }
                }, 1000);
            } else {
                this.addMessage('assistant', field.question);
                if (field.options) {
                    this.showQuickOptions(field.options);
                }
            }

            this.currentFieldIndex++;
        }

        completeForm() {
            this.addMessage('assistant', "🎉 Excellent! I've helped you complete the comprehensive chiropractic intake form!");
            
            setTimeout(() => {
                this.addMessage('assistant', "I've filled in all the information you provided. Please review the form below and:");
                
                setTimeout(() => {
                    this.addMessage('assistant', "1. Upload any required documents (insurance cards, bloodwork)\n2. Review and sign the consent forms\n3. Add your electronic signature at the bottom\n4. Click 'Submit' when everything looks good");
                    
                    setTimeout(() => {
                        this.closeAssistant();
                        
                        // Scroll to first empty required field or submit button
                        const emptyRequired = document.querySelector('input[required]:invalid, select[required]:invalid, textarea[required]:invalid');
                        if (emptyRequired) {
                            emptyRequired.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            emptyRequired.focus();
                        } else {
                            const submitBtn = document.querySelector('button[type="submit"]');
                            if (submitBtn) {
                                submitBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                submitBtn.classList.add('highlight-submit');
                            }
                        }
                    }, 3000);
                }, 1500);
            }, 1000);
        }

        updateProgress() {
            const progress = (this.currentFieldIndex / this.activeFields.length) * 100;
            this.progressBar.style.width = `${progress}%`;
            this.progressText.textContent = `${Math.round(progress)}% complete`;
        }

        showTyping() {
            const typingDiv = document.createElement('div');
            typingDiv.className = 'form-ai-message form-ai-message-assistant typing-indicator';
            typingDiv.id = 'typingIndicator';
            typingDiv.innerHTML = `
                <div class="message-avatar">🤖</div>
                <div class="message-content">
                    <div class="typing-dots">
                        <span></span><span></span><span></span>
                    </div>
                </div>
            `;
            this.messagesEl.appendChild(typingDiv);
            this.scrollToBottom();
        }

        hideTyping() {
            const typing = document.getElementById('typingIndicator');
            if (typing) typing.remove();
        }

        scrollToBottom() {
            this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
        }

        delay(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }
    }

    // Initialize and make globally available
    window.formAI = new FormAIAssistant();

    // Log initialization
    console.log('Form AI Assistant initialized for:', currentPath);

})();