-- Update the specials page to remove CTA button data
UPDATE site_pages 
SET 
  cta_text = NULL,
  cta_url = NULL,
  updated_at = NOW()
WHERE slug = 'specials';