# BioSync Launch Checklist 🚀

## Pre-Launch (2 minutes)

### 1. Netlify Environment Variables
Go to Netlify → Site Settings → Environment Variables → **Functions** section:
```
ANTHROPIC_API_KEY=[your Claude API key]
SUPABASE_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_SERVICE_ROLE_KEY=[your service role key]
EMAIL_USER=info@bewelllifestylecenters.com
EMAIL_PASS=[Gmail app password]
OPS_EMAIL=operations@bewelllifestylecenters.com
```

### 2. Node Runtime
- Site Settings → Functions → Runtime settings
- Set to Node.js 18.x or higher

### 3. Supabase Schema
Run once in Supabase SQL editor:
```sql
-- Check if schema exists first
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name = 'biosync_reports';

-- If not exists, run:
-- /sql/biosync-tables-setup.sql
```

### 4. Deploy
```bash
git push
# OR trigger redeploy in Netlify dashboard
```

## 60-Second Smoke Test

### Test Tool
Open `/test-biosync-smoke.html` for automated testing

### Manual Test Option
1. **Test A - Red Flag Patient**
   - Name: Sarah Johnson
   - Health: "History of breast cancer, currently in remission"
   - Expected: Red safety callout with HOLD/OK lists

2. **Test B - Clean Patient**
   - Name: Michael Chen  
   - Health: "Occasional headaches, mild back pain"
   - Expected: Green "✓ No contraindications reported"

## Pass/Fail Gates

### ✅ Must Pass All:
- [ ] Report always generates (never blocked)
- [ ] No "Week 1" mentioned anywhere
- [ ] Labs show umbrella panel first
- [ ] Safety section appears (red or green)
- [ ] No SSN field anywhere
- [ ] Ops email received

### 🔍 Quick Checks:
1. **Viewer URL**: `/biosync-viewer.html?email=test@example.com`
2. **Netlify Logs**: Functions tab → biosync-intake-handler
3. **Database**: Check biosync_reports table in Supabase

## Rollback Plan

If anything fails:
```bash
# Quick rollback
cp netlify/functions/biosync-intake-handler-backup.js netlify/functions/biosync-intake-handler.js
git commit -m "rollback: Revert to backup handler"
git push
```

## Optional Enhancements

### Add Clearance Toggle (later)
```javascript
// In handler, check env var
const showClearanceButton = process.env.REQUIRE_ONCO_CLEARANCE === 'true';
```

### Monitor Performance
- Check function execution time (<10s)
- Monitor Claude API usage
- Review email delivery rates

## Support Contacts

- **Netlify Issues**: Check function logs first
- **Supabase Issues**: Check connection and RLS policies
- **Email Issues**: Verify Gmail app password is current
- **Claude API**: Check API key and credits

---

**Ready to Launch?** Run the smoke test and you're live! 🎉