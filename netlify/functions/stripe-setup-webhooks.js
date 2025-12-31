const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event, context) => {
  // Handle CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: ''
    };
  }

  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('Stripe secret key not configured');
    }

    // Get the site URL from event headers
    const siteUrl = event.headers.origin || 'https://bewelllifestylecenters.com';
    const webhookUrl = `${siteUrl}/.netlify/functions/stripe-webhook`;

    // List existing webhooks to avoid duplicates
    const existingWebhooks = await stripe.webhookEndpoints.list();
    
    // Check if webhook already exists
    const existingWebhook = existingWebhooks.data.find(
      webhook => webhook.url === webhookUrl
    );

    if (existingWebhook) {
      return {
        statusCode: 200,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          success: true,
          data: {
            webhook_id: existingWebhook.id,
            url: existingWebhook.url,
            status: 'already_exists'
          }
        })
      };
    }

    // Create new webhook endpoint
    const webhook = await stripe.webhookEndpoints.create({
      url: webhookUrl,
      enabled_events: [
        'payment_intent.succeeded',
        'payment_intent.payment_failed',
        'customer.created',
        'customer.updated',
        'invoice.payment_succeeded',
        'invoice.payment_failed',
        'checkout.session.completed',
        'product.created',
        'product.updated',
        'price.created',
        'price.updated'
      ],
      description: 'Be Well LifeStyle Centers - Payment and Product Events'
    });

    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: true,
        data: {
          webhook_id: webhook.id,
          url: webhook.url,
          secret: webhook.secret,
          enabled_events: webhook.enabled_events,
          status: 'created'
        }
      })
    };

  } catch (error) {
    console.error('Webhook setup error:', error);
    
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: false,
        error: error.message || 'Failed to setup webhooks'
      })
    };
  }
};