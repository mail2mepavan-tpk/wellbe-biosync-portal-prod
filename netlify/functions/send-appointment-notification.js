const nodemailer = require('nodemailer');

exports.handler = async (event, context) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const data = JSON.parse(event.body);
        const {
            appointment_id,
            patient_email,
            patient_phone,
            patient_name,
            action,
            service_name,
            appointment_date,
            appointment_time,
            location,
            custom_message,
            send_email,
            send_sms
        } = data;

        const results = {
            email_sent: false,
            sms_sent: false,
            errors: []
        };

        // Determine status message
        const statusMessage = action === 'approved' 
            ? 'CONFIRMED' 
            : action === 'declined' 
                ? 'DECLINED' 
                : 'UPDATED';

        const statusColor = action === 'approved' 
            ? '#28a745' 
            : action === 'declined' 
                ? '#dc3545' 
                : '#ffc107';

        // Send Email Notification
        if (send_email && patient_email) {
            try {
                const transporter = nodemailer.createTransporter({
                    host: process.env.SMTP_HOST || 'smtp.gmail.com',
                    port: 587,
                    secure: false,
                    auth: {
                        user: process.env.SMTP_USER,
                        pass: process.env.SMTP_PASS
                    }
                });

                const subject = `Appointment ${statusMessage} - Be Well LifeStyle Centers`;
                
                const emailTemplate = `
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <meta charset="utf-8">
                        <title>${subject}</title>
                        <style>
                            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
                            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                            .header { background: linear-gradient(135deg, #3E5B3D 0%, #2c4a2c 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
                            .status-badge { display: inline-block; padding: 10px 20px; border-radius: 25px; font-weight: bold; color: white; background: ${statusColor}; margin: 20px 0; }
                            .content { background: white; padding: 30px; border: 1px solid #e9ecef; }
                            .appointment-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
                            .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e9ecef; }
                            .detail-row:last-child { border-bottom: none; }
                            .footer { background: #f8f9fa; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; color: #6c757d; }
                            .button { display: inline-block; background: #3E5B3D; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 10px 0; }
                        </style>
                    </head>
                    <body>
                        <div class="container">
                            <div class="header">
                                <h1>Be Well LifeStyle Centers</h1>
                                <h2>Appointment ${statusMessage}</h2>
                            </div>
                            
                            <div class="content">
                                <p>Dear ${patient_name},</p>
                                
                                <div class="status-badge">
                                    Your appointment has been ${statusMessage}
                                </div>
                                
                                ${action === 'approved' ? `
                                    <p>Great news! Your appointment has been confirmed. We look forward to seeing you!</p>
                                ` : action === 'declined' ? `
                                    <p>We apologize, but we're unable to accommodate your requested appointment time. Please call us at (248) 792-6570 to reschedule.</p>
                                ` : ''}
                                
                                <div class="appointment-details">
                                    <h3>Appointment Details</h3>
                                    <div class="detail-row">
                                        <span><strong>Service:</strong></span>
                                        <span>${service_name}</span>
                                    </div>
                                    <div class="detail-row">
                                        <span><strong>Date:</strong></span>
                                        <span>${appointment_date}</span>
                                    </div>
                                    <div class="detail-row">
                                        <span><strong>Time:</strong></span>
                                        <span>${appointment_time}</span>
                                    </div>
                                    <div class="detail-row">
                                        <span><strong>Location:</strong></span>
                                        <span>${location}</span>
                                    </div>
                                </div>
                                
                                ${custom_message ? `
                                    <div style="background: #e6f3ff; padding: 15px; border-radius: 6px; margin: 20px 0;">
                                        <h4>Additional Information:</h4>
                                        <p>${custom_message}</p>
                                    </div>
                                ` : ''}
                                
                                ${action === 'approved' ? `
                                    <div style="background: #d4edda; padding: 15px; border-radius: 6px; margin: 20px 0;">
                                        <h4>Before Your Appointment:</h4>
                                        <ul>
                                            <li>Arrive 15 minutes early</li>
                                            <li>Bring a valid ID</li>
                                            <li>Bring your insurance card (if applicable)</li>
                                            <li>Complete any required forms</li>
                                        </ul>
                                    </div>
                                    
                                    <div style="text-align: center; margin: 30px 0;">
                                        <a href="https://bewelllifestylecenters.com/staff/patient-calendar.html" class="button">
                                            View My Appointments
                                        </a>
                                    </div>
                                ` : ''}
                            </div>
                            
                            <div class="footer">
                                <p><strong>Be Well LifeStyle Centers</strong></p>
                                <p>750 S. Old Woodward Ave., Birmingham, MI 48009</p>
                                <p>Phone: (248) 792-6570 | Email: info@bewelllifestylecenters.com</p>
                                <p><a href="https://bewelllifestylecenters.com">bewelllifestylecenters.com</a></p>
                            </div>
                        </div>
                    </body>
                    </html>
                `;

                await transporter.sendMail({
                    from: `"Be Well LifeStyle Centers" <${process.env.SMTP_USER}>`,
                    to: patient_email,
                    subject: subject,
                    html: emailTemplate
                });

                results.email_sent = true;

            } catch (error) {
                console.error('Email error:', error);
                results.errors.push(`Email failed: ${error.message}`);
            }
        }

        // Send SMS Notification (using Twilio)
        if (send_sms && patient_phone && process.env.TWILIO_ACCOUNT_SID) {
            try {
                const twilio = require('twilio');
                const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

                const smsMessage = action === 'approved' 
                    ? `Hi ${patient_name}, your appointment for ${service_name} on ${appointment_date} at ${appointment_time} has been CONFIRMED at Be Well ${location}. Please arrive 15 minutes early. Questions? Call (248) 792-6570`
                    : action === 'declined'
                    ? `Hi ${patient_name}, we're unable to accommodate your requested appointment time for ${service_name}. Please call (248) 792-6570 to reschedule. Thank you - Be Well LifeStyle Centers`
                    : `Hi ${patient_name}, your appointment status has been updated. Please check your email for details or call (248) 792-6570. - Be Well LifeStyle Centers`;

                await client.messages.create({
                    body: smsMessage,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: patient_phone
                });

                results.sms_sent = true;

            } catch (error) {
                console.error('SMS error:', error);
                results.errors.push(`SMS failed: ${error.message}`);
            }
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                success: true,
                results: results
            })
        };

    } catch (error) {
        console.error('Function error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};