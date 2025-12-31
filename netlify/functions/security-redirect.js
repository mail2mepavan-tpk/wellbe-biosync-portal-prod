// Security function to handle redirects and sanitize URLs
exports.handler = async (event, context) => {
    const { path, queryStringParameters } = event;
    
    // Check for malicious patterns
    const maliciousPatterns = [
        /<script/i,
        /javascript:/i,
        /onclick/i,
        /onerror/i,
        /onload/i,
        /%3Cscript/i,
        /%3E/i,
        /%3C/i,
        /\.pl$/i,
        /\.cgi$/i,
        /\.php$/i
    ];
    
    // Check if URL contains malicious content
    const fullPath = path + (queryStringParameters ? '?' + new URLSearchParams(queryStringParameters).toString() : '');
    
    for (const pattern of maliciousPatterns) {
        if (pattern.test(fullPath)) {
            // Redirect to home page if malicious content detected
            return {
                statusCode: 301,
                headers: {
                    Location: 'https://bewelllifestylecenters.com/',
                    'X-XSS-Protection': '1; mode=block',
                    'X-Content-Type-Options': 'nosniff'
                }
            };
        }
    }
    
    // Safe redirect
    return {
        statusCode: 301,
        headers: {
            Location: `https://bewelllifestylecenters.com${path}`,
            'X-XSS-Protection': '1; mode=block',
            'X-Content-Type-Options': 'nosniff'
        }
    };
};