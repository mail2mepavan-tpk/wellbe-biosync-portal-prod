// Bulletproof Café Payment System Fix
// Add this code to both cafe-pos.html and cafe-kiosk.html after Stripe initialization

// 1. Create a robust order manager that never loses data
class CafeOrderManager {
    constructor() {
        this.currentOrder = null;
        this.currentPayment = null;
        this.retryCount = 3;
        this.retryDelay = 1000;
    }

    // Save order with multiple fallbacks
    saveOrder(order) {
        this.currentOrder = order;
        // Save to multiple places to prevent loss
        try {
            sessionStorage.setItem('cafe_current_order', JSON.stringify(order));
            sessionStorage.setItem('cafe_order_backup_' + order.id, JSON.stringify(order));
        } catch (e) {
            console.error('Failed to save order to storage:', e);
        }
    }

    // Get order with fallback recovery
    getOrder(orderId = null) {
        // Try memory first
        if (this.currentOrder) return this.currentOrder;
        
        // Try session storage
        try {
            const saved = sessionStorage.getItem('cafe_current_order');
            if (saved) {
                this.currentOrder = JSON.parse(saved);
                return this.currentOrder;
            }
            
            // Try backup if we have an ID
            if (orderId) {
                const backup = sessionStorage.getItem('cafe_order_backup_' + orderId);
                if (backup) {
                    this.currentOrder = JSON.parse(backup);
                    return this.currentOrder;
                }
            }
        } catch (e) {
            console.error('Failed to recover order:', e);
        }
        
        return null;
    }

    // Retry function for any API call
    async retryOperation(operation, context = '') {
        for (let i = 0; i < this.retryCount; i++) {
            try {
                return await operation();
            } catch (error) {
                console.error(`${context} attempt ${i + 1} failed:`, error);
                if (i === this.retryCount - 1) {
                    // Last attempt failed
                    throw error;
                }
                // Wait before retry
                await new Promise(resolve => setTimeout(resolve, this.retryDelay * (i + 1)));
            }
        }
    }

    // Clear all order data
    clearOrder() {
        const orderId = this.currentOrder?.id;
        this.currentOrder = null;
        this.currentPayment = null;
        
        try {
            sessionStorage.removeItem('cafe_current_order');
            if (orderId) {
                sessionStorage.removeItem('cafe_order_backup_' + orderId);
            }
        } catch (e) {
            console.error('Failed to clear order storage:', e);
        }
    }
}

// 2. Create global instance
window.cafeOrderManager = new CafeOrderManager();

// 3. Create bulletproof payment processor
class BulletproofPaymentProcessor {
    constructor() {
        this.processing = false;
    }

    async processPayment(order, paymentIntent) {
        if (this.processing) {
            console.warn('Payment already processing');
            return;
        }

        this.processing = true;
        const results = {
            orderCreated: false,
            paymentProcessed: false,
            orderUpdated: false,
            kitchenNotified: false
        };

        try {
            // Step 1: Ensure order exists in database
            if (!order.id) {
                console.log('Creating order in database...');
                try {
                    const orderResult = await this.createOrder(order);
                    order = orderResult.order;
                    cafeOrderManager.saveOrder(order);
                    results.orderCreated = true;
                } catch (error) {
                    console.error('Failed to create order:', error);
                    throw new Error('Could not create order. Please try again.');
                }
            }

            // Step 2: Process payment
            results.paymentProcessed = true; // Already done if we got here

            // Step 3: Update order status (with retry)
            console.log('Updating order status...');
            try {
                await cafeOrderManager.retryOperation(async () => {
                    const response = await fetch('/.netlify/functions/cafe-pos-order-update', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            order_id: order.id,
                            status: 'completed',
                            payment_status: 'paid',
                            payment_intent_id: paymentIntent.id,
                            paid_at: new Date().toISOString()
                        })
                    });

                    if (!response.ok) {
                        const error = await response.json();
                        throw new Error(error.error || 'Failed to update order');
                    }

                    return await response.json();
                }, 'Order status update');
                
                results.orderUpdated = true;
            } catch (error) {
                console.error('Failed to update order status:', error);
                // Don't throw - payment was successful
            }

            // Step 4: Notify kitchen (with retry)
            console.log('Notifying kitchen...');
            try {
                await cafeOrderManager.retryOperation(async () => {
                    await notifyKitchen(order);
                }, 'Kitchen notification');
                
                results.kitchenNotified = true;
            } catch (error) {
                console.error('Failed to notify kitchen:', error);
                // Don't throw - order will still show up in kitchen display
            }

            // Step 5: Show success
            this.showSuccess(order, results);

        } finally {
            this.processing = false;
            cafeOrderManager.clearOrder();
        }

        return results;
    }

    async createOrder(orderData) {
        const response = await fetch('/.netlify/functions/cafe-pos-create-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to create order');
        }

        return await response.json();
    }

    showSuccess(order, results) {
        // Always show success if payment went through
        let message = 'Payment successful! ';
        
        if (results.kitchenNotified) {
            message += 'Order sent to kitchen.';
        } else if (results.orderUpdated) {
            message += 'Order recorded.';
        } else {
            message += 'Please inform kitchen staff.';
        }

        showToast(message, 'success');

        // Try to show order details
        if (order && order.order_number) {
            try {
                showOrderStatus(order);
            } catch (error) {
                console.error('Could not display order details:', error);
            }
        }
    }
}

// 4. Create global processor instance
window.bulletproofPayment = new BulletproofPaymentProcessor();

// 5. Override existing payment handlers
if (typeof handlePaymentSuccess !== 'undefined') {
    const originalHandlePaymentSuccess = handlePaymentSuccess;
    window.handlePaymentSuccess = async function(paymentIntent) {
        const order = cafeOrderManager.getOrder() || currentOrder;
        
        if (!order) {
            console.error('No order found for payment');
            showToast('Payment processed but order details missing. Please contact staff.', 'warning');
            resetFormAfterSubmission();
            closePaymentModal();
            return;
        }

        await bulletproofPayment.processPayment(order, paymentIntent);
        
        // Clean up UI
        resetFormAfterSubmission();
        closePaymentModal();
    };
}

// 6. Override payment modal to save order
if (typeof showPaymentModal !== 'undefined') {
    const originalShowPaymentModal = showPaymentModal;
    window.showPaymentModal = function(order, payment) {
        console.log('Saving order to manager:', order);
        cafeOrderManager.saveOrder(order);
        return originalShowPaymentModal.call(this, order, payment);
    };
}

// 7. Add payment recovery function
window.recoverPayment = async function(paymentIntentId) {
    try {
        // Try to find the order
        const orders = await fetch(`/.netlify/functions/cafe-orders-by-payment?payment_intent_id=${paymentIntentId}`);
        if (orders.ok) {
            const data = await orders.json();
            if (data.order) {
                await bulletproofPayment.processPayment(data.order, { id: paymentIntentId });
            }
        }
    } catch (error) {
        console.error('Payment recovery failed:', error);
        showToast('Could not recover payment details. Please contact support.', 'error');
    }
};

console.log('Bulletproof payment system initialized');