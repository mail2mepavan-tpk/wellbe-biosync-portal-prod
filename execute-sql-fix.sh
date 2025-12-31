#!/bin/bash
#
# Execute SQL Fix for Daily Schedule Data Format
# Direct execution of fix-daily-schedule-data-format.sql
#
# This script provides multiple methods to execute the SQL:
# 1. Manual instructions for Supabase Dashboard
# 2. Manual instructions for command line (if you have psql)
# 3. Verification queries to check the fix
#

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

SQL_FILE="fix-daily-schedule-data-format.sql"

echo -e "${BLUE}🔥 CRITICAL: Execute SQL Fix for Daily Schedule Data Format${NC}"
echo ""
echo -e "${YELLOW}⚠️  This fix addresses the booking system showing wrong staff availability${NC}"
echo -e "${YELLOW}   Current: Silvio's UWM Tuesday shows 08:00-23:15${NC}"
echo -e "${YELLOW}   Should be: 12:30-18:00 (as shown in staff manager)${NC}"
echo ""

# Check if SQL file exists
if [ ! -f "$SQL_FILE" ]; then
    echo -e "${RED}❌ Error: SQL file '$SQL_FILE' not found${NC}"
    echo "Make sure you're in the correct directory with the fix-daily-schedule-data-format.sql file"
    exit 1
fi

echo -e "${GREEN}✅ Found SQL file: $SQL_FILE${NC}"
echo ""

echo -e "${CYAN}📋 OPTION 1: Execute via Supabase Dashboard (RECOMMENDED)${NC}"
echo ""
echo "1. Go to: https://supabase.com/dashboard"
echo "2. Select your 'Be Well LifeStyle Centers' project"
echo "3. Navigate to: SQL Editor (in left sidebar)"
echo "4. Click 'New Query'"
echo "5. Copy and paste the following SQL:"
echo ""
echo -e "${YELLOW}--- COPY FROM HERE ---${NC}"
cat "$SQL_FILE"
echo ""
echo -e "${YELLOW}--- COPY TO HERE ---${NC}"
echo ""
echo "6. Click 'Run' to execute"
echo "7. Verify the last query returns Silvio's UWM Tuesday as 12:30-18:00"
echo ""

echo -e "${CYAN}📋 OPTION 2: Manual psql Connection (Advanced)${NC}"
echo ""
echo "If you have psql installed and database credentials:"
echo ""
echo "1. Connect to your database:"
echo "   psql \"postgresql://postgres:[PASSWORD]@db.atkfcwdmmwayzyixlpum.supabase.co:5432/postgres\""
echo ""
echo "2. Execute the SQL file:"
echo "   \\i $SQL_FILE"
echo ""

echo -e "${CYAN}📋 OPTION 3: Verification Only${NC}"
echo ""
echo "To check if the fix has already been applied, run this query:"
echo ""
echo -e "${YELLOW}--- VERIFICATION QUERY ---${NC}"
echo "SELECT "
echo "    name,"
echo "    jsonb_path_query("
echo "        service_assignments, "
echo "        '\$[*].locations[*] ? (@.location == \"UWM\").daily_schedule.tuesday'"
echo "    ) as uwm_tuesday_schedule"
echo "FROM staff "
echo "WHERE name = 'Silvio Cozzetto';"
echo ""
echo "Expected result: {\"end_time\": \"18:00\", \"is_off\": false, \"start_time\": \"12:30\"}"
echo ""

echo -e "${GREEN}🎯 What this fix does:${NC}"
echo "• Updates Silvio's UWM Tuesday schedule from 08:00-23:15 to 12:30-18:00"
echo "• Updates Pontip's schedules to match staff manager interface" 
echo "• Converts old 'schedule' format to new 'daily_schedule' format"
echo "• Ensures booking system reads the correct availability times"
echo ""

echo -e "${RED}⚠️  IMPORTANT: This fix is CRITICAL for correct client bookings${NC}"
echo -e "${RED}   Execute ASAP to prevent incorrect appointment scheduling${NC}"
echo ""

read -p "Press Enter to continue after executing the SQL..."

echo ""
echo -e "${CYAN}🔍 Next Steps After Execution:${NC}"
echo "1. Test the booking system at your website"
echo "2. Verify Silvio's UWM Tuesday shows 12:30-18:00 availability"
echo "3. Check that all staff schedules match the staff manager interface"
echo "4. Monitor for any booking system errors in console logs"
echo ""
echo -e "${GREEN}✅ Fix completed! The booking system should now show correct times.${NC}"