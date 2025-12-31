const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Reuse existing email configuration from Be Well's email system
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
        pass: process.env.EMAIL_PASS
    }
});

exports.handler = async (event) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { id } = JSON.parse(event.body);
        
        if (!id) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Communication ID required' })
            };
        }

        // Get the communication with patient data
        const { data: comm, error: fetchError } = await supabase
            .from('patient_communications')
            .select(`
                *,
                patient:patient_id (
                    id,
                    first_name,
                    last_name,
                    email
                )
            `)
            .eq('id', id)
            .single();
        
        if (fetchError) throw fetchError;
        
        if (!comm.patient?.email) {
            throw new Error('Patient email not found');
        }

        // Send the email using existing Be Well email system
        const mailOptions = {
            from: '"Be Well LifeStyle Centers" <info@bewelllifestylecenters.com>',
            to: comm.patient.email,
            subject: comm.subject,
            html: comm.body_html,
            text: comm.body_text
        };

        await transporter.sendMail(mailOptions);
        
        // Update status
        const sentBy = event.headers['x-user-email'] || 'system';
        
        const { data: updated, error: updateError } = await supabase
            .from('patient_communications')
            .update({
                status: 'sent',
                sent_at: new Date().toISOString(),
                sent_by: sentBy
            })
            .eq('id', id)
            .select()
            .single();
        
        if (updateError) throw updateError;
        
        // Add audit entry
        await supabase
            .from('comm_audit')
            .insert({
                communication_id: id,
                action: 'sent',
                actor: sentBy,
                notes: `Email sent to ${comm.patient.email}`
            });
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                message: 'Email sent successfully',
                data: updated
            })
        };

    } catch (error) {
        console.error('Send email error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Failed to send email',
                details: error.message 
            })
        };
    }
};