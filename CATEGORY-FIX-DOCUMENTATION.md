# Cafe Menu Category Fix Documentation

## Current Issue
All menu items on the customer-facing menus (Birmingham, Berkeley, UWM) are showing under "Other" category instead of their proper categories (Smoothies, Bowls, Coffee, etc.).

## Root Cause
The `/netlify/functions/get-cafe-menu.js` endpoint is only returning the `reporting_category` field from `cafe_items` table, which is:
- Often NULL or empty
- Intended for analytics/reporting, not customer display
- Different from the actual display categories stored in `cafe_categories` table

## Database Structure
The system has TWO category systems:

### 1. Display Categories (What customers should see)
- Table: `cafe_categories` (Smoothies, Bowls, Coffee, etc.)
- Table: `cafe_item_category_map` (links items to categories)
- Purpose: Customer-facing menu organization

### 2. Reporting Categories (For analytics)
- Field: `cafe_items.reporting_category`
- Purpose: Business analytics and reports
- Often NULL, causing fallback to "Other"

## Required Fix

### Backend Changes (`/netlify/functions/get-cafe-menu.js`)

Replace current query:
```javascript
const { data, error } = await supabase
    .from('cafe_items')
    .select(`
        *,
        cafe_item_locations!inner(
            price_cents,
            is_available,
            stock_on_hand,
            sold_out
        )
    `)
```

With proper JOIN query:
```javascript
const { data, error } = await supabase
    .from('cafe_items')
    .select(`
        *,
        cafe_item_locations!inner(
            price_cents,
            is_available,
            stock_on_hand,
            sold_out
        ),
        cafe_item_category_map!left(
            cafe_categories(
                id,
                name,
                sort_index
            )
        )
    `)
```

### Frontend Changes (All menu files)

Update category extraction logic in:
- `/customer/menu-birmingham.html`
- `/customer/menu-berkley.html`
- `/customer/menu-uwm.html`

From:
```javascript
const category = item.reporting_category || 'Other';
```

To:
```javascript
// Get first category from the proper category mapping
const category = item.cafe_item_category_map?.[0]?.cafe_categories?.name || 'Other';
```

### Testing Required
1. Verify all items show in correct categories
2. Handle items with multiple categories (show in first/primary)
3. Test all three locations
4. Ensure items without categories still show under "Other"
5. Check category sorting order

### Estimated Time
- Development: 1 hour
- Testing: 30-45 minutes
- Total: ~2 hours

### Risk Assessment
- Medium risk: Changes backend API response structure
- Requires careful testing to avoid breaking menu display
- Should be done during low-traffic hours