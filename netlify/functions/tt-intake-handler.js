/**
 * Alias for tt-intake-handler-enhanced.js
 * Enhanced version with master patient integration
 */
exports.handler = async (event, context) => {
  const enhanced = require('./tt-intake-handler-enhanced.js');
  return enhanced.handler(event, context);
};