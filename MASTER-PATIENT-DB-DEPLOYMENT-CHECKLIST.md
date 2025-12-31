# Master Patient Database - Deployment Checklist

## Pre-Deployment Verification

- [ ] Backup current production database
- [ ] Review all SQL scripts with team
- [ ] Confirm HIPAA BAAs are in place with:
  - [ ] Supabase
  - [ ] Netlify
  - [ ] Stripe
  - [ ] SendGrid (email)
- [ ] Set up staging environment

## Database Setup (Order Matters!)

### 1. Run Master DB Setup
- [ ] Execute `/sql/master-patient-db-complete-setup.sql` in Supabase SQL Editor
- [ ] Verify no errors
- [ ] Check row counts in verification query

### 2. Create Storage Bucket
- [ ] Go to Supabase Storage
- [ ] Create bucket named `patient-files` (private)
- [ ] Verify RLS policies applied

### 3. Set Environment Variables
**Netlify Production:**
- [ ] `SUPABASE_URL`
- [ ] `SUPABASE_ANON_KEY` 
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `STRIPE_SECRET_KEY`
- [ ] `STRIPE_WEBHOOK_SECRET`
- [ ] `SENDGRID_API_KEY`
- [ ] `EMAIL_FROM=noreply@bewelllifestylecenters.com`

**Netlify Staging (separate values):**
- [ ] All above with staging-specific keys

### 4. Configure Stripe Webhook
- [ ] Add webhook endpoint: `https://bewelllifestylecenters.com/.netlify/functions/stripe-webhook-v2`
- [ ] Select events:
  - [ ] `payment_intent.succeeded`
  - [ ] `payment_intent.payment_failed`
  - [ ] `payment_intent.canceled`
  - [ ] `checkout.session.completed`
- [ ] Copy webhook secret to `STRIPE_WEBHOOK_SECRET` env var

### 5. Deploy Functions
- [ ] Deploy `stripe-webhook-v2.js`
- [ ] Deploy `patient-file-access.js`
- [ ] Update `biosync-upload-file.js` to use new paths
- [ ] Test each function endpoint

### 6. Update Authentication
- [ ] Add role claims to JWT:
  ```javascript
  // In your auth function
  const metadata = {
    role: 'admin|doctor|clinical|front_desk',
    location: 'Birmingham|Berkley|UWM'
  };
  ```

## Testing on Staging

### 1. Load Test Data
- [ ] Run `/sql/staging-seed-data.sql` on staging DB
- [ ] Verify test patients created

### 2. Test Workflows
- [ ] Submit BioSync form → creates Master patient
- [ ] Process payment → updates tags and services
- [ ] Upload file → correct storage path
- [ ] Generate signed URL → access works
- [ ] Check audit log entries

### 3. Test Permissions
- [ ] Admin can see all patients
- [ ] Doctor can see all patients
- [ ] Clinical can see all patients
- [ ] Front Desk Birmingham sees only Birmingham patients
- [ ] Private notes only visible to admin

## Production Deployment

### 1. Final Backup
- [ ] Full database export
- [ ] Storage bucket backup
- [ ] Document current stats (patient count, report count)

### 2. Deploy SQL
- [ ] Run master setup SQL
- [ ] Monitor for errors
- [ ] Verify backfill completed

### 3. Deploy Code
- [ ] Push to main branch
- [ ] Monitor Netlify deploy
- [ ] Verify all functions deployed

### 4. Post-Deployment Verification
- [ ] Check audit log is recording
- [ ] Submit test BioSync form
- [ ] Process test payment
- [ ] Upload test file
- [ ] Verify all linked correctly

## Rollback Plan

If issues arise:
1. **Database**: Restore from backup
2. **Code**: Revert Git commit
3. **Storage**: Files remain accessible
4. **Payments**: Stripe webhooks queue for retry

## Monitoring

Set up alerts for:
- [ ] 500 errors on functions
- [ ] Failed payments
- [ ] Storage quota warnings
- [ ] Database connection errors

## Key Rules Enforced

✓ **No anon access** to Master tables  
✓ **Email-first** patient matching  
✓ **Immutable** BioSync versions  
✓ **Audit trail** on all changes  
✓ **Location-scoped** front desk  
✓ **Payment tracking** with tags  
✓ **File access** logged  

## Support Contacts

- **Database Issues**: [Supabase Support]
- **Function Issues**: [Netlify Support]
- **Payment Issues**: [Stripe Support]
- **HIPAA Questions**: [Legal Team]

---

**Sign-off Required From:**
- [ ] Tech Lead
- [ ] Clinical Director
- [ ] Compliance Officer
- [ ] Database Admin