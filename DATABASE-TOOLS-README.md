# Database Tools for Supabase

This directory contains several tools to execute SQL against your Supabase database since `psql` is not available on this system.

## 🔧 Available Tools

### 1. `db-curl.sh` - Simple REST API Tool (Recommended)
- **Works with**: Basic queries, table inspection, row counting
- **Requirements**: curl (already available), bash
- **Best for**: Quick database checks and simple operations

### 2. `db-query.js` - JavaScript Query Tool
- **Works with**: Complex queries using Supabase JavaScript SDK
- **Requirements**: Node.js, @supabase/supabase-js package
- **Best for**: Advanced querying with proper SDK support

### 3. `db-sql.js` - SQL Execution Tool
- **Works with**: Limited SQL execution
- **Requirements**: Node.js, dependencies
- **Note**: Limited by Supabase REST API constraints

## 🚀 Quick Start

### Setup Environment Variables

You need to set your Supabase credentials. Based on your existing Netlify functions, your Supabase URL is:
```bash
export SUPABASE_URL="https://atkfcwdmmwayzyixlpum.supabase.co"
```

You also need either a service role key (recommended) or anonymous key:
```bash
export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key-here"
# OR
export SUPABASE_ANON_KEY="your-anon-key-here"
```

**Get these from**: Supabase Dashboard > Settings > API

### Test Connection
```bash
./db-curl.sh --test
```

### List All Tables
```bash
./db-curl.sh --tables
```

### Count Rows in a Table
```bash
./db-curl.sh --table appointments --count
```

### Query Table Data
```bash
./db-curl.sh --table users --select "id,email,created_at" --limit 5
```

## 📊 Common Use Cases

### 1. Check Database Health
```bash
# Test connection
./db-curl.sh --test

# List all tables
./db-curl.sh --tables

# Count records in key tables
./db-curl.sh --table appointments --count
./db-curl.sh --table users --count
./db-curl.sh --table patient_check_ins --count
```

### 2. Inspect Table Structure
For detailed table schema, use the Supabase Dashboard SQL Editor:
1. Go to https://supabase.com/dashboard
2. Select your project
3. Navigate to SQL Editor
4. Run: `\d table_name` or:
```sql
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_schema = 'public' AND table_name = 'your_table_name'
ORDER BY ordinal_position;
```

### 3. Execute SQL Scripts
For complex SQL operations (CREATE, ALTER, INSERT, UPDATE, DELETE), use the **Supabase SQL Editor**:

1. Open https://supabase.com/dashboard
2. Select your Be Well project
3. Go to SQL Editor (left sidebar)
4. Create new query or open existing file
5. Paste your SQL from the `sql/` directory
6. Click "Run"

## 📁 SQL Files in This Project

Your `sql/` directory contains many migration scripts:
- `sql/fix-booking-database-complete.sql` - Complete booking system fix
- `sql/create-appointments-table.sql` - Create appointments table
- `sql/master-patient-db-complete-setup.sql` - Patient database setup
- And many more...

**To execute these**: Copy content to Supabase SQL Editor and run there.

## 🔐 Security Notes

- **Service Role Key**: Has full admin access - keep secure
- **Anonymous Key**: Limited access based on RLS policies
- **Never commit keys**: Add to `.env` file (already in `.gitignore`)

## 🐛 Troubleshooting

### "Module not found" errors
The Node.js tools require dependencies. To install:
```bash
npm install @supabase/supabase-js
```

If npm has permission issues, use the curl tool instead.

### "Permission denied" for SQL operations
You need the service role key for DDL/DML operations. The anonymous key only works for operations allowed by your Row Level Security (RLS) policies.

### Complex SQL fails
The REST API has limitations. For complex operations:
1. Use Supabase SQL Editor (recommended)
2. Or create a PostgreSQL function and call it via RPC

## 💡 Examples

### Count all patient check-ins today
```bash
# Using curl tool (limited to simple queries)
./db-curl.sh --table patient_check_ins --count

# For date filtering, use Supabase SQL Editor:
# SELECT COUNT(*) FROM patient_check_ins WHERE DATE(created_at) = CURRENT_DATE;
```

### Check recent appointments
```bash
./db-curl.sh --table appointments --select "id,patient_name,appointment_date,status" --limit 10
```

### Find specific patient data
```bash
# Simple search (exact match)
./db-curl.sh --table users --select "id,email,full_name"

# For complex searches, use SQL Editor:
# SELECT * FROM users WHERE email ILIKE '%example%' OR full_name ILIKE '%John%';
```

## 🔗 Related Resources

- [Supabase Dashboard](https://supabase.com/dashboard)
- [Supabase REST API Docs](https://supabase.com/docs/guides/api)
- [PostgREST Documentation](https://postgrest.org/en/stable/)
- Your project's SQL files: `sql/` directory

## 📞 Need Help?

If you encounter issues:
1. Check your environment variables are set correctly
2. Verify your Supabase keys in the dashboard
3. For complex SQL, use the Supabase SQL Editor
4. Check the `sql/` directory for existing migration scripts