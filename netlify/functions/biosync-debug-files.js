/**
 * BioSync Debug Files
 * Debug endpoint to check file submissions and storage
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || 
                   process.env.SUPABASE_SERVICE_ROLE_KEY || 
                   process.env.SUPABASE_ANON_KEY;

const supabase = createClient(
  process.env.SUPABASE_URL || '',
  supabaseKey || ''
);

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405, 
      body: JSON.stringify({ error: 'Method Not Allowed' }) 
    };
  }

  try {
    const { submission_id, report_id } = JSON.parse(event.body);
    
    console.log('Debugging files for:', { submission_id, report_id });
    
    // Get the report
    const { data: report, error: reportError } = await supabase
      .from('biosync_reports')
      .select('*')
      .or(`id.eq.${report_id || 'null'},submission_id.eq.${submission_id || 'null'}`)
      .single();
    
    if (reportError) {
      console.error('Report error:', reportError);
      return {
        statusCode: 404,
        body: JSON.stringify({ error: 'Report not found' })
      };
    }
    
    // Check biosync_files table
    const { data: dbFiles, error: filesError } = await supabase
      .from('biosync_files')
      .select('*')
      .or(`report_id.eq.${report.id},submission_id.eq.${report.submission_id || submission_id || 'null'}`);
    
    // Extract file references from form_data
    const formData = report.form_data || {};
    const fileReferences = {
      uploads: formData.uploads || [],
      health_blood_work: formData.health?.blood_work_uploads || [],
      health_medical: formData.health?.medical_records_uploads || [],
      blood_work_file: formData.blood_work_file,
      insurance_card_file: formData.insurance_card_file,
      license_file: formData.license_file,
      id_document_file: formData.id_document_file,
      // Check other possible locations
      files: formData.files || [],
      attachments: formData.attachments || [],
      documents: formData.documents || []
    };
    
    // Count total files found
    let totalFilesInForm = 0;
    Object.entries(fileReferences).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        totalFilesInForm += value.length;
      } else if (value) {
        totalFilesInForm += 1;
      }
    });
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        report: {
          id: report.id,
          submission_id: report.submission_id,
          patient_name: report.patient_name,
          created_at: report.created_at,
          status: report.report_status
        },
        files_in_database: {
          count: dbFiles?.length || 0,
          files: dbFiles || []
        },
        files_in_form_data: {
          total_count: totalFilesInForm,
          references: fileReferences,
          form_data_keys: Object.keys(formData)
        },
        debug_info: {
          checked_submission_id: submission_id || report.submission_id,
          checked_report_id: report_id || report.id,
          form_data_sample: JSON.stringify(formData).substring(0, 500) + '...'
        }
      }, null, 2)
    };
    
  } catch (error) {
    console.error('Debug error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: 'Internal server error',
        details: error.message
      })
    };
  }
};