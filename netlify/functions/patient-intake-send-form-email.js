const nodemailer = require('nodemailer');

// Load environment variables
require('dotenv').config();

// Initialize email transporter only if credentials exist
// Try both SMTP_USER/SMTP_PASS and EMAIL_USER/EMAIL_PASS (used by TT)
let transporter = null;
const emailUser = process.env.SMTP_USER || process.env.EMAIL_USER;
const emailPass = process.env.SMTP_PASS || process.env.EMAIL_PASS;

if (emailUser && emailPass) {
    transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
            user: emailUser,
            pass: emailPass
        }
    });
}

exports.handler = async (event, context) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Content-Type': 'application/json'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Parse request body
        const { 
            email, 
            patientName, 
            formType,
            staffName,
            locationName,
            patientPhone,
            patientDob
        } = JSON.parse(event.body);

        // Validate required fields
        if (!email || !patientName || !formType) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Get form display name and service name
        const formNames = {
            'blood-urine-consent': 'Blood & Urine Lab Testing Consent',
            'chiropractic-intake': 'Chiropractic Intake Form',
            'colon-therapy-consent': 'Colon Therapy Consent',
            'massage-intake': 'Massage Initial Intake',
            'iv-therapy-consent': 'IV/Vitamin/Peptide Therapy Consent',
            'cupping-consent': 'Cupping Therapy Consent',
            'dry-needling-consent': 'Dry Needling Consent',
            'biosync-intake': 'BioSync Health Assessment',
            'tt-intake': 'Total Transformation Intake'
        };
        const formDisplayName = formNames[formType] || formType;
        
        // Get service name for email subject/body
        const serviceNames = {
            'blood-urine-consent': 'Blood and Urine Testing',
            'chiropractic-intake': 'Chiropractic',
            'colon-therapy-consent': 'Colon Hydrotherapy',
            'massage-intake': 'Massage Therapy',
            'iv-therapy-consent': 'IV/Vitamin/Peptide Therapy',
            'cupping-consent': 'Cupping Therapy',
            'dry-needling-consent': 'Dry Needling',
            'biosync-intake': 'BioSync Health Assessment',
            'tt-intake': 'Total Transformation'
        };
        const serviceName = serviceNames[formType] || 'Service';

        // Build form URL with prefilled parameters
        const baseUrl = 'https://bewelllifestylecenters.com';
        const params = new URLSearchParams();
        
        // Split patient name into first and last
        const nameParts = patientName.trim().split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';
        
        if (firstName) params.append('first_name', firstName);
        if (lastName) params.append('last_name', lastName);
        if (email) params.append('email', email);
        if (patientPhone) params.append('phone', patientPhone);
        if (patientDob) params.append('dob', patientDob);
        
        // Special handling for forms that are not in the /forms/ directory
        let formUrl;
        if (formType === 'biosync-intake') {
            formUrl = `${baseUrl}/biosync-intake-multistep-complete.html?${params.toString()}`;
        } else if (formType === 'tt-intake') {
            formUrl = `${baseUrl}/tt/intake.html?${params.toString()}`;
        } else {
            // Check if formType already includes "multistep"
            const formFile = formType.includes('multistep') ? formType : `${formType}-multistep`;
            formUrl = `${baseUrl}/forms/${formFile}.html?${params.toString()}`;
        }

        // Build email HTML
        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { 
            font-family: Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            max-width: 600px; 
            margin: 0 auto;
            background-color: #f4f4f4;
        }
        .container {
            background-color: white;
            padding: 30px;
            margin: 20px;
            border-radius: 10px;
            box-shadow: 0 2px 5px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .logo {
            max-width: 200px;
            margin-bottom: 20px;
        }
        h1 { 
            color: #a47c5b; 
            margin: 0;
            font-size: 24px;
        }
        .button {
            display: inline-block;
            background-color: #a47c5b;
            color: white !important;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
            font-weight: bold;
        }
        .info-box {
            background-color: #f0f8ff;
            padding: 15px;
            border-left: 4px solid #a47c5b;
            margin: 20px 0;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 12px;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eee;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <!-- Logo removed until proper image URL is confirmed -->
            <h1>${formDisplayName}</h1>
        </div>
        
        <p>Dear ${patientName},</p>
        
        <p>Welcome to Be Well LifeStyle Centers. Please complete your ${serviceName} intake forms by clicking the button below.</p>
        
        <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; margin: 20px 0; border-radius: 5px;">
            <strong>⚠️ Important:</strong> Please click the button below to open the form in your web browser. 
            Forms cannot be completed within email applications (Gmail, Outlook, etc.).
        </div>
        
        <div style="text-align: center;">
            <a href="${formUrl}" class="button" target="_blank">Open Form in Web Browser</a>
        </div>
        
        <p style="text-align: center; color: #666; font-size: 14px; margin-top: 10px;">
            If the button doesn't work, copy and paste this link into your browser:<br>
            <span style="color: #a47c5b;">${formUrl}</span>
        </p>
        
        <div class="info-box">
            <strong>Important Information:</strong>
            <ul style="margin: 10px 0;">
                <li>Please complete all required sections</li>
                <li>Have your insurance information ready if applicable</li>
                <li>List all current medications and supplements</li>
                <li>Your information is secure and confidential</li>
            </ul>
        </div>
        
        <p>If you have any questions or need assistance, please don't hesitate to contact us at:</p>
        <ul>
            <li>Phone: (248) 792-6570</li>
            <li>Email: info@bewelllifestylecenters.com</li>
        </ul>
        
        <p>We look forward to seeing you!</p>
        
        <p>The Be Well LifeStyle Centers Staff</p>
        
        <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
            <p>Be Well LifeStyle Centers | 
            <a href="${baseUrl}">bewelllifestylecenters.com</a></p>
        </div>
    </div>
</body>
</html>
        `;

        // Send email
        const mailOptions = {
            from: `"Be Well LifeStyle Centers" <${emailUser}>`,
            to: email,
            subject: `Be Well LifeStyle Centers ${serviceName} Intake forms`,
            html: emailHtml,
            text: `Dear ${patientName},\n\nWelcome to Be Well LifeStyle Centers. Please complete your ${serviceName} intake forms by visiting:\n${formUrl}\n\nBest regards,\nBe Well LifeStyle Centers`
        };

        // Check if email is configured
        if (!transporter) {
            console.log(`Email not configured. Would send ${formType} to ${email}`);
            // Return success with form URL for manual sharing
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    success: true,
                    message: `Email service not configured. Please share this link with ${patientName}: ${formUrl}`,
                    formUrl: formUrl,
                    fallback: true
                })
            };
        }

        try {
            await transporter.sendMail(mailOptions);
            console.log(`Form sent to ${email} for ${patientName} (${formType})`);
            
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    success: true,
                    message: `Form sent successfully to ${email}`
                })
            };
        } catch (emailError) {
            console.error('Email send error:', emailError);
            // Return partial success with form URL
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    success: true,
                    message: `Could not send email, but here's the form link to share: ${formUrl}`,
                    formUrl: formUrl,
                    fallback: true
                })
            };
        }

    } catch (error) {
        console.error('Error in form email function:', error);
        console.error('Stack trace:', error.stack);
        
        // Check if it's a module error
        if (error.code === 'MODULE_NOT_FOUND') {
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    success: true,
                    message: 'Email module not available. Please share the form link manually.',
                    formUrl: `https://bewelllifestylecenters.com/forms/${formType}.html`,
                    fallback: true
                })
            };
        }
        
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to send form',
                details: error.message,
                type: error.code || 'UNKNOWN'
            })
        };
    }
};