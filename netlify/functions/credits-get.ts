import { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

// Schema validation
const QuerySchema = z.object({
  user_id: z.string().uuid().optional()
});

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export const handler: Handler = async (event) => {
  // Only allow GET requests
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    // Extract and validate query parameters
    const query = QuerySchema.parse({
      user_id: event.queryStringParameters?.user_id
    });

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

    // Determine which user's balance to fetch
    let targetUserId = user.id;

    // If user_id provided, check if requesting user is admin
    if (query.user_id && query.user_id !== user.id) {
      // Check if user is admin via custom claims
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
          body: JSON.stringify({ error: 'Forbidden' })
        };
      }

      targetUserId = query.user_id;
    }

    // Fetch credit account
    const { data: account, error: accountError } = await supabase
      .from('credit_accounts')
      .select(`
        user_id,
        balance_cents,
        balance_promo_cents,
        transfers_this_month,
        last_transfer_at,
        updated_at,
        created_at
      `)
      .eq('user_id', targetUserId)
      .single();

    // If no account exists, return zero balance
    if (accountError && accountError.code === 'PGRST116') {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: targetUserId,
          balance_cents: 0,
          balance_promo_cents: 0,
          total_balance_cents: 0,
          transfers_this_month: 0,
          last_transfer_at: null,
          created_at: new Date().toISOString()
        })
      };
    }

    if (accountError) {
      console.error('Account fetch error:', accountError);
      return {
        statusCode: 500,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Failed to fetch account' })
      };
    }

    // Fetch recent transactions (last 10)
    const { data: transactions } = await supabase
      .from('credit_transactions')
      .select('*')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(10);

    // Return complete credit information
    return {
      statusCode: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store' // Don't cache balance info
      },
      body: JSON.stringify({
        ...account,
        total_balance_cents: account.balance_cents + account.balance_promo_cents,
        recent_transactions: transactions || []
      })
    };

  } catch (error) {
    console.error('Credits get error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};