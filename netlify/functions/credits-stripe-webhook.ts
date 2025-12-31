import { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { v4 as uuidv4 } from 'uuid';

// Initialize services
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16'
});

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

const endpointSecret = process.env.STRIPE_WEBHOOK_CREDITS_SECRET!;

export const handler: Handler = async (event) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  const sig = event.headers['stripe-signature'];
  if (!sig) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'No signature provided' })
    };
  }

  let stripeEvent: Stripe.Event;

  try {
    // Verify webhook signature
    stripeEvent = stripe.webhooks.constructEvent(
      event.body!,
      sig,
      endpointSecret
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Invalid signature' })
    };
  }

  try {
    // Handle the event
    switch (stripeEvent.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = stripeEvent.data.object as Stripe.PaymentIntent;
        
        // Check if this is a credit purchase
        if (paymentIntent.metadata?.type !== 'credit_purchase') {
          return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ received: true })
          };
        }

        const userId = paymentIntent.metadata.user_id;
        const creditAmount = parseInt(paymentIntent.metadata.credit_amount);
        const bonusAmount = parseInt(paymentIntent.metadata.bonus_amount || '0');

        // Log webhook receipt
        await supabase
          .from('audit_credits')
          .insert({
            event: 'webhook_payment_succeeded',
            user_id: userId,
            payload: {
              payment_intent_id: paymentIntent.id,
              amount_paid: paymentIntent.amount,
              credit_amount: creditAmount,
              bonus_amount: bonusAmount
            }
          });

        // Apply purchased credits
        const purchaseIdempotencyKey = `stripe_${paymentIntent.id}_purchase`;
        const { data: purchaseTx, error: purchaseError } = await supabase.rpc(
          'apply_credit_tx',
          {
            p_user_id: userId,
            p_type: 'mint',
            p_amount_cents: creditAmount,
            p_description: `Credit purchase - ${paymentIntent.id}`,
            p_idempotency_key: purchaseIdempotencyKey,
            p_related_ref: paymentIntent.id,
            p_created_by: userId,
            p_source_type: 'purchased'
          }
        );

        if (purchaseError) {
          console.error('Failed to mint credits:', purchaseError);
          throw purchaseError;
        }

        // Apply bonus credits if any
        if (bonusAmount > 0) {
          const bonusIdempotencyKey = `stripe_${paymentIntent.id}_bonus`;
          const bonusPercent = Math.round((bonusAmount / creditAmount) * 100);
          
          const { error: bonusError } = await supabase.rpc(
            'apply_credit_tx',
            {
              p_user_id: userId,
              p_type: 'mint_bonus',
              p_amount_cents: bonusAmount,
              p_description: `${bonusPercent}% purchase bonus`,
              p_idempotency_key: bonusIdempotencyKey,
              p_related_ref: paymentIntent.id,
              p_created_by: userId,
              p_source_type: 'promo'
            }
          );

          if (bonusError) {
            console.error('Failed to mint bonus credits:', bonusError);
            // Don't throw - main purchase succeeded
          }
        }

        // Send confirmation email (would implement this with email service)
        // For now, just log the successful purchase
        console.log(`Credits minted: ${creditAmount} + ${bonusAmount} bonus for user ${userId}`);

        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = stripeEvent.data.object as Stripe.PaymentIntent;
        
        if (paymentIntent.metadata?.type === 'credit_purchase') {
          await supabase
            .from('audit_credits')
            .insert({
              event: 'webhook_payment_failed',
              user_id: paymentIntent.metadata.user_id,
              payload: {
                payment_intent_id: paymentIntent.id,
                failure_code: paymentIntent.last_payment_error?.code,
                failure_message: paymentIntent.last_payment_error?.message
              }
            });
        }
        break;
      }

      case 'charge.refunded': {
        const charge = stripeEvent.data.object as Stripe.Charge;
        
        // Check if this was a credit purchase
        if (charge.metadata?.type === 'credit_purchase' && charge.payment_intent) {
          const paymentIntentId = typeof charge.payment_intent === 'string' 
            ? charge.payment_intent 
            : charge.payment_intent.id;

          // Fetch the original payment intent details
          const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
          const userId = paymentIntent.metadata.user_id;
          const amountRefunded = charge.amount_refunded;

          // Apply refund transaction (negative to deduct credits)
          const refundIdempotencyKey = `stripe_refund_${charge.id}_${Date.now()}`;
          
          await supabase.rpc(
            'apply_credit_tx',
            {
              p_user_id: userId,
              p_type: 'adjust',
              p_amount_cents: -amountRefunded,
              p_description: `Refund for ${paymentIntentId}`,
              p_idempotency_key: refundIdempotencyKey,
              p_related_ref: charge.id,
              p_created_by: userId,
              p_source_type: 'adjustment'
            }
          );

          await supabase
            .from('audit_credits')
            .insert({
              event: 'webhook_charge_refunded',
              user_id: userId,
              payload: {
                charge_id: charge.id,
                payment_intent_id: paymentIntentId,
                amount_refunded: amountRefunded
              }
            });
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${stripeEvent.type}`);
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ received: true })
    };

  } catch (error) {
    console.error('Webhook processing error:', error);
    
    // Log error but return 200 to prevent Stripe retries for app errors
    await supabase
      .from('audit_credits')
      .insert({
        event: 'webhook_error',
        user_id: null,
        payload: {
          event_type: stripeEvent.type,
          event_id: stripeEvent.id,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        received: true, 
        error: 'Processing error logged' 
      })
    };
  }
};