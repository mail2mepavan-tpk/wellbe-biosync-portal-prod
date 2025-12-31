/**
 * Enhanced Patient Forms Handler with Comprehensive Logging
 * Captures ALL form data including FormJot submissions
 * Stores complete data in patient_forms table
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

// Fallback UUID generator
function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = crypto.randomBytes(1)[0] % 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

// Function to send alert email
async function sendFormAlertEmail(patientData, formData, formType, formId) {
    try {
        const { first_name, last_name, email, phone, mobile_phone } = patientData;
        const phoneNumber = phone || mobile_phone || 'Not provided';
        const formName = FORM_TYPE_NAMES[formType] || formType;
        const preferredLocation = formData.preferred_clinic_location?.toLowerCase() || 
                         formData.preferred_clinic?.toLowerCase() || 
                         formData.preferred_location?.toLowerCase() || 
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
                            border-radius: 10px 10px 0 0;
                        }
                        .content { 
                            background: white; 
                            padding: 20px; 
                            border: 1px solid #ddd; 
                            border-radius: 0 0 10px 10px;
                        }
                        .info-table {
                            width: 100%;
                            border-collapse: collapse;
                            margin: 20px 0;
                        }
                        .info-table td {
                            padding: 8px;
                            border-bottom: 1px solid #eee;
                        }
                        .info-table td:first-child {
                            font-weight: bold;
                            color: #666;
                            width: 40%;
                        }
                        .button {
                            display: inline-block;
                            background: #A47C5B;
                            color: white !important;
                            padding: 12px 24px;
                            text-decoration: none;
                            border-radius: 5px;
                            margin-top: 20px;
                        }
                        .footer {
                            text-align: center;
                            color: #666;
                            font-size: 12px;
                            margin-top: 20px;
                            padding-top: 20px;
                            border-top: 1px solid #eee;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h2>New Patient Form Submission</h2>
                        </div>
                        <div class="content">
                            <p>A new patient form has been submitted through the Be Well intake system.</p>
                            
                            <table class="info-table">
                                <tr>
                                    <td>Patient Name:</td>
                                    <td>${first_name} ${last_name}</td>
                                </tr>
                                <tr>
                                    <td>Email:</td>
                                    <td>${email}</td>
                                </tr>
                                <tr>
                                    <td>Phone:</td>
                                    <td>${phoneNumber}</td>
                                </tr>
                                <tr>
                                    <td>Form Type:</td>
                                    <td>${formName}</td>
                                </tr>
                                <tr>
                                    <td>Submitted At:</td>
                                    <td>${submissionTime}</td>
                                </tr>
                                <tr>
                                    <td>Preferred Location:</td>
                                    <td>${preferredLocation.charAt(0).toUpperCase() + preferredLocation.slice(1)}</td>
                                </tr>
                            </table>
                            
                            <center>
                                <a href="https://bewelllifestylecenters.com/staff/view-patient-form-enhanced.html?id=${formId}" class="button">
                                    View Complete Form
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

// Send thank you email to patient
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

// Map FormJot field names to standard field names
function normalizeFieldNames(data) {
    const fieldMap = {
        // Basic information
        'Name (First)': 'first_name',
        'Name (Last)': 'last_name',
        'name_first': 'first_name',
        'name_last': 'last_name',
        'Email': 'email',
        'email': 'email',
        'Phone': 'phone',
        'phone': 'phone',
        'Mobile Phone': 'mobile_phone',
        'mobile_phone': 'mobile_phone',
        'Date of Birth': 'date_of_birth',
        'date_of_birth': 'date_of_birth',
        'DOB': 'date_of_birth',
        'dob': 'date_of_birth',
        
        // Address fields
        'Address': 'address',
        'address': 'address',
        'Address 1': 'address_1',
        'address_1': 'address_1',
        'City': 'city',
        'city': 'city',
        'State': 'state',
        'state': 'state',
        'Zip': 'zip_code',
        'zip': 'zip_code',
        'Zip Code': 'zip_code',
        'zip_code': 'zip_code',
        
        // Emergency contact
        'Emergency Contact Name': 'emergency_name',
        'emergency_name': 'emergency_name',
        'Emergency Contact Phone': 'emergency_phone',
        'emergency_phone': 'emergency_phone',
        'Emergency Contact Relationship': 'emergency_relationship',
        'emergency_relationship': 'emergency_relationship',
        
        // Add more field mappings as needed
    };
    
    const normalized = {};
    
    // First, copy all fields as-is to preserve original data
    for (const [key, value] of Object.entries(data)) {
        normalized[key] = value;
    }
    
    // Then add normalized field names
    for (const [key, value] of Object.entries(data)) {
        if (fieldMap[key]) {
            normalized[fieldMap[key]] = value;
        }
    }
    
    return normalized;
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
        const rawData = JSON.parse(event.body);
        
        // Log ALL incoming data for debugging
        console.log('=== ENHANCED FORM HANDLER - RAW DATA ===');
        console.log('Timestamp:', new Date().toISOString());
        console.log('Raw data keys:', Object.keys(rawData));
        console.log('Full raw data:', JSON.stringify(rawData, null, 2));
        
        // Normalize field names (handles FormJot submissions)
        const data = normalizeFieldNames(rawData);
        
        console.log('=== NORMALIZED DATA ===');
        console.log('Normalized data keys:', Object.keys(data));
        console.log('Key patient fields:', {
            first_name: data.first_name,
            last_name: data.last_name,
            email: data.email,
            phone: data.phone,
            mobile_phone: data.mobile_phone,
            date_of_birth: data.date_of_birth,
            form_type: data.form_type
        });
        
        // Validate required fields
        if (!data.first_name || !data.last_name || !data.email) {
            console.error('Missing required fields:', {
                first_name: !data.first_name,
                last_name: !data.last_name,
                email: !data.email
            });
            
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Missing required fields',
                    missing: {
                        first_name: !data.first_name,
                        last_name: !data.last_name,
                        email: !data.email
                    },
                    received_keys: Object.keys(data)
                })
            };
        }
        
        // Extract basic patient info
        const { 
            first_name, 
            last_name, 
            email, 
            phone,
            mobile_phone,
            date_of_birth,
            form_type = 'unknown'
        } = data;
        
        // Normalize form type
        const normalizedFormType = form_type.replace(/_/g, '-');
        
        // Handle phone numbers
        const phoneNumber = phone || mobile_phone;

        console.log('=== PROCESSING FORM ===');
        console.log({
            form_type: normalizedFormType,
            patient: `${first_name} ${last_name}`,
            email,
            phoneNumber,
            hasDateOfBirth: !!date_of_birth
        });

        // Check if patient exists
        let patient = null;
        
        // First try by email
        if (email) {
            const { data: existingPatient } = await supabase
                .from('master_patients')
                .select('*')
                .eq('email', email)
                .single();
            
            patient = existingPatient;
        }
        
        // If not found by email, try by name and DOB
        if (!patient && first_name && last_name && date_of_birth) {
            const { data: existingPatient } = await supabase
                .from('master_patients')
                .select('*')
                .eq('first_name', first_name)
                .eq('last_name', last_name)
                .eq('date_of_birth', date_of_birth)
                .single();
            
            patient = existingPatient;
        }
        
        // Create patient if doesn't exist
        if (!patient) {
            console.log('Creating new patient record');
            
            // Generate client ID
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
            const uuid = generateUUID();
            const timestamp = Date.now().toString();
            const patientIdText = `P${timestamp.slice(-8)}`;
            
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
                    date_of_birth: date_of_birth || null,
                    address: data.address_1 || data.address1 || data.address,
                    city: data.city,
                    state: data.state,
                    zip_code: data.zip_code || data.zip,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                })
                .select()
                .single();
            
            if (createError) {
                console.error('Error creating patient:', createError);
                throw new Error(`Failed to create patient record: ${createError.message || 'Unknown error'}`);
            }
            
            patient = newPatient;
        } else {
            console.log('Found existing patient:', patient.id);
            
            // Update patient info if needed
            const updates = {};
            if (!patient.phone && phoneNumber) updates.phone = phoneNumber;
            if (!patient.address && (data.address_1 || data.address)) updates.address = data.address_1 || data.address;
            if (!patient.city && data.city) updates.city = data.city;
            if (!patient.state && data.state) updates.state = data.state;
            if (!patient.zip_code && (data.zip_code || data.zip)) updates.zip_code = data.zip_code || data.zip;
            
            if (Object.keys(updates).length > 0) {
                console.log('Updating patient info:', updates);
                await supabase
                    .from('master_patients')
                    .update(updates)
                    .eq('id', patient.id);
            }
        }
        
        // Handle file uploads
        const uploadedFiles = [];
        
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
        
        // IMPORTANT: Store ALL form data, not just non-patient fields
        // This ensures we capture everything from FormJot or any other source
        const completeFormData = { ...data };
        
        // Remove only the file data (not the metadata)
        delete completeFormData.license_file_data;
        delete completeFormData.insurance_file_data;
        
        console.log('=== SAVING FORM DATA ===');
        console.log('Form data field count:', Object.keys(completeFormData).length);
        console.log('Sample fields:', Object.keys(completeFormData).slice(0, 10));
        
        // Save form submission with complete data
        const { data: formSubmission, error: formError } = await supabase
            .from('patient_forms')
            .insert({
                patient_id: patient.id,
                form_type: normalizedFormType,
                form_data: completeFormData, // Store ALL form data
                uploaded_files: uploadedFiles,
                submitted_at: new Date().toISOString(),
                status: 'completed',
                raw_data: rawData // Also store the original raw data for debugging
            })
            .select()
            .single();
        
        if (formError) {
            console.error('Error saving form:', formError);
            throw new Error('Failed to save form submission');
        }
        
        console.log('=== FORM SAVED SUCCESSFULLY ===');
        console.log('Form ID:', formSubmission.id);
        console.log('Patient ID:', patient.id);
        
        // Send alert email to front desk
        const emailResult = await sendFormAlertEmail(
            { first_name, last_name, email, phone, mobile_phone },
            completeFormData,
            normalizedFormType,
            formSubmission.id
        );
        
        if (!emailResult.success) {
            console.error('Failed to send alert email:', emailResult.error);
        }
        
        // Send thank you email to patient
        const thankYouResult = await sendThankYouEmail(
            email,
            `${first_name} ${last_name}`,
            normalizedFormType
        );
        
        if (!thankYouResult.success) {
            console.error('Failed to send thank you email:', thankYouResult.error);
        }
        
        // Log activity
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
                        thank_you_email_sent: thankYouResult.success,
                        field_count: Object.keys(completeFormData).length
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
        console.error('=== FORM HANDLER ERROR ===');
        console.error('Error:', error);
        console.error('Stack:', error.stack);
        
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