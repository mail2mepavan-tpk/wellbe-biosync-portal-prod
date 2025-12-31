-- Allow anon to delete master patients for development
-- Run this in Supabase SQL Editor

-- Allow anon to delete master patients (temporary for development)
CREATE POLICY "TEMP: Anon can delete master patients" ON master_patients
    FOR DELETE
    TO anon
    USING (true);

-- Note: In production, remove this and use proper admin authentication