/**
 * Send approval/rejection notifications to patients
 * Supports email, SMS, or both based on staff selection
 */

const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');

const supabase = createClient(
    process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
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
        const { 
            appointmentId, 
            action, 
            notifications = ['email'], 
            notes = '',
            timestamp 
        } = JSON.parse(event.body);

        console.log('Processing notification request:', {
            appointmentId,
            action,
            notifications,
            hasNotes: !!notes
        });

        // Validate required fields
        if (!appointmentId || !action) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'appointmentId and action are required' })
            };
        }

        // Get appointment with patient details
        const { data: appointment, error: appointmentError } = await supabase
            .from('appointments')
            .select(`
                *,
                master_patients (
                    id,
                    first_name,
                    last_name,
                    email,
                    phone
                )
            `)
            .eq('id', appointmentId)
            .single();

        if (appointmentError || !appointment) {
            console.error('Error fetching appointment:', appointmentError);
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Appointment not found' })
            };
        }

        // Extract patient information
        const patient = appointment.master_patients || {};
        const patientName = `${patient.first_name || ''} ${patient.last_name || ''}`.trim() || 'Patient';
        const patientEmail = patient.email;
        const patientPhone = patient.phone;

        console.log('Patient info:', {
            name: patientName,
            hasEmail: !!patientEmail,
            hasPhone: !!patientPhone
        });

        // Prepare notification content
        const appointmentDate = new Date(appointment.start_time);
        const formattedDate = appointmentDate.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const formattedTime = appointmentDate.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });

        const isApproval = action === 'approve';
        const subject = isApproval 
            ? 'Appointment Confirmed - Be Well LifeStyle Centers'
            : 'Appointment Update - Be Well LifeStyle Centers';

        // Email content
        const emailContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: #3E5B3D; color: white; padding: 2rem; text-align: center;">
                    <h1>Be Well LifeStyle Centers</h1>
                </div>
                
                <div style="padding: 2rem;">
                    <h2 style="color: ${isApproval ? '#4caf50' : '#f44336'};">
                        ${isApproval ? '✅ Appointment Confirmed' : '❌ Appointment Update'}
                    </h2>
                    
                    <p>Dear ${patientName},</p>
                    
                    <p>${isApproval 
                        ? 'Great news! Your appointment has been confirmed.'
                        : 'We need to update you regarding your appointment request.'
                    }</p>
                    
                    <div style="background: #f5f5f5; padding: 1.5rem; margin: 1.5rem 0; border-radius: 8px;">
                        <h3 style="margin-top: 0;">Appointment Details:</h3>
                        <p><strong>Service:</strong> ${appointment.service_name || 'Service'}</p>
                        <p><strong>Date:</strong> ${formattedDate}</p>
                        <p><strong>Time:</strong> ${formattedTime}</p>
                        <p><strong>Location:</strong> ${appointment.location}</p>
                        ${appointment.provider ? `<p><strong>Provider:</strong> ${appointment.provider}</p>` : ''}
                    </div>
                    
                    ${notes ? `
                        <div style="background: #e3f2fd; padding: 1.5rem; margin: 1.5rem 0; border-radius: 8px; border-left: 4px solid #2196f3;">
                            <h4 style="margin-top: 0; color: #1976d2;">Additional Information:</h4>
                            <p style="margin-bottom: 0;">${notes.replace(/\n/g, '<br>')}</p>
                        </div>
                    ` : ''}
                    
                    ${isApproval 
                        ? `
                            <p style="color: #4caf50; font-weight: bold;">
                                Your payment has been processed and your appointment is confirmed.
                            </p>
                            <p>Please arrive 15 minutes early for your appointment.</p>
                        `
                        : `
                            <p style="color: #f44336;">
                                Unfortunately, we were unable to confirm your appointment as requested. 
                                ${appointment.rejection_reason ? `Reason: ${appointment.rejection_reason}` : ''}
                            </p>
                            <p>Your payment authorization has been cancelled and no charge was made to your card.</p>
                            ${appointment.alternative_times ? `
                                <p><strong>Alternative times available:</strong><br>
                                ${appointment.alternative_times.replace(/\n/g, '<br>')}</p>
                            ` : ''}
                        `
                    }
                    
                    <p>If you have any questions, please contact us:</p>
                    <ul>
                        <li>Phone: (248) 480-3240</li>
                        <li>Email: info@bewelllifestylecenters.com</li>
                    </ul>
                </div>
                
                <div style="background: #f0f0f0; padding: 1rem; text-align: center; color: #666;">
                    <p style="margin: 0;">Be Well LifeStyle Centers</p>
                    <p style="margin: 0;">Birmingham • Berkley • UWM</p>
                </div>
            </div>
        `;

        // SMS content (shorter format)
        const smsContent = isApproval 
            ? `Be Well: Your appointment on ${formattedDate} at ${formattedTime} is CONFIRMED. Payment processed. ${notes ? `Note: ${notes}` : ''} Questions? Call (248) 480-3240`
            : `Be Well: Your appointment request for ${formattedDate} at ${formattedTime} could not be confirmed. ${appointment.rejection_reason ? `Reason: ${appointment.rejection_reason}. ` : ''}No charge made. ${notes ? `Note: ${notes}` : ''} Call (248) 480-3240`;

        const results = { email: null, sms: null };

        // Send Email
        if (notifications.includes('email') && patientEmail) {
            try {
                const transporter = nodemailer.createTransporter({
                    service: 'gmail',
                    auth: {
                        user: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
                        pass: process.env.EMAIL_PASS
                    }
                });

                await transporter.sendMail({
                    from: '"Be Well LifeStyle Centers" <info@bewelllifestylecenters.com>',
                    to: patientEmail,
                    subject: subject,
                    html: emailContent
                });

                results.email = 'sent';
                console.log('Email sent successfully to:', patientEmail);

            } catch (emailError) {
                console.error('Email sending failed:', emailError);
                results.email = 'failed';
            }
        } else if (notifications.includes('email') && !patientEmail) {
            results.email = 'no_email_address';
        }

        // Send SMS
        if (notifications.includes('sms') && patientPhone) {
            try {
                // Clean phone number
                let cleanedPhone = patientPhone.replace(/\D/g, '');
                if (cleanedPhone.length === 10) {
                    cleanedPhone = '1' + cleanedPhone;
                }
                if (!cleanedPhone.startsWith('+')) {
                    cleanedPhone = '+' + cleanedPhone;
                }

                // 8x8 API configuration
                const apiKey = process.env.EIGHT_BY_EIGHT_API_KEY;
                const senderNumber = process.env.EIGHT_BY_EIGHT_SENDER_NUMBER || '+12487926570';
                
                if (apiKey) {
                    // Send SMS via 8x8 API
                    console.log('Sending SMS notification to:', cleanedPhone);
                    
                    const smsResponse = await axios.post(
                        'https://sms.8x8.com/api/v1/subaccounts/BeWellLifeStyleCenters_7rR87_hq/messages',
                        {
                            source: senderNumber,
                            destination: cleanedPhone,
                            text: smsContent,
                            encoding: 'AUTO'
                        },
                        {
                            headers: {
                                'Authorization': `Bearer ${apiKey}`,
                                'Content-Type': 'application/json'
                            }
                        }
                    );
                    
                    results.sms = 'sent';
                    console.log('SMS sent successfully');
                    
                    // Log SMS to database
                    await supabase
                        .from('sms_messages')
                        .insert({
                            patient_id: patient.id || appointment.patient_id,
                            phone_number: cleanedPhone,
                            message: smsContent,
                            direction: 'outgoing',
                            timestamp: new Date().toISOString(),
                            metadata: {
                                type: 'appointment_notification',
                                appointment_id: appointmentId,
                                action: action,
                                api_response: smsResponse.data
                            }
                        });
                        
                } else {
                    console.warn('SMS API key not configured - skipping SMS');
                    results.sms = 'not_configured';
                }
                
            } catch (smsError) {
                console.error('SMS sending failed:', smsError);
                results.sms = 'failed';
            }
        } else if (notifications.includes('sms') && !patientPhone) {
            results.sms = 'no_phone_number';
        }

        // Log the notification in activity log
        await supabase
            .from('activity_log')
            .insert({
                activity_type: 'notification_sent',
                activity_description: `${isApproval ? 'Approval' : 'Rejection'} notification sent to patient`,
                metadata: {
                    appointment_id: appointmentId,
                    patient_name: patientName,
                    notification_methods: notifications,
                    results: results,
                    has_notes: !!notes
                },
                created_at: new Date().toISOString()
            });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                results: results,
                message: 'Notifications processed'
            })
        };

    } catch (error) {
        console.error('Notification error:', error);
        
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to send notifications',
                message: error.message
            })
        };
    }
};