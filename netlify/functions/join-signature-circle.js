/**
 * Join Signature Circle
 * Creates a new member and returns their ID
 */

const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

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

// Generate unique Signature Circle ID
function generateSignatureCircleId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = 'BSC-';
    
    // First segment
    for (let i = 0; i < 4; i++) {
        id += chars[Math.floor(Math.random() * chars.length)];
    }
    
    id += '-';
    
    // Second segment
    for (let i = 0; i < 4; i++) {
        id += chars[Math.floor(Math.random() * chars.length)];
    }
    
    return id;
}

exports.handler = async (event, context) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const data = JSON.parse(event.body);
        
        // Generate unique ID
        let signatureCircleId = generateSignatureCircleId();
        
        // Check if ID exists (unlikely but possible)
        let attempts = 0;
        while (attempts < 5) {
            const { data: existing } = await supabase
                .from('master_patients')
                .select('id')
                .eq('signature_circle_id', signatureCircleId)
                .single();
            
            if (!existing) break;
            
            signatureCircleId = generateSignatureCircleId();
            attempts++;
        }
        
        // Find or create patient
        let patient;
        
        // First try to find by email
        const { data: existingPatient } = await supabase
            .from('master_patients')
            .select('*')
            .eq('email', data.email.toLowerCase())
            .single();
        
        if (existingPatient) {
            // Update existing patient
            const { data: updatedPatient, error: updateError } = await supabase
                .from('master_patients')
                .update({
                    first_name: data.firstName,
                    last_name: data.lastName,
                    phone: data.phone,
                    signature_circle_id: signatureCircleId,
                    signature_circle_status: 'active',
                    signature_circle_joined_at: new Date().toISOString(),
                    signature_circle_auto_reload: data.autoReload || false
                })
                .eq('id', existingPatient.id)
                .select()
                .single();
            
            if (updateError) throw updateError;
            patient = updatedPatient;
        } else {
            // Create new patient
            const { data: newPatient, error: createError } = await supabase
                .from('master_patients')
                .insert({
                    first_name: data.firstName,
                    last_name: data.lastName,
                    email: data.email.toLowerCase(),
                    phone: data.phone,
                    signature_circle_id: signatureCircleId,
                    signature_circle_status: 'active',
                    signature_circle_joined_at: new Date().toISOString(),
                    signature_circle_auto_reload: data.autoReload || false,
                    created_at: new Date().toISOString()
                })
                .select()
                .single();
            
            if (createError) throw createError;
            patient = newPatient;
        }
        
        // Call the SQL function to set up gift card and handle referrals
        const { data: joinResult, error: joinError } = await supabase
            .rpc('join_signature_circle', {
                p_patient_id: patient.id,
                p_referrer_code: data.referralCode || null,
                p_auto_reload: data.autoReload || false,
                p_initial_balance: parseFloat(data.initialBalance) || 0
            });
        
        if (joinError) {
            console.error('Join function error:', joinError);
            // Continue anyway - member is created
        }
        
        // Send welcome email
        if (process.env.EMAIL_PASS) {
            try {
                // Get balance from gift card if available
                let balance = parseFloat(data.initialBalance) || 0;
                if (joinResult && joinResult[0]) {
                    // joinResult might contain balance info
                    balance = joinResult[0].balance || balance;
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
            <p>Dear ${data.firstName} ${data.lastName},</p>
            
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
                    <li><strong>Current Balance: $${balance.toFixed(2)}</strong></li>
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
            <p>This email was sent to ${data.email} for Signature Circle membership ${signatureCircleId}</p>
        </div>
    </div>
</body>
</html>
                `;
                
                await transporter.sendMail({
                    from: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
                    to: data.email,
                    subject: 'Welcome to Signature Circle - Your QR Code is Ready!',
                    html: emailHtml
                });
                
                console.log('Signature Circle welcome email sent to:', data.email);
            } catch (emailError) {
                console.error('Failed to send welcome email:', emailError);
                // Don't fail the whole request if email fails
            }
        } else {
            console.log('EMAIL_PASS not configured, skipping welcome email');
        }
        
        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: true,
                signatureCircleId: signatureCircleId,
                message: 'Welcome to Signature Circle!',
                patientId: patient.id
            })
        };
        
    } catch (error) {
        console.error('Join error:', error);
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: false,
                error: 'Failed to join Signature Circle',
                details: error.message
            })
        };
    }
};