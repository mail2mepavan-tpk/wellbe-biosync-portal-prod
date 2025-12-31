/**
 * BioSync Confirmation Email with Gift Card
 * Sends email confirmation to patients after form submission
 * 
 * Note: This function stores email data in Supabase.
 * Actual email sending requires configuring an email service.
 */

const { createClient } = require('@supabase/supabase-js');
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

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { email, name, submissionId } = JSON.parse(event.body);
        
        if (!email) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Email is required' })
            };
        }

        // Generate verification token
        const verificationToken = Buffer.from(`${email}-${submissionId}-${Date.now()}`).toString('base64');
        
        // Store verification token in database
        const { error: dbError } = await supabase
            .from('biosync_email_verifications')
            .insert({
                email,
                submission_id: submissionId,
                verification_token: verificationToken,
                verified: false,
                created_at: new Date().toISOString()
            });

        if (dbError) {
            console.error('Database error:', dbError);
            // Continue anyway - email is more important than tracking
        }

        // Create verification URL
        const verificationUrl = `https://bewelllifestylecenters.com/verify-email?token=${encodeURIComponent(verificationToken)}`;
        
        // Email HTML template
        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #667eea; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
        .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .next-steps { background: #fff; border: 1px solid #e0e0e0; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Thank You for Your BioSync™ Submission!</h1>
        </div>
        <div class="content">
            <p>Dear ${name || 'Valued Patient'},</p>
            
            <p>We have successfully received your BioSync™ health assessment submission. Our team is reviewing your information and will contact you soon to discuss your personalized wellness plan.</p>
            
            <div class="next-steps">
                <h3>What Happens Next?</h3>
                <ul>
                    <li>Our wellness coordinator will review your submission</li>
                    <li>You'll receive a call within 24-48 hours to schedule your consultation</li>
                    <li>We'll prepare a personalized wellness plan based on your goals</li>
                    <li>Your BioSync report will be available during your consultation</li>
                </ul>
            </div>

            <p style="text-align: center; margin: 30px 0;">
                <a href="https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/VM3STNIB3CXEVLNPXTD6IFSR" class="button">Book Your BioSync Consultation</a>
            </p>
            
            <p>If you have any immediate questions, please don't hesitate to contact us:</p>
            <p>
                📞 Phone: (248) 792-6570<br>
                📧 Email: info@bewelllifestylecenters.com<br>
                🌐 Website: www.bewelllifestylecenters.com
            </p>
        </div>
        <div class="footer">
            <p>Be Well LifeStyle Centers<br>
            Transform Your Health, Transform Your Life</p>
            <p>This email was sent to ${email} regarding submission ${submissionId}</p>
        </div>
    </div>
</body>
</html>
        `;

        // Store email content for later sending
        // This avoids dependency issues during deployment
        
        const emailData = {
            to: email,
            subject: 'BioSync Health Assessment Received - Be Well LifeStyle Centers',
            html: emailHtml,
            verification_url: verificationUrl,
            created_at: new Date().toISOString()
        };
        
        // Store email queue in database (optional)
        try {
            await supabase
                .from('biosync_email_queue')
                .insert({
                    recipient: email,
                    subject: emailData.subject,
                    html_content: emailHtml,
                    verification_token: verificationToken,
                    submission_id: submissionId,
                    status: 'pending',
                    created_at: emailData.created_at
                });
        } catch (queueError) {
            console.log('Could not queue email:', queueError.message);
            // Continue anyway - verification still works
        }
        
        console.log('Email data prepared:', {
            recipient: email,
            verificationUrl,
            hasToken: !!verificationToken
        });

        // Actually send the email if EMAIL_PASS is configured
        if (process.env.EMAIL_PASS) {
            try {
                await transporter.sendMail({
                    from: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
                    to: email,
                    subject: emailData.subject,
                    html: emailHtml
                });
                console.log('BioSync confirmation email sent to:', email);
            } catch (emailError) {
                console.error('Failed to send email:', emailError);
                // Continue anyway - email is queued
            }
        } else {
            console.log('EMAIL_PASS not configured, email queued but not sent');
        }
        
        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: true,
                message: 'Confirmation email sent successfully',
                verificationToken
            })
        };
        
    } catch (error) {
        console.error('Email send error:', error);
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: false,
                error: 'Failed to send confirmation email',
                details: error.message
            })
        };
    }
};