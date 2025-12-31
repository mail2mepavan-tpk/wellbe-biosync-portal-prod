// tt-send-completion-reward-email.js - Send gift card email to patient
const nodemailer = require('nodemailer');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { patient_email, patient_name, gift_card, qr_code } = JSON.parse(event.body || '{}');
    
    if (!patient_email || !gift_card) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing required fields' }) };
    }

    // Create email HTML with embedded QR code
    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #6B46C1; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
    .gift-card { background: white; border: 2px solid #22c55e; padding: 20px; margin: 20px 0; border-radius: 8px; text-align: center; }
    .card-number { font-size: 24px; font-weight: bold; color: #6B46C1; letter-spacing: 2px; }
    .pin { font-size: 20px; color: #666; margin: 10px 0; }
    .qr-code { margin: 20px auto; text-align: center; }
    .balance { font-size: 36px; color: #22c55e; font-weight: bold; }
    .instructions { background: #e5e7eb; padding: 15px; border-radius: 8px; margin: 20px 0; }
    .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 Congratulations!</h1>
      <h2>You've Completed Your Total Transformation Journey</h2>
    </div>
    
    <div class="content">
      <p>Dear ${patient_name || 'Valued Patient'},</p>
      
      <p>Congratulations on successfully completing all 12 weeks of your Total Transformation program! 
      Your dedication and commitment to your health journey is truly inspiring.</p>
      
      <p>As a token of our appreciation for your commitment, we're pleased to present you with a 
      <strong>$50 gift card</strong> to use at Be Well LifeStyle Centers.</p>
      
      <div class="gift-card">
        <h3>Your Gift Card Details</h3>
        <div class="balance">$50.00</div>
        <div class="card-number">${gift_card.card_number}</div>
        <div class="pin">PIN: ${gift_card.pin}</div>
        
        ${qr_code ? `
        <div class="qr-code">
          <p>Show this QR code at checkout:</p>
          <img src="${qr_code}" alt="Gift Card QR Code" style="max-width: 200px;" />
        </div>
        ` : ''}
      </div>
      
      <div class="instructions">
        <h4>How to Use Your Gift Card:</h4>
        <ul>
          <li>Present this email or QR code at any Be Well location</li>
          <li>Can be used for any services or products</li>
          <li>No expiration date</li>
          <li>Balance can be checked at any time</li>
        </ul>
      </div>
      
      <p><strong>What's Next?</strong></p>
      <p>Your transformation doesn't end here! Consider:</p>
      <ul>
        <li>Scheduling a follow-up consultation to maintain your progress</li>
        <li>Joining our maintenance program</li>
        <li>Exploring additional wellness services</li>
      </ul>
      
      <p>Thank you for trusting Be Well LifeStyle Centers with your health journey. 
      We're honored to have been part of your transformation.</p>
      
      <p>With gratitude,<br>
      The Be Well Team</p>
    </div>
    
    <div class="footer">
      <p>Be Well LifeStyle Centers<br>
      <a href="https://bewelllifestylecenters.com">bewelllifestylecenters.com</a><br>
      (248) 792-6570</p>
    </div>
  </div>
</body>
</html>
    `;

    // Send email
    if (!process.env.EMAIL_PASS) {
      console.log('Email not configured, would have sent:', { to: patient_email, subject: 'Gift Card' });
      return { statusCode: 200, body: JSON.stringify({ ok: true, message: 'Email simulated (no credentials)' }) };
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    await transporter.sendMail({
      from: `"Be Well LifeStyle Centers" <${process.env.EMAIL_USER}>`,
      to: patient_email,
      cc: 'staff@bewelllifestylecenters.com',
      subject: '🎉 Congratulations! Your $50 TT Completion Gift Card',
      html: emailHtml,
      attachments: qr_code ? [{
        filename: 'gift-card-qr.png',
        path: qr_code,
        cid: 'qrcode'
      }] : []
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, message: 'Gift card email sent successfully' })
    };

  } catch (error) {
    console.error('Email send error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to send email' })
    };
  }
};