const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

// Helper function to decode HTML entities
function decodeHtmlEntities(text) {
    if (!text) return text;
    
    const entities = {
        '&nbsp;': ' ',
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&#39;': "'",
        '&ldquo;': '"',
        '&rdquo;': '"',
        '&lsquo;': "'",
        '&rsquo;': "'",
        '&mdash;': '—',
        '&ndash;': '–',
        '&hellip;': '...'
    };
    
    return text.replace(/&[a-zA-Z0-9#]+;/g, match => entities[match] || match);
}

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

// Check if email password is configured
if (!process.env.EMAIL_PASS) {
    console.error('EMAIL_PASS environment variable not set');
}

// Configure email transporter (matching existing email implementations)
const transporter = process.env.EMAIL_PASS ? nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
        pass: process.env.EMAIL_PASS
    }
}) : null;

exports.handler = async (event, context) => {
    // Set CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json'
    };

    // Handle OPTIONS request
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers };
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
        // Check if email transporter is configured
        if (!transporter) {
            console.log('Email not configured. EMAIL_PASS environment variable is missing.');
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Email system not configured',
                    details: 'EMAIL_PASS environment variable is missing. Please configure in Netlify settings.'
                })
            };
        }
        const data = JSON.parse(event.body);
        
        // Validate required fields
        if (!data.subject || !data.content || !data.recipientType) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Get recipients based on type
        let recipients = [];
        
        switch (data.recipientType) {
            case 'all':
                // Get all active patients with email
                const { data: patients } = await supabase
                    .from('master_patients')
                    .select('email, first_name, last_name')
                    .not('email', 'is', null)
                    .not('email', 'eq', '');
                recipients = patients || [];
                break;
                
            case 'location':
                // Get patients by location
                const { data: locationPatients } = await supabase
                    .from('master_patients')
                    .select('email, first_name, last_name')
                    .eq('preferred_location', data.location)
                    .not('email', 'is', null)
                    .not('email', 'eq', '');
                recipients = locationPatients || [];
                break;
                
            case 'date-range':
                // Get patients by first visit date range
                const { data: datePatients } = await supabase
                    .from('master_patients')
                    .select('email, first_name, last_name')
                    .gte('first_visit_date', data.fromDate)
                    .lte('first_visit_date', data.toDate)
                    .not('email', 'is', null)
                    .not('email', 'eq', '');
                recipients = datePatients || [];
                break;
                
            case 'warm-leads':
                // Get active warm leads with email
                const { data: warmLeads } = await supabase
                    .from('warm_leads')
                    .select('email, first_name, last_name, id')
                    .not('email', 'is', null)
                    .neq('email', '');
                    // Temporarily removed status filters to ensure we get all leads with emails
                    // .neq('lead_status', 'do_not_call')
                    // .neq('lead_status', 'not_interested');
                recipients = warmLeads || [];
                break;
                
            case 'individual':
                // Parse individual emails
                if (data.emails) {
                    recipients = data.emails.split(/[,\n]+/)
                        .map(email => email.trim())
                        .filter(email => email && email.includes('@'))
                        .map(email => ({ email, first_name: '', last_name: '' }));
                }
                break;
        }

        if (recipients.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No recipients found' })
            };
        }

        // Create campaign record
        const campaignData = {
            name: data.campaignName || 'Untitled Campaign',
            subject: decodeHtmlEntities(data.subject),
            html_content: data.content,
            text_content: data.content.replace(/<[^>]*>/g, ''), // Strip HTML for text version
            campaign_type: 'custom',
            status: 'sending',
            created_by: data.fromEmail || 'info@bewelllifestylecenters.com'
        };
        
        // Only add template_id if the column exists (after migration is run)
        if (data.templateId) {
            campaignData.template_id = data.templateId;
        }
        
        const { data: campaign, error: campaignError } = await supabase
            .from('email_campaigns')
            .insert([campaignData])
            .select()
            .single();

        if (campaignError) throw campaignError;

        // Create analytics record
        await supabase
            .from('email_campaign_analytics')
            .insert([{
                campaign_id: campaign.id,
                total_recipients: recipients.length
            }]);

        // Send emails (in batches to avoid rate limits)
        const batchSize = 10;
        let sentCount = 0;
        let failedCount = 0;

        for (let i = 0; i < recipients.length; i += batchSize) {
            const batch = recipients.slice(i, i + batchSize);
            
            await Promise.all(batch.map(async (recipient) => {
                try {
                    // Personalize content
                    let personalizedContent = data.content
                        .replace(/{{first_name}}/g, recipient.first_name || 'Valued Patient')
                        .replace(/{{last_name}}/g, recipient.last_name || '')
                        .replace(/{{email}}/g, recipient.email);
                    
                    let personalizedSubject = decodeHtmlEntities(data.subject)
                        .replace(/{{first_name}}/g, recipient.first_name || 'Valued Patient')
                        .replace(/{{last_name}}/g, recipient.last_name || '');
                    
                    // Create plain text version by stripping HTML tags
                    let textContent = personalizedContent
                        .replace(/<[^>]*>/g, '')
                        .replace(/&nbsp;/g, ' ')
                        .replace(/&amp;/g, '&')
                        .replace(/&lt;/g, '<')
                        .replace(/&gt;/g, '>')
                        .replace(/&quot;/g, '"')
                        .replace(/&#39;/g, "'");

                    // Prepare email options
                    const mailOptions = {
                        from: `Be Well LifeStyle Centers <${data.fromEmail || 'info@bewelllifestylecenters.com'}>`,
                        to: recipient.email,
                        subject: personalizedSubject,
                        html: `
                            <!DOCTYPE html>
                            <html>
                            <head>
                                <meta charset="UTF-8">
                                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                                <title>${personalizedSubject}</title>
                            </head>
                            <body style="margin: 0; padding: 0; font-family: Arial, sans-serif;">
                                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                                    ${personalizedContent}
                                    <hr style="margin-top: 40px; border: none; border-top: 1px solid #ccc;">
                                    <p style="font-size: 12px; color: #666; text-align: center;">
                                        Be Well LifeStyle Centers<br>
                                        <a href="https://bewelllifestylecenters.com">bewelllifestylecenters.com</a><br>
                                        To unsubscribe, please contact us at info@bewelllifestylecenters.com
                                    </p>
                                </div>
                            </body>
                            </html>
                        `,
                        text: textContent + '\n\n---\nBe Well LifeStyle Centers\nbewelllifestylecenters.com\nTo unsubscribe, please contact us at info@bewelllifestylecenters.com',
                        headers: {
                            'Content-Type': 'text/html; charset=UTF-8',
                            'X-Mailer': 'nodemailer'
                        }
                    };

                    // Add CC and BCC if provided
                    if (data.cc) mailOptions.cc = data.cc;
                    if (data.bcc) mailOptions.bcc = data.bcc;
                    if (data.replyTo) mailOptions.replyTo = data.replyTo;

                    // Send email
                    await transporter.sendMail(mailOptions);
                    
                    // Record successful send
                    await supabase
                        .from('email_recipients')
                        .insert([{
                            campaign_id: campaign.id,
                            patient_id: recipient.id || null,
                            email: recipient.email,
                            first_name: recipient.first_name,
                            last_name: recipient.last_name,
                            status: 'sent',
                            sent_at: new Date().toISOString()
                        }]);
                    
                    // Also log to patient email history
                    await supabase
                        .from('patient_email_history')
                        .insert([{
                            patient_id: recipient.id || null,
                            patient_email: recipient.email,
                            campaign_id: campaign.id,
                            campaign_name: data.campaignName,
                            email_subject: personalizedSubject,
                            email_content: personalizedContent,
                            sent_by: data.sentBy || 'system',
                            template_used: data.templateName || null,
                            status: 'sent'
                        }]);
                    
                    // Update master patient record with last email sent
                    if (recipient.id) {
                        await supabase
                            .from('master_patients')
                            .update({
                                last_email_sent: new Date().toISOString(),
                                total_emails_sent: supabase.raw('total_emails_sent + 1')
                            })
                            .eq('id', recipient.id);
                    }
                    
                    sentCount++;
                } catch (error) {
                    console.error(`Failed to send to ${recipient.email}:`, error);
                    failedCount++;
                    
                    // Record failed send
                    await supabase
                        .from('email_recipients')
                        .insert([{
                            campaign_id: campaign.id,
                            email: recipient.email,
                            status: 'failed'
                        }]);
                }
            }));
            
            // Small delay between batches
            if (i + batchSize < recipients.length) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        // Update campaign status
        await supabase
            .from('email_campaigns')
            .update({
                status: 'sent',
                sent_at: new Date().toISOString()
            })
            .eq('id', campaign.id);

        // Update analytics
        await supabase
            .from('email_campaign_analytics')
            .update({
                total_sent: sentCount
            })
            .eq('campaign_id', campaign.id);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true,
                campaignId: campaign.id,
                sent: sentCount,
                failed: failedCount,
                total: recipients.length
            })
        };
        
    } catch (error) {
        console.error('Send campaign error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to send campaign',
                details: error.message 
            })
        };
    }
};