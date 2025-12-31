# 🚨 CRITICAL: Force Clear Browser Cache

## The Problem
Your browser is stubbornly holding onto old JavaScript files despite multiple attempts to update them.

## Solution: Force Clear Cache with DevTools

### Step 1: Open Chrome DevTools
- Press `F12` or right-click → Inspect

### Step 2: Disable Cache
1. Click the **Network** tab
2. Check the **"Disable cache"** checkbox at the top
3. **IMPORTANT**: Keep DevTools open!

### Step 3: Hard Refresh
- With DevTools still open, press `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)

### Alternative Method: Clear Site Data
1. In DevTools, go to **Application** tab
2. Find **Storage** on the left sidebar
3. Click **Clear site data**
4. Check all boxes
5. Click **Clear site data** button

### Nuclear Option: Incognito Mode
- Open the page in an Incognito/Private window
- This bypasses ALL caching

## What You Should See After Clearing Cache

✅ **No more errors**: The 400 error for services query will be gone
✅ **Patient names**: Will display correctly in appointments
✅ **Console logs**: Should show "Week view fix loaded!" from week-view-fix-v2.js
✅ **Services query fix**: Should show "Services query fix loading..."

## Why This Is Happening

Chrome aggressively caches JavaScript files. Even with cache-busting query parameters, sometimes the browser holds onto old versions. The "Disable cache" option in DevTools is the most reliable way to force fresh file loads during development.

## Verification

After clearing cache, check the Network tab in DevTools:
- You should see `week-view-fix-v2.js` loading (not the old week-view-fix.js)
- You should see `services-query-fix.js` loading
- All files should show status 200 (not 304 cached)