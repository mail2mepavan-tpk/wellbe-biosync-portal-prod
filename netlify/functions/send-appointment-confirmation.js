/**
 * Send Appointment Confirmation Function
 * Sends email confirmation with appointment details and instructions
 * Includes calendar invite attachment and location-specific information
 */

const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');
const ical = require('ical-generator');

const supabase = createClient(
    process.env.SUPABASE_URL || 'https://kqpydqtvtwuhhdybcqbf.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

// Location details
const LOCATIONS = {
    Birmingham: {
        name: 'Birmingham',
        address: '750 S. Old Woodward Ave.',
        city: 'Birmingham, MI 48009',
        phone: '(248) 792-6570',
        mapUrl: 'https://goo.gl/maps/birmingham-bewell',
        parking: 'Free parking available in the building garage',
        directions: 'Enter from Old Woodward Ave., parking garage entrance on the right'
    },
    Berkley: {
        name: 'Berkley',
        address: '3001 W. 12 Mile Rd.',
        city: 'Berkley, MI 48072',
        phone: '(248) 792-6570',
        mapUrl: 'https://goo.gl/maps/berkley-bewell',
        parking: 'Free parking in front of building',
        directions: 'Located on the south side of 12 Mile Rd.'
    },
    UWM: {
        name: 'University Wellness Center',
        address: '5435 Corporate Dr., Suite 110',
        city: 'Troy, MI 48098',
        phone: '(248) 792-6570',
        mapUrl: 'https://goo.gl/maps/uwm-bewell',
        parking: 'Free parking lot adjacent to building',
        directions: 'Enter from Corporate Dr., Suite 110 is on the first floor'
    }
};

// Configure email transporter
const transporter = nodemailer.createTransporter({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: process.env.SMTP_USER || process.env.EMAIL_USER,
        pass: process.env.SMTP_PASS || process.env.EMAIL_PASS
    }
});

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
        const { appointment_id } = JSON.parse(event.body);
        
        if (!appointment_id) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Appointment ID required' })
            };
        }

        // Get appointment details with patient info
        const { data: appointment, error: fetchError } = await supabase
            .from('appointments')
            .select(`
                *,
                patient:patient_id (
                    id,
                    first_name,
                    last_name,
                    email,
                    phone
                ),
                service:service_id (
                    name,
                    description,
                    duration_minutes,
                    category
                ),
                provider:provider_id (
                    first_name,
                    last_name,
                    title
                )
            `)
            .eq('id', appointment_id)
            .single();
        
        if (fetchError || !appointment) {
            throw new Error('Appointment not found');
        }

        if (!appointment.patient?.email) {
            throw new Error('Patient email not found');
        }

        // Get location info
        const location = LOCATIONS[appointment.location] || LOCATIONS.Birmingham;
        
        // Create calendar event
        const startTime = new Date(appointment.start_time);
        const endTime = new Date(appointment.end_time);
        
        const cal = ical({
            domain: 'bewelllifestylecenters.com',
            prodId: '//Be Well LifeStyle Centers//Appointment//EN',
            events: [{
                start: startTime,
                end: endTime,
                summary: `Be Well Appointment: ${appointment.service_name}`,
                description: `Your appointment for ${appointment.service_name} at Be Well ${location.name}.\n\nProvider: ${appointment.provider ? `${appointment.provider.first_name} ${appointment.provider.last_name}` : 'To be assigned'}\n\nPlease arrive 15 minutes early to complete any necessary paperwork.`,
                location: `${location.address}, ${location.city}`,
                url: 'https://bewelllifestylecenters.com',
                organizer: {
                    name: 'Be Well LifeStyle Centers',
                    email: 'info@bewelllifestylecenters.com'
                },
                attendees: [{
                    name: `${appointment.patient.first_name} ${appointment.patient.last_name}`,
                    email: appointment.patient.email,
                    rsvp: true,
                    status: 'ACCEPTED'
                }],
                alarms: [{
                    type: 'display',
                    trigger: 86400 // 24 hours before
                }, {
                    type: 'display',
                    trigger: 3600 // 1 hour before
                }]
            }]
        });

        // Format dates for email
        const appointmentDate = startTime.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        const appointmentTime = startTime.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });

        // Determine payment/deposit message
        const paymentMessage = appointment.balance_due > 0 
            ? `<div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0;"><strong>Payment Information:</strong></p>
                <p style="margin: 5px 0;">Deposit Paid: $${(appointment.amount_paid / 100).toFixed(2)}</p>
                <p style="margin: 5px 0;">Balance Due at Service: $${(appointment.balance_due / 100).toFixed(2)}</p>
              </div>`
            : `<div style="background: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0;"><strong>Payment Complete:</strong> Your appointment has been paid in full.</p>
              </div>`;

        // Create email HTML
        const emailHTML = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Your Be Well Appointment Confirmation</title>
    <style>
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
            line-height: 1.6; 
            color: #333;
            margin: 0;
            padding: 0;
        }
        .wrapper {
            background-color: #f5f5f5;
            padding: 20px;
        }
        .container { 
            max-width: 600px; 
            margin: 0 auto; 
            background: white;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header { 
            background: linear-gradient(135deg, #3E5B3D 0%, #2c4a2c 100%); 
            color: white; 
            padding: 30px; 
            text-align: center;
        }
        .header h1 {
            margin: 0 0 10px 0;
            font-size: 28px;
        }
        .header p {
            margin: 0;
            font-size: 18px;
            opacity: 0.9;
        }
        .content {
            padding: 30px;
        }
        .confirmation-number {
            background: #f8f9fa;
            border: 2px solid #3E5B3D;
            border-radius: 8px;
            padding: 15px;
            text-align: center;
            margin: 20px 0;
        }
        .confirmation-number h2 {
            margin: 0 0 5px 0;
            color: #3E5B3D;
            font-size: 14px;
            text-transform: uppercase;
        }
        .confirmation-number p {
            margin: 0;
            font-size: 24px;
            font-weight: bold;
            color: #333;
            letter-spacing: 1px;
        }
        .appointment-details {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .detail-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #e9ecef;
        }
        .detail-row:last-child {
            border-bottom: none;
        }
        .detail-label {
            font-weight: 600;
            color: #666;
        }
        .detail-value {
            text-align: right;
            color: #333;
        }
        .location-info {
            background: #e8f5e8;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .location-info h3 {
            margin: 0 0 15px 0;
            color: #3E5B3D;
        }
        .preparation-checklist {
            background: #fff;
            border: 2px solid #3E5B3D;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
        }
        .preparation-checklist h3 {
            margin: 0 0 15px 0;
            color: #3E5B3D;
        }
        .preparation-checklist ul {
            margin: 0;
            padding-left: 20px;
        }
        .preparation-checklist li {
            margin: 8px 0;
        }
        .button {
            display: inline-block;
            background: #3E5B3D;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 6px;
            margin: 10px 5px;
            font-weight: 600;
        }
        .button:hover {
            background: #2d4a2d;
        }
        .footer {
            background: #f8f9fa;
            padding: 30px;
            text-align: center;
            color: #666;
            font-size: 14px;
        }
        .footer a {
            color: #3E5B3D;
            text-decoration: none;
        }
        .important-note {
            background: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 15px;
            margin: 20px 0;
        }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="container">
            <div class="header">
                <h1>Appointment Confirmed!</h1>
                <p>Thank you for booking with Be Well LifeStyle Centers</p>
            </div>
            
            <div class="content">
                <p style="font-size: 18px; margin-bottom: 20px;">
                    Dear ${appointment.patient.first_name},
                </p>
                
                <p>
                    We're pleased to confirm your appointment at Be Well LifeStyle Centers. 
                    We look forward to helping you on your wellness journey!
                </p>
                
                <div class="confirmation-number">
                    <h2>Confirmation Number</h2>
                    <p>${appointment.confirmation_number || appointment.appointment_id}</p>
                </div>
                
                <div class="appointment-details">
                    <h3 style="margin-top: 0; color: #3E5B3D;">Appointment Details</h3>
                    <div class="detail-row">
                        <span class="detail-label">Service:</span>
                        <span class="detail-value">${appointment.service_name}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Date:</span>
                        <span class="detail-value">${appointmentDate}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Time:</span>
                        <span class="detail-value">${appointmentTime}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Duration:</span>
                        <span class="detail-value">${appointment.service_duration}</span>
                    </div>
                    ${appointment.provider ? `
                    <div class="detail-row">
                        <span class="detail-label">Provider:</span>
                        <span class="detail-value">${appointment.provider.title || ''} ${appointment.provider.first_name} ${appointment.provider.last_name}</span>
                    </div>
                    ` : ''}
                </div>
                
                ${paymentMessage}
                
                <div class="location-info">
                    <h3>Location Details</h3>
                    <p><strong>Be Well ${location.name}</strong></p>
                    <p>${location.address}<br>${location.city}</p>
                    <p>Phone: ${location.phone}</p>
                    <p><strong>Parking:</strong> ${location.parking}</p>
                    <p><strong>Directions:</strong> ${location.directions}</p>
                    <div style="text-align: center; margin-top: 15px;">
                        <a href="${location.mapUrl}" class="button" style="background: #4285F4;">
                            Get Directions
                        </a>
                    </div>
                </div>
                
                <div class="preparation-checklist">
                    <h3>Before Your Appointment</h3>
                    <ul>
                        <li>Please arrive 15 minutes early to complete any necessary paperwork</li>
                        <li>Bring a valid photo ID</li>
                        <li>Bring your insurance card (if applicable)</li>
                        <li>Wear comfortable clothing</li>
                        ${appointment.first_visit === 'yes' ? '<li><strong>New Patient Forms:</strong> Please complete online forms sent separately</li>' : ''}
                        ${appointment.service.category === 'Massage' ? '<li>Avoid eating a heavy meal 2 hours before your massage</li>' : ''}
                        ${appointment.service.category === 'IV Therapy' ? '<li>Stay well hydrated - drink plenty of water before your visit</li>' : ''}
                    </ul>
                </div>
                
                ${appointment.notes ? `
                <div class="important-note">
                    <strong>Special Instructions:</strong><br>
                    ${appointment.notes}
                </div>
                ` : ''}
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="https://bewelllifestylecenters.com/my-appointments" class="button">
                        Manage My Appointments
                    </a>
                    <a href="https://bewelllifestylecenters.com/contact" class="button" style="background: #6c757d;">
                        Contact Us
                    </a>
                </div>
                
                <div class="important-note">
                    <strong>Cancellation Policy:</strong> 
                    Please provide at least 24 hours notice if you need to cancel or reschedule your appointment. 
                    Late cancellations may be subject to a fee.
                </div>
            </div>
            
            <div class="footer">
                <p><strong>Be Well LifeStyle Centers</strong></p>
                <p>
                    Birmingham • Berkley • Troy<br>
                    <a href="tel:2487926570">(248) 792-6570</a> • 
                    <a href="mailto:info@bewelllifestylecenters.com">info@bewelllifestylecenters.com</a>
                </p>
                <p style="margin-top: 20px;">
                    <a href="https://bewelllifestylecenters.com">bewelllifestylecenters.com</a>
                </p>
                <p style="margin-top: 20px; font-size: 12px; color: #999;">
                    This email was sent to ${appointment.patient.email} regarding appointment ${appointment.appointment_id}
                </p>
            </div>
        </div>
    </div>
</body>
</html>
        `;

        // Send confirmation email with calendar invite
        const mailOptions = {
            from: '"Be Well LifeStyle Centers" <info@bewelllifestylecenters.com>',
            to: appointment.patient.email,
            subject: `Appointment Confirmation - ${appointment.service_name} on ${appointmentDate}`,
            html: emailHTML,
            icalEvent: {
                method: 'REQUEST',
                content: cal.toString()
            }
        };

        await transporter.sendMail(mailOptions);
        
        // Log email sent
        await supabase
            .from('activity_log')
            .insert({
                activity_type: 'email_sent',
                activity_description: `Appointment confirmation sent to ${appointment.patient.email}`,
                metadata: {
                    appointment_id: appointment.id,
                    email_type: 'appointment_confirmation',
                    recipient: appointment.patient.email
                }
            });

        // Update appointment to mark confirmation sent
        await supabase
            .from('appointments')
            .update({
                confirmation_sent_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            })
            .eq('id', appointment_id);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: 'Confirmation email sent successfully',
                recipient: appointment.patient.email
            })
        };

    } catch (error) {
        console.error('Send confirmation error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to send confirmation email',
                message: error.message 
            })
        };
    }
};