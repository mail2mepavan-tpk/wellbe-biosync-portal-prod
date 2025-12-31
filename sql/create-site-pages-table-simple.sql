-- Simple version without auth complexity
-- Run this in Supabase SQL Editor

-- Create table
CREATE TABLE IF NOT EXISTS site_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  hero_image_url TEXT,
  cta_text TEXT,
  cta_url TEXT,
  links JSONB NOT NULL DEFAULT '[]'::jsonb,
  settings JSONB DEFAULT '{}'::jsonb,
  updated_by TEXT,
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

-- Disable RLS for now (since Be Well uses localStorage auth, not Supabase auth)
ALTER TABLE site_pages DISABLE ROW LEVEL SECURITY;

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

-- Grant permissions (in case needed)
GRANT ALL ON site_pages TO anon;
GRANT ALL ON site_pages TO authenticated;