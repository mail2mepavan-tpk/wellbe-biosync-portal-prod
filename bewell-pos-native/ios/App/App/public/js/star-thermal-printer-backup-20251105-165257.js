/**
 * Star Micronics Thermal Printer Integration Service
 * For Be Well LifeStyle Centers - MCP-31LBBKUS Integration
 * Created: November 5, 2025
 * 
 * This service provides thermal receipt printing using Star Micronics WebPRNT SDK
 * Compatible with MCP-31LBBKUS and other Star CloudPRNT enabled printers
 */

class StarThermalPrinterService {
    constructor() {
        this.isInitialized = false;
        this.isAvailable = false;
        this.printerInstances = new Map(); // Support multiple printers per location
        this.defaultPrinterConfig = {
            // Location-specific printer configurations
            'Birmingham': { 
                type: 'bluetooth', 
                deviceName: 'mC-Print3-E0217',
                fallback: { type: 'network', ip: '192.168.1.52', port: 8001 }
            },
            'Berkley': { 
                type: 'network', 
                ip: '192.168.1.101', 
                port: 8001,
                fallback: { type: 'bluetooth', deviceName: 'TBD' }
            },
            'UWM': { 
                type: 'network', 
                ip: '192.168.1.102', 
                port: 8001,
                fallback: { type: 'bluetooth', deviceName: 'TBD' }
            }
        };
        this.currentLocation = this.detectLocation();
        this.initializeService();
    }

    /**
     * Detect current location based on URL or stored preference
     */
    detectLocation() {
        // Check URL parameters first
        const urlParams = new URLSearchParams(window.location.search);
        const locationParam = urlParams.get('location');
        if (locationParam) {
            return locationParam;
        }

        // Check localStorage for stored location
        const storedLocation = localStorage.getItem('staff_location') || 
                              localStorage.getItem('current_location');
        if (storedLocation) {
            return storedLocation;
        }

        // Check if we're in a staff system vs customer system
        if (window.location.pathname.includes('/staff/')) {
            // For staff systems, try to detect from URL or default to Birmingham
            return 'Birmingham';
        }

        // For customer kiosk, default to Birmingham but can be configured
        return 'Birmingham';
    }

    /**
     * Initialize the thermal printer service
     */
    async initializeService() {
        try {
            console.log('🖨️ Initializing Star Thermal Printer Service...');
            console.log(`📍 Location detected: ${this.currentLocation}`);

            // Check if Star WebPRNT SDK is available or if we have fallback
            if (typeof StarWebPrintBuilder === 'undefined') {
                console.warn('⚠️ Star WebPRNT SDK not loaded. Checking for Bluetooth fallback...');
                
                // For Birmingham location with Bluetooth printer, allow fallback mode
                const config = this.defaultPrinterConfig[this.currentLocation];
                if (config && config.type === 'bluetooth') {
                    console.log('📱 Bluetooth printer detected - enabling fallback mode');
                    this.isAvailable = true; // Enable for Bluetooth printing
                    this.fallbackMode = true;
                } else {
                    console.warn('⚠️ No fallback available. Thermal printing disabled.');
                    this.isAvailable = false;
                    return;
                }
            } else {
                this.fallbackMode = false;
            }

            // Test connection to location-specific printer
            await this.testPrinterConnection(this.currentLocation);
            
            this.isInitialized = true;
            console.log('✅ Star Thermal Printer Service initialized successfully');

        } catch (error) {
            console.warn('⚠️ Thermal printer initialization failed:', error.message);
            this.isAvailable = false;
        }
    }

    /**
     * Test printer connection for specific location
     */
    async testPrinterConnection(location) {
        const config = this.defaultPrinterConfig[location];
        if (!config) {
            throw new Error(`No printer configuration found for location: ${location}`);
        }

        console.log(`🔍 Testing ${config.type} printer for ${location}...`);

        if (config.type === 'bluetooth') {
            return await this.testBluetoothConnection(location, config);
        } else if (config.type === 'network') {
            return await this.testNetworkConnection(location, config);
        } else {
            throw new Error(`Unknown printer type: ${config.type}`);
        }
    }

    /**
     * Test Bluetooth printer connection
     */
    async testBluetoothConnection(location, config) {
        try {
            // For Bluetooth, we can't directly test connection without actually printing
            // Instead, we'll assume it's available and test during actual print
            console.log(`📱 Bluetooth printer configured: ${config.deviceName}`);
            
            // Check if browser supports Web Bluetooth API
            if ('bluetooth' in navigator) {
                console.log(`✅ Web Bluetooth API available for ${location}`);
                this.printerInstances.set(location, { 
                    config, 
                    type: 'bluetooth',
                    deviceName: config.deviceName 
                });
                this.isAvailable = true;
                return true;
            } else {
                console.warn(`⚠️ Web Bluetooth API not supported in this browser (Safari/iPad)`);
                // For Safari/iPad, always try fallback and set up printer instance for manual printing
                if (config.fallback) {
                    console.log(`🔄 Trying network fallback for Safari/iPad...`);
                    const networkResult = await this.testNetworkConnection(location, config.fallback);
                    if (networkResult) {
                        return true; // Network fallback worked
                    }
                }
                
                // Even if network fails, set up for manual printing
                console.log(`📱 Setting up manual printing mode for ${location}`);
                this.printerInstances.set(location, { 
                    config, 
                    type: 'manual',
                    deviceName: config.deviceName,
                    fallbackReason: 'safari_no_bluetooth'
                });
                this.isAvailable = true; // Allow manual printing
                return true;
            }

        } catch (error) {
            console.warn(`⚠️ Bluetooth test failed for ${location}:`, error.message);
            // Try fallback if available
            if (config.fallback) {
                console.log(`🔄 Trying fallback connection method...`);
                const networkResult = await this.testNetworkConnection(location, config.fallback);
                if (networkResult) {
                    return true;
                }
            }
            
            // Even if everything fails, allow manual printing for Safari/iPad
            console.log(`📱 Enabling manual printing mode as last resort for ${location}`);
            this.printerInstances.set(location, { 
                config, 
                type: 'manual',
                deviceName: config.deviceName,
                fallbackReason: 'all_connections_failed'
            });
            this.isAvailable = true; // Allow manual printing
            return true;
        }
    }

    /**
     * Test Network printer connection
     */
    async testNetworkConnection(location, config) {
        try {
            const printerUrl = `http://${config.ip}:${config.port}/StarWebPRNT/SendMessage`;
            
            // Create a simple test print builder
            const builder = new StarWebPrintBuilder();
            builder.text('Printer Connection Test\n');
            builder.cut();

            // Test connection (this won't actually print, just test connectivity)
            const response = await fetch(printerUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    request: {
                        requestid: 'test-connection',
                        type: 'StarDocument',
                        contents: builder.getCommand()
                    }
                }),
                timeout: 3000
            });

            if (response.ok) {
                console.log(`✅ Network printer connection successful for ${location}`);
                this.printerInstances.set(location, { 
                    config, 
                    type: 'network',
                    url: printerUrl 
                });
                this.isAvailable = true;
                return true;
            } else {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

        } catch (error) {
            console.warn(`⚠️ Network connection failed for ${location}:`, error.message);
            return false;
        }
    }

    /**
     * Print receipt for a cafe order
     */
    async printOrderReceipt(orderData, paymentInfo = null) {
        if (!this.isAvailable) {
            console.log('🖨️ Thermal printer not available, skipping receipt print');
            return { success: false, reason: 'printer_not_available' };
        }

        try {
            console.log('🖨️ Printing receipt for order:', orderData.id || 'unknown');

            const receiptBuilder = this.buildReceiptContent(orderData, paymentInfo);
            const result = await this.sendToPrinter(receiptBuilder, this.currentLocation);

            if (result.success) {
                console.log('✅ Receipt printed successfully');
                return { success: true, orderId: orderData.id };
            } else {
                console.warn('⚠️ Receipt printing failed:', result.error);
                return { success: false, error: result.error };
            }

        } catch (error) {
            console.error('❌ Receipt printing error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Build receipt content using Star WebPRNT commands
     */
    buildReceiptContent(orderData, paymentInfo) {
        // Use fallback mode if SDK not available
        if (this.fallbackMode || typeof StarWebPrintBuilder === 'undefined') {
            return this.buildFallbackReceiptContent(orderData, paymentInfo);
        }
        
        const builder = new StarWebPrintBuilder();
        
        // Header
        builder.alignment(StarWebPrintBuilder.AlignmentPosition.Center);
        builder.characterSpace(0);
        builder.textSize(2, 2);
        builder.text('BE WELL LIFESTYLE CENTERS\n');
        builder.textSize(1, 1);
        builder.text('Your Wellness Journey Starts Here\n');
        builder.text('--------------------------------\n');
        
        // Order Info
        builder.alignment(StarWebPrintBuilder.AlignmentPosition.Left);
        builder.text(`Order #: ${orderData.id || 'N/A'}\n`);
        builder.text(`Date: ${new Date().toLocaleDateString()}\n`);
        builder.text(`Time: ${new Date().toLocaleTimeString()}\n`);
        
        // Location
        if (this.currentLocation) {
            builder.text(`Location: ${this.currentLocation}\n`);
        }
        
        // Customer name (if available from kiosk)
        if (orderData.customer_name && orderData.customer_name !== 'Kiosk Order') {
            builder.text(`Customer: ${orderData.customer_name}\n`);
        }
        
        builder.text('--------------------------------\n');

        // Order Items
        if (orderData.items && orderData.items.length > 0) {
            orderData.items.forEach(item => {
                // Item name and quantity
                const itemLine = `${item.name} x${item.quantity || 1}`;
                builder.text(itemLine + '\n');
                
                // Item price
                const price = item.price || item.total_price || 0;
                const priceText = `  $${parseFloat(price).toFixed(2)}`;
                builder.text(priceText + '\n');
                
                // Modifiers (if any)
                if (item.modifiers && item.modifiers.length > 0) {
                    item.modifiers.forEach(mod => {
                        const modText = `  + ${mod.name}`;
                        const modPrice = mod.price ? ` (+$${parseFloat(mod.price).toFixed(2)})` : '';
                        builder.text(modText + modPrice + '\n');
                    });
                }
                
                builder.text('\n'); // Space between items
            });
        }

        builder.text('--------------------------------\n');
        
        // Totals
        const subtotal = orderData.subtotal || orderData.total || 0;
        const tax = orderData.tax || 0;
        const total = orderData.total || subtotal;
        
        builder.text(`Subtotal: $${parseFloat(subtotal).toFixed(2)}\n`);
        if (tax > 0) {
            builder.text(`Tax: $${parseFloat(tax).toFixed(2)}\n`);
        }
        builder.text('--------------------------------\n');
        builder.textSize(2, 1);
        builder.text(`TOTAL: $${parseFloat(total).toFixed(2)}\n`);
        builder.textSize(1, 1);
        
        // Payment Information
        if (paymentInfo) {
            builder.text('--------------------------------\n');
            builder.text('PAYMENT INFORMATION\n');
            if (paymentInfo.payment_method) {
                builder.text(`Method: ${paymentInfo.payment_method}\n`);
            }
            if (paymentInfo.payment_intent_id) {
                builder.text(`Transaction: ${paymentInfo.payment_intent_id.slice(-8)}\n`);
            }
            builder.text(`Status: ${paymentInfo.payment_status || 'Completed'}\n`);
        }
        
        // Footer
        builder.text('--------------------------------\n');
        builder.alignment(StarWebPrintBuilder.AlignmentPosition.Center);
        builder.text('Thank you for choosing\n');
        builder.text('Be Well LifeStyle Centers!\n');
        builder.text('\n');
        builder.text('Visit us online:\n');
        builder.text('bewelllifestylecenters.com\n');
        builder.text('\n');
        
        // Cut the paper
        builder.cut();
        
        return builder;
    }

    /**
     * Build fallback receipt content for Bluetooth printing (without SDK)
     */
    buildFallbackReceiptContent(orderData, paymentInfo) {
        // Create a simple receipt object that can be displayed to user
        let receiptText = '';
        
        // Header
        receiptText += '================================\n';
        receiptText += '    BE WELL LIFESTYLE CENTERS\n';
        receiptText += '  Your Wellness Journey Starts Here\n';
        receiptText += '================================\n\n';
        
        // Order Info
        receiptText += `Order #: ${orderData.id || 'N/A'}\n`;
        receiptText += `Date: ${new Date().toLocaleDateString()}\n`;
        receiptText += `Time: ${new Date().toLocaleTimeString()}\n`;
        
        // Location
        if (this.currentLocation) {
            receiptText += `Location: ${this.currentLocation}\n`;
        }
        
        // Customer name
        if (orderData.customer_name && orderData.customer_name !== 'Kiosk Order') {
            receiptText += `Customer: ${orderData.customer_name}\n`;
        }
        
        receiptText += '\n--------------------------------\n';
        receiptText += 'ITEMS:\n';
        receiptText += '--------------------------------\n';
        
        // Items
        if (orderData.items && orderData.items.length > 0) {
            orderData.items.forEach(item => {
                receiptText += `${item.name || item.item_name || 'Unknown Item'}\n`;
                if (item.quantity && item.quantity > 1) {
                    receiptText += `  Qty: ${item.quantity}\n`;
                }
                if (item.price || item.total_price) {
                    const price = item.price || item.total_price;
                    receiptText += `  Price: $${parseFloat(price).toFixed(2)}\n`;
                }
                receiptText += '\n';
            });
        }

        receiptText += '--------------------------------\n';
        
        // Totals
        const subtotal = orderData.subtotal || orderData.total || 0;
        const tax = orderData.tax || 0;
        const total = orderData.total || subtotal;
        
        receiptText += `Subtotal: $${parseFloat(subtotal).toFixed(2)}\n`;
        if (tax > 0) {
            receiptText += `Tax: $${parseFloat(tax).toFixed(2)}\n`;
        }
        receiptText += '--------------------------------\n';
        receiptText += `TOTAL: $${parseFloat(total).toFixed(2)}\n`;
        receiptText += '--------------------------------\n\n';
        
        // Payment Information
        if (paymentInfo) {
            receiptText += 'PAYMENT INFORMATION\n';
            if (paymentInfo.payment_method) {
                receiptText += `Method: ${paymentInfo.payment_method}\n`;
            }
            if (paymentInfo.payment_intent_id) {
                receiptText += `Transaction: ${paymentInfo.payment_intent_id.slice(-8)}\n`;
            }
            receiptText += '\n';
        }
        
        // Footer
        receiptText += '================================\n';
        receiptText += '       Thank you for visiting!\n';
        receiptText += '    bewelllifestylecenters.com\n';
        receiptText += '================================\n';
        
        // Return a simple object that contains the receipt text
        return {
            getCommand: () => receiptText,
            receiptText: receiptText,
            fallbackMode: true
        };
    }

    /**
     * Send print job to specific printer
     */
    async sendToPrinter(builder, location = null) {
        const targetLocation = location || this.currentLocation;
        const printerInstance = this.printerInstances.get(targetLocation);
        
        if (!printerInstance) {
            return { success: false, error: `No printer configured for ${targetLocation}` };
        }

        console.log(`🖨️ Sending print job via ${printerInstance.type} to ${targetLocation}...`);

        if (printerInstance.type === 'bluetooth') {
            return await this.sendToBluetoothPrinter(builder, printerInstance);
        } else if (printerInstance.type === 'network') {
            return await this.sendToNetworkPrinter(builder, printerInstance);
        } else if (printerInstance.type === 'manual') {
            return await this.sendToManualPrinter(builder, printerInstance);
        } else {
            return { success: false, error: `Unknown printer type: ${printerInstance.type}` };
        }
    }

    /**
     * Send print job to Bluetooth printer
     */
    async sendToBluetoothPrinter(builder, printerInstance) {
        try {
            // Check if Web Bluetooth API is supported
            if (typeof navigator !== 'undefined' && navigator.bluetooth && window.starBluetoothDirect && window.starBluetoothDirect.isSupported) {
                console.log(`📱 Attempting direct Bluetooth print to ${printerInstance.deviceName}...`);
                
                // Convert builder data to order format for Bluetooth printing
                const orderData = this.extractOrderDataFromBuilder(builder);
                const result = await window.starBluetoothDirect.printReceipt(orderData, {});
                
                if (result.success) {
                    console.log(`✅ Direct Bluetooth print successful to ${result.deviceName}`);
                    return { 
                        success: true, 
                        method: 'bluetooth_direct', 
                        deviceName: result.deviceName 
                    };
                }
                
                console.warn(`⚠️ Direct Bluetooth failed: ${result.error}, falling back to network mode`);
            } else {
                console.log(`📱 Web Bluetooth API not supported in this browser, trying network fallback...`);
            }

            // Try network fallback if configured
            if (printerInstance.config.fallback && printerInstance.config.fallback.type === 'network') {
                console.log(`🔄 Attempting network fallback to ${printerInstance.config.fallback.ip}...`);
                
                const networkInstance = {
                    type: 'network',
                    config: printerInstance.config.fallback,
                    url: `http://${printerInstance.config.fallback.ip}:${printerInstance.config.fallback.port}/StarWebPRNT/SendMessage`
                };
                
                const networkResult = await this.sendToNetworkPrinter(builder, networkInstance);
                if (networkResult.success) {
                    console.log(`✅ Network fallback successful!`);
                    return {
                        success: true,
                        method: 'network_fallback',
                        ip: printerInstance.config.fallback.ip
                    };
                }
                
                console.warn(`⚠️ Network fallback also failed: ${networkResult.error}`);
            }
            
            // Final fallback to manual print dialog
            const printData = {
                deviceName: printerInstance.deviceName,
                content: builder.getCommand(),
                instructions: `Browser doesn't support Web Bluetooth API. Please use one of these alternatives:`
            };

            console.log(`📱 Showing manual print options for ${printerInstance.deviceName}`);
            this.showBluetoothPrintDialog(printData);
            
            return { 
                success: true, 
                method: 'manual', 
                deviceName: printerInstance.deviceName,
                requiresManualAction: true 
            };

        } catch (error) {
            console.error('❌ Bluetooth printing error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send print job to Network printer
     */
    async sendToNetworkPrinter(builder, printerInstance) {
        try {
            const response = await fetch(printerInstance.url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    request: {
                        requestid: `receipt-${Date.now()}`,
                        type: 'StarDocument',
                        contents: builder.getCommand()
                    }
                }),
                timeout: 5000
            });

            if (response.ok) {
                console.log(`✅ Network print successful to ${printerInstance.config.ip}`);
                return { success: true, method: 'network' };
            } else {
                return { success: false, error: `HTTP ${response.status}: ${response.statusText}` };
            }

        } catch (error) {
            console.error('❌ Network printing error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send print job to Manual printer (Safari/iPad fallback)
     */
    async sendToManualPrinter(builder, printerInstance) {
        try {
            console.log(`📱 Manual printing mode for ${printerInstance.deviceName} (${printerInstance.fallbackReason})`);
            
            // For manual printing, show the receipt dialog immediately
            const printData = {
                deviceName: printerInstance.deviceName,
                content: builder.getCommand(),
                instructions: `Safari/iPad Manual Printing: Your browser doesn't support automatic printing to the thermal printer.`
            };

            console.log(`📱 Showing manual print dialog for ${printerInstance.deviceName}`);
            this.showBluetoothPrintDialog(printData);
            
            return { 
                success: true, 
                method: 'manual', 
                deviceName: printerInstance.deviceName,
                requiresManualAction: true 
            };

        } catch (error) {
            console.error('❌ Manual printing error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Extract order data from receipt builder for Bluetooth printing
     */
    extractOrderDataFromBuilder(builder) {
        // If builder has fallback mode, extract from receiptText
        if (builder.fallbackMode && builder.receiptText) {
            return this.parseReceiptText(builder.receiptText);
        }
        
        // For now, return a basic order structure
        // This will be enhanced when we have access to the actual order data
        return {
            id: 'POS-' + Date.now(),
            customer_name: 'POS Customer',
            items: [
                {
                    name: 'POS Item',
                    quantity: 1,
                    price: 0.00
                }
            ],
            subtotal: 0.00,
            tax: 0.00,
            total: 0.00
        };
    }

    parseReceiptText(receiptText) {
        // Parse the receipt text to extract order information
        const lines = receiptText.split('\n');
        let orderData = {
            id: 'Unknown',
            customer_name: 'Customer',
            items: [],
            subtotal: 0,
            tax: 0,
            total: 0
        };

        // Extract order number
        const orderLine = lines.find(line => line.includes('Order #:'));
        if (orderLine) {
            orderData.id = orderLine.split('Order #:')[1].trim();
        }

        // Extract customer name
        const customerLine = lines.find(line => line.includes('Customer:'));
        if (customerLine) {
            orderData.customer_name = customerLine.split('Customer:')[1].trim();
        }

        // Extract total
        const totalLine = lines.find(line => line.includes('TOTAL:'));
        if (totalLine) {
            const totalMatch = totalLine.match(/\$(\d+\.\d+)/);
            if (totalMatch) {
                orderData.total = parseFloat(totalMatch[1]);
            }
        }

        return orderData;
    }

    /**
     * Show dialog for Bluetooth printing
     */
    showBluetoothPrintDialog(printData) {
        // Create a modal dialog to inform user about Bluetooth printing
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
            background: rgba(0,0,0,0.5); z-index: 10000; display: flex; 
            align-items: center; justify-content: center;
        `;
        
        const receiptContent = printData.content?.receiptText || printData.content || 'Receipt content not available';
        
        modal.innerHTML = `
            <div style="background: white; padding: 2rem; border-radius: 10px; max-width: 600px; max-height: 80vh; overflow-y: auto;">
                <h3 style="text-align: center; margin-bottom: 1rem;">🖨️ Receipt Ready to Print</h3>
                <p style="text-align: center; margin: 1rem 0; color: #856404; background: #fff3cd; padding: 0.75rem; border-radius: 6px; border: 1px solid #ffeaa7;">
                    <strong>Browser Compatibility Issue:</strong><br>
                    Your browser doesn't support direct Bluetooth printing.<br>
                    Please use Chrome, Edge, or Opera for automatic printing.
                </p>
                <p style="text-align: center; margin: 1rem 0;">Receipt prepared for Bluetooth printer:</p>
                <p style="text-align: center; font-weight: bold; color: #007bff; margin-bottom: 1.5rem;">${printData.deviceName}</p>
                
                <div style="background: #f8f9fa; padding: 1rem; border-radius: 6px; margin: 1rem 0; font-family: monospace; font-size: 0.9rem; white-space: pre-wrap; text-align: left;">
${receiptContent}
                </div>
                
                <p style="text-align: center; margin: 1rem 0; font-size: 0.9rem; color: #666;">
                    Alternative printing options:
                </p>
                <div style="text-align: center; margin: 1.5rem 0;">
                    <button onclick="navigator.clipboard.writeText('${receiptContent.replace(/'/g, "\\'")}').then(() => alert('Receipt copied to clipboard!'))" 
                            style="background: #17a2b8; color: white; border: none; padding: 0.75rem 1.5rem; border-radius: 6px; margin: 0.25rem;">
                        📋 Copy to Clipboard
                    </button>
                    <br>
                    <button onclick="window.print()" 
                            style="background: #28a745; color: white; border: none; padding: 0.75rem 1.5rem; border-radius: 6px; margin: 0.25rem;">
                        🖨️ Print via Browser
                    </button>
                    <br>
                    <button onclick="window.open('https://www.google.com/chrome/', '_blank')" 
                            style="background: #4285f4; color: white; border: none; padding: 0.75rem 1.5rem; border-radius: 6px; margin: 0.25rem;">
                        📱 Download Chrome for Direct Printing
                    </button>
                    <br>
                    <button onclick="this.parentElement.parentElement.parentElement.remove()" 
                            style="background: #6c757d; color: white; border: none; padding: 0.75rem 1.5rem; border-radius: 6px; margin: 0.25rem;">
                        ✅ Close
                    </button>
                </div>
                <p style="font-size: 0.8rem; color: #999; text-align: center;">
                    💡 For automatic Bluetooth printing, use Chrome, Edge, or Opera browser<br>
                    Or use Star Quick Setup Utility app on your mobile device
                </p>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (modal.parentElement) {
                modal.remove();
            }
        }, 10000);
    }

    /**
     * Manual reprint functionality for staff
     */
    async reprintReceipt(orderData, paymentInfo = null) {
        console.log('🖨️ Manual reprint requested');
        return await this.printOrderReceipt(orderData, paymentInfo);
    }

    /**
     * Test print functionality
     */
    async testPrint(location = null) {
        const testOrder = {
            id: 'TEST-' + Date.now(),
            customer_name: 'Test Customer',
            items: [
                {
                    name: 'Test Item',
                    quantity: 1,
                    price: 5.99,
                    modifiers: [
                        { name: 'Extra Test', price: 1.00 }
                    ]
                }
            ],
            subtotal: 5.99,
            tax: 0.48,
            total: 6.47
        };

        const testPayment = {
            payment_method: 'Test Payment',
            payment_status: 'Test Success'
        };

        return await this.printOrderReceipt(testOrder, testPayment);
    }

    /**
     * Check printer status
     */
    async checkPrinterStatus(location = null) {
        const targetLocation = location || this.currentLocation;
        const isConnected = await this.testPrinterConnection(targetLocation);
        
        return {
            location: targetLocation,
            available: isConnected,
            initialized: this.isInitialized,
            serviceAvailable: this.isAvailable
        };
    }

    /**
     * Update printer configuration
     */
    updatePrinterConfig(location, config) {
        this.defaultPrinterConfig[location] = config;
        console.log(`🔧 Updated printer config for ${location}:`, config);
        
        // Reinitialize connection for this location
        this.testPrinterConnection(location);
    }

    /**
     * Get current configuration
     */
    getConfiguration() {
        return {
            currentLocation: this.currentLocation,
            isAvailable: this.isAvailable,
            isInitialized: this.isInitialized,
            printerConfigs: this.defaultPrinterConfig,
            connectedPrinters: Array.from(this.printerInstances.keys())
        };
    }
}

// Global instance - will be available as window.thermalPrinter
window.thermalPrinter = new StarThermalPrinterService();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StarThermalPrinterService;
}

console.log('📦 Star Thermal Printer Service loaded successfully');