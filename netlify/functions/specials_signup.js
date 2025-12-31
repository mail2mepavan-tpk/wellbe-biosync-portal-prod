const fetch = require('node-fetch');
const nodemailer = require('nodemailer');

exports.handler = async (event) => {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  try {
    // Parse request body
    const { email } = JSON.parse(event.body || '{}');

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid email' }) };
    }

    // Environment variables
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
    const EMAIL_USER = process.env.EMAIL_USER;
    const EMAIL_PASS = process.env.EMAIL_PASS;
    const INFO_EMAIL = 'info@bewelllifestylecenters.com';

    // Insert lead into Supabase
    const insertResponse = await fetch(`${SUPABASE_URL}/rest/v1/marketing_leads`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({ 
        email, 
        source: 'specials_popup' 
      })
    });

    if (!insertResponse.ok) {
      const error = await insertResponse.text();
      console.error('Supabase insert error:', error);
      throw new Error('Failed to save email');
    }

    // Send emails using nodemailer (Gmail SMTP)
    if (EMAIL_USER && EMAIL_PASS) {
      // Create transporter
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: EMAIL_USER,
          pass: EMAIL_PASS
        }
      });

      // Send welcome email to subscriber
      const welcomeEmailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #A47C5B;">Welcome to Be Well Weekly Specials!</h2>
          <p>Thanks for joining Be Well Lifestyle Centers specials!</p>
          <p>View this week's specials here:</p>
          <p style="text-align: center; margin: 30px 0;">
            <a href="https://bewelllifestylecenters.com/specials?utm_source=email&utm_medium=welcome&utm_campaign=weekly_specials" 
               style="display: inline-block; background: #A47C5B; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px;">
              View Specials
            </a>
          </p>
          <p>You'll receive our Monday specials going forward.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="font-size: 12px; color: #666;">
            Be Well Lifestyle Centers<br>
            Birmingham • Berkley • UWM<br>
            <a href="https://bewelllifestylecenters.com" style="color: #A47C5B;">bewelllifestylecenters.com</a>
          </p>
        </div>
      `;

      try {
        await transporter.sendMail({
          from: '"Be Well Lifestyle Centers" <' + EMAIL_USER + '>',
          to: email,
          subject: 'Welcome to Be Well Weekly Specials',
          html: welcomeEmailHtml
        });
        console.log('Welcome email sent successfully');
      } catch (error) {
        console.error('Welcome email error:', error);
      }

      // Send notification email to info@
      const notificationHtml = `
        <div style="font-family: Arial, sans-serif;">
          <h3>New Specials Signup</h3>
          <p>New signup for weekly specials:</p>
          <p><strong>${email}</strong></p>
          <p style="font-size: 12px; color: #666; margin-top: 20px;">
            Timestamp: ${new Date().toLocaleString('en-US', { timeZone: 'America/Detroit' })} EST
          </p>
        </div>
      `;

      try {
        await transporter.sendMail({
          from: '"Be Well System" <' + EMAIL_USER + '>',
          to: INFO_EMAIL,
          subject: 'New Specials Signup',
          html: notificationHtml
        });
        console.log('Notification email sent successfully');
      } catch (error) {
        console.error('Notification email error:', error);
      }
    } else {
      console.log('Gmail credentials not configured, skipping email send');
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ ok: true })
    };

  } catch (error) {
    console.error('Specials signup error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};