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
    const { productId } = JSON.parse(event.body);

    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('Stripe secret key not configured');
    }

    // Get product from database
    const { data: product, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();

    if (fetchError) throw fetchError;
    if (!product) throw new Error('Product not found');

    // Create Stripe product
    const stripeProduct = await stripe.products.create({
      name: product.name,
      description: product.description || '',
      metadata: {
        supabase_id: product.id,
        category: product.category || '',
        inventory_count: product.inventory_count?.toString() || '0'
      }
    });

    // Create regular price
    const stripePrice = await stripe.prices.create({
      unit_amount: product.price_cents,
      currency: 'usd',
      product: stripeProduct.id,
      nickname: `${product.name} - Regular Price`,
      metadata: {
        price_type: 'regular',
        supabase_product_id: product.id
      }
    });

    let stripeMemberPrice = null;
    
    // Create member price if exists
    if (product.member_price_cents && product.member_price_cents !== product.price_cents) {
      stripeMemberPrice = await stripe.prices.create({
        unit_amount: product.member_price_cents,
        currency: 'usd',
        product: stripeProduct.id,
        nickname: `${product.name} - Member Price`,
        metadata: {
          price_type: 'member',
          supabase_product_id: product.id
        }
      });
    }

    // Update database with Stripe IDs
    const { error: updateError } = await supabase
      .from('products')
      .update({
        stripe_product_id: stripeProduct.id,
        stripe_price_id: stripePrice.id,
        stripe_member_price_id: stripeMemberPrice?.id || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', productId);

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
          stripe_price_id: stripePrice.id,
          stripe_member_price_id: stripeMemberPrice?.id || null
        }
      })
    };

  } catch (error) {
    console.error('Product sync error:', error);
    
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: false,
        error: error.message || 'Failed to sync product to Stripe'
      })
    };
  }
};