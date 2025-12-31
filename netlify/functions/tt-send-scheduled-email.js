/**
 * Send TT scheduled emails (warmup and follow-up) - called by scheduler
 * Reuses existing email infrastructure
 */
const nodemailer = require('nodemailer');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { patient_email, patient_name, week_number, followup_url, is_warmup } = JSON.parse(event.body || '{}');
    
    if (!patient_email || !week_number) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing required fields' }) };
    }

    // Check if email is configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log('Email credentials not configured');
      return { statusCode: 200, body: JSON.stringify({ ok: true, skipped: true, reason: 'Email not configured' }) };
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    let subject, htmlBody, textBody;

    if (is_warmup) {
      // Warmup email (T-2 days)
      subject = `Be Well - Your Week ${week_number} check-in is coming up`;
      htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #6B46C1;">Your Total Transformation Journey Continues</h2>
          <p>Hi ${patient_name || 'there'},</p>
          <p>Hope you're doing well! Just a friendly reminder that your <strong>Week ${week_number}</strong> check-in is coming up in 2 days.</p>
          <p>You'll receive an email with your secure follow-up link when it's time to share your progress.</p>
          <p>Keep up the great work on your transformation journey!</p>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
          <p style="font-size: 12px; color: #666;">
            Be Well LifeStyle Centers<br>
            Questions? Reply to this email or contact your wellness coach.
          </p>
        </div>
      `;
      textBody = `Hi ${patient_name || 'there'},\n\nYour Week ${week_number} check-in is coming up in 2 days. You'll receive your follow-up link soon.\n\nBe Well LifeStyle Centers`;
    } else {
      // Follow-up email (day of)
      subject = `Be Well - Week ${week_number} Check-in Ready`;
      htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #6B46C1;">Time for Your Week ${week_number} Check-in</h2>
          <p>Hi ${patient_name || 'there'},</p>
          <p>It's time to share your progress for Week ${week_number} of your Total Transformation journey!</p>
          <p>Please take a few minutes to complete your weekly check-in. Your feedback helps us optimize your plan for next week.</p>
          <div style="margin: 30px 0; padding: 20px; background: #f5f7fa; border-radius: 8px; text-align: center;">
            <p style="margin: 0 0 15px 0;"><strong>Click below to start:</strong></p>
            <a href="${followup_url}" style="display: inline-block; padding: 12px 30px; background: #6B46C1; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">Complete Week ${week_number} Check-in</a>
            <p style="margin: 15px 0 0 0; font-size: 12px; color: #666;">
              This secure link expires in 72 hours and can only be used once.
            </p>
          </div>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
          <p style="font-size: 12px; color: #666;">
            Be Well LifeStyle Centers<br>
            Questions? Reply to this email or contact your wellness coach.
          </p>
        </div>
      `;
      textBody = `Hi ${patient_name || 'there'},\n\nIt's time for your Week ${week_number} check-in!\n\nComplete your check-in here: ${followup_url}\n\nThis link expires in 72 hours.\n\nBe Well LifeStyle Centers`;
    }

    // Send email
    const info = await transporter.sendMail({
      from: `"Be Well Total Transformation" <${process.env.EMAIL_USER}>`,
      to: patient_email,
      subject: subject,
      text: textBody,
      html: htmlBody
    });

    console.log('Scheduled email sent:', info.messageId, is_warmup ? 'warmup' : 'followup');

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ok: true,
        message_id: info.messageId,
        type: is_warmup ? 'warmup' : 'followup'
      })
    };

  } catch (error) {
    console.error('Email send error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to send email' })
    };
  }
};