#!/usr/bin/env node
/**
 * Database SQL Execution Tool
 * Execute SQL scripts against the Supabase database
 * 
 * Usage:
 *   node db-execute.js "SELECT * FROM users LIMIT 5"
 *   node db-execute.js -f path/to/script.sql
 *   node db-execute.js -i  (interactive mode)
 * 
 * Environment Variables:
 *   SUPABASE_URL - Supabase project URL (defaults to hardcoded URL)
 *   SUPABASE_SERVICE_ROLE_KEY - Service role key for admin access
 *   SUPABASE_ANON_KEY - Anonymous key (fallback)
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Supabase configuration (from existing Netlify functions)
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_KEY) {
    console.error('❌ Error: SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY environment variable is required');
    console.error('');
    console.error('Set environment variables:');
    console.error('  export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"');
    console.error('  # OR');
    console.error('  export SUPABASE_ANON_KEY="your-anon-key"');
    process.exit(1);
}

// Create Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

/**
 * Execute SQL query and return results
 */
async function executeSQL(sql, options = {}) {
    try {
        console.log('🔄 Executing SQL...');
        if (options.verbose) {
            console.log('📄 SQL Query:');
            console.log(sql);
            console.log('');
        }

        // Use rpc to execute raw SQL
        const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
        
        if (error) {
            console.error('❌ SQL Error:', error.message);
            if (error.details) console.error('Details:', error.details);
            if (error.hint) console.error('Hint:', error.hint);
            return false;
        }

        console.log('✅ SQL executed successfully');
        
        if (data && Array.isArray(data) && data.length > 0) {
            console.log(`📊 Results (${data.length} rows):`);
            console.table(data);
        } else if (data) {
            console.log('📊 Result:', data);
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
 * Test database connection
 */
async function testConnection() {
    console.log('🔄 Testing database connection...');
    try {
        const { data, error } = await supabase.rpc('version');
        if (error) {
            // Try simple query instead
            const { data: tableData, error: tableError } = await supabase
                .from('information_schema.tables')
                .select('table_name')
                .limit(1);
            
            if (tableError) {
                console.error('❌ Connection failed:', tableError.message);
                return false;
            }
        }
        
        console.log('✅ Database connection successful');
        console.log('🔗 Connected to:', SUPABASE_URL);
        return true;
    } catch (err) {
        console.error('❌ Connection test failed:', err.message);
        return false;
    }
}

/**
 * Execute SQL from file
 */
async function executeFile(filePath, options = {}) {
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
        
        return await executeSQL(sql, options);
    } catch (err) {
        console.error('❌ File read error:', err.message);
        return false;
    }
}

/**
 * Interactive mode
 */
async function interactiveMode() {
    console.log('🚀 Interactive SQL mode - Type SQL commands, "exit" to quit, "help" for commands');
    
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
            console.log('  test     - Test database connection');
            console.log('  tables   - List all tables');
            console.log('  \\d <table> - Describe table structure');
            console.log('');
            console.log('Or enter any SQL query...');
            console.log('');
            rl.prompt();
            return;
        }
        
        if (command === 'test') {
            await testConnection();
            rl.prompt();
            return;
        }
        
        if (command === 'tables') {
            await executeSQL(`
                SELECT table_name, table_type 
                FROM information_schema.tables 
                WHERE table_schema = 'public' 
                ORDER BY table_name
            `);
            rl.prompt();
            return;
        }
        
        if (command.startsWith('\\d ')) {
            const tableName = command.substring(3).trim();
            await executeSQL(`
                SELECT column_name, data_type, is_nullable, column_default
                FROM information_schema.columns 
                WHERE table_schema = 'public' AND table_name = '${tableName}'
                ORDER BY ordinal_position
            `);
            rl.prompt();
            return;
        }
        
        if (command) {
            await executeSQL(command);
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
    console.log('🗄️  Database SQL Execution Tool');
    console.log('');
    console.log('Usage:');
    console.log('  node db-execute.js "SELECT * FROM users LIMIT 5"');
    console.log('  node db-execute.js -f path/to/script.sql');
    console.log('  node db-execute.js -i');
    console.log('  node db-execute.js --test');
    console.log('');
    console.log('Options:');
    console.log('  -f, --file <path>    Execute SQL from file');
    console.log('  -i, --interactive    Start interactive mode');
    console.log('  -v, --verbose        Show SQL query before execution');
    console.log('  -t, --test           Test database connection');
    console.log('  -h, --help           Show this help');
    console.log('');
    console.log('Environment Variables:');
    console.log('  SUPABASE_URL              Supabase project URL');
    console.log('  SUPABASE_SERVICE_ROLE_KEY Service role key (recommended)');
    console.log('  SUPABASE_ANON_KEY         Anonymous key (fallback)');
    console.log('');
    console.log('Examples:');
    console.log('  node db-execute.js "SELECT COUNT(*) FROM appointments"');
    console.log('  node db-execute.js -f sql/fix-booking-database-complete.sql');
    console.log('  node db-execute.js -i');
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
    
    // Test connection first
    if (args.includes('-t') || args.includes('--test')) {
        await testConnection();
        return;
    }
    
    const verbose = args.includes('-v') || args.includes('--verbose');
    
    // Interactive mode
    if (args.includes('-i') || args.includes('--interactive')) {
        const connected = await testConnection();
        if (!connected) {
            process.exit(1);
        }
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
        const success = await executeFile(filePath, { verbose });
        process.exit(success ? 0 : 1);
        return;
    }
    
    // Direct SQL execution
    const sql = args.filter(arg => !arg.startsWith('-')).join(' ');
    if (!sql) {
        console.error('❌ Error: No SQL query provided');
        showHelp();
        process.exit(1);
    }
    
    const success = await executeSQL(sql, { verbose });
    process.exit(success ? 0 : 1);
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

module.exports = { executeSQL, executeFile, testConnection };