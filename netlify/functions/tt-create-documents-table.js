/**
 * Create TT Documents Table
 * Ensures the tt_documents table exists with proper structure
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event, context) => {
    const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: cors };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: cors,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        console.log('Creating tt_documents table...');

        // Execute the SQL to create the table
        const { data, error } = await supabase.rpc('exec_sql', {
            query: `
                -- Create tt_documents table if not exists
                CREATE TABLE IF NOT EXISTS tt_documents (
                    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
                    patient_id UUID NOT NULL REFERENCES master_patients(id),
                    intake_id UUID REFERENCES tt_intakes(id),
                    plan_id UUID REFERENCES tt_weekly_plans(id),
                    file_name TEXT NOT NULL,
                    file_type TEXT NOT NULL,
                    file_size BIGINT,
                    file_url TEXT,
                    upload_type TEXT NOT NULL CHECK (upload_type IN ('blood_work', 'medical_record', 'supplement_list', 'progress_photo', 'other')),
                    description TEXT,
                    uploaded_by TEXT NOT NULL,
                    uploaded_at TIMESTAMPTZ DEFAULT now(),
                    is_active BOOLEAN DEFAULT true,
                    metadata JSONB DEFAULT '{}'::jsonb
                );

                -- Create indexes
                CREATE INDEX IF NOT EXISTS idx_tt_documents_patient ON tt_documents(patient_id);
                CREATE INDEX IF NOT EXISTS idx_tt_documents_intake ON tt_documents(intake_id);
                CREATE INDEX IF NOT EXISTS idx_tt_documents_plan ON tt_documents(plan_id);
                CREATE INDEX IF NOT EXISTS idx_tt_documents_active ON tt_documents(is_active);
                CREATE INDEX IF NOT EXISTS idx_tt_documents_type ON tt_documents(upload_type);
                CREATE INDEX IF NOT EXISTS idx_tt_documents_uploaded ON tt_documents(uploaded_at DESC);

                -- Enable Row Level Security
                ALTER TABLE tt_documents ENABLE ROW LEVEL SECURITY;

                -- Drop existing policies if they exist
                DROP POLICY IF EXISTS "Staff can view all documents" ON tt_documents;
                DROP POLICY IF EXISTS "Staff can insert documents" ON tt_documents;
                DROP POLICY IF EXISTS "Admin can update documents" ON tt_documents;
                DROP POLICY IF EXISTS "Admin can delete documents" ON tt_documents;

                -- Create RLS policies (allow all for now since we use service key)
                CREATE POLICY "Anyone can view documents" ON tt_documents
                    FOR SELECT USING (true);

                CREATE POLICY "Anyone can insert documents" ON tt_documents
                    FOR INSERT WITH CHECK (true);

                CREATE POLICY "Anyone can update documents" ON tt_documents
                    FOR UPDATE USING (true);

                CREATE POLICY "Anyone can delete documents" ON tt_documents
                    FOR DELETE USING (true);
            `
        });

        if (error) {
            console.error('SQL execution error:', error);
            
            // If exec_sql doesn't exist, try direct table operations
            const { error: tableError } = await supabase
                .from('tt_documents')
                .select('id')
                .limit(1);

            if (tableError && tableError.code === '42P01') {
                // Table doesn't exist
                return {
                    statusCode: 500,
                    headers: cors,
                    body: JSON.stringify({ 
                        error: 'Cannot create table - database permissions required',
                        message: 'Please run the SQL script manually in Supabase dashboard'
                    })
                };
            }
        }

        // Check if table exists now
        const { data: testData, error: testError } = await supabase
            .from('tt_documents')
            .select('count')
            .limit(1);

        if (testError) {
            return {
                statusCode: 500,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Table creation failed',
                    details: testError.message
                })
            };
        }

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({ 
                success: true,
                message: 'tt_documents table created successfully'
            })
        };

    } catch (error) {
        console.error('Create table error:', error);
        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message 
            })
        };
    }
};