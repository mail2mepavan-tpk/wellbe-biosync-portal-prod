#!/bin/bash
#
# Database Query Tool using curl
# Execute queries against Supabase database using REST API
#
# Usage:
#   ./db-curl.sh --test
#   ./db-curl.sh --tables
#   ./db-curl.sh --table users --count
#   ./db-curl.sh --table appointments --select "id,patient_name" --limit 5
#

# Supabase configuration
SUPABASE_URL="${SUPABASE_URL:-https://atkfcwdmmwayzyixlpum.supabase.co}"
SUPABASE_KEY="${SUPABASE_SERVICE_ROLE_KEY:-${SUPABASE_ANON_KEY}}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Check if required environment variables are set
if [ -z "$SUPABASE_KEY" ]; then
    echo -e "${RED}❌ Error: SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY environment variable is required${NC}"
    echo ""
    echo "Set environment variables:"
    echo "  export SUPABASE_SERVICE_ROLE_KEY=\"your-service-role-key\""
    echo "  # OR"
    echo "  export SUPABASE_ANON_KEY=\"your-anon-key\""
    echo ""
    echo "Get these from your Supabase Dashboard > Settings > API"
    exit 1
fi

# Test database connection
test_connection() {
    echo -e "${CYAN}🔄 Testing database connection...${NC}"
    
    local response=$(curl -s -w "%{http_code}" \
        -H "apikey: $SUPABASE_KEY" \
        -H "Authorization: Bearer $SUPABASE_KEY" \
        "$SUPABASE_URL/rest/v1/rpc/version" 2>/dev/null)
    
    local http_code="${response: -3}"
    local body="${response%???}"
    
    if [ "$http_code" = "200" ]; then
        echo -e "${GREEN}✅ Database connection successful${NC}"
        echo -e "${BLUE}🔗 Connected to: $SUPABASE_URL${NC}"
        return 0
    else
        echo -e "${RED}❌ Connection failed (HTTP $http_code)${NC}"
        if [ -n "$body" ]; then
            echo "Response: $body"
        fi
        return 1
    fi
}

# List all tables
list_tables() {
    echo -e "${CYAN}🔄 Fetching table list...${NC}"
    
    local response=$(curl -s \
        -H "apikey: $SUPABASE_KEY" \
        -H "Authorization: Bearer $SUPABASE_KEY" \
        -H "Accept: application/json" \
        "$SUPABASE_URL/rest/v1/information_schema.tables?table_schema=eq.public&select=table_name,table_type&order=table_name")
    
    if [ $? -eq 0 ] && [ -n "$response" ]; then
        echo -e "${GREEN}📊 Tables found:${NC}"
        echo "$response" | python3 -m json.tool 2>/dev/null || echo "$response"
        return 0
    else
        echo -e "${RED}❌ Failed to fetch tables${NC}"
        return 1
    fi
}

# Count rows in table
count_table() {
    local table_name="$1"
    echo -e "${CYAN}🔄 Counting rows in: $table_name${NC}"
    
    local response=$(curl -s \
        -H "apikey: $SUPABASE_KEY" \
        -H "Authorization: Bearer $SUPABASE_KEY" \
        -H "Accept: application/json" \
        -H "Prefer: count=exact" \
        "$SUPABASE_URL/rest/v1/$table_name?select=*&limit=0")
    
    # Extract count from Content-Range header
    local count_header=$(curl -s -I \
        -H "apikey: $SUPABASE_KEY" \
        -H "Authorization: Bearer $SUPABASE_KEY" \
        -H "Prefer: count=exact" \
        "$SUPABASE_URL/rest/v1/$table_name?select=*&limit=0" | grep -i content-range)
    
    if [ -n "$count_header" ]; then
        local count=$(echo "$count_header" | sed 's/.*\///' | tr -d '\r\n ')
        echo -e "${GREEN}📊 Table '$table_name' has $count rows${NC}"
        return 0
    else
        echo -e "${RED}❌ Failed to count rows in $table_name${NC}"
        return 1
    fi
}

# Query table data
query_table() {
    local table_name="$1"
    local select_cols="${2:-*}"
    local limit="${3:-10}"
    
    echo -e "${CYAN}🔄 Querying table: $table_name${NC}"
    
    local url="$SUPABASE_URL/rest/v1/$table_name?select=$select_cols&limit=$limit"
    
    local response=$(curl -s \
        -H "apikey: $SUPABASE_KEY" \
        -H "Authorization: Bearer $SUPABASE_KEY" \
        -H "Accept: application/json" \
        "$url")
    
    if [ $? -eq 0 ] && [ -n "$response" ]; then
        echo -e "${GREEN}📊 Query results:${NC}"
        echo "$response" | python3 -m json.tool 2>/dev/null || echo "$response"
        return 0
    else
        echo -e "${RED}❌ Query failed${NC}"
        echo "Response: $response"
        return 1
    fi
}

# Show help
show_help() {
    echo ""
    echo -e "${BLUE}🗄️  Database Query Tool (curl-based)${NC}"
    echo ""
    echo "Usage:"
    echo "  ./db-curl.sh --test"
    echo "  ./db-curl.sh --tables"
    echo "  ./db-curl.sh --table <table> --count"
    echo "  ./db-curl.sh --table <table> --select \"*\" --limit 10"
    echo ""
    echo "Options:"
    echo "  --test              Test database connection"
    echo "  --tables            List all tables"
    echo "  --table <table>     Table to query"
    echo "  --select <columns>  Columns to select (default: *)"
    echo "  --limit <n>         Limit number of rows (default: 10)"
    echo "  --count             Count rows in table"
    echo "  --help              Show this help"
    echo ""
    echo "Environment Variables:"
    echo "  SUPABASE_URL              Supabase project URL"
    echo "  SUPABASE_SERVICE_ROLE_KEY Service role key (recommended)"
    echo "  SUPABASE_ANON_KEY         Anonymous key (fallback)"
    echo ""
    echo "Examples:"
    echo "  ./db-curl.sh --test"
    echo "  ./db-curl.sh --tables"
    echo "  ./db-curl.sh --table appointments --count"
    echo "  ./db-curl.sh --table users --select \"id,email\" --limit 5"
    echo ""
}

# Parse command line arguments
TABLE=""
SELECT="*"
LIMIT="10"
ACTION=""

while [[ $# -gt 0 ]]; do
    case $1 in
        --test)
            ACTION="test"
            shift
            ;;
        --tables)
            ACTION="tables"
            shift
            ;;
        --table)
            TABLE="$2"
            shift 2
            ;;
        --select)
            SELECT="$2"
            shift 2
            ;;
        --limit)
            LIMIT="$2"
            shift 2
            ;;
        --count)
            ACTION="count"
            shift
            ;;
        --help)
            show_help
            exit 0
            ;;
        *)
            echo -e "${RED}❌ Unknown option: $1${NC}"
            show_help
            exit 1
            ;;
    esac
done

# Execute action
case $ACTION in
    test)
        test_connection
        exit $?
        ;;
    tables)
        list_tables
        exit $?
        ;;
    count)
        if [ -z "$TABLE" ]; then
            echo -e "${RED}❌ Error: --table required for count operation${NC}"
            exit 1
        fi
        count_table "$TABLE"
        exit $?
        ;;
    *)
        if [ -n "$TABLE" ]; then
            query_table "$TABLE" "$SELECT" "$LIMIT"
            exit $?
        else
            echo -e "${RED}❌ No valid action specified${NC}"
            show_help
            exit 1
        fi
        ;;
esac