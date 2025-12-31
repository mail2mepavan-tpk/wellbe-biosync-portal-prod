/**
 * Chiropractic Form AI Assistant - Simplified Version
 * Matches the actual chiropractic intake form fields
 * Shows review before submission
 * Version: 1.0.0
 */

(function() {
    'use strict';

    // Only run on chiropractic forms
    if (!window.location.pathname.includes('chiropractic-intake')) {
        console.log('Chiropractic AI: Not on chiropractic form page, skipping');
        return;
    }
    
    console.log('Chiropractic Form AI: Initializing...');

    class ChiropracticFormAI {
        constructor() {
            this.formData = {};
            this.currentSection = 0;
            this.sections = [
                {
                    name: 'Personal Information',
                    fields: [
                        { id: 'firstName', question: "What's your first name?", type: 'text', required: true },
                        { id: 'lastName', question: "What's your last name?", type: 'text', required: true },
                        { id: 'phone', question: "What's your mobile phone number?", type: 'tel', required: true },
                        { id: 'email', question: "What's your email address?", type: 'email', required: true },
                        { id: 'dob', question: "What's your date of birth?", type: 'date', required: true },
                        { id: 'sex', question: "What's your biological sex?", type: 'select', options: ['male', 'female', 'other'] },
                        { id: 'address1', question: "What's your street address?", type: 'text' },
                        { id: 'city', question: "What city do you live in?", type: 'text' },
                        { id: 'state', question: "What state?", type: 'select', options: ['MI', 'OH', 'CA', 'NY', 'TX'] },
                        { id: 'zip', question: "What's your ZIP code?", type: 'text' },
                        { id: 'preferredLocation', question: "Which clinic location do you prefer?", type: 'select', 
                          options: ['Birmingham', 'Berkley', 'UWM'], required: true },
                        { id: 'firstVisit', question: "Is this your first visit to a Be Well Center?", type: 'select',
                          options: ['Yes', 'No'], required: true }
                    ]
                },
                {
                    name: 'Symptoms',
                    fields: [
                        { id: 'primaryComplaint', question: "What's your main reason for visiting us today?", type: 'textarea', required: true },
                        { id: 'painLevel', question: "On a scale of 1-10, how would you rate your pain?", type: 'number', min: 1, max: 10 },
                        { id: 'painFrequency', question: "How often do you experience this pain?", type: 'select', 
                          options: ['Constant', 'Daily', 'Weekly', 'Occasional'] },
                        { id: 'dateStarted', question: "When did this problem start? (e.g., '3 months ago')", type: 'text' }
                    ]
                },
                {
                    name: 'Medical History',
                    fields: [
                        { id: 'currentMedications', question: "Are you currently taking any medications? (List them or type 'none')", type: 'textarea' },
                        { id: 'allergies', question: "Do you have any allergies? (List them or type 'none')", type: 'textarea' },
                        { id: 'previousChiro', question: "Have you been to a chiropractor before?", type: 'select', options: ['Yes', 'No'] }
                    ]
                },
                {
                    name: 'Insurance',
                    fields: [
                        { id: 'hasInsurance', question: "Do you have health insurance?", type: 'select', options: ['Yes', 'No'], required: true },
                        { id: 'insuranceCompany', question: "What's your insurance company name?", type: 'text', conditional: 'hasInsurance:Yes' },
                        { id: 'policyNumber', question: "What's your policy number?", type: 'text', conditional: 'hasInsurance:Yes' }
                    ]
                },
                {
                    name: 'Consent Forms',
                    fields: [
                        { id: 'reviewConsent', question: "I need to review several important consent forms with you. Are you ready to proceed?", type: 'select', options: ['Yes, I\'m ready', 'I have questions'], required: true },
                        { id: 'treatmentConsent', question: "TREATMENT CONSENT: You've just reviewed our Terms of Acceptance which explain that chiropractic care focuses on correcting vertebral subluxations. Do you understand and agree to these terms? (Type 'Yes' to agree)", type: 'text', required: true },
                        { id: 'minorConsent', question: "Are you completing this form for a minor child?", type: 'select', options: ['No', 'Yes'], required: true },
                        { id: 'minorName', question: "What is the minor's full name?", type: 'text', conditional: 'minorConsent:Yes' },
                        { id: 'marketingOptIn', question: "Would you like to receive marketing communications from Be Well (optional)?", type: 'select', options: ['Yes', 'No'] },
                        { id: 'legalFinancial', question: "LEGAL & FINANCIAL: You've reviewed our Assignment and Authorization, HIPAA consent, and financial responsibility terms. Do you agree to all these terms? (Type 'Yes' to agree)", type: 'text', required: true },
                        { id: 'legalCase', question: "Is your condition related to a legal case?", type: 'select', options: ['No', 'Yes'], required: true },
                        { id: 'caseType', question: "What type of legal case?", type: 'select', options: ['Auto Accident', 'Work Injury', 'Personal Injury', 'Other'], conditional: 'legalCase:Yes' },
                        { id: 'attorneyInfo', question: "Please provide your attorney's name and phone (optional)", type: 'text', conditional: 'legalCase:Yes' },
                        { id: 'consentSignature', question: "Please type your full name as your electronic signature for all consent forms", type: 'text', required: true }
                    ]
                }
            ];
            this.currentFieldIndex = 0;
            this.init();
        }

        init() {
            console.log('Chiropractic AI: Setting up...');
            this.addAIButton();
            this.createChatInterface();
            console.log('Chiropractic AI: Setup complete');
        }

        addAIButton() {
            // DISABLED - AI button hidden due to form field mapping issues
            // See IT Ideas & Improvements page for details
            return;
            
            const container = document.querySelector('.form-container') || document.querySelector('form');
            if (!container) {
                console.error('Chiropractic AI: Could not find container to add button');
                return;
            }
            console.log('Chiropractic AI: Adding AI button to form');

            const button = document.createElement('div');
            button.innerHTML = `
                <div style="text-align: center; margin-bottom: 20px;">
                    <p style="color: #666; margin-bottom: 10px;">Need help filling out this form?</p>
                    <button type="button" class="ai-assist-btn" style="
                        background: #3e5b3d;
                        color: white;
                        padding: 12px 24px;
                        border: none;
                        border-radius: 25px;
                        font-size: 16px;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        gap: 8px;
                    ">
                        <span>🤖</span>
                        <span>Fill with AI Assistant</span>
                    </button>
                </div>
            `;

            container.parentNode.insertBefore(button, container);
            button.querySelector('.ai-assist-btn').addEventListener('click', () => this.start());
        }

        createChatInterface() {
            const chatHTML = `
                <div class="ai-chat-overlay" id="aiChatOverlay" style="
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0,0,0,0.8);
                    z-index: 9999;
                    display: none;
                    justify-content: center;
                    align-items: center;
                ">
                    <div class="ai-chat-container" style="
                        background: white;
                        width: 90%;
                        max-width: 500px;
                        height: 80vh;
                        border-radius: 10px;
                        display: flex;
                        flex-direction: column;
                        overflow: hidden;
                    ">
                        <div class="ai-chat-header" style="
                            background: #3e5b3d;
                            color: white;
                            padding: 20px;
                            display: flex;
                            justify-content: space-between;
                            align-items: center;
                        ">
                            <h3 style="margin: 0;">Be Well Form Assistant</h3>
                            <button id="aiCloseBtn" style="
                                background: none;
                                border: none;
                                color: white;
                                font-size: 24px;
                                cursor: pointer;
                            ">×</button>
                        </div>

                        <div class="ai-progress" style="
                            background: #f0f0f0;
                            height: 4px;
                            position: relative;
                        ">
                            <div id="aiProgressBar" style="
                                background: #3e5b3d;
                                height: 100%;
                                width: 0%;
                                transition: width 0.3s;
                            "></div>
                        </div>

                        <div id="aiMessages" style="
                            flex: 1;
                            overflow-y: auto;
                            padding: 20px;
                        "></div>

                        <div class="ai-input-area" style="
                            padding: 20px;
                            border-top: 1px solid #eee;
                        ">
                            <div id="aiQuickOptions" style="
                                display: flex;
                                gap: 10px;
                                margin-bottom: 10px;
                                flex-wrap: wrap;
                            "></div>
                            <div style="display: flex; gap: 10px;">
                                <input id="aiInput" type="text" style="
                                    flex: 1;
                                    padding: 10px;
                                    border: 1px solid #ddd;
                                    border-radius: 5px;
                                " placeholder="Type your answer...">
                                <button id="aiSendBtn" style="
                                    background: #3e5b3d;
                                    color: white;
                                    border: none;
                                    padding: 10px 20px;
                                    border-radius: 5px;
                                    cursor: pointer;
                                ">Send</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', chatHTML);
            
            // Setup event listeners
            document.getElementById('aiCloseBtn').addEventListener('click', () => this.close());
            document.getElementById('aiSendBtn').addEventListener('click', () => this.handleResponse());
            document.getElementById('aiInput').addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.handleResponse();
            });
        }

        start() {
            document.getElementById('aiChatOverlay').style.display = 'flex';
            this.currentSection = 0;
            this.currentFieldIndex = 0;
            this.formData = {};
            this.askNextQuestion();
        }

        close() {
            document.getElementById('aiChatOverlay').style.display = 'none';
        }

        getCurrentField() {
            if (this.currentSection >= this.sections.length) return null;
            const section = this.sections[this.currentSection];
            if (this.currentFieldIndex >= section.fields.length) return null;
            return section.fields[this.currentFieldIndex];
        }

        askNextQuestion() {
            const field = this.getCurrentField();
            if (!field) {
                // All done - show review
                this.showReview();
                return;
            }

            // Check if field has conditional display
            if (field.conditional) {
                const [condField, condValue] = field.conditional.split(':');
                if (this.formData[condField] !== condValue) {
                    // Skip this field
                    this.currentFieldIndex++;
                    this.askNextQuestion();
                    return;
                }
            }

            // Update progress
            const totalFields = this.sections.reduce((sum, s) => sum + s.fields.length, 0);
            const currentField = this.sections.slice(0, this.currentSection)
                .reduce((sum, s) => sum + s.fields.length, 0) + this.currentFieldIndex;
            const progress = (currentField / totalFields) * 100;
            document.getElementById('aiProgressBar').style.width = progress + '%';

            // Show question
            this.addMessage(field.question, 'ai');
            
            // Show consent form content for specific questions
            if (field.id === 'treatmentConsent') {
                this.addMessage(`
                    <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 10px 0; font-size: 14px;">
                        <strong>Terms of Acceptance Summary:</strong><br><br>
                        • Chiropractic care focuses on correcting vertebral subluxations<br>
                        • We do not diagnose or treat diseases<br>
                        • Our objective is to eliminate interference to your body's innate wisdom<br>
                        • Treatment is through specific spinal adjustments<br><br>
                        <em>The full terms are displayed in the form for your review.</em>
                    </div>
                `, 'ai');
            } else if (field.id === 'legalFinancial') {
                this.addMessage(`
                    <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 10px 0; font-size: 14px;">
                        <strong>Legal & Financial Terms Summary:</strong><br><br>
                        • You assign insurance benefits directly to Be Well<br>
                        • You're financially responsible for all charges<br>
                        • We may use your health information for treatment and billing<br>
                        • You have rights under HIPAA regarding your information<br>
                        • You agree to pay any amounts not covered by insurance<br><br>
                        <em>The full agreements are displayed in the form for your review.</em>
                    </div>
                `, 'ai');
            }

            // Show quick options if applicable
            const quickOptions = document.getElementById('aiQuickOptions');
            quickOptions.innerHTML = '';
            
            if (field.type === 'select' && field.options) {
                field.options.forEach(option => {
                    const btn = document.createElement('button');
                    btn.textContent = option;
                    btn.style.cssText = `
                        padding: 8px 16px;
                        border: 1px solid #3e5b3d;
                        background: white;
                        color: #3e5b3d;
                        border-radius: 20px;
                        cursor: pointer;
                    `;
                    btn.onclick = () => {
                        document.getElementById('aiInput').value = option;
                        this.handleResponse();
                    };
                    quickOptions.appendChild(btn);
                });
            }

            // Set input type
            const input = document.getElementById('aiInput');
            input.type = field.type === 'date' ? 'date' : 
                        field.type === 'number' ? 'number' :
                        field.type === 'tel' ? 'tel' :
                        field.type === 'email' ? 'email' : 'text';
            
            if (field.min) input.min = field.min;
            if (field.max) input.max = field.max;
            
            input.focus();
        }

        handleResponse() {
            const input = document.getElementById('aiInput');
            const value = input.value.trim();
            const field = this.getCurrentField();

            if (!value && field.required) {
                this.addMessage("This field is required. Please provide an answer.", 'error');
                return;
            }

            // Store the response
            if (value) {
                this.formData[field.id] = value;
                this.addMessage(value, 'user');
            }

            // Clear input
            input.value = '';
            input.type = 'text'; // Reset type

            // Move to next field
            this.currentFieldIndex++;
            if (this.currentFieldIndex >= this.sections[this.currentSection].fields.length) {
                this.currentSection++;
                this.currentFieldIndex = 0;
            }

            // Ask next question
            setTimeout(() => this.askNextQuestion(), 500);
        }

        addMessage(text, type) {
            const messagesEl = document.getElementById('aiMessages');
            const message = document.createElement('div');
            message.style.cssText = `
                margin-bottom: 15px;
                padding: 10px 15px;
                border-radius: 10px;
                max-width: 80%;
                ${type === 'ai' ? 'margin-right: auto; background: #f0f0f0;' : ''}
                ${type === 'user' ? 'margin-left: auto; background: #3e5b3d; color: white;' : ''}
                ${type === 'error' ? 'margin-right: auto; background: #fee; color: #c00;' : ''}
            `;
            
            // Check if text contains HTML
            if (text.includes('<') && text.includes('>')) {
                message.innerHTML = text;
            } else {
                message.textContent = text;
            }
            
            messagesEl.appendChild(message);
            messagesEl.scrollTop = messagesEl.scrollHeight;
        }

        showReview() {
            const messagesEl = document.getElementById('aiMessages');
            messagesEl.innerHTML = '<h3>Review Your Information</h3>';

            // Show all collected data organized by section
            this.sections.forEach(section => {
                const sectionData = section.fields
                    .filter(field => this.formData[field.id])
                    .map(field => {
                        return `<strong>${field.question}</strong><br>${this.formData[field.id]}`;
                    });

                if (sectionData.length > 0) {
                    messagesEl.innerHTML += `
                        <div style="margin-bottom: 20px;">
                            <h4 style="color: #3e5b3d; margin-bottom: 10px;">${section.name}</h4>
                            <div style="background: #f8f9fa; padding: 15px; border-radius: 5px;">
                                ${sectionData.join('<br><br>')}
                            </div>
                        </div>
                    `;
                }
            });

            // Add submit button
            messagesEl.innerHTML += `
                <div style="margin-top: 30px; text-align: center;">
                    <button id="aiSubmitBtn" style="
                        background: #3e5b3d;
                        color: white;
                        padding: 15px 30px;
                        border: none;
                        border-radius: 5px;
                        font-size: 16px;
                        cursor: pointer;
                    ">Submit Form</button>
                    <button id="aiEditBtn" style="
                        background: white;
                        color: #3e5b3d;
                        padding: 15px 30px;
                        border: 1px solid #3e5b3d;
                        border-radius: 5px;
                        font-size: 16px;
                        cursor: pointer;
                        margin-left: 10px;
                    ">Edit Answers</button>
                </div>
            `;

            // Hide input area
            document.querySelector('.ai-input-area').style.display = 'none';

            // Add submit handler
            document.getElementById('aiSubmitBtn').addEventListener('click', () => {
                this.fillAndSubmitForm();
            });

            document.getElementById('aiEditBtn').addEventListener('click', () => {
                // Just close the AI and let them edit the form directly
                this.fillAndSubmitForm();
                alert('You can now edit any field directly in the form. The AI has filled in your answers.');
            });
        }

        fillAndSubmitForm() {
            console.log('Filling form with data:', this.formData);
            
            // Fill the actual form with collected data
            Object.keys(this.formData).forEach(aiFieldId => {
                // The form uses the same IDs as our AI fields, so we can use them directly
                const field = document.getElementById(aiFieldId);
                
                if (field) {
                    console.log(`Filling field ${aiFieldId} with value:`, this.formData[aiFieldId]);
                    field.value = this.formData[aiFieldId];
                    // Trigger change event
                    field.dispatchEvent(new Event('change', { bubbles: true }));
                    field.dispatchEvent(new Event('input', { bubbles: true }));
                } else {
                    console.warn(`Could not find field with id: ${aiFieldId}`);
                }
            });

            // Handle special field mappings
            // The pain frequency field doesn't exist in the actual form, so skip it
            if (this.formData.painFrequency) {
                console.log('Note: painFrequency field not in actual form, skipping');
            }
            
            // Handle dateStarted -> problem_start_date mapping
            if (this.formData.dateStarted) {
                const dateStartedField = document.getElementById('dateStarted');
                if (dateStartedField) {
                    dateStartedField.value = this.formData.dateStarted;
                    dateStartedField.dispatchEvent(new Event('change', { bubbles: true }));
                } else {
                    console.warn('Could not find dateStarted field');
                }
            }
            
            // Handle medications field (form uses "medications" not "current_medications")
            if (this.formData.currentMedications) {
                const medicationsField = document.getElementById('medications') || document.querySelector('[name="medications"]');
                if (medicationsField) {
                    medicationsField.value = this.formData.currentMedications;
                    medicationsField.dispatchEvent(new Event('change', { bubbles: true }));
                } else {
                    console.warn('Could not find medications field');
                }
            }
            
            // Handle previousChiro field
            if (this.formData.previousChiro) {
                const prevChiroSelect = document.getElementById('previousChiropractor');
                if (prevChiroSelect && this.formData.previousChiro === 'Yes') {
                    // The form has a text input for previous chiropractor name, not a Yes/No
                    prevChiroSelect.value = 'Previous chiropractor';
                } else {
                    console.log('Previous chiropractor field is a text field, not Yes/No');
                }
            }

            // Handle minor name if provided
            if (this.formData.minorName) {
                const minorNameField = document.querySelector('input[name="minor_name"]');
                if (minorNameField) {
                    minorNameField.value = this.formData.minorName;
                    minorNameField.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }

            // Handle legal case fields
            if (this.formData.legalCase) {
                const legalCaseField = document.getElementById('legalCase');
                if (legalCaseField) {
                    legalCaseField.value = this.formData.legalCase.toLowerCase();
                    legalCaseField.dispatchEvent(new Event('change', { bubbles: true }));
                    
                    // If yes, handle additional legal fields
                    if (this.formData.legalCase === 'Yes' && this.formData.attorneyInfo) {
                        // Parse attorney info if provided (e.g., "John Doe (555) 123-4567")
                        const attorneyParts = this.formData.attorneyInfo.match(/^(.*?)\s*(\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})?$/);
                        if (attorneyParts) {
                            const attorneyNameField = document.getElementById('attorneyName');
                            const attorneyPhoneField = document.getElementById('attorneyPhone');
                            
                            if (attorneyNameField && attorneyParts[1]) {
                                attorneyNameField.value = attorneyParts[1].trim();
                                attorneyNameField.dispatchEvent(new Event('change', { bubbles: true }));
                            }
                            
                            if (attorneyPhoneField && attorneyParts[2]) {
                                attorneyPhoneField.value = attorneyParts[2].trim();
                                attorneyPhoneField.dispatchEvent(new Event('change', { bubbles: true }));
                            }
                        }
                    }
                    
                    // Handle case type
                    if (this.formData.caseType) {
                        const caseTypeField = document.getElementById('caseType');
                        if (caseTypeField) {
                            const caseTypeMap = {
                                'Auto Accident': 'auto_accident',
                                'Work Injury': 'work_injury',
                                'Personal Injury': 'personal_injury',
                                'Other': 'other'
                            };
                            caseTypeField.value = caseTypeMap[this.formData.caseType] || 'other';
                            caseTypeField.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    }
                }
            }

            // Handle marketing consent
            if (this.formData.marketingOptIn) {
                const marketingCheckboxes = document.querySelectorAll('#marketingConsent');
                marketingCheckboxes.forEach(checkbox => {
                    checkbox.checked = this.formData.marketingOptIn === 'Yes';
                    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
                });
            }

            // Handle consent checkboxes
            if (this.formData.treatmentConsent && this.formData.treatmentConsent.toLowerCase() === 'yes') {
                // Check the treatment consent checkbox
                const treatmentConsent = document.getElementById('treatmentConsentAgree');
                if (treatmentConsent) {
                    treatmentConsent.checked = true;
                    treatmentConsent.dispatchEvent(new Event('change', { bubbles: true }));
                } else {
                    console.warn('Could not find treatmentConsentAgree checkbox');
                }
            }

            if (this.formData.legalFinancial && this.formData.legalFinancial.toLowerCase() === 'yes') {
                // Check the legal/financial agreement checkbox
                const legalFinancialAgree = document.getElementById('legalFinancialAgree');
                if (legalFinancialAgree) {
                    legalFinancialAgree.checked = true;
                    legalFinancialAgree.dispatchEvent(new Event('change', { bubbles: true }));
                } else {
                    console.warn('Could not find legalFinancialAgree checkbox');
                }
            }

            // Fill signature fields
            if (this.formData.consentSignature) {
                // Fill treatment consent signature
                const treatmentSig = document.getElementById('treatmentConsentSignature');
                if (treatmentSig) {
                    treatmentSig.value = this.formData.consentSignature;
                    treatmentSig.dispatchEvent(new Event('change', { bubbles: true }));
                } else {
                    console.warn('Could not find treatmentConsentSignature field');
                }
                
                // Fill legal/financial signature
                const legalSig = document.getElementById('legalFinancialSignature');
                if (legalSig) {
                    legalSig.value = this.formData.consentSignature;
                    legalSig.dispatchEvent(new Event('change', { bubbles: true }));
                } else {
                    console.warn('Could not find legalFinancialSignature field');
                }
                
                // Fill consent date
                const today = new Date().toISOString().split('T')[0];
                const consentDate = document.getElementById('consentDate');
                if (consentDate) {
                    consentDate.value = today;
                    consentDate.dispatchEvent(new Event('change', { bubbles: true }));
                } else {
                    console.warn('Could not find consentDate field');
                }
            }

            // Close AI assistant
            this.close();

            // Show success message
            alert('Form has been filled with your information. Please review and click the submit button to complete your submission.');

            // If there's a multistep form, go to review step
            const reviewStep = document.querySelector('[data-step="7"]');
            if (reviewStep) {
                // Activate review step
                document.querySelectorAll('.form-step').forEach(step => step.classList.remove('active'));
                reviewStep.classList.add('active');
                
                // Update progress bar
                document.querySelectorAll('.progress-step').forEach(step => step.classList.add('completed'));
                
                // Scroll to top
                window.scrollTo(0, 0);
            }
        }
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => new ChiropracticFormAI());
    } else {
        new ChiropracticFormAI();
    }

})();