# Conflict Detection Checklist

Run this checklist before submitting any BioSync PR to prevent conflicts with the production site.

## 1. Dependencies Check ✓
```bash
# No root-level package changes allowed
git diff --name-only origin/main...HEAD | grep -E "^package(-lock)?\.json$"
# Should return nothing

# Check for clean dependency tree
npm ls
# Should show no errors or warnings

# Verify no global dependencies added
git diff origin/main...HEAD -- netlify/functions/*/package.json
# Only function-specific deps allowed
```

## 2. Headers & CSP Check ✓
```bash
# Check if modifying headers
git diff --name-only origin/main...HEAD | grep -E "^(_headers|netlify\.toml)$"
# Should return nothing (not allowed)

# If adding new external resources, document in Research Brief:
- [ ] New domains for script-src:
- [ ] New domains for connect-src:
- [ ] New domains for img-src:
- [ ] Requires 'unsafe-inline': No
- [ ] Requires 'unsafe-eval': No
```

## 3. Routing Conflicts ✓
```bash
# Check for route collisions
git diff --name-only origin/main...HEAD | grep "_redirects"
# Should return nothing (not allowed)

# Verify new function names don't conflict
ls netlify/functions/ | grep -v "biosync-"
# Your functions should ALL start with "biosync-"
```

Existing protected routes:
- `/` - Homepage
- `/staff/*` - Staff portal
- `/admin/*` - Admin area
- `/api/*` - Redirects to functions
- `/.netlify/functions/*` - Direct function access

## 4. CORS Configuration ✓
Verify in any new functions:
```javascript
// Only these origins allowed
const allowedOrigins = [
    'https://bewelllifestylecenters.com',
    process.env.STAGING_DOMAIN
];
```

## 5. Database Migrations ✓
```sql
-- Check RLS is still intact
SELECT * FROM verify_rls_coverage() WHERE issue != 'OK';
-- Should return 0 rows

-- Verify migrations are additive only
-- No DROP TABLE, DROP COLUMN, or ALTER COLUMN TYPE
-- Only ADD COLUMN, CREATE TABLE, CREATE INDEX allowed
```

## 6. Performance & Limits ✓
Check function constraints:
- [ ] Function size < 50MB (zipped)
- [ ] Function timeout < 10 seconds
- [ ] Memory usage < 1024MB
- [ ] Payload size < 6MB

Test cold start:
```bash
# Time first invocation after deploy
time curl https://staging/.netlify/functions/biosync-your-function
# Should be < 3 seconds
```

## 7. CSS/JS Isolation ✓
```bash
# Check for global selectors
git diff origin/main...HEAD -- '*.css' | grep -E "^[+].*(body|html|:root|\*)"
# Should return nothing

# Check for global JS
git diff origin/main...HEAD -- '*.js' | grep -E "^[+].*(window\.|document\.body|document\.documentElement)"
# Should be carefully scoped
```

## 8. Visual Regression ✓
Before submitting PR:
1. Screenshot these pages on main branch:
   - Homepage
   - /staff/
   - /biosync.html
   
2. Apply your changes and screenshot again
3. Compare - should be identical

## 9. Environment Variables ✓
New env vars must be:
- [ ] Documented in Research Brief
- [ ] Added to staging first
- [ ] Not conflicting with existing vars
- [ ] Following naming convention: `BIOSYNC_*`

## 10. Final Checks ✓
```bash
# Run security scan
npm audit
# Should show 0 vulnerabilities

# Check file permissions
find . -type f -name "*.sh" -o -name "*.js" | xargs ls -la
# No files should be executable unless intended

# Verify no sensitive data
git diff origin/main...HEAD | grep -i -E "(password|secret|key|token)"
# Should only be in documentation, not code
```

## Sign-off

Before submitting PR, confirm:
- [ ] All checks above passed
- [ ] Research Brief approved
- [ ] No modifications outside allowed paths
- [ ] Feature flag implemented
- [ ] Tests written and passing
- [ ] No console.log or debug code

**Checked by**: _________________ **Date**: _________________

---

If any check fails, DO NOT submit the PR. Fix the issue or discuss with technical lead first.