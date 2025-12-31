import { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';

// Configuration
const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Schema validation
const PaymentRequestSchema = z.object({
  user_id: z.string().uuid(),
  amount_cents: z.number().int().positive(),
  order_id: z.string(),
  description: z.string(),
  idempotency_key: z.string().optional(),
  metadata: z.record(z.unknown()).optional()
});

interface PaymentPart {
  type: 'promo_credits' | 'purchased_credits' | 'gift_card' | 'external';
  amount: number;
  transaction_id?: string;
  status: 'success' | 'failed';
  error?: string;
}

interface PaymentResponse {
  success: boolean;
  transaction_id: string;
  payment_parts: PaymentPart[];
  remaining_amount: number;
  idempotency_key: string;
}

// Compensation functions for rollback
async function compensateCreditsCharge(userId: string, amount: number, type: 'promo' | 'purchased') {
  // This would call the credits refund API
  console.log(`Compensating ${type} credits charge for ${userId}: ${amount}`);
}

async function compensateGiftCardCharge(userId: string, amount: number, transactionId: string) {
  // This would reverse the gift card charge
  console.log(`Compensating gift card charge for ${userId}: ${amount}`);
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
    // Check if feature is enabled
    const { data: feature } = await supabase
      .from('wallet_features')
      .select('is_enabled')
      .eq('feature_name', 'ALLOW_UNIFIED_PAYMENT')
      .single();

    if (!feature?.is_enabled) {
      return {
        statusCode: 503,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Unified payment feature is disabled' })
      };
    }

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
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid token' })
      };
    }

    // Parse and validate request body
    const body = JSON.parse(event.body || '{}');
    const paymentRequest = PaymentRequestSchema.parse(body);

    // Generate idempotency key if not provided
    const idempotencyKey = paymentRequest.idempotency_key || 
                          `wallet_pay_${paymentRequest.order_id}_${Date.now()}`;

    // Check for duplicate request
    const { data: existing } = await supabase
      .from('wallet_transactions')
      .select('response_data')
      .eq('idempotency_key', idempotencyKey)
      .single();

    if (existing) {
      return {
        statusCode: 200,
        headers: { 
          'Content-Type': 'application/json',
          'X-Idempotent': 'true'
        },
        body: JSON.stringify(existing.response_data)
      };
    }

    // Check user preferences
    const { data: preferences } = await supabase
      .from('wallet_preferences')
      .select('unified_wallet_enabled')
      .eq('user_id', paymentRequest.user_id)
      .single();

    if (preferences && !preferences.unified_wallet_enabled) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Unified wallet not enabled for this user' })
      };
    }

    // Get spend order
    const { data: spendOrder } = await supabase
      .from('wallet_spend_order')
      .select('source_type')
      .eq('is_active', true)
      .order('position');

    if (!spendOrder || spendOrder.length === 0) {
      throw new Error('Spend order not configured');
    }

    // Start payment orchestration
    const paymentParts: PaymentPart[] = [];
    let remainingAmount = paymentRequest.amount_cents;
    const txId = uuidv4();

    // Process each payment source in order
    for (const { source_type } of spendOrder) {
      if (remainingAmount <= 0) break;

      try {
        switch (source_type) {
          case 'promo_credits': {
            // Get promo balance
            const { data: credits } = await supabase
              .from('credit_accounts')
              .select('balance_promo_cents')
              .eq('user_id', paymentRequest.user_id)
              .single();

            if (credits && credits.balance_promo_cents > 0) {
              const chargeAmount = Math.min(remainingAmount, credits.balance_promo_cents);
              
              // Call credits charge API
              const response = await fetch('/.netlify/functions/credits-charge', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                  amount_cents: chargeAmount,
                  description: `${paymentRequest.description} (promo)`,
                  order_id: paymentRequest.order_id,
                  metadata: { ...paymentRequest.metadata, wallet_tx_id: txId }
                })
              });

              if (response.ok) {
                const result = await response.json();
                paymentParts.push({
                  type: 'promo_credits',
                  amount: chargeAmount,
                  transaction_id: result.transaction?.id,
                  status: 'success'
                });
                remainingAmount -= chargeAmount;
              } else {
                throw new Error('Promo credits charge failed');
              }
            }
            break;
          }

          case 'purchased_credits': {
            // Get purchased balance
            const { data: credits } = await supabase
              .from('credit_accounts')
              .select('balance_cents')
              .eq('user_id', paymentRequest.user_id)
              .single();

            if (credits && credits.balance_cents > 0) {
              const chargeAmount = Math.min(remainingAmount, credits.balance_cents);
              
              // Call credits charge API
              const response = await fetch('/.netlify/functions/credits-charge', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                  amount_cents: chargeAmount,
                  description: `${paymentRequest.description} (purchased)`,
                  order_id: paymentRequest.order_id,
                  metadata: { ...paymentRequest.metadata, wallet_tx_id: txId }
                })
              });

              if (response.ok) {
                const result = await response.json();
                paymentParts.push({
                  type: 'purchased_credits',
                  amount: chargeAmount,
                  transaction_id: result.transaction?.id,
                  status: 'success'
                });
                remainingAmount -= chargeAmount;
              } else {
                throw new Error('Purchased credits charge failed');
              }
            }
            break;
          }

          case 'gift_card': {
            // Get gift card balance (simplified - would need proper user mapping)
            const { data: giftCard } = await supabase
              .from('gift_cards')
              .select('id, balance_cents')
              .eq('holder_name', paymentRequest.user_id)
              .eq('status', 'active')
              .single();

            if (giftCard && giftCard.balance_cents > 0) {
              const chargeAmount = Math.min(remainingAmount, giftCard.balance_cents);
              
              // Process gift card charge (simplified)
              // In reality, this would call the gift card transaction API
              paymentParts.push({
                type: 'gift_card',
                amount: chargeAmount,
                transaction_id: `gc_tx_${Date.now()}`,
                status: 'success'
              });
              remainingAmount -= chargeAmount;
            }
            break;
          }

          case 'external': {
            // External payment would be handled by caller
            if (remainingAmount > 0) {
              paymentParts.push({
                type: 'external',
                amount: remainingAmount,
                status: 'success'
              });
              remainingAmount = 0;
            }
            break;
          }
        }
      } catch (error) {
        // Log individual source failure but continue
        console.error(`Payment source ${source_type} failed:`, error);
        paymentParts.push({
          type: source_type as any,
          amount: 0,
          status: 'failed',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    // Determine overall status
    const successfulParts = paymentParts.filter(p => p.status === 'success');
    const totalPaid = successfulParts.reduce((sum, p) => sum + p.amount, 0);
    const isComplete = totalPaid >= paymentRequest.amount_cents;
    const status = isComplete ? 'success' : successfulParts.length > 0 ? 'partial' : 'failed';

    // If partial failure, compensate successful transactions
    if (status === 'partial') {
      // Rollback in reverse order
      for (const part of successfulParts.reverse()) {
        try {
          switch (part.type) {
            case 'promo_credits':
              await compensateCreditsCharge(paymentRequest.user_id, part.amount, 'promo');
              break;
            case 'purchased_credits':
              await compensateCreditsCharge(paymentRequest.user_id, part.amount, 'purchased');
              break;
            case 'gift_card':
              if (part.transaction_id) {
                await compensateGiftCardCharge(paymentRequest.user_id, part.amount, part.transaction_id);
              }
              break;
          }
        } catch (compError) {
          console.error('Compensation failed:', compError);
          // Log critical error - manual intervention needed
        }
      }
    }

    // Prepare response
    const response: PaymentResponse = {
      success: status === 'success',
      transaction_id: txId,
      payment_parts: paymentParts,
      remaining_amount: remainingAmount,
      idempotency_key: idempotencyKey
    };

    // Log transaction
    await supabase
      .from('wallet_transactions')
      .insert({
        id: txId,
        user_id: paymentRequest.user_id,
        transaction_type: 'payment',
        request_data: paymentRequest,
        response_data: response,
        subsystems_called: paymentParts.map(p => p.type),
        status,
        idempotency_key: idempotencyKey
      });

    // Record metrics
    await supabase
      .from('wallet_metrics')
      .insert({
        metric_type: 'payment_attempt',
        metric_value: paymentRequest.amount_cents,
        dimensions: {
          status,
          sources_used: successfulParts.map(p => p.type),
          total_parts: paymentParts.length
        }
      });

    return {
      statusCode: status === 'success' ? 200 : status === 'partial' ? 206 : 402,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(response)
    };

  } catch (error) {
    console.error('Wallet payment error:', error);
    
    // Log error metric
    await supabase
      .from('wallet_metrics')
      .insert({
        metric_type: 'payment_error',
        metric_value: 1,
        dimensions: { error: error instanceof Error ? error.message : 'Unknown' }
      });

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

    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};