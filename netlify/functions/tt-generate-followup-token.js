/**
 * Generate secure token for Total Transformation weekly follow-up
 */

const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL || '',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || ''
);

exports.handler = async (event, context) => {
  const cors = {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: cors };
  }

  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      headers: cors,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  // Staff auth check
  const auth = event.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) {
    return {
      statusCode: 401,
      headers: cors,
      body: JSON.stringify({ error: 'Unauthorized - Bearer token required' })
    };
  }

  // Verify JWT and check role
  const token = auth.substring(7); // Remove 'Bearer '
  
  try {
    // Verify JWT with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return {
        statusCode: 401,
        headers: cors,
        body: JSON.stringify({ error: 'Invalid or expired token' })
      };
    }
    
    // Check role from user metadata or app_metadata
    const userRole = user.app_metadata?.role || user.user_metadata?.role || '';
    const allowedRoles = ['staff', 'admin', 'management'];
    
    if (!allowedRoles.includes(userRole)) {
      return {
        statusCode: 403,
        headers: cors,
        body: JSON.stringify({ error: 'Insufficient permissions' })
      };
    }
    
  } catch (err) {
    console.error('Auth verification error:', err);
    return {
      statusCode: 401,
      headers: cors,
      body: JSON.stringify({ error: 'Authentication failed' })
    };
  }

  try {
    const { patient_id, week_number, program_id } = JSON.parse(event.body);
    
    if (!patient_id || !week_number) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ error: 'Missing required fields' })
      };
    }

    // Generate secure token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 72); // 72 hour expiry

    // Store token in database
    const { data, error } = await supabase
      .from('tt_followup_tokens')
      .insert({
        patient_id: patient_id,
        token: token,
        week_number: parseInt(week_number),
        expires_at: expiresAt.toISOString(),
        created_by: 'staff'
      })
      .select()
      .single();

    if (error) {
      console.error('Token creation error:', error);
      throw error;
    }

    // Return token and FormAssembly URL
    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({
        success: true,
        token: token,
        expires_at: expiresAt.toISOString(),
        formUrl: `https://forms.formassembly.com/forms/tt-weekly-followup`
      })
    };

  } catch (error) {
    console.error('Generate token error:', error);
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({
        error: 'Failed to generate token',
        details: error.message
      })
    };
  }
};