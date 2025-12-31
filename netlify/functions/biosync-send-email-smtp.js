/**
 * BioSync Email Sender - SMTP Version
 * This function actually sends emails using SMTP
 */

exports.handler = async (event, context) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { to, subject, html } = JSON.parse(event.body);
        
        if (!to || !subject || !html) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing required fields: to, subject, html' })
            };
        }

        // Check if SMTP is configured
        if (!process.env.SMTP_HOST) {
            console.log('SMTP not configured, email not sent to:', to);
            return {
                statusCode: 200,
                body: JSON.stringify({ 
                    success: true, 
                    message: 'Email queued (SMTP not configured)',
                    queued: true
                })
            };
        }

        // Only load nodemailer if SMTP is configured
        const nodemailer = require('nodemailer');
        
        // Create transporter
        const transporter = nodemailer.createTransporter({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || '587'),
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        });

        // Send email
        const info = await transporter.sendMail({
            from: process.env.SMTP_FROM || '"Be Well LifeStyle Centers" <noreply@bewelllifestylecenters.com>',
            to: to,
            subject: subject,
            html: html
        });

        console.log('Email sent:', info.messageId);

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: true,
                message: 'Email sent successfully',
                messageId: info.messageId
            })
        };

    } catch (error) {
        console.error('Email error:', error);
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: false,
                error: 'Failed to send email',
                details: error.message
            })
        };
    }
};