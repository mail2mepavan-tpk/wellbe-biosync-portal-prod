/**
 * Total Transformation Validate Week Token
 * Validates magic link tokens and returns prefilled data
 */

const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
const LINK_SECRET = process.env.TT_LINK_SECRET || 'tt-bewelllifestyle-2025'; // Fallback for testing

function parse(token) {
    try {
        const [data, sig] = token.split('.');
        if (!data || !sig) throw new Error('Invalid token format');
        
        const calc = crypto.createHmac('sha256', LINK_SECRET).update(data).digest();
        const expectedSig = calc.toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
        
        if (sig !== expectedSig) throw new Error('Invalid signature');
        
        const payload = JSON.parse(Buffer.from(data.replace(/-/g,'+').replace(/_/g,'/'),'base64').toString());
        
        if (payload.exp && payload.exp < Math.floor(Date.now()/1000)) {
            throw new Error('Token expired');
        }
        
        return payload;
    } catch (e) {
        throw new Error('Invalid token: ' + e.message);
    }
}

exports.handler = async (event) => {
    try {
        const token = (event.queryStringParameters && event.queryStringParameters.token) || '';
        if (!token) {
            return { statusCode: 400, body: 'Missing token' };
        }

        const { sub: patient_id, wk: week_number, lid: link_id } = parse(token);
        const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

        // Update form opened timestamp
        if (link_id) {
            await supabase
                .from('tt_forms_sent')
                .update({ opened_at: new Date().toISOString() })
                .eq('link_id', link_id);
        }

        // Get patient info
        const { data: patient, error: patientError } = await supabase
            .from('master_patients')
            .select('id, first_name, last_name, email, phone, preferred_location, patient_id, tt_current_week')
            .eq('id', patient_id)
            .single();

        if (patientError || !patient) {
            return { statusCode: 404, body: 'Patient not found' };
        }

        // Get baseline from most recent intake
        const { data: intake } = await supabase
            .from('tt_intakes')
            .select('form_data')
            .eq('patient_id', patient_id)
            .eq('is_current_version', true)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

        // Get previous week's check-in if exists (to carry forward)
        let previousCheckin = null;
        if (week_number > 1) {
            const { data: prior } = await supabase
                .from('tt_checkins')
                .select('answers_json')
                .eq('patient_id', patient_id)
                .eq('week_number', week_number - 1)
                .single();
            
            previousCheckin = prior?.answers_json;
        }

        // Get current week's check-in if already submitted
        const { data: currentCheckin } = await supabase
            .from('tt_checkins')
            .select('answers_json, submitted_at')
            .eq('patient_id', patient_id)
            .eq('week_number', week_number)
            .single();

        // Get week plan if exists
        const { data: weekPlan } = await supabase
            .from('tt_weekly_plans')
            .select('plan_html, practitioner_notes')
            .eq('patient_id', patient_id)
            .eq('week_number', week_number)
            .single();

        const prefill = {
            patient: {
                ...patient,
                full_name: `${patient.first_name} ${patient.last_name}`
            },
            week_number,
            intake: intake?.form_data || {},
            previous_checkin: previousCheckin,
            current_checkin: currentCheckin?.answers_json,
            already_submitted: !!currentCheckin,
            submitted_at: currentCheckin?.submitted_at,
            week_plan_highlights: weekPlan ? {
                has_plan: true,
                practitioner_notes: weekPlan.practitioner_notes
            } : null
        };

        return { 
            statusCode: 200, 
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            }, 
            body: JSON.stringify({ prefill }) 
        };
        
    } catch (e) {
        console.error('Token validation error:', e);
        return { 
            statusCode: 400, 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: e.message }) 
        };
    }
};