-- Create site_pages table for managing page content without code
-- This allows editing specials page (and potentially other pages) via admin UI

-- Create table
CREATE TABLE IF NOT EXISTS site_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,                    -- e.g., "specials"
  title TEXT NOT NULL,                          -- page title
  subtitle TEXT,                                -- optional subtitle
  hero_image_url TEXT,                          -- optional hero image
  cta_text TEXT,                                -- optional button text
  cta_url TEXT,                                 -- optional button url
  links JSONB NOT NULL DEFAULT '[]'::jsonb,     -- array of {label, url}
  settings JSONB DEFAULT '{}'::jsonb,           -- extra settings for future use
  updated_by TEXT,                              -- editor email
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_site_pages_updated_at BEFORE UPDATE
    ON site_pages FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE site_pages ENABLE ROW LEVEL SECURITY;

-- Read policy - everyone can read
CREATE POLICY "read_site_pages"
ON site_pages FOR SELECT
USING (true);

-- Insert policy - only management/admin
CREATE POLICY "insert_site_pages_mgmt_admin"
ON site_pages FOR INSERT 
WITH CHECK (
    EXISTS (
        SELECT 1 FROM auth.users 
        WHERE auth.uid() = id 
        AND raw_user_meta_data->>'role' IN ('management', 'admin')
    )
);

-- Update policy - only management/admin
CREATE POLICY "update_site_pages_mgmt_admin"
ON site_pages FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM auth.users 
        WHERE auth.uid() = id 
        AND raw_user_meta_data->>'role' IN ('management', 'admin')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM auth.users 
        WHERE auth.uid() = id 
        AND raw_user_meta_data->>'role' IN ('management', 'admin')
    )
);

-- Seed initial data for specials page
INSERT INTO site_pages (slug, title, subtitle, cta_text, cta_url, links, updated_by)
VALUES (
  'specials',
  'Specials For Someone Special',
  'Exclusive offers for our valued clients',
  'Book Now',
  'https://book.squareup.com/appointments/g74ppxgb2rbmal/location/LH1DBHXC19NYZ/services',
  '[
    {"label": "Massage Special", "url": "https://book.squareup.com/appointments/axw6vdxuefwj3u/location/101VJFBVK1T29/services"},
    {"label": "Chiropractic Special", "url": "https://book.squareup.com/appointments/2gxi18mp9nk9xa/location/101VJFBVK1T29/services/JZZPBKQIFWYVQ6RFVQ6TZV5S"},
    {"label": "IV Specials", "url": "https://book.squareup.com/appointments/0ijjc4hltwkl44/location/101VJFBVK1T29/services"},
    {"label": "Dry Needling Special", "url": "https://book.squareup.com/appointments/hawmov6ap61ma0/location/101VJFBVK1T29/services"},
    {"label": "Cupping Special", "url": "https://book.squareup.com/appointments/mx6yohk40u72rw/location/101VJFBVK1T29"},
    {"label": "Colon Hydro Special", "url": "https://book.squareup.com/appointments/rak8xphq5tdkl9/location/101VJFBVK1T29/services"}
  ]'::jsonb,
  'admin@bewelllifestylecenters.com'
)
ON CONFLICT (slug) DO NOTHING;

-- Create index for better performance
CREATE INDEX idx_site_pages_slug ON site_pages(slug);