# Salesforce Sync Cutover & Rollback Plan

## Pre-Deployment Checklist

### 1 Week Before
- [ ] Salesforce sandbox testing complete
- [ ] All test cases passed in staging
- [ ] Backup current production database
- [ ] Staff training materials prepared
- [ ] Rollback scripts tested
- [ ] Monitor dashboard deployed to staging

### 1 Day Before
- [ ] Verify Salesforce API credentials
- [ ] Test Salesforce connectivity from production
- [ ] Clear any pending items in current sync queue
- [ ] Schedule deployment window (low-traffic time)
- [ ] Notify staff of upcoming changes

### Day Of Deployment
- [ ] Final production backup
- [ ] Verify all locations closed or low traffic
- [ ] Have Salesforce admin on standby

---

## Deployment Steps

### Phase 1: Infrastructure (15 minutes)
1. **Deploy Database Changes**
   ```sql
   -- Run migration script
   psql $DATABASE_URL < add_salesforce_sync_fields.sql
   ```

2. **Deploy Netlify Functions**
   ```bash
   git push origin main
   # Netlify auto-deploys functions
   ```

3. **Verify Functions Active**
   - Check Netlify dashboard
   - Test health endpoint

### Phase 2: Soft Launch (30 minutes)
1. **Enable for Single Location**
   ```javascript
   // In patient-checkin.html
   if (location === 'Birmingham') {
     enableSalesforceSync = true;
   }
   ```

2. **Monitor First Check-ins**
   - Watch sync monitor
   - Verify Salesforce records created
   - Check for errors

3. **Gradual Rollout**
   - Enable Berkley (wait 15 min)
   - Enable UWM (wait 15 min)
   - Enable manual sync button

### Phase 3: Full Activation (15 minutes)
1. **Enable Background Queue**
   ```bash
   # Add to Netlify scheduled functions
   0 */5 * * * process-sync-queue
   ```

2. **Update Staff Portal**
   - Add sync monitor link
   - Show sync status in dashboard

3. **Final Verification**
   - Process test check-in at each location
   - Verify all sync successfully

---

## Rollback Procedures

### Level 1: Disable Sync Only (2 minutes)
**When to use:** Salesforce API issues but check-ins working

```javascript
// Emergency disable in netlify.toml
[build.environment]
  DISABLE_SALESFORCE_SYNC = "true"
```

**Steps:**
1. Set environment variable in Netlify
2. Redeploy (automatic)
3. Check-ins continue, sync queues

### Level 2: Hide UI Elements (5 minutes)
**When to use:** Sync causing confusion but not breaking

```javascript
// In front-desk-dashboard.html
const SHOW_SYNC_STATUS = false;

// Hide sync status column
if (!SHOW_SYNC_STATUS) {
  document.querySelector('.sync-column').style.display = 'none';
}
```

### Level 3: Full Rollback (15 minutes)
**When to use:** Critical issues affecting check-ins

1. **Revert Git Commit**
   ```bash
   git revert HEAD
   git push origin main
   ```

2. **Keep Database Changes**
   - Don't rollback schema
   - Columns don't affect existing functionality

3. **Clear Sync Queue**
   ```sql
   UPDATE salesforce_sync_queue 
   SET status = 'cancelled' 
   WHERE status IN ('pending', 'processing');
   ```

---

## Monitoring During Cutover

### Real-Time Dashboards
1. **Netlify Functions Log**
   ```
   https://app.netlify.com/sites/YOUR-SITE/functions
   ```

2. **Supabase Dashboard**
   ```
   https://app.supabase.com/project/YOUR-PROJECT/editor
   ```

3. **Salesforce Developer Console**
   - Monitor API usage
   - Check for errors

### Key Metrics to Watch
- Check-in completion time (should stay < 5 sec)
- Sync success rate (target > 95%)
- API calls per minute (stay under limits)
- Error rate by type
- Queue depth (should stay < 50)

---

## Staged Testing Approach

### Stage 1: Internal Testing (1 week)
- Staff use test patient names
- Prefix with "TEST-" for easy identification
- Full sync enabled
- Clean up test data after

### Stage 2: Pilot Program (3 days)
- Select 10 frequent patients
- Inform them they're helping test
- Monitor their check-ins closely
- Get feedback

### Stage 3: Soft Launch (1 week)
- Enable for all but don't announce
- Monitor success rates
- Fix edge cases
- Build confidence

### Stage 4: Full Launch
- Update website/materials
- Train all staff
- Enable all features
- Celebrate!

---

## Communication Plan

### For Staff
**Pre-Launch Email:**
```
Subject: New Salesforce Integration - Tuesday 8am

Team,

We're upgrading our check-in system to sync with Salesforce automatically. 

What's changing:
- Check-ins will now create/update Salesforce records
- You'll see sync status in the dashboard
- A new monitor shows sync health

What's NOT changing:
- The check-in process stays the same
- All current features still work
- Speed and reliability unchanged

Training video: [link]
Questions? Reply to this email.
```

### For Patients
**If Asked:**
"We've upgraded our system to better track your visits and provide personalized care. The check-in process is exactly the same!"

---

## Post-Deployment

### Day 1
- [ ] Monitor all check-ins
- [ ] Address any issues immediately
- [ ] Gather staff feedback
- [ ] Check Salesforce data quality

### Week 1
- [ ] Review sync success rates
- [ ] Optimize slow queries
- [ ] Update documentation
- [ ] Plan next features

### Month 1
- [ ] Full system audit
- [ ] Performance review
- [ ] Feature requests from staff
- [ ] Plan Phase 2 enhancements