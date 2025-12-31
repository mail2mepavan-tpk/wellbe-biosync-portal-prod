const { createClient } = require('@supabase/supabase-js');
const nodemailer = require('nodemailer');

const ORIGIN = process.env.URL || 'https://bewelllifestylecenters.com';
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * Reuse our scheduled email function
 */
async function sendFollowupEmail(patient, weekNumber, followupUrl) {
  const endpoint = `${ORIGIN}/.netlify/functions/tt-send-scheduled-email`;
  const res = await fetch(endpoint, { 
    method: 'POST', 
    headers: {'Content-Type':'application/json'}, 
    body: JSON.stringify({
      patient_email: patient.email,
      patient_name: `${patient.first_name} ${patient.last_name}`,
      week_number: weekNumber,
      followup_url: followupUrl,
      is_warmup: false
    })
  });
  if (!res.ok) throw new Error(`Email send failed: ${res.status}`);
  return res.json();
}

/**
 * Send warmup email 2 days before
 */
async function sendWarmupEmail(patient, weekNumber) {
  const endpoint = `${ORIGIN}/.netlify/functions/tt-send-scheduled-email`;
  const res = await fetch(endpoint, { 
    method: 'POST', 
    headers: {'Content-Type':'application/json'}, 
    body: JSON.stringify({
      patient_email: patient.email,
      patient_name: `${patient.first_name} ${patient.last_name}`,
      week_number: weekNumber,
      is_warmup: true
    })
  });
  if (!res.ok) throw new Error(`Warmup email failed: ${res.status}`);
  return res.json();
}

/**
 * Reuse existing token generation function - tt-generate-followup-token.js
 */
async function createFollowupToken(patient_id, week_number) {
  const endpoint = `${ORIGIN}/.netlify/functions/tt-generate-followup-token`;
  const res = await fetch(endpoint, { 
    method: 'POST', 
    headers: {'Content-Type':'application/json'}, 
    body: JSON.stringify({ 
      patient_id, 
      week_number 
    })
  });
  if (!res.ok) throw new Error(`Token generation failed: ${res.status}`);
  const data = await res.json();
  return data.token;
}

exports.handler = async (event) => {
  // Allow both scheduled runs and manual GET/POST for testing
  const isManualTest = event.httpMethod === 'GET' || event.httpMethod === 'POST';
  
  try {
    // Find active TT patients with their current week and next due date
    const { data: patients, error } = await supabase
      .from('patients')
      .select('id, email, first_name, last_name, tt_enrollment_status, tt_current_week, tt_next_due_date')
      .eq('tt_enrollment_status', 'active')
      .not('tt_current_week', 'is', null);

    if (error) {
      console.error('Failed to fetch patients:', error);
      return { statusCode: 500, body: JSON.stringify({ error: error.message }) };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normalize to start of day
    
    let processed = 0;
    let warmupsSent = 0;
    let followupsSent = 0;

    for (const patient of (patients || [])) {
      try {
        // Skip if no due date or already completed program
        if (!patient.tt_next_due_date || patient.tt_current_week >= 12) continue;

        const dueDate = new Date(patient.tt_next_due_date);
        dueDate.setHours(0, 0, 0, 0); // Normalize to start of day
        
        const diffTime = dueDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const nextWeek = (patient.tt_current_week || 0) + 1;

        // T-2 warmup email
        if (diffDays === 2) {
          await sendWarmupEmail(patient, nextWeek);
          warmupsSent++;
          
          // Log the warmup
          await supabase.from('tt_audit_log').insert({
            patient_id: patient.id,
            action: 'warmup_email_sent',
            details: {
              week: nextWeek,
              due_date: patient.tt_next_due_date
            },
            performed_by: 'scheduler'
          });
        }

        // Day-of: mint token + send follow-up link
        if (diffDays === 0) {
          // Generate secure token
          const token = await createFollowupToken(patient.id, nextWeek);
          const followupUrl = `${ORIGIN}/tt/follow-up.html?token=${encodeURIComponent(token)}`;

          // Send follow-up email
          await sendFollowupEmail(patient, nextWeek, followupUrl);
          followupsSent++;
          
          // Log the follow-up send
          await supabase.from('tt_audit_log').insert({
            patient_id: patient.id,
            action: 'followup_email_sent',
            details: {
              week: nextWeek,
              token_generated: true,
              url: followupUrl
            },
            performed_by: 'scheduler'
          });
        }
        
        processed++;
      } catch (patientError) {
        console.error(`Error processing patient ${patient.id}:`, patientError);
        // Continue with next patient
      }
    }

    // Log scheduler run
    await supabase.from('tt_audit_log').insert({
      action: 'scheduler_run',
      details: {
        patients_checked: (patients || []).length,
        patients_processed: processed,
        warmups_sent: warmupsSent,
        followups_sent: followupsSent
      },
      performed_by: 'scheduler'
    });

    return { 
      statusCode: 200, 
      body: JSON.stringify({ 
        ok: true, 
        checked: (patients || []).length,
        processed,
        warmups_sent: warmupsSent,
        followups_sent: followupsSent
      }) 
    };
    
  } catch (error) {
    console.error('Scheduler error:', error);
    return { 
      statusCode: 500, 
      body: JSON.stringify({ error: error.message }) 
    };
  }
};