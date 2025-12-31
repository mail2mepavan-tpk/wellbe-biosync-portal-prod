/**
 * Be Well Reserve™ Card Number Generator
 * Generates valid 16-digit card numbers in format: 6034 XXXX XXXX XXXX
 * 
 * This is a standalone utility - does not modify any existing data
 * 100% safe to add - only creates new numbers when explicitly called
 */

/**
 * Generate a random Be Well Reserve card number
 * @returns {string} 16-digit card number (no spaces)
 */
function generateWalletNumber() {
    // Fixed prefix for Be Well Reserve cards
    const prefix = '6034';
    
    // Generate 12 random digits
    let randomDigits = '';
    for (let i = 0; i < 12; i++) {
        randomDigits += Math.floor(Math.random() * 10).toString();
    }
    
    return prefix + randomDigits;
}

/**
 * Format wallet number for display (adds spaces)
 * @param {string} number - 16-digit number
 * @returns {string} Formatted as "6034 XXXX XXXX XXXX"
 */
function formatWalletNumber(number) {
    if (!number || number.length !== 16) return number || '';
    return number.match(/.{1,4}/g).join(' ');
}

/**
 * Mask wallet number for security
 * @param {string} number - 16-digit number
 * @returns {string} Masked as "6034 **** **** 5678"
 */
function maskWalletNumber(number) {
    if (!number || number.length !== 16) return number || '';
    return formatWalletNumber(
        number.substring(0, 4) + 
        '********' + 
        number.substring(12)
    );
}

/**
 * Validate wallet number format
 * @param {string} number - Number to validate
 * @returns {boolean} True if valid Be Well Reserve number
 */
function isValidWalletNumber(number) {
    // Remove any spaces
    const clean = (number || '').replace(/\s/g, '');
    
    // Must be 16 digits starting with 6034
    return /^6034\d{12}$/.test(clean);
}

/**
 * Generate multiple unique wallet numbers
 * @param {number} count - Number of unique numbers to generate
 * @returns {string[]} Array of unique wallet numbers
 */
function generateUniqueWalletNumbers(count) {
    const numbers = new Set();
    
    while (numbers.size < count) {
        numbers.add(generateWalletNumber());
    }
    
    return Array.from(numbers);
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        generateWalletNumber,
        formatWalletNumber,
        maskWalletNumber,
        isValidWalletNumber,
        generateUniqueWalletNumbers
    };
}

// Make available globally in browser
if (typeof window !== 'undefined') {
    window.WalletNumberGenerator = {
        generate: generateWalletNumber,
        format: formatWalletNumber,
        mask: maskWalletNumber,
        validate: isValidWalletNumber,
        generateMultiple: generateUniqueWalletNumbers
    };
}