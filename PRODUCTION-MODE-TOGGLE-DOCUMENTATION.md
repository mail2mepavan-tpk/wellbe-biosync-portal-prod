# Production Mode Toggle Documentation

## Overview
The Production Mode Toggle allows you to switch between stable production mode and experimental features with a single button click on the Front Desk Dashboard.

## Location
The toggle button is located in the Front Desk Dashboard header, labeled with a "BETA" indicator.

## Features

### When Production Mode is ENABLED (Green button):
- ✅ Uses only the stable production check-in system
- ✅ Disables enhanced check-in system
- ✅ Uses single sync mechanism (dropbox-sync only)
- ✅ Automatically cleans up duplicate entries
- ✅ Optimizes localStorage by removing temporary data
- ✅ Removes deleted patient tracking
- ✅ Maximum stability for daily operations

### When Production Mode is DISABLED (Red button):
- ⚠️ Enhanced check-in system is active
- ⚠️ Multiple sync systems running (can cause race conditions)
- ⚠️ May experience duplicate check-ins
- ⚠️ Experimental features enabled
- ⚠️ Use for testing new features only

## How to Use

### Enable Production Mode:
1. Click the red "Enable Production Mode" button
2. Confirm the action in the dialog
3. System will:
   - Clean up any duplicates
   - Optimize storage
   - Disable experimental features
   - Refresh the page
4. Button turns green showing "Production Mode Active"

### Disable Production Mode:
1. Click the green "Production Mode Active" button
2. Confirm you want to re-enable experimental features
3. System will refresh with all features enabled
4. Button turns red showing "Enable Production Mode"

## Technical Details

### localStorage Keys Set:
- `PRODUCTION_MODE`: 'true' or 'false'
- `ENHANCED_CHECKIN_ENABLED`: 'false' when production mode is on
- `USE_PRODUCTION_CHECKIN`: 'true' when production mode is on
- `DISABLE_ENHANCED_SYNC`: 'true' when production mode is on
- `DISABLE_REALTIME_SYNC`: 'true' when production mode is on
- `USE_DROPBOX_SYNC_ONLY`: 'true' when production mode is on

### Files Involved:
- `/front-desk-dashboard.html` - Toggle button and function
- `/js/production-mode-config.js` - Configuration management
- `/production-stability-toggle.html` - Standalone management page

## Recommendations
- **For daily operations**: Keep Production Mode ENABLED (green)
- **For testing**: Temporarily disable Production Mode
- **After testing**: Always re-enable Production Mode

## Created
October 13, 2025 - In response to duplicate check-in issues in UWM production