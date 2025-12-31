// Enhanced Form Validation with Scroll and Highlight
(function() {
    'use strict';
    
    // Configuration
    const SCROLL_OFFSET = 100; // Pixels from top when scrolling to error
    const ERROR_HIGHLIGHT_CLASS = 'field-error';
    const ERROR_MESSAGE_CLASS = 'error-message';
    
    // CSS Styles
    const styles = `
        .field-error {
            border: 2px solid #dc3545 !important;
            background-color: #fff5f5 !important;
            animation: pulse-error 1s ease-in-out 3;
        }
        
        .field-error:focus {
            border-color: #dc3545 !important;
            box-shadow: 0 0 0 0.2rem rgba(220, 53, 69, 0.25) !important;
        }
        
        @keyframes pulse-error {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.02); }
        }
        
        .error-message {
            color: #dc3545;
            font-size: 0.875rem;
            margin-top: 0.25rem;
            display: block;
            font-weight: 500;
        }
        
        .form-group.has-error label {
            color: #dc3545;
            font-weight: 600;
        }
        
        .validation-summary {
            background: #f8d7da;
            border: 1px solid #f5c6cb;
            color: #721c24;
            padding: 1rem;
            border-radius: 6px;
            margin-bottom: 1.5rem;
            display: none;
        }
        
        .validation-summary h4 {
            margin: 0 0 0.5rem 0;
            font-size: 1.1rem;
        }
        
        .validation-summary ul {
            margin: 0;
            padding-left: 1.5rem;
        }
        
        .validation-summary li {
            margin-bottom: 0.25rem;
        }
        
        .checkbox-group.field-error,
        .radio-group.field-error {
            padding: 0.5rem;
            border-radius: 6px;
            margin: -0.5rem;
        }
    `;
    
    // Inject styles
    const styleSheet = document.createElement('style');
    styleSheet.textContent = styles;
    document.head.appendChild(styleSheet);
    
    // Enhanced validation function
    window.enhancedFormValidation = function(formElement) {
        const errors = [];
        const errorFields = [];
        
        // Remove all previous error states
        formElement.querySelectorAll('.' + ERROR_HIGHLIGHT_CLASS).forEach(el => {
            el.classList.remove(ERROR_HIGHLIGHT_CLASS);
        });
        formElement.querySelectorAll('.' + ERROR_MESSAGE_CLASS).forEach(el => el.remove());
        formElement.querySelectorAll('.has-error').forEach(el => {
            el.classList.remove('has-error');
        });
        
        // Check all required fields
        const requiredFields = formElement.querySelectorAll('[required]');
        requiredFields.forEach(field => {
            const value = field.value.trim();
            const fieldName = field.labels?.[0]?.textContent?.replace('*', '').trim() || 
                            field.name.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
            
            if (!value) {
                errors.push(fieldName);
                errorFields.push(field);
                highlightError(field, `${fieldName} is required`);
            } else {
                // Type-specific validation
                if (field.type === 'email' && !validateEmail(value)) {
                    errors.push(`${fieldName} (invalid email format)`);
                    errorFields.push(field);
                    highlightError(field, 'Please enter a valid email address');
                } else if (field.type === 'tel' && !validatePhone(value)) {
                    errors.push(`${fieldName} (invalid phone format)`);
                    errorFields.push(field);
                    highlightError(field, 'Please enter a valid phone number (XXX-XXX-XXXX)');
                }
            }
        });
        
        // Check radio groups
        const radioGroups = {};
        formElement.querySelectorAll('input[type="radio"][required]').forEach(radio => {
            radioGroups[radio.name] = radioGroups[radio.name] || {
                checked: false,
                element: radio.closest('.radio-group') || radio.parentElement,
                label: radio.closest('.form-group')?.querySelector('label')?.textContent?.replace('*', '').trim()
            };
            if (radio.checked) radioGroups[radio.name].checked = true;
        });
        
        Object.entries(radioGroups).forEach(([name, group]) => {
            if (!group.checked) {
                errors.push(group.label || name);
                errorFields.push(group.element);
                highlightError(group.element, `Please select an option`);
            }
        });
        
        // Check signature match for forms that require it
        const firstNameField = formElement.querySelector('#first-name');
        const lastNameField = formElement.querySelector('#last-name');
        const signatureField = formElement.querySelector('#signature');
        
        if (firstNameField && lastNameField && signatureField && signatureField.value) {
            const expectedSignature = `${firstNameField.value} ${lastNameField.value}`.toLowerCase().trim();
            const actualSignature = signatureField.value.toLowerCase().trim();
            
            if (actualSignature !== expectedSignature) {
                errors.push('Electronic Signature (must match your full name)');
                errorFields.push(signatureField);
                highlightError(signatureField, 'Signature must match your full name (First Name Last Name)');
            }
        }
        
        // Show validation summary and scroll to first error
        if (errors.length > 0) {
            showValidationSummary(formElement, errors);
            scrollToFirstError(errorFields[0]);
            return false;
        }
        
        return true;
    };
    
    function highlightError(field, message) {
        // Add error class to field
        field.classList.add(ERROR_HIGHLIGHT_CLASS);
        
        // Add error class to parent form-group if exists
        const formGroup = field.closest('.form-group');
        if (formGroup) {
            formGroup.classList.add('has-error');
        }
        
        // Add error message
        const errorMsg = document.createElement('span');
        errorMsg.className = ERROR_MESSAGE_CLASS;
        errorMsg.textContent = message;
        
        // Insert error message after field or its container
        const insertAfter = field.closest('.file-upload') || field.parentElement;
        insertAfter.appendChild(errorMsg);
    }
    
    function showValidationSummary(form, errors) {
        let summary = form.querySelector('.validation-summary');
        
        if (!summary) {
            summary = document.createElement('div');
            summary.className = 'validation-summary';
            form.insertBefore(summary, form.firstChild);
        }
        
        summary.innerHTML = `
            <h4><i class="fas fa-exclamation-triangle"></i> Please correct the following errors:</h4>
            <ul>
                ${errors.map(error => `<li>${error}</li>`).join('')}
            </ul>
        `;
        summary.style.display = 'block';
        
        // Scroll to summary
        summary.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    
    function scrollToFirstError(element) {
        if (!element) return;
        
        // Calculate position
        const rect = element.getBoundingClientRect();
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const targetY = rect.top + scrollTop - SCROLL_OFFSET;
        
        // Smooth scroll to error
        window.scrollTo({
            top: targetY,
            behavior: 'smooth'
        });
        
        // Focus the field after scrolling
        setTimeout(() => {
            if (element.focus) {
                element.focus();
            }
        }, 500);
    }
    
    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }
    
    function validatePhone(phone) {
        // Allow various phone formats
        const cleaned = phone.replace(/\D/g, '');
        return cleaned.length === 10;
    }
    
    // Auto-attach to forms with data-enhanced-validation attribute
    document.addEventListener('DOMContentLoaded', function() {
        const forms = document.querySelectorAll('form[data-enhanced-validation]');
        forms.forEach(form => {
            form.addEventListener('submit', function(e) {
                if (!enhancedFormValidation(this)) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            });
        });
    });
    
    // Export for manual use
    window.EnhancedFormValidation = {
        validate: enhancedFormValidation,
        highlightError: highlightError,
        scrollToFirstError: scrollToFirstError
    };
})();