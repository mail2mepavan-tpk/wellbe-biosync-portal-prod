/**
 * Star CloudPRNT Direct Integration
 * Bypasses browser security to print directly to Star thermal printers
 */

class StarCloudPRNTDirect {
    constructor() {
        this.printerEndpoint = null;
        this.isAvailable = false;
        this.currentLocation = this.detectLocation();
        this.initializeService();
    }

    detectLocation() {
        // Same location detection logic
        const hostname = window.location.hostname;
        const pathname = window.location.pathname;
        
        if (hostname.includes('localhost') || hostname.includes('127.0.0.1')) {
            return 'Birmingham'; // Default for testing
        }
        
        // Add your location detection logic here
        // For now, default to Birmingham
        return 'Birmingham';
    }

    async initializeService() {
        console.log('🌩️ Initializing Star CloudPRNT Direct Service...');
        console.log(`📍 Location: ${this.currentLocation}`);

        // Try different connection methods
        await this.setupDirectConnection();
    }

    async setupDirectConnection() {
        const printerConfigs = [
            // Try network WebPRNT first
            { type: 'webprnt', ip: '192.168.1.52', port: 8001 },
            // Try CloudPRNT
            { type: 'cloudprnt', ip: '192.168.1.52', port: 80 },
            // Try raw socket connection
            { type: 'raw', ip: '192.168.1.52', port: 9100 }
        ];

        for (const config of printerConfigs) {
            if (await this.testConnection(config)) {
                this.printerEndpoint = config;
                this.isAvailable = true;
                console.log(`✅ Direct connection established: ${config.type} at ${config.ip}:${config.port}`);
                return true;
            }
        }

        console.warn('⚠️ No direct printer connection available');
        return false;
    }

    async testConnection(config) {
        try {
            console.log(`🔗 Testing ${config.type} connection to ${config.ip}:${config.port}...`);
            
            if (config.type === 'webprnt') {
                return await this.testWebPRNT(config);
            } else if (config.type === 'cloudprnt') {
                return await this.testCloudPRNT(config);
            } else if (config.type === 'raw') {
                return await this.testRawSocket(config);
            }
            
            return false;
        } catch (error) {
            console.log(`❌ ${config.type} connection failed:`, error.message);
            return false;
        }
    }

    async testWebPRNT(config) {
        const url = `http://${config.ip}:${config.port}/StarWebPRNT/SendMessage`;
        
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    request: {
                        requestid: 'test-connection',
                        printerdata: {
                            type: 'StarDocument',
                            contents: '\x1b\x40' // ESC @ (Initialize)
                        }
                    }
                }),
                timeout: 3000
            });

            return response.ok;
        } catch (error) {
            return false;
        }
    }

    async testCloudPRNT(config) {
        const url = `http://${config.ip}/StarCloudPRNT/SendMessage`;
        
        try {
            const response = await fetch(url, {
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'test',
                    data: 'connection test'
                }),
                timeout: 3000
            });

            return response.ok;
        } catch (error) {
            return false;
        }
    }

    async testRawSocket(config) {
        // For raw socket, we'll use a serverless function to proxy the connection
        try {
            const response = await fetch('/.netlify/functions/print-direct', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ip: config.ip,
                    port: config.port,
                    data: '\x1b\x40\x0a', // ESC @ + Line Feed
                    test: true
                }),
                timeout: 3000
            });

            const result = await response.json();
            return result.success;
        } catch (error) {
            return false;
        }
    }

    async printReceipt(orderData, paymentInfo) {
        if (!this.isAvailable) {
            console.log('🚫 Direct printer not available');
            return { success: false, reason: 'printer_not_available' };
        }

        try {
            console.log(`🖨️ Printing directly to ${this.printerEndpoint.type} printer...`);
            
            const receiptContent = this.buildReceiptContent(orderData, paymentInfo);
            
            if (this.printerEndpoint.type === 'webprnt') {
                return await this.printViaWebPRNT(receiptContent);
            } else if (this.printerEndpoint.type === 'cloudprnt') {
                return await this.printViaCloudPRNT(receiptContent);
            } else if (this.printerEndpoint.type === 'raw') {
                return await this.printViaRawSocket(receiptContent);
            }

        } catch (error) {
            console.error('❌ Direct print error:', error);
            return { success: false, error: error.message };
        }
    }

    async printViaWebPRNT(receiptContent) {
        const url = `http://${this.printerEndpoint.ip}:${this.printerEndpoint.port}/StarWebPRNT/SendMessage`;
        
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    request: {
                        requestid: `receipt-${Date.now()}`,
                        printerdata: {
                            type: 'StarDocument',
                            contents: receiptContent
                        }
                    }
                }),
                timeout: 10000
            });

            if (response.ok) {
                console.log('✅ WebPRNT print successful');
                return { success: true, method: 'webprnt' };
            } else {
                return { success: false, error: `HTTP ${response.status}` };
            }
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async printViaRawSocket(receiptContent) {
        try {
            const response = await fetch('/.netlify/functions/print-direct', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ip: this.printerEndpoint.ip,
                    port: this.printerEndpoint.port,
                    data: receiptContent,
                    test: false
                }),
                timeout: 10000
            });

            const result = await response.json();
            
            if (result.success) {
                console.log('✅ Raw socket print successful');
                return { success: true, method: 'raw_socket' };
            } else {
                return { success: false, error: result.error };
            }
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    buildReceiptContent(orderData, paymentInfo) {
        // Build ESC/POS commands for direct printing
        let commands = '';
        
        // Initialize printer
        commands += '\x1b\x40'; // ESC @
        
        // Set alignment center
        commands += '\x1b\x61\x01'; // ESC a 1
        
        // Header
        commands += 'BE WELL LIFESTYLE CENTERS\n';
        commands += 'Your Wellness Journey Starts Here\n';
        commands += '--------------------------------\n';
        
        // Set alignment left
        commands += '\x1b\x61\x00'; // ESC a 0
        
        // Order info
        commands += `Order #: ${orderData.id || 'N/A'}\n`;
        commands += `Date: ${new Date().toLocaleDateString()}\n`;
        commands += `Time: ${new Date().toLocaleTimeString()}\n`;
        commands += `Location: ${this.currentLocation}\n`;
        
        if (orderData.customer_name) {
            commands += `Customer: ${orderData.customer_name}\n`;
        }
        
        commands += '\n--------------------------------\n';
        commands += 'ITEMS:\n';
        commands += '--------------------------------\n';
        
        // Items
        if (orderData.items && orderData.items.length > 0) {
            orderData.items.forEach(item => {
                commands += `${item.name || item.item_name}\n`;
                if (item.quantity > 1) {
                    commands += `  Qty: ${item.quantity}\n`;
                }
                if (item.price || item.total_price) {
                    const price = item.price || item.total_price;
                    commands += `  $${parseFloat(price).toFixed(2)}\n`;
                }
                commands += '\n';
            });
        }
        
        commands += '--------------------------------\n';
        
        // Totals
        const subtotal = orderData.subtotal || orderData.total || 0;
        const tax = orderData.tax || 0;
        const total = orderData.total || subtotal;
        
        commands += `Subtotal: $${parseFloat(subtotal).toFixed(2)}\n`;
        if (tax > 0) {
            commands += `Tax: $${parseFloat(tax).toFixed(2)}\n`;
        }
        commands += '--------------------------------\n';
        
        // Set bold for total
        commands += '\x1b\x45\x01'; // ESC E 1 (bold on)
        commands += `TOTAL: $${parseFloat(total).toFixed(2)}\n`;
        commands += '\x1b\x45\x00'; // ESC E 0 (bold off)
        
        commands += '--------------------------------\n\n';
        
        // Payment info
        if (paymentInfo) {
            commands += 'PAYMENT INFORMATION\n';
            if (paymentInfo.payment_method) {
                commands += `Method: ${paymentInfo.payment_method}\n`;
            }
            commands += '\n';
        }
        
        // Footer
        commands += '\x1b\x61\x01'; // Center align
        commands += 'Thank you for visiting!\n';
        commands += 'bewelllifestylecenters.com\n\n';
        
        // Cut paper
        commands += '\x1d\x56\x42\x00'; // GS V B 0 (partial cut)
        
        return commands;
    }
}

// Initialize and expose globally
window.starDirectPrinter = new StarCloudPRNTDirect();
console.log('🌩️ Star CloudPRNT Direct service loaded');