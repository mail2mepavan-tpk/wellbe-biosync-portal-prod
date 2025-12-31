/**
 * Total Transformation Submit Week
 * Handles weekly check-in form submissions
 */

const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY);
const LINK_SECRET = process.env.TT_LINK_SECRET || 'tt-bewelllifestyle-2025';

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
        if (event.httpMethod !== 'POST') {
            return { statusCode: 405, body: 'Method Not Allowed' };
        }

        const { token, answers } = JSON.parse(event.body || '{}');
        if (!token || !answers) {
            return { statusCode: 400, body: 'Missing token or answers' };
        }

        const { sub: patient_id, wk: week_number, lid: link_id } = parse(token);
        const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

        // Add metadata to answers
        const fullAnswers = {
            ...answers,
            _metadata: {
                submitted_via: 'magic_link',
                link_id,
                user_agent: event.headers['user-agent'],
                ip: event.headers['x-forwarded-for'] || event.headers['client-ip'],
                timestamp: new Date().toISOString()
            }
        };

        // Upsert check-in (allows resubmission/updates)
        const { data, error } = await supabase
            .from('tt_checkins')
            .upsert({ 
                patient_id, 
                week_number, 
                answers_json: fullAnswers 
            }, { 
                onConflict: 'patient_id,week_number' 
            })
            .select()
            .single();
            
        if (error) throw error;

        // Update form submitted timestamp
        if (link_id) {
            await supabase
                .from('tt_forms_sent')
                .update({ submitted_at: new Date().toISOString() })
                .eq('link_id', link_id);
        }

        // Update patient's current week if this advances their progress
        const { data: patient } = await supabase
            .from('master_patients')
            .select('tt_current_week')
            .eq('id', patient_id)
            .single();

        if (patient && (!patient.tt_current_week || patient.tt_current_week < week_number)) {
            await supabase
                .from('master_patients')
                .update({ 
                    tt_current_week: week_number,
                    updated_at: new Date().toISOString()
                })
                .eq('id', patient_id);
        }

        // Log activity
        await supabase
            .from('tt_audit_log')
            .insert({
                patient_id,
                action: 'week_checkin_submitted',
                details: {
                    week_number,
                    check_in_id: data.id,
                    via: 'magic_link'
                },
                performed_by: 'patient'
            });

        return { 
            statusCode: 200, 
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            }, 
            body: JSON.stringify({ 
                ok: true, 
                id: data.id,
                week_number,
                message: `Week ${week_number} check-in submitted successfully!`
            }) 
        };
        
    } catch (e) {
        console.error('Submit error:', e);
        return { 
            statusCode: 400, 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: e.message }) 
        };
    }
};