// Sync blocked patient IDs across all devices
const SHARED_BLOCKED_LIST_KEY = 'bewellBlockedPatients';

exports.handler = async (event) => {
    const headers = {
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    try {
        // Simple in-memory storage (will reset when function cold starts)
        // In production, this should use a database or persistent storage
        global.blockedList = global.blockedList || [];

        if (event.httpMethod === 'GET') {
            // Return current blocked list
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ 
                    success: true, 
                    blockedIds: global.blockedList 
                })
            };
        }

        if (event.httpMethod === 'POST') {
            const { action, ids } = JSON.parse(event.body);
            
            if (action === 'add' && ids) {
                // Add IDs to blocked list
                const newIds = Array.isArray(ids) ? ids : [ids];
                global.blockedList = [...new Set([...global.blockedList, ...newIds])];
                
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({ 
                        success: true, 
                        blockedIds: global.blockedList,
                        added: newIds.length
                    })
                };
            }
            
            if (action === 'clear') {
                // Clear blocked list
                global.blockedList = [];
                
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({ 
                        success: true, 
                        blockedIds: [] 
                    })
                };
            }
            
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid action' })
            };
        }

        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };

    } catch (error) {
        console.error('Sync error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Sync failed', 
                details: error.message 
            })
        };
    }
};