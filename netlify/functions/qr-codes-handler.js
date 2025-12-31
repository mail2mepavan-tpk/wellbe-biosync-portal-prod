const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Helper function to get current user from request
function getCurrentUser(event) {
    // In a real implementation, you'd verify the JWT token
    // For now, we'll use a header or default
    return event.headers['x-user-id'] || 'anonymous';
}

exports.handler = async (event, context) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, X-User-Id',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Content-Type': 'application/json'
    };

    // Handle preflight requests
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        };
    }

    try {
        const method = event.httpMethod;
        const path = event.path.replace('/.netlify/functions/qr-codes-handler', '');
        const body = event.body ? JSON.parse(event.body) : {};
        const currentUser = getCurrentUser(event);

        // GET - List QR codes
        if (method === 'GET') {
            const { owner_type, owner_id, type } = event.queryStringParameters || {};
            
            let query = supabase
                .from('qr_codes')
                .select('*')
                .is('deleted_at', null)
                .order('created_at', { ascending: false });

            if (owner_type) query = query.eq('owner_type', owner_type);
            if (owner_id) query = query.eq('owner_id', owner_id);
            if (type) query = query.eq('type', type);

            const { data, error } = await query;

            if (error) throw error;

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify(data)
            };
        }

        // POST - Create new QR code
        if (method === 'POST') {
            const {
                type,
                owner_type,
                owner_id,
                title,
                name,
                data,
                vcard_text,
                url,
                employee_name,
                image_data
            } = body;

            // Validate required fields
            if (!type || !owner_type || !image_data) {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Missing required fields: type, owner_type, and image_data are required' 
                    })
                };
            }

            const { data: newQR, error } = await supabase
                .from('qr_codes')
                .insert({
                    type,
                    owner_type,
                    owner_id,
                    title,
                    name,
                    data,
                    vcard_text,
                    url,
                    employee_name,
                    image_data,
                    created_by: currentUser
                })
                .select()
                .single();

            if (error) throw error;

            return {
                statusCode: 201,
                headers,
                body: JSON.stringify(newQR)
            };
        }

        // PUT - Update QR code
        if (method === 'PUT') {
            const { id } = event.queryStringParameters || {};
            
            if (!id) {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ error: 'QR code ID is required' })
                };
            }

            const updates = { ...body };
            delete updates.id;
            delete updates.created_at;
            delete updates.created_by;

            const { data: updatedQR, error } = await supabase
                .from('qr_codes')
                .update(updates)
                .eq('id', id)
                .select()
                .single();

            if (error) throw error;

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify(updatedQR)
            };
        }

        // DELETE - Soft delete QR code
        if (method === 'DELETE') {
            const { id } = event.queryStringParameters || {};
            
            if (!id) {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ error: 'QR code ID is required' })
                };
            }

            const { error } = await supabase
                .from('qr_codes')
                .update({ deleted_at: new Date().toISOString() })
                .eq('id', id);

            if (error) throw error;

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ message: 'QR code deleted successfully' })
            };
        }

        // Method not allowed
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };

    } catch (error) {
        console.error('QR codes handler error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: error.message || 'Internal server error',
                details: error.toString()
            })
        };
    }
};