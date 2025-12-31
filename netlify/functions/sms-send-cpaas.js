const { createClient } = require('@supabase/supabase-js');
const axios = require('axios');

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

exports.handler = async (event) => {
    // Handle CORS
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

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { to, message, patient_id } = JSON.parse(event.body);

        // Validate required fields
        if (!to || !message || !patient_id) {
            return {
                statusCode: 400,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    success: false,
                    error: 'Missing required fields: to, message, patient_id'
                })
            };
        }

        // Clean phone number for Wavecell API
        let cleanedPhone = to.replace(/\D/g, '');
        if (cleanedPhone.length === 10) {
            cleanedPhone = '1' + cleanedPhone;
        }
        if (!cleanedPhone.startsWith('+')) {
            cleanedPhone = '+' + cleanedPhone;
        }

        // 8x8 CPaaS/Wavecell API configuration
        const apiKey = process.env.EIGHT_BY_EIGHT_API_KEY;
        const senderNumber = process.env.EIGHT_BY_EIGHT_SENDER_NUMBER || '+12487926570';
        
        if (!apiKey) {
            throw new Error('EIGHT_BY_EIGHT_API_KEY environment variable not set');
        }

        let smsResult = null;
        let smsError = null;

        // Send SMS via 8x8 Wavecell/CPaaS API
        try {
            console.log('Sending SMS via 8x8 Wavecell API:', {
                url: 'https://api.wavecell.com/v1/sms/single/send',
                source: senderNumber,
                destination: cleanedPhone,
                text: message
            });

            const smsResponse = await axios.post(
                'https://api.wavecell.com/v1/sms/single/send',
                {
                    source: senderNumber,
                    destination: cleanedPhone,
                    text: message,
                    encoding: 'AUTO'
                },
                {
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'Content-Type': 'application/json'
                    }
                }
            );
            smsResult = smsResponse.data;
            console.log('8x8 Wavecell API Response:', JSON.stringify(smsResult, null, 2));
        } catch (error) {
            console.error('8x8 Wavecell API Error Details:', {
                status: error.response?.status,
                statusText: error.response?.statusText,
                data: error.response?.data,
                message: error.message
            });
            smsError = error.response?.data?.message || error.message;
            // Continue to log even if SMS fails
        }

        // Log message to Supabase
        const { data: loggedMessage, error: logError } = await supabase
            .from('sms_messages')
            .insert({
                patient_id: patient_id,
                phone_number: cleanedPhone,
                message: message,
                direction: 'outgoing',
                timestamp: new Date().toISOString(),
                metadata: {
                    api_response: smsResult,
                    error: smsError,
                    sender_number: senderNumber,
                    status: smsError ? 'failed' : 'sent',
                    api_type: 'wavecell_cpaas'
                }
            })
            .select()
            .single();

        if (logError) {
            console.error('Error logging SMS:', logError);
            throw logError;
        }

        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                message: smsError ? 'Message logged (SMS failed)' : 'SMS sent successfully via Wavecell',
                data: {
                    message_id: loggedMessage.id,
                    to: cleanedPhone,
                    timestamp: loggedMessage.timestamp,
                    status: smsError ? 'failed' : 'sent',
                    error: smsError,
                    api_response: smsResult,
                    api_type: 'wavecell_cpaas'
                }
            })
        };

    } catch (error) {
        console.error('Handler error:', error);
        
        return {
            statusCode: 500,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: false,
                error: error.message || 'Failed to process SMS request'
            })
        };
    }
};