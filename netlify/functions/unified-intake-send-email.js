const nodemailer = require('nodemailer');

// Load environment variables
require('dotenv').config();

// Initialize email transporter only if credentials exist
let transporter = null;
const emailUser = process.env.EMAIL_USER || process.env.SMTP_USER || 'info@bewelllifestylecenters.com';
const emailPass = process.env.EMAIL_PASS || process.env.SMTP_PASS;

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
            services,
            formUrl,
            patientPhone,
            staffName,
            locationName
        } = JSON.parse(event.body);

        // Validate required fields
        if (!email || !formUrl) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Parse services into readable format
        let servicesList = '';
        let serviceNames = [];
        if (services) {
            const serviceMap = {
                'chiropractic': 'Chiropractic Care',
                'massage': 'Massage Therapy',
                'cupping': 'Cupping Therapy',
                'dry-needling': 'Dry Needling',
                'colon-therapy': 'Colon Hydrotherapy',
                'iv-therapy': 'IV Therapy',
                'nad-iv': 'NAD+ IV',
                'vitamin-injection': 'Vitamin Injections',
                'peptide': 'Peptide Therapy',
                'blood-urine': 'Blood & Urine Testing'
            };
            
            const selectedServices = services.split(',');
            serviceNames = selectedServices.map(s => serviceMap[s] || s);
            servicesList = serviceNames.join(', ');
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
        .services-box {
            background-color: #e8f5e9;
            padding: 15px;
            border-radius: 5px;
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
            <h1>Be Well LifeStyle Centers</h1>
            <h2 style="color: #666; font-size: 18px;">Patient Intake Forms</h2>
        </div>
        
        <p>Dear ${patientName || 'Patient'},</p>
        
        <p>Welcome to Be Well LifeStyle Centers! We're looking forward to helping you on your wellness journey.</p>
        
        ${servicesList ? `
        <div class="services-box">
            <strong>Selected Services:</strong><br>
            ${servicesList}
        </div>
        ` : ''}
        
        <p>Please complete your intake forms by clicking the button below. The form will be pre-filled with any information we have on file.</p>
        
        <div style="text-align: center;">
            <a href="${formUrl}" class="button">Complete Your Intake Forms</a>
        </div>
        
        <div class="info-box">
            <strong>Before Your Visit:</strong>
            <ul style="margin: 10px 0;">
                <li>Please complete all required sections</li>
                <li>Have your insurance information ready (if applicable)</li>
                <li>List all current medications and supplements</li>
                <li>The form takes approximately 10-15 minutes to complete</li>
                <li>Your responses will be securely saved</li>
            </ul>
        </div>
        
        <p>If you have any questions or need assistance completing the forms, please contact us:</p>
        <ul>
            <li>Phone: (248) 792-6570</li>
            <li>Email: info@bewelllifestylecenters.com</li>
        </ul>
        
        <p>We look forward to seeing you soon!</p>
        
        <p>Warm regards,<br>
        ${staffName || 'The Be Well Team'}<br>
        ${locationName || 'Be Well LifeStyle Centers'}</p>
        
        <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
            <p>Be Well LifeStyle Centers | Birmingham • Berkley • UWM</p>
            <p><a href="https://bewelllifestylecenters.com">bewelllifestylecenters.com</a></p>
        </div>
    </div>
</body>
</html>
        `;

        // Plain text version
        const textContent = `Dear ${patientName || 'Patient'},

Welcome to Be Well LifeStyle Centers! We're looking forward to helping you on your wellness journey.

${servicesList ? `Selected Services: ${servicesList}\n\n` : ''}Please complete your intake forms by visiting:
${formUrl}

Before Your Visit:
- Please complete all required sections
- Have your insurance information ready (if applicable)
- List all current medications and supplements
- The form takes approximately 10-15 minutes to complete
- Your responses will be securely saved

If you have any questions or need assistance, please contact us:
Phone: (248) 792-6570
Email: info@bewelllifestylecenters.com

We look forward to seeing you soon!

Warm regards,
${staffName || 'The Be Well Team'}
${locationName || 'Be Well LifeStyle Centers'}`;

        // Send email
        const mailOptions = {
            from: `"Be Well LifeStyle Centers" <${emailUser}>`,
            to: email,
            subject: `Welcome to Be Well - Please Complete Your Intake Forms`,
            html: emailHtml,
            text: textContent
        };

        // Check if email is configured
        if (!transporter) {
            console.log(`Email not configured. Would send unified form to ${email}`);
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
            console.log(`Unified form sent to ${email} for ${patientName}`);
            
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
        console.error('Error in unified form email function:', error);
        console.error('Stack trace:', error.stack);
        
        // Check if it's a module error
        if (error.code === 'MODULE_NOT_FOUND') {
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    success: true,
                    message: 'Email module not available. Please share the form link manually.',
                    formUrl: event.body ? JSON.parse(event.body).formUrl : 'https://bewelllifestylecenters.com/forms/unified-intake.html',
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