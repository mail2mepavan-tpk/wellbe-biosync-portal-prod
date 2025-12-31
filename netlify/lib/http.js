/**
 * Shared HTTP utilities for Netlify functions
 * Handles CORS, preflight, and response formatting
 */

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com').split(',');

exports.cors = {
  headers: {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.join(' '),
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS,DELETE',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400', // 24 hours
  },
  
  preflight(event) {
    if (event.httpMethod === 'OPTIONS') {
      return { 
        statusCode: 204, 
        headers: this.headers, 
        body: '' 
      };
    }
    return null;
  },
  
  json(status, body) { 
    return { 
      statusCode: status, 
      headers: {
        ...this.headers,
        'Content-Type': 'application/json'
      }, 
      body: JSON.stringify(body) 
    }; 
  },
  
  error(status, message, detail = null) {
    const errorBody = { error: message };
    if (detail) errorBody.detail = detail;
    return this.json(status, errorBody);
  }
};