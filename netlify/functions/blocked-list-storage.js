// Persistent storage for blocked patient IDs using Netlify Blobs
const STORAGE_KEY = 'blocked-patient-ids';

// Simple file-based storage for blocked IDs
const fs = require('fs').promises;
const path = require('path');

// Use /tmp directory for Lambda function storage
const STORAGE_FILE = '/tmp/blocked-ids.json';

async function loadBlockedIds() {
    try {
        const data = await fs.readFile(STORAGE_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        // File doesn't exist yet
        return [];
    }
}

async function saveBlockedIds(ids) {
    await fs.writeFile(STORAGE_FILE, JSON.stringify(ids));
}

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
        if (event.httpMethod === 'GET') {
            const blockedIds = await loadBlockedIds();
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ 
                    success: true, 
                    blockedIds: blockedIds 
                })
            };
        }

        if (event.httpMethod === 'POST') {
            const { action, ids } = JSON.parse(event.body);
            let blockedIds = await loadBlockedIds();
            
            if (action === 'add' && ids) {
                const newIds = Array.isArray(ids) ? ids : [ids];
                blockedIds = [...new Set([...blockedIds, ...newIds])];
                await saveBlockedIds(blockedIds);
                
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({ 
                        success: true, 
                        blockedIds: blockedIds,
                        added: newIds.length
                    })
                };
            }
            
            if (action === 'remove' && ids) {
                const removeIds = Array.isArray(ids) ? ids : [ids];
                blockedIds = blockedIds.filter(id => !removeIds.includes(id));
                await saveBlockedIds(blockedIds);
                
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({ 
                        success: true, 
                        blockedIds: blockedIds,
                        removed: removeIds.length
                    })
                };
            }
            
            if (action === 'clear') {
                await saveBlockedIds([]);
                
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
        console.error('Storage error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Storage operation failed', 
                details: error.message 
            })
        };
    }
};