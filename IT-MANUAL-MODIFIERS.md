# 📘 IT MANUAL: CAFE MODIFIER SYSTEM

## 🎯 QUICK REFERENCE - COMMON ISSUES & FIXES

### Issue: "Modifiers showing FREE instead of prices"
**Symptom**: All smoothie add-ons show as "Free"  
**Cause**: API returns `price_cents` but code expects `price_delta_cents`  
**Fix Location**: `/staff/cafe-pos.html` lines 1885-1892  
**Solution**: 
```javascript
// Map price_cents to price_delta_cents
price_delta_cents: mod.price_delta_cents !== undefined ? mod.price_delta_cents : (mod.price_cents || 0)
```

### Issue: "Required modifiers won't let me add to cart"
**Symptom**: Even after selecting required options, "Add to Cart" stays disabled  
**Cause**: Missing `validateModifiers()` call after selection  
**Fix Location**: `/staff/cafe-pos.html` line 2587  
**Solution**:
```javascript
updateCurrentPrice();
validateModifiers();  // ADD THIS LINE
```

## 📊 SYSTEM ARCHITECTURE

### Two Modifier Systems:

#### 1. Complex Modifier Groups (Smoothies, Bowls, Bagels)
- Stored in: `modifier_groups` 
- Price field: `price_delta_cents`
- Example: Smoothie Add-Ons, Choose Bagel
- Supports: Required/Optional, Max selections

#### 2. Simple Add-Ons (Masa Chips, Simple items)  
- Stored in: `add_ons` array
- Price field: `price_cents`
- Example: Masa Chips variations
- Always optional

## 🔍 DIAGNOSTIC FLOWCHART

```
Customer reports modifier issue
            ↓
    Is it showing wrong price?
    /                      \
   YES                      NO
    ↓                       ↓
Check price mapping    Is it blocking cart?
(lines 1885-1892)           ↓
                           YES
                            ↓
                   Check validateModifiers()
                   call (line 2587)
```

## 🛠️ TROUBLESHOOTING STEPS

### 1. Identify the Issue Type
- Open browser console (F12)
- Click on problematic item
- Look for console errors

### 2. Use Diagnostic Tools
- `/diagnose-required-modifiers.html` - Test validation logic
- `/diagnose-bagel-modifiers.html` - Test specific items
- Check if issue is in POS, Kiosk, or both

### 3. Check Data Structure
```javascript
// In console, check selectedModifiers structure:
console.log(selectedModifiers);

// Should show:
{
  "GroupName_ModifierId": {
    groupName: "GroupName",
    modifierId: "ModifierId",
    price: 100
  }
}
```

### 4. Verify Function Calls
- `toggleModifier()` should call:
  1. Update selectedModifiers
  2. updateCurrentPrice()
  3. validateModifiers() ← Often missing!

## 🔧 COMMON FIXES

### Fix 1: Price Display Issues
```javascript
// Check if modifier has price_delta_cents
if (!modifier.price_delta_cents && modifier.price_cents) {
    modifier.price_delta_cents = modifier.price_cents;
}
```

### Fix 2: Validation Issues  
```javascript
// Ensure validation runs after selection
function toggleModifier(...) {
    // ... selection code ...
    updateCurrentPrice();
    validateModifiers(); // Must be here!
}
```

### Fix 3: Button Not Updating
```javascript
// Force button update in validateModifiers()
if (isValid) {
    addButton.style.opacity = '1';
    addButton.disabled = false;  // Add this
} else {
    addButton.style.opacity = '0.5';
    addButton.disabled = true;   // Add this
}
```

## 📁 KEY FILES REFERENCE

### `/staff/cafe-pos.html`
- Main POS interface
- Lines 1885-1892: Price mapping
- Line 2587: Validation call
- Lines 2025-2052: validateModifiers function

### `/customer/cafe-kiosk.html`
- Customer kiosk interface  
- Line 1981: Has validateModifiers() call
- Lines 2000-2020: validateModifiers function

### `/netlify/functions/cafe-catalog.js`
- Returns item data with modifiers
- Check if returns price_cents or price_delta_cents

## 🚨 EMERGENCY PROCEDURES

### If Everything Breaks:
1. Run: `./backups/critical-backup-v3.9.38-20251102-195627/emergency-recovery.sh`
2. Choose option 2 to restore POS
3. Test with a smoothie and bagel

### Quick Rollback:
```bash
# Revert POS to working state
git checkout fdb6da9e -- staff/cafe-pos.html

# Revert to before any modifier changes  
git checkout ce110c1c -- staff/cafe-pos.html
```

## 📊 DATABASE REFERENCE

### Key Tables:
- `cafe_items` - Menu items with modifier_groups (JSONB)
- `cafe_modifier_groups` - Group definitions (is_required, max_selections)
- `cafe_modifiers` - Individual modifiers with price_delta_cents
- `item_add_ons` - Simple add-ons with price_cents

### Check Modifier Prices:
```sql
SELECT name, price_delta_cents 
FROM cafe_modifiers 
WHERE group_name = 'Smoothie Add On';
```

## ✅ VALIDATION CHECKLIST

Before declaring fixed:
- [ ] Test smoothie with add-ons (prices show correctly?)
- [ ] Test bagel with required choice (can add to cart?)
- [ ] Test in both POS and Kiosk
- [ ] Check browser console for errors
- [ ] Verify selectedModifiers structure

---
**Last Updated**: November 2, 2025 - v3.9.38  
**Critical Backup**: critical-backup-v3.9.38-20251102-195627