/**
 * Test handler to debug form submission issues
 */

exports.handler = async (event, context) => {
    const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: cors };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: cors,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const data = JSON.parse(event.body);
        
        console.log('Received form data:', {
            formType: data.form_type,
            fields: Object.keys(data).sort(),
            firstName: data.first_name,
            lastName: data.last_name,
            email: data.email,
            phone: data.phone,
            mobilePhone: data.mobile_phone
        });

        // Check required fields
        const requiredFields = ['first_name', 'last_name', 'email'];
        const missingFields = [];
        
        requiredFields.forEach(field => {
            if (!data[field]) {
                missingFields.push(field);
            }
        });

        // Check for phone field
        const phoneNumber = data.phone || data.mobile_phone;
        if (!phoneNumber) {
            missingFields.push('phone/mobile_phone');
        }

        if (missingFields.length > 0) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Missing required fields',
                    missingFields,
                    receivedFields: Object.keys(data)
                })
            };
        }

        // Test response
        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                message: 'Test handler received data successfully',
                receivedFields: Object.keys(data).length,
                formType: data.form_type
            })
        };
        
    } catch (error) {
        console.error('Test handler error:', error);
        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message,
                stack: error.stack
            })
        };
    }
};