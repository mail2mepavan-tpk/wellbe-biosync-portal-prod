// Be Well Reserve™ Card Utilities
// Handles wallet number generation and validation

const crypto = require('crypto');

/**
 * Generates a 16-digit Be Well Reserve card number
 * Format: 6034 XXXX XXXX XXXX
 * - 6034: Be Well Reserve BIN-style prefix
 * - XXXX XXXX XXXX: 12 random digits
 * @returns {string} 16-digit wallet number (no spaces)
 */
function generateWalletNumber() {
  // Fixed prefix
  const prefix = '6034';
  
  // Generate 12 random digits
  const randomDigits = crypto.randomInt(0, 999999999999).toString().padStart(12, '0');
  
  // Combine without spaces
  const walletNumber = prefix + randomDigits;
  
  return walletNumber;
}

/**
 * Formats wallet number for display
 * @param {string} walletNumber - 16-digit number
 * @returns {string} Formatted as "6034 8XXX XXXX XXXX"
 */
function formatWalletNumber(walletNumber) {
  if (!walletNumber || walletNumber.length !== 16) {
    return walletNumber;
  }
  
  return walletNumber.match(/.{1,4}/g).join(' ');
}

/**
 * Masks wallet number for security
 * @param {string} walletNumber - 16-digit number
 * @returns {string} Masked as "6034 **** **** 1234"
 */
function maskWalletNumber(walletNumber) {
  if (!walletNumber || walletNumber.length !== 16) {
    return walletNumber;
  }
  
  const firstFour = walletNumber.substring(0, 4);
  const lastFour = walletNumber.substring(12);
  
  return `${firstFour} **** **** ${lastFour}`;
}

/**
 * Validates wallet number format
 * @param {string} walletNumber - Number to validate
 * @returns {boolean} True if valid format
 */
function isValidWalletNumber(walletNumber) {
  // Remove any spaces
  const cleaned = walletNumber.replace(/\s/g, '');
  
  // Check length
  if (cleaned.length !== 16) {
    return false;
  }
  
  // Check if all digits
  if (!/^\d+$/.test(cleaned)) {
    return false;
  }
  
  // Check prefix
  if (!cleaned.startsWith('6034')) {
    return false;
  }
  
  // No longer enforce specific digits after the prefix
  // This allows any valid 16-digit number starting with 6034
  
  return true;
}

/**
 * Validates PIN format
 * @param {string} pin - PIN to validate
 * @returns {boolean} True if valid format (4-6 digits)
 */
function isValidPIN(pin) {
  if (!pin || typeof pin !== 'string') {
    return false;
  }
  
  // Check length (4-6 digits)
  if (pin.length < 4 || pin.length > 6) {
    return false;
  }
  
  // Check if all digits
  if (!/^\d+$/.test(pin)) {
    return false;
  }
  
  return true;
}

module.exports = {
  generateWalletNumber,
  formatWalletNumber,
  maskWalletNumber,
  isValidWalletNumber,
  isValidPIN
};