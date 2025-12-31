// tt-resend-gift-card-email.js - Resend existing gift card email to patient
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { patient_id } = JSON.parse(event.body || '{}');
    
    if (!patient_id) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing patient_id' }) };
    }

    // Get patient's latest TT completion gift card
    const { data: giftCardLink, error: linkError } = await supabase
      .from('patient_gift_cards')
      .select('gift_card_id, issued_at')
      .eq('patient_id', patient_id)
      .eq('source', 'tt_completion')
      .order('issued_at', { ascending: false })
      .limit(1)
      .single();

    if (linkError || !giftCardLink) {
      return { statusCode: 404, body: JSON.stringify({ error: 'No completion gift card found for patient' }) };
    }

    // Get the gift card details
    const { data: giftCard, error: gcError } = await supabase
      .from('gift_cards')
      .select('*')
      .eq('id', giftCardLink.gift_card_id)
      .single();

    if (gcError || !giftCard) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Gift card not found' }) };
    }

    // Get patient details
    const { data: patient, error: patientError } = await supabase
      .from('patients')
      .select('email, first_name, last_name')
      .eq('id', patient_id)
      .single();

    if (patientError || !patient) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Patient not found' }) };
    }

    // Get the QR code
    const { data: qrCode, error: qrError } = await supabase
      .from('qr_codes')
      .select('qr_image')
      .eq('owner_id', patient_id)
      .eq('qr_type', 'gift_card_tt_completion')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    // Send the email
    const emailResponse = await fetch(`${process.env.URL || 'https://bewelllifestylecenters.com'}/.netlify/functions/tt-send-completion-reward-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patient_email: patient.email,
        patient_name: `${patient.first_name} ${patient.last_name}`,
        gift_card: {
          card_number: giftCard.card_number,
          pin: giftCard.pin,
          balance: giftCard.balance
        },
        qr_code: qrCode?.qr_image || null
      })
    });
    
    const emailResult = await emailResponse.json();
    
    // Log the resend action
    await supabase.from('tt_audit_log').insert({
      patient_id: patient_id,
      action: 'gift_card_email_resent',
      details: {
        gift_card_id: giftCard.id,
        card_number: giftCard.card_number,
        email_sent_to: patient.email,
        result: emailResult.ok ? 'success' : 'failed'
      },
      performed_by: 'staff_manual'
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ok: true,
        message: `Gift card email resent to ${patient.email}`,
        gift_card: {
          card_number: giftCard.card_number,
          balance: giftCard.balance,
          original_issue_date: giftCardLink.issued_at
        }
      })
    };

  } catch (error) {
    console.error('Resend gift card error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to resend gift card email' })
    };
  }
};