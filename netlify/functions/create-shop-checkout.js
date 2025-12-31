const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event, context) => {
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
        const { cart, customer, isMember } = JSON.parse(event.body);

        // Validate input
        if (!cart || !Array.isArray(cart) || cart.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid cart data' })
            };
        }

        if (!customer || !customer.email || !customer.name) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Customer information required' })
            };
        }

        // Calculate totals
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const shipping = subtotal >= 5000 ? 0 : 500; // Free shipping over $50
        
        // Calculate Michigan sales tax (6% on taxable items, not gift cards)
        const taxableAmount = cart.reduce((sum, item) => {
            // Gift cards are not taxable - tax applied when redeemed
            if (item.name.includes('Gift Card')) {
                return sum;
            }
            return sum + (item.price * item.quantity);
        }, 0);
        const tax = Math.round(taxableAmount * 0.06); // 6% Michigan sales tax
        
        const total = subtotal + shipping + tax;

        // Create line items for Stripe
        const lineItems = cart.map(item => ({
            price_data: {
                currency: 'usd',
                product_data: {
                    name: item.name,
                    metadata: {
                        product_id: item.id
                    }
                },
                unit_amount: item.price
            },
            quantity: item.quantity
        }));

        // Add shipping if applicable
        if (shipping > 0) {
            lineItems.push({
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: 'Shipping'
                    },
                    unit_amount: shipping
                },
                quantity: 1
            });
        }

        // Add Michigan sales tax if applicable
        if (tax > 0) {
            lineItems.push({
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: 'Michigan Sales Tax (6%)'
                    },
                    unit_amount: tax
                },
                quantity: 1
            });
        }

        // Create Stripe checkout session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: lineItems,
            mode: 'payment',
            success_url: `${event.headers.origin || 'https://bewelllifestylecenters.com'}/shop-success.html?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${event.headers.origin || 'https://bewelllifestylecenters.com'}/checkout.html`,
            customer_email: customer.email,
            metadata: {
                customer_name: customer.name,
                customer_phone: customer.phone || '',
                customer_address: customer.address,
                order_notes: customer.notes || '',
                is_member: isMember.toString(),
                cart_items: JSON.stringify(cart)
            },
            shipping_address_collection: {
                allowed_countries: ['US']
            }
        });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                url: session.url,
                session_id: session.id 
            })
        };

    } catch (error) {
        console.error('Shop checkout error:', error);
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