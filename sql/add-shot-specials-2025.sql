-- Shot of the Week Specials for Be Well Lifestyle Centers
-- Starting Monday August 19, 2025 through end of year
-- 4-week rotation: Vitamin D → Vitamin B → Vitamin C → Biotin

-- First, let's check what week number we're starting with
-- August 19, 2025 is week 34 of the year

-- Week 1: Vitamin D (Aug 19-25, 2025)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin D',
    '$35 | Weekly Shot Special

• Supports immune function
• Strengthens bones and teeth  
• Improves mood and energy',
    'special',
    '2025-08-19'::date,
    '2025-08-25'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- Week 2: Vitamin B (Aug 26 - Sep 1, 2025)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin B',
    '$35 | Weekly Shot Special

• Boosts energy levels
• Supports metabolism
• Improves cognitive function',
    'special',
    '2025-08-26'::date,
    '2025-09-01'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- Week 3: Vitamin C (Sep 2-8, 2025)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin C',
    '$35 | Weekly Shot Special

• Powerful antioxidant protection
• Enhances immune system
• Promotes collagen production',
    'special',
    '2025-09-02'::date,
    '2025-09-08'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- Week 4: Biotin (Sep 9-15, 2025)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Biotin',
    '$35 | Weekly Shot Special

• Strengthens hair and nails
• Improves skin health
• Supports metabolism',
    'special',
    '2025-09-09'::date,
    '2025-09-15'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- Continue the pattern through end of 2025
-- September Week 3: Vitamin D (Sep 16-22)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin D',
    '$35 | Weekly Shot Special

• Supports immune function
• Strengthens bones and teeth  
• Improves mood and energy',
    'special',
    '2025-09-16'::date,
    '2025-09-22'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- September Week 4: Vitamin B (Sep 23-29)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin B',
    '$35 | Weekly Shot Special

• Boosts energy levels
• Supports metabolism
• Improves cognitive function',
    'special',
    '2025-09-23'::date,
    '2025-09-29'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- September/October: Vitamin C (Sep 30 - Oct 6)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin C',
    '$35 | Weekly Shot Special

• Powerful antioxidant protection
• Enhances immune system
• Promotes collagen production',
    'special',
    '2025-09-30'::date,
    '2025-10-06'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- October Week 2: Biotin (Oct 7-13)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Biotin',
    '$35 | Weekly Shot Special

• Strengthens hair and nails
• Improves skin health
• Supports metabolism',
    'special',
    '2025-10-07'::date,
    '2025-10-13'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- October Week 3: Vitamin D (Oct 14-20)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin D',
    '$35 | Weekly Shot Special

• Supports immune function
• Strengthens bones and teeth  
• Improves mood and energy',
    'special',
    '2025-10-14'::date,
    '2025-10-20'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- October Week 4: Vitamin B (Oct 21-27)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin B',
    '$35 | Weekly Shot Special

• Boosts energy levels
• Supports metabolism
• Improves cognitive function',
    'special',
    '2025-10-21'::date,
    '2025-10-27'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- October/November: Vitamin C (Oct 28 - Nov 3)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin C',
    '$35 | Weekly Shot Special

• Powerful antioxidant protection
• Enhances immune system
• Promotes collagen production',
    'special',
    '2025-10-28'::date,
    '2025-11-03'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- November Week 1: Biotin (Nov 4-10)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Biotin',
    '$35 | Weekly Shot Special

• Strengthens hair and nails
• Improves skin health
• Supports metabolism',
    'special',
    '2025-11-04'::date,
    '2025-11-10'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- November Week 2: Vitamin D (Nov 11-17)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin D',
    '$35 | Weekly Shot Special

• Supports immune function
• Strengthens bones and teeth  
• Improves mood and energy',
    'special',
    '2025-11-11'::date,
    '2025-11-17'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- November Week 3: Vitamin B (Nov 18-24)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin B',
    '$35 | Weekly Shot Special

• Boosts energy levels
• Supports metabolism
• Improves cognitive function',
    'special',
    '2025-11-18'::date,
    '2025-11-24'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- November/December: Vitamin C (Nov 25 - Dec 1)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin C',
    '$35 | Weekly Shot Special

• Powerful antioxidant protection
• Enhances immune system
• Promotes collagen production',
    'special',
    '2025-11-25'::date,
    '2025-12-01'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- December Week 1: Biotin (Dec 2-8)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Biotin',
    '$35 | Weekly Shot Special

• Strengthens hair and nails
• Improves skin health
• Supports metabolism',
    'special',
    '2025-12-02'::date,
    '2025-12-08'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- December Week 2: Vitamin D (Dec 9-15)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin D',
    '$35 | Weekly Shot Special

• Supports immune function
• Strengthens bones and teeth  
• Improves mood and energy',
    'special',
    '2025-12-09'::date,
    '2025-12-15'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- December Week 3: Vitamin B (Dec 16-22)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin B',
    '$35 | Weekly Shot Special

• Boosts energy levels
• Supports metabolism
• Improves cognitive function',
    'special',
    '2025-12-16'::date,
    '2025-12-22'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- December Week 4: Vitamin C (Dec 23-29)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Vitamin C',
    '$35 | Weekly Shot Special

• Powerful antioxidant protection
• Enhances immune system
• Promotes collagen production',
    'special',
    '2025-12-23'::date,
    '2025-12-29'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- End of year: Biotin (Dec 30, 2025 - Jan 5, 2026)
INSERT INTO marketing_campaigns (title, description, category, start_date, end_date, locations, status, created_by)
VALUES (
    'Shot of the Week – Biotin',
    '$35 | Weekly Shot Special

• Strengthens hair and nails
• Improves skin health
• Supports metabolism',
    'special',
    '2025-12-30'::date,
    '2026-01-05'::date,
    ARRAY['Birmingham', 'Berkley', 'UWM'],
    'scheduled',
    'admin@bewelllifestylecenters.com'
);