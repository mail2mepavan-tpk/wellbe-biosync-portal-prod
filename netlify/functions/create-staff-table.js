// Create staff_users table automatically
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    try {
        // Create the staff_users table
        const createTableSQL = `
            CREATE TABLE IF NOT EXISTS staff_users (
                id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                full_name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                role VARCHAR(50) NOT NULL DEFAULT 'staff',
                location VARCHAR(100) DEFAULT 'all',
                active BOOLEAN DEFAULT true,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW(),
                last_login TIMESTAMPTZ
            );
            
            CREATE INDEX IF NOT EXISTS idx_staff_users_username ON staff_users(username);
            CREATE INDEX IF NOT EXISTS idx_staff_users_email ON staff_users(email);
            CREATE INDEX IF NOT EXISTS idx_staff_users_active ON staff_users(active);
        `;

        await supabase.rpc('exec_sql', { sql: createTableSQL });

        // Insert existing users
        const { data: existingUsers, error: checkError } = await supabase
            .from('staff_users')
            .select('username')
            .limit(1);

        if (checkError && checkError.code === '42P01') {
            // Table doesn't exist, let's use direct SQL
            const insertSQL = `
                INSERT INTO staff_users (username, password_hash, full_name, email, role, active) VALUES
                ('scozzetto', '$Silco6$7', 'Silvio Cozzetto', 'scozzetto@bewelllifestylecenters.com', 'admin', true),
                ('bhamfront', '$Be7926570', 'Birmingham Front Desk', 'birmingham@bewelllifestylecenters.com', 'admin', true),
                ('rmoss', 'Rachel123', 'R. Moss', 'rmoss@bewelllifestylecenters.com', 'staff', true),
                ('cbailey', 'Carl123', 'Carl Bailey', 'cbailey@bewelllifestylecenters.com', 'staff', true)
                ON CONFLICT (username) DO UPDATE SET
                    password_hash = EXCLUDED.password_hash,
                    full_name = EXCLUDED.full_name,
                    email = EXCLUDED.email,
                    role = EXCLUDED.role,
                    active = EXCLUDED.active,
                    updated_at = NOW();
            `;
            
            await supabase.rpc('exec_sql', { sql: insertSQL });
        }

        // Create authentication function
        const functionSQL = `
            CREATE OR REPLACE FUNCTION authenticate_staff_user(
                input_username VARCHAR(50),
                input_password VARCHAR(255)
            )
            RETURNS TABLE(
                id UUID,
                username VARCHAR(50),
                full_name VARCHAR(255),
                email VARCHAR(255),
                role VARCHAR(50),
                location VARCHAR(100),
                active BOOLEAN
            ) 
            LANGUAGE plpgsql
            SECURITY DEFINER
            AS $$
            BEGIN
                UPDATE staff_users 
                SET last_login = NOW() 
                WHERE staff_users.username = input_username 
                  AND staff_users.password_hash = input_password 
                  AND staff_users.active = true;
                
                RETURN QUERY
                SELECT 
                    staff_users.id,
                    staff_users.username,
                    staff_users.full_name,
                    staff_users.email,
                    staff_users.role,
                    staff_users.location,
                    staff_users.active
                FROM staff_users
                WHERE staff_users.username = input_username 
                  AND staff_users.password_hash = input_password 
                  AND staff_users.active = true;
            END;
            $$;
        `;

        await supabase.rpc('exec_sql', { sql: functionSQL });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: 'Staff users table created successfully with all users'
            })
        };

    } catch (error) {
        console.error('Table creation error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};