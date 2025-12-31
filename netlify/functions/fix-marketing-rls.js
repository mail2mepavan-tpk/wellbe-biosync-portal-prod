const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Initialize Supabase admin client with service role key
        const supabaseUrl = process.env.VITE_SUPABASE_URL;
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
        
        if (!supabaseServiceKey) {
            throw new Error('Service role key not configured');
        }

        const supabase = createClient(supabaseUrl, supabaseServiceKey);

        // Execute the RLS policy updates
        const queries = [
            // Enable RLS
            'ALTER TABLE marketing_campaigns ENABLE ROW LEVEL SECURITY',
            
            // Drop existing policies
            'DROP POLICY IF EXISTS "Users can view all campaigns" ON marketing_campaigns',
            'DROP POLICY IF EXISTS "Users can create campaigns" ON marketing_campaigns',
            'DROP POLICY IF EXISTS "Users can update their own campaigns" ON marketing_campaigns',
            'DROP POLICY IF EXISTS "Managers can update any campaign" ON marketing_campaigns',
            'DROP POLICY IF EXISTS "Managers can delete campaigns" ON marketing_campaigns',
            
            // Create new policies
            'CREATE POLICY "Anyone can view campaigns" ON marketing_campaigns FOR SELECT USING (true)',
            
            'CREATE POLICY "Authenticated users can create campaigns" ON marketing_campaigns FOR INSERT WITH CHECK (auth.uid() IS NOT NULL)',
            
            `CREATE POLICY "Users can update own campaigns" ON marketing_campaigns FOR UPDATE USING (
                auth.uid() IS NOT NULL AND 
                (created_by = auth.jwt() ->> 'email' OR auth.jwt() ->> 'role' IN ('management', 'admin'))
            )`,
            
            `CREATE POLICY "Users can delete own campaigns" ON marketing_campaigns FOR DELETE USING (
                auth.uid() IS NOT NULL AND 
                (created_by = auth.jwt() ->> 'email' OR auth.jwt() ->> 'role' IN ('management', 'admin'))
            )`
        ];

        // Execute each query
        for (const query of queries) {
            const { error } = await supabase.rpc('exec_sql', { sql: query });
            if (error) {
                console.error(`Error executing: ${query}`, error);
                throw error;
            }
        }

        // Verify the policies were created
        const { data: policies, error: verifyError } = await supabase.rpc('exec_sql', {
            sql: `SELECT schemaname, tablename, policyname, permissive, roles, cmd 
                  FROM pg_policies 
                  WHERE tablename = 'marketing_campaigns'`
        });

        if (verifyError) {
            throw verifyError;
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                success: true,
                message: 'RLS policies updated successfully',
                policies: policies
            })
        };

    } catch (error) {
        console.error('Error updating RLS policies:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: 'Failed to update RLS policies',
                details: error.message
            })
        };
    }
};