const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

// Create email transporter
const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER || 'info@bewelllifestylecenters.com',
        pass: process.env.EMAIL_PASS
    }
});

exports.handler = async (event, context) => {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { campaignId, testEmail } = JSON.parse(event.body);
        
        if (!campaignId) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Campaign ID is required' })
            };
        }

        // Get campaign details
        const { data: campaign, error: campaignError } = await supabase
            .from('email_campaigns')
            .select('*')
            .eq('id', campaignId)
            .single();

        if (campaignError || !campaign) {
            return {
                statusCode: 404,
                body: JSON.stringify({ error: 'Campaign not found' })
            };
        }

        // If test email, send only to that address
        if (testEmail) {
            await sendTestEmail(campaign, testEmail);
            return {
                statusCode: 200,
                body: JSON.stringify({ 
                    success: true, 
                    message: `Test email sent to ${testEmail}` 
                })
            };
        }

        // Get recipients for the campaign
        const { data: recipients, error: recipientsError } = await supabase
            .from('email_recipients')
            .select('*')
            .eq('campaign_id', campaignId)
            .eq('status', 'pending');

        if (recipientsError) {
            throw new Error('Failed to fetch recipients');
        }

        if (!recipients || recipients.length === 0) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'No recipients found for this campaign' })
            };
        }

        // Update campaign status to sending
        await supabase
            .from('email_campaigns')
            .update({ 
                status: 'sending',
                updated_at: new Date().toISOString()
            })
            .eq('id', campaignId);

        // Send emails in batches to avoid overwhelming the server
        const batchSize = 10;
        let sentCount = 0;
        let failedCount = 0;

        for (let i = 0; i < recipients.length; i += batchSize) {
            const batch = recipients.slice(i, i + batchSize);
            
            await Promise.all(batch.map(async (recipient) => {
                try {
                    await sendEmail(campaign, recipient);
                    sentCount++;
                    
                    // Update recipient status
                    await supabase
                        .from('email_recipients')
                        .update({
                            status: 'sent',
                            sent_at: new Date().toISOString()
                        })
                        .eq('id', recipient.id);
                        
                    // Log tracking event
                    await supabase
                        .from('email_tracking_events')
                        .insert({
                            recipient_id: recipient.id,
                            event_type: 'sent',
                            event_data: { timestamp: new Date().toISOString() }
                        });
                        
                } catch (error) {
                    console.error(`Failed to send to ${recipient.email}:`, error);
                    failedCount++;
                    
                    // Update recipient status to bounced
                    await supabase
                        .from('email_recipients')
                        .update({
                            status: 'bounced'
                        })
                        .eq('id', recipient.id);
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
                sent_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            })
            .eq('id', campaignId);

        // Update analytics
        await supabase
            .from('email_campaign_analytics')
            .update({
                total_sent: sentCount,
                total_bounced: failedCount,
                updated_at: new Date().toISOString()
            })
            .eq('campaign_id', campaignId);

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: true,
                sent: sentCount,
                failed: failedCount,
                total: recipients.length
            })
        };
        
    } catch (error) {
        console.error('Email send error:', error);
        
        // Update campaign status to failed
        if (event.body) {
            const { campaignId } = JSON.parse(event.body);
            await supabase
                .from('email_campaigns')
                .update({ 
                    status: 'draft',
                    updated_at: new Date().toISOString()
                })
                .eq('id', campaignId);
        }
        
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Failed to send emails',
                details: error.message 
            })
        };
    }
};

// Send individual email
async function sendEmail(campaign, recipient) {
    // Replace placeholders in content
    let htmlContent = campaign.html_content;
    let textContent = campaign.text_content || '';
    let subject = campaign.subject;
    
    // Replace common placeholders
    const replacements = {
        '{{first_name}}': recipient.first_name || 'Valued Patient',
        '{{last_name}}': recipient.last_name || '',
        '{{email}}': recipient.email,
        '{{unsubscribe_link}}': `https://bewelllifestylecenters.com/unsubscribe?email=${encodeURIComponent(recipient.email)}`,
        '{{view_online_link}}': `https://bewelllifestylecenters.com/view-email?id=${campaign.id}`
    };
    
    Object.entries(replacements).forEach(([placeholder, value]) => {
        htmlContent = htmlContent.replace(new RegExp(placeholder, 'g'), value);
        textContent = textContent.replace(new RegExp(placeholder, 'g'), value);
        subject = subject.replace(new RegExp(placeholder, 'g'), value);
    });
    
    // Add tracking pixel
    const trackingPixel = `<img src="https://bewelllifestylecenters.com/.netlify/functions/email-track-open?recipient=${recipient.id}" width="1" height="1" style="display:none;" />`;
    htmlContent = htmlContent.replace('</body>', `${trackingPixel}</body>`);
    
    // Add unsubscribe footer if not present
    if (!htmlContent.includes('unsubscribe')) {
        const unsubscribeFooter = `
            <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 12px;">
                <p>Be Well LifeStyle Centers | 150 S Old Woodward Ave, Birmingham, MI 48009</p>
                <p><a href="${replacements['{{unsubscribe_link}}']}" style="color: #6b7280;">Unsubscribe</a></p>
            </div>
        `;
        htmlContent = htmlContent.replace('</body>', `${unsubscribeFooter}</body>`);
    }
    
    // Send email
    await transporter.sendMail({
        from: `"Be Well LifeStyle Centers" <${process.env.EMAIL_USER || 'info@bewelllifestylecenters.com'}>`,
        to: recipient.email,
        subject: subject,
        html: htmlContent,
        text: textContent,
        headers: {
            'List-Unsubscribe': `<${replacements['{{unsubscribe_link}}']}>`,
            'Content-Type': 'multipart/alternative'
        }
    });
}

// Send test email
async function sendTestEmail(campaign, testEmail) {
    const testRecipient = {
        email: testEmail,
        first_name: 'Test',
        last_name: 'User',
        id: 'test-' + Date.now()
    };
    
    await sendEmail(campaign, testRecipient);
}