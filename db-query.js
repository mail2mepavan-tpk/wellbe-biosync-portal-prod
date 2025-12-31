#!/usr/bin/env node
/**
 * Database Query Tool
 * Execute queries against the Supabase database using the JavaScript client
 * 
 * Usage:
 *   node db-query.js --table users --select "*" --limit 5
 *   node db-query.js --table appointments --count
 *   node db-query.js --tables  (list all tables)
 *   node db-query.js --test     (test connection)
 */

const { createClient } = require('@supabase/supabase-js');

// Supabase configuration (from existing Netlify functions)
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_KEY) {
    console.error('❌ Error: SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY environment variable is required');
    console.error('');
    console.error('Set environment variables in your .env file or export them:');
    console.error('  export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"');
    console.error('  # OR');
    console.error('  export SUPABASE_ANON_KEY="your-anon-key"');
    process.exit(1);
}

// Create Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

/**
 * Test database connection
 */
async function testConnection() {
    console.log('🔄 Testing database connection...');
    try {
        // Try to query a system table
        const { data, error } = await supabase
            .from('information_schema.tables')
            .select('table_name')
            .eq('table_schema', 'public')
            .limit(1);
        
        if (error) {
            console.error('❌ Connection failed:', error.message);
            return false;
        }
        
        console.log('✅ Database connection successful');
        console.log('🔗 Connected to:', SUPABASE_URL);
        console.log('🔑 Using key type:', SUPABASE_KEY.includes('service_role') ? 'Service Role' : 'Anonymous');
        return true;
    } catch (err) {
        console.error('❌ Connection test failed:', err.message);
        return false;
    }
}

/**
 * List all tables in the public schema
 */
async function listTables() {
    console.log('🔄 Fetching table list...');
    try {
        const { data, error } = await supabase
            .from('information_schema.tables')
            .select('table_name, table_type')
            .eq('table_schema', 'public')
            .order('table_name');
        
        if (error) {
            console.error('❌ Failed to fetch tables:', error.message);
            return false;
        }
        
        console.log(`📊 Found ${data.length} tables:`);
        console.table(data);
        return true;
    } catch (err) {
        console.error('❌ Error fetching tables:', err.message);
        return false;
    }
}

/**
 * Describe table structure
 */
async function describeTable(tableName) {
    console.log(`🔄 Describing table: ${tableName}`);
    try {
        const { data, error } = await supabase
            .from('information_schema.columns')
            .select('column_name, data_type, is_nullable, column_default')
            .eq('table_schema', 'public')
            .eq('table_name', tableName)
            .order('ordinal_position');
        
        if (error) {
            console.error('❌ Failed to describe table:', error.message);
            return false;
        }
        
        if (data.length === 0) {
            console.log(`⚠️  Table '${tableName}' not found or has no columns`);
            return false;
        }
        
        console.log(`📊 Table structure for '${tableName}':`);
        console.table(data);
        return true;
    } catch (err) {
        console.error('❌ Error describing table:', err.message);
        return false;
    }
}

/**
 * Query table data
 */
async function queryTable(tableName, options = {}) {
    console.log(`🔄 Querying table: ${tableName}`);
    try {
        let query = supabase.from(tableName);
        
        // Select specific columns or all
        if (options.select) {
            query = query.select(options.select);
        } else {
            query = query.select('*');
        }
        
        // Add filters
        if (options.where) {
            for (const [column, value] of Object.entries(options.where)) {
                query = query.eq(column, value);
            }
        }
        
        // Add ordering
        if (options.order) {
            query = query.order(options.order);
        }
        
        // Add limit
        if (options.limit) {
            query = query.limit(parseInt(options.limit));
        }
        
        const { data, error } = await query;
        
        if (error) {
            console.error('❌ Query failed:', error.message);
            return false;
        }
        
        console.log(`📊 Query results (${data.length} rows):`);
        if (data.length > 0) {
            console.table(data);
        } else {
            console.log('No data found');
        }
        return true;
    } catch (err) {
        console.error('❌ Query error:', err.message);
        return false;
    }
}

/**
 * Count rows in table
 */
async function countTable(tableName) {
    console.log(`🔄 Counting rows in: ${tableName}`);
    try {
        const { count, error } = await supabase
            .from(tableName)
            .select('*', { count: 'exact', head: true });
        
        if (error) {
            console.error('❌ Count failed:', error.message);
            return false;
        }
        
        console.log(`📊 Table '${tableName}' has ${count} rows`);
        return true;
    } catch (err) {
        console.error('❌ Count error:', err.message);
        return false;
    }
}

/**
 * Show help
 */
function showHelp() {
    console.log('');
    console.log('🗄️  Database Query Tool');
    console.log('');
    console.log('Usage:');
    console.log('  node db-query.js --test');
    console.log('  node db-query.js --tables');
    console.log('  node db-query.js --describe <table>');
    console.log('  node db-query.js --table <table> --select "*" --limit 10');
    console.log('  node db-query.js --table <table> --count');
    console.log('');
    console.log('Options:');
    console.log('  --test                Test database connection');
    console.log('  --tables              List all tables');
    console.log('  --describe <table>    Show table structure');
    console.log('  --table <table>       Table to query');
    console.log('  --select <columns>    Columns to select (default: *)');
    console.log('  --limit <n>           Limit number of rows');
    console.log('  --count               Count rows in table');
    console.log('  --help                Show this help');
    console.log('');
    console.log('Environment Variables:');
    console.log('  SUPABASE_URL              Supabase project URL');
    console.log('  SUPABASE_SERVICE_ROLE_KEY Service role key (recommended)');
    console.log('  SUPABASE_ANON_KEY         Anonymous key (fallback)');
    console.log('');
    console.log('Examples:');
    console.log('  node db-query.js --tables');
    console.log('  node db-query.js --describe appointments');
    console.log('  node db-query.js --table appointments --count');
    console.log('  node db-query.js --table users --select "id,email" --limit 5');
    console.log('');
}

/**
 * Parse command line arguments
 */
function parseArgs(args) {
    const options = {};
    
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        
        switch (arg) {
            case '--test':
                options.test = true;
                break;
            case '--tables':
                options.tables = true;
                break;
            case '--describe':
                options.describe = args[++i];
                break;
            case '--table':
                options.table = args[++i];
                break;
            case '--select':
                options.select = args[++i];
                break;
            case '--limit':
                options.limit = parseInt(args[++i]);
                break;
            case '--count':
                options.count = true;
                break;
            case '--help':
                options.help = true;
                break;
        }
    }
    
    return options;
}

/**
 * Main function
 */
async function main() {
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
        showHelp();
        return;
    }
    
    const options = parseArgs(args);
    
    if (options.help) {
        showHelp();
        return;
    }
    
    // Test connection
    if (options.test) {
        const success = await testConnection();
        process.exit(success ? 0 : 1);
        return;
    }
    
    // List tables
    if (options.tables) {
        const success = await listTables();
        process.exit(success ? 0 : 1);
        return;
    }
    
    // Describe table
    if (options.describe) {
        const success = await describeTable(options.describe);
        process.exit(success ? 0 : 1);
        return;
    }
    
    // Query table
    if (options.table) {
        if (options.count) {
            const success = await countTable(options.table);
            process.exit(success ? 0 : 1);
        } else {
            const success = await queryTable(options.table, options);
            process.exit(success ? 0 : 1);
        }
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

module.exports = { testConnection, listTables, describeTable, queryTable, countTable };