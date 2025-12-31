// tt-generate-completion-reward.js - Generate $50 gift card for TT program completion
const { createClient } = require('@supabase/supabase-js');
const QRCode = require('qrcode');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { patient_id, week_number, email } = JSON.parse(event.body || '{}');
    
    // Validate inputs
    if (!patient_id || week_number !== 12) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid request' }) };
    }

    // Check if reward already issued
    const { data: existing } = await supabase
      .from('patient_gift_cards')
      .select('gift_card_id')
      .eq('patient_id', patient_id)
      .eq('source', 'tt_completion')
      .single();

    if (existing) {
      // Log duplicate attempt
      await supabase.from('tt_audit_log').insert({
        patient_id: patient_id,
        action: 'gift_card_generation_skipped',
        details: {
          reason: 'already_issued',
          existing_gift_card_id: existing.gift_card_id,
          source: 'tt_week12_exit'
        },
        performed_by: 'system'
      });
      
      return { statusCode: 200, body: JSON.stringify({ 
        ok: true, 
        message: 'Reward already issued',
        gift_card_id: existing.gift_card_id 
      }) };
    }

    // Generate gift card using Supabase function
    const { data: giftCard, error: gcError } = await supabase.rpc('create_gift_card', {
      p_initial_balance: 50.00,
      p_purchaser_email: email || 'tt-completion@bewelllifestylecenters.com',
      p_purchaser_name: 'TT Program Completion',
      p_recipient_email: email,
      p_recipient_name: null,
      p_message: 'Congratulations on completing your 12-week Total Transformation journey!'
    });

    if (gcError || !giftCard) {
      console.error('Gift card creation error:', gcError);
      return { statusCode: 500, body: JSON.stringify({ error: 'Failed to create gift card' }) };
    }

    // Link gift card to patient
    const { error: linkError } = await supabase
      .from('patient_gift_cards')
      .insert({
        patient_id: patient_id,
        gift_card_id: giftCard.id,
        source: 'tt_completion',
        issued_at: new Date().toISOString()
      });

    if (linkError) {
      console.error('Link error:', linkError);
    }

    // Generate QR code data
    const qrData = {
      type: 'gift_card',
      card_number: giftCard.card_number,
      pin: giftCard.pin,
      balance: 50.00,
      issued: new Date().toISOString()
    };

    // Create QR code image
    const qrCodeDataURL = await QRCode.toDataURL(JSON.stringify(qrData), {
      width: 400,
      margin: 2,
      color: {
        dark: '#6B46C1', // Be Well purple
        light: '#FFFFFF'
      }
    });

    // Store QR code in database
    const { data: qrRecord, error: qrError } = await supabase
      .from('qr_codes')
      .insert({
        owner_id: patient_id,
        owner_type: 'patient',
        owner_email: email,
        qr_data: JSON.stringify(qrData),
        qr_image: qrCodeDataURL,
        qr_type: 'gift_card_tt_completion'
      })
      .select()
      .single();

    if (qrError) {
      console.error('QR storage error:', qrError);
    }

    // Update patient TT status
    await supabase
      .from('patients')
      .update({
        tt_enrollment_status: 'completed',
        tt_completion_date: new Date().toISOString(),
        tt_completion_reward_issued: true
      })
      .eq('id', patient_id);

    // Get patient details for email
    const { data: patientData } = await supabase
      .from('patients')
      .select('first_name, last_name')
      .eq('id', patient_id)
      .single();

    // Send gift card email to patient
    try {
      const emailResponse = await fetch(`${process.env.URL || 'https://bewelllifestylecenters.com'}/.netlify/functions/tt-send-completion-reward-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_email: email,
          patient_name: patientData ? `${patientData.first_name} ${patientData.last_name}` : '',
          gift_card: {
            card_number: giftCard.card_number,
            pin: giftCard.pin,
            balance: 50.00
          },
          qr_code: qrCodeDataURL
        })
      });
      
      const emailResult = await emailResponse.json();
      console.log('Gift card email sent:', emailResult);
    } catch (emailError) {
      console.error('Failed to send gift card email:', emailError);
      // Don't fail the whole process if email fails
    }

    // Log successful gift card generation
    await supabase.from('tt_audit_log').insert({
      patient_id: patient_id,
      action: 'gift_card_generated',
      details: {
        gift_card_id: giftCard.id,
        card_number: giftCard.card_number,
        amount: 50.00,
        source: 'tt_week12_exit',
        email_sent: email,
        qr_generated: true
      },
      performed_by: 'system'
    });

    // Return success with gift card details
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ok: true,
        gift_card: {
          id: giftCard.id,
          card_number: giftCard.card_number,
          pin: giftCard.pin,
          balance: 50.00,
          qr_code: qrCodeDataURL
        },
        message: 'Congratulations! Your $50 gift card has been generated.'
      })
    };

  } catch (error) {
    console.error('Reward generation error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};