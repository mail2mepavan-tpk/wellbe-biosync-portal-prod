/**
 * BioSync Intake Handler - Unified with Master Patient System
 * Ensures all BioSync submissions use the master client_id
 */

const nodemailer = require('nodemailer');
const { createClient } = require('@supabase/supabase-js');
const { 
  buildSafetyJSON, 
  generateSafetyHTML, 
  violatesSafetyContract 
} = require('../../lib/safety-gates-strict');
const { analyzeAndRecommendLabs, generateServiceRecommendations } = require('./biosync-lab-recommendations');

// Initialize Supabase
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                   process.env.SUPABASE_SERVICE_ROLE_KEY || 
                   process.env.SUPABASE_ANON_KEY;

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  supabaseKey || ''
);

// Import the original handler
const originalHandler = require('./biosync-intake-handler');

exports.handler = async (event, context) => {
  // Add pre-processing to ensure master patient integration
  if (event.httpMethod === 'POST') {
    try {
      const formData = JSON.parse(event.body);
      
      // Step 1: Find or create master patient record
      const { data: masterResult, error: masterError } = await supabase
        .rpc('get_or_create_master_patient', {
          p_email: formData.email,
          p_phone: formData.mobile_phone || formData.phone,
          p_first_name: formData.first_name,
          p_last_name: formData.last_name,
          p_source: 'biosync'
        });

      if (masterError) {
        console.error('Error with master patient lookup:', masterError);
        // Continue anyway - let original handler deal with it
      } else if (masterResult && masterResult.length > 0) {
        const masterPatient = masterResult[0];
        console.log('Master patient found/created:', masterPatient.client_id);
        
        // Enhance form data with master patient info
        formData.master_patient_id = masterPatient.id;
        formData.master_client_id = masterPatient.client_id;
        
        // Update the body with enhanced data
        event.body = JSON.stringify(formData);
      }
    } catch (error) {
      console.error('Pre-processing error:', error);
      // Continue with original request
    }
  }
  
  // Call the original handler
  const result = await originalHandler.handler(event, context);
  
  // Post-process to ensure BioSync patient is linked to master
  if (event.httpMethod === 'POST' && result.statusCode === 200) {
    try {
      const responseBody = JSON.parse(result.body);
      
      if (responseBody.report_id) {
        // Update BioSync report with master client_id
        const formData = JSON.parse(event.body);
        
        if (formData.master_client_id) {
          await supabase
            .from('biosync_reports')
            .update({ master_client_id: formData.master_client_id })
            .eq('id', responseBody.report_id);
            
          console.log('Updated BioSync report with master client_id:', formData.master_client_id);
        }
        
        // Ensure BioSync patient record is linked
        if (responseBody.patient_id && formData.master_patient_id) {
          await supabase
            .from('biosync_patients')
            .update({ 
              master_patient_id: formData.master_patient_id,
              master_client_id: formData.master_client_id
            })
            .eq('id', responseBody.patient_id);
            
          console.log('Linked BioSync patient to master:', formData.master_client_id);
        }
      }
    } catch (error) {
      console.error('Post-processing error:', error);
      // Don't fail the request
    }
  }
  
  return result;
};