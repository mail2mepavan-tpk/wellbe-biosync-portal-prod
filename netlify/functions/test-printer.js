const fetch = require('node-fetch');

exports.handler = async (event, context) => {
    // Set CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Content-Type': 'application/json'
    };

    // Handle OPTIONS request for CORS
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        };
    }

    try {
        const { ip, port = '8001', action = 'test' } = JSON.parse(event.body || '{}');
        
        // Special action for port scanning
        if (action === 'scan-ports') {
            const commonPorts = [80, 8001, 8080, 8000, 443, 631, 9100];
            const results = [];
            
            for (const testPort of commonPorts) {
                try {
                    console.log(`Testing port ${testPort} on ${ip}`);
                    const response = await fetch(`http://${ip}:${testPort}`, {
                        method: 'GET',
                        timeout: 2000
                    });
                    results.push({
                        port: testPort,
                        status: 'open',
                        httpStatus: response.status,
                        accessible: true
                    });
                } catch (error) {
                    results.push({
                        port: testPort,
                        status: 'closed',
                        error: error.message,
                        accessible: false
                    });
                }
            }
            
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    success: true,
                    message: 'Port scan completed',
                    ip: ip,
                    ports: results
                })
            };
        }
        
        if (!ip) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({
                    success: false,
                    error: 'IP address is required'
                })
            };
        }

        const printerUrl = `http://${ip}:${port}`;
        console.log(`Testing printer at ${printerUrl}`);

        if (action === 'test') {
            // First try a simple GET request to test basic connectivity
            try {
                console.log(`Testing basic connectivity to ${printerUrl}`);
                const basicResponse = await fetch(`${printerUrl}`, {
                    method: 'GET',
                    timeout: 3000
                });
                console.log(`Basic GET response: ${basicResponse.status}`);
            } catch (basicError) {
                console.log(`Basic connectivity failed: ${basicError.message}`);
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        success: false,
                        error: `Basic connectivity failed: ${basicError.message}`,
                        details: 'Printer may be offline, IP incorrect, or WebPRNT not enabled',
                        ip: ip,
                        port: port
                    })
                };
            }

            // Test WebPRNT endpoint
            const testRequest = {
                request: {
                    requestid: `server-test-${Date.now()}`,
                    type: 'StarDocument',
                    contents: 'Server Connection Test'
                }
            };

            const response = await fetch(`${printerUrl}/StarWebPRNT/SendMessage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(testRequest),
                timeout: 8000
            });

            if (response.ok) {
                const result = await response.text();
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        success: true,
                        message: `Printer at ${ip}:${port} is responding`,
                        status: response.status,
                        response: result.substring(0, 200)
                    })
                };
            } else {
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        success: false,
                        error: `Printer responded with HTTP ${response.status}`,
                        ip: ip,
                        port: port
                    })
                };
            }

        } else if (action === 'print') {
            // Send test receipt
            const testReceipt = {
                request: {
                    requestid: `server-print-${Date.now()}`,
                    type: 'StarDocument',
                    contents: `
Be Well LifeStyle Centers
Birmingham Location
Server Test Receipt
${new Date().toLocaleString()}
--------------------------------
Item: Server Connection Test
Price: $0.00
--------------------------------
Total: $0.00

✅ Server-side printer test successful!
Star Micronics MCP-31LBBKUS
IP: ${ip}:${port}

Thank you for testing!
                    `.trim()
                }
            };

            const response = await fetch(`${printerUrl}/StarWebPRNT/SendMessage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(testReceipt),
                timeout: 10000
            });

            if (response.ok) {
                const result = await response.text();
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        success: true,
                        message: `Test receipt sent to printer at ${ip}:${port}`,
                        response: result.substring(0, 200)
                    })
                };
            } else {
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        success: false,
                        error: `Print failed with HTTP ${response.status}`,
                        ip: ip,
                        port: port
                    })
                };
            }
        }

    } catch (error) {
        console.error('Printer test error:', error);
        
        let errorMessage = error.message;
        if (error.code === 'ECONNREFUSED') {
            errorMessage = 'Connection refused - printer may be offline or IP incorrect';
        } else if (error.code === 'ETIMEDOUT') {
            errorMessage = 'Connection timed out - printer not responding';
        } else if (error.code === 'ENOTFOUND') {
            errorMessage = 'Host not found - check IP address';
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: false,
                error: errorMessage,
                code: error.code
            })
        };
    }
};