/**
 * Patient Lookup Integration for Check-in and Forms
 * Integrates with master patient database using email/phone/client ID
 */

class PatientLookupIntegration {
    constructor() {
        this.apiEndpoint = '/.netlify/functions/patient-lookup';
        this.cache = new Map(); // Cache lookups for performance
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    }

    /**
     * Look up patient by any identifier
     * @param {string} identifier - Email, phone, or client ID
     * @returns {Promise<Object|null>} Patient data or null if not found
     */
    async lookupPatient(identifier) {
        if (!identifier) return null;

        // Check cache first
        const cacheKey = identifier.toLowerCase();
        const cached = this.cache.get(cacheKey);
        if (cached && cached.timestamp > Date.now() - this.cacheTimeout) {
            console.log('Patient lookup cache hit:', cacheKey);
            return cached.data;
        }

        try {
            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ identifier })
            });

            if (!response.ok) {
                if (response.status === 404) {
                    console.log('Patient not found:', identifier);
                    return null;
                }
                throw new Error(`Lookup failed: ${response.status}`);
            }

            const result = await response.json();
            
            if (result.success && result.patient) {
                // Cache the result
                this.cache.set(cacheKey, {
                    data: result.patient,
                    timestamp: Date.now()
                });
                
                console.log('Patient found:', result.patient.client_id);
                return result.patient;
            }

            return null;
        } catch (error) {
            console.error('Patient lookup error:', error);
            return null;
        }
    }

    /**
     * Format phone number for display
     * @param {string} phone - Raw phone number
     * @returns {string} Formatted phone number
     */
    formatPhone(phone) {
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned.length === 10) {
            return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
        }
        return phone;
    }

    /**
     * Clean phone number for lookup
     * @param {string} phone - Raw phone number
     * @returns {string} Cleaned phone number (digits only)
     */
    cleanPhone(phone) {
        return phone.replace(/\D/g, '');
    }

    /**
     * Pre-fill form with patient data
     * @param {Object} patient - Patient data from lookup
     * @param {Object} formElements - Form element references
     */
    prefillForm(patient, formElements) {
        if (!patient || !formElements) return;

        // Map patient data to form fields
        const fieldMap = {
            'first_name': ['firstName', 'first_name', 'fname'],
            'last_name': ['lastName', 'last_name', 'lname'],
            'email': ['email', 'emailAddress'],
            'phone': ['phone', 'phoneNumber', 'mobile_phone'],
            'client_id': ['clientId', 'client_id', 'patientId'],
            'date_of_birth': ['dob', 'dateOfBirth', 'birth_date'],
            'address': ['address', 'street_address'],
            'city': ['city'],
            'state': ['state'],
            'zip_code': ['zip', 'zipCode', 'postal_code']
        };

        // Try to fill each field
        Object.entries(fieldMap).forEach(([patientField, formFieldNames]) => {
            const value = patient[patientField];
            if (!value) return;

            // Try each possible form field name
            for (const fieldName of formFieldNames) {
                if (formElements[fieldName]) {
                    formElements[fieldName].value = value;
                    // Trigger change event for any field listeners
                    formElements[fieldName].dispatchEvent(new Event('change'));
                    break;
                }
            }
        });

        // Special handling for name field (combined first + last)
        if (formElements.name && patient.first_name && patient.last_name) {
            formElements.name.value = `${patient.first_name} ${patient.last_name}`;
            formElements.name.dispatchEvent(new Event('change'));
        }

        // Format phone if needed
        if (formElements.phone && patient.phone) {
            formElements.phone.value = this.formatPhone(patient.phone);
            formElements.phone.dispatchEvent(new Event('change'));
        }

        console.log('Form pre-filled with patient data:', patient.client_id);
    }

    /**
     * Show patient info in UI
     * @param {Object} patient - Patient data
     * @param {HTMLElement} container - Container element
     */
    displayPatientInfo(patient, container) {
        if (!patient || !container) return;

        const infoHtml = `
            <div class="patient-info-card" style="background: #f0f4f8; padding: 15px; border-radius: 8px; margin: 10px 0;">
                <h3 style="margin: 0 0 10px 0; color: #1C2630;">Welcome back, ${patient.first_name}!</h3>
                <div style="display: grid; gap: 5px; font-size: 14px; color: #666;">
                    <div><strong>Client ID:</strong> ${patient.client_id}</div>
                    <div><strong>Phone:</strong> ${this.formatPhone(patient.phone)}</div>
                    <div><strong>Email:</strong> ${patient.email}</div>
                    ${patient.first_visit_location ? `<div><strong>Home Location:</strong> ${patient.first_visit_location}</div>` : ''}
                    ${patient.tt_enrolled ? '<div style="color: #A47C5B;"><strong>✓ Total Transformation Member</strong></div>' : ''}
                    ${patient.has_biosync ? '<div style="color: #4CAF50;"><strong>✓ BioSync Patient</strong></div>' : ''}
                </div>
                ${patient.alerts && patient.alerts.length > 0 ? `
                    <div style="margin-top: 10px; padding: 10px; background: #fff3cd; border-radius: 5px;">
                        <strong style="color: #856404;">⚠️ Alert:</strong>
                        <div style="color: #856404; font-size: 13px; margin-top: 5px;">
                            ${patient.alerts[0].note_text}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;

        container.innerHTML = infoHtml;
    }

    /**
     * Clear the cache
     */
    clearCache() {
        this.cache.clear();
        console.log('Patient lookup cache cleared');
    }
}

// Create global instance
window.patientLookup = new PatientLookupIntegration();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PatientLookupIntegration;
}