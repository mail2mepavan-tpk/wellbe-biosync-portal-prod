const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Load environment variables
require('dotenv').config();

// Initialize Supabase client
const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

// Initialize email transporter
const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

// Generate secure token
function generateSecureToken() {
    return crypto.randomBytes(32).toString('hex');
}

// Hash token for storage
function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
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
            patientId, 
            email, 
            patientName, 
            formType,
            prefilledData,
            staffName,
            locationName
        } = JSON.parse(event.body);

        // Validate required fields
        if (!email || !patientName || !formType) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Generate secure token
        const token = generateSecureToken();
        const tokenHash = hashToken(token);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

        // Store token in database
        const { error: tokenError } = await supabase
            .from('patient_form_tokens')
            .insert({
                token_hash: tokenHash,
                patient_id: patientId || null,
                form_type: formType,
                email: email,
                expires_at: expiresAt.toISOString(),
                prefilled_data: prefilledData || {},
                created_by: staffName || 'Unknown Staff',
                location: locationName || 'Unknown'
            });

        if (tokenError) {
            console.error('Token storage error:', tokenError);
            throw new Error('Failed to create secure form link');
        }

        // Build form URL
        const baseUrl = 'https://bewelllifestylecenters.com';
        const formUrl = `${baseUrl}/patient-intake-form-prefilled.html?token=${token}`;

        // Get form display name
        const formNames = {
            'blood-urine-consent': 'Blood & Urine Lab Testing Consent',
            'chiropractic-intake': 'Chiropractic Client Initial Intake',
            'colon-therapy-consent': 'Colon Therapy Consent',
            'massage-intake': 'Massage Initial Intake',
            'iv-therapy-consent': 'IV/Vitamin/Peptide Therapy Consent'
        };
        const formDisplayName = formNames[formType] || formType;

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
            <img src="${baseUrl}/images/be-well-logo.png" alt="Be Well Lifestyle Centers" class="logo">
            <h1>${formDisplayName}</h1>
        </div>
        
        <p>Dear ${patientName},</p>
        
        <p>Welcome to Be Well Lifestyle Centers! Please complete your ${formDisplayName.toLowerCase()} by clicking the button below:</p>
        
        <div style="text-align: center;">
            <a href="${formUrl}" class="button">Complete Your Form</a>
        </div>
        
        <div class="info-box">
            <strong>Important Information:</strong>
            <ul style="margin: 10px 0;">
                <li>This form has been personalized for you with some information already filled in</li>
                <li>Please review and complete all remaining sections</li>
                <li>This link will expire in 7 days</li>
                <li>Your information is secure and encrypted</li>
            </ul>
        </div>
        
        <p>If you have any questions or need assistance, please don't hesitate to contact us at:</p>
        <ul>
            <li>Phone: (256) 882-4440</li>
            <li>Email: info@bewelllifestylecenters.com</li>
        </ul>
        
        <p>We look forward to seeing you soon!</p>
        
        <p>Best regards,<br>
        ${staffName || 'The Be Well Team'}<br>
        ${locationName ? `Be Well Lifestyle Centers - ${locationName}` : 'Be Well Lifestyle Centers'}</p>
        
        <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
            <p>Be Well Lifestyle Centers | 
            <a href="${baseUrl}">bewelllifestylecenters.com</a></p>
        </div>
    </div>
</body>
</html>
        `;

        // Send email
        const mailOptions = {
            from: `"Be Well Lifestyle Centers" <${process.env.SMTP_USER}>`,
            to: email,
            subject: `${formDisplayName} - Be Well Lifestyle Centers`,
            html: emailHtml,
            text: `Dear ${patientName},\n\nPlease complete your ${formDisplayName} by visiting:\n${formUrl}\n\nThis link will expire in 7 days.\n\nBest regards,\nBe Well Lifestyle Centers`
        };

        await transporter.sendMail(mailOptions);

        // Log the action
        console.log(`Prefilled form sent to ${email} for ${patientName} (${formType})`);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: `Form sent successfully to ${email}`,
                formUrl: formUrl // For debugging only, remove in production
            })
        };

    } catch (error) {
        console.error('Error sending prefilled form:', error);
        
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to send form',
                details: error.message
            })
        };
    }
};