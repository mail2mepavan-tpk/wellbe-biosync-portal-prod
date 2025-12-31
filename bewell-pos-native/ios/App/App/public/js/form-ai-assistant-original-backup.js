/**
 * Form AI Assistant - Helps users fill out forms through conversational interface
 * Version: 1.0.0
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
            // Map chiropractic form fields
            this.formFields = [
                // Basic Information
                {
                    id: 'firstName',
                    altIds: ['first-name'],
                    question: "Let's start with your first name. What should I call you?",
                    type: 'text',
                    required: true,
                    validation: /^[a-zA-Z\s'-]{2,}$/,
                    error: "Please enter a valid first name"
                },
                {
                    id: 'lastName',
                    altIds: ['last-name'],
                    question: "Thanks! And your last name?",
                    type: 'text',
                    required: true,
                    validation: /^[a-zA-Z\s'-]{2,}$/,
                    error: "Please enter a valid last name"
                },
                {
                    id: 'dob',
                    question: "What's your date of birth? You can type it like MM/DD/YYYY or Month Day, Year.",
                    type: 'date',
                    required: true,
                    parse: this.parseDate,
                    error: "Please enter a valid date"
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
                    id: 'phone',
                    question: "What's the best phone number to reach you at?",
                    type: 'tel',
                    required: true,
                    parse: this.parsePhone,
                    validation: /^[\d\s\(\)\-\+\.]{10,}$/,
                    error: "Please enter a valid phone number"
                },
                {
                    id: 'address1',
                    question: "What's your home address?",
                    type: 'text',
                    required: true
                },
                {
                    id: 'city',
                    question: "Which city do you live in?",
                    type: 'text',
                    required: true
                },
                {
                    id: 'state',
                    question: "And the state?",
                    type: 'text',
                    required: true,
                    parse: this.parseState
                },
                {
                    id: 'zip',
                    question: "What's your ZIP code?",
                    type: 'text',
                    required: true,
                    validation: /^\d{5}(-\d{4})?$/,
                    error: "Please enter a valid ZIP code"
                },
                {
                    id: 'emergency-name',
                    question: "Who should we contact in case of emergency? Please provide their full name.",
                    type: 'text',
                    required: true
                },
                {
                    id: 'emergency-phone',
                    question: "And what's the best phone number for your emergency contact?",
                    type: 'tel',
                    required: true,
                    parse: this.parsePhone,
                    validation: /^[\d\s\(\)\-\+\.]{10,}$/,
                    error: "Please enter a valid phone number"
                }
            ];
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
                'michigan': 'MI', 'mi': 'MI',
                'ohio': 'OH', 'oh': 'OH',
                'illinois': 'IL', 'il': 'IL',
                // Add more as needed
            };
            const lower = input.toLowerCase().trim();
            return states[lower] || input.toUpperCase();
        }

        startAIAssistant() {
            this.isActive = true;
            this.currentFieldIndex = 0;
            this.overlay.style.display = 'flex';
            this.messagesEl.innerHTML = '';
            
            // Initial greeting
            this.addMessage('assistant', "Hi! I'm your Be Well form assistant. I'll help you fill out your chiropractic intake form step by step. This usually takes about 5-10 minutes. Ready to get started?");
            
            // Add quick yes/no options
            this.showQuickOptions(['Yes, let\'s start!', 'I have questions first']);
            
            this.input.focus();
        }

        closeAssistant() {
            this.isActive = false;
            this.overlay.style.display = 'none';
            
            // Show completion status if form was partially filled
            if (this.currentFieldIndex > 0) {
                const completed = Math.round((this.currentFieldIndex / this.formFields.length) * 100);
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
                this.addMessage('assistant', "Perfect! Let's begin with some basic information.");
                await this.delay(500);
                this.askNextQuestion();
                return;
            }

            // Process field response
            const currentField = this.formFields[this.currentFieldIndex - 1];
            if (!currentField) return;

            // Validate and fill field
            let isValid = true;
            let processedValue = response;

            // Check for skip phrases
            if (currentField.skipIfEmpty && currentField.skipIfEmpty.includes(response.toLowerCase())) {
                processedValue = '';
                isValid = true;
            } else if (currentField.parse) {
                processedValue = currentField.parse(response);
                isValid = processedValue !== null;
            } else if (currentField.validation) {
                isValid = currentField.validation.test(response);
            }

            if (!isValid) {
                this.addMessage('assistant', currentField.error || 'I didn\'t quite get that. Could you please try again?');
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
                formElement.value = processedValue;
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

            // Handle follow-up questions
            if (currentField.followUp && currentField.followUp[processedValue.toLowerCase()]) {
                // Add follow-up questions to the queue
                const followUps = currentField.followUp[processedValue.toLowerCase()];
                this.formFields.splice(this.currentFieldIndex, 0, ...followUps);
            }

            // Update progress
            this.updateProgress();

            // Ask next question
            await this.delay(500);
            this.askNextQuestion();
        }

        askNextQuestion() {
            if (this.currentFieldIndex >= this.formFields.length) {
                this.completeForm();
                return;
            }

            const field = this.formFields[this.currentFieldIndex];
            this.addMessage('assistant', field.question);

            // Show quick options if available
            if (field.options) {
                this.showQuickOptions(field.options);
            }

            this.currentFieldIndex++;
        }

        completeForm() {
            this.addMessage('assistant', "🎉 Excellent! I've filled out all the basic information for your chiropractic intake form.");
            
            setTimeout(() => {
                this.addMessage('assistant', "Please review the form below and complete any additional sections I couldn't fill (like uploading insurance cards or signing consents). When you're ready, click the 'Submit' button at the bottom of the form.");
                
                setTimeout(() => {
                    this.closeAssistant();
                    
                    // Scroll to submit button
                    const submitBtn = document.querySelector('button[type="submit"]');
                    if (submitBtn) {
                        submitBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        submitBtn.classList.add('highlight-submit');
                    }
                }, 2000);
            }, 1000);
        }

        updateProgress() {
            const progress = (this.currentFieldIndex / this.formFields.length) * 100;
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