const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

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
    const { serviceId } = JSON.parse(event.body);

    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('Stripe secret key not configured');
    }

    // Get service from database
    const { data: service, error: fetchError } = await supabase
      .from('services')
      .select('*')
      .eq('id', serviceId)
      .single();

    if (fetchError) throw fetchError;
    if (!service) throw new Error('Service not found');

    // Create Stripe product for the service
    const stripeProduct = await stripe.products.create({
      name: service.name,
      description: service.description || '',
      type: 'service', // Specify this is a service
      metadata: {
        supabase_id: service.id,
        category: service.category || '',
        duration: service.duration?.toString() || '',
        locations: Array.isArray(service.locations) ? service.locations.join(',') : ''
      }
    });

    // Create price for the service
    const stripePrice = await stripe.prices.create({
      unit_amount: service.price_cents,
      currency: 'usd',
      product: stripeProduct.id,
      nickname: `${service.name} - Service Price`,
      metadata: {
        price_type: 'service',
        supabase_service_id: service.id,
        duration: service.duration?.toString() || ''
      }
    });

    // Update database with Stripe IDs
    const { error: updateError } = await supabase
      .from('services')
      .update({
        stripe_product_id: stripeProduct.id,
        stripe_price_id: stripePrice.id,
        updated_at: new Date().toISOString()
      })
      .eq('id', serviceId);

    if (updateError) throw updateError;

    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: true,
        data: {
          stripe_product_id: stripeProduct.id,
          stripe_price_id: stripePrice.id
        }
      })
    };

  } catch (error) {
    console.error('Service sync error:', error);
    
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: false,
        error: error.message || 'Failed to sync service to Stripe'
      })
    };
  }
};