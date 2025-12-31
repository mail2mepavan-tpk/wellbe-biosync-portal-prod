-- Setup RLS policies for staff access to products table
-- This allows staff members to manage products through the Products Manager

-- First, ensure we have a staff table reference
-- Check if staff table exists and has the expected structure
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'staff') THEN
        RAISE NOTICE 'WARNING: staff table does not exist. Staff policies will not work until staff table is created.';
        RAISE NOTICE 'Run 02_CREATE_STAFF_USERS.sql first to create the staff table.';
    END IF;
END $$;

-- Drop existing staff policies on products if they exist
DROP POLICY IF EXISTS "Staff can manage all products" ON products;
DROP POLICY IF EXISTS "Staff can view all products" ON products;
DROP POLICY IF EXISTS "Admins can manage all products" ON products;

-- Create comprehensive staff access policies for products
-- Policy 1: Allow all authenticated staff to view products
CREATE POLICY "Staff can view all products" ON products
    FOR SELECT 
    TO authenticated
    USING (
        -- Allow if user is staff member (any role)
        EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.email = auth.jwt() ->> 'email'
            AND s.is_active = true
        )
        OR
        -- Also allow public access to active products (for shop)
        active = true
    );

-- Policy 2: Allow staff with admin/manager roles to insert products
CREATE POLICY "Staff admins can insert products" ON products
    FOR INSERT 
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.email = auth.jwt() ->> 'email'
            AND s.role IN ('admin', 'doctor', 'clinical')
            AND s.is_active = true
        )
    );

-- Policy 3: Allow staff with admin/manager roles to update products
CREATE POLICY "Staff admins can update products" ON products
    FOR UPDATE 
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.email = auth.jwt() ->> 'email'
            AND s.role IN ('admin', 'doctor', 'clinical')
            AND s.is_active = true
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.email = auth.jwt() ->> 'email'
            AND s.role IN ('admin', 'doctor', 'clinical')
            AND s.is_active = true
        )
    );

-- Policy 4: Allow staff with admin role to delete products
CREATE POLICY "Staff admins can delete products" ON products
    FOR DELETE 
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.email = auth.jwt() ->> 'email'
            AND s.role = 'admin'
            AND s.is_active = true
        )
    );

-- Create helper function to check if current user is staff
CREATE OR REPLACE FUNCTION is_staff_member(required_role text DEFAULT NULL)
RETURNS boolean AS $$
BEGIN
    IF required_role IS NULL THEN
        -- Check if user is any active staff member
        RETURN EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.email = auth.jwt() ->> 'email'
            AND s.is_active = true
        );
    ELSE
        -- Check if user has specific role
        RETURN EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.email = auth.jwt() ->> 'email'
            AND s.role = required_role
            AND s.is_active = true
        );
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission on helper function
GRANT EXECUTE ON FUNCTION is_staff_member TO authenticated;

-- Also update the orders and order_items tables to allow staff access
-- Policy for staff to view all orders
DROP POLICY IF EXISTS "Staff can view all orders" ON orders;
CREATE POLICY "Staff can view all orders" ON orders
    FOR SELECT 
    TO authenticated
    USING (
        -- Allow staff to view all orders
        is_staff_member()
        OR 
        -- Allow customers to view their own orders
        customer_email = auth.jwt() ->> 'email'
    );

-- Policy for staff to manage orders
DROP POLICY IF EXISTS "Staff can manage orders" ON orders;
CREATE POLICY "Staff can manage orders" ON orders
    FOR ALL
    TO authenticated
    USING (
        -- Allow staff with admin/clinical roles to manage orders
        is_staff_member('admin') OR is_staff_member('clinical') OR is_staff_member('doctor')
    )
    WITH CHECK (
        -- Same check for inserts/updates
        is_staff_member('admin') OR is_staff_member('clinical') OR is_staff_member('doctor')
    );

-- Policy for staff to view all order items
DROP POLICY IF EXISTS "Staff can view all order items" ON order_items;
CREATE POLICY "Staff can view all order items" ON order_items
    FOR SELECT 
    TO authenticated
    USING (
        -- Allow staff to view all order items
        is_staff_member()
        OR
        -- Allow customers to view their own order items
        EXISTS (
            SELECT 1 FROM orders 
            WHERE orders.id = order_items.order_id 
            AND orders.customer_email = auth.jwt() ->> 'email'
        )
    );

-- Summary of what was created
DO $$
BEGIN
    RAISE NOTICE '=== PRODUCTS STAFF POLICIES SETUP COMPLETE ===';
    RAISE NOTICE 'Created policies:';
    RAISE NOTICE '- Staff can view all products (any active staff member)';
    RAISE NOTICE '- Staff admins can insert products (admin, doctor, clinical roles)';
    RAISE NOTICE '- Staff admins can update products (admin, doctor, clinical roles)';
    RAISE NOTICE '- Staff admins can delete products (admin role only)';
    RAISE NOTICE '- Staff can view all orders';
    RAISE NOTICE '- Staff can manage orders (admin, clinical, doctor roles)';
    RAISE NOTICE '- Staff can view all order items';
    RAISE NOTICE '';
    RAISE NOTICE 'Helper function created: is_staff_member(role)';
    RAISE NOTICE '';
    RAISE NOTICE 'IMPORTANT: Make sure staff table exists and staff members are created.';
    RAISE NOTICE 'Run 02_CREATE_STAFF_USERS.sql if staff table does not exist.';
END $$;