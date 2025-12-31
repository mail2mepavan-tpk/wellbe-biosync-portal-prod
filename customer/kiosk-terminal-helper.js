// Terminal Connection Helper for Kiosk
// This helps handle "reader busy" errors more gracefully

window.TerminalHelper = {
    // Retry connection with exponential backoff
    async connectWithRetry(terminal, reader, maxAttempts = 5) {
        console.log('Starting connection with retry logic...');
        
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                console.log(`Connection attempt ${attempt}/${maxAttempts}...`);
                
                const connectResult = await terminal.connectReader(reader);
                
                if (!connectResult.error) {
                    console.log('Successfully connected!');
                    return { success: true, reader: connectResult.reader };
                }
                
                console.error(`Attempt ${attempt} failed:`, connectResult.error);
                
                // Handle specific errors
                if (connectResult.error.code === 'reader_busy') {
                    if (attempt < maxAttempts) {
                        // Wait longer each time (2s, 4s, 6s, 8s)
                        const waitTime = attempt * 2000;
                        console.log(`Reader busy, waiting ${waitTime/1000} seconds...`);
                        await new Promise(resolve => setTimeout(resolve, waitTime));
                        continue;
                    }
                    return { 
                        success: false, 
                        error: 'Reader is in use. Please close the Stripe Dashboard app and try again.' 
                    };
                }
                
                // For other errors, fail immediately
                return { 
                    success: false, 
                    error: connectResult.error.message || 'Connection failed' 
                };
                
            } catch (error) {
                console.error(`Unexpected error in attempt ${attempt}:`, error);
                if (attempt === maxAttempts) {
                    return { 
                        success: false, 
                        error: error.message || 'Connection failed' 
                    };
                }
            }
        }
        
        return { 
            success: false, 
            error: 'Failed to connect after ' + maxAttempts + ' attempts' 
        };
    },
    
    // Force disconnect and reconnect
    async forceReconnect(terminal, location) {
        console.log('Attempting force reconnect...');
        
        try {
            // Try to disconnect first
            try {
                await terminal.disconnectReader();
                console.log('Disconnected existing reader');
            } catch (e) {
                console.log('No reader to disconnect');
            }
            
            // Wait a moment
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // Discover readers again
            const discoverResult = await terminal.discoverReaders({ simulated: false });
            
            if (discoverResult.error) {
                throw new Error(discoverResult.error.message);
            }
            
            if (discoverResult.discoveredReaders.length === 0) {
                throw new Error('No readers found');
            }
            
            // Try to connect with retry
            const reader = discoverResult.discoveredReaders[0];
            const connectResult = await this.connectWithRetry(terminal, reader);
            
            return connectResult;
            
        } catch (error) {
            return { 
                success: false, 
                error: error.message || 'Force reconnect failed' 
            };
        }
    },
    
    // Check if we should show manual payment as fallback
    shouldShowManualFallback(error) {
        if (!error) return false;
        
        const fallbackErrors = [
            'reader_busy',
            'reader_offline',
            'no readers found',
            'connection failed'
        ];
        
        return fallbackErrors.some(e => 
            error.toLowerCase().includes(e)
        );
    }
};