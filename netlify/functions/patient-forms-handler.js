/**
 * Patient Forms Handler with Email Alerts
 * Handles submission of various patient intake forms
 * Stores data in patient_forms table linked to master_patients
 * Sends email notifications to front desk staff
 */

const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Check if environment variables are set
if (!process.env.SUPABASE_URL || !(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)) {
    console.error('Missing Supabase environment variables');
}

const supabase = createClient(
    process.env.SUPABASE_URL || '',
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
);

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Front desk email recipients by location
const FRONT_DESK_EMAILS = {
    'birmingham': process.env.BIRMINGHAM_FRONT_DESK_EMAILS || 'info@bewelllifestylecenters.com',
    'berkley': process.env.BERKLEY_FRONT_DESK_EMAILS || 'info@bewelllifestylecenters.com',
    'uwm': process.env.UWM_FRONT_DESK_EMAILS || 'info@bewelllifestylecenters.com',
    'all': process.env.ALL_LOCATIONS_EMAILS || 'info@bewelllifestylecenters.com'
};

// Form type display names
const FORM_TYPE_NAMES = {
    'blood-urine-consent': 'Blood & Urine Testing Consent',
    'chiropractic-intake': 'Chiropractic Intake',
    'colon-therapy-intake': 'Colon Hydrotherapy Intake',
    'massage-intake': 'Massage Therapy Intake',
    'iv-vitamin-peptide-intake': 'IV/Vitamin/Peptide Therapy Intake',
    'dry-needling-intake': 'Dry Needling Intake',
    'cupping-intake': 'Cupping Therapy Intake',
    'unified-intake': 'Unified Patient Intake'
};

// Fallback UUID generator if crypto.randomUUID is not available
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = crypto.randomBytes(1)[0] % 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// Helper function to format field values for display
function formatFieldValue(value, key) {
    if (value === null || value === undefined || value === '') {
        return 'Not provided';
    }
    
    // Handle arrays (checkbox groups)
    if (Array.isArray(value)) {
        return value.length > 0 ? value.join(', ') : 'None selected';
    }
    
    // Handle boolean values
    if (typeof value === 'boolean') {
        return value ? 'Yes' : 'No';
    }
    
    // Handle date formatting
    if (key && key.includes('date') && value) {
        try {
            const date = new Date(value);
            if (!isNaN(date.getTime())) {
                return date.toLocaleDateString('en-US');
            }
        } catch (e) {
            // If date parsing fails, return as is
        }
    }
    
    return String(value);
}

// Function to send alert email
async function sendFormAlertEmail(patientData, formData, formType, formId) {
    try {
        const { first_name, last_name, email, phone, mobile_phone } = patientData;
        const phoneNumber = phone || mobile_phone || 'Not provided';
        const formName = FORM_TYPE_NAMES[formType] || formType;
        const preferredLocation = formData.preferred_location?.toLowerCase() || 
                         formData.preferred_clinic_location?.toLowerCase() || 
                         formData.preferred_clinic?.toLowerCase() || 
                         'all';
        
        // Determine recipients based on preferred location
        let recipients = FRONT_DESK_EMAILS[preferredLocation] || FRONT_DESK_EMAILS['all'];
        
        // If environment variable contains comma-separated emails
        if (recipients.includes(',')) {
            recipients = recipients.split(',').map(email => email.trim()).join(',');
        }
        
        // Format submission time
        const submissionTime = new Date().toLocaleString('en-US', {
            timeZone: 'America/New_York',
            dateStyle: 'short',
            timeStyle: 'short'
        });
        
        // Create email content
        const emailOptions = {
            from: '"Be Well Form System" <' + process.env.EMAIL_USER + '>',
            to: recipients,
            subject: `🔔 New ${formName} Submitted - ${first_name} ${last_name}`,
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <style>
                        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                        .header { 
                            background: #A47C5B; 
                            color: white; 
                            padding: 20px; 
                            text-align: center; 
                            border-radius: 8px 8px 0 0; 
                        }
                        .alert-icon { font-size: 48px; margin-bottom: 10px; }
                        .content { 
                            background: #f8f9fa; 
                            padding: 30px; 
                            border-radius: 0 0 8px 8px; 
                        }
                        .info-box { 
                            background: white; 
                            padding: 20px; 
                            border-radius: 8px;
                            margin: 20px 0;
                            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                        }
                        .info-row { 
                            display: flex; 
                            padding: 10px 0;
                            border-bottom: 1px solid #eee;
                        }
                        .info-row:last-child { border-bottom: none; }
                        .info-label { 
                            font-weight: bold; 
                            width: 150px;
                            color: #666;
                        }
                        .info-value { color: #333; }
                        .button { 
                            display: inline-block; 
                            background: #A47C5B; 
                            color: white; 
                            padding: 12px 30px; 
                            text-decoration: none; 
                            border-radius: 5px; 
                            margin: 20px 0; 
                        }
                        .urgent { 
                            background: #fff3cd; 
                            border: 1px solid #ffeaa7;
                            padding: 15px;
                            border-radius: 5px;
                            margin: 15px 0;
                        }
                        .footer { 
                            text-align: center; 
                            margin-top: 30px; 
                            font-size: 12px; 
                            color: #666; 
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <div class="alert-icon">📋</div>
                            <h1>New Patient Form Submitted</h1>
                        </div>
                        <div class="content">
                            <div class="urgent">
                                <strong>⚡ Action Required:</strong> A new patient form has been submitted and requires front desk attention.
                            </div>
                            
                            <div class="info-box">
                                <h2 style="margin-top: 0; color: #A47C5B;">Patient Information</h2>
                                <div class="info-row">
                                    <div class="info-label">Patient Name:</div>
                                    <div class="info-value">${first_name} ${last_name}</div>
                                </div>
                                <div class="info-row">
                                    <div class="info-label">Email:</div>
                                    <div class="info-value">${email}</div>
                                </div>
                                <div class="info-row">
                                    <div class="info-label">Phone:</div>
                                    <div class="info-value">${phoneNumber}</div>
                                </div>
                                <div class="info-row">
                                    <div class="info-label">Date of Birth:</div>
                                    <div class="info-value">${formatFieldValue(formData.date_of_birth || patientData.date_of_birth, 'date_of_birth')}</div>
                                </div>
                                <div class="info-row">
                                    <div class="info-label">Gender:</div>
                                    <div class="info-value">${formatFieldValue(formData.sex || formData.gender)}</div>
                                </div>
                                <div class="info-row">
                                    <div class="info-label">Emergency Contact:</div>
                                    <div class="info-value">${formatFieldValue(formData.emergency_contact_name)} ${formData.emergency_contact_phone ? '(' + formData.emergency_contact_phone + ')' : ''}</div>
                                </div>
                            </div>
                            
                            ${formType === 'chiropractic-intake' ? `
                            <div class="info-box">
                                <h2 style="margin-top: 0; color: #A47C5B;">Chief Complaint</h2>
                                <div class="info-row">
                                    <div class="info-label">Primary Complaint:</div>
                                    <div class="info-value">${formatFieldValue(formData.primary_complaint)}</div>
                                </div>
                                <div class="info-row">
                                    <div class="info-label">Pain Level:</div>
                                    <div class="info-value">${formData.pain_level ? formData.pain_level + '/10' : 'Not provided'}</div>
                                </div>
                                <div class="info-row">
                                    <div class="info-label">Duration:</div>
                                    <div class="info-value">${formatFieldValue(formData.symptom_duration)}</div>
                                </div>
                            </div>
                            ` : ''}
                            
                            <div class="info-box">
                                <h2 style="margin-top: 0; color: #A47C5B;">Visit Information</h2>
                                <div class="info-row">
                                    <div class="info-label">Form Type:</div>
                                    <div class="info-value">${formName}</div>
                                </div>
                                <div class="info-row">
                                    <div class="info-label">Preferred Location:</div>
                                    <div class="info-value">${formatFieldValue(formData.preferred_location || formData.preferred_clinic_location)}</div>
                                </div>
                                <div class="info-row">
                                    <div class="info-label">First Visit:</div>
                                    <div class="info-value">${formatFieldValue(formData.first_visit || formData.is_first_visit)}</div>
                                </div>
                                <div class="info-row">
                                    <div class="info-label">Submitted At:</div>
                                    <div class="info-value">${submissionTime} ET</div>
                                </div>
                            </div>
                            
                            <center>
                                <a href="${process.env.SITE_URL || 'https://bewelllifestylecenters.com'}/staff/view-patient-form-dynamic.html?id=${formId}&type=${formType}&token=${Date.now()}" class="button">
                                    View Full Form Details
                                </a>
                            </center>
                            
                            <div class="footer">
                                <p>This is an automated notification from the Be Well patient forms system.</p>
                                <p>Form ID: ${formId}</p>
                            </div>
                        </div>
                    </div>
                </body>
                </html>
            `
        };
        
        // Send the email
        const info = await transporter.sendMail(emailOptions);
        console.log('Alert email sent:', info.messageId);
        
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending alert email:', error);
        // Don't throw - we don't want email failures to break form submission
        return { success: false, error: error.message };
    }
}

// Send thank you email to patient with booking link
async function sendThankYouEmail(patientEmail, patientName, formType) {
    try {
        // Map form types to service names for booking
        const serviceBookingMap = {
            'blood-urine-consent': 'blood-urine-lab-testing',
            'chiropractic-intake': 'chiropractic',
            'colon-therapy-consent': 'colon-hydrotherapy',
            'massage-intake': 'massage-therapy',
            'iv-therapy-consent': 'iv-therapy-vitamin-injections',
            'cupping-consent': 'cupping-therapy',
            'dry-needling-consent': 'dry-needling',
            'unified-intake': 'all-services',
            'unified_intake': 'all-services'
        };
        
        const serviceNames = {
            'blood-urine-consent': 'Blood and Urine Testing',
            'chiropractic-intake': 'Chiropractic',
            'colon-therapy-consent': 'Colon Hydrotherapy',
            'massage-intake': 'Massage Therapy',
            'iv-therapy-consent': 'IV/Vitamin/Peptide Therapy',
            'cupping-consent': 'Cupping Therapy',
            'dry-needling-consent': 'Dry Needling',
            'unified-intake': 'Be Well services',
            'unified_intake': 'Be Well services'
        };
        
        const serviceName = serviceNames[formType] || 'service';
        const bookingPath = serviceBookingMap[formType] || 'all-services';
        const bookingUrl = `https://bewelllifestylecenters.com/${bookingPath}#book-now`;
        
        // Create the email content
        const emailOptions = {
            from: `"Be Well LifeStyle Centers" <${process.env.EMAIL_USER}>`,
            to: patientEmail,
            subject: 'Thank you for completing your intake form - Be Well LifeStyle Centers',
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <style>
                        body { 
                            font-family: Arial, sans-serif; 
                            line-height: 1.6; 
                            color: #333; 
                            margin: 0;
                            padding: 0;
                            background-color: #f4f4f4;
                        }
                        .container {
                            max-width: 600px;
                            margin: 20px auto;
                            background: white;
                            padding: 0;
                            border-radius: 10px;
                            box-shadow: 0 2px 5px rgba(0,0,0,0.1);
                        }
                        .header {
                            background: #A47C5B;
                            color: white;
                            padding: 30px;
                            text-align: center;
                            border-radius: 10px 10px 0 0;
                        }
                        .header h1 {
                            margin: 0;
                            font-size: 28px;
                        }
                        .content {
                            padding: 30px;
                        }
                        .button {
                            display: inline-block;
                            background-color: #A47C5B;
                            color: white !important;
                            padding: 15px 30px;
                            text-decoration: none;
                            border-radius: 5px;
                            margin: 20px 0;
                            font-weight: bold;
                            text-align: center;
                        }
                        .button:hover {
                            background-color: #8a6648;
                        }
                        .info-box {
                            background-color: #f0f8ff;
                            padding: 15px;
                            border-left: 4px solid #A47C5B;
                            margin: 20px 0;
                        }
                        .footer {
                            text-align: center;
                            color: #666;
                            font-size: 12px;
                            padding: 20px;
                            border-top: 1px solid #eee;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>Thank You!</h1>
                        </div>
                        <div class="content">
                            <p>Dear ${patientName},</p>
                            
                            <p>Thank you for completing your ${serviceName} intake form. We have successfully received your information and our team is reviewing it.</p>
                            
                            <div class="info-box">
                                <strong>Next Step: Book Your Appointment</strong>
                                <p>If you haven't already booked your appointment, please click the button below to schedule your visit:</p>
                                <div style="text-align: center;">
                                    <a href="${bookingUrl}" class="button">Book Your Appointment</a>
                                </div>
                            </div>
                            
                            <p>If you have any questions or need assistance with booking, please don't hesitate to contact us:</p>
                            <ul>
                                <li>Phone: (248) 792-6570</li>
                                <li>Email: info@bewelllifestylecenters.com</li>
                            </ul>
                            
                            <p>We look forward to seeing you soon!</p>
                            
                            <p>Warm regards,<br>
                            The Be Well LifeStyle Centers Team</p>
                        </div>
                        <div class="footer">
                            <p>This is an automated message. Please do not reply to this email.</p>
                            <p>Be Well LifeStyle Centers | Birmingham, Berkley & UWM Locations</p>
                            <p><a href="https://bewelllifestylecenters.com">bewelllifestylecenters.com</a></p>
                        </div>
                    </div>
                </body>
                </html>
            `
        };
        
        // Send the email
        const info = await transporter.sendMail(emailOptions);
        console.log('Thank you email sent:', info.messageId);
        
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending thank you email:', error);
        // Don't throw - we don't want email failures to break form submission
        return { success: false, error: error.message };
    }
}

exports.handler = async (event, context) => {
    const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: cors };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: cors,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const data = JSON.parse(event.body);
        
        // Validate required fields early
        if (!data.first_name || !data.last_name || !data.email) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Missing required fields',
                    missing: {
                        first_name: !data.first_name,
                        last_name: !data.last_name,
                        email: !data.email
                    }
                })
            };
        }
        
        // For chiropractic intake, validate consent checkboxes
        if (data.form_type === 'chiropractic-intake' || data.form_type === 'chiropractic_intake') {
            console.log('Validating chiropractic consent for:', data.form_type);
            console.log('Received consent values:', {
                treatment_consent_agree: data.treatment_consent_agree,
                legal_financial_agree: data.legal_financial_agree,
                treatment_consent_signature: data.treatment_consent_signature,
                legal_financial_signature: data.legal_financial_signature
            });
            
            // Check for checkbox values - they might be "on", "true", or the checkbox name itself
            const treatmentConsent = data.treatment_consent_agree === 'on' || 
                                   data.treatment_consent_agree === 'true' || 
                                   data.treatment_consent_agree === 'treatment_consent_agree' ||
                                   data.treatment_consent_agree === true ||
                                   !!data.treatment_consent_agree;
                                   
            const legalConsent = data.legal_financial_agree === 'on' || 
                               data.legal_financial_agree === 'true' || 
                               data.legal_financial_agree === 'legal_financial_agree' ||
                               data.legal_financial_agree === true ||
                               !!data.legal_financial_agree;
            
            console.log('Consent validation results:', {
                treatmentConsent,
                legalConsent,
                bothValid: treatmentConsent && legalConsent
            });
            
            // If consent validations fail, but we have signatures, allow it through
            // This handles cases where the checkbox might not be set but the signature is provided
            const hasSignatures = data.treatment_consent_signature && data.legal_financial_signature;
            
            if ((!treatmentConsent || !legalConsent) && !hasSignatures) {
                console.log('Consent validation failed - no checkboxes and no signatures');
                
                return {
                    statusCode: 400,
                    headers: cors,
                    body: JSON.stringify({ 
                        error: 'Consent agreements are required',
                        missing: {
                            treatment_consent_agree: !treatmentConsent,
                            legal_financial_agree: !legalConsent
                        },
                        received: {
                            treatment_consent_agree: data.treatment_consent_agree,
                            legal_financial_agree: data.legal_financial_agree,
                            treatment_consent_signature: data.treatment_consent_signature,
                            legal_financial_signature: data.legal_financial_signature
                        }
                    })
                };
            }
            
            console.log('Consent validation passed');
        }
        
        console.log('🔍 DEBUG: Starting patient info extraction...');
        
        // Extract basic patient info
        const { 
            first_name, 
            last_name, 
            email, 
            phone,
            mobile_phone,
            date_of_birth,
            form_type,
            ...formData 
        } = data;
        
        console.log('🔍 DEBUG: Patient info extracted successfully');
        
        // Normalize form type (convert underscores to hyphens)
        const normalizedFormType = form_type ? form_type.replace(/_/g, '-') : 'unknown-form';
        
        // Handle both 'phone' and 'mobile_phone' for backwards compatibility
        const phoneNumber = phone || mobile_phone;
        
        // Clean up date fields to prevent pattern errors
        const cleanedDateOfBirth = date_of_birth && date_of_birth !== '' ? date_of_birth : null;

        console.log('Processing form submission:', {
            form_type: normalizedFormType,
            original_form_type: form_type,
            patient: `${first_name} ${last_name}`,
            email,
            phone,
            mobile_phone,
            phoneNumber,
            hasDateOfBirth: !!date_of_birth,
            totalFields: Object.keys(data).length,
            formDataFields: Object.keys(formData).length
        });

        console.log('🔍 DEBUG: Starting patient lookup...');
        
        // Check if patient exists
        let patient = null;
        
        // First try by email
        if (email) {
            console.log('🔍 DEBUG: Searching for patient by email:', email);
            const { data: existingPatient, error: emailSearchError } = await supabase
                .from('master_patients')
                .select('*')
                .eq('email', email)
                .single();
            
            if (emailSearchError && emailSearchError.code !== 'PGRST116') {
                console.error('🔍 DEBUG: Email search error:', emailSearchError);
                throw new Error(`Patient email search failed: ${emailSearchError.message}`);
            }
            
            patient = existingPatient;
            console.log('🔍 DEBUG: Patient found by email:', !!patient);
        }
        
        // If not found by email, try by name and DOB
        if (!patient && first_name && last_name && date_of_birth) {
            console.log('🔍 DEBUG: Searching for patient by name and DOB');
            const { data: existingPatient, error: nameSearchError } = await supabase
                .from('master_patients')
                .select('*')
                .eq('first_name', first_name)
                .eq('last_name', last_name)
                .eq('date_of_birth', date_of_birth)
                .single();
            
            if (nameSearchError && nameSearchError.code !== 'PGRST116') {
                console.error('🔍 DEBUG: Name search error:', nameSearchError);
                throw new Error(`Patient name search failed: ${nameSearchError.message}`);
            }
            
            patient = existingPatient;
            console.log('🔍 DEBUG: Patient found by name/DOB:', !!patient);
        }
        
        // Create patient if doesn't exist
        if (!patient) {
            console.log('🔍 DEBUG: Creating new patient record');
            
            // Generate client ID with correct format: BW + 2 letters + 1 digit + 2 letters + 3 digits
            const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
            const digits = '0123456789';
            let clientId;
            let attempts = 0;
            
            do {
                const part1 = Array.from({ length: 2 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
                const part2 = digits[Math.floor(Math.random() * digits.length)];
                const part3 = Array.from({ length: 2 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
                const part4 = Array.from({ length: 3 }, () => digits[Math.floor(Math.random() * digits.length)]).join('');
                
                clientId = `BW${part1}${part2}${part3}${part4}`;
                
                const { data: existing } = await supabase
                    .from('master_patients')
                    .select('id')
                    .eq('client_id', clientId)
                    .single();
                
                if (!existing) break;
                attempts++;
            } while (attempts < 10);
            
            // Create the patient
            // Generate UUID for id and a unique patient_id
            const uuid = generateUUID();
            const timestamp = Date.now().toString();
            const patientIdText = `P${timestamp.slice(-8)}`; // P + last 8 digits of timestamp
            
            console.log('🔍 DEBUG: About to create patient with data:', {
                id: uuid,
                patient_id: patientIdText,
                client_id: clientId,
                first_name,
                last_name,
                email,
                phone: phoneNumber || '',
                date_of_birth: date_of_birth || null,
                address: formData.address_1 || formData.address1 || formData.address,
                city: formData.city,
                state: formData.state,
                zip_code: formData.zip_code || formData.zip
            });
            
            const { data: newPatient, error: createError } = await supabase
                .from('master_patients')
                .insert({
                    id: uuid,
                    patient_id: patientIdText,
                    client_id: clientId,
                    first_name,
                    last_name,
                    email,
                    phone: phoneNumber || '',
                    date_of_birth: cleanedDateOfBirth,
                    address: formData.address_1 || formData.address1 || formData.address,
                    city: formData.city,
                    state: formData.state,
                    zip_code: formData.zip_code || formData.zip,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                })
                .select()
                .single();
            
            if (createError) {
                console.error('🔍 DEBUG: Error creating patient:', createError);
                throw new Error(`Failed to create patient record: ${createError.message || 'Unknown error'}`);
            }
            
            console.log('🔍 DEBUG: Patient created successfully');
            
            patient = newPatient;
        } else {
            // Update patient info if needed
            const updates = {};
            if (!patient.phone && phoneNumber) updates.phone = phoneNumber;
            if (!patient.date_of_birth && cleanedDateOfBirth) updates.date_of_birth = cleanedDateOfBirth;
            if (!patient.address && (formData.address_1 || formData.address)) updates.address = formData.address_1 || formData.address;
            if (!patient.city && formData.city) updates.city = formData.city;
            if (!patient.state && formData.state) updates.state = formData.state;
            if (!patient.zip_code && (formData.zip_code || formData.zip)) updates.zip_code = formData.zip_code || formData.zip;
            
            if (Object.keys(updates).length > 0) {
                await supabase
                    .from('master_patients')
                    .update(updates)
                    .eq('id', patient.id);
            }
        }
        
        // Handle file uploads
        const uploadedFiles = [];
        
        // Handle new format from form (uploaded_files array)
        if (data.uploaded_files && Array.isArray(data.uploaded_files)) {
            console.log('Processing uploaded_files array with', data.uploaded_files.length, 'files');
            
            for (const file of data.uploaded_files) {
                if (file.file_data && file.file_name) {
                    try {
                        const fileBuffer = Buffer.from(file.file_data, 'base64');
                        const filePath = `patient-documents/${patient.id}/${file.type}-${Date.now()}-${file.file_name}`;
                        
                        const { error: uploadError } = await supabase.storage
                            .from('public')
                            .upload(filePath, fileBuffer, {
                                contentType: 'application/octet-stream',
                                upsert: false
                            });
                        
                        if (!uploadError) {
                            uploadedFiles.push({
                                type: file.type,
                                file_name: file.file_name,
                                file_url: `${process.env.SUPABASE_URL}/storage/v1/object/public/public/${filePath}`
                            });
                            console.log('Successfully uploaded', file.type, 'file:', file.file_name);
                        } else {
                            console.error('Error uploading', file.type, 'file:', uploadError);
                        }
                    } catch (error) {
                        console.error('Error processing', file.type, 'file:', error);
                    }
                }
            }
            
            // Remove from form data
            delete formData.uploaded_files;
        }
        
        // Also handle legacy format for backward compatibility
        if (data.license_file_data && data.license_file_name) {
            const fileBuffer = Buffer.from(data.license_file_data, 'base64');
            const filePath = `patient-documents/${patient.id}/license-${Date.now()}-${data.license_file_name}`;
            
            const { error: uploadError } = await supabase.storage
                .from('public')
                .upload(filePath, fileBuffer, {
                    contentType: 'application/octet-stream',
                    upsert: false
                });
            
            if (!uploadError) {
                uploadedFiles.push({
                    type: 'license',
                    file_name: data.license_file_name,
                    file_url: `${process.env.SUPABASE_URL}/storage/v1/object/public/public/${filePath}`
                });
            }
        }
        
        if (data.insurance_file_data && data.insurance_file_name) {
            const fileBuffer = Buffer.from(data.insurance_file_data, 'base64');
            const filePath = `patient-documents/${patient.id}/insurance-${Date.now()}-${data.insurance_file_name}`;
            
            const { error: uploadError } = await supabase.storage
                .from('public')
                .upload(filePath, fileBuffer, {
                    contentType: 'application/octet-stream',
                    upsert: false
                });
            
            if (!uploadError) {
                uploadedFiles.push({
                    type: 'insurance',
                    file_name: data.insurance_file_name,
                    file_url: `${process.env.SUPABASE_URL}/storage/v1/object/public/public/${filePath}`
                });
            }
        }
        
        // Remove file data from form data
        delete formData.license_file_data;
        delete formData.license_file_name;
        delete formData.insurance_file_data;
        delete formData.insurance_file_name;
        
        // IMPORTANT: Include ALL extracted fields back in formData so they display in the viewer
        // These fields were extracted for patient record creation but need to be preserved for form viewing
        if (first_name && !formData.first_name) {
            formData.first_name = first_name;
        }
        if (last_name && !formData.last_name) {
            formData.last_name = last_name;
        }
        if (email && !formData.email) {
            formData.email = email;
        }
        if (phone && !formData.phone) {
            formData.phone = phone;
        }
        if (mobile_phone && !formData.mobile_phone) {
            formData.mobile_phone = mobile_phone;
        }
        if (date_of_birth && !formData.date_of_birth) {
            formData.date_of_birth = date_of_birth;
        }
        
        // Clean up formData to ensure no invalid data types
        // Remove any empty string dates and convert them to null
        Object.keys(formData).forEach(key => {
            // Handle date fields
            if (key.includes('date') || key.includes('_at')) {
                if (formData[key] === '' || formData[key] === undefined) {
                    formData[key] = null;
                }
            }
            
            // Ensure boolean fields are actually booleans
            if (['treatment_consent_agree', 'legal_financial_agree', 'final_confirm', 'marketing_consent'].includes(key)) {
                if (typeof formData[key] !== 'boolean') {
                    // Convert string representations to boolean
                    formData[key] = formData[key] === 'true' || formData[key] === true || formData[key] === 'on';
                }
            }
            
            // Ensure arrays are arrays
            if (['pain_areas', 'conditions', 'symptoms'].includes(key) && !Array.isArray(formData[key])) {
                formData[key] = formData[key] ? [formData[key]] : [];
            }
        });
        
        // Log what we're storing
        console.log('Storing form data with fields:', Object.keys(formData).sort());
        console.log('Sample fields:', {
            date_of_birth: formData.date_of_birth,
            sex: formData.sex,
            primary_complaint: formData.primary_complaint ? formData.primary_complaint.substring(0, 50) + '...' : 'Not set',
            pain_level: formData.pain_level
        });
        
        console.log('🔍 DEBUG: About to save form submission...');
        console.log('🔍 DEBUG: Form data keys:', Object.keys(formData).sort());
        console.log('🔍 DEBUG: Form data sample:', {
            primary_complaint: formData.primary_complaint?.substring(0, 50),
            pain_level: formData.pain_level,
            pain_areas: formData.pain_areas
        });
        
        // Save form submission
        const { data: formSubmission, error: formError } = await supabase
            .from('patient_forms')
            .insert({
                patient_id: patient.id,
                form_type: normalizedFormType,
                form_data: formData,
                uploaded_files: uploadedFiles,
                submitted_at: new Date().toISOString(),
                status: 'completed'
            })
            .select()
            .single();
        
        if (formError) {
            console.error('🔍 DEBUG: Error saving form:', formError);
            console.error('🔍 DEBUG: Form error details:', JSON.stringify(formError, null, 2));
            
            // Check if this is a pattern validation error
            if (formError.message && formError.message.includes('did not match the expected pattern')) {
                console.error('🔍 PATTERN ERROR - Data being sent:');
                console.error('patient_id:', patient.id);
                console.error('form_type:', normalizedFormType);
                console.error('form_data sample:', {
                    date_fields: {
                        date_of_birth: formData.date_of_birth,
                        consent_date: formData.consent_date,
                        form_date: formData.form_date
                    },
                    boolean_fields: {
                        treatment_consent_agree: formData.treatment_consent_agree,
                        legal_financial_agree: formData.legal_financial_agree,
                        final_confirm: formData.final_confirm,
                        marketing_consent: formData.marketing_consent
                    },
                    array_fields: {
                        pain_areas: formData.pain_areas,
                        conditions: formData.conditions,
                        symptoms: formData.symptoms
                    }
                });
                throw new Error(`Pattern validation error: ${formError.message}. Check console logs for field details.`);
            }
            
            throw new Error('Failed to save form submission: ' + formError.message);
        }
        
        console.log('🔍 DEBUG: Form submission saved successfully');
        
        // Also save uploaded files to master_patient_uploads table for easy access
        if (uploadedFiles.length > 0) {
            console.log('Saving files to master_patient_uploads table');
            
            for (const file of uploadedFiles) {
                const fileTypeMapping = {
                    'license': 'id',
                    'insurance': 'insurance',
                    'bloodwork': 'lab_results',
                    'imaging': 'imaging',
                    'medical_chart': 'other'
                };
                
                const uploadData = {
                    patient_id: patient.id,
                    file_name: file.file_name,
                    file_type: fileTypeMapping[file.type] || 'other',
                    file_category: file.type,
                    file_url: file.file_url,
                    document_date: new Date().toISOString().split('T')[0],
                    description: `Uploaded with ${normalizedFormType} form`,
                    uploaded_by: 'patient_self_service',
                    is_patient_visible: true,
                    is_provider_only: false
                };
                
                const { error: uploadError } = await supabase
                    .from('master_patient_uploads')
                    .insert(uploadData);
                
                if (uploadError) {
                    console.error('Error saving to master_patient_uploads:', uploadError);
                    // Don't throw - continue with form submission
                } else {
                    console.log('Successfully saved', file.type, 'to master_patient_uploads');
                }
            }
        }
        
        console.log('🔍 DEBUG: About to send alert email...');
        
        // Send alert email to front desk with enhanced data
        const emailResult = await sendFormAlertEmail(
            { first_name, last_name, email, phone, mobile_phone, date_of_birth },
            formData,
            normalizedFormType,
            formSubmission.id
        );
        
        console.log('🔍 DEBUG: Alert email result:', emailResult);
        
        if (!emailResult.success) {
            console.error('Failed to send alert email:', emailResult.error);
            // Continue anyway - form submission is more important than email
        }
        
        // Send thank you email to patient
        const thankYouResult = await sendThankYouEmail(
            email,
            `${first_name} ${last_name}`,
            normalizedFormType
        );
        
        if (!thankYouResult.success) {
            console.error('Failed to send thank you email:', thankYouResult.error);
            // Continue anyway - form submission is more important than email
        }
        
        // Log activity (but don't fail if it errors)
        try {
            await supabase
                .from('activity_logs')
                .insert({
                    user_id: 'patient_self_service',
                    action: 'form_submitted',
                    details: {
                        patient_id: patient.id,
                        form_id: formSubmission.id,
                        form_type: normalizedFormType,
                        patient_name: `${first_name} ${last_name}`,
                        alert_email_sent: emailResult.success,
                        thank_you_email_sent: thankYouResult.success
                    }
                });
        } catch (logError) {
            console.error('Activity log error (non-fatal):', logError);
        }
        
        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                patient_id: patient.id,
                form_id: formSubmission.id,
                message: 'Form submitted successfully',
                alert_sent: emailResult.success,
                thank_you_sent: thankYouResult.success
            })
        };
        
    } catch (error) {
        console.error('Form handler error:', error);
        console.error('Error stack:', error.stack);
        
        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message,
                details: process.env.NODE_ENV === 'development' ? error.stack : undefined
            })
        };
    }
};