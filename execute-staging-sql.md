# Execute Staging SQL Instructions

## Option 1: Supabase Dashboard (Recommended)
1. Go to your STAGING Supabase project dashboard
2. Navigate to SQL Editor
3. Open the file: `/sql/staging-test-wallets-final.sql`
4. Copy the entire contents
5. Paste into SQL Editor
6. Click "Run" button
7. You should see: "Success. 14 rows affected"

## Option 2: Command Line (if you have Supabase CLI)
```bash
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/

# Make sure you're connected to STAGING (not production!)
npx supabase db push --db-url "YOUR_STAGING_DATABASE_URL" < sql/staging-test-wallets-final.sql
```

## Verification Query
After running, verify with this query:
```sql
SELECT wallet_number, wallet_status, pin_retry_count, locked_until 
FROM wallet_accounts 
WHERE wallet_number LIKE '7034%'
ORDER BY wallet_number;
```

Should return 7 rows with wallets 7034100000000001 through 7034100000000007.

## Next Steps
Once verified, open in your browser:
`/test-wallet-auth-page.html`

And click "Run All Tests" to verify security features!