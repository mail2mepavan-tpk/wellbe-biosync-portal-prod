# Be Well Reserve System Security Fix Deployment Guide

## 🚨 Critical Security Updates - December 7, 2025

This deployment fixes critical security vulnerabilities in the Reserve system:
1. Removes exposed Supabase credentials from client-side code
2. Adds proper authentication to all API endpoints
3. Standardizes wallet number prefixes
4. Implements atomic transactions with rollback capability
5. Adds comprehensive security measures

## 📋 Pre-Deployment Checklist

- [ ] Backup current production database
- [ ] Test all changes in development environment
- [ ] Verify Netlify environment variables are set
- [ ] Review authentication flow with team
- [ ] Schedule deployment during low-traffic period

## 🔧 Files to Deploy

### New Files Created:
1. `/js/secure-config.js` - Secure configuration module
2. `/js/reserve-engine-enhanced.js` - Enhanced engine with transaction support
3. `/js/reserve-client.js` - Secure client-side API wrapper
4. `/netlify/functions/utils/auth-middleware.js` - Authentication middleware
5. `/netlify/functions/reserve-adjust-secure.js` - Secure adjustment endpoint
6. `/sql/reserve-transaction-functions.sql` - Database transaction functions

### Modified Files:
1. `/staff/quick-add-reserve-funds.html` - Removed hardcoded credentials
2. `/netlify/functions/reserve-adjust.js` - Added authentication (backup original first)
3. `/js/unified-reserve-system.js` - Fixed wallet prefix to 6034
4. `/netlify/functions/utils/wallet-ensure.js` - Fixed wallet prefix to 6034

## 📦 Deployment Steps

### 1. Database Updates
```sql
-- Run the transaction functions SQL
psql -h your-host -U your-user -d your-db -f sql/reserve-transaction-functions.sql
```

### 2. Environment Variables
Ensure these are set in Netlify:
```bash
SUPABASE_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
SUPABASE_JWT_SECRET=<jwt-secret>
```

### 3. Deploy Functions First
```bash
# Deploy the new secure functions
netlify deploy --functions
```

### 4. Update Client Code
```bash
# Deploy the updated HTML and JS files
netlify deploy --prod
```

### 5. Migration Steps

#### Step 1: Deploy New Secure Endpoints
- Deploy `reserve-adjust-secure.js` alongside existing `reserve-adjust.js`
- Test new endpoint with authentication

#### Step 2: Update Client Code
- Update all references from direct Supabase calls to use `ReserveClient`
- Replace hardcoded credentials with `SecureConfig`

#### Step 3: Switch Traffic
- Update client code to use new secure endpoints
- Monitor for errors

#### Step 4: Deprecate Old Endpoints
- After verification, remove old insecure endpoints
- Clean up unused code

## 🔐 Security Improvements

### 1. Authentication
- All API endpoints now require Bearer token authentication
- Role-based access control (management, admin only for adjustments)
- Rate limiting: 20 requests per minute per user

### 2. Transaction Integrity
- Atomic transactions with savepoints
- Automatic rollback on failure
- Idempotency keys prevent duplicate transactions

### 3. Audit Trail
- All adjustments logged with staff info
- IP addresses and user agents tracked
- Complete transaction history maintained

### 4. Input Validation
- Maximum transaction amount: $5,000
- Daily spending limit: $20,000
- Minimum reason length: 10 characters
- Bucket validation

### 5. Consistent Wallet Prefixes
- All Reserve wallets: 6034
- Gift cards: 6035 (future use)

## 🧪 Testing Checklist

### Authentication Tests
- [ ] Verify login required for all staff pages
- [ ] Test role-based permissions
- [ ] Verify token expiration handling
- [ ] Test rate limiting

### Transaction Tests
- [ ] Add funds to various buckets
- [ ] Test maximum amount validation
- [ ] Verify idempotency (duplicate requests)
- [ ] Test rollback on errors

### Integration Tests
- [ ] POS system can process Reserve payments
- [ ] Kiosk can check balances
- [ ] Quick add funds works properly
- [ ] Activity logs capture all actions

## 📊 Monitoring

### Key Metrics to Watch
1. Authentication failures
2. Transaction success rate
3. API response times
4. Rate limit hits
5. Error rates by endpoint

### Alerts to Set Up
- Failed authentication attempts > 10/minute
- Transaction failures > 5%
- API response time > 2 seconds
- Any 500 errors

## 🚑 Rollback Plan

If issues arise:

1. **Immediate Rollback**
   ```bash
   # Revert to previous function version
   netlify rollback
   ```

2. **Database Rollback**
   - Transaction functions are backwards compatible
   - No database schema changes required

3. **Client Code Rollback**
   - Keep backup of original files
   - Can revert individual files if needed

## 📝 Post-Deployment

1. **Verify All Systems**
   - [ ] Staff can log in
   - [ ] Reserve adjustments work
   - [ ] POS payments process
   - [ ] Balances display correctly

2. **Monitor for 24 Hours**
   - Watch error logs
   - Check performance metrics
   - Verify audit logs

3. **Update Documentation**
   - Update API documentation
   - Train staff on new security features
   - Document any issues encountered

## 🔒 Security Notes

- Never commit `.env` files with credentials
- Use Netlify environment variables for all secrets
- Rotate API keys after deployment
- Enable 2FA for all staff accounts
- Regular security audits recommended

## 📞 Support Contacts

- Technical Issues: dev@bewelllifestyle.com
- Security Concerns: security@bewelllifestyle.com
- Urgent Support: (555) 123-4567

---

**Deployment Date**: _________________
**Deployed By**: _________________
**Version**: v4.0.0-security-fix
**Status**: ⬜ Pending ⬜ In Progress ⬜ Complete