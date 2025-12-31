# Simple 5-Minute Sync System

## Overview
This is a clean, simple synchronization system that syncs local storage to Supabase every 5 minutes.

## How It Works

1. **Local Storage is Primary**
   - Each computer maintains its own local storage
   - All operations (add, edit, delete) happen locally first
   - UI updates immediately from local storage

2. **5-Minute Sync to Cloud**
   - Every 5 minutes, local changes sync to Supabase
   - Downloads any new patients from other computers
   - Uploads local changes to share with other computers

3. **Deleted Patients**
   - Deleted patients are tracked in `deletedPatients` list
   - Deleted patients are removed from cloud
   - Deleted patients won't sync back from cloud

## Files

1. **simple-5min-sync.js**
   - Core sync engine
   - Handles 5-minute interval sync
   - Manages local/cloud data comparison

2. **init-simple-sync.js**
   - Disables all other sync systems
   - Initializes the 5-minute sync
   - Sets up delete function

3. **front-desk-dashboard.html**
   - Updated to use simple sync
   - Removed complex sync imports

## Benefits

- **Simple**: One sync every 5 minutes, not continuous
- **Reliable**: Local storage works even if cloud is down
- **Clean**: No competing sync systems
- **Fast**: UI updates instantly from local storage
- **Shared**: Changes sync between computers every 5 minutes

## Usage

The system starts automatically when the dashboard loads. No configuration needed.

To manually trigger a sync:
```javascript
window.simple5MinSync.sync();
```

To stop sync:
```javascript
window.simple5MinSync.destroy();
```