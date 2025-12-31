/**
 * Netlify Function: waitlist-send-notifications
 * 
 * This function processes pending waitlist notifications and sends
 * emails/SMS to patients about available appointments
 */

const { createClient } = require('@supabase/supabase-js');
const sgMail = require('@sendgrid/mail');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const SENDGRID_FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || 'noreply@bewelllifestylecenters.com';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
sgMail.setApiKey(SENDGRID_API_KEY);

exports.handler = async (event, context) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    try {
        // Get pending notifications
        const { data: pendingNotifications, error: fetchError } = await supabase
            .from('waitlist_notifications')
            .select(`
                *,
                appointment_waitlist (
                    patient_name,
                    patient_email,
                    patient_phone,
                    service_name,
                    location,
                    staff_name
                )
            `)
            .eq('notification_status', 'pending')
            .limit(10); // Process 10 at a time

        if (fetchError) throw fetchError;

        const results = {
            sent: 0,
            failed: 0,
            errors: []
        };

        // Process each notification
        for (const notification of pendingNotifications) {
            try {
                const waitlistEntry = notification.appointment_waitlist;
                
                // Format the appointment details
                const appointmentDate = new Date(notification.available_date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                });
                
                const appointmentTime = formatTime(notification.available_time);
                
                // Create booking link with pre-filled data
                const bookingLink = `${process.env.SITE_URL}/booking?` + 
                    `date=${notification.available_date}` +
                    `&time=${notification.available_time}` +
                    `&service=${waitlistEntry.service_name}` +
                    `&location=${waitlistEntry.location}` +
                    `&staff=${notification.available_staff}` +
                    `&from_waitlist=${notification.waitlist_id}`;

                // Email content
                const emailHtml = `
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <style>
                            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
                            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
                            .appointment-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
                            .btn { display: inline-block; padding: 15px 30px; background: #28a745; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
                            .btn:hover { background: #218838; }
                            .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; }
                        </style>
                    </head>
                    <body>
                        <div class="container">
                            <div class="header">
                                <h1>🎉 Appointment Available!</h1>
                                <p>Great news! An appointment matching your preferences has become available.</p>
                            </div>
                            <div class="content">
                                <p>Hello ${waitlistEntry.patient_name},</p>
                                
                                <p>We're excited to let you know that an appointment slot matching your waitlist preferences has just opened up!</p>
                                
                                <div class="appointment-box">
                                    <h3>Available Appointment:</h3>
                                    <p><strong>📅 Date:</strong> ${appointmentDate}</p>
                                    <p><strong>🕐 Time:</strong> ${appointmentTime}</p>
                                    <p><strong>🏥 Service:</strong> ${waitlistEntry.service_name}</p>
                                    <p><strong>📍 Location:</strong> ${waitlistEntry.location}</p>
                                    <p><strong>👨‍⚕️ Provider:</strong> ${waitlistEntry.staff_name || 'Available Staff'}</p>
                                </div>
                                
                                <center>
                                    <a href="${bookingLink}" class="btn">Book This Appointment Now</a>
                                </center>
                                
                                <p><strong>⚡ Act quickly!</strong> This appointment slot may be booked by another patient if you wait too long.</p>
                                
                                <p>If this time no longer works for you, you can remain on the waitlist for future openings.</p>
                                
                                <div class="footer">
                                    <p>Be Well LifeStyle Centers<br>
                                    Waitlist ID: ${notification.waitlist_id}<br>
                                    <a href="${process.env.SITE_URL}/waitlist/unsubscribe?id=${notification.waitlist_id}">Unsubscribe from waitlist</a></p>
                                </div>
                            </div>
                        </div>
                    </body>
                    </html>
                `;

                // Send email
                const msg = {
                    to: waitlistEntry.patient_email,
                    from: SENDGRID_FROM_EMAIL,
                    subject: '🎉 Appointment Available - Be Well LifeStyle Centers',
                    html: emailHtml,
                    text: `Hello ${waitlistEntry.patient_name}, An appointment matching your preferences is now available: ${appointmentDate} at ${appointmentTime}. Book now: ${bookingLink}`
                };

                await sgMail.send(msg);

                // Update notification status
                await supabase
                    .from('waitlist_notifications')
                    .update({ 
                        notification_status: 'sent',
                        metadata: {
                            ...notification.metadata,
                            sent_at: new Date().toISOString()
                        }
                    })
                    .eq('id', notification.id);

                // Update waitlist entry notification count
                await supabase
                    .from('appointment_waitlist')
                    .update({ 
                        notification_count: supabase.sql`notification_count + 1`,
                        last_notified_at: new Date().toISOString()
                    })
                    .eq('waitlist_id', notification.waitlist_id);

                results.sent++;

            } catch (error) {
                console.error(`Error sending notification ${notification.id}:`, error);
                
                // Update notification status to failed
                await supabase
                    .from('waitlist_notifications')
                    .update({ 
                        notification_status: 'failed',
                        metadata: {
                            ...notification.metadata,
                            error: error.message,
                            failed_at: new Date().toISOString()
                        }
                    })
                    .eq('id', notification.id);

                results.failed++;
                results.errors.push({
                    notificationId: notification.id,
                    error: error.message
                });
            }
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                results: results,
                message: `Sent ${results.sent} notifications, ${results.failed} failed`
            })
        };

    } catch (error) {
        console.error('Error processing notifications:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};

// Helper function to format time
function formatTime(timeString) {
    const [hours, minutes] = timeString.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours > 12 ? hours - 12 : (hours === 0 ? 12 : hours);
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
}