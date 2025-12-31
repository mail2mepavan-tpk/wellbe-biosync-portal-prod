/**
 * Create Stripe Checkout Session for appointment bookings
 * Uses the same hosted checkout approach as the shop
 */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Parse request body
        const { bookingData, bookingCart } = JSON.parse(event.body);

        // Validate input
        if (!bookingCart || !Array.isArray(bookingCart) || bookingCart.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No appointments in cart' })
            };
        }

        if (!bookingData.patient || !bookingData.patient.email) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Patient information required' })
            };
        }

        // Create line items for each appointment
        const lineItems = bookingCart.map((appointment, index) => {
            const serviceName = appointment.service?.name || 'Appointment';
            const price = Math.round((appointment.price || 0) * 100); // Convert to cents
            
            // For insurance covered appointments, charge minimum $0.50
            const chargeAmount = price === 0 ? 50 : price;
            
            return {
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: `${serviceName} - ${appointment.location}`,
                        description: `${appointment.date} at ${appointment.time}`,
                        metadata: {
                            service_id: appointment.service?.id,
                            appointment_index: index.toString(),
                            location: appointment.location,
                            date: appointment.date,
                            time: appointment.time,
                            provider_id: appointment.provider?.id || ''
                        }
                    },
                    unit_amount: chargeAmount
                },
                quantity: 1
            };
        });

        // Calculate total for metadata
        const totalAmount = lineItems.reduce((sum, item) => sum + item.price_data.unit_amount, 0);

        // Store booking data temporarily (will be retrieved after payment)
        const bookingId = `temp_booking_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Store in Supabase temporary table or as metadata
        const bookingDataForStorage = {
            id: bookingId,
            booking_data: bookingData,
            booking_cart: bookingCart,
            total_amount: totalAmount / 100, // Convert back to dollars
            created_at: new Date().toISOString(),
            expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
        };

        // Try to store in temporary_bookings table
        try {
            await supabase
                .from('temporary_bookings')
                .insert(bookingDataForStorage);
        } catch (err) {
            console.log('temporary_bookings table not available, storing in session metadata');
        }

        // Create Stripe checkout session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: lineItems,
            mode: 'payment',
            success_url: `${event.headers.origin || 'https://bewelllifestylecenters.com'}/booking-success.html?session_id={CHECKOUT_SESSION_ID}&booking_id=${bookingId}`,
            cancel_url: `${event.headers.origin || 'https://bewelllifestylecenters.com'}/book-appointment-new.html?cancelled=true`,
            customer_email: bookingData.patient.email,
            metadata: {
                booking_id: bookingId,
                patient_name: `${bookingData.patient.first_name} ${bookingData.patient.last_name}`,
                patient_phone: bookingData.patient.phone || '',
                appointment_count: bookingCart.length.toString(),
                total_amount: (totalAmount / 100).toString(),
                booking_type: 'appointment',
                // Store essential data in case temporary_bookings is not available
                booking_data_json: JSON.stringify({
                    patient: bookingData.patient,
                    appointments: bookingCart.map(apt => ({
                        service_id: apt.service?.id,
                        service_name: apt.service?.name,
                        location: apt.location,
                        date: apt.date,
                        time: apt.time,
                        provider_id: apt.provider?.id,
                        price: apt.price
                    }))
                }).substring(0, 500) // Stripe metadata limit
            },
            // Use manual capture - payment will be held until appointment is confirmed
            payment_intent_data: {
                capture_method: 'manual',
                description: `Be Well appointment booking - ${bookingCart.length} appointment(s)`,
                metadata: {
                    booking_id: bookingId,
                    appointment_count: bookingCart.length.toString()
                }
            }
        });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                url: session.url,
                session_id: session.id,
                booking_id: bookingId
            })
        };

    } catch (error) {
        console.error('Checkout session error:', error);
        
        // Handle Stripe authentication errors
        if (error.type === 'StripeAuthenticationError') {
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Payment system configuration error',
                    message: 'Please contact support'
                })
            };
        }
        
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to create checkout session',
                details: error.message 
            })
        };
    }
};