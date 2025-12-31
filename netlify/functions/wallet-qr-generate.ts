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
const QRRequestSchema = z.object({
  intent: z.enum(['balance', 'pay', 'transfer']),
  metadata: z.record(z.unknown()).optional()
});

interface QRToken {
  sub: string;      // user_id
  intent: string;   // balance, pay, transfer
  exp: number;      // expiration timestamp
  iat: number;      // issued at timestamp
  nonce: string;    // random nonce
  metadata?: any;   // optional metadata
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
      .eq('feature_name', 'ENABLE_QR_WALLET')
      .single();

    if (!feature?.is_enabled) {
      return {
        statusCode: 503,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'QR wallet feature is disabled' })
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

    // Check user preferences
    const { data: preferences } = await supabase
      .from('wallet_preferences')
      .select('allow_qr_payments')
      .eq('user_id', user.id)
      .single();

    if (preferences && !preferences.allow_qr_payments) {
      return {
        statusCode: 403,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'QR payments not enabled for this user' })
      };
    }

    // Parse and validate request
    const body = JSON.parse(event.body || '{}');
    const request = QRRequestSchema.parse(body);

    // Set expiration based on intent
    const now = Math.floor(Date.now() / 1000);
    let expiration: number;

    switch (request.intent) {
      case 'balance':
        expiration = now + (3 * 60); // 3 minutes for balance check
        break;
      case 'pay':
      case 'transfer':
        expiration = now + 90; // 90 seconds for payment/transfer
        break;
      default:
        expiration = now + 60; // 1 minute default
    }

    // Create JWT payload
    const nonce = crypto.randomBytes(16).toString('hex');
    const payload: QRToken = {
      sub: user.id,
      intent: request.intent,
      exp: expiration,
      iat: now,
      nonce,
      metadata: request.metadata
    };

    // Sign JWT
    const jwtToken = jwt.sign(payload, JWT_SECRET, { algorithm: 'HS256' });

    // Hash token for storage
    const tokenHash = crypto.createHash('sha256').update(jwtToken).digest('hex');

    // Store token reference
    await supabase
      .from('wallet_qr_tokens')
      .insert({
        user_id: user.id,
        token_hash: tokenHash,
        intent: request.intent,
        expires_at: new Date(expiration * 1000).toISOString(),
        metadata: request.metadata
      });

    // Create QR data
    const qrData = {
      type: 'be_well_wallet',
      version: '1.0',
      token: jwtToken,
      intent: request.intent,
      expires: expiration
    };

    // Log metric
    await supabase
      .from('wallet_metrics')
      .insert({
        metric_type: 'qr_generated',
        metric_value: 1,
        dimensions: {
          intent: request.intent,
          ttl_seconds: expiration - now
        }
      });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        qr_data: JSON.stringify(qrData),
        token: jwtToken,
        expires_at: new Date(expiration * 1000).toISOString(),
        ttl_seconds: expiration - now
      })
    };

  } catch (error) {
    console.error('QR generation error:', error);
    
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