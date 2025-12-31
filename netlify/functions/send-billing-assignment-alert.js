const nodemailer = require('nodemailer');

// Email configuration - using the same setup as other email functions
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'bewellsalem@gmail.com',
        pass: process.env.EMAIL_PASS || 'tpho nqjf oykf rylo' // App password
    }
});

// Staff email mapping
const staffEmails = {
    'Silvio': 'silvio@bewelllifestylecenters.com',
    'silvio': 'silvio@bewelllifestylecenters.com',
    'Liza': 'billing@bewelllifestylecenters.com',
    'liza': 'billing@bewelllifestylecenters.com',
    'Gabby': 'birmingham@bewelllifestylecenters.com',
    'gabby': 'birmingham@bewelllifestylecenters.com',
    'Gaby': 'birmingham@bewelllifestylecenters.com',
    'gaby': 'birmingham@bewelllifestylecenters.com',
    'Melanie': 'birmingham@bewelllifestylecenters.com',
    'melanie': 'birmingham@bewelllifestylecenters.com',
    'Dr. Melanie': 'birmingham@bewelllifestylecenters.com',
    'dr. melanie': 'birmingham@bewelllifestylecenters.com',
    'Dr Melanie': 'birmingham@bewelllifestylecenters.com',
    'dr melanie': 'birmingham@bewelllifestylecenters.com',
    // Add more staff members as needed
};

exports.handler = async (event) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { assignedTo, assignedEmail, patientName, inquiryNote, assignedBy, patientId } = JSON.parse(event.body);

        // Validate required fields
        if (!assignedTo || !patientName || !inquiryNote) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Handle multiple assignees (e.g., "Silvio or liza")
        let recipients = [];
        
        // First, check if assignedEmail was provided from the frontend
        if (assignedEmail) {
            // If assignedEmail contains multiple emails (comma-separated), split them
            recipients = assignedEmail.split(',').map(email => email.trim());
        } else {
            // Fallback to the hardcoded mapping if no email provided
            const assignees = assignedTo.toLowerCase().split(/\s+or\s+|\s*,\s*|\s+and\s+/);
            
            for (const assignee of assignees) {
                const cleanName = assignee.trim();
                const email = staffEmails[cleanName] || staffEmails[cleanName.charAt(0).toUpperCase() + cleanName.slice(1)];
                if (email) {
                    recipients.push(email);
                }
            }
        }

        // If no valid email found, log but don't fail
        if (recipients.length === 0) {
            console.log(`No email found for assignee(s): ${assignedTo}`);
            return {
                statusCode: 200,
                body: JSON.stringify({ 
                    success: true, 
                    message: 'Assignment saved but no email sent (no email found for assignee)' 
                })
            };
        }

        // Prepare email content with patient link to master database
        const patientLink = patientId 
            ? `https://bewelllifestylecenters.com/staff/master-patient-database.html?patient_id=${patientId}`
            : 'https://bewelllifestylecenters.com/staff/master-patient-database.html';
            
        const subject = `New Billing Inquiry Assignment - ${patientName}`;
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background-color: #6B46C1; color: white; padding: 20px; text-align: center;">
                    <h2 style="margin: 0;">New Billing Inquiry Assignment</h2>
                </div>
                
                <div style="padding: 20px; background-color: #f8f9fa;">
                    <div style="background-color: #fff3cd; border: 2px solid #ffc107; padding: 15px; border-radius: 8px; margin-bottom: 20px; text-align: center;">
                        <h2 style="margin: 0; color: #856404; font-size: 24px;">
                            Patient: ${patientName}
                        </h2>
                    </div>
                    
                    <p style="font-size: 16px; margin: 0 0 20px 0;">You have been assigned a billing inquiry for this patient:</p>
                    
                    <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <p style="margin: 10px 0;"><strong>Inquiry Details:</strong></p>
                        <div style="background-color: #f8f9fa; padding: 15px; border-left: 3px solid #6B46C1; margin: 10px 0;">
                            ${inquiryNote}
                        </div>
                        
                        <p style="margin: 10px 0; color: #666;">
                            <strong>Assigned by:</strong> ${assignedBy || 'Staff'}<br>
                            <strong>Date:</strong> ${new Date().toLocaleString()}
                        </p>
                    </div>
                    
                    <div style="text-align: center; margin-top: 20px;">
                        <a href="${patientLink}" 
                           style="background-color: #6B46C1; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-size: 16px; font-weight: bold;">
                            View ${patientName}'s Patient Record
                        </a>
                    </div>
                    
                    <p style="color: #666; font-size: 14px; margin-top: 20px; text-align: center;">
                        This is an automated notification from Be Well LifeStyle Centers
                    </p>
                </div>
            </div>
        `;

        // Send email to all recipients
        const mailOptions = {
            from: '"Be Well Billing System" <bewellsalem@gmail.com>',
            to: recipients.join(', '),
            subject: subject,
            html: html
        };

        await transporter.sendMail(mailOptions);

        return {
            statusCode: 200,
            body: JSON.stringify({ 
                success: true, 
                message: `Email sent to ${recipients.join(', ')}` 
            })
        };

    } catch (error) {
        console.error('Error sending assignment email:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Failed to send email', 
                details: error.message 
            })
        };
    }
};