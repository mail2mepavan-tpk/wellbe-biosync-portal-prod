import { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { z } from 'zod';

// Schema validation
const PurchaseSchema = z.object({
  amount_cents: z.number().int().min(5000) // $50 minimum
});

// Initialize services
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16'
});

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Calculate bonus credits based on purchase amount
function calculateBonus(amountCents: number): number {
  if (amountCents >= 50000) return Math.floor(amountCents * 0.20); // 20% bonus for $500+
  if (amountCents >= 25000) return Math.floor(amountCents * 0.15); // 15% bonus for $250+
  if (amountCents >= 10000) return Math.floor(amountCents * 0.10); // 10% bonus for $100+
  return 0; // No bonus under $100
}

// Format credits display
function formatCredits(cents: number): string {
  return `$${(cents / 100).toFixed(2)} Be Well Credits`;
}

export const handler: Handler = async (event) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    // Get auth header
    const authHeader = event.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Unauthorized' })
      };
    }

    const token = authHeader.substring(7);

    // Verify JWT and get user
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid token' })
      };
    }

    // Parse and validate body
    const body = JSON.parse(event.body || '{}');
    const validatedData = PurchaseSchema.parse(body);

    // Calculate bonus
    const bonusCents = calculateBonus(validatedData.amount_cents);
    const totalCreditsCents = validatedData.amount_cents + bonusCents;

    // Build description
    let description = formatCredits(validatedData.amount_cents);
    if (bonusCents > 0) {
      const bonusPercent = Math.round((bonusCents / validatedData.amount_cents) * 100);
      description += ` + ${bonusPercent}% bonus (${formatCredits(bonusCents)})`;
    }

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: validatedData.amount_cents,
      currency: 'usd',
      description,
      metadata: {
        user_id: user.id,
        user_email: user.email || '',
        credit_amount: validatedData.amount_cents.toString(),
        bonus_amount: bonusCents.toString(),
        total_credits: totalCreditsCents.toString(),
        type: 'credit_purchase'
      },
      automatic_payment_methods: {
        enabled: true
      },
      receipt_email: user.email
    });

    // Log the purchase intent
    await supabase
      .from('audit_credits')
      .insert({
        event: 'purchase_intent_created',
        user_id: user.id,
        payload: {
          payment_intent_id: paymentIntent.id,
          amount_cents: validatedData.amount_cents,
          bonus_cents: bonusCents,
          total_credits_cents: totalCreditsCents
        }
      });

    // Return payment intent details
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_secret: paymentIntent.client_secret,
        payment_intent_id: paymentIntent.id,
        amount_cents: validatedData.amount_cents,
        bonus_cents: bonusCents,
        total_credits_cents: totalCreditsCents,
        description
      })
    };

  } catch (error) {
    console.error('Purchase intent error:', error);
    
    if (error instanceof z.ZodError) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          error: 'Validation error',
          details: error.errors 
        })
      };
    }

    if (error instanceof Stripe.errors.StripeError) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          error: error.message,
          code: error.code 
        })
      };
    }

    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};