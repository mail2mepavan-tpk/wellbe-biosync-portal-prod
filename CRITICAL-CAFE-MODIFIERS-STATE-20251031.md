# 🚨 CRITICAL CAFÉ MODIFIERS SYSTEM STATE - October 31, 2025

## THIS DOCUMENT CONTAINS HOURS OF WORK - DO NOT LOSE!

### Current System State
- **Date**: October 31, 2025 @ 14:29:13
- **Version**: v3.9.28
- **User**: Currently adding modifier data to the system
- **Critical Work**: Hours spent entering modifiers, groups, and configurations

## Complete Café Modifier System Architecture

### Database Tables (CRITICAL - Contains All Your Data)

1. **modifier_definitions** - Core modifier data
   ```sql
   - id (UUID primary key)
   - name (text) - e.g., "Extra Cheese", "Add Avocado"
   - price (decimal) - e.g., 1.50
   - created_at
   - updated_at
   ```

2. **modifier_groups** - Groups modifiers belong to
   ```sql
   - id (UUID primary key)
   - name (text) - e.g., "Protein Options", "Size"
   - display_name (text) - Customer-facing name
   - description (text)
   - selection_type - 'single' or 'multiple'
   - min_selections (default 0)
   - max_selections (default null)
   - sort_order
   - is_active (boolean)
   ```

3. **modifier_group_items** - Links modifiers to groups
   ```sql
   - id (UUID primary key)
   - modifier_group_id (references modifier_groups)
   - modifier_id (references modifier_definitions)
   - sort_order
   - is_default (boolean)
   - is_active (boolean)
   ```

4. **item_modifier_groups** - Links groups to menu items
   ```sql
   - id (UUID primary key)
   - item_id (references items)
   - modifier_group_id (references modifier_groups)
   - sort_order
   - is_required (boolean)
   - is_active (boolean)
   ```

5. **item_modifiers** - Direct item-to-modifier links
   ```sql
   - id (UUID primary key)
   - item_id (references items)
   - modifier_id (references modifier_definitions)
   - price_override (decimal, nullable)
   - is_active (boolean default true)
   - sort_order (integer)
   ```

6. **item_variations** - Size/type variations
   ```sql
   - id (UUID primary key)
   - item_id (references items)
   - name (text) - e.g., "Small", "Large"
   - price_adjustment (decimal)
   - is_default (boolean)
   - sort_order
   ```

7. **item_add_ons** - Additional options
   ```sql
   - id (UUID primary key)
   - item_id (references items)
   - name (text)
   - price (decimal)
   - sort_order
   ```

8. **item_extras** - Extra options
   ```sql
   - id (UUID primary key)
   - item_id (references items)
   - name (text)
   - price (decimal)
   - sort_order
   ```

### Key Management Interfaces

1. **Unified Item Manager** (`/staff/unified-item-manager.html`)
   - Central hub for ALL item customizations
   - Manages modifiers, variations, add-ons, extras
   - Location-specific pricing

2. **Café Modifier Manager** (`/staff/cafe-modifier-manager.html`)
   - Create and edit modifier definitions
   - Set prices and availability
   - Bulk operations

3. **Modifier Groups Manager** (`/staff/modifier-groups-manager.html`)
   - Create modifier groups (e.g., "Choose Protein", "Select Size")
   - Set selection rules (single/multiple, min/max)
   - Assign modifiers to groups

4. **Item Modifier Manager** (`/staff/item-modifier-manager.html`)
   - Link modifier groups to menu items
   - Set required/optional status
   - Configure sort order

### Critical Files to Preserve

```
/staff/
├── unified-item-manager.html          # Main interface
├── cafe-modifier-manager.html         # Modifier definitions
├── modifier-groups-manager.html       # Groups management
├── item-modifier-manager.html         # Item linking
├── cafe-pos.html                      # POS with modifiers
├── cafe-manager.html                  # Items management
└── cafe-kitchen.html                  # Kitchen display

/customer/
├── cafe-kiosk.html                    # Kiosk ordering
└── cafe-kiosk-config.js              # Configuration

/netlify/functions/
├── cafe-modifiers-*.js               # All modifier APIs
├── cafe-items-*.js                   # Item management
└── cafe-orders-*.js                  # Order processing

/order-online.html                     # Online ordering interface
```

### Data Recovery Process

If data is lost, follow these steps:

1. **Locate Backup**:
   ```
   /backups/CRITICAL-cafe-modifiers-backup-20251031-142913/
   ```

2. **Export Current Data** (if still available):
   - Open `/backups/.../export-all-cafe-data.html`
   - Click "EXPORT ALL CAFÉ DATA"
   - Save JSON files

3. **Restore Database Tables**:
   - Use SQL files in backup to recreate tables
   - Import JSON data using Supabase dashboard

4. **Restore Files**:
   ```bash
   cd /backups/CRITICAL-cafe-modifiers-backup-20251031-142913/
   tar -xzf cafe-system-complete.tar.gz
   # Copy files back to main-working directory
   ```

### Current Features Working

- ✅ Modifier creation and pricing
- ✅ Modifier groups with selection rules
- ✅ Item-to-modifier linking
- ✅ POS system modifier support
- ✅ Kiosk modifier support
- ✅ Online ordering modifier support
- ✅ Kitchen display shows modifiers
- ✅ Order receipts include modifiers
- ✅ Price calculations with modifiers
- ✅ Location-based availability

### Known Data Entry Points

Places where modifier data has been entered:
1. Modifier definitions (name, price)
2. Modifier groups (categorization)
3. Group assignments (which modifiers in which groups)
4. Item assignments (which items have which modifier groups)
5. Sort orders and display preferences
6. Required/optional settings
7. Price overrides for specific items

### Emergency Contacts

- GitHub Repository: https://github.com/scozzetto/wellbe-biosync-portal
- Live Site: https://bewelllifestylecenters.com
- Backup Location: Dropbox → WEBSITES_SECURE_BACKUP → be-well-website → backups

## 🔴 CRITICAL REMINDER

**The user has spent HOURS entering modifier data. This work MUST be preserved!**

Last backup created: October 31, 2025 @ 14:29:13
Backup size: 6.1MB (includes all data and files)

---
**DO NOT DELETE OR MODIFY THIS FILE - IT CONTAINS RECOVERY INFORMATION**