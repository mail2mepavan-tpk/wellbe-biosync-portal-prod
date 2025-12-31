-- Clear Marketing Campaigns and Add Holiday Specials
-- This script clears all existing campaigns and adds U.S. holidays for 2025-2026

-- Step 1: Clear all existing campaigns
DELETE FROM marketing_campaigns;

-- Step 2: Add all U.S. holidays with 10% off specials

-- 2025 Holidays
INSERT INTO marketing_campaigns (title, description, start_date, end_date, event_type, status, location, created_by) VALUES
('New Year''s Day - 10% Off Special', 'Celebrate New Year''s Day with 10% off all services! Valid for in-office treatments only.', '2025-01-01', '2025-01-01', 'promotion', 'scheduled', 'all', 'system'),
('Martin Luther King Jr. Day - 10% Off Special', 'Celebrate Martin Luther King Jr. Day with 10% off all services! Valid for in-office treatments only.', '2025-01-20', '2025-01-20', 'promotion', 'scheduled', 'all', 'system'),
('Presidents Day - 10% Off Special', 'Celebrate Presidents Day with 10% off all services! Valid for in-office treatments only.', '2025-02-17', '2025-02-17', 'promotion', 'scheduled', 'all', 'system'),
('Memorial Day - 10% Off Special', 'Celebrate Memorial Day with 10% off all services! Valid for in-office treatments only.', '2025-05-26', '2025-05-26', 'promotion', 'scheduled', 'all', 'system'),
('Juneteenth - 10% Off Special', 'Celebrate Juneteenth with 10% off all services! Valid for in-office treatments only.', '2025-06-19', '2025-06-19', 'promotion', 'scheduled', 'all', 'system'),
('Independence Day - 10% Off Special', 'Celebrate Independence Day with 10% off all services! Valid for in-office treatments only.', '2025-07-04', '2025-07-04', 'promotion', 'scheduled', 'all', 'system'),
('Labor Day - 10% Off Special', 'Celebrate Labor Day with 10% off all services! Valid for in-office treatments only.', '2025-09-01', '2025-09-01', 'promotion', 'scheduled', 'all', 'system'),
('Columbus Day - 10% Off Special', 'Celebrate Columbus Day with 10% off all services! Valid for in-office treatments only.', '2025-10-13', '2025-10-13', 'promotion', 'scheduled', 'all', 'system'),
('Veterans Day - 10% Off Special', 'Celebrate Veterans Day with 10% off all services! Valid for in-office treatments only.', '2025-11-11', '2025-11-11', 'promotion', 'scheduled', 'all', 'system'),
('Thanksgiving Day - 10% Off Special', 'Celebrate Thanksgiving Day with 10% off all services! Valid for in-office treatments only.', '2025-11-27', '2025-11-27', 'promotion', 'scheduled', 'all', 'system'),
('Christmas Day - 10% Off Special', 'Celebrate Christmas Day with 10% off all services! Valid for in-office treatments only.', '2025-12-25', '2025-12-25', 'promotion', 'scheduled', 'all', 'system'),

-- 2026 Holidays
('New Year''s Day - 10% Off Special', 'Celebrate New Year''s Day with 10% off all services! Valid for in-office treatments only.', '2026-01-01', '2026-01-01', 'promotion', 'scheduled', 'all', 'system'),
('Martin Luther King Jr. Day - 10% Off Special', 'Celebrate Martin Luther King Jr. Day with 10% off all services! Valid for in-office treatments only.', '2026-01-19', '2026-01-19', 'promotion', 'scheduled', 'all', 'system'),
('Presidents Day - 10% Off Special', 'Celebrate Presidents Day with 10% off all services! Valid for in-office treatments only.', '2026-02-16', '2026-02-16', 'promotion', 'scheduled', 'all', 'system'),
('Memorial Day - 10% Off Special', 'Celebrate Memorial Day with 10% off all services! Valid for in-office treatments only.', '2026-05-25', '2026-05-25', 'promotion', 'scheduled', 'all', 'system'),
('Juneteenth - 10% Off Special', 'Celebrate Juneteenth with 10% off all services! Valid for in-office treatments only.', '2026-06-19', '2026-06-19', 'promotion', 'scheduled', 'all', 'system'),
('Independence Day (Observed) - 10% Off Special', 'Celebrate Independence Day with 10% off all services! Valid for in-office treatments only.', '2026-07-03', '2026-07-03', 'promotion', 'scheduled', 'all', 'system'),
('Labor Day - 10% Off Special', 'Celebrate Labor Day with 10% off all services! Valid for in-office treatments only.', '2026-09-07', '2026-09-07', 'promotion', 'scheduled', 'all', 'system'),
('Columbus Day - 10% Off Special', 'Celebrate Columbus Day with 10% off all services! Valid for in-office treatments only.', '2026-10-12', '2026-10-12', 'promotion', 'scheduled', 'all', 'system'),
('Veterans Day - 10% Off Special', 'Celebrate Veterans Day with 10% off all services! Valid for in-office treatments only.', '2026-11-11', '2026-11-11', 'promotion', 'scheduled', 'all', 'system'),
('Thanksgiving Day - 10% Off Special', 'Celebrate Thanksgiving Day with 10% off all services! Valid for in-office treatments only.', '2026-11-26', '2026-11-26', 'promotion', 'scheduled', 'all', 'system'),
('Christmas Day - 10% Off Special', 'Celebrate Christmas Day with 10% off all services! Valid for in-office treatments only.', '2026-12-25', '2026-12-25', 'promotion', 'scheduled', 'all', 'system');

-- Step 3: Verify the results
SELECT COUNT(*) as total_holidays, 
       MIN(start_date) as first_holiday, 
       MAX(start_date) as last_holiday 
FROM marketing_campaigns 
WHERE event_type = 'promotion';

-- Show all holidays added
SELECT title, start_date 
FROM marketing_campaigns 
WHERE event_type = 'promotion'
ORDER BY start_date;