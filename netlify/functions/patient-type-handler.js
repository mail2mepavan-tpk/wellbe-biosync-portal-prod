// Patient Type Handler - Routes new vs returning patients
// Reuses the existing patient-intake-send-form-email function's logic

const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

// Import the email handler directly
const emailHandler = require('./patient-intake-send-form-email');

exports.handler = async (event, context) => {
    // Handle preflight requests
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const body = JSON.parse(event.body);
        const { 
            patientType, 
            service, 
            bookingUrl, 
            patientName, 
            patientEmail, 
            patientPhone 
        } = body;

        console.log('Patient type request:', { patientType, service, patientName });

        if (!patientType || !service) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Missing required fields: patientType and service are required' 
                })
            };
        }

        if (patientType === 'returning') {
            // Redirect returning patients directly to booking
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    success: true,
                    action: 'redirect',
                    redirectUrl: bookingUrl,
                    message: 'Redirecting to booking page...'
                })
            };
        } else if (patientType === 'new') {
            // Validate required fields for new patients
            if (!patientName || !patientEmail) {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Missing required fields: patientName and patientEmail are required for new patients' 
                    })
                };
            }

            // Map service to form type
            const formType = getFormTypeForService(service);
            
            // Create a mock event for the email handler
            const emailEvent = {
                httpMethod: 'POST',
                headers: event.headers,
                body: JSON.stringify({
                    email: patientEmail,
                    patientName: patientName,
                    formType: formType,
                    staffName: 'Patient Self-Service',
                    locationName: 'Be Well LifeStyle Centers',
                    patientPhone: patientPhone || ''
                })
            };
            
            try {
                // Call the email handler directly
                const emailResponse = await emailHandler.handler(emailEvent, context);
                const emailResult = JSON.parse(emailResponse.body);
                
                if (emailResponse.statusCode === 200 && emailResult.success) {
                    return {
                        statusCode: 200,
                        headers,
                        body: JSON.stringify({
                            success: true,
                            action: 'email_sent',
                            message: `Thank you ${patientName}! We've sent your intake forms to ${patientEmail}. Please check your email and complete all forms before your first appointment.`
                        })
                    };
                } else {
                    // Email failed - show forms as fallback
                    const formUrls = getFormUrls(service, patientName, patientEmail, patientPhone);
                    return {
                        statusCode: 200,
                        headers,
                        body: JSON.stringify({
                            success: true,
                            action: 'show_forms',
                            message: emailResult.fallback ? 
                                'Email service is not configured. Please complete these forms:' : 
                                'We had trouble sending the email. Please complete these forms before your appointment:',
                            forms: formUrls,
                            fallback: true
                        })
                    };
                }
            } catch (error) {
                console.error('Email handler error:', error);
                // Show forms as fallback
                const formUrls = getFormUrls(service, patientName, patientEmail, patientPhone);
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        success: true,
                        action: 'show_forms',
                        message: 'Please complete these forms before your appointment:',
                        forms: formUrls,
                        fallback: true
                    })
                };
            }
        }

        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Invalid patient type' })
        };

    } catch (error) {
        console.error('Handler error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message
            })
        };
    }
};

// Map service to form type used by the existing system
function getFormTypeForService(service) {
    const serviceLower = service.toLowerCase();
    
    switch (serviceLower) {
        case 'massage':
        case 'massage therapy':
        case 'massage-therapy':  // Added hyphenated version
            return 'massage-intake';
            
        case 'cupping':
            return 'cupping-consent';
            
        case 'dry needling':
        case 'dry-needling':  // Added hyphenated version
            return 'dry-needling-consent';
            
        case 'chiropractic':
            return 'chiropractic-intake';
            
        case 'iv therapy':
        case 'iv-therapy':  // Added hyphenated version
        case 'iv':
        case 'nad+ iv infusion':
        case 'nad-iv-infusion':  // Added hyphenated version
        case 'nad iv':
        case 'nad-iv':  // Added hyphenated version
        case 'nad+':
        case 'vitamin injections':
        case 'vitamin-injections':  // Added hyphenated version
        case 'injections':
        case 'peptide therapy':
        case 'peptide-therapy':  // Added hyphenated version
        case 'peptides':
            return 'iv-therapy-consent';
            
        case 'colon hydrotherapy':
        case 'colon-hydrotherapy':  // Added hyphenated version
        case 'colon':
            return 'colon-therapy-consent';
            
        case 'blood/urine lab':
        case 'blood and urine':
        case 'blood-lab':  // Added hyphenated version
        case 'blood labs':
        case 'lab work':
            return 'blood-urine-consent';
            
        default:
            console.log(`Warning: Unknown service type '${service}', using chiropractic-intake as default`);
            return 'chiropractic-intake'; // Default form
    }
}

// Generate form URLs for fallback display
function getFormUrls(service, patientName, patientEmail, patientPhone) {
    const baseUrl = 'https://bewelllifestylecenters.com/forms';
    
    // Split name for URL parameters
    const nameParts = patientName.trim().split(' ');
    const firstName = encodeURIComponent(nameParts[0] || '');
    const lastName = encodeURIComponent(nameParts.slice(1).join(' ') || '');
    const email = encodeURIComponent(patientEmail || '');
    const phone = encodeURIComponent(patientPhone || '');
    
    const params = `?first_name=${firstName}&last_name=${lastName}&email=${email}&phone=${phone}`;
    
    const forms = [];
    const formType = getFormTypeForService(service);
    
    // Get the proper display name
    const formNames = {
        'blood-urine-consent': 'Blood & Urine Testing Consent',
        'blood-urine-consent-multistep': 'Blood & Urine Testing Consent',
        'chiropractic-intake': 'Chiropractic Intake Form',
        'chiropractic-intake-multistep': 'Chiropractic Intake Form',
        'colon-therapy-consent': 'Colon Therapy Consent',
        'colon-therapy-consent-multistep': 'Colon Hydrotherapy Consent',
        'cupping-consent': 'Cupping Therapy Consent',
        'cupping-consent-multistep': 'Cupping Therapy Consent',
        'dry-needling-consent': 'Dry Needling Consent',
        'dry-needling-consent-multistep': 'Dry Needling Consent',
        'massage-intake': 'Therapy Intake Form',
        'massage-intake-multistep': 'Massage Therapy Intake Form',
        'iv-therapy-consent': 'IV/Vitamin/Peptide Therapy Consent',
        'iv-therapy-consent-multistep': 'IV/Vitamin/Peptide Therapy Consent'
    };
    
    // Add -multistep to the URL but not to the form type for email
    const formUrlType = formType + '-multistep';
    
    forms.push({
        name: formNames[formType] || 'Intake Form',
        url: `${baseUrl}/${formUrlType}.html${params}`,
        required: true
    });
    
    return forms;
}