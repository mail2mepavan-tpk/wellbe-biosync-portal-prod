# Daily Summary Notes Feature - Implementation Plan

## Overview
Add a notes/miscellaneous section to capture special circumstances, adjustments, or important information for the daily accounting report.

## Where to Add the Notes Input

### On Export to Accounting Page (`export-review.html`)
Add this section right after the header, before the patient list:

```html
<!-- New Notes Section -->
<div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <h3 style="color: #333; margin-bottom: 15px; font-size: 1.3em;">
        <i class="fas fa-sticky-note"></i> Daily Notes / Miscellaneous Items
    </h3>
    <textarea 
        id="dailyNotes"
        style="width: 100%; min-height: 100px; padding: 10px; border: 2px solid #ddd; border-radius: 5px; font-size: 14px; resize: vertical;"
        placeholder="Enter any special notes, adjustments, or miscellaneous items for today's report..."
    ></textarea>
    <p style="font-size: 12px; color: #666; margin-top: 5px;">
        These notes will appear in the daily summary report under the Practitioner Summary section.
    </p>
</div>
```

## How It Will Appear in the Daily Summary

### Current Report Structure:
1. **Service Summary** - Total patients and service breakdown
2. **Café/Retail Summary** - Additional revenue
3. **Practitioner Summary** - Who saw which patients
4. **Grand Total**

### New Report Structure:
1. **Service Summary** - Total patients and service breakdown
2. **Café/Retail Summary** - Additional revenue
3. **Practitioner Summary** - Who saw which patients
4. **Daily Notes** - NEW SECTION
5. **Grand Total**

### Daily Notes Section Styling:
```html
<div class="report-section">
    <h2 class="section-title">Daily Notes</h2>
    <div style="background: #fffacd; padding: 15px; border-radius: 8px; border-left: 4px solid #ffd700;">
        <div style="color: #333; line-height: 1.6; white-space: pre-wrap;">
            <!-- Notes content here -->
        </div>
    </div>
</div>
```

## Example Use Cases

### Example 1 - Adjustments
```
- Refunded $75 for missed appointment (Transaction #A123)
- Applied 15% discount for veteran customer
- Waived $25 late fee for long-time patient
```

### Example 2 - Special Circumstances
```
- Power outage 2-3pm, rescheduled 4 appointments
- New practitioner shadowing Dr. Tom
- Fire drill at 11:30am caused 15min delay
```

### Example 3 - Inventory/Cash Notes
```
- Cash drawer over by $10.50 (extra tip not recorded)
- Low on massage oil - order placed
- Credit card machine offline 9-10am, used backup
```

## Implementation Details

### Storage
- Notes will be stored with the daily export data
- Include in email body when sending to accounting
- Save in CSV export for records

### Character Limit
- Suggest 1000 character limit to keep reports concise
- Show character count below textarea

### Validation
- Strip any HTML/scripts for security
- Preserve line breaks for formatting
- Auto-save as user types (localStorage)

## Benefits

1. **Better Communication** - Front desk can explain anomalies
2. **Audit Trail** - Document special circumstances
3. **Context** - Accounting understands variations
4. **Flexibility** - Capture anything not in standard categories

## Visual Preview
See `daily-summary-notes-example.html` for a working demo showing:
- Input field on export page
- How notes appear in final report
- Responsive design for print/email