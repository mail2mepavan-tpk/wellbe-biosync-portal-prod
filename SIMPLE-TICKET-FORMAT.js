// Simple ADD-ONS and EXTRAS Ticket Format Functions
// For KDS display and future printer integration

/**
 * Generate print-ready ticket format for simple add-ons system
 * @param {Object} order - Order object with simple add-ons/extras structure
 * @returns {String} Formatted ticket text
 */
function generateSimpleTicket(order) {
    const timestamp = new Date().toLocaleString();
    const isPaid = order.payment_status === 'paid';
    
    let ticket = '';
    
    // Header
    ticket += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    ticket += `ORDER #${order.order_number || order.id}\n`;
    ticket += `${timestamp}\n`;
    ticket += `Location: ${order.location || 'Birmingham'}\n`;
    ticket += `Payment: ${isPaid ? '✅ PAID' : '❌ NOT PAID'}\n`;
    ticket += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    
    // Items
    order.items.forEach((item, index) => {
        // Main item
        ticket += `${item.quantity}x ${item.name}`;
        if (item.price) {
            ticket += ` $${item.price.toFixed(2)}`;
        }
        ticket += '\n';
        
        // Add-ons (modify the item)
        if (item.add_ons && item.add_ons.length > 0) {
            item.add_ons.forEach(addon => {
                ticket += `   + ${addon.name}`;
                if (addon.price > 0) {
                    ticket += ` +$${addon.price.toFixed(2)}`;
                }
                ticket += '\n';
            });
        }
        
        // Special instructions
        if (item.special_instructions) {
            ticket += `   NOTE: ${item.special_instructions}\n`;
        }
        
        // Extras (separate line items)
        if (item.extras && item.extras.length > 0) {
            item.extras.forEach(extra => {
                ticket += `\n1x ${extra.name} $${extra.price.toFixed(2)}\n`;
            });
        }
        
        if (index < order.items.length - 1) {
            ticket += '\n';
        }
    });
    
    // Footer
    ticket += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    ticket += `TOTAL: $${order.total.toFixed(2)}\n`;
    if (order.customer_name) {
        ticket += `Customer: ${order.customer_name}\n`;
    }
    ticket += '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n';
    
    return ticket;
}

/**
 * Generate KDS-friendly HTML display
 * @param {Object} order - Order object
 * @returns {String} HTML for KDS display
 */
function generateKDSDisplay(order) {
    const isPaid = order.payment_status === 'paid';
    const paymentClass = isPaid ? 'paid' : 'unpaid';
    
    return `
        <div class="order-card ${paymentClass}">
            <div class="order-header">
                <div class="order-number">#${order.order_number || order.id}</div>
                <div class="payment-status ${paymentClass}">
                    ${isPaid ? '✅ PAID' : '❌ UNPAID'}
                </div>
            </div>
            
            <div class="order-time">${new Date(order.created_at).toLocaleTimeString()}</div>
            
            <div class="order-items">
                ${order.items.map(item => `
                    <div class="order-item">
                        <div class="item-header">
                            <div class="item-quantity">${item.quantity}</div>
                            <div class="item-name">${item.name}</div>
                        </div>
                        
                        ${item.add_ons && item.add_ons.length > 0 ? `
                            <div class="item-add-ons">
                                ${item.add_ons.map(addon => `
                                    <div class="addon-item">+ ${addon.name}</div>
                                `).join('')}
                            </div>
                        ` : ''}
                        
                        ${item.special_instructions ? `
                            <div class="special-instructions">
                                📝 ${item.special_instructions}
                            </div>
                        ` : ''}
                    </div>
                    
                    ${item.extras && item.extras.length > 0 ? `
                        ${item.extras.map(extra => `
                            <div class="order-item extra-item">
                                <div class="item-header">
                                    <div class="item-quantity">1</div>
                                    <div class="item-name">${extra.name}</div>
                                </div>
                            </div>
                        `).join('')}
                    ` : ''}
                `).join('')}
            </div>
            
            <div class="order-total">Total: $${order.total.toFixed(2)}</div>
            
            ${order.customer_name ? `
                <div class="customer-name">${order.customer_name}</div>
            ` : ''}
        </div>
    `;
}

/**
 * CSS styles for KDS display
 */
const KDS_STYLES = `
    .order-card {
        border: 2px solid #ddd;
        border-radius: 8px;
        margin: 1rem;
        background: white;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    
    .order-card.paid {
        border-color: #28a745;
        background: #f8fff9;
    }
    
    .order-card.unpaid {
        border-color: #dc3545;
        background: #fff8f8;
    }
    
    .order-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1rem;
        border-bottom: 1px solid #eee;
        background: #f8f9fa;
    }
    
    .order-number {
        font-size: 1.5rem;
        font-weight: bold;
        color: #333;
    }
    
    .payment-status.paid {
        color: #28a745;
        font-weight: bold;
    }
    
    .payment-status.unpaid {
        color: #dc3545;
        font-weight: bold;
    }
    
    .order-time {
        padding: 0.5rem 1rem;
        color: #666;
        font-size: 0.9rem;
    }
    
    .order-items {
        padding: 1rem;
    }
    
    .order-item {
        margin-bottom: 1rem;
        padding-bottom: 0.5rem;
        border-bottom: 1px solid #f0f0f0;
    }
    
    .order-item:last-child {
        border-bottom: none;
    }
    
    .item-header {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.5rem;
    }
    
    .item-quantity {
        background: #007bff;
        color: white;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 0.8rem;
        font-weight: bold;
    }
    
    .item-name {
        font-size: 1.1rem;
        font-weight: 600;
        color: #333;
    }
    
    .item-add-ons {
        margin-left: 2rem;
        margin-bottom: 0.5rem;
    }
    
    .addon-item {
        color: #666;
        font-size: 0.9rem;
        margin-bottom: 0.2rem;
    }
    
    .special-instructions {
        margin-left: 2rem;
        color: #856404;
        background: #fff3cd;
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        font-size: 0.9rem;
        margin-bottom: 0.5rem;
    }
    
    .extra-item {
        background: #e3f2fd;
        padding: 0.5rem;
        border-radius: 4px;
        margin-top: 0.5rem;
    }
    
    .order-total {
        padding: 1rem;
        border-top: 2px solid #eee;
        font-size: 1.2rem;
        font-weight: bold;
        text-align: center;
    }
    
    .customer-name {
        padding: 0.5rem 1rem;
        background: #f8f9fa;
        text-align: center;
        color: #666;
        border-top: 1px solid #eee;
    }
`;

// Export functions for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        generateSimpleTicket,
        generateKDSDisplay,
        KDS_STYLES
    };
}