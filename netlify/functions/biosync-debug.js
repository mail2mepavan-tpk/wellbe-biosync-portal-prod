/**
 * BioSync Debug Handler - Diagnostic version to identify 500 errors
 */

exports.handler = async (event, context) => {
  const diagnostics = {
    timestamp: new Date().toISOString(),
    method: event.httpMethod,
    url: event.path,
    headers: event.headers,
    environment: {}
  };

  try {
    // Check environment variables
    diagnostics.environment = {
      SUPABASE_URL: !!process.env.SUPABASE_URL,
      SUPABASE_SERVICE_KEY: !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY),
      SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      SUPABASE_ANON_KEY: !!process.env.SUPABASE_ANON_KEY,
      EMAIL_PASS: !!process.env.EMAIL_PASS,
      BIOSYNC_DIAGNOSTIC: process.env.BIOSYNC_DIAGNOSTIC,
      REQUIRE_FINAL_SUBMIT: process.env.REQUIRE_FINAL_SUBMIT
    };

    // Test basic dependencies
    try {
      const nodemailer = require('nodemailer');
      diagnostics.nodemailer = 'OK';
    } catch (e) {
      diagnostics.nodemailer = 'MISSING: ' + e.message;
    }

    try {
      const { createClient } = require('@supabase/supabase-js');
      diagnostics.supabase = 'OK';
    } catch (e) {
      diagnostics.supabase = 'MISSING: ' + e.message;
    }

    try {
      const { buildSafetyJSON } = require('../../lib/safety-gates-strict');
      diagnostics.safetyGates = 'OK';
    } catch (e) {
      diagnostics.safetyGates = 'MISSING: ' + e.message;
    }

    try {
      const { analyzeAndRecommendLabs } = require('./biosync-lab-recommendations');
      diagnostics.labRecommendations = 'OK';
    } catch (e) {
      diagnostics.labRecommendations = 'MISSING: ' + e.message;
    }

    // Test Supabase connection if keys exist
    if (process.env.SUPABASE_URL && ((process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY)) {
      try {
        const { createClient } = require('@supabase/supabase-js');
        const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                           process.env.SUPABASE_SERVICE_ROLE_KEY || 
                           process.env.SUPABASE_ANON_KEY;
        
        const supabase = createClient(process.env.SUPABASE_URL, supabaseKey);
        
        // Test a simple query
        const { data, error } = await supabase
          .from('biosync_reports')
          .select('id')
          .limit(1);
        
        if (error) {
          diagnostics.supabaseConnection = 'ERROR: ' + error.message;
        } else {
          diagnostics.supabaseConnection = 'OK';
        }
      } catch (e) {
        diagnostics.supabaseConnection = 'FAILED: ' + e.message;
      }
    } else {
      diagnostics.supabaseConnection = 'NO_CREDENTIALS';
    }

    // If this is a POST request, try to parse the body
    if (event.httpMethod === 'POST') {
      try {
        const body = JSON.parse(event.body || '{}');
        diagnostics.bodyParsing = 'OK';
        diagnostics.bodyKeys = Object.keys(body);
        diagnostics.hasBasicFields = {
          name: !!(body.name || body.first_name),
          email: !!body.email,
          services: !!(body.services || body['services[]'])
        };
      } catch (e) {
        diagnostics.bodyParsing = 'FAILED: ' + e.message;
        diagnostics.rawBody = event.body?.substring(0, 100) + '...';
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'BioSync Debug Handler',
        diagnostics,
        suggestion: 'Check environment variables and dependencies'
      }, null, 2)
    };

  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Debug handler failed',
        error: error.message,
        stack: error.stack,
        diagnostics
      }, null, 2)
    };
  }
};