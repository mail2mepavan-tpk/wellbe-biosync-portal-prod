/**
 * Total Transformation Create Week Link
 * Generates magic links for weekly check-in forms
 */

const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
const LINK_SECRET = process.env.TT_LINK_SECRET || 'tt-bewelllifestyle-2025'; // Fallback for testing

function b64url(buf) { 
    return buf.toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); 
}

function sign(payload) {
    const data = b64url(Buffer.from(JSON.stringify(payload)));
    const h = crypto.createHmac('sha256', LINK_SECRET).update(data).digest();
    return `${data}.${b64url(h)}`;
}

exports.handler = async (event) => {
    try {
        if (event.httpMethod !== 'POST') {
            return { statusCode: 405, body: 'Method Not Allowed' };
        }

        const { patient_id, week_number, form_type = 'week', send_via = 'copy' } = JSON.parse(event.body || '{}');
        
        if (!patient_id || !week_number) {
            return { statusCode: 400, body: 'Missing patient_id or week_number' };
        }

        const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
        
        // Ensure patient exists and get their info
        const { data: patient, error } = await supabase
            .from('master_patients')
            .select('id, email, first_name, last_name, phone, tt_enrollment_status')
            .eq('id', patient_id)
            .single();
            
        if (error || !patient) {
            return { statusCode: 404, body: 'Patient not found' };
        }

        // Check if patient is enrolled in TT
        if (!patient.tt_enrollment_status) {
            return { statusCode: 400, body: 'Patient not enrolled in Total Transformation' };
        }

        // Create token with 7-day expiration
        const exp = Math.floor(Date.now()/1000) + 60*60*24*7; // 7 days
        const link_id = crypto.randomUUID();
        const token = sign({ 
            v: 1, 
            sub: patient_id, 
            wk: Number(week_number), 
            typ: form_type, 
            exp,
            lid: link_id 
        });

        const link = `https://bewelllifestylecenters.com/tt/week.html?token=${encodeURIComponent(token)}`;

        // Log the form send
        const { error: logError } = await supabase
            .from('tt_forms_sent')
            .insert({
                patient_id,
                form_type,
                week_number: Number(week_number),
                link_id,
                sent_via: send_via,
                sent_to: send_via === 'email' ? patient.email : send_via === 'sms' ? patient.phone : null
            });

        if (logError) {
            console.error('Error logging form send:', logError);
        }

        // Return the link and patient info for email/SMS
        return {
            statusCode: 200,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                link,
                patient: {
                    name: `${patient.first_name} ${patient.last_name}`,
                    email: patient.email,
                    phone: patient.phone
                },
                week_number,
                form_type
            })
        };
        
    } catch (e) {
        console.error('Error creating week link:', e);
        return { 
            statusCode: 500, 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: e.message }) 
        };
    }
};