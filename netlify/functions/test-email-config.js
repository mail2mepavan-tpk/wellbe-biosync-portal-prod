// Test email configuration
const nodemailer = require('nodemailer');

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { testEmail } = JSON.parse(event.body);

    // Check environment variables
    const emailConfig = {
      EMAIL_USER: process.env.EMAIL_USER ? '✓ Set' : '✗ Missing',
      EMAIL_PASS: process.env.EMAIL_PASS ? '✓ Set' : '✗ Missing',
      SMTP_USER: process.env.SMTP_USER ? '✓ Set' : '✗ Missing',
      EIGHT_BY_EIGHT_API_KEY: process.env.EIGHT_BY_EIGHT_API_KEY ? '✓ Set' : '✗ Missing',
      EIGHT_BY_EIGHT_SENDER_NUMBER: process.env.EIGHT_BY_EIGHT_SENDER_NUMBER ? '✓ Set' : '✗ Missing',
      SUPABASE_URL: process.env.SUPABASE_URL ? '✓ Set' : '✗ Missing',
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ? '✓ Set' : '✗ Missing'
    };

    let emailTestResult = null;
    
    // Try to send a test email if requested
    if (testEmail && (process.env.EMAIL_USER || process.env.SMTP_USER)) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER || process.env.SMTP_USER,
            pass: process.env.EMAIL_PASS
          }
        });

        // Verify connection
        await transporter.verify();
        
        // Send test email
        const info = await transporter.sendMail({
          from: `Be Well Test <${process.env.EMAIL_USER || process.env.SMTP_USER}>`,
          to: testEmail,
          subject: 'Be Well Email Configuration Test',
          text: 'This is a test email from the Be Well notification system.',
          html: `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
              <h2 style="color: #3E5B3D;">Email Configuration Test</h2>
              <p>This is a test email from the Be Well notification system.</p>
              <p>If you received this email, the email configuration is working correctly.</p>
              <hr style="border: 1px solid #eee; margin: 20px 0;">
              <p style="color: #666; font-size: 12px;">
                Sent from: ${process.env.EMAIL_USER || process.env.SMTP_USER}<br>
                Time: ${new Date().toLocaleString()}
              </p>
            </div>
          `
        });

        emailTestResult = {
          success: true,
          messageId: info.messageId,
          accepted: info.accepted,
          rejected: info.rejected
        };
      } catch (emailError) {
        emailTestResult = {
          success: false,
          error: emailError.message,
          code: emailError.code
        };
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        config: emailConfig,
        emailTest: emailTestResult,
        recommendations: [
          !process.env.EMAIL_USER && !process.env.SMTP_USER ? 
            'Set EMAIL_USER and EMAIL_PASS environment variables in Netlify' : null,
          !process.env.EIGHT_BY_EIGHT_API_KEY ? 
            'Set EIGHT_BY_EIGHT_API_KEY for SMS notifications' : null,
          !process.env.SUPABASE_SERVICE_ROLE_KEY ? 
            'Set SUPABASE_SERVICE_ROLE_KEY for database access' : null
        ].filter(Boolean)
      })
    };

  } catch (error) {
    console.error('Test error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: error.message,
        stack: error.stack
      })
    };
  }
};