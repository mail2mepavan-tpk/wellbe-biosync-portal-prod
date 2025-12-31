# BE WELL RESERVE PRODUCTION DEPLOYMENT RUNBOOK

## Pre-Deployment Checklist

- [ ] Ensure all changes are committed and pushed to GitHub
- [ ] Verify Netlify environment variables are set:
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Have database admin access ready
- [ ] Prepare to monitor logs during deployment

---

## STEP 1: Apply Database Security SQL (5 minutes)

1. Open Supabase SQL Editor in production
2. Run the security hardening SQL:
   ```sql
   -- Copy contents from WALLET-SECURITY-HARDENING-SQL.sql
   ```
3. Verify tables created:
   - `wallet_auth_attempts`
   - `wallet_adjustments`
4. Verify columns added:
   - `wallet_accounts.pin_retry_count`
   - `wallet_accounts.locked_until`
   - `wallet_transactions.idempotency_key`

**Verification Query:**
```sql
SELECT 
  column_name, 
  data_type 
FROM information_schema.columns 
WHERE table_name = 'wallet_transactions' 
  AND column_name = 'idempotency_key';
```

---

## STEP 2: Deploy Netlify Functions (10 minutes)

1. Push latest code to main branch:
   ```bash
   git add .
   git commit -m "Production release: Reserve Engine with idempotency"
   git push origin main
   ```

2. Monitor Netlify deployment:
   - Go to Netlify dashboard
   - Watch for successful build
   - Check function logs for errors

3. Test function endpoints:
   ```bash
   # Test balance endpoint
   curl https://bewelllifestylecenters.com/.netlify/functions/reserve-balance?patient_id=TEST_ID
   ```

---

## STEP 3: Run Wallet Backfill (15-30 minutes)

1. First, do a dry run to see what will happen:
   ```bash
   cd /path/to/project
   node scripts/backfill-patient-wallets.js --dry-run --batch 50
   ```

2. Review output and confirm patient count looks correct

3. Run actual backfill in batches:
   ```bash
   # Small batch first
   node scripts/backfill-patient-wallets.js --batch 10
   
   # If successful, run larger batches
   node scripts/backfill-patient-wallets.js --batch 100
   ```

4. Verify all patients have wallets:
   ```sql
   SELECT COUNT(*) as patients_without_wallets
   FROM patients p
   LEFT JOIN wallet_accounts w ON w.patient_id = p.id
   WHERE w.id IS NULL;
   ```

---

## STEP 4: Test MPD Reserve Integration (15 minutes)

1. Open Master Patient Database in production
2. Search for a test patient
3. Verify Reserve balance shows (should be $0.00)
4. Click "Manage" and test each function:

### Test Add Promo Funds:
- Click "Add Promo"
- Enter $10.00
- Enter reason: "Production test"
- Verify balance updates to $10.00

### Test Add Purchased Funds:
- Click "Add Purchased"
- Enter $25.00
- Enter reason: "Production test purchased"
- Verify balance updates to $35.00

### Test Remove Funds:
- Click "Remove Funds"
- Enter $5.00
- Enter reason: "Production test removal"
- Verify balance updates to $30.00

### Test Transaction History:
- Click "View History"
- Verify all 3 transactions appear
- Check amounts and timestamps are correct

---

## STEP 5: Validate Logs and Database State (10 minutes)

1. Check Netlify Function logs:
   ```
   - No errors in reserve-balance
   - No errors in reserve-adjust
   - No errors in reserve-history
   ```

2. Verify database integrity:
   ```sql
   -- Check for negative balances (should be 0)
   SELECT COUNT(*) FROM wallet_balances 
   WHERE promo_cents < 0 
      OR purchased_cents < 0 
      OR gift_card_shadow_cents < 0;
   
   -- Check transaction log consistency
   SELECT 
     wallet_id,
     COUNT(*) as tx_count,
     SUM(CASE WHEN direction = 'credit' THEN amount_cents ELSE -amount_cents END) as net_change
   FROM wallet_transactions
   GROUP BY wallet_id
   HAVING COUNT(*) > 0
   ORDER BY tx_count DESC
   LIMIT 10;
   ```

3. Monitor for idempotency:
   ```sql
   -- Check for duplicate idempotency keys (should be 0)
   SELECT idempotency_key, COUNT(*) 
   FROM wallet_transactions 
   WHERE idempotency_key IS NOT NULL
   GROUP BY idempotency_key 
   HAVING COUNT(*) > 1;
   ```

---

## ROLLBACK PLAN (If Needed)

### Quick Disable (1 minute):
1. In MPD, hide Reserve column via CSS:
   ```javascript
   // Add to staff/master-patient-database.html
   document.querySelectorAll('[id^="reserve-balance-"]').forEach(el => el.parentElement.style.display = 'none');
   ```

### Function Rollback (5 minutes):
1. Revert to previous commit:
   ```bash
   git revert HEAD
   git push origin main
   ```

### Database Rollback (10 minutes):
1. Keep wallet structure but disable usage:
   ```sql
   -- Don't delete tables, just rename to preserve data
   ALTER TABLE wallet_transactions RENAME TO wallet_transactions_backup_YYYYMMDD;
   ```

---

## POST-DEPLOYMENT MONITORING

### First Hour:
- [ ] Watch Netlify function logs every 10 minutes
- [ ] Check for any error alerts
- [ ] Monitor MPD usage by staff

### First Day:
- [ ] Run integrity check queries hourly
- [ ] Check for negative balance attempts
- [ ] Monitor transaction velocity

### First Week:
- [ ] Daily balance reconciliation
- [ ] Weekly transaction audit
- [ ] Staff feedback collection

---

## SUCCESS CRITERIA

✅ **Deployment is successful when:**
1. All patients have wallet records
2. MPD shows balances correctly
3. Add/Remove funds work without errors
4. Transaction history displays properly
5. No negative balances exist
6. Idempotency prevents double charges
7. Function logs show < 1% error rate

---

## NEXT PHASE: Checkout Integration

After 1 week of stable MPD operation, proceed to:
1. **POS Integration** - Wire Reserve into cafe-pos.html
2. **Kiosk Integration** - Add card reader support
3. **Booking Integration** - Allow Reserve for deposits
4. **Shop Integration** - Add to checkout flow

---

## CONTACTS

- **Technical Issues**: Check Netlify logs first
- **Database Issues**: Supabase dashboard → SQL Editor
- **Rollback Decision**: If error rate > 5% or critical bug found

---

Generated: December 2025
Version: 1.0