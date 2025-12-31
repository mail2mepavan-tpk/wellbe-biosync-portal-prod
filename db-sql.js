#!/usr/bin/env node
/**
 * Database SQL Executor
 * Execute raw SQL against Supabase database using PostgREST API
 * 
 * Usage:
 *   node db-sql.js -f sql/script.sql
 *   node db-sql.js -q "SELECT COUNT(*) FROM users"
 *   node db-sql.js --interactive
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Supabase configuration
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_KEY) {
    console.error('❌ Error: SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY environment variable is required');
    console.error('');
    console.error('For executing SQL, you need the service role key:');
    console.error('  export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"');
    console.error('');
    console.error('Get this from your Supabase Dashboard > Settings > API');
    process.exit(1);
}

/**
 * Execute SQL using Supabase SQL endpoint
 */
async function executeSQL(sql) {
    try {
        console.log('🔄 Executing SQL...');
        
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${SUPABASE_KEY}`,
                'apikey': SUPABASE_KEY
            },
            body: JSON.stringify({ sql })
        });

        if (!response.ok) {
            console.error('❌ HTTP Error:', response.status, response.statusText);
            const errorText = await response.text();
            console.error('Response:', errorText);
            return false;
        }

        const result = await response.json();
        
        console.log('✅ SQL executed successfully');
        
        if (Array.isArray(result) && result.length > 0) {
            console.log(`📊 Results (${result.length} rows):`);
            console.table(result);
        } else if (result) {
            console.log('📊 Result:', result);
        } else {
            console.log('✅ Query executed (no data returned)');
        }
        
        return true;
    } catch (err) {
        console.error('❌ Execution Error:', err.message);
        return false;
    }
}

/**
 * Alternative: Execute SQL using custom function approach
 */
async function executeSQLDirect(sql) {
    try {
        console.log('🔄 Executing SQL via direct query...');
        
        // For simple SELECT queries, we can use the REST API directly
        if (sql.trim().toLowerCase().startsWith('select')) {
            console.log('📝 Note: For complex SQL, consider using the Supabase SQL Editor instead');
        }
        
        // Create a temporary function or use existing utilities
        const { createClient } = require('@supabase/supabase-js');
        const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
        
        // Try to execute as a simple query first
        if (sql.trim().toLowerCase().startsWith('select count(*)')) {
            // Extract table name for count queries
            const match = sql.match(/from\s+(\w+)/i);
            if (match) {
                const tableName = match[1];
                const { count, error } = await supabase
                    .from(tableName)
                    .select('*', { count: 'exact', head: true });
                
                if (error) {
                    console.error('❌ Query failed:', error.message);
                    return false;
                }
                
                console.log(`📊 Count result: ${count}`);
                return true;
            }
        }
        
        console.log('⚠️  Complex SQL queries require using the Supabase SQL Editor');
        console.log('📖 Instructions:');
        console.log('1. Go to https://supabase.com/dashboard');
        console.log('2. Select your project');
        console.log('3. Navigate to SQL Editor');
        console.log('4. Paste and run your SQL there');
        
        return false;
    } catch (err) {
        console.error('❌ Error:', err.message);
        return false;
    }
}

/**
 * Execute SQL from file
 */
async function executeFile(filePath) {
    try {
        const fullPath = path.resolve(filePath);
        if (!fs.existsSync(fullPath)) {
            console.error('❌ File not found:', fullPath);
            return false;
        }
        
        console.log('📂 Reading SQL file:', fullPath);
        const sql = fs.readFileSync(fullPath, 'utf8');
        
        if (!sql.trim()) {
            console.error('❌ SQL file is empty');
            return false;
        }
        
        console.log('📄 SQL Content:');
        console.log(sql.substring(0, 200) + (sql.length > 200 ? '...' : ''));
        console.log('');
        
        return await executeSQLDirect(sql);
    } catch (err) {
        console.error('❌ File read error:', err.message);
        return false;
    }
}

/**
 * Interactive mode
 */
async function interactiveMode() {
    console.log('🚀 Interactive SQL mode');
    console.log('⚠️  Note: For complex DDL/DML operations, use Supabase SQL Editor');
    console.log('📖 Type "help" for commands, "exit" to quit');
    
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        prompt: 'SQL> '
    });

    rl.prompt();

    rl.on('line', async (line) => {
        const command = line.trim();
        
        if (command === 'exit' || command === 'quit') {
            console.log('👋 Goodbye!');
            rl.close();
            return;
        }
        
        if (command === 'help') {
            console.log('');
            console.log('Available commands:');
            console.log('  help     - Show this help');
            console.log('  exit     - Exit interactive mode');
            console.log('  editor   - Show Supabase SQL Editor instructions');
            console.log('');
            console.log('Simple queries supported:');
            console.log('  SELECT COUNT(*) FROM table_name');
            console.log('');
            console.log('For complex SQL (CREATE, ALTER, INSERT, UPDATE, DELETE):');
            console.log('  Use the Supabase SQL Editor in your dashboard');
            console.log('');
            rl.prompt();
            return;
        }
        
        if (command === 'editor') {
            console.log('');
            console.log('🔗 Supabase SQL Editor Instructions:');
            console.log('1. Open: https://supabase.com/dashboard');
            console.log('2. Select your project');
            console.log('3. Go to SQL Editor (left sidebar)');
            console.log('4. Create new query or open existing');
            console.log('5. Paste your SQL and click Run');
            console.log('');
            rl.prompt();
            return;
        }
        
        if (command) {
            await executeSQLDirect(command);
        }
        
        rl.prompt();
    }).on('close', () => {
        console.log('👋 Session ended');
        process.exit(0);
    });
}

/**
 * Show help
 */
function showHelp() {
    console.log('');
    console.log('🗄️  Database SQL Executor');
    console.log('');
    console.log('Usage:');
    console.log('  node db-sql.js -f path/to/script.sql');
    console.log('  node db-sql.js -q "SELECT COUNT(*) FROM users"');
    console.log('  node db-sql.js --interactive');
    console.log('');
    console.log('Options:');
    console.log('  -f, --file <path>    Execute SQL from file');
    console.log('  -q, --query <sql>    Execute SQL query');
    console.log('  -i, --interactive    Start interactive mode');
    console.log('  -h, --help           Show this help');
    console.log('');
    console.log('⚠️  Important Notes:');
    console.log('• This tool has limitations with complex SQL');
    console.log('• For DDL/DML operations, use Supabase SQL Editor');
    console.log('• Access: https://supabase.com/dashboard > SQL Editor');
    console.log('');
    console.log('Environment Variables:');
    console.log('  SUPABASE_URL              Supabase project URL');
    console.log('  SUPABASE_SERVICE_ROLE_KEY Service role key (required)');
    console.log('');
    console.log('Examples:');
    console.log('  node db-sql.js -f sql/fix-booking-database-complete.sql');
    console.log('  node db-sql.js -q "SELECT COUNT(*) FROM appointments"');
    console.log('  node db-sql.js --interactive');
    console.log('');
}

/**
 * Main function
 */
async function main() {
    const args = process.argv.slice(2);
    
    if (args.length === 0 || args.includes('-h') || args.includes('--help')) {
        showHelp();
        return;
    }
    
    // Interactive mode
    if (args.includes('-i') || args.includes('--interactive')) {
        await interactiveMode();
        return;
    }
    
    // File execution
    if (args.includes('-f') || args.includes('--file')) {
        const fileIndex = args.findIndex(arg => arg === '-f' || arg === '--file');
        if (fileIndex === -1 || fileIndex >= args.length - 1) {
            console.error('❌ Error: -f/--file requires a file path');
            process.exit(1);
        }
        
        const filePath = args[fileIndex + 1];
        const success = await executeFile(filePath);
        process.exit(success ? 0 : 1);
        return;
    }
    
    // Query execution
    if (args.includes('-q') || args.includes('--query')) {
        const queryIndex = args.findIndex(arg => arg === '-q' || arg === '--query');
        if (queryIndex === -1 || queryIndex >= args.length - 1) {
            console.error('❌ Error: -q/--query requires a SQL query');
            process.exit(1);
        }
        
        const sql = args[queryIndex + 1];
        const success = await executeSQLDirect(sql);
        process.exit(success ? 0 : 1);
        return;
    }
    
    console.error('❌ No valid command provided');
    showHelp();
    process.exit(1);
}

// Handle errors
process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled error:', err.message);
    process.exit(1);
});

// Run main function
if (require.main === module) {
    main().catch(err => {
        console.error('❌ Fatal error:', err.message);
        process.exit(1);
    });
}

module.exports = { executeSQL, executeFile };