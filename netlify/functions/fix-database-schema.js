const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseServiceKey) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Missing environment variables' })
        };
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    try {
        const results = {
            notesColumn: false,
            auditTable: false,
            errors: []
        };

        // Step 1: Check if notes column exists
        const { data: columnsData, error: columnsError } = await supabase
            .from('master_patients')
            .select('notes')
            .limit(1);

        if (columnsError && columnsError.message.includes('column')) {
            // Column doesn't exist, try to add it
            console.log('Notes column missing, attempting to add...');
            
            // Since we can't run ALTER TABLE directly, we'll return instructions
            results.errors.push('Notes column needs to be added manually via Supabase dashboard');
            results.notesColumn = false;
        } else {
            results.notesColumn = true;
        }

        // Step 2: Check if patient_audit_logs table exists
        const { error: auditError } = await supabase
            .from('patient_audit_logs')
            .select('*')
            .limit(1);

        if (auditError && (auditError.code === '42P01' || auditError.message.includes('relation'))) {
            // Table doesn't exist
            results.errors.push('patient_audit_logs table needs to be created manually via Supabase dashboard');
            results.auditTable = false;
        } else {
            results.auditTable = true;
        }

        // Provide SQL scripts for manual execution
        const sqlScripts = {
            addNotesColumn: `
-- Add notes column to master_patients table
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS notes TEXT;`,
            createAuditTable: `
-- Create patient_audit_logs table
CREATE TABLE IF NOT EXISTS patient_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user TEXT,
    action TEXT,
    "patientId" TEXT,
    details JSONB,
    ip TEXT,
    "userAgent" TEXT,
    "sessionId" TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_patient_audit_logs_timestamp ON patient_audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_patient_audit_logs_patient_id ON patient_audit_logs("patientId");

-- Enable RLS
ALTER TABLE patient_audit_logs ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Allow all operations" ON patient_audit_logs
FOR ALL USING (true) WITH CHECK (true);

-- Grant permissions
GRANT ALL ON patient_audit_logs TO authenticated;
GRANT ALL ON patient_audit_logs TO anon;`
        };

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: true,
                results,
                sqlScripts,
                message: results.errors.length > 0 
                    ? 'Manual intervention required. Please run the provided SQL scripts in Supabase SQL Editor.'
                    : 'All database components are properly configured.'
            })
        };

    } catch (error) {
        console.error('Database fix error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: error.message,
                details: 'An unexpected error occurred while checking the database schema.'
            })
        };
    }
};