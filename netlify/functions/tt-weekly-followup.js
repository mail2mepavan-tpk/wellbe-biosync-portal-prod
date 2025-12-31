/**
 * Alias for tt-weekly-followup-simple.js
 * Using simplified version for comprehensive form testing
 */
exports.handler = async (event, context) => {
  const simple = require('./tt-weekly-followup-simple.js');
  return simple.handler(event, context);
};