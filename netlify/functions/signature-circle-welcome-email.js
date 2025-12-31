/**
 * Signature Circle Welcome Email
 * Sends welcome email with QR code to new members
 */

const nodemailer = require('nodemailer');

// Create email transporter
const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
        pass: process.env.EMAIL_PASS
    }
});

exports.handler = async (event, context) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { email, name, signatureCircleId, balance } = JSON.parse(event.body);
        
        if (!email || !signatureCircleId) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Email and Signature Circle ID are required' })
            };
        }

        // Generate QR code URL - smaller size
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent('https://bewelllifestylecenters.com/join-signature-circle?ref=' + signatureCircleId)}`;
        
        // Email HTML template
        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #3e5b3d; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { display: inline-block; background: #3e5b3d; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .qr-section { background: #fff; border: 2px solid #3e5b3d; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center; }
        .benefits-list { background: #fff; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Welcome to Signature Circle!</h1>
            <p>Your exclusive wellness membership is now active</p>
        </div>
        <div class="content">
            <p>Dear ${name || 'Valued Member'},</p>
            
            <p>Congratulations! You're now part of the Be Well Signature Circle, our exclusive wellness community.</p>
            
            <div class="qr-section">
                <h2>This is Your Unique QR Code</h2>
                <img src="${qrCodeUrl}" alt="Your Signature Circle QR Code" style="max-width: 200px; margin: 20px 0;">
                <p><strong>Your ID: ${signatureCircleId}</strong></p>
                <p style="font-size: 14px; margin: 15px 20px;">
                    Please use this code for discounts on all services, as well as to allow other people to sign up as your guests.
                </p>
                <a href="${qrCodeUrl}" class="button" download>Download QR Code</a>
            </div>
            
            <div class="benefits-list">
                <h3>Your Member Benefits:</h3>
                <ul>
                    <li><strong>10% Instant Discount</strong> - Show your QR code at checkout</li>
                    <li><strong>$10 Referral Bonus</strong> - You and your friend both get $10 when they join</li>
                    <li><strong>10% Commission</strong> - Earn 10% on every purchase your referrals make</li>
                    <li><strong>Auto-Reload</strong> - Never run out when balance falls below $25</li>
                    <li><strong>Current Balance: $${balance || '0.00'}</strong></li>
                </ul>
            </div>
            
            <h3>How to Use Your Card:</h3>
            <ol>
                <li>Show your QR code at any Be Well location</li>
                <li>Receive automatic 10% discount on all services</li>
                <li>Share your referral link: <br>
                    <code style="background: #f0f0f0; padding: 10px; display: block; margin: 10px 0;">
                    https://bewelllifestylecenters.com/join-signature-circle?ref=${signatureCircleId}
                    </code>
                </li>
            </ol>
            
            <p style="text-align: center; margin-top: 30px;">
                <a href="https://bewelllifestylecenters.com" class="button">Visit Our Website</a>
            </p>
            
            <p>Questions? Call us at (248) 792-6570 or visit any Be Well location.</p>
        </div>
        <div class="footer">
            <p>Be Well LifeStyle Centers<br>
            Transform Your Health, Transform Your Life</p>
            <p>This email was sent to ${email} for Signature Circle membership ${signatureCircleId}</p>
        </div>
    </div>
</body>
</html>
        `;

        // Send email if EMAIL_PASS is configured
        if (process.env.EMAIL_PASS) {
            await transporter.sendMail({
                from: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
                to: email,
                subject: 'Welcome to Signature Circle - Your QR Code is Ready!',
                html: emailHtml
            });
            console.log('Signature Circle welcome email sent to:', email);
        } else {
            console.log('EMAIL_PASS not configured, cannot send email');
            return {
                statusCode: 500,
                body: JSON.stringify({ 
                    error: 'Email service not configured',
                    message: 'EMAIL_PASS environment variable is required' 
                })
            };
        }
        
        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: true,
                message: 'Welcome email sent successfully',
                email,
                signatureCircleId
            })
        };
        
    } catch (error) {
        console.error('Email send error:', error);
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: false,
                error: 'Failed to send welcome email',
                details: error.message
            })
        };
    }
};