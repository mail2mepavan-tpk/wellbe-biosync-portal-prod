// Netlify Function: Appointment Approval Handler
// Handles approval/denial of appointments with notifications and database updates

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

exports.handler = async (event, context) => {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization',
                'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
            },
            body: ''
        };
    }

    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                success: false, 
                error: 'Method not allowed. Use POST.' 
            })
        };
    }

    try {
        // Parse request body
        const { 
            appointmentId, 
            action, 
            customMessage, 
            sendEmail, 
            sendSMS,
            staffUser 
        } = JSON.parse(event.body);

        // Validate required fields
        if (!appointmentId || !action) {
            return {
                statusCode: 400,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Missing required fields: appointmentId, action' 
                })
            };
        }

        // Validate action
        if (!['approve', 'deny', 'approved', 'declined'].includes(action)) {
            return {
                statusCode: 400,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Invalid action. Must be approve, deny, approved, or declined' 
                })
            };
        }

        // Initialize Supabase client
        const supabase = createClient(supabaseUrl, supabaseServiceKey);

        // Get appointment details first
        const { data: appointment, error: fetchError } = await supabase
            .from('appointments')
            .select('*')
            .eq('id', appointmentId)
            .single();

        if (fetchError || !appointment) {
            return {
                statusCode: 404,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Appointment not found' 
                })
            };
        }

        // Determine new status
        let newStatus;
        if (action === 'approve' || action === 'approved') {
            newStatus = 'approved';
        } else if (action === 'deny' || action === 'declined') {
            newStatus = 'declined';
        }

        // Update appointment status
        const { error: updateError } = await supabase
            .from('appointments')
            .update({
                status: newStatus,
                updated_at: new Date().toISOString(),
                staff_notes: customMessage || null,
                approved_by: staffUser || null,
                approved_at: newStatus === 'approved' ? new Date().toISOString() : null
            })
            .eq('id', appointmentId);

        if (updateError) {
            console.error('Error updating appointment:', updateError);
            return {
                statusCode: 500,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Failed to update appointment status' 
                })
            };
        }

        // Send notifications if requested
        let notificationResults = {};
        if (sendEmail || sendSMS) {
            try {
                notificationResults = await sendPatientNotification({
                    appointment,
                    action: newStatus,
                    customMessage,
                    sendEmail,
                    sendSMS
                });
            } catch (notifError) {
                console.error('Notification error:', notifError);
                // Don't fail the entire request for notification errors
                notificationResults = { 
                    error: 'Appointment updated but notification failed: ' + notifError.message 
                };
            }
        }

        // Update master patient database if needed
        try {
            await updateMasterPatientDatabase(appointment, supabase);
        } catch (masterError) {
            console.error('Master patient database update error:', masterError);
            // Don't fail the request for this
        }

        // Log activity
        try {
            await logActivity({
                supabase,
                type: 'appointment_approval',
                description: `Appointment ${newStatus} for ${appointment.first_name} ${appointment.last_name}`,
                metadata: {
                    appointment_id: appointmentId,
                    action: newStatus,
                    staff_user: staffUser,
                    custom_message: customMessage
                }
            });
        } catch (logError) {
            console.error('Activity logging error:', logError);
            // Don't fail the request for logging errors
        }

        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                success: true, 
                message: `Appointment ${newStatus} successfully`,
                appointment: {
                    id: appointmentId,
                    status: newStatus,
                    patient_name: `${appointment.first_name} ${appointment.last_name}`,
                    service: appointment.service_name
                },
                notifications: notificationResults
            })
        };

    } catch (error) {
        console.error('Appointment approval handler error:', error);
        return {
            statusCode: 500,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                success: false, 
                error: 'Internal server error: ' + error.message 
            })
        };
    }
};

// Send notification to patient
async function sendPatientNotification({ appointment, action, customMessage, sendEmail, sendSMS }) {
    const results = {};

    if (sendEmail) {
        try {
            // Use existing email notification system
            const emailResult = await sendAppointmentEmail({
                appointment,
                action,
                customMessage
            });
            results.email = emailResult;
        } catch (error) {
            results.email = { success: false, error: error.message };
        }
    }

    if (sendSMS) {
        try {
            // Use existing SMS notification system (if available)
            const smsResult = await sendAppointmentSMS({
                appointment,
                action,
                customMessage
            });
            results.sms = smsResult;
        } catch (error) {
            results.sms = { success: false, error: error.message };
        }
    }

    return results;
}

// Send appointment email notification
async function sendAppointmentEmail({ appointment, action, customMessage }) {
    // This would integrate with existing email system
    // For now, return a placeholder response
    const nodemailer = require('nodemailer');
    
    try {
        // Configure email transporter (using existing Be Well SMTP settings)
        const transporter = nodemailer.createTransporter({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER || 'bewellnotifications@gmail.com',
                pass: process.env.EMAIL_PASS || 'your-app-password'
            }
        });

        const subject = `Be Well Appointment ${action === 'approved' ? 'Approved' : 'Update'}`;
        const htmlContent = generateEmailTemplate({ appointment, action, customMessage });

        const mailOptions = {
            from: 'Be Well LifeStyle Centers <bewellnotifications@gmail.com>',
            to: appointment.email,
            subject: subject,
            html: htmlContent
        };

        const result = await transporter.sendMail(mailOptions);
        
        return { 
            success: true, 
            messageId: result.messageId,
            message: 'Email sent successfully' 
        };
        
    } catch (error) {
        console.error('Email sending error:', error);
        return { 
            success: false, 
            error: error.message 
        };
    }
}

// Generate email template
function generateEmailTemplate({ appointment, action, customMessage }) {
    const statusColor = action === 'approved' ? '#28a745' : '#dc3545';
    const statusText = action === 'approved' ? 'Approved' : 'Declined';
    
    return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #3E5B3D, #2c4a2c); color: white; padding: 30px; border-radius: 12px; text-align: center; margin-bottom: 30px;">
            <h1 style="margin: 0; font-size: 28px;">Be Well LifeStyle Centers</h1>
            <h2 style="margin: 10px 0 0 0; font-size: 20px; font-weight: normal;">Appointment ${statusText}</h2>
        </div>
        
        <div style="background: #f8f9fa; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h3 style="color: #3E5B3D; margin-top: 0;">Dear ${appointment.first_name},</h3>
            
            <p>Your appointment request has been <strong style="color: ${statusColor};">${statusText.toLowerCase()}</strong>.</p>
            
            <div style="background: white; border-radius: 6px; padding: 15px; margin: 20px 0;">
                <h4 style="margin-top: 0; color: #3E5B3D;">Appointment Details:</h4>
                <p><strong>Service:</strong> ${appointment.service_name}</p>
                <p><strong>Location:</strong> ${appointment.location}</p>
                <p><strong>Date:</strong> ${appointment.appointment_date ? new Date(appointment.appointment_date).toLocaleDateString() : 'TBD'}</p>
                <p><strong>Time:</strong> ${appointment.appointment_time || 'TBD'}</p>
            </div>
            
            ${customMessage ? `
                <div style="background: #e3f2fd; border-left: 4px solid #2196f3; padding: 15px; margin: 20px 0;">
                    <h4 style="margin-top: 0; color: #1976d2;">Additional Information:</h4>
                    <p style="margin-bottom: 0;">${customMessage}</p>
                </div>
            ` : ''}
            
            ${action === 'approved' ? `
                <p style="color: #28a745; font-weight: 600;">We look forward to seeing you!</p>
                <p>Please arrive 15 minutes early for your appointment. If you need to reschedule or have any questions, please call us at <strong>(248) 644-9700</strong>.</p>
            ` : `
                <p style="color: #dc3545;">We apologize that we cannot accommodate your appointment request at this time.</p>
                <p>Please feel free to contact us at <strong>(248) 644-9700</strong> to discuss alternative options or schedule for a different time.</p>
            `}
        </div>
        
        <div style="border-top: 2px solid #e9ecef; padding-top: 20px; text-align: center; color: #6c757d; font-size: 14px;">
            <p style="margin-bottom: 10px;"><strong>Be Well LifeStyle Centers</strong></p>
            <p style="margin: 5px 0;">Birmingham • Berkley • UWM</p>
            <p style="margin: 5px 0;">Phone: (248) 644-9700</p>
            <p style="margin: 5px 0;">Email: info@bewelllifestylecenters.com</p>
            <p style="margin: 15px 0 0 0;">
                <a href="https://bewelllifestylecenters.com" style="color: #3E5B3D; text-decoration: none;">bewelllifestylecenters.com</a>
            </p>
        </div>
    </div>
    `;
}

// Send appointment SMS notification
async function sendAppointmentSMS({ appointment, action, customMessage }) {
    // Placeholder for SMS functionality
    // This would integrate with Twilio or similar service
    return { 
        success: false, 
        error: 'SMS functionality not yet implemented' 
    };
}

// Update master patient database
async function updateMasterPatientDatabase(appointment, supabase) {
    try {
        // Check if patient exists in master database
        const { data: existingPatient } = await supabase
            .from('master_patients')
            .select('id')
            .eq('email', appointment.email)
            .single();

        if (!existingPatient) {
            // Create new patient record
            const { error: insertError } = await supabase
                .from('master_patients')
                .insert({
                    first_name: appointment.first_name,
                    last_name: appointment.last_name,
                    email: appointment.email,
                    mobile_phone: appointment.phone,
                    preferred_location: appointment.location,
                    is_new_patient: appointment.first_visit === 'yes',
                    created_at: new Date().toISOString()
                });

            if (insertError) {
                console.error('Error creating master patient record:', insertError);
            }
        }
    } catch (error) {
        console.error('Master patient database update error:', error);
    }
}

// Log activity
async function logActivity({ supabase, type, description, metadata }) {
    try {
        await supabase
            .from('activity_logs')
            .insert({
                activity_type: type,
                activity_description: description,
                metadata: metadata,
                created_at: new Date().toISOString()
            });
    } catch (error) {
        console.error('Activity logging error:', error);
    }
}