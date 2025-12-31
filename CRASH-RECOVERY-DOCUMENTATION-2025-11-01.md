# 🚨 CRASH RECOVERY DOCUMENTATION - BE WELL WEBSITE
**Date**: November 1, 2025  
**Version**: v3.9.36  
**Backup Directory**: `/CRITICAL-BACKUPS-20251101-103956/`

## 🎯 RECENT WORK SUMMARY (November 1, 2025)

### 1. CAFE VARIATIONS FIX
- **Problem**: Variations (12 oz, 16 oz) weren't showing in kiosk despite being configured
- **Solution**: Modified `cafe-catalog.js` to fetch ALL variations regardless of `is_active` status
- **File Changed**: `/netlify/functions/cafe-catalog.js` (lines 148-161)
- **Git Commit**: e53b3a38

### 2. CUSTOM PRICE FEATURE
- **Request**: "Add option to pop up a register where we can just type in a price"
- **Implementation**: Added green "Custom Price" button in POS categories
- **Files Changed**: `/staff/cafe-pos.html`
  - Added custom price modal (lines 1344-1374)
  - Added JavaScript functions (lines 3767-3823)
  - Added Enter key support (lines 1521-1532)
- **Git Commit**: 25194004

## 📁 BACKUP CONTENTS

### Directory Structure:
```
/CRITICAL-BACKUPS-20251101-103956/
├── database-exports/
│   ├── cafe_items_complete.json
│   ├── item_add_ons_complete.json
│   ├── cafe_modifiers_complete.json
│   └── full_schema.sql
├── critical-files/
│   ├── cafe-pos.html
│   ├── cafe-kiosk.html
│   ├── cafe-catalog.js
│   └── unified-item-manager.html
├── git-state/
│   ├── current-branch.txt
│   ├── last-commits.log
│   └── working-changes.diff
└── recovery-scripts/
    ├── restore-to-previous.sh
    ├── check-database.sql
    └── verify-backup.html
```

## 🔧 RECOVERY PROCEDURES

### A. IF VARIATIONS STOP SHOWING IN KIOSK:
```javascript
// In cafe-catalog.js, ensure this code exists at line 148:
// ALSO get variations regardless of active status
const { data: variationsData, error: variationsError } = await supabase
    .from('item_add_ons')
    .select('*')
    .in('item_id', itemIds)
    .eq('category', 'variation');

if (!variationsError && variationsData) {
    // Add variations that might not be active
    const variationIds = variationsData.map(v => v.id);
    const existingIds = itemAddOns.map(a => a.id);
    const newVariations = variationsData.filter(v => !existingIds.includes(v.id));
    itemAddOns = [...itemAddOns, ...newVariations];
}
```

### B. IF CUSTOM PRICE BUTTON DISAPPEARS:
```javascript
// In cafe-pos.html renderCategories() function, ensure this exists:
let categoriesHTML = `
    <span class="category-chip" style="background: #28a745; color: white; border: 2px solid #28a745;" 
          onclick="showCustomPriceModal()">
        <i class="fas fa-dollar-sign"></i> Custom Price
    </span>
`;
```

### C. QUICK REVERT COMMANDS:
```bash
# Revert to before custom price feature
git revert 25194004

# Revert to before variations fix
git revert e53b3a38

# Or reset to specific commit
git reset --hard <commit-hash>
```

## 📊 DATABASE VERIFICATION QUERIES

### Check Variations Exist:
```sql
SELECT i.name as item_name, a.* 
FROM item_add_ons a
JOIN cafe_items i ON a.item_id = i.id
WHERE a.category = 'variation'
ORDER BY i.name;
```

### Activate All Variations:
```sql
UPDATE item_add_ons 
SET is_active = true 
WHERE category = 'variation';
```

## 🚨 EMERGENCY CONTACTS

### If Everything Breaks:
1. **Check this file first**: `/CRASH-RECOVERY-DOCUMENTATION-2025-11-01.md`
2. **Check main CLAUDE.md**: For overall project recovery
3. **Backup location**: `/CRITICAL-BACKUPS-20251101-103956/`
4. **Git commits**: 
   - Before changes: d1e3eb78
   - After variations: e53b3a38  
   - After custom price: 25194004

## 💾 WHAT YOU SPENT TIME ON

### Your Investment:
- "i have a lot of time entering items"
- "spent a large amount of time entering a huge amount of items"

### Protected Data:
- All cafe menu items
- All variations (12 oz, 16 oz, etc.)
- All modifiers (21 groups)
- All pricing and location settings

## 🔄 RECOVERY TOOLS

### 1. View All Your Items:
Open: `/recovery-tools/check-my-items.html`

### 2. Export Everything:
```bash
cd /CRITICAL-BACKUPS-20251101-103956/
cat database-exports/cafe_items_complete.json
```

### 3. Test Systems:
- Variations test: `/test-variations.html`
- Database check: `/check-variation-status.html`

## ✅ VERIFICATION CHECKLIST

After any crash or issue:
1. [ ] Can you see "Custom Price" button in POS?
2. [ ] Do variations show in kiosk for coffee items?
3. [ ] Can you add custom price items to cart?
4. [ ] Do all your menu items still appear?
5. [ ] Are modifier groups working?

---
**Remember**: This backup was created because you requested to "back up everything with documentation and ability to recall in case of crash"