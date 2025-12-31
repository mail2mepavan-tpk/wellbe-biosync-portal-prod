# 🚨 CAFÉ SYSTEM COMPLETE DOCUMENTATION & RECOVERY GUIDE
**Created**: October 23, 2025 at 6:09 PM  
**Backup Location**: `backups/complete-cafe-backup-20251023-180744/`  
**Context**: Pre-database cleanup documentation for complete café system

## 🎯 CAFÉ SYSTEM OVERVIEW
**Be Well LifeStyle Centers Café Management System**
- **Version**: v3.9.24 (October 23, 2025)
- **Technology Stack**: Netlify + Supabase + Stripe + JavaScript
- **Platforms**: POS System, Online Ordering, Kiosk Ordering, Kitchen Display

## 📁 COMPLETE FILE INVENTORY

### 🖥️ STAFF/ADMIN FILES (14 files)
```
staff/cafe-analytics-dashboard.html     # Sales analytics and reporting
staff/cafe-categories-square-style.html # Square-style category management
staff/cafe-category-editor.html         # Simple category editor
staff/cafe-category-manager.html        # Full category management
staff/cafe-import.html                  # Square CSV import system
staff/cafe-inventory-manager.html       # Stock and inventory tracking
staff/cafe-item-manager.html           # Menu item management
staff/cafe-kitchen-completed.html      # Completed orders display
staff/cafe-kitchen.html                # Kitchen display system (KDS)
staff/cafe-modifier-manager.html       # Modifier options management
staff/cafe-order-management.html       # Order history and management
staff/cafe-pos.html                    # Point of Sale system
staff/cafe-system.html                 # System overview dashboard
```

### 👥 CUSTOMER FACING FILES (2 files)
```
customer/cafe-kiosk.html               # Self-service kiosk ordering
order-online.html                      # Online ordering system
```

### ⚙️ NETLIFY FUNCTIONS (30 files)
```
netlify/functions/cafe-bulk-delete.js           # Mass delete operations
netlify/functions/cafe-catalog.js               # Menu catalog API
netlify/functions/cafe-categories-debug.js      # Category debugging
netlify/functions/cafe-categories-simple.js     # Simple category API
netlify/functions/cafe-categories.js            # Category management API
netlify/functions/cafe-category-delete.js       # Delete categories
netlify/functions/cafe-category-manage.js       # Category CRUD operations
netlify/functions/cafe-category-reorder.js      # Category ordering
netlify/functions/cafe-clear-completed.js       # Clear completed orders
netlify/functions/cafe-import-square-chunked.js # Chunked Square import
netlify/functions/cafe-import-square.js         # Square data import
netlify/functions/cafe-item-delete.js           # Delete menu items
netlify/functions/cafe-item-get.js              # Retrieve menu items
netlify/functions/cafe-item-save-debug.js       # Item save debugging
netlify/functions/cafe-item-save-fixed.js       # Fixed item save
netlify/functions/cafe-item-save-simple.js      # Simple item save
netlify/functions/cafe-item-save.js             # Save menu items
netlify/functions/cafe-kitchen-notify.js        # Kitchen notifications
netlify/functions/cafe-kitchen-orders.js        # Kitchen order retrieval
netlify/functions/cafe-kitchen-update-debug.js  # Kitchen update debugging
netlify/functions/cafe-kitchen-update.js        # Update order status
netlify/functions/cafe-migrate-stripe-column.js # Database migration
netlify/functions/cafe-modifier-delete.js       # Delete modifiers
netlify/functions/cafe-orders-list.js           # Order listing
netlify/functions/cafe-pos-order-create.js      # Create POS orders
netlify/functions/cafe-pos-order-status.js      # POS order status
netlify/functions/cafe-pos-pay.js               # POS payment processing
netlify/functions/cafe-search.js                # Search functionality
netlify/functions/cafe-stock-alerts.js          # Inventory alerts
netlify/functions/cafe-toggle-availability.js   # Toggle item availability
```

## 🗄️ SUPABASE DATABASE STRUCTURE

### Primary Tables
```sql
-- Core café structure
cafe_locations          # Location master (Birmingham, Berkley, UWM)
cafe_categories         # Menu categories (Beverages, Food, etc.)
cafe_items              # Menu items with base info
cafe_item_locations     # Location-specific pricing and availability
cafe_modifiers          # Modifier options (add-ons, customizations)

-- Ordering system
cafe_orders             # Order master records
cafe_order_items        # Individual order line items
cafe_order_item_mods    # Applied modifiers to order items

-- System tables
cafe_audit              # Audit log for changes
```

### Key Database Relationships
```sql
-- Location → Items → Categories
cafe_locations (1:M) cafe_item_locations (M:1) cafe_items (M:1) cafe_categories

-- Orders → Items → Modifiers
cafe_orders (1:M) cafe_order_items (1:M) cafe_order_item_mods (M:1) cafe_modifiers
```

## 🔧 UNIFIED MODIFIER SYSTEM (Latest Feature)
**Implemented**: October 23, 2025  
**Status**: ✅ COMPLETE across all 3 platforms

### Modifier Structure
```javascript
// Bowl Modifiers
{
  "Base": [
    { "id": "base_quinoa", "name": "Quinoa", "price_delta_cents": 0 },
    { "id": "base_rice", "name": "Brown Rice", "price_delta_cents": 50 },
    { "id": "base_greens", "name": "Mixed Greens", "price_delta_cents": 0 }
  ],
  "Protein": [
    { "id": "protein_chicken", "name": "Grilled Chicken", "price_delta_cents": 300 },
    { "id": "protein_tofu", "name": "Organic Tofu", "price_delta_cents": 200 },
    { "id": "protein_beans", "name": "Black Beans", "price_delta_cents": 150 }
  ],
  "Toppings": [
    { "id": "topping_avocado", "name": "Avocado", "price_delta_cents": 200 },
    { "id": "topping_cheese", "name": "Feta Cheese", "price_delta_cents": 150 },
    { "id": "topping_nuts", "name": "Mixed Nuts", "price_delta_cents": 100 }
  ]
}

// Smoothie Modifiers
{
  "Add-ons": [
    { "id": "protein_powder", "name": "Protein Powder", "price_delta_cents": 300 },
    { "id": "extra_berries", "name": "Extra Berries", "price_delta_cents": 150 },
    { "id": "chia_seeds", "name": "Chia Seeds", "price_delta_cents": 100 }
  ],
  "Size": [
    { "id": "size_regular", "name": "Regular (16oz)", "price_delta_cents": 0 },
    { "id": "size_large", "name": "Large (20oz)", "price_delta_cents": 200 }
  ]
}
```

## 🔄 CRITICAL DATABASE OPERATIONS

### Complete Database Wipe & Restore
```sql
-- DANGER: This will delete ALL café data
DELETE FROM cafe_order_item_mods;
DELETE FROM cafe_order_items;
DELETE FROM cafe_orders;
DELETE FROM cafe_item_locations;
DELETE FROM cafe_modifiers;
DELETE FROM cafe_items;
DELETE FROM cafe_categories;
DELETE FROM cafe_locations;

-- Restore locations first
INSERT INTO cafe_locations (id, code, name, address) VALUES
('loc_birmingham', 'BIRMINGHAM', 'Birmingham', '123 Main St'),
('loc_berkley', 'BERKLEY', 'Berkley', '456 Oak Ave'),
('loc_uwm', 'UWM', 'UWM', '789 Campus Dr');
```

### Category Restoration
```sql
INSERT INTO cafe_categories (id, name, description, display_order) VALUES 
('cat_beverages', 'Beverages', 'Hot and cold drinks', 1),
('cat_food', 'Food', 'Meals and bowls', 2),
('cat_smoothies', 'Smoothies', 'Fresh fruit smoothies', 3),
('cat_snacks', 'Snacks', 'Light bites', 4);
```

### Sample Item Restoration
```sql
INSERT INTO cafe_items (id, name, description, category_id, base_price_cents) VALUES
('item_power_bowl', 'Power Bowl', 'Quinoa base with customizable toppings', 'cat_food', 895),
('item_green_smoothie', 'Green Smoothie', 'Spinach, banana, and apple blend', 'cat_smoothies', 695),
('item_latte', 'Latte', 'Espresso with steamed milk', 'cat_beverages', 450);

-- Location pricing
INSERT INTO cafe_item_locations (item_id, location_id, price_cents, available) VALUES
('item_power_bowl', 'loc_birmingham', 895, true),
('item_power_bowl', 'loc_berkley', 895, true),
('item_green_smoothie', 'loc_birmingham', 695, true),
('item_latte', 'loc_birmingham', 450, true);
```

## 🚨 RECOVERY PROCEDURES

### 1. File Recovery
```bash
# Restore from backup
cd "/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/"
cp -r backups/complete-cafe-backup-20251023-180744/* ./
```

### 2. Database Recovery via Supabase Dashboard
1. Go to Supabase Dashboard → SQL Editor
2. Run database wipe commands (if needed)
3. Import from CSV or run SQL inserts
4. Verify all tables have data

### 3. Function Testing
```bash
# Test key endpoints
curl "/.netlify/functions/cafe-catalog?location=Birmingham"
curl "/.netlify/functions/cafe-categories"
curl -X POST "/.netlify/functions/cafe-pos-order-create" -d '{...}'
```

## 📊 SYSTEM METRICS & PERFORMANCE

### Current System Stats
- **Total Files**: 46 café-related files
- **Database Tables**: 8 core tables
- **API Endpoints**: 30 serverless functions
- **Frontend Platforms**: 3 (POS, Online, Kiosk)
- **Locations Supported**: 3 (Birmingham, Berkley, UWM)

### Key Features Implemented
- ✅ Square CSV import system
- ✅ Kitchen Display System (KDS)
- ✅ Unified modifier system across all platforms
- ✅ Real-time order management
- ✅ Multi-location support
- ✅ Stripe payment integration
- ✅ Inventory management
- ✅ Analytics dashboard

## 🔐 SECURITY & ACCESS

### Authentication Requirements
- **Staff POS**: Requires staff login
- **Kitchen Display**: No auth (display only)
- **Online Ordering**: Public access
- **Kiosk Ordering**: Public access
- **Admin Tools**: Staff authentication required

### Data Protection
- **Payment Data**: Handled by Stripe (PCI compliant)
- **Customer Data**: Minimal collection, stored in Supabase
- **Audit Trail**: All changes logged in cafe_audit table

## 📞 CRITICAL CONTACTS & DEPENDENCIES

### External Services
- **Supabase**: Database and real-time subscriptions
- **Netlify**: Hosting and serverless functions
- **Stripe**: Payment processing
- **Square**: Data import source

### Recovery Dependencies
- Supabase project access
- Netlify deployment access
- GitHub repository access
- Stripe API keys (in environment variables)

## 🚀 DEPLOYMENT NOTES

### Environment Variables Required
```
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_KEY=your_service_key
STRIPE_SECRET_KEY=your_stripe_secret
STRIPE_PUBLISHABLE_KEY=your_stripe_public_key
```

### Build Requirements
- No build process required (static HTML/JS)
- Netlify Functions auto-deploy from `/netlify/functions/`
- Real-time updates via Supabase WebSocket connections

---

## ⚠️ CRITICAL RECOVERY CHECKLIST

### Before Database Wipe
- [ ] Export all current data from Supabase
- [ ] Test backup restore procedure
- [ ] Notify stakeholders of maintenance window
- [ ] Verify all environment variables are set

### After Database Restore
- [ ] Test POS order creation
- [ ] Test kitchen display updates
- [ ] Test online ordering flow
- [ ] Test kiosk ordering system
- [ ] Verify all 3 locations work
- [ ] Test modifier system on all platforms
- [ ] Verify payment processing works
- [ ] Check analytics dashboard displays data

### Emergency Rollback
If anything fails, the complete backup at `backups/complete-cafe-backup-20251023-180744/` contains ALL working files and can be restored instantly.

---

**🔒 THIS DOCUMENT CONTAINS COMPLETE RECOVERY INFORMATION FOR THE ENTIRE CAFÉ SYSTEM**