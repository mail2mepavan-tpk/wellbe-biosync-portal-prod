# 🚨 CLAUDE EMERGENCY RECOVERY COMMANDS

## IF YOU CRASH, RUN THESE COMMANDS IMMEDIATELY:

```bash
# 1. WHERE AM I?
cd "/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/"
pwd

# 2. WHAT WAS I WORKING ON?
ls -la ANTI-ALZHEIMERS*.md | head -5
cat ANTI-ALZHEIMERS-CAFE-FIXES-2024-10-24.md

# 3. WHAT'S THE CURRENT STATE?
git status
git log --oneline -5

# 4. WHAT FILES WERE RECENTLY MODIFIED?
find . -type f -mtime -1 -name "*.html" -o -name "*.js" | grep -E "(cafe|unified)" | head -20
```

## 🎯 QUICK CONTEXT RECOVERY

### TODAY'S WORK (October 24, 2024)
- **WHAT**: Fixed café POS/Kiosk modifier system
- **WHY**: User said "the pos and the kiosk should have the same features"
- **RESULT**: "OK, so far everything seems to be working"

### KEY FILES TO CHECK
1. `/staff/unified-item-manager.html` - Menu management interface
2. `/staff/cafe-pos.html` - POS ordering system
3. `/netlify/functions/cafe-catalog.js` - API that serves menu data
4. `/customer/cafe-kiosk.html` - Customer kiosk interface

### RECENT PROBLEMS SOLVED
1. ✅ Modifiers not showing → Fixed modal display CSS
2. ✅ Cart.push error → Cart is object with items array
3. ✅ 409 deletion error → Added cafe_order_items to cascade
4. ✅ Items not showing at locations → Fixed is_available checking
5. ✅ Add-ons in main menu → Added kiosk_visible filter

### DATABASE CONNECTION
```javascript
const SUPABASE_URL = 'https://zyszsqgdlrpnunkegipk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
```

### EMERGENCY CONTACTS
- **Live Site**: https://bewelllifestylecenters.com
- **GitHub**: https://github.com/scozzetto/wellbe-biosync-portal
- **Supabase**: https://app.supabase.com/project/zyszsqgdlrpnunkegipk

## 🔥 CRITICAL RECOVERY STEPS

### If POS Not Working:
```bash
# Check for errors
grep -n "error\|Error" staff/cafe-pos.html | tail -20

# Check recent changes
git diff HEAD~1 staff/cafe-pos.html
```

### If Items Not Showing:
```sql
-- Run in Supabase SQL Editor
SELECT i.name, il.* 
FROM cafe_items i
LEFT JOIN cafe_item_locations il ON i.id = il.item_id
WHERE i.is_active = true
ORDER BY i.name;
```

### If Can't Delete Item:
```sql
-- Force delete in order
DELETE FROM cafe_order_items WHERE item_id = '[ITEM_ID]';
DELETE FROM cafe_item_category_map WHERE item_id = '[ITEM_ID]';
DELETE FROM cafe_item_modifiers WHERE item_id = '[ITEM_ID]';
DELETE FROM cafe_item_locations WHERE item_id = '[ITEM_ID]';
DELETE FROM item_add_ons WHERE item_id = '[ITEM_ID]';
DELETE FROM cafe_items WHERE id = '[ITEM_ID]';
```

## 🎯 TESTING CHECKLIST
- [ ] POS shows items for selected location
- [ ] Clicking item shows modifier modal
- [ ] Can select modifiers without errors
- [ ] Can add item to cart
- [ ] Kiosk shows same modifiers as POS
- [ ] Unified manager saves location settings
- [ ] Can delete items without 409 errors

## 💡 REMEMBER
- User prefers direct fixes over new tools/URLs
- Always test in Birmingham location first
- Cart is an object: `cart.items.push()` not `cart.push()`
- Modals use `.show` class not inline styles
- All three locations: Birmingham, Berkeley, UWM

---
**IF NOTHING ELSE WORKS**: Read `/ANTI-ALZHEIMERS-CAFE-FIXES-2024-10-24.md` completely