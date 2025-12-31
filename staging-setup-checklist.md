# 🚀 Be Well 5-Tier System - Staging Environment Setup Checklist

## 📋 Pre-Setup Requirements
- [ ] Confirm staging subdomain: `staging.bewelllifestylecenters.com`
- [ ] Create separate Netlify site for staging
- [ ] Set up staging Supabase project
- [ ] Obtain staging Stripe test keys
- [ ] Create staging Dropbox app (optional)

## 🔒 Step 1: Data Sanitization (CRITICAL)
```bash
# 1.1 Export production data
- [ ] Export Supabase tables to JSON
- [ ] Export localStorage data samples
- [ ] Document current user count and roles

# 1.2 Sanitize sensitive data
- [ ] Replace patient names with test data
    - Format: "Test Patient 001", "Test Patient 002"
- [ ] Scramble phone numbers (keep format)
    - (248) 555-XXXX pattern
- [ ] Replace email addresses
    - testpatient001@example.com
- [ ] Remove/scramble SSN or insurance IDs
- [ ] Clear payment method details
- [ ] Anonymize practitioner notes

# 1.3 Preserve structure
- [ ] Keep date/time stamps
- [ ] Maintain service types
- [ ] Preserve location data
- [ ] Keep role assignments
- [ ] Maintain relationships between records
```

## 👥 Step 2: Create Test Users
```javascript
// Test users for each tier
const testUsers = [
    // Tier 5 - Administrative
    { username: 'admin_test', password: 'TestAdmin2025!', role: 'administrative' },
    
    // Tier 4 - Management  
    { username: 'manager_test', password: 'TestManager2025!', role: 'management' },
    
    // Tier 3 - General Employee
    { username: 'employee_test1', password: 'TestEmployee1!', role: 'general_employee' },
    { username: 'employee_test2', password: 'TestEmployee2!', role: 'general_employee' },
    
    // Tier 2 - Accounting
    { username: 'accounting_test', password: 'TestAccounting2025!', role: 'accounting' },
    
    // Tier 1 - IT Support
    { username: 'it_test', password: 'TestIT2025!', role: 'it' },
    
    // Legacy roles for migration testing
    { username: 'legacy_admin', password: 'TestLegacy1!', role: 'admin' },
    { username: 'legacy_staff', password: 'TestLegacy2!', role: 'staff' }
];
```

## 🛠️ Step 3: Deploy Staging Environment
- [ ] Create staging branch in Git
- [ ] Update environment variables:
    ```
    NODE_ENV=staging
    SITE_URL=https://staging.bewelllifestylecenters.com
    SUPABASE_URL=https://[staging-project].supabase.co
    SUPABASE_ANON_KEY=[staging-key]
    STRIPE_PUBLIC_KEY=pk_test_[staging]
    FEATURE_FLAG_5TIER=false (start disabled)
    ```
- [ ] Deploy to Netlify staging site
- [ ] Verify all pages load correctly
- [ ] Test basic authentication flow

## ✅ Step 4: Import Sanitized Data
- [ ] Import sanitized patient data
- [ ] Import test check-ins (last 30 days)
- [ ] Import accounting records (anonymized)
- [ ] Create test proposals for IT system
- [ ] Verify data integrity

## 🧪 Step 5: Configure Testing Environment
- [ ] Enable debug mode for detailed logging
- [ ] Set up error monitoring (Sentry staging project)
- [ ] Configure shorter session timeouts (5 min for testing)
- [ ] Enable all audit logging
- [ ] Set up staging email/Slack webhooks

## 🔍 Step 6: Validation Tests
- [ ] Login works for all test users
- [ ] 3-tier system functions normally
- [ ] Feature flag toggles correctly
- [ ] No production data exposed
- [ ] SSL certificate valid
- [ ] All API endpoints respond

## 📊 Step 7: Monitoring Setup
- [ ] Browser console error monitoring
- [ ] Network request logging
- [ ] Performance metrics baseline
- [ ] Audit log verification
- [ ] Database query monitoring

## 🚨 Step 8: Emergency Procedures
- [ ] Document staging URL and credentials
- [ ] Create "reset to clean state" script
- [ ] Set up daily automated backups
- [ ] Test rollback procedure
- [ ] Verify kill switch works

## ✨ Step 9: Ready for Testing
- [ ] All test users can login
- [ ] Sample data looks realistic
- [ ] No production secrets in code
- [ ] Feature flag controls work
- [ ] Monitoring is active
- [ ] Team has access credentials

## 📝 Notes
- **NEVER** use real patient data in staging
- Always sanitize data exports BEFORE importing
- Keep staging and production completely separate
- Document any staging-specific configurations
- Regular staging refresh (monthly) recommended

## 🔐 Security Reminders
1. Staging should have its own:
   - Database
   - API keys
   - User accounts
   - Domain/subdomain
   
2. Never share:
   - Production credentials in staging
   - Staging URLs publicly
   - Test user passwords outside team

## 🎯 Success Criteria
- [ ] Can test all 5 tiers without affecting production
- [ ] Realistic data for meaningful testing
- [ ] Complete isolation from production
- [ ] Easy reset/refresh capability
- [ ] Comprehensive logging for debugging

---
Created: January 26, 2025
Last Updated: January 26, 2025
Version: 1.0