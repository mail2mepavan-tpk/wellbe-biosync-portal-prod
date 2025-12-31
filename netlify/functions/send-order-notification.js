// Order notification email function
exports.handler = async (event, context) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { orderData } = JSON.parse(event.body);

        // Format the order details for email
        const {
            customerName,
            customerEmail,
            customerPhone,
            customerAddress,
            cartItems,
            totalAmount,
            sessionId,
            paymentStatus
        } = orderData;

        // Parse cart items
        let cartItemsList = '';
        try {
            const items = JSON.parse(cartItems);
            cartItemsList = items.map(item => {
                const price = (item.price / 100).toFixed(2);
                const total = ((item.price * item.quantity) / 100).toFixed(2);
                return `• ${item.name} - Qty: ${item.quantity} @ $${price} = $${total}`;
            }).join('\n');
        } catch (e) {
            cartItemsList = 'Unable to parse cart items';
        }

        // Create email content
        const emailSubject = `🛒 NEW ORDER ALERT - $${(totalAmount / 100).toFixed(2)} from ${customerName}`;
        
        const emailBody = `
NEW ORDER RECEIVED!

🛒 ORDER DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Order ID: ${sessionId}
Status: ${paymentStatus}
Total: $${(totalAmount / 100).toFixed(2)}

👤 CUSTOMER INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Name: ${customerName}
Email: ${customerEmail}
Phone: ${customerPhone || 'Not provided'}
Address: ${customerAddress || 'Will be collected at checkout'}

🛍️ ITEMS ORDERED:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${cartItemsList}

⚡ NEXT STEPS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. Check Stripe dashboard for full payment details
2. Process any physical gift cards for mailing/pickup
3. Prepare supplement orders for shipping
4. Contact customer if needed: ${customerEmail}

This is an automated notification from your Be Well website.
Time: ${new Date().toLocaleString('en-US', { timeZone: 'America/Detroit' })} EST

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Be Well Lifestyle Centers | bewelllifestylecenters.com
`;

        // Send email using Netlify's built-in email service or a third-party service
        // For now, we'll use a simple approach with mailto (you can upgrade to SendGrid, Mailgun, etc.)
        
        // Option 1: Use fetch to send via a service like Formspree, EmailJS, or similar
        // Option 2: Use Netlify Forms (requires form setup)
        // Option 3: Use SendGrid API (recommended for production)
        
        // For immediate implementation, let's use a webhook to send to a service
        // You can configure this with your preferred email service
        
        // Simple email logging for now
        console.log('ORDER NOTIFICATION:', {
            timestamp: new Date().toISOString(),
            customer: customerName,
            email: customerEmail,
            total: totalAmount,
            items: cartItemsList
        });

        // If you have SendGrid configured, uncomment and configure this:
        /*
        const sgMail = require('@sendgrid/mail');
        sgMail.setApiKey(process.env.SENDGRID_API_KEY);
        
        const msg = {
            to: 'silvio@bewelllifestylecenters.com', // Your email
            from: 'orders@bewelllifestylecenters.com', // Verified sender
            subject: emailSubject,
            text: emailBody,
            html: emailBody.replace(/\n/g, '<br>')
        };
        
        await sgMail.send(msg);
        */

        // For immediate use, you can also use a webhook service like Zapier or IFTTT
        // Here's an example with a generic webhook:
        
        const webhookUrl = process.env.ORDER_NOTIFICATION_WEBHOOK_URL;
        if (webhookUrl) {
            await fetch(webhookUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    subject: emailSubject,
                    body: emailBody,
                    customerName,
                    customerEmail,
                    totalAmount: (totalAmount / 100).toFixed(2),
                    timestamp: new Date().toISOString()
                })
            });
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true,
                message: 'Order notification sent' 
            })
        };

    } catch (error) {
        console.error('Order notification error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to send order notification',
                details: error.message 
            })
        };
    }
};