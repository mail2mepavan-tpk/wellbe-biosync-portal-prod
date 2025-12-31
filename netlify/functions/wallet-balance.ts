import { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

// Configuration
const CACHE_TTL_SECONDS = 60; // 1 minute cache
const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Schema validation
const BalanceQuerySchema = z.object({
  user_id: z.string().uuid().optional(),
  force_refresh: z.string().optional().transform(v => v === 'true')
});

interface WalletBalance {
  gift_card: number;
  credits_purchased: number;
  credits_promo: number;
  affiliate_rewards: number;
  total: number;
  cached: boolean;
  last_updated: string;
}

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
    // Check if feature is enabled
    const { data: feature } = await supabase
      .from('wallet_features')
      .select('is_enabled')
      .eq('feature_name', 'SHOW_UNIFIED_BALANCE')
      .single();

    if (!feature?.is_enabled) {
      return {
        statusCode: 503,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Unified wallet feature is disabled' })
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

    // Parse query parameters
    const query = BalanceQuerySchema.parse({
      user_id: event.queryStringParameters?.user_id,
      force_refresh: event.queryStringParameters?.force_refresh
    });

    // Determine target user
    let targetUserId = user.id;
    if (query.user_id && query.user_id !== user.id) {
      // Check admin permission
      const isAdmin = user.email?.endsWith('@bewelllifestylecenters.com') || 
                     user.user_metadata?.role === 'admin';
      
      if (!isAdmin) {
        return {
          statusCode: 403,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'Admin access required' })
        };
      }
      
      targetUserId = query.user_id;
    }

    // Check user preferences
    const { data: preferences } = await supabase
      .from('wallet_preferences')
      .select('unified_wallet_enabled')
      .eq('user_id', targetUserId)
      .single();

    if (preferences && !preferences.unified_wallet_enabled) {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Unified wallet not enabled for this user',
          enabled: false
        })
      };
    }

    // Check cache unless force refresh
    if (!query.force_refresh) {
      const { data: cached } = await supabase
        .from('wallet_cache')
        .select('cache_data, expires_at')
        .eq('user_id', targetUserId)
        .eq('cache_key', 'balance')
        .single();

      if (cached && new Date(cached.expires_at) > new Date()) {
        const balance = cached.cache_data as WalletBalance;
        return {
          statusCode: 200,
          headers: { 
            'Content-Type': 'application/json',
            'X-Cache': 'HIT'
          },
          body: JSON.stringify({ ...balance, cached: true })
        };
      }
    }

    // Fetch balances from subsystems
    const balance: WalletBalance = {
      gift_card: 0,
      credits_purchased: 0,
      credits_promo: 0,
      affiliate_rewards: 0,
      total: 0,
      cached: false,
      last_updated: new Date().toISOString()
    };

    // Start transaction logging
    const txData = {
      user_id: targetUserId,
      transaction_type: 'balance_check',
      request_data: { user_id: targetUserId, force_refresh: query.force_refresh },
      subsystems_called: [] as string[],
      response_data: {} as any,
      status: 'success' as const
    };

    // 1. Fetch gift card balance
    try {
      const { data: giftCard } = await supabase
        .from('gift_cards')
        .select('balance_cents')
        .eq('holder_name', targetUserId) // This would need proper user mapping
        .eq('status', 'active')
        .single();

      if (giftCard) {
        balance.gift_card = giftCard.balance_cents;
      }
      txData.subsystems_called.push('gift_cards');
    } catch (error) {
      console.error('Gift card fetch error:', error);
      // Continue with other balances
    }

    // 2. Fetch credit balances
    try {
      const { data: credits } = await supabase
        .from('credit_accounts')
        .select('balance_cents, balance_promo_cents')
        .eq('user_id', targetUserId)
        .single();

      if (credits) {
        balance.credits_purchased = credits.balance_cents;
        balance.credits_promo = credits.balance_promo_cents;
      }
      txData.subsystems_called.push('credits');
    } catch (error) {
      console.error('Credits fetch error:', error);
    }

    // 3. Fetch affiliate rewards (would need proper mapping)
    try {
      // This is a placeholder - actual implementation would query signature circle
      const { data: affiliate } = await supabase
        .from('signature_circle_members')
        .select('available_commission_cents')
        .eq('user_id', targetUserId)
        .single();

      if (affiliate) {
        balance.affiliate_rewards = affiliate.available_commission_cents || 0;
      }
      txData.subsystems_called.push('affiliates');
    } catch (error) {
      console.error('Affiliate fetch error:', error);
    }

    // Calculate total
    balance.total = balance.gift_card + 
                   balance.credits_purchased + 
                   balance.credits_promo + 
                   balance.affiliate_rewards;

    // Cache the result
    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + CACHE_TTL_SECONDS);

    await supabase
      .from('wallet_cache')
      .upsert({
        user_id: targetUserId,
        cache_key: 'balance',
        cache_data: balance,
        expires_at: expiresAt.toISOString()
      }, {
        onConflict: 'user_id,cache_key'
      });

    // Log transaction
    txData.response_data = balance;
    await supabase
      .from('wallet_transactions')
      .insert(txData);

    // Record metrics
    await supabase
      .from('wallet_metrics')
      .insert({
        metric_type: 'balance_check',
        metric_value: 1,
        dimensions: {
          cached: false,
          subsystems_count: txData.subsystems_called.length
        }
      });

    return {
      statusCode: 200,
      headers: { 
        'Content-Type': 'application/json',
        'X-Cache': 'MISS'
      },
      body: JSON.stringify(balance)
    };

  } catch (error) {
    console.error('Wallet balance error:', error);
    
    // Log error metric
    await supabase
      .from('wallet_metrics')
      .insert({
        metric_type: 'balance_error',
        metric_value: 1,
        dimensions: { error: error instanceof Error ? error.message : 'Unknown' }
      });

    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};