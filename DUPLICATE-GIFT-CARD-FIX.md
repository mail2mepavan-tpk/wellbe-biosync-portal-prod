# Duplicate Gift Card Balance Display Fix

## Problem
There's a duplicate "Gift Card Balance $0.00" section appearing in the patient wallet interface, shown as a separate card/section below the main Reserve wallet display.

## Solution
I've created two approaches to hide this duplicate display:

### 1. CSS Solution
**File**: `/css/hide-duplicate-gift-card.css`

Add this to any page showing the duplicate:
```html
<link rel="stylesheet" href="/css/hide-duplicate-gift-card.css">
```

### 2. JavaScript Solution  
**File**: `/js/hide-duplicate-gift-card.js`

Add this to any page showing the duplicate:
```html
<script src="/js/hide-duplicate-gift-card.js"></script>
```

### 3. Quick Inline Fix
If you need an immediate fix, add this to the page's `<style>` section:
```css
/* Hide duplicate gift card display */
.card:has(span:contains("Gift Card Balance $0.00")):not(:has(.reserve-breakdown)) {
    display: none !important;
}
```

## Where to Apply
Based on the structure, the duplicate is likely appearing in:
- `/my-reserve.html` (patient-facing Reserve page)
- `/staff/patient-wallet.html` (staff patient wallet management)
- Any page that includes the reserve balance widget

## How It Works
The solution:
1. Identifies elements containing "Gift Card Balance" and "$0.00"
2. Ensures they're NOT part of the main Reserve wallet system
3. Hides only the duplicate standalone gift card sections
4. Preserves the gift card balance shown within the Reserve breakdown

## Testing
After applying the fix:
1. Verify the duplicate "Gift Card Balance $0.00" card is hidden
2. Confirm the Reserve wallet still shows all balances correctly
3. Check that the gift card shadow balance in the breakdown is still visible

## Alternative Quick Fix
If you can identify the specific element creating the duplicate, you can add an ID and hide it directly:
```javascript
// Add to the page's script section
document.addEventListener('DOMContentLoaded', function() {
    // Find and hide the duplicate gift card section
    const duplicateCard = document.querySelector('.card:has(span:contains("Gift Card Balance $0.00"))');
    if (duplicateCard && !duplicateCard.closest('#walletBalance')) {
        duplicateCard.style.display = 'none';
    }
});
```

## Permanent Solution
To permanently fix this:
1. Find the component or include that's creating the duplicate gift card display
2. Remove it from the template or conditionally hide it when the Reserve system is active
3. Update any legacy code that's still creating separate gift card balance displays

## Notes
- The duplicate might be coming from a legacy gift card system component
- It could be an included widget or iframe
- The fix preserves all Reserve wallet functionality while hiding only the duplicate