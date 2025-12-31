import { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';

// Schema validation
const AdjustSchema = z.object({
  user_id: z.string().uuid(),
  amount_cents: z.number().int(),
  description: z.string(),
  type: z.enum(['mint', 'mint_bonus', 'adjust']),
  source_type: z.enum(['purchased', 'promo', 'adjustment']).default('purchased')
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

    // Check if user is admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    const isAdmin = user.user_metadata?.role === 'admin' || 
                   profile?.role === 'admin' ||
                   user.email?.endsWith('@bewelllifestylecenters.com');

    if (!isAdmin) {
      return {
        statusCode: 403,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Admin access required' })
      };
    }

    // Parse and validate body
    const body = JSON.parse(event.body || '{}');
    const validatedData = AdjustSchema.parse(body);

    // Generate idempotency key
    const idempotencyKey = `admin_${validatedData.type}_${Date.now()}_${uuidv4()}`;

    // Apply credit transaction using service role
    const { data: transaction, error: txError } = await supabase.rpc(
      'apply_credit_tx',
      {
        p_user_id: validatedData.user_id,
        p_type: validatedData.type,
        p_amount_cents: validatedData.amount_cents,
        p_description: validatedData.description,
        p_idempotency_key: idempotencyKey,
        p_related_ref: null,
        p_created_by: user.id,
        p_source_type: validatedData.source_type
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
        body: JSON.stringify({ error: 'Failed to apply credit adjustment' })
      };
    }

    // Fetch updated account balance
    const { data: account } = await supabase
      .from('credit_accounts')
      .select('*')
      .eq('user_id', validatedData.user_id)
      .single();

    // Return success with transaction details
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transaction,
        account: {
          ...account,
          total_balance_cents: account ? account.balance_cents + account.balance_promo_cents : 0
        }
      })
    };

  } catch (error) {
    console.error('Credits adjust error:', error);
    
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