/**
 * Send Total Transformation follow-up emails server-side
 * Uses nodemailer with Gmail SMTP (same as BioSync)
 */

const nodemailer = require('nodemailer');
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

  // Verify JWT with Supabase
  const token = auth.substring(7);
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return {
        statusCode: 401,
        headers: cors,
        body: JSON.stringify({ error: 'Invalid or expired token' })
      };
    }
    
    // Check role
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
    const { to, subject, body, token_url } = JSON.parse(event.body);
    
    if (!to || !subject || !body || !token_url) {
      return {
        statusCode: 400,
        headers: cors,
        body: JSON.stringify({ error: 'Missing required fields' })
      };
    }

    // Check if email is configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log('Email credentials not configured');
      return {
        statusCode: 501,
        headers: cors,
        body: JSON.stringify({ 
          error: 'Email service not configured. Please use manual send option.',
          manual_required: true 
        })
      };
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    // Format email body with token URL
    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #A47C5B;">Total Transformation - Weekly Follow-up</h2>
        ${body.replace(/\n/g, '<br>')}
        <div style="margin: 30px 0; padding: 20px; background: #f5f7fa; border-radius: 8px;">
          <p style="margin: 0 0 15px 0;"><strong>Your secure follow-up link:</strong></p>
          <a href="${token_url}" style="display: inline-block; padding: 12px 24px; background: #A47C5B; color: white; text-decoration: none; border-radius: 6px;">Complete Your Follow-up</a>
          <p style="margin: 15px 0 0 0; font-size: 12px; color: #666;">
            This link expires in 72 hours and can only be used once.
          </p>
        </div>
        <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
        <p style="font-size: 12px; color: #666;">
          Be Well LifeStyle Centers<br>
          Questions? Reply to this email or call your location.
        </p>
      </div>
    `;

    // Send email
    const info = await transporter.sendMail({
      from: `"Be Well Total Transformation" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: subject,
      text: `${body}\n\nYour secure follow-up link: ${token_url}\n\nThis link expires in 72 hours.`,
      html: htmlBody
    });

    console.log('Email sent:', info.messageId);

    // Log in audit trail
    await supabase.from('tt_audit_log').insert({
      action: 'followup_email_sent',
      details: { 
        to: to,
        week: subject.match(/Week (\d+)/)?.[1] || 'unknown',
        message_id: info.messageId 
      },
      performed_by: user.email || 'staff'
    });

    return {
      statusCode: 200,
      headers: cors,
      body: JSON.stringify({
        success: true,
        message: 'Email sent successfully',
        message_id: info.messageId
      })
    };

  } catch (error) {
    console.error('Send email error:', error);
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({
        error: 'Failed to send email',
        details: error.message
      })
    };
  }
};