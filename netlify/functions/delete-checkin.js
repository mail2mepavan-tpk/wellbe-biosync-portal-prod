// Supabase configuration
const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTY1MjM4NiwiZXhwIjoyMDY3MjI4Mzg2fQ.PtFPvB3v19YjxBDmGn5DUQeKlZbA_v1Bs-j8p0MMQEI';

exports.handler = async (event) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { id, ids } = JSON.parse(event.body);
        
        if (!id && !ids) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing id or ids parameter' })
            };
        }

        // Use Supabase REST API directly
        const idsToDelete = ids || [id];
        const deleteUrl = `${SUPABASE_URL}/rest/v1/patient_checkins?id=in.(${idsToDelete.join(',')})`;
        
        const response = await fetch(deleteUrl, {
            method: 'DELETE',
            headers: {
                'apikey': SUPABASE_SERVICE_KEY,
                'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=minimal'
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Supabase delete error:', response.status, errorText);
            throw new Error(`Delete failed: ${response.status} ${errorText}`);
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true, 
                deleted: idsToDelete.length 
            })
        };

    } catch (error) {
        console.error('Delete error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to delete check-in', 
                details: error.message 
            })
        };
    }
};