/**
 * Star Micronics Bluetooth Direct Printing
 * Uses Web Bluetooth API to print directly to Star thermal printers
 */

class StarBluetoothDirect {
    constructor() {
        this.device = null;
        this.server = null;
        this.service = null;
        this.characteristic = null;
        this.isConnected = false;
        this.deviceName = 'mC-Print3-E0217'; // Birmingham printer
        this.serviceUuid = '49535343-fe7d-4ae5-8fa9-9fafd205e455'; // Star Micronics service UUID
        this.characteristicUuid = '49535343-1e4d-4bd9-ba61-23c647249616'; // Write characteristic
        this.initializeService();
    }

    async initializeService() {
        console.log('📱 Initializing Star Bluetooth Direct Service...');
        
        // Check for Web Bluetooth API support
        if (!navigator.bluetooth) {
            console.error('❌ Web Bluetooth API not supported in this browser');
            console.info('💡 Web Bluetooth API is supported in:');
            console.info('   - Chrome 56+ (desktop & mobile)');
            console.info('   - Edge 79+ (desktop & mobile)');
            console.info('   - Opera 43+ (desktop & mobile)');
            console.info('   - Samsung Internet 6.0+ (mobile)');
            console.info('❌ NOT supported in: Safari, Firefox, Internet Explorer');
            this.isSupported = false;
            return;
        }

        // Check if HTTPS is being used (required for Web Bluetooth)
        if (location.protocol !== 'https:' && location.hostname !== 'localhost') {
            console.error('❌ Web Bluetooth API requires HTTPS or localhost');
            this.isSupported = false;
            return;
        }

        console.log('✅ Web Bluetooth API available');
        console.log(`🎯 Target printer: ${this.deviceName}`);
        this.isSupported = true;
    }

    async connectToPrinter() {
        try {
            console.log(`🔍 Scanning for ${this.deviceName}...`);

            // Request device
            this.device = await navigator.bluetooth.requestDevice({
                filters: [
                    { namePrefix: 'mC-Print3' },
                    { namePrefix: 'Star' },
                    { name: this.deviceName }
                ],
                optionalServices: [this.serviceUuid]
            });

            console.log(`📱 Found device: ${this.device.name}`);

            // Connect to GATT server
            console.log('🔗 Connecting to GATT server...');
            this.server = await this.device.gatt.connect();
            
            console.log('✅ Connected to GATT server');

            // Get the service
            console.log('🔍 Getting printer service...');
            this.service = await this.server.getPrimaryService(this.serviceUuid);
            
            console.log('✅ Got printer service');

            // Get the characteristic
            console.log('🔍 Getting write characteristic...');
            this.characteristic = await this.service.getCharacteristic(this.characteristicUuid);
            
            console.log('✅ Got write characteristic');

            this.isConnected = true;
            console.log('🎉 Bluetooth printer connected successfully!');
            
            return { success: true };

        } catch (error) {
            console.error('❌ Bluetooth connection failed:', error);
            this.isConnected = false;
            return { success: false, error: error.message };
        }
    }

    async printReceipt(orderData, paymentInfo) {
        try {
            console.log('🖨️ Starting Bluetooth print job...');

            // Connect if not already connected
            if (!this.isConnected) {
                console.log('📱 Not connected, attempting to connect...');
                const connectResult = await this.connectToPrinter();
                if (!connectResult.success) {
                    return connectResult;
                }
            }

            // Build receipt commands
            const receiptCommands = this.buildESCPOSCommands(orderData, paymentInfo);
            
            console.log('📄 Sending receipt to printer...');
            
            // Send commands in chunks
            await this.sendCommandsInChunks(receiptCommands);
            
            console.log('✅ Receipt sent successfully!');
            
            return { 
                success: true, 
                method: 'bluetooth_direct',
                deviceName: this.device.name 
            };

        } catch (error) {
            console.error('❌ Bluetooth print error:', error);
            return { success: false, error: error.message };
        }
    }

    async sendCommandsInChunks(commands) {
        // Convert string to Uint8Array
        const data = new TextEncoder().encode(commands);
        const chunkSize = 20; // Bluetooth LE MTU limit
        
        for (let i = 0; i < data.length; i += chunkSize) {
            const chunk = data.slice(i, i + chunkSize);
            await this.characteristic.writeValue(chunk);
            
            // Small delay between chunks
            await new Promise(resolve => setTimeout(resolve, 10));
        }
    }

    buildESCPOSCommands(orderData, paymentInfo) {
        let commands = '';
        
        // Initialize printer
        commands += '\x1B\x40'; // ESC @ - Initialize
        
        // Set character code table (UTF-8)
        commands += '\x1B\x74\x20'; // ESC t 32
        
        // Center alignment
        commands += '\x1B\x61\x01'; // ESC a 1
        
        // Double height and width for header
        commands += '\x1D\x21\x11'; // GS ! 17
        commands += 'BE WELL LIFESTYLE\n';
        commands += 'CENTERS\n';
        
        // Normal size
        commands += '\x1D\x21\x00'; // GS ! 0
        commands += 'Your Wellness Journey Starts Here\n';
        commands += '================================\n';
        
        // Left alignment
        commands += '\x1B\x61\x00'; // ESC a 0
        
        // Order information
        commands += `Order #: ${orderData.id || 'N/A'}\n`;
        commands += `Date: ${new Date().toLocaleDateString()}\n`;
        commands += `Time: ${new Date().toLocaleTimeString()}\n`;
        commands += `Location: Birmingham\n`;
        
        if (orderData.customer_name && orderData.customer_name !== 'Kiosk Order') {
            commands += `Customer: ${orderData.customer_name}\n`;
        }
        
        commands += '\n';
        commands += '--------------------------------\n';
        commands += 'ITEMS:\n';
        commands += '--------------------------------\n';
        
        // Items
        if (orderData.items && orderData.items.length > 0) {
            orderData.items.forEach(item => {
                const name = item.name || item.item_name || 'Unknown Item';
                commands += `${name}\n`;
                
                if (item.quantity && item.quantity > 1) {
                    commands += `  Qty: ${item.quantity}\n`;
                }
                
                if (item.price || item.total_price) {
                    const price = item.price || item.total_price;
                    commands += `  $${parseFloat(price).toFixed(2)}\n`;
                }
                
                // Add modifiers if any
                if (item.modifiers && item.modifiers.length > 0) {
                    item.modifiers.forEach(mod => {
                        commands += `    + ${mod.name}\n`;
                        if (mod.price > 0) {
                            commands += `      +$${parseFloat(mod.price).toFixed(2)}\n`;
                        }
                    });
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
        
        // Bold for total
        commands += '\x1B\x45\x01'; // ESC E 1 - Bold on
        commands += `TOTAL: $${parseFloat(total).toFixed(2)}\n`;
        commands += '\x1B\x45\x00'; // ESC E 0 - Bold off
        
        commands += '--------------------------------\n\n';
        
        // Payment information
        if (paymentInfo) {
            commands += 'PAYMENT INFORMATION\n';
            if (paymentInfo.payment_method) {
                commands += `Method: ${paymentInfo.payment_method}\n`;
            }
            if (paymentInfo.payment_intent_id) {
                commands += `Transaction: ${paymentInfo.payment_intent_id.slice(-8)}\n`;
            }
            commands += '\n';
        }
        
        // Footer
        commands += '\x1B\x61\x01'; // Center alignment
        commands += '================================\n';
        commands += 'Thank you for visiting!\n';
        commands += 'bewelllifestylecenters.com\n';
        commands += '================================\n\n';
        
        // Cut paper
        commands += '\x1D\x56\x42\x00'; // GS V B 0 - Partial cut
        
        return commands;
    }

    async disconnect() {
        try {
            if (this.device && this.device.gatt.connected) {
                await this.device.gatt.disconnect();
                console.log('📱 Bluetooth printer disconnected');
            }
            this.isConnected = false;
        } catch (error) {
            console.error('❌ Disconnect error:', error);
        }
    }

    // Test connection without printing
    async testConnection() {
        try {
            const result = await this.connectToPrinter();
            if (result.success) {
                // Send a simple test command
                const testCommand = '\x1B\x40\x1B\x61\x01Test Connection\n\x1D\x56\x42\x00';
                await this.sendCommandsInChunks(testCommand);
                return { success: true, message: 'Test print sent successfully' };
            }
            return result;
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
}

// Initialize and expose globally
window.starBluetoothDirect = new StarBluetoothDirect();
console.log('📱 Star Bluetooth Direct service loaded');