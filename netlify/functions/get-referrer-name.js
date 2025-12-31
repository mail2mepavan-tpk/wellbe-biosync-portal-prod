/**
 * Get Referrer Name by Signature Circle ID
 * Returns the first name of the member for referral display
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    // Only allow GET
    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const referralCode = event.queryStringParameters?.code;
        
        if (!referralCode) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Referral code is required' })
            };
        }

        // Look up the member by their signature circle ID
        const { data: member, error } = await supabase
            .from('master_patients')
            .select('first_name, signature_circle_status')
            .eq('signature_circle_id', referralCode)
            .eq('signature_circle_status', 'active')
            .single();

        if (error || !member) {
            console.log('Referrer not found for code:', referralCode);
            return {
                statusCode: 200,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    found: false,
                    name: null
                })
            };
        }
        
        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                found: true,
                name: member.first_name || 'a member'
            })
        };
        
    } catch (error) {
        console.error('Lookup error:', error);
        return {
            statusCode: 500,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                error: 'Failed to look up referrer',
                details: error.message
            })
        };
    }
};