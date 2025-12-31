/**
 * Email Document Handler
 * Sends documents either as inline HTML or attachments based on type
 */

const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Create email transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'admin@bewelllifestylecenters.com',
        pass: process.env.EMAIL_PASS
    }
});

exports.handler = async (event, context) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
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
            documentId,
            documentType, // 'document' or 'lab'
            patientEmail,
            patientName,
            emailSubject,
            emailMessage,
            sentBy = 'System'
        } = JSON.parse(event.body);

        // Validate required fields
        if (!documentId || !patientEmail || !emailSubject) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        let document;
        let isHtmlContent = false;
        let attachments = [];
        let htmlContent = emailMessage || '';

        if (documentType === 'lab') {
            // Get lab document
            const { data: lab, error } = await supabase
                .from('master_patient_labs')
                .select('*')
                .eq('id', documentId)
                .single();

            if (error) throw error;
            document = lab;

            // Labs are usually PDFs, send as attachment
            if (lab.file_url) {
                const response = await fetch(lab.file_url);
                const buffer = await response.arrayBuffer();
                
                attachments.push({
                    filename: lab.lab_name || 'Lab_Results.pdf',
                    content: Buffer.from(buffer),
                    contentType: 'application/pdf'
                });

                htmlContent += `<p>Please find the attached lab results.</p>`;
            }
        } else {
            // Get regular document
            const { data: doc, error } = await supabase
                .from('master_patient_uploads')
                .select('*')
                .eq('id', documentId)
                .single();

            if (error) throw error;
            document = doc;

            // Check if it's an HTML file (like peptide instructions)
            if (doc.mime_type === 'text/html' || doc.file_name.endsWith('.html')) {
                // Fetch the HTML content
                const response = await fetch(doc.file_url);
                const htmlText = await response.text();
                
                // For HTML files, include content directly in email
                isHtmlContent = true;
                htmlContent = htmlText;
            } else {
                // For other file types, send as attachment
                const response = await fetch(doc.file_url);
                const buffer = await response.arrayBuffer();
                
                attachments.push({
                    filename: doc.file_name,
                    content: Buffer.from(buffer),
                    contentType: doc.mime_type || 'application/octet-stream'
                });

                htmlContent += `<p>Please find the attached document.</p>`;
            }
        }

        // Create email HTML
        const finalHtml = isHtmlContent ? htmlContent : `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: #3E5B3D; color: white; padding: 20px; text-align: center; }
                    .content { padding: 20px; background: #f9f9f9; }
                    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h2>Be Well LifeStyle Centers</h2>
                    </div>
                    <div class="content">
                        <p>Dear ${patientName},</p>
                        ${htmlContent}
                        <p>If you have any questions, please don't hesitate to contact us.</p>
                        <p>Best regards,<br>Be Well LifeStyle Centers</p>
                    </div>
                    <div class="footer">
                        <p>Be Well LifeStyle Centers<br>
                        Phone: 248-792-6570<br>
                        Email: info@bewelllifestylecenters.com</p>
                    </div>
                </div>
            </body>
            </html>
        `;

        // Send email
        const mailOptions = {
            from: `Be Well LifeStyle Centers <${process.env.EMAIL_USER || 'admin@bewelllifestylecenters.com'}>`,
            to: patientEmail,
            subject: emailSubject,
            html: finalHtml,
            attachments: attachments
        };

        await transporter.sendMail(mailOptions);

        // Log in patient email history
        await supabase
            .from('patient_email_history')
            .insert({
                patient_id: document.patient_id,
                patient_name: patientName,
                patient_email: patientEmail,
                template_used: documentType === 'lab' ? 'Lab Results' : 'Document',
                template_type: documentType,
                email_subject: emailSubject,
                email_content: finalHtml,
                sent_by: sentBy,
                sent_at: new Date().toISOString(),
                metadata: {
                    document_id: documentId,
                    document_name: document.file_name || document.lab_name,
                    has_attachment: attachments.length > 0
                }
            });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: 'Email sent successfully'
            })
        };

    } catch (error) {
        console.error('Error sending document email:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to send email',
                message: error.message 
            })
        };
    }
};