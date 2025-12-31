// Tracks deleted check-ins to prevent resurrection from other devices
const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Content-Type': 'application/json'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    try {
        if (event.httpMethod === 'POST') {
            const { checkinId, deletedBy } = JSON.parse(event.body);
            
            // Record the deletion
            const deletionRecord = {
                checkin_id: checkinId,
                deleted_at: new Date().toISOString(),
                deleted_by: deletedBy || 'unknown'
            };

            const response = await fetch(`${SUPABASE_URL}/rest/v1/deleted_checkins`, {
                method: 'POST',
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify(deletionRecord)
            });

            if (!response.ok) {
                // If table doesn't exist, create it
                if (response.status === 404) {
                    return {
                        statusCode: 200,
                        headers,
                        body: JSON.stringify({ 
                            success: false, 
                            message: 'Deleted checkins table not yet created',
                            needsSetup: true
                        })
                    };
                }
                throw new Error(`Database error: ${response.status}`);
            }

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ 
                    success: true, 
                    message: 'Deletion recorded'
                })
            };
        }
        
        if (event.httpMethod === 'GET') {
            // Get all deleted check-in IDs
            const response = await fetch(
                `${SUPABASE_URL}/rest/v1/deleted_checkins?select=checkin_id`,
                {
                    headers: {
                        'apikey': SUPABASE_ANON_KEY,
                        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
                    }
                }
            );

            if (!response.ok) {
                if (response.status === 404) {
                    return {
                        statusCode: 200,
                        headers,
                        body: JSON.stringify({ 
                            success: true, 
                            deletedIds: []
                        })
                    };
                }
                throw new Error(`Database error: ${response.status}`);
            }

            const deletions = await response.json();
            const deletedIds = deletions.map(d => d.checkin_id);
            
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ 
                    success: true, 
                    deletedIds: deletedIds 
                })
            };
        }
        
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
        
    } catch (error) {
        console.error('Handler error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false, 
                error: error.message 
            })
        };
    }
};