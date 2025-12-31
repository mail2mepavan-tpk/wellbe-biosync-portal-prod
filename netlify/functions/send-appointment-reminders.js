// send-appointment-reminders.js
// Sends appointment reminder emails/SMS to patients

const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY
);

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'bewellbiosync@gmail.com',
        pass: process.env.EMAIL_PASS
    }
});

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const body = JSON.parse(event.body);
        const { date } = body;

        // Default to tomorrow if no date provided
        const reminderDate = date || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        // Get appointments for the reminder date
        const { data: appointments, error: appointmentsError } = await supabase
            .from('appointments')
            .select(`
                *,
                services (name, description),
                staff_members (first_name, last_name)
            `)
            .gte('start_time', reminderDate + 'T00:00:00')
            .lte('start_time', reminderDate + 'T23:59:59')
            .in('status', ['scheduled', 'confirmed']);

        if (appointmentsError) {
            throw new Error('Failed to fetch appointments: ' + appointmentsError.message);
        }

        let sent = 0;
        let failed = 0;
        const results = [];

        for (const appointment of appointments) {
            // Skip if no email
            if (!appointment.patient_email) {
                continue;
            }

            // Check if reminder already sent
            const { data: existingReminder } = await supabase
                .from('appointment_reminders')
                .select('id')
                .eq('appointment_id', appointment.id)
                .eq('status', 'sent')
                .single();

            if (existingReminder) {
                continue; // Already sent
            }

            try {
                // Send reminder email
                await sendReminderEmail(appointment);
                
                // Record reminder sent
                await supabase
                    .from('appointment_reminders')
                    .insert({
                        appointment_id: appointment.id,
                        reminder_type: 'email',
                        reminder_time: new Date().toISOString(),
                        status: 'sent',
                        sent_at: new Date().toISOString()
                    });

                sent++;
                results.push({
                    appointment_id: appointment.id,
                    patient: appointment.patient_name,
                    status: 'sent'
                });

            } catch (error) {
                console.error(`Failed to send reminder for appointment ${appointment.id}:`, error);
                
                // Record failure
                await supabase
                    .from('appointment_reminders')
                    .insert({
                        appointment_id: appointment.id,
                        reminder_type: 'email',
                        reminder_time: new Date().toISOString(),
                        status: 'failed',
                        last_error: error.message
                    });

                failed++;
                results.push({
                    appointment_id: appointment.id,
                    patient: appointment.patient_name,
                    status: 'failed',
                    error: error.message
                });
            }
        }

        // Log activity
        await supabase.from('activity_log').insert({
            activity_type: 'appointment_reminders_sent',
            activity_description: `Sent ${sent} appointment reminders for ${reminderDate}`,
            metadata: {
                date: reminderDate,
                total_appointments: appointments.length,
                sent,
                failed,
                results
            },
            performed_by: 'system',
            performed_at: new Date().toISOString()
        });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                date: reminderDate,
                total: appointments.length,
                sent,
                failed,
                results
            })
        };

    } catch (error) {
        console.error('Send reminders error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to send reminders',
                details: error.message 
            })
        };
    }
};

async function sendReminderEmail(appointment) {
    const startTime = new Date(appointment.start_time);
    const formattedDate = startTime.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    const formattedTime = startTime.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });

    const providerName = appointment.staff_members 
        ? `${appointment.staff_members.first_name} ${appointment.staff_members.last_name}`
        : 'our practitioner';

    // Get location details
    const locations = {
        Birmingham: {
            address: '280 Inverness Center Dr, Birmingham, AL 35242',
            phone: '(205) 555-0101',
            parking: 'Free parking available in front of building'
        },
        Berkley: {
            address: '2995 Coolidge Hwy, Berkley, MI 48072',
            phone: '(248) 555-0102',
            parking: 'Street parking and lot behind building'
        },
        UWM: {
            address: '3401 N Downer Ave, Milwaukee, WI 53211',
            phone: '(414) 555-0103',
            parking: 'Parking garage on Oakland Ave'
        }
    };

    const locationInfo = locations[appointment.location] || locations.Birmingham;

    const emailContent = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #3E5B3D 0%, #2E4A2E 100%); color: white; padding: 30px; text-align: center; }
        .content { background: #f9f9f9; padding: 30px; }
        .appointment-box { background: white; padding: 25px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); margin: 20px 0; }
        .info-row { margin: 10px 0; display: flex; align-items: center; }
        .info-label { font-weight: bold; width: 120px; color: #3E5B3D; }
        .btn { display: inline-block; padding: 12px 30px; background: #3E5B3D; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 14px; }
        .important { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Appointment Reminder</h1>
            <p>Be Well LifeStyle Centers</p>
        </div>
        
        <div class="content">
            <p>Dear ${appointment.patient_name},</p>
            
            <p>This is a friendly reminder about your upcoming appointment:</p>
            
            <div class="appointment-box">
                <div class="info-row">
                    <span class="info-label">Date:</span>
                    <span>${formattedDate}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Time:</span>
                    <span>${formattedTime}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Service:</span>
                    <span>${appointment.services.name}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Provider:</span>
                    <span>${providerName}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Location:</span>
                    <span>${appointment.location}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Address:</span>
                    <span>${locationInfo.address}</span>
                </div>
            </div>

            <div class="important">
                <strong>Important Reminders:</strong>
                <ul>
                    <li>Please arrive 10 minutes early to complete any necessary paperwork</li>
                    <li>Bring your insurance card and photo ID</li>
                    <li>Parking: ${locationInfo.parking}</li>
                    ${appointment.notes ? `<li>Special instructions: ${appointment.notes}</li>` : ''}
                </ul>
            </div>

            <center>
                <a href="tel:${locationInfo.phone}" class="btn">
                    Call ${locationInfo.phone} to Confirm
                </a>
            </center>

            <p><strong>Cancellation Policy:</strong> Please provide at least 24 hours notice if you need to cancel or reschedule your appointment.</p>

            ${appointment.balance_due > 0 ? `
            <p><strong>Payment Due:</strong> You have a balance of $${appointment.balance_due.toFixed(2)} due at the time of service.</p>
            ` : ''}
        </div>
        
        <div class="footer">
            <p>Be Well LifeStyle Centers<br>
            ${locationInfo.address}<br>
            ${locationInfo.phone}</p>
            <p>This is an automated reminder. Please do not reply to this email.</p>
        </div>
    </div>
</body>
</html>
    `;

    const mailOptions = {
        from: '"Be Well LifeStyle Centers" <bewellbiosync@gmail.com>',
        to: appointment.patient_email,
        subject: `Appointment Reminder - ${formattedDate}`,
        html: emailContent
    };

    await transporter.sendMail(mailOptions);
}