-- Ensure deployments that missed the original Discover cover migration can
-- save storefronts, then refresh PostgREST's schema cache.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS discovery_image_url TEXT;

CREATE OR REPLACE VIEW public.public_profiles WITH (security_barrier = true) AS
SELECT
  id,
  full_name,
  role,
  slug,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN school ELSE NULL END AS school,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN skill_category ELSE NULL END AS skill_category,
  company_name,
  avatar_url,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN bio ELSE NULL END AS bio,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN portfolio_url ELSE NULL END AS portfolio_url,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN location ELSE NULL END AS location,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN service_area ELSE NULL END AS service_area,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN operating_hours ELSE NULL END AS operating_hours,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN delivery_mode ELSE NULL END AS delivery_mode,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) AND whatsapp_enabled THEN whatsapp_number ELSE NULL END AS whatsapp_number,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN whatsapp_enabled ELSE FALSE END AS whatsapp_enabled,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN gallery_urls ELSE '{}'::TEXT[] END AS gallery_urls,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN rank ELSE 'Bronze' END AS rank,
  is_verified,
  identity_verified,
  business_verified,
  CASE WHEN (role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) THEN skills ELSE '{}'::TEXT[] END AS skills,
  completed_jobs,
  avg_rating,
  total_reviews,
  created_at,
  updated_at,
  storefront_theme,
  storefront_published,
  discovery_image_url
FROM public.profiles
WHERE ((role IN ('business', 'talent', 'student') OR (role = 'client' AND NULLIF(TRIM(company_name), '') IS NOT NULL)) AND storefront_published)
   OR auth.uid() = id
   OR public.is_admin()
   OR EXISTS (
     SELECT 1 FROM public.projects p
     WHERE p.client_id = profiles.id AND p.status = 'open'
   )
   OR (
     auth.uid() IS NOT NULL AND EXISTS (
       SELECT 1 FROM public.orders o
       WHERE (o.client_id = auth.uid() AND o.artisan_id = profiles.id)
          OR (o.artisan_id = auth.uid() AND o.client_id = profiles.id)
     )
   )
   OR EXISTS (
     SELECT 1 FROM public.reviews r
     WHERE r.reviewer_id = profiles.id
   );

GRANT SELECT ON public.public_profiles TO anon, authenticated;
NOTIFY pgrst, 'reload schema';
