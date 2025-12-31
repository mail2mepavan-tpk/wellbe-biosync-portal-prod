#!/bin/bash
# Database Environment Setup for Be Well LifeStyle Centers
# Run this to set up your environment variables

echo "🔐 Setting up Supabase environment variables..."

export SUPABASE_URL="https://atkfcwdmmwayzyixlpum.supabase.co"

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
