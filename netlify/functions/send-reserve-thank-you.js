// send-reserve-thank-you.js - Send thank you notification for Reserve credit purchases
const { createClient } = require('@supabase/supabase-js');
const QRCode = require('qrcode');
const nodemailer = require('nodemailer');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Email transporter
const getTransporter = () => {
  const emailUser = process.env.EMAIL_USER || process.env.SMTP_USER;
  const emailPass = process.env.EMAIL_PASS;
  
  if (!emailUser || !emailPass) {
    console.error('Email configuration missing:', {
      user: emailUser ? 'Set' : 'Missing',
      pass: emailPass ? 'Set' : 'Missing'
    });
    return null;
  }
  
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: emailUser,
      pass: emailPass
    }
  });
};

// Generate QR code for Reserve balance check
async function generateReserveQRCode(patientId, patientName, balance) {
  try {
    // Create a URL that will show Reserve balance when scanned
    const reserveUrl = `https://bewelllifestylecenters.com/my-reserve?patient=${patientId}`;
    
    // Generate QR code with custom styling
    const qrCodeDataUrl = await QRCode.toDataURL(reserveUrl, {
      width: 300,
      margin: 2,
      color: {
        dark: '#3E5B3D',  // Be Well green
        light: '#FFFFFF'
      },
      errorCorrectionLevel: 'M'
    });
    
    return qrCodeDataUrl;
  } catch (error) {
    console.error('Error generating QR code:', error);
    return null;
  }
}

// Format currency
function formatCurrency(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

// Send email notification
async function sendEmailNotification(patient, transaction, qrCode) {
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error('Email configuration not available');
  }
  const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Thank You for Your Be Well Reserve™ Purchase</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f5f7fa;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
    <!-- Header -->
    <div style="background: linear-gradient(135deg, #3E5B3D 0%, #2d4a2d 100%); padding: 40px 30px; text-align: center;">
      <h1 style="color: #FFD700; margin: 0; font-size: 28px; font-weight: 700;">Be Well Reserve™</h1>
      <p style="color: #ffffff; margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Your Wellness Investment</p>
    </div>
    
    <!-- Content -->
    <div style="padding: 40px 30px;">
      <h2 style="color: #3E5B3D; font-size: 24px; margin-bottom: 20px;">Thank You, ${patient.first_name}!</h2>
      
      <p style="color: #333; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
        Your Be Well Reserve™ credit purchase has been successfully processed. These credits are now available for use at any Be Well LifeStyle Centers location.
      </p>
      
      <!-- Transaction Details -->
      <div style="background: #f8f9fa; border-radius: 12px; padding: 25px; margin-bottom: 30px;">
        <h3 style="color: #3E5B3D; margin: 0 0 20px 0; font-size: 18px;">Transaction Details</h3>
        
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0; color: #666;">Credits Purchased:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0; text-align: right; font-weight: 600; color: #333;">${formatCurrency(transaction.amount_cents)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0; color: #666;">New Reserve Balance:</td>
            <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0; text-align: right; font-weight: 600; color: #28a745;">${formatCurrency(transaction.balance_after)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 0; color: #666;">Transaction ID:</td>
            <td style="padding: 10px 0; text-align: right; font-size: 14px; color: #999;">${transaction.id.slice(0, 8).toUpperCase()}</td>
          </tr>
        </table>
      </div>
      
      <!-- QR Code Section -->
      ${qrCode ? `
      <div style="text-align: center; margin-bottom: 30px;">
        <h3 style="color: #3E5B3D; margin-bottom: 15px;">Your Reserve QR Code</h3>
        <p style="color: #666; font-size: 14px; margin-bottom: 20px;">Show this code at checkout for quick access to your Reserve balance</p>
        <img src="${qrCode}" alt="Reserve QR Code" style="max-width: 200px; border: 2px solid #3E5B3D; border-radius: 12px; padding: 10px; background: white;">
      </div>
      ` : ''}
      
      <!-- Benefits -->
      <div style="background: #f0f8f0; border-left: 4px solid #3E5B3D; padding: 20px; margin-bottom: 30px;">
        <h4 style="color: #3E5B3D; margin: 0 0 10px 0;">Your Reserve Benefits:</h4>
        <ul style="margin: 0; padding-left: 20px; color: #333;">
          <li style="margin-bottom: 8px;">Use credits at any Be Well location</li>
          <li style="margin-bottom: 8px;">No expiration date on your balance</li>
          <li style="margin-bottom: 8px;">Track your balance anytime online</li>
          <li style="margin-bottom: 8px;">Exclusive member pricing on select services</li>
        </ul>
      </div>
      
      <!-- CTA Button -->
      <div style="text-align: center; margin-bottom: 30px;">
        <a href="https://bewelllifestylecenters.com/my-reserve" style="display: inline-block; background: #FFD700; color: #3E5B3D; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">View My Reserve Balance</a>
      </div>
      
      <!-- Contact Info -->
      <div style="text-align: center; color: #666; font-size: 14px;">
        <p style="margin-bottom: 5px;">Questions? Contact us at:</p>
        <p style="margin: 0;">
          <a href="tel:2482372987" style="color: #3E5B3D; text-decoration: none;">📞 (248) 237-2987</a> | 
          <a href="mailto:support@bewelllifestylecenters.com" style="color: #3E5B3D; text-decoration: none;">✉️ support@bewelllifestylecenters.com</a>
        </p>
      </div>
    </div>
    
    <!-- Footer -->
    <div style="background: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e0e0e0;">
      <p style="color: #999; font-size: 12px; margin: 0 0 10px 0;">
        © 2024 Be Well LifeStyle Centers. All rights reserved.
      </p>
      <p style="color: #999; font-size: 12px; margin: 0;">
        Birmingham • Berkley • UW Medicine
      </p>
    </div>
  </div>
</body>
</html>
  `;

  const mailOptions = {
    from: `Be Well LifeStyle Centers <${process.env.EMAIL_USER || 'noreply@bewelllifestylecenters.com'}>`,
    to: patient.email,
    subject: 'Thank You for Your Be Well Reserve™ Purchase',
    html: emailHtml,
    attachments: qrCode ? [
      {
        filename: 'reserve-qr-code.png',
        content: qrCode.split('base64,')[1],
        encoding: 'base64',
        cid: 'qrcode'
      }
    ] : []
  };

  return transporter.sendMail(mailOptions);
}

// Send SMS notification
async function sendSMSNotification(patient, transaction) {
  if (!process.env.EIGHT_BY_EIGHT_API_KEY || !patient.phone) {
    console.log('SMS notification skipped - no API key or phone number');
    return;
  }

  const message = `Be Well Reserve™: Thank you ${patient.first_name}! Your ${formatCurrency(transaction.amount_cents)} credit purchase was successful. New balance: ${formatCurrency(transaction.balance_after)}. View your Reserve anytime at bewelllifestylecenters.com/my-reserve`;

  try {
    const response = await fetch('https://sms.8x8.com/api/v1/subaccounts/bewell1/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.EIGHT_BY_EIGHT_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.EIGHT_BY_EIGHT_SENDER_NUMBER,
        to: patient.phone.replace(/\D/g, ''),
        text: message
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('SMS API error:', error);
    } else {
      console.log('SMS sent successfully');
    }
  } catch (error) {
    console.error('SMS sending error:', error);
  }
}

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
    const { patient_id, transaction_id } = JSON.parse(event.body);

    if (!patient_id || !transaction_id) {
      throw new Error('Missing required parameters');
    }

    // Get patient information
    const { data: patient, error: patientError } = await supabase
      .from('master_patients')
      .select('id, first_name, last_name, email, phone')
      .eq('id', patient_id)
      .single();

    if (patientError || !patient) {
      throw new Error('Patient not found');
    }

    // Get wallet summary for balance information
    const { data: walletSummary, error: walletError } = await supabase
      .from('patient_wallet_summary')
      .select('*')
      .eq('patient_id', patient_id)
      .single();

    // If no wallet summary, try to calculate from transaction
    let walletData;
    if (walletSummary) {
      walletData = walletSummary;
    } else {
      // Fallback - just use transaction amount
      walletData = {
        promo_cents: 0,
        purchased_cents: 0,
        gift_card_shadow_cents: 0
      };
    }

    const { data: transaction, error: txError } = await supabase
      .from('wallet_transactions')
      .select('*')
      .eq('id', transaction_id)
      .single();

    if (txError || !transaction) {
      throw new Error('Transaction not found');
    }

    // Calculate total balance
    const totalBalance = (walletData.promo_cents || 0) + 
                        (walletData.purchased_cents || 0) + 
                        (walletData.gift_card_shadow_cents || 0);

    // Generate QR code
    const qrCode = await generateReserveQRCode(patient_id, patient.first_name, totalBalance);

    // Prepare transaction data
    const transactionData = {
      id: transaction.id,
      amount_cents: transaction.amount_cents,
      balance_after: totalBalance
    };

    // Send notifications
    const notifications = [];

    // Email notification
    if (patient.email) {
      try {
        await sendEmailNotification(patient, transactionData, qrCode);
        notifications.push({ type: 'email', status: 'sent', to: patient.email });
      } catch (error) {
        console.error('Email error:', error);
        notifications.push({ type: 'email', status: 'failed', error: error.message });
      }
    }

    // SMS notification
    if (patient.phone) {
      try {
        await sendSMSNotification(patient, transactionData);
        notifications.push({ type: 'sms', status: 'sent', to: patient.phone });
      } catch (error) {
        console.error('SMS error:', error);
        notifications.push({ type: 'sms', status: 'failed', error: error.message });
      }
    }

    // Log the notification
    await supabase
      .from('activity_logs')
      .insert({
        activity_type: 'reserve_thank_you_sent',
        activity_description: `Thank you notification sent for ${patient.first_name} ${patient.last_name}`,
        metadata: {
          patient_id,
          transaction_id,
          notifications,
          balance_cents: totalBalance
        }
      });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        notifications,
        message: 'Thank you notifications sent successfully'
      })
    };

  } catch (error) {
    console.error('Send thank you error:', error);
    
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: error.message || 'Failed to send notifications'
      })
    };
  }
};