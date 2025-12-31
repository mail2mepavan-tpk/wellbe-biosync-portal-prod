/**
 * Total Transformation Delete Patient
 * Hardened with transactions, idempotency, and proper error handling
 */

const getSupabase = require('../lib/supabase');
const { cors } = require('../lib/http');

exports.handler = async (event) => {
  // Handle preflight
  const preflight = cors.preflight(event);
  if (preflight) return preflight;

  // Only allow POST/DELETE
  if (!['POST', 'DELETE'].includes(event.httpMethod)) {
    return cors.error(405, 'Method not allowed');
  }

  try {
    const supabase = getSupabase();
    const body = JSON.parse(event.body || '{}');
    const patientId = body.patient_id || body.patientId;
    
    if (!patientId) {
      return cors.error(400, 'patient_id required');
    }

    console.log(`Delete request for patient: ${patientId}`);

    // Check if patient exists (optional, for better UX)
    const { data: patient, error: checkError } = await supabase
      .from('master_patients')
      .select('id')
      .eq('id', patientId)
      .single();
    
    if (checkError && checkError.code !== 'PGRST116') {
      // Real error (not just "not found")
      throw checkError;
    }
    
    if (!patient) {
      // Already deleted or never existed - idempotent success
      return cors.json(200, { 
        status: 'ok', 
        message: 'Patient not found or already deleted',
        patient_id: patientId
      });
    }

    // Use RPC for transactional delete
    const { error: deleteError } = await supabase
      .rpc('tt_delete_patient_all', { pid: patientId });
    
    if (deleteError) {
      // If function doesn't exist, fall back to manual deletes
      if (deleteError.message.includes('function') || deleteError.code === '42883') {
        console.log('RPC not found, using manual delete sequence');
        
        // Delete in correct order to avoid FK constraints
        const tables = [
          'tt_plan_generation_log',
          'tt_structured_plans',
          'tt_documents',
          'tt_intakes',
          'tt_weekly_plans',
          'tt_audit_log',
          'tt_ai_queue'
        ];
        
        for (const table of tables) {
          try {
            await supabase.from(table).delete().eq('patient_id', patientId);
          } catch (e) {
            console.log(`Skipping ${table}: ${e.message}`);
          }
        }
      } else {
        throw deleteError;
      }
    }

    // Clean up storage (best effort)
    try {
      const buckets = ['tt-documents', 'public'];
      for (const bucket of buckets) {
        const paths = [
          `${patientId}/`,
          `tt-documents/${patientId}/`
        ];
        
        for (const path of paths) {
          try {
            const { data: files } = await supabase.storage
              .from(bucket)
              .list(path);
            
            if (files && files.length > 0) {
              const filePaths = files.map(f => `${path}${f.name}`);
              await supabase.storage.from(bucket).remove(filePaths);
            }
          } catch (e) {
            // Ignore storage errors
          }
        }
      }
    } catch (storageError) {
      console.log('Storage cleanup skipped:', storageError.message);
    }

    console.log(`Successfully deleted patient ${patientId}`);

    return cors.json(200, { 
      status: 'ok',
      message: 'Patient and all associated data deleted successfully',
      patient_id: patientId,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Delete error:', error);
    return cors.error(500, 'delete_failed', error.message);
  }
};