-- Add Stock Tracking and Alerts to Café System
-- Version 1.2.0
-- Date: 2025-01-18
-- Purpose: Add comprehensive stock tracking, history, and alert system

-- 1. Create Stock History Table
CREATE TABLE IF NOT EXISTS cafe_stock_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES cafe_items(id) ON DELETE CASCADE,
    location_code TEXT NOT NULL,
    old_stock INTEGER NOT NULL DEFAULT 0,
    new_stock INTEGER NOT NULL DEFAULT 0,
    change_amount INTEGER GENERATED ALWAYS AS (new_stock - old_stock) STORED,
    change_reason TEXT NOT NULL DEFAULT 'Manual adjustment',
    changed_by TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create Alerts Table
CREATE TABLE IF NOT EXISTS cafe_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_type TEXT NOT NULL CHECK (alert_type IN ('low_stock', 'out_of_stock', 'system', 'manual')),
    alert_data JSONB NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'resolved', 'dismissed')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    acknowledged_at TIMESTAMPTZ,
    acknowledged_by TEXT,
    resolved_at TIMESTAMPTZ,
    resolved_by TEXT
);

-- 3. Create Stock Movements Table (for detailed tracking)
CREATE TABLE IF NOT EXISTS cafe_stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES cafe_items(id) ON DELETE CASCADE,
    location_code TEXT NOT NULL,
    movement_type TEXT NOT NULL CHECK (movement_type IN ('sale', 'restock', 'adjustment', 'waste', 'transfer')),
    quantity_change INTEGER NOT NULL, -- positive for additions, negative for subtractions
    unit_cost_cents INTEGER DEFAULT 0,
    reference_order_id UUID, -- Links to cafe_orders if movement_type = 'sale'
    notes TEXT,
    created_by TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Create Stock Alerts Configuration Table
CREATE TABLE IF NOT EXISTS cafe_stock_alert_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_code TEXT NOT NULL,
    item_id UUID REFERENCES cafe_items(id) ON DELETE CASCADE,
    low_stock_threshold INTEGER DEFAULT 5,
    critical_stock_threshold INTEGER DEFAULT 2,
    reorder_point INTEGER DEFAULT 10,
    reorder_quantity INTEGER DEFAULT 50,
    auto_reorder BOOLEAN DEFAULT false,
    alert_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(location_code, item_id)
);

-- 5. Create Stock Levels View
CREATE OR REPLACE VIEW cafe_stock_levels_view AS
SELECT 
    i.id as item_id,
    i.name as item_name,
    i.sku,
    il.location_code,
    il.stock_on_hand,
    il.is_available,
    il.sold_out,
    COALESCE(sac.low_stock_threshold, 5) as low_stock_threshold,
    COALESCE(sac.critical_stock_threshold, 2) as critical_stock_threshold,
    CASE 
        WHEN il.stock_on_hand = 0 THEN 'out_of_stock'
        WHEN il.stock_on_hand <= COALESCE(sac.critical_stock_threshold, 2) THEN 'critical'
        WHEN il.stock_on_hand <= COALESCE(sac.low_stock_threshold, 5) THEN 'low'
        ELSE 'normal'
    END as stock_status,
    ic.name as category_name,
    il.updated_at as last_updated
FROM cafe_items i
JOIN cafe_item_locations il ON i.id = il.item_id
LEFT JOIN cafe_stock_alert_config sac ON i.id = sac.item_id AND il.location_code = sac.location_code
LEFT JOIN cafe_item_category_map icm ON i.id = icm.item_id
LEFT JOIN cafe_categories ic ON icm.category_id = ic.id
WHERE i.is_active = true
ORDER BY il.location_code, i.name;

-- 6. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cafe_stock_history_item_location ON cafe_stock_history(item_id, location_code);
CREATE INDEX IF NOT EXISTS idx_cafe_stock_history_created ON cafe_stock_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cafe_alerts_type_status ON cafe_alerts(alert_type, status);
CREATE INDEX IF NOT EXISTS idx_cafe_alerts_created ON cafe_alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cafe_stock_movements_item_location ON cafe_stock_movements(item_id, location_code);
CREATE INDEX IF NOT EXISTS idx_cafe_stock_movements_type ON cafe_stock_movements(movement_type);
CREATE INDEX IF NOT EXISTS idx_cafe_stock_movements_created ON cafe_stock_movements(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cafe_stock_alert_config_location ON cafe_stock_alert_config(location_code);

-- 7. Create function to automatically log stock changes
CREATE OR REPLACE FUNCTION log_stock_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if stock_on_hand actually changed
    IF OLD.stock_on_hand IS DISTINCT FROM NEW.stock_on_hand THEN
        INSERT INTO cafe_stock_history (
            item_id,
            location_code,
            old_stock,
            new_stock,
            change_reason,
            changed_by
        ) VALUES (
            NEW.item_id,
            NEW.location_code,
            COALESCE(OLD.stock_on_hand, 0),
            COALESCE(NEW.stock_on_hand, 0),
            'Automatic update',
            current_user
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 8. Create trigger for automatic stock change logging
DROP TRIGGER IF EXISTS trigger_log_stock_change ON cafe_item_locations;
CREATE TRIGGER trigger_log_stock_change
    AFTER UPDATE ON cafe_item_locations
    FOR EACH ROW
    EXECUTE FUNCTION log_stock_change();

-- 9. Create function to create stock movement from order
CREATE OR REPLACE FUNCTION create_stock_movement_from_order()
RETURNS TRIGGER AS $$
BEGIN
    -- Create stock movement entry for each order item
    INSERT INTO cafe_stock_movements (
        item_id,
        location_code,
        movement_type,
        quantity_change,
        reference_order_id,
        notes,
        created_by
    )
    SELECT 
        oi.item_id,
        o.location_code,
        'sale',
        -oi.quantity, -- negative because it's a sale (stock reduction)
        o.id,
        'Order #' || o.order_number,
        'system'
    FROM cafe_order_items oi
    JOIN cafe_orders o ON oi.order_id = o.id
    WHERE oi.order_id = NEW.id
    AND NEW.status = 'completed'
    AND (OLD.status IS NULL OR OLD.status != 'completed');
    
    -- Update actual stock levels
    UPDATE cafe_item_locations
    SET stock_on_hand = GREATEST(0, stock_on_hand - oi.quantity),
        sold_out = CASE WHEN (stock_on_hand - oi.quantity) <= 0 THEN true ELSE sold_out END,
        updated_at = CURRENT_TIMESTAMP
    FROM cafe_order_items oi
    WHERE cafe_item_locations.item_id = oi.item_id
    AND cafe_item_locations.location_code = NEW.location_code
    AND oi.order_id = NEW.id
    AND NEW.status = 'completed'
    AND (OLD.status IS NULL OR OLD.status != 'completed');
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 10. Create trigger for order completion stock movement
DROP TRIGGER IF EXISTS trigger_order_stock_movement ON cafe_orders;
CREATE TRIGGER trigger_order_stock_movement
    AFTER UPDATE ON cafe_orders
    FOR EACH ROW
    EXECUTE FUNCTION create_stock_movement_from_order();

-- 11. Insert default alert configurations for all existing items
INSERT INTO cafe_stock_alert_config (location_code, item_id, low_stock_threshold, critical_stock_threshold)
SELECT DISTINCT 
    il.location_code,
    il.item_id,
    5 as low_stock_threshold,
    2 as critical_stock_threshold
FROM cafe_item_locations il
WHERE NOT EXISTS (
    SELECT 1 FROM cafe_stock_alert_config sac 
    WHERE sac.location_code = il.location_code 
    AND sac.item_id = il.item_id
);

-- 12. Create helpful functions for stock management

-- Function to get current stock status summary
CREATE OR REPLACE FUNCTION get_stock_status_summary(p_location_code TEXT DEFAULT NULL)
RETURNS TABLE (
    location_code TEXT,
    total_items BIGINT,
    out_of_stock BIGINT,
    critical_stock BIGINT,
    low_stock BIGINT,
    normal_stock BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        slv.location_code,
        COUNT(*) as total_items,
        COUNT(*) FILTER (WHERE slv.stock_status = 'out_of_stock') as out_of_stock,
        COUNT(*) FILTER (WHERE slv.stock_status = 'critical') as critical_stock,
        COUNT(*) FILTER (WHERE slv.stock_status = 'low') as low_stock,
        COUNT(*) FILTER (WHERE slv.stock_status = 'normal') as normal_stock
    FROM cafe_stock_levels_view slv
    WHERE (p_location_code IS NULL OR slv.location_code = p_location_code)
    GROUP BY slv.location_code
    ORDER BY slv.location_code;
END;
$$ LANGUAGE plpgsql;

-- Function to get items needing restock
CREATE OR REPLACE FUNCTION get_items_needing_restock(p_location_code TEXT DEFAULT NULL)
RETURNS TABLE (
    item_id UUID,
    item_name TEXT,
    sku TEXT,
    location_code TEXT,
    current_stock INTEGER,
    stock_status TEXT,
    low_threshold INTEGER,
    reorder_point INTEGER,
    suggested_reorder_qty INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        slv.item_id,
        slv.item_name,
        slv.sku,
        slv.location_code,
        slv.stock_on_hand as current_stock,
        slv.stock_status,
        slv.low_stock_threshold as low_threshold,
        COALESCE(sac.reorder_point, 10) as reorder_point,
        COALESCE(sac.reorder_quantity, 50) as suggested_reorder_qty
    FROM cafe_stock_levels_view slv
    LEFT JOIN cafe_stock_alert_config sac ON slv.item_id = sac.item_id 
        AND slv.location_code = sac.location_code
    WHERE slv.stock_status IN ('out_of_stock', 'critical', 'low')
    AND (p_location_code IS NULL OR slv.location_code = p_location_code)
    ORDER BY 
        CASE slv.stock_status 
            WHEN 'out_of_stock' THEN 1
            WHEN 'critical' THEN 2
            WHEN 'low' THEN 3
            ELSE 4
        END,
        slv.item_name;
END;
$$ LANGUAGE plpgsql;

-- 13. Grant permissions
GRANT ALL ON cafe_stock_history TO postgres;
GRANT ALL ON cafe_alerts TO postgres;
GRANT ALL ON cafe_stock_movements TO postgres;
GRANT ALL ON cafe_stock_alert_config TO postgres;
GRANT SELECT ON cafe_stock_levels_view TO postgres;
GRANT EXECUTE ON FUNCTION get_stock_status_summary TO postgres;
GRANT EXECUTE ON FUNCTION get_items_needing_restock TO postgres;

-- 14. Add update trigger for cafe_stock_alert_config
CREATE TRIGGER update_cafe_stock_alert_config_updated_at 
    BEFORE UPDATE ON cafe_stock_alert_config
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 15. Sample data insertion for testing
DO $$
DECLARE
    test_item_id UUID;
    test_alert_id UUID;
BEGIN
    -- Create a test low stock alert if we have items
    SELECT id INTO test_item_id FROM cafe_items LIMIT 1;
    
    IF test_item_id IS NOT NULL THEN
        -- Update one item to have low stock
        UPDATE cafe_item_locations 
        SET stock_on_hand = 3 
        WHERE item_id = test_item_id 
        AND location_code = 'BIRMINGHAM';
        
        -- Create a test alert
        INSERT INTO cafe_alerts (alert_type, alert_data) VALUES (
            'low_stock',
            jsonb_build_object(
                'items', jsonb_build_array(
                    jsonb_build_object(
                        'item_id', test_item_id,
                        'location', 'BIRMINGHAM',
                        'current_stock', 3,
                        'threshold', 5
                    )
                ),
                'total_affected', 1
            )
        );
    END IF;
END $$;

-- Verification queries
SELECT 'Stock History Table' as table_name, COUNT(*) as record_count FROM cafe_stock_history
UNION ALL
SELECT 'Alerts Table', COUNT(*) FROM cafe_alerts
UNION ALL
SELECT 'Stock Movements Table', COUNT(*) FROM cafe_stock_movements
UNION ALL
SELECT 'Alert Config Table', COUNT(*) FROM cafe_stock_alert_config;

-- Show current stock status summary
SELECT * FROM get_stock_status_summary();

-- Show items needing restock
SELECT * FROM get_items_needing_restock();