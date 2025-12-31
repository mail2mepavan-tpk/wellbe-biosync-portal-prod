// Supabase helper for SMS logging
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Log SMS message to Supabase
 * @param {Object} messageData - Message details
 * @param {string} messageData.patient_id - Patient ID
 * @param {string} messageData.phone_number - Phone number (to/from)
 * @param {string} messageData.message - Message content
 * @param {string} messageData.direction - 'incoming' or 'outgoing'
 * @param {Object} messageData.metadata - Additional metadata (optional)
 * @returns {Promise<Object>} Supabase response
 */
async function logSMS(messageData) {
    try {
        const { data, error } = await supabase
            .from('sms_messages')
            .insert({
                patient_id: messageData.patient_id,
                phone_number: messageData.phone_number,
                message: messageData.message,
                direction: messageData.direction,
                timestamp: new Date().toISOString(),
                metadata: messageData.metadata || {}
            })
            .select()
            .single();

        if (error) {
            console.error('Error logging SMS:', error);
            throw error;
        }

        return data;
    } catch (error) {
        console.error('Failed to log SMS:', error);
        throw error;
    }
}

/**
 * Get SMS thread for a patient
 * @param {string} patientId - Patient ID
 * @param {number} limit - Number of messages to retrieve
 * @returns {Promise<Array>} Array of messages
 */
async function getSMSThread(patientId, limit = 50) {
    try {
        const { data, error } = await supabase
            .from('sms_messages')
            .select('*')
            .eq('patient_id', patientId)
            .order('timestamp', { ascending: false })
            .limit(limit);

        if (error) {
            console.error('Error fetching SMS thread:', error);
            throw error;
        }

        return data || [];
    } catch (error) {
        console.error('Failed to fetch SMS thread:', error);
        throw error;
    }
}

/**
 * Get all SMS conversations (latest message per patient)
 * @param {number} limit - Number of conversations to retrieve
 * @returns {Promise<Array>} Array of conversations
 */
async function getAllConversations(limit = 50) {
    try {
        // Get distinct patients with their latest message
        const { data, error } = await supabase
            .from('sms_messages')
            .select('patient_id, phone_number, message, direction, timestamp')
            .order('timestamp', { ascending: false });

        if (error) {
            console.error('Error fetching conversations:', error);
            throw error;
        }

        // Group by patient_id and get the latest message
        const conversationsMap = new Map();
        data.forEach(msg => {
            if (!conversationsMap.has(msg.patient_id)) {
                conversationsMap.set(msg.patient_id, msg);
            }
        });

        return Array.from(conversationsMap.values()).slice(0, limit);
    } catch (error) {
        console.error('Failed to fetch conversations:', error);
        throw error;
    }
}

/**
 * Search messages by phone number or content
 * @param {string} query - Search query
 * @returns {Promise<Array>} Array of matching messages
 */
async function searchMessages(query) {
    try {
        const { data, error } = await supabase
            .from('sms_messages')
            .select('*')
            .or(`phone_number.ilike.%${query}%,message.ilike.%${query}%`)
            .order('timestamp', { ascending: false })
            .limit(100);

        if (error) {
            console.error('Error searching messages:', error);
            throw error;
        }

        return data || [];
    } catch (error) {
        console.error('Failed to search messages:', error);
        throw error;
    }
}

module.exports = {
    supabase,
    logSMS,
    getSMSThread,
    getAllConversations,
    searchMessages
};