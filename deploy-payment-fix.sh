#!/bin/bash
# Deploy Payment System Fixes - October 25, 2025

echo "🚀 Deploying Payment System Fixes..."
echo "=================================="

# Check if we're in the right directory
if [ ! -f "index.html" ]; then
    echo "❌ Error: Not in the main-working directory!"
    echo "Please run from: /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/"
    exit 1
fi

# Check git status
echo "📊 Checking git status..."
git status --short

# Confirm before proceeding
echo ""
echo "⚠️  This will commit and push all payment system fixes including:"
echo "   - Unified Stripe account keys"
echo "   - Fixed database constraints"
echo "   - Updated CSP headers"
echo "   - Fixed null reference errors"
echo ""
read -p "Continue with deployment? (y/n) " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    # Add all changes
    echo "📦 Adding all changes..."
    git add .
    
    # Create commit
    echo "💾 Creating commit..."
    git commit -m "Fix payment system - unified Stripe accounts, CSP, constraints

- Updated all pages to use same Stripe account (pk_live_51PYWqy...)
- Fixed database constraint violations (status: completed)
- Added gator.stripe.com to CSP headers
- Fixed null reference errors in payment flow
- Updated backend to handle payment_status field

Fixes #payment-system-errors"
    
    # Push to remote
    echo "🚀 Pushing to GitHub..."
    git push
    
    echo ""
    echo "✅ Deployment complete!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Check Netlify deploy status"
    echo "2. Verify environment variables in Netlify"
    echo "3. Test payment flow after deployment"
    echo "4. Check Stripe dashboard for new payments"
else
    echo "❌ Deployment cancelled"
fi