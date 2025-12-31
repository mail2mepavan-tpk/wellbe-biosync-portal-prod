#!/bin/bash
#
# Setup Database Environment
# Extract Supabase configuration and create environment setup
#

echo "🔧 Setting up database environment..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Check if we can find Supabase URL in existing files
SUPABASE_URL=$(grep -r "atkfcwdmmwayzyixlpum.supabase.co" netlify/functions/ 2>/dev/null | head -1 | sed 's/.*https/https/' | sed 's/['"'"'";].*//')

if [ -n "$SUPABASE_URL" ]; then
    echo -e "${GREEN}✅ Found Supabase URL: $SUPABASE_URL${NC}"
else
    SUPABASE_URL="https://atkfcwdmmwayzyixlpum.supabase.co"
    echo -e "${YELLOW}⚠️  Using default Supabase URL: $SUPABASE_URL${NC}"
fi

# Create environment setup script
cat > db-env-setup.sh << EOF
#!/bin/bash
# Database Environment Setup for Be Well LifeStyle Centers
# Run this to set up your environment variables

echo "🔐 Setting up Supabase environment variables..."

export SUPABASE_URL="$SUPABASE_URL"

# You need to get these from your Supabase Dashboard
# Go to: https://supabase.com/dashboard > Your Project > Settings > API

echo "📋 Please set one of these keys:"
echo ""
echo "For full admin access (recommended for database operations):"
echo "export SUPABASE_SERVICE_ROLE_KEY=\"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.YOUR_SERVICE_ROLE_KEY_HERE\""
echo ""
echo "OR for limited access:"
echo "export SUPABASE_ANON_KEY=\"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.YOUR_ANON_KEY_HERE\""
echo ""
echo "💡 To get these keys:"
echo "1. Go to https://supabase.com/dashboard"
echo "2. Select 'Be Well LifeStyle Centers' project"
echo "3. Navigate to Settings > API"
echo "4. Copy the keys from there"
echo ""
echo "🔧 After setting the key, test connection with:"
echo "./db-curl.sh --test"
EOF

chmod +x db-env-setup.sh

echo -e "${GREEN}✅ Created database environment setup script${NC}"
echo ""
echo -e "${BLUE}📋 Next steps:${NC}"
echo "1. Run: ${YELLOW}./db-env-setup.sh${NC}"
echo "2. Set your Supabase keys as instructed"
echo "3. Test connection: ${YELLOW}./db-curl.sh --test${NC}"
echo "4. List tables: ${YELLOW}./db-curl.sh --tables${NC}"
echo ""
echo -e "${BLUE}📖 For more info, see: DATABASE-TOOLS-README.md${NC}"