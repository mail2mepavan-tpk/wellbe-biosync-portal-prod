# Archive Bucket System Documentation

## Overview
The Archive Bucket System provides cloud-based storage for Be Well's accounting and patient archives using Supabase Storage. This ensures long-term retention (2+ years) and centralized access across all locations.

## Architecture

### Components
1. **Supabase Storage Bucket**: `archives` bucket with 5MB file size limit
2. **Archive Metadata Table**: `archive_metadata` tracking all archives
3. **JavaScript Manager**: `archive-bucket-manager.js` handling all operations
4. **Integration Points**: Front desk dashboard, archive viewer, export review

### Data Flow
```
Patient Check-ins → Send to Accounting → LocalStorage (immediate) → Supabase Bucket (backup)
                                      ↓
                              Archive Viewer → Loads from Bucket first, falls back to LocalStorage
```

## Implementation

### 1. Database Setup
Run the SQL script in Supabase SQL Editor:
```sql
-- Location: /sql/create-archives-bucket.sql
-- Creates bucket, metadata table, RLS policies, and helper functions
```

### 2. File Integration

#### Front Desk Dashboard (`front-desk-dashboard.html`)
- Added `archive-bucket-manager.js` script
- Modified `sendToAccounting()` to save to bucket after localStorage
- Archives automatically sync to cloud on creation

#### Archive Viewer (`archive-viewer.html`)
- Added bucket manager and Supabase scripts
- Modified `loadArchive()` to check bucket first, then localStorage
- Added "Cloud Status" button for migration tools

#### Export Review (`accounting/export-review.html`)
- Added bucket manager for saving finalized accounting data
- Both `exportToAccounting()` and `manualExport()` save to cloud

### 3. Archive Types
The system handles four archive types:
- `daily_summary`: Daily patient summaries
- `accounting_export`: Initial accounting export
- `accounting_final`: Reviewed and finalized data
- `front_desk_archive`: Complete front desk archives

### 4. File Structure
Archives are organized in the bucket as:
```
archives/
├── Birmingham/
│   ├── 2025/
│   │   ├── 01/
│   │   │   ├── accounting_export_2025-01-15.json
│   │   │   ├── accounting_final_2025-01-15.json
│   │   │   └── front_desk_archive_2025-01-15.json
│   │   └── 02/
│   └── 2024/
├── Berkley/
└── UWM/
```

## Usage

### Automatic Archiving
Archives are automatically saved to the cloud when:
- Staff clicks "Send to Accounting Analytics"
- Accounting review is completed
- Daily summaries are generated

### Manual Operations

#### Check Cloud Status
1. Open Archive Viewer
2. Click "Cloud Status" button
3. View connection status and archive counts
4. Option to migrate local archives if needed

#### Migrate Local Archives
1. Click "Cloud Status" in Archive Viewer
2. System will detect unmigrated archives
3. Confirm migration when prompted
4. Wait for completion (shows progress)

### Testing
Use `/test-archive-bucket.html` to:
- Test Supabase connection
- Save/retrieve test archives
- List all cloud archives
- Count local vs cloud archives
- Trigger manual migration

## API Reference

### ArchiveBucketManager Methods

#### saveArchive(date, location, type, data)
Saves an archive to both localStorage and Supabase bucket.
```javascript
const result = await archiveBucketManager.saveArchive(
    '2025-01-15',
    'Birmingham',
    'accounting_export',
    archiveData
);
```

#### getArchive(date, location, type)
Retrieves an archive from bucket or localStorage.
```javascript
const result = await archiveBucketManager.getArchive(
    '2025-01-15',
    'Birmingham',
    'accounting_export'
);
```

#### listArchives(startDate, endDate, location)
Lists all archives in a date range.
```javascript
const result = await archiveBucketManager.listArchives(
    '2025-01-01',
    '2025-01-31',
    'Birmingham'
);
```

#### migrateLocalArchives()
Migrates all localStorage archives to cloud.
```javascript
const result = await archiveBucketManager.migrateLocalArchives();
// Returns: { success: true, migrated: 45, errors: [] }
```

## Troubleshooting

### Common Issues

1. **"Cloud storage is not available"**
   - Ensure Supabase scripts are loaded
   - Check browser console for errors
   - Verify internet connection

2. **"Failed to save to bucket"**
   - Check Supabase service status
   - Verify RLS policies are correct
   - Ensure bucket has space (5MB limit per file)

3. **Archives not appearing in viewer**
   - Check location filter matches archive location
   - Verify date range includes archive dates
   - Try "Cloud Status" to see if archives exist

### Debug Mode
Enable console logging to see detailed operations:
```javascript
// In browser console
localStorage.setItem('debug_archives', 'true');
```

## Security

### Row Level Security (RLS)
- All authenticated users can read archives
- All authenticated users can create archives
- Only admins can delete archives
- Bucket is private (requires authentication)

### Data Privacy
- No patient PHI in file paths
- Archives use patient IDs, not names in metadata
- Secure signed URLs for downloads (1-hour expiry)

## Maintenance

### Regular Tasks
1. **Monthly**: Check archive counts match between local and cloud
2. **Quarterly**: Review large archives (>1MB) for optimization
3. **Yearly**: Archive old data to cold storage if needed

### Backup Strategy
- Primary: Supabase bucket (managed backups)
- Secondary: localStorage on each computer
- Tertiary: Daily database backups include metadata

## Migration from localStorage

### Initial Migration Steps
1. Open Archive Viewer on main computer
2. Click "Cloud Status"
3. System detects unmigrated archives
4. Confirm and start migration
5. Repeat on each location's computer

### Verification
After migration:
1. Check cloud archive count matches local
2. Test loading recent archives
3. Verify all locations can access
4. Clear old localStorage if desired (optional)

## Future Enhancements
- [ ] Automatic daily migration cron job
- [ ] Archive compression for large datasets  
- [ ] Read-only archive viewer for management
- [ ] Automated archive cleanup (>2 years)
- [ ] Email notifications for failed uploads