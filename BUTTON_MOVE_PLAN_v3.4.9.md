# Button Move Plan - v3.4.9 Daily Accounting Report
Date: July 29, 2025

## Current State (v3.4.8)
- File: accounting/daily-entry.html
- Buttons currently at BOTTOM of page (lines 625-639)
- Buttons are in a div with class "action-buttons"

## Button Details
Located at lines 625-639:
- Print Report (lines 625-627)
- Download PDF & Save to Dropbox (lines 628-630)
- Send to Accounting (lines 631-633)
- Send via Gmail (lines 634-636)
- Export to CSV (lines 637-639)

## Changes to Make
1. Move entire action-buttons div from bottom to top
2. Place after the main heading
3. No other changes to functionality or styling

## Rollback Commands
```bash
# Quick rollback to v3.4.8
git checkout HEAD~1

# Or restore backup
cp accounting/daily-entry.html.backup-v3.4.8 accounting/daily-entry.html
```

## Success Criteria
- Buttons appear at top of page
- All functionality remains unchanged
- No other modifications to the page