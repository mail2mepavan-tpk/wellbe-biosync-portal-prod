import { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';

// Schema validation
const ChargeSchema = z.object({
  amount_cents: z.number().int().positive(),
  description: z.string(),
  order_id: z.string().optional(),
  metadata: z.record(z.unknown()).optional()
});

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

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
    const validatedData = ChargeSchema.parse(body);

    // Check current balance first
    const { data: account } = await supabase
      .from('credit_accounts')
      .select('balance_cents, balance_promo_cents')
      .eq('user_id', user.id)
      .single();

    const totalBalance = account ? account.balance_cents + account.balance_promo_cents : 0;

    if (totalBalance < validatedData.amount_cents) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          error: 'Insufficient credits',
          balance_cents: totalBalance,
          required_cents: validatedData.amount_cents
        })
      };
    }

    // Generate idempotency key
    const idempotencyKey = validatedData.order_id || 
                          `charge_${user.id}_${Date.now()}_${uuidv4()}`;

    // Apply charge transaction
    const { data: transaction, error: txError } = await supabase.rpc(
      'apply_credit_tx',
      {
        p_user_id: user.id,
        p_type: 'charge',
        p_amount_cents: -validatedData.amount_cents, // Negative for charges
        p_description: validatedData.description,
        p_idempotency_key: idempotencyKey,
        p_related_ref: validatedData.order_id || null,
        p_created_by: user.id,
        p_source_type: 'purchased' // Charges don't have a source type
      }
    );

    if (txError) {
      console.error('Transaction error:', txError);
      
      // Handle specific error cases
      if (txError.message?.includes('INSUFFICIENT_FUNDS')) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'Insufficient funds' })
        };
      }

      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Failed to charge credits' })
      };
    }

    // Fetch updated account balance
    const { data: updatedAccount } = await supabase
      .from('credit_accounts')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Log charge event if metadata provided
    if (validatedData.metadata) {
      await supabase
        .from('audit_credits')
        .insert({
          event: 'credit_charge',
          user_id: user.id,
          payload: {
            amount_cents: validatedData.amount_cents,
            description: validatedData.description,
            order_id: validatedData.order_id,
            metadata: validatedData.metadata,
            transaction_id: transaction?.id
          }
        });
    }

    // Return success with transaction details
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        transaction,
        account: {
          ...updatedAccount,
          total_balance_cents: updatedAccount ? 
            updatedAccount.balance_cents + updatedAccount.balance_promo_cents : 0
        }
      })
    };

  } catch (error) {
    console.error('Credits charge error:', error);
    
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