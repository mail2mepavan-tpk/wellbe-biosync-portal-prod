/**
 * Café Payment Fix
 * 
 * This script fixes the Stripe 401 error by implementing a server-side confirmation flow
 * that avoids the cross-key access issue between frontend and backend Stripe accounts.
 */

window.CafePaymentFix = {
    // Initialize the payment fix
    init: function() {
        console.log('Cafe Payment Fix initialized');
        
        // Override the problematic Stripe Elements initialization
        this.overrideStripeElements();
    },

    // Override Stripe Elements to use server-side confirmation
    overrideStripeElements: function() {
        const originalStripeElements = window.Stripe && window.Stripe.prototype.elements;
        
        if (originalStripeElements) {
            // Store the original stripe instance
            const originalStripe = window.stripe;
            
            // Create our custom payment handler
            window.handleCafePayment = async function(paymentIntentId, paymentMethodId) {
                try {
                    // Use the proxy to handle payment confirmation
                    const response = await fetch('/.netlify/functions/cafe-payment-proxy', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            action: 'confirm',
                            payment_intent_id: paymentIntentId,
                            payment_method_id: paymentMethodId
                        })
                    });

                    const result = await response.json();
                    
                    if (!result.success) {
                        throw new Error(result.error || 'Payment confirmation failed');
                    }

                    return result.paymentIntent;
                } catch (error) {
                    console.error('Payment confirmation error:', error);
                    throw error;
                }
            };
        }
    },

    // Alternative payment flow using tokenization
    createPaymentToken: async function(cardElement) {
        try {
            // Create a payment method instead of using payment intent directly
            const { error, paymentMethod } = await stripe.createPaymentMethod({
                type: 'card',
                card: cardElement,
            });

            if (error) {
                throw error;
            }

            return paymentMethod;
        } catch (error) {
            console.error('Error creating payment method:', error);
            throw error;
        }
    },

    // Process payment using the server-side flow
    processPayment: async function(orderId, paymentMethodId) {
        try {
            // First, create the payment intent
            const intentResponse = await fetch('/.netlify/functions/cafe-pos-payment-intent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    order_id: orderId,
                    amount_cents: window.currentOrderTotal || 0,
                    customer_name: window.currentCustomerName || 'Customer',
                    metadata: {
                        source: 'cafe_payment_fix',
                        payment_method_id: paymentMethodId
                    }
                })
            });

            const intentData = await intentResponse.json();
            
            if (!intentData.success) {
                throw new Error(intentData.error || 'Failed to create payment intent');
            }

            // Then confirm it server-side
            const confirmResponse = await fetch('/.netlify/functions/cafe-payment-proxy', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'confirm',
                    payment_intent_id: intentData.payment.payment_intent_id,
                    payment_method_id: paymentMethodId
                })
            });

            const confirmData = await confirmResponse.json();
            
            if (!confirmData.success) {
                throw new Error(confirmData.error || 'Failed to confirm payment');
            }

            return confirmData.paymentIntent;
        } catch (error) {
            console.error('Payment processing error:', error);
            throw error;
        }
    },

    // Check if payment needs 3D Secure or other authentication
    handlePaymentResult: async function(paymentIntent) {
        if (paymentIntent.status === 'requires_action' || 
            paymentIntent.status === 'requires_source_action') {
            // For 3D Secure, we need to handle it differently
            // Since we can't use handleCardAction with mismatched keys,
            // we'll need to redirect to a hosted confirmation page
            const returnUrl = `${window.location.origin}/cafe-payment-confirm?payment_intent=${paymentIntent.id}`;
            window.location.href = `https://checkout.stripe.com/pay/${paymentIntent.client_secret}#return_url=${encodeURIComponent(returnUrl)}`;
        } else if (paymentIntent.status === 'succeeded') {
            // Payment successful
            return { success: true, paymentIntent };
        } else {
            // Payment failed
            throw new Error(`Payment failed with status: ${paymentIntent.status}`);
        }
    }
};

// Auto-initialize when the script loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => CafePaymentFix.init());
} else {
    CafePaymentFix.init();
}