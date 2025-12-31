// Fix for unified form submission to ensure all fields are properly captured
// This script should be included in the unified-intake.html form

(function() {
    'use strict';
    
    // Enhanced form data collection that captures ALL fields including empty ones
    window.enhancedCollectFormData = function(formElement) {
        const formData = {};
        const form = formElement || document.getElementById('unifiedIntakeForm');
        
        if (!form) {
            console.error('Form not found');
            return {};
        }
        
        // Get all form inputs, selects, and textareas
        const elements = form.querySelectorAll('input, select, textarea');
        
        elements.forEach(element => {
            const name = element.name;
            if (!name) return;
            
            // Handle different input types
            if (element.type === 'checkbox') {
                if (name.endsWith('[]')) {
                    // Handle checkbox arrays
                    const cleanName = name.slice(0, -2);
                    if (!formData[cleanName]) {
                        formData[cleanName] = [];
                    }
                    if (element.checked) {
                        formData[cleanName].push(element.value);
                    }
                } else {
                    // Single checkbox
                    formData[name] = element.checked;
                }
            } else if (element.type === 'radio') {
                // Only add radio button value if it's checked
                if (element.checked) {
                    formData[name] = element.value;
                }
            } else if (element.type === 'file') {
                // Skip file inputs for now
                return;
            } else {
                // For all other inputs (text, email, tel, number, select, textarea, etc.)
                // Always capture the value, even if empty
                formData[name] = element.value || '';
            }
        });
        
        // Ensure all radio button groups have a value
        const radioGroups = new Set();
        form.querySelectorAll('input[type="radio"]').forEach(radio => {
            if (radio.name) radioGroups.add(radio.name);
        });
        
        radioGroups.forEach(groupName => {
            if (!formData.hasOwnProperty(groupName)) {
                formData[groupName] = '';
            }
        });
        
        // Add metadata
        formData._meta = {
            createdAt: new Date().toISOString(),
            formVersion: '2.0',
            userAgent: navigator.userAgent
        };
        
        // Add form date if not present
        if (!formData.form_date) {
            formData.form_date = new Date().toLocaleDateString('en-US');
        }
        
        // Log collected data for debugging
        console.log('Enhanced form data collected:', formData);
        console.log('Total fields collected:', Object.keys(formData).length);
        
        // Count empty fields for debugging
        const emptyFields = Object.entries(formData).filter(([key, value]) => 
            value === '' || value === null || value === undefined || 
            (Array.isArray(value) && value.length === 0)
        );
        console.log('Empty fields:', emptyFields.length, emptyFields.map(f => f[0]));
        
        return formData;
    };
    
    // Override the existing collectFormData function if it exists
    if (typeof window.collectFormData !== 'undefined') {
        window._originalCollectFormData = window.collectFormData;
        window.collectFormData = window.enhancedCollectFormData;
        console.log('Original collectFormData function has been enhanced');
    }
    
    // Ensure date_of_birth is always included (common issue)
    window.ensureDateOfBirth = function(formData) {
        // Check various possible field names for date of birth
        const dobFields = ['date_of_birth', 'dob', 'dateOfBirth', 'birthdate'];
        let dobValue = null;
        
        for (const field of dobFields) {
            if (formData[field]) {
                dobValue = formData[field];
                break;
            }
        }
        
        // If we found a DOB value but it's not in date_of_birth, add it
        if (dobValue && !formData.date_of_birth) {
            formData.date_of_birth = dobValue;
        }
        
        return formData;
    };
    
    // Enhanced form submission handler
    window.enhancedSubmitForm = async function(event) {
        if (event) event.preventDefault();
        
        const form = document.getElementById('unifiedIntakeForm');
        if (!form) {
            console.error('Form not found');
            return;
        }
        
        try {
            // Collect all form data
            let formData = window.enhancedCollectFormData(form);
            
            // Ensure critical fields are present
            formData = window.ensureDateOfBirth(formData);
            
            // Add form type
            formData.form_type = 'unified-intake';
            formData.submitted_at = new Date().toISOString();
            
            // Log final data before submission
            console.log('Final form data for submission:', formData);
            
            // Call original submit function if it exists
            if (window._originalSubmitForm) {
                // Pass the enhanced form data
                return window._originalSubmitForm(formData);
            } else {
                // Direct submission to endpoint
                const response = await fetch('/.netlify/functions/patient-forms-handler', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(formData)
                });
                
                if (!response.ok) {
                    throw new Error('Form submission failed');
                }
                
                const result = await response.json();
                console.log('Form submitted successfully:', result);
                
                // Redirect to success page
                if (result.success) {
                    window.location.href = '/forms/thank-you.html';
                }
                
                return result;
            }
        } catch (error) {
            console.error('Form submission error:', error);
            alert('There was an error submitting the form. Please try again.');
        }
    };
    
    // Attach to form submission if form exists
    document.addEventListener('DOMContentLoaded', function() {
        const form = document.getElementById('unifiedIntakeForm');
        if (form) {
            // Remove any existing submit handlers
            const newForm = form.cloneNode(true);
            form.parentNode.replaceChild(newForm, form);
            
            // Add our enhanced submit handler
            newForm.addEventListener('submit', window.enhancedSubmitForm);
            console.log('Enhanced form submission handler attached');
        }
    });
    
})();