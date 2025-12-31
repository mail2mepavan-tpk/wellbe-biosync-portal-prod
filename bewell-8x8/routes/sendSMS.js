const express = require('express');
const router = express.Router();
const axios = require('axios');
const { logSMS } = require('../helpers/supabase');

/**
 * Send SMS via 8x8 Connect CPaaS API
 * POST /send-sms
 * Body: { to, message, patient_id }
 */
router.post('/send-sms', async (req, res) => {
    try {
        const { to, message, patient_id } = req.body;

        // Validate required fields
        if (!to || !message || !patient_id) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: to, message, patient_id'
            });
        }

        // Clean phone number (remove non-digits, ensure +1 prefix)
        let cleanedPhone = to.replace(/\D/g, '');
        if (cleanedPhone.length === 10) {
            cleanedPhone = '1' + cleanedPhone;
        }
        if (!cleanedPhone.startsWith('+')) {
            cleanedPhone = '+' + cleanedPhone;
        }

        // 8x8 API configuration
        const apiKey = process.env.EIGHT_BY_EIGHT_API_KEY;
        const senderNumber = process.env.EIGHT_BY_EIGHT_SENDER_NUMBER;

        if (!apiKey || !senderNumber) {
            console.error('8x8 credentials not configured');
            return res.status(500).json({
                success: false,
                error: 'SMS service not configured'
            });
        }

        // Send SMS via 8x8 Wavecell API (CPaaS)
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

        // Log the outgoing message to Supabase
        const loggedMessage = await logSMS({
            patient_id: patient_id,
            phone_number: cleanedPhone,
            message: message,
            direction: 'outgoing',
            metadata: {
                api_response: smsResponse.data,
                sender_number: senderNumber
            }
        });

        // Return success response
        res.json({
            success: true,
            message: 'SMS sent successfully',
            data: {
                message_id: loggedMessage.id,
                to: cleanedPhone,
                timestamp: loggedMessage.timestamp
            }
        });

    } catch (error) {
        console.error('Error sending SMS:', error);
        
        // Try to log failed attempt
        try {
            await logSMS({
                patient_id: req.body.patient_id,
                phone_number: req.body.to,
                message: req.body.message,
                direction: 'outgoing',
                metadata: {
                    error: error.message,
                    status: 'failed'
                }
            });
        } catch (logError) {
            console.error('Failed to log error:', logError);
        }

        res.status(500).json({
            success: false,
            error: error.message || 'Failed to send SMS'
        });
    }
});

/**
 * Get SMS thread for a patient
 * GET /sms-thread/:patientId
 */
router.get('/sms-thread/:patientId', async (req, res) => {
    try {
        const { patientId } = req.params;
        const { getSMSThread } = require('../helpers/supabase');
        
        const messages = await getSMSThread(patientId);
        
        res.json({
            success: true,
            data: messages
        });
    } catch (error) {
        console.error('Error fetching SMS thread:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to fetch messages'
        });
    }
});

module.exports = router;