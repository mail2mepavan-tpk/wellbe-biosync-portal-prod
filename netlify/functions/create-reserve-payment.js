// create-reserve-payment.js - Create Stripe checkout session for Reserve credit purchases
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  // Handle CORS preflight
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
      patient_id,
      patient_name,
      patient_email,
      amount_dollars,
      description,
      success_url,
      cancel_url
    } = JSON.parse(event.body);

    // Validate required fields
    if (!patient_id || !amount_dollars || amount_dollars < 1) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid request parameters' })
      };
    }

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      customer_email: patient_email,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Be Well Reserve™ Credits',
              description: description || `$${amount_dollars.toFixed(2)} in Reserve credits for ${patient_name || 'patient'}`,
              metadata: {
                type: 'reserve_credits',
                patient_id: patient_id
              }
            },
            unit_amount: Math.round(amount_dollars * 100), // Convert to cents
          },
          quantity: 1,
        }
      ],
      mode: 'payment',
      success_url: success_url || `${process.env.URL}/staff/patient-wallet.html?payment=success`,
      cancel_url: cancel_url || `${process.env.URL}/staff/patient-wallet.html?payment=cancelled`,
      metadata: {
        patient_id: patient_id,
        patient_name: patient_name || 'Unknown',
        credit_type: 'purchased',
        amount_cents: Math.round(amount_dollars * 100),
        description: description || 'Reserve credit purchase'
      },
      // Add webhook endpoint to handle successful payment
      payment_intent_data: {
        metadata: {
          patient_id: patient_id,
          credit_type: 'purchased',
          amount_cents: Math.round(amount_dollars * 100)
        }
      }
    });

    // Log the session creation
    await supabase
      .from('activity_logs')
      .insert({
        activity_type: 'reserve_payment_initiated',
        activity_description: `Reserve credit purchase initiated for ${patient_name || patient_id}`,
        metadata: {
          patient_id,
          amount_dollars,
          session_id: session.id,
          stripe_url: session.url
        }
      });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        url: session.url,
        session_id: session.id
      })
    };

  } catch (error) {
    console.error('Create reserve payment error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: error.message || 'Failed to create payment session'
      })
    };
  }
};