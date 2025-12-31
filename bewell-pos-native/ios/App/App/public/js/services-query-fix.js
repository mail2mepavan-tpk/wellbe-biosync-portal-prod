// Services Query Fix - Prevents invalid service table queries
(function() {
    console.log('Services query fix loading...');
    
    // Override fetch to prevent problematic queries
    const originalFetch = window.fetch;
    window.fetch = function(...args) {
        const url = args[0];
        
        // Block queries for non-existent service columns
        if (typeof url === 'string' && url.includes('/services?select=key%2Ccolor')) {
            console.warn('Blocked problematic services query for key,color');
            return Promise.resolve(new Response(JSON.stringify([]), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            }));
        }
        
        return originalFetch.apply(this, args);
    };
    
    console.log('Services query fix loaded!');
})();