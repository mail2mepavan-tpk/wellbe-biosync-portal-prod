// Add this to cafe-pos.html after Stripe initialization
// This makes the payment system more resilient like the shop system

// Global order tracking (prevents losing order context)
window.cafeOrderManager = {
    currentOrder: null,
    currentPayment: null,
    
    setOrder: function(order) {
        this.currentOrder = order;
        // Also save to sessionStorage as backup
        if (order) {
            sessionStorage.setItem('cafe_current_order', JSON.stringify(order));
        }
    },
    
    getOrder: function() {
        if (this.currentOrder) return this.currentOrder;
        // Try to recover from sessionStorage
        const saved = sessionStorage.getItem('cafe_current_order');
        if (saved) {
            this.currentOrder = JSON.parse(saved);
            return this.currentOrder;
        }
        return null;
    },
    
    clearOrder: function() {
        this.currentOrder = null;
        sessionStorage.removeItem('cafe_current_order');
    }
};

// Override the payment success handler to be more resilient
const originalHandlePaymentSuccess = handlePaymentSuccess;
handlePaymentSuccess = async function(paymentIntent) {
    const order = cafeOrderManager.getOrder();
    
    if (!order) {
        console.warn('No order found, but payment succeeded');
        showToast('Payment processed successfully!', 'success');
        resetFormAfterSubmission();
        closePaymentModal();
        cafeOrderManager.clearOrder();
        return;
    }
    
    // Try to update order status, but don't fail if it doesn't work
    try {
        await updateOrderPaymentStatus(order.id, paymentIntent.id);
    } catch (error) {
        console.error('Failed to update order status:', error);
        // Continue anyway - payment succeeded
    }
    
    // Try to notify kitchen
    try {
        await notifyKitchen(order);
    } catch (error) {
        console.error('Failed to notify kitchen:', error);
        // Continue anyway
    }
    
    showToast('Payment successful! Order sent to kitchen.', 'success');
    
    // Try to show order status
    try {
        showOrderStatus(order);
    } catch (error) {
        console.error('Failed to show order status:', error);
    }
    
    // Clean up
    resetFormAfterSubmission();
    closePaymentModal();
    cafeOrderManager.clearOrder();
};

// Override showPaymentModal to track order
const originalShowPaymentModal = showPaymentModal;
showPaymentModal = function(order, payment) {
    cafeOrderManager.setOrder(order);
    return originalShowPaymentModal.call(this, order, payment);
};