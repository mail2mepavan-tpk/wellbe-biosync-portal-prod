import { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

// Configuration
const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const JWT_SECRET = process.env.WALLET_JWT_SECRET || 'wallet-qr-secret-change-in-production';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Schema validation
const QRScanSchema = z.object({
  qr_data: z.string(),
  scanner_id: z.string().optional() // POS terminal ID or staff ID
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
    // Check if feature is enabled
    const { data: feature } = await supabase
      .from('wallet_features')
      .select('is_enabled')
      .eq('feature_name', 'ENABLE_QR_WALLET')
      .single();

    if (!feature?.is_enabled) {
      return {
        statusCode: 503,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'QR wallet feature is disabled' })
      };
    }

    // Get auth header (scanner must be authenticated)
    const authHeader = event.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Unauthorized' })
      };
    }

    const scannerToken = authHeader.substring(7);
    const { data: { user: scanner }, error: authError } = await supabase.auth.getUser(scannerToken);
    
    if (authError || !scanner) {
      return {
        statusCode: 401,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid scanner token' })
      };
    }

    // Check if scanner is staff
    const isStaff = scanner.email?.endsWith('@bewelllifestylecenters.com') || 
                   scanner.user_metadata?.role === 'staff' ||
                   scanner.user_metadata?.role === 'admin';

    if (!isStaff) {
      return {
        statusCode: 403,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Staff access required for scanning' })
      };
    }

    // Parse and validate request
    const body = JSON.parse(event.body || '{}');
    const request = QRScanSchema.parse(body);

    // Parse QR data
    let qrData: any;
    try {
      qrData = JSON.parse(request.qr_data);
    } catch {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid QR data format' })
      };
    }

    // Validate QR structure
    if (qrData.type !== 'be_well_wallet' || !qrData.token) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid QR code type' })
      };
    }

    // Verify JWT token
    let decoded: any;
    try {
      decoded = jwt.verify(qrData.token, JWT_SECRET, { algorithms: ['HS256'] });
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        return {
          statusCode: 410,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'QR code expired' })
        };
      }
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid QR token' })
      };
    }

    // Verify token hasn't been used
    const tokenHash = crypto.createHash('sha256').update(qrData.token).digest('hex');
    const { data: tokenRecord, error: tokenError } = await supabase
      .from('wallet_qr_tokens')
      .select('*')
      .eq('token_hash', tokenHash)
      .single();

    if (tokenError || !tokenRecord) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'QR token not found' })
      };
    }

    if (tokenRecord.used_at) {
      return {
        statusCode: 410,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'QR code already used' })
      };
    }

    // Mark token as used for payment/transfer intents
    if (decoded.intent === 'pay' || decoded.intent === 'transfer') {
      await supabase
        .from('wallet_qr_tokens')
        .update({ used_at: new Date().toISOString() })
        .eq('id', tokenRecord.id);
    }

    // Get wallet user details
    const walletUserId = decoded.sub;

    // Prepare response based on intent
    let response: any = {
      intent: decoded.intent,
      user_id: walletUserId,
      scanner_id: scanner.id,
      metadata: decoded.metadata
    };

    switch (decoded.intent) {
      case 'balance': {
        // Fetch balance for display
        const balanceResponse = await fetch(`${event.headers.origin}/.netlify/functions/wallet-balance?user_id=${walletUserId}`, {
          headers: {
            'Authorization': `Bearer ${scannerToken}`
          }
        });

        if (balanceResponse.ok) {
          const balance = await balanceResponse.json();
          response.balance = balance;
        } else {
          response.balance = null;
          response.balance_error = 'Failed to fetch balance';
        }
        break;
      }

      case 'pay': {
        // Create a payment session
        response.payment_session = {
          session_id: crypto.randomBytes(16).toString('hex'),
          user_id: walletUserId,
          expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString() // 5 minutes
        };
        
        // Store session for later use
        await supabase
          .from('wallet_cache')
          .insert({
            user_id: walletUserId,
            cache_key: `payment_session_${response.payment_session.session_id}`,
            cache_data: response.payment_session,
            expires_at: response.payment_session.expires_at
          });
        break;
      }

      case 'transfer': {
        // Return transfer details
        response.transfer_allowed = true;
        response.max_transfer_amount = decoded.metadata?.max_amount || null;
        break;
      }
    }

    // Log scan event
    await supabase
      .from('wallet_transactions')
      .insert({
        user_id: walletUserId,
        transaction_type: 'qr_scan',
        request_data: {
          intent: decoded.intent,
          scanner_id: scanner.id,
          scanner_email: scanner.email
        },
        response_data: response,
        subsystems_called: ['qr_tokens'],
        status: 'success'
      });

    // Record metric
    await supabase
      .from('wallet_metrics')
      .insert({
        metric_type: 'qr_scanned',
        metric_value: 1,
        dimensions: {
          intent: decoded.intent,
          scanner_type: 'staff'
        }
      });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(response)
    };

  } catch (error) {
    console.error('QR scan error:', error);
    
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