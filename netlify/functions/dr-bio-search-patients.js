/**
 * Dr. Bio Search Patients
 * Server-side patient search for Dr. Bio save dialog
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

exports.handler = async (event, context) => {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: ''
        };
    }
    
    // Only accept POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Handle base64 encoded body from Netlify
        const body = event.isBase64Encoded 
            ? Buffer.from(event.body, 'base64').toString('utf-8')
            : event.body;
            
        const { query } = JSON.parse(body);

        if (!query || query.length < 2) {
            return {
                statusCode: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
                body: JSON.stringify({ patients: [] })
            };
        }

        // Search by name, email, or phone
        let searchQuery = supabase
            .from('master_patients')
            .select('id, patient_id, first_name, last_name, email, phone');

        // Check if query looks like an email
        if (query.includes('@')) {
            searchQuery = searchQuery.eq('email', query.toLowerCase());
        } 
        // Check if query is all numbers (phone)
        else if (query.match(/^[\d\s\(\)\-]+$/)) {
            const cleanPhone = query.replace(/\D/g, '');
            searchQuery = searchQuery.eq('phone', cleanPhone);
        } 
        // Otherwise search by name
        else {
            // Split query into words for first/last name search
            const nameParts = query.trim().split(/\s+/);
            if (nameParts.length === 1) {
                // Single word - search both first and last name
                searchQuery = searchQuery.or(`first_name.ilike.%${nameParts[0]}%,last_name.ilike.%${nameParts[0]}%`);
            } else {
                // Multiple words - assume first word is first name, rest is last name
                const firstName = nameParts[0];
                const lastName = nameParts.slice(1).join(' ');
                searchQuery = searchQuery
                    .ilike('first_name', `${firstName}%`)
                    .ilike('last_name', `${lastName}%`);
            }
        }

        const { data: patients, error } = await searchQuery.limit(10);

        if (error) {
            console.error('Search error:', error);
            return {
                statusCode: 500,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
                body: JSON.stringify({ 
                    error: 'Search failed', 
                    details: error.message 
                })
            };
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                patients: patients || []
            })
        };

    } catch (error) {
        console.error('Handler error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                error: 'Internal server error', 
                message: error.message 
            })
        };
    }
};