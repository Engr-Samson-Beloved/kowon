-- ============================================================
-- KÓ WON V2.0 — Hardened, Non-Destructive Database Schema
-- Safe to run on an empty database or re-run on an existing Supabase DB.
-- Preserves all existing tables, rows, and user data.
-- Note: Only guarded ALTER TABLE ... DROP CONSTRAINT blocks remain
-- (for upgrading V1's profiles_role_check and reports_target_type_check)
-- because PostgreSQL does not support altering CHECK expressions in place.
-- ============================================================

-- ============================================================
-- 1. PROFILES — Private user, business & talent table
-- Direct SELECT access is restricted to owner and authorized admins.
-- Public storefront access goes strictly through public.public_profiles.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'business', 'talent', 'admin', 'student', 'client')),
  slug TEXT UNIQUE,
  school TEXT,
  skill_category TEXT,
  company_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  portfolio_url TEXT,
  phone TEXT,
  location TEXT,
  service_area TEXT,
  operating_hours TEXT,
  delivery_mode TEXT DEFAULT 'both' CHECK (delivery_mode IN ('online', 'in_person', 'home_service', 'both')),
  whatsapp_number TEXT,
  whatsapp_enabled BOOLEAN DEFAULT FALSE,
  gallery_urls TEXT[] DEFAULT '{}',
  storefront_theme TEXT NOT NULL DEFAULT 'clay',
  discovery_image_url TEXT,
  storefront_published BOOLEAN NOT NULL DEFAULT FALSE,
  rank TEXT DEFAULT 'Bronze' CHECK (rank IN ('Bronze', 'Silver', 'Gold Pro')),
  is_verified BOOLEAN DEFAULT FALSE,
  identity_verified BOOLEAN DEFAULT FALSE,
  business_verified BOOLEAN DEFAULT FALSE,
  is_subscribed BOOLEAN DEFAULT FALSE,
  skills TEXT[] DEFAULT '{}',
  completed_jobs INTEGER DEFAULT 0,
  avg_rating NUMERIC(2,1) DEFAULT 0.0,
  total_reviews INTEGER DEFAULT 0,
  total_earnings NUMERIC DEFAULT 0,
  total_spent NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 2. GIGS — Service listings
-- ============================================================
CREATE TABLE IF NOT EXISTS public.gigs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artisan_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  skills TEXT[] DEFAULT '{}',
  starting_price NUMERIC NOT NULL DEFAULT 0,
  pricing_type TEXT DEFAULT 'starting_at' CHECK (pricing_type IN ('fixed', 'starting_at', 'quote')),
  delivery_days INTEGER DEFAULT 3,
  duration_label TEXT,
  delivery_mode TEXT DEFAULT 'both' CHECK (delivery_mode IN ('online', 'in_person', 'home_service', 'both')),
  home_service BOOLEAN DEFAULT FALSE,
  image_url TEXT,
  image_urls TEXT[] NOT NULL DEFAULT '{}',
  video_url TEXT,
  status TEXT DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  is_active BOOLEAN DEFAULT TRUE,
  avg_rating NUMERIC(2,1) DEFAULT 0.0,
  total_reviews INTEGER DEFAULT 0,
  total_orders INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 3. PRODUCTS — Direct-sale items
-- ============================================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artisan_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  price NUMERIC NOT NULL DEFAULT 0,
  image_url TEXT,
  image_urls TEXT[] NOT NULL DEFAULT '{}',
  video_url TEXT,
  in_stock INTEGER DEFAULT 1,
  variants TEXT[] DEFAULT '{}',
  delivery_mode TEXT DEFAULT 'both' CHECK (delivery_mode IN ('pickup', 'delivery', 'both')),
  status TEXT DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  is_active BOOLEAN DEFAULT TRUE,
  total_sold INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 4. PROJECTS — Client-posted briefs (Find Work)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  budget NUMERIC NOT NULL,
  school_limit TEXT DEFAULT 'Open to All',
  deadline_days INTEGER DEFAULT 7,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'hired', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 5. PROPOSALS — Talent/Business bids on projects
-- ============================================================
CREATE TABLE IF NOT EXISTS public.proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  artisan_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  bid_price NUMERIC NOT NULL,
  delivery_days INTEGER NOT NULL,
  cover_letter TEXT NOT NULL DEFAULT '',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, artisan_id)
);

-- ============================================================
-- 6. ORDERS — Contracts binding customer ↔ provider
-- ============================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id),
  artisan_id UUID NOT NULL REFERENCES public.profiles(id),
  gig_id UUID REFERENCES public.gigs(id),
  product_id UUID REFERENCES public.products(id),
  project_id UUID REFERENCES public.projects(id),
  proposal_id UUID REFERENCES public.proposals(id),
  title TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  escrow_status TEXT DEFAULT 'locked' CHECK (escrow_status IN ('locked', 'released', 'refunded', 'disputed')),
  order_status TEXT DEFAULT 'in_progress' CHECK (order_status IN ('in_progress', 'delivered', 'revision', 'completed', 'cancelled')),
  milestone TEXT,
  delivery_deadline TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 7. REVIEWS — Post-completion ratings
-- ============================================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id),
  reviewee_id UUID NOT NULL REFERENCES public.profiles(id),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(order_id, reviewer_id)
);

-- ============================================================
-- 8. MESSAGES — Conversation messages tied to orders
-- ============================================================
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  attachment_url TEXT,
  attachment_name TEXT,
  is_system BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 9. VERIFICATION REQUESTS — Identity & Business verification
-- ============================================================
CREATE TABLE IF NOT EXISTS public.verification_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  verification_type TEXT DEFAULT 'identity' CHECK (verification_type IN ('identity', 'business')),
  document_url TEXT NOT NULL,
  notes TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 10. ENQUIRIES — Direct customer enquiries to storefronts/listings
-- ============================================================
CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL,
  sender_email TEXT,
  sender_phone TEXT,
  listing_type TEXT NOT NULL DEFAULT 'profile' CHECK (listing_type IN ('profile', 'service', 'product')),
  listing_id UUID,
  listing_title TEXT,
  message TEXT NOT NULL,
  preferred_channel TEXT DEFAULT 'in_app' CHECK (preferred_channel IN ('in_app', 'whatsapp')),
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'replied', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 11. REPORTS — Safety & listing moderation queue
-- ============================================================
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile', 'gig', 'product', 'project', 'review')),
  target_id UUID NOT NULL,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved', 'dismissed')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

-- ============================================================
-- 12. BOOKINGS — Appointment & service booking requests (Phase 2)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  gig_id UUID REFERENCES public.gigs(id) ON DELETE SET NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  listing_title TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  delivery_mode TEXT NOT NULL DEFAULT 'in_person' CHECK (delivery_mode IN ('online', 'in_person', 'home_service')),
  requested_date DATE NOT NULL,
  requested_time TEXT NOT NULL,
  proposed_date DATE,
  proposed_time TEXT,
  location_area TEXT,
  notes TEXT,
  provider_note TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rescheduled', 'declined', 'cancelled', 'in_progress', 'completed')),
  arrival_confirmed_at TIMESTAMPTZ,
  arrival_confirmed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (customer_id <> provider_id)
);

-- ============================================================
-- 13. NOTIFICATIONS — Activity & alert history (Phase 2)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('enquiry', 'booking', 'order', 'review', 'system')),
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 14. LISTING ANALYTICS — Aggregate view counters (no PII)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.listing_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile', 'gig', 'product')),
  target_id UUID NOT NULL,
  view_count BIGINT NOT NULL DEFAULT 0,
  last_viewed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(target_type, target_id)
);

-- ============================================================
-- IDEMPOTENT COLUMN & CONSTRAINT UPGRADES (for existing V1 DBs)
-- ============================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_role_check'
      AND pg_get_constraintdef(oid) NOT LIKE '%business%'
  ) THEN
    ALTER TABLE public.profiles DROP CONSTRAINT profiles_role_check;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_role_check'
  ) THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
      CHECK (role IN ('customer', 'business', 'talent', 'admin', 'student', 'client'));
  END IF;
END $$;

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS service_area TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS operating_hours TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS delivery_mode TEXT DEFAULT 'both';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS whatsapp_number TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS whatsapp_enabled BOOLEAN DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS gallery_urls TEXT[] DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS storefront_theme TEXT NOT NULL DEFAULT 'clay';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS discovery_image_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS storefront_published BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.profiles ALTER COLUMN storefront_published SET DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS identity_verified BOOLEAN DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS business_verified BOOLEAN DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_slug_unique ON public.profiles(slug) WHERE slug IS NOT NULL;

ALTER TABLE public.gigs ADD COLUMN IF NOT EXISTS pricing_type TEXT DEFAULT 'starting_at';
ALTER TABLE public.gigs ADD COLUMN IF NOT EXISTS duration_label TEXT;
ALTER TABLE public.gigs ADD COLUMN IF NOT EXISTS delivery_mode TEXT DEFAULT 'both';
ALTER TABLE public.gigs ADD COLUMN IF NOT EXISTS home_service BOOLEAN DEFAULT FALSE;
ALTER TABLE public.gigs ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'published';
ALTER TABLE public.gigs ADD COLUMN IF NOT EXISTS image_urls TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.gigs ADD COLUMN IF NOT EXISTS video_url TEXT;

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS variants TEXT[] DEFAULT '{}';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS delivery_mode TEXT DEFAULT 'both';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'published';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS image_urls TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS video_url TEXT;

ALTER TABLE public.verification_requests ADD COLUMN IF NOT EXISTS verification_type TEXT DEFAULT 'identity';
ALTER TABLE public.verification_requests ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS is_hidden BOOLEAN NOT NULL DEFAULT FALSE;

-- ============================================================
-- INDEXES — Performance optimization
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_gigs_artisan ON public.gigs(artisan_id);
CREATE INDEX IF NOT EXISTS idx_gigs_category ON public.gigs(category);
CREATE INDEX IF NOT EXISTS idx_gigs_active ON public.gigs(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_gigs_status ON public.gigs(status);

CREATE INDEX IF NOT EXISTS idx_products_artisan ON public.products(artisan_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);

CREATE INDEX IF NOT EXISTS idx_projects_client ON public.projects(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);

CREATE INDEX IF NOT EXISTS idx_proposals_project ON public.proposals(project_id);
CREATE INDEX IF NOT EXISTS idx_proposals_artisan ON public.proposals(artisan_id);

CREATE INDEX IF NOT EXISTS idx_orders_client ON public.orders(client_id);
CREATE INDEX IF NOT EXISTS idx_orders_artisan ON public.orders(artisan_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(order_status);

CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON public.reviews(reviewee_id);
CREATE INDEX IF NOT EXISTS idx_reviews_order ON public.reviews(order_id);

CREATE INDEX IF NOT EXISTS idx_messages_order ON public.messages(order_id);
CREATE INDEX IF NOT EXISTS idx_messages_created ON public.messages(order_id, created_at);

CREATE INDEX IF NOT EXISTS idx_enquiries_recipient ON public.enquiries(recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_sender ON public.enquiries(sender_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_verification_user ON public.verification_requests(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON public.bookings(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_provider ON public.bookings(provider_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_listing_analytics_owner ON public.listing_analytics(owner_id);

-- ============================================================
-- SECURITY HELPER: Check if current user is an administrator
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT COALESCE(auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  ), FALSE);
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ============================================================
-- PUBLIC STOREFRONT VIEW (approved public fields only)
-- Masks email, private phone, total_earnings, total_spent, is_subscribed,
-- and hides whatsapp_number unless whatsapp_enabled = TRUE.
-- Runs as view owner (without security_invoker) so public callers never
-- need direct SELECT access to public.profiles.
-- ============================================================
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_barrier = true) AS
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

-- ============================================================
-- SECURITY HELPER: Grant admin role (Existing admins only)
-- ============================================================
CREATE OR REPLACE FUNCTION public.grant_admin_role(target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only an existing authorized administrator can grant admin privileges';
  END IF;

  PERFORM set_config('kowon.trusted_profile_update', 'true', true);
  UPDATE public.profiles
    SET role = 'admin', updated_at = NOW()
    WHERE id = target_user_id;
  PERFORM set_config('kowon.trusted_profile_update', 'false', true);

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user profile not found';
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.grant_admin_role(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grant_admin_role(UUID) TO authenticated;

-- ============================================================
-- TRIGGER: Prevent self-elevation to admin or tampering with
-- verified badges, ranks, and financial/review counters
-- ============================================================
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS TRIGGER AS $$
DECLARE
  v_is_trusted BOOLEAN;
BEGIN
  v_is_trusted :=
    current_setting('kowon.trusted_profile_update', true) = 'true'
    OR auth.uid() IS NULL
    OR current_user IN ('postgres', 'supabase_admin', 'service_role')
    OR public.is_admin();

  IF v_is_trusted THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role = 'admin' THEN
      RAISE EXCEPTION 'Forbidden: users cannot assign themselves the admin role';
    END IF;
    IF NEW.role NOT IN ('customer', 'business', 'talent', 'student', 'client') THEN
      NEW.role := 'customer';
    END IF;

    NEW.is_verified := FALSE;
    NEW.identity_verified := FALSE;
    NEW.business_verified := FALSE;
    NEW.is_subscribed := FALSE;
    NEW.rank := 'Bronze';
    NEW.completed_jobs := 0;
    NEW.avg_rating := 0.0;
    NEW.total_reviews := 0;
    NEW.total_earnings := 0;
    NEW.total_spent := 0;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role AND NEW.role = 'admin' THEN
      RAISE EXCEPTION 'Forbidden: only an authorized administrator can grant admin privileges';
    END IF;

    IF NEW.is_verified IS DISTINCT FROM OLD.is_verified
       OR NEW.identity_verified IS DISTINCT FROM OLD.identity_verified
       OR NEW.business_verified IS DISTINCT FROM OLD.business_verified
       OR NEW.completed_jobs IS DISTINCT FROM OLD.completed_jobs
       OR NEW.avg_rating IS DISTINCT FROM OLD.avg_rating
       OR NEW.total_reviews IS DISTINCT FROM OLD.total_reviews
       OR NEW.total_earnings IS DISTINCT FROM OLD.total_earnings
       OR NEW.total_spent IS DISTINCT FROM OLD.total_spent THEN
      RAISE EXCEPTION 'Forbidden: verification badges and financial/rating counters cannot be modified directly';
    END IF;

    IF (NEW.is_subscribed IS DISTINCT FROM OLD.is_subscribed AND NEW.is_subscribed = TRUE)
       OR (NEW.rank IS DISTINCT FROM OLD.rank AND NEW.rank <> 'Bronze') THEN
      RAISE EXCEPTION 'Forbidden: rank and subscription upgrades must be granted by the system';
    END IF;

    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public, pg_temp;

CREATE OR REPLACE TRIGGER trg_protect_profile_privileged_fields
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_fields();

-- ============================================================
-- TRIGGER: Auto-create profile on new user signup
-- Strictly strips 'admin' from user-supplied signup metadata
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_requested_role TEXT;
  v_safe_role TEXT;
BEGIN
  v_requested_role := LOWER(TRIM(COALESCE(NEW.raw_user_meta_data->>'role', 'customer')));
  v_safe_role := CASE
    WHEN v_requested_role IN ('customer', 'business', 'talent', 'student', 'client') THEN v_requested_role
    ELSE 'customer'
  END;

  PERFORM set_config('kowon.trusted_profile_update', 'true', true);
  INSERT INTO public.profiles (id, full_name, email, role, school, skill_category, company_name, location, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    NEW.email,
    v_safe_role,
    NEW.raw_user_meta_data->>'school',
    COALESCE(NEW.raw_user_meta_data->>'skill', NEW.raw_user_meta_data->>'skill_category'),
    NEW.raw_user_meta_data->>'company_name',
    NEW.raw_user_meta_data->>'location',
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture')
  )
  ON CONFLICT (id) DO NOTHING;
  PERFORM set_config('kowon.trusted_profile_update', 'false', true);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- TRIGGER: Auto-update profile rating/rank on new review
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_profile_on_review()
RETURNS TRIGGER AS $$
DECLARE
  target_reviewee_id UUID := COALESCE(NEW.reviewee_id, OLD.reviewee_id);
  linked_gig_id UUID;
BEGIN
  PERFORM set_config('kowon.trusted_profile_update', 'true', true);

  UPDATE public.profiles SET
    avg_rating = (
      SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0.0)
      FROM public.reviews
      WHERE reviewee_id = target_reviewee_id AND COALESCE(is_hidden, FALSE) = FALSE
    ),
    total_reviews = (
      SELECT COUNT(*)
      FROM public.reviews
      WHERE reviewee_id = target_reviewee_id AND COALESCE(is_hidden, FALSE) = FALSE
    ),
    completed_jobs = (
      SELECT COUNT(*) FROM public.orders
      WHERE artisan_id = target_reviewee_id AND order_status = 'completed'
    ),
    updated_at = NOW()
  WHERE id = target_reviewee_id;

  UPDATE public.profiles SET rank = CASE
    WHEN completed_jobs >= 20 AND avg_rating >= 4.5 THEN 'Gold Pro'
    WHEN completed_jobs >= 5 AND avg_rating >= 4.0 THEN 'Silver'
    ELSE 'Bronze'
  END
  WHERE id = target_reviewee_id AND role IN ('student', 'talent', 'business');

  SELECT gig_id INTO linked_gig_id
  FROM public.orders
  WHERE id = COALESCE(NEW.order_id, OLD.order_id);

  IF linked_gig_id IS NOT NULL THEN
    UPDATE public.gigs g SET
      avg_rating = COALESCE((
        SELECT ROUND(AVG(r.rating)::numeric, 1)
        FROM public.reviews r
        JOIN public.orders o ON o.id = r.order_id
        WHERE o.gig_id = linked_gig_id AND COALESCE(r.is_hidden, FALSE) = FALSE
      ), 0.0),
      total_reviews = (
        SELECT COUNT(*)
        FROM public.reviews r
        JOIN public.orders o ON o.id = r.order_id
        WHERE o.gig_id = linked_gig_id AND COALESCE(r.is_hidden, FALSE) = FALSE
      )
    WHERE g.id = linked_gig_id;
  END IF;

  PERFORM set_config('kowon.trusted_profile_update', 'false', true);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE TRIGGER on_review_created
  AFTER INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_profile_on_review();

CREATE OR REPLACE TRIGGER on_review_modified
  AFTER UPDATE OF rating, is_hidden OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_profile_on_review();

-- ============================================================
-- TRIGGER: Auto-update profile earnings on order completion
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_financials_on_order_complete()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.order_status = 'completed' AND OLD.order_status IS DISTINCT FROM 'completed' THEN
    PERFORM set_config('kowon.trusted_profile_update', 'true', true);

    UPDATE public.profiles
      SET total_earnings = total_earnings + NEW.amount, updated_at = NOW()
      WHERE id = NEW.artisan_id;
    UPDATE public.profiles
      SET total_spent = total_spent + NEW.amount, updated_at = NOW()
      WHERE id = NEW.client_id;

    PERFORM set_config('kowon.trusted_profile_update', 'false', true);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE TRIGGER on_order_completed
  AFTER UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_financials_on_order_complete();

-- ============================================================
-- TRIGGER: Block unauthorized direct manipulation of orders
-- Only trusted RPCs, admins, or backend roles can change status/escrow/amount.
-- ============================================================
CREATE OR REPLACE FUNCTION public.protect_order_privileged_fields()
RETURNS TRIGGER AS $$
DECLARE
  v_is_trusted BOOLEAN;
BEGIN
  v_is_trusted :=
    current_setting('kowon.trusted_order_transition', true) = 'true'
    OR auth.uid() IS NULL
    OR current_user IN ('postgres', 'supabase_admin', 'service_role')
    OR public.is_admin();

  IF v_is_trusted THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION 'Forbidden: orders must be created through authorized checkout functions';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.client_id IS DISTINCT FROM OLD.client_id
       OR NEW.artisan_id IS DISTINCT FROM OLD.artisan_id
       OR NEW.amount IS DISTINCT FROM OLD.amount
       OR NEW.escrow_status IS DISTINCT FROM OLD.escrow_status
       OR NEW.order_status IS DISTINCT FROM OLD.order_status
       OR NEW.completed_at IS DISTINCT FROM OLD.completed_at THEN
      RAISE EXCEPTION 'Forbidden: order financial, escrow, and completion fields can only be changed via authorized transitions';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public, pg_temp;

CREATE OR REPLACE TRIGGER trg_protect_order_privileged_fields
  BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.protect_order_privileged_fields();

-- ============================================================
-- SECURE ORDER CREATION & STATE TRANSITION RPCs
-- All prices, parties, and transitions are validated server-side.
-- ============================================================
CREATE OR REPLACE FUNCTION public.create_gig_order(p_gig_id UUID)
RETURNS UUID AS $$
DECLARE
  v_gig RECORD;
  v_order_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, artisan_id, title, starting_price, is_active, status
    INTO v_gig
    FROM public.gigs
    WHERE id = p_gig_id;

  IF NOT FOUND OR NOT v_gig.is_active OR COALESCE(v_gig.status, 'published') <> 'published' THEN
    RAISE EXCEPTION 'Service is not available';
  END IF;
  IF v_gig.artisan_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot order your own service';
  END IF;

  PERFORM set_config('kowon.trusted_order_transition', 'true', true);
  INSERT INTO public.orders (
    client_id, artisan_id, gig_id, title, amount, escrow_status, order_status, milestone
  ) VALUES (
    auth.uid(), v_gig.artisan_id, v_gig.id, v_gig.title, COALESCE(v_gig.starting_price, 0),
    'locked', 'in_progress', 'Initial Delivery'
  )
  RETURNING id INTO v_order_id;
  PERFORM set_config('kowon.trusted_order_transition', 'false', true);

  RETURN v_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.create_gig_order(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_gig_order(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_product_order(p_product_id UUID)
RETURNS UUID AS $$
DECLARE
  v_prod RECORD;
  v_order_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, artisan_id, title, price, in_stock, is_active, status
    INTO v_prod
    FROM public.products
    WHERE id = p_product_id
    FOR UPDATE;

  IF NOT FOUND OR NOT v_prod.is_active OR COALESCE(v_prod.status, 'published') <> 'published' THEN
    RAISE EXCEPTION 'Product is not available';
  END IF;
  IF v_prod.in_stock <= 0 THEN
    RAISE EXCEPTION 'Product is out of stock';
  END IF;
  IF v_prod.artisan_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot purchase your own product';
  END IF;

  UPDATE public.products
    SET in_stock = in_stock - 1, updated_at = NOW()
    WHERE id = v_prod.id;

  PERFORM set_config('kowon.trusted_order_transition', 'true', true);
  INSERT INTO public.orders (
    client_id, artisan_id, product_id, title, amount, escrow_status, order_status, milestone
  ) VALUES (
    auth.uid(), v_prod.artisan_id, v_prod.id, v_prod.title, COALESCE(v_prod.price, 0),
    'locked', 'in_progress', 'Product Dispatch'
  )
  RETURNING id INTO v_order_id;
  PERFORM set_config('kowon.trusted_order_transition', 'false', true);

  RETURN v_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.create_product_order(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_product_order(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.accept_project_proposal(p_proposal_id UUID)
RETURNS UUID AS $$
DECLARE
  v_prop RECORD;
  v_proj RECORD;
  v_order_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_prop FROM public.proposals WHERE id = p_proposal_id FOR UPDATE;
  IF NOT FOUND OR v_prop.status <> 'pending' THEN
    RAISE EXCEPTION 'Proposal is no longer pending';
  END IF;

  SELECT * INTO v_proj FROM public.projects WHERE id = v_prop.project_id FOR UPDATE;
  IF NOT FOUND OR v_proj.client_id <> auth.uid() THEN
    RAISE EXCEPTION 'Forbidden: only the project owner can accept a proposal';
  END IF;
  IF v_proj.status <> 'open' THEN
    RAISE EXCEPTION 'Project is no longer open';
  END IF;

  PERFORM set_config('kowon.trusted_order_transition', 'true', true);
  INSERT INTO public.orders (
    client_id, artisan_id, project_id, proposal_id, title, amount, escrow_status, order_status, milestone
  ) VALUES (
    auth.uid(), v_prop.artisan_id, v_proj.id, v_prop.id, v_proj.title, v_prop.bid_price,
    'locked', 'in_progress', 'Initial Draft'
  )
  RETURNING id INTO v_order_id;
  PERFORM set_config('kowon.trusted_order_transition', 'false', true);

  UPDATE public.proposals SET status = 'accepted' WHERE id = v_prop.id;
  UPDATE public.proposals SET status = 'rejected' WHERE project_id = v_proj.id AND id <> v_prop.id;
  UPDATE public.projects SET status = 'hired', updated_at = NOW() WHERE id = v_proj.id;

  RETURN v_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.accept_project_proposal(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_project_proposal(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_order_delivered(p_order_id UUID)
RETURNS VOID AS $$
DECLARE
  v_ord RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ord FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  IF v_ord.artisan_id <> auth.uid() AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only the assigned provider can mark this order as delivered';
  END IF;
  IF v_ord.order_status NOT IN ('in_progress', 'revision') THEN
    RAISE EXCEPTION 'Order cannot be marked delivered from its current status';
  END IF;

  PERFORM set_config('kowon.trusted_order_transition', 'true', true);
  UPDATE public.orders
    SET order_status = 'delivered', updated_at = NOW()
    WHERE id = p_order_id;
  PERFORM set_config('kowon.trusted_order_transition', 'false', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.mark_order_delivered(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_order_delivered(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.request_order_revision(p_order_id UUID)
RETURNS VOID AS $$
DECLARE
  v_ord RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ord FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  IF v_ord.client_id <> auth.uid() AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only the customer who placed this order can request a revision';
  END IF;
  IF v_ord.order_status <> 'delivered' THEN
    RAISE EXCEPTION 'Revisions can only be requested on delivered orders';
  END IF;

  PERFORM set_config('kowon.trusted_order_transition', 'true', true);
  UPDATE public.orders
    SET order_status = 'revision', updated_at = NOW()
    WHERE id = p_order_id;
  PERFORM set_config('kowon.trusted_order_transition', 'false', true);

  INSERT INTO public.messages (order_id, sender_id, content, is_system)
  VALUES (p_order_id, auth.uid(), 'Revision requested by customer. Please review deliverables and resubmit.', TRUE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.request_order_revision(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_order_revision(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.complete_order_and_release(p_order_id UUID)
RETURNS VOID AS $$
DECLARE
  v_ord RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ord FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  IF v_ord.client_id <> auth.uid() AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only the paying customer or an administrator can complete this order';
  END IF;
  IF v_ord.order_status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'Order is already finalized';
  END IF;

  PERFORM set_config('kowon.trusted_order_transition', 'true', true);
  UPDATE public.orders
    SET escrow_status = 'released',
        order_status = 'completed',
        completed_at = NOW(),
        updated_at = NOW()
    WHERE id = p_order_id;
  PERFORM set_config('kowon.trusted_order_transition', 'false', true);

  INSERT INTO public.messages (order_id, sender_id, content, is_system)
  VALUES (
    p_order_id,
    auth.uid(),
    'Order approved! ₦' || COALESCE(v_ord.amount::TEXT, '0') || ' marked as released.',
    TRUE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.complete_order_and_release(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_order_and_release(UUID) TO authenticated;

-- ============================================================
-- ROW LEVEL SECURITY (RLS) — NON-DESTRUCTIVE POLICY UPSERTS
-- Uses ALTER POLICY / CREATE POLICY (no DROP POLICY statements).
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gigs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_analytics ENABLE ROW LEVEL SECURITY;

-- PROFILES (Direct table access strictly owner + admin only!)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Profiles are publicly viewable') THEN
    ALTER POLICY "Profiles are publicly viewable" ON public.profiles RENAME TO "Profiles viewable by owner or admin";
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Profiles viewable by owner, admin, or public storefronts') THEN
    ALTER POLICY "Profiles viewable by owner, admin, or public storefronts" ON public.profiles RENAME TO "Profiles viewable by owner or admin";
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Profiles viewable by owner or admin') THEN
    ALTER POLICY "Profiles viewable by owner or admin" ON public.profiles
      USING (auth.uid() = id OR public.is_admin());
  ELSE
    CREATE POLICY "Profiles viewable by owner or admin" ON public.profiles
      FOR SELECT USING (auth.uid() = id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Users can insert own profile') THEN
    ALTER POLICY "Users can insert own profile" ON public.profiles
      WITH CHECK (
        auth.uid() = id
        AND role IN ('customer', 'business', 'talent', 'student', 'client')
        AND is_verified = FALSE
        AND identity_verified = FALSE
        AND business_verified = FALSE
        AND is_subscribed = FALSE
        AND rank = 'Bronze'
      );
  ELSE
    CREATE POLICY "Users can insert own profile" ON public.profiles
      FOR INSERT WITH CHECK (
        auth.uid() = id
        AND role IN ('customer', 'business', 'talent', 'student', 'client')
        AND is_verified = FALSE
        AND identity_verified = FALSE
        AND business_verified = FALSE
        AND is_subscribed = FALSE
        AND rank = 'Bronze'
      );
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Users can update own profile') THEN
    ALTER POLICY "Users can update own profile" ON public.profiles
      USING (auth.uid() = id OR public.is_admin())
      WITH CHECK ((auth.uid() = id AND role IN ('customer', 'business', 'talent', 'student', 'client')) OR public.is_admin());
  ELSE
    CREATE POLICY "Users can update own profile" ON public.profiles
      FOR UPDATE USING (auth.uid() = id OR public.is_admin())
      WITH CHECK ((auth.uid() = id AND role IN ('customer', 'business', 'talent', 'student', 'client')) OR public.is_admin());
  END IF;
END $$;

-- GIGS
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='gigs' AND policyname='Active gigs are publicly viewable') THEN
    ALTER POLICY "Active gigs are publicly viewable" ON public.gigs
      USING ((is_active = TRUE AND COALESCE(status, 'published') = 'published') OR auth.uid() = artisan_id OR public.is_admin());
  ELSE
    CREATE POLICY "Active gigs are publicly viewable" ON public.gigs
      FOR SELECT USING ((is_active = TRUE AND COALESCE(status, 'published') = 'published') OR auth.uid() = artisan_id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='gigs' AND policyname='Artisans can insert own gigs') THEN
    ALTER POLICY "Artisans can insert own gigs" ON public.gigs WITH CHECK (auth.uid() = artisan_id);
  ELSE
    CREATE POLICY "Artisans can insert own gigs" ON public.gigs FOR INSERT WITH CHECK (auth.uid() = artisan_id);
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='gigs' AND policyname='Artisans can update own gigs') THEN
    ALTER POLICY "Artisans can update own gigs" ON public.gigs
      USING (auth.uid() = artisan_id OR public.is_admin())
      WITH CHECK (auth.uid() = artisan_id OR public.is_admin());
  ELSE
    CREATE POLICY "Artisans can update own gigs" ON public.gigs
      FOR UPDATE USING (auth.uid() = artisan_id OR public.is_admin())
      WITH CHECK (auth.uid() = artisan_id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='gigs' AND policyname='Artisans can delete own gigs') THEN
    ALTER POLICY "Artisans can delete own gigs" ON public.gigs USING (auth.uid() = artisan_id OR public.is_admin());
  ELSE
    CREATE POLICY "Artisans can delete own gigs" ON public.gigs FOR DELETE USING (auth.uid() = artisan_id OR public.is_admin());
  END IF;
END $$;

-- PRODUCTS
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='products' AND policyname='Products are publicly viewable') THEN
    ALTER POLICY "Products are publicly viewable" ON public.products
      USING ((is_active = TRUE AND COALESCE(status, 'published') = 'published') OR auth.uid() = artisan_id OR public.is_admin());
  ELSE
    CREATE POLICY "Products are publicly viewable" ON public.products
      FOR SELECT USING ((is_active = TRUE AND COALESCE(status, 'published') = 'published') OR auth.uid() = artisan_id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='products' AND policyname='Artisans can insert own products') THEN
    ALTER POLICY "Artisans can insert own products" ON public.products WITH CHECK (auth.uid() = artisan_id);
  ELSE
    CREATE POLICY "Artisans can insert own products" ON public.products FOR INSERT WITH CHECK (auth.uid() = artisan_id);
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='products' AND policyname='Artisans can update own products') THEN
    ALTER POLICY "Artisans can update own products" ON public.products
      USING (auth.uid() = artisan_id OR public.is_admin())
      WITH CHECK (auth.uid() = artisan_id OR public.is_admin());
  ELSE
    CREATE POLICY "Artisans can update own products" ON public.products
      FOR UPDATE USING (auth.uid() = artisan_id OR public.is_admin())
      WITH CHECK (auth.uid() = artisan_id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='products' AND policyname='Artisans can delete own products') THEN
    ALTER POLICY "Artisans can delete own products" ON public.products USING (auth.uid() = artisan_id OR public.is_admin());
  ELSE
    CREATE POLICY "Artisans can delete own products" ON public.products FOR DELETE USING (auth.uid() = artisan_id OR public.is_admin());
  END IF;
END $$;

-- PROJECTS
DO $$
BEGIN
  -- Avoid projects -> proposals -> projects policy recursion.
  -- Owners and admins keep access to closed projects; open projects remain public.
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='projects' AND policyname='Open projects are publicly viewable') THEN
    ALTER POLICY "Open projects are publicly viewable" ON public.projects
      USING (status = 'open' OR auth.uid() = client_id OR public.is_admin());
  ELSE
    CREATE POLICY "Open projects are publicly viewable" ON public.projects
      FOR SELECT USING (status = 'open' OR auth.uid() = client_id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='projects' AND policyname='Clients can insert own projects') THEN
    ALTER POLICY "Clients can insert own projects" ON public.projects WITH CHECK (auth.uid() = client_id);
  ELSE
    CREATE POLICY "Clients can insert own projects" ON public.projects FOR INSERT WITH CHECK (auth.uid() = client_id);
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='projects' AND policyname='Clients can update own projects') THEN
    ALTER POLICY "Clients can update own projects" ON public.projects
      USING (auth.uid() = client_id OR public.is_admin())
      WITH CHECK (auth.uid() = client_id OR public.is_admin());
  ELSE
    CREATE POLICY "Clients can update own projects" ON public.projects
      FOR UPDATE USING (auth.uid() = client_id OR public.is_admin())
      WITH CHECK (auth.uid() = client_id OR public.is_admin());
  END IF;
END $$;

-- PROPOSALS
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='proposals' AND policyname='Artisans can insert own proposals') THEN
    ALTER POLICY "Artisans can insert own proposals" ON public.proposals
      WITH CHECK (auth.uid() = artisan_id AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.status = 'open' AND p.client_id <> auth.uid()));
  ELSE
    CREATE POLICY "Artisans can insert own proposals" ON public.proposals
      FOR INSERT WITH CHECK (auth.uid() = artisan_id AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.status = 'open' AND p.client_id <> auth.uid()));
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='proposals' AND policyname='Artisans can view own proposals') THEN
    ALTER POLICY "Artisans can view own proposals" ON public.proposals USING (auth.uid() = artisan_id OR public.is_admin());
  ELSE
    CREATE POLICY "Artisans can view own proposals" ON public.proposals FOR SELECT USING (auth.uid() = artisan_id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='proposals' AND policyname='Artisans can update own proposals') THEN
    ALTER POLICY "Artisans can update own proposals" ON public.proposals
      USING (auth.uid() = artisan_id)
      WITH CHECK (auth.uid() = artisan_id);
  ELSE
    CREATE POLICY "Artisans can update own proposals" ON public.proposals
      FOR UPDATE USING (auth.uid() = artisan_id)
      WITH CHECK (auth.uid() = artisan_id);
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='proposals' AND policyname='Clients see proposals on their projects') THEN
    ALTER POLICY "Clients see proposals on their projects" ON public.proposals
      USING (project_id IN (SELECT id FROM public.projects WHERE client_id = auth.uid()));
  ELSE
    CREATE POLICY "Clients see proposals on their projects" ON public.proposals
      FOR SELECT USING (project_id IN (SELECT id FROM public.projects WHERE client_id = auth.uid()));
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='proposals' AND policyname='Clients can update proposals on their projects') THEN
    ALTER POLICY "Clients can update proposals on their projects" ON public.proposals
      USING (project_id IN (SELECT id FROM public.projects WHERE client_id = auth.uid()))
      WITH CHECK (project_id IN (SELECT id FROM public.projects WHERE client_id = auth.uid()));
  ELSE
    CREATE POLICY "Clients can update proposals on their projects" ON public.proposals
      FOR UPDATE USING (project_id IN (SELECT id FROM public.projects WHERE client_id = auth.uid()))
      WITH CHECK (project_id IN (SELECT id FROM public.projects WHERE client_id = auth.uid()));
  END IF;
END $$;

-- ORDERS (Direct INSERT/UPDATE restricted to admins; users use secure RPCs)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='orders' AND policyname='Order parties can view') THEN
    ALTER POLICY "Order parties can view" ON public.orders
      USING (auth.uid() = client_id OR auth.uid() = artisan_id OR public.is_admin());
  ELSE
    CREATE POLICY "Order parties can view" ON public.orders
      FOR SELECT USING (auth.uid() = client_id OR auth.uid() = artisan_id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='orders' AND policyname='Authenticated users can create orders') THEN
    ALTER POLICY "Authenticated users can create orders" ON public.orders RENAME TO "Admins can create orders directly";
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='orders' AND policyname='Admins can create orders directly') THEN
    ALTER POLICY "Admins can create orders directly" ON public.orders WITH CHECK (public.is_admin());
  ELSE
    CREATE POLICY "Admins can create orders directly" ON public.orders FOR INSERT WITH CHECK (public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='orders' AND policyname='Order parties can update') THEN
    ALTER POLICY "Order parties can update" ON public.orders RENAME TO "Admins can update orders directly";
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='orders' AND policyname='Admins can update orders directly') THEN
    ALTER POLICY "Admins can update orders directly" ON public.orders
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  ELSE
    CREATE POLICY "Admins can update orders directly" ON public.orders
      FOR UPDATE USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- REVIEWS
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='reviews' AND policyname='Reviews are publicly viewable') THEN
    ALTER POLICY "Reviews are publicly viewable" ON public.reviews
      USING (COALESCE(is_hidden, FALSE) = FALSE OR public.is_admin() OR auth.uid() = reviewer_id);
  ELSE
    CREATE POLICY "Reviews are publicly viewable" ON public.reviews
      FOR SELECT USING (COALESCE(is_hidden, FALSE) = FALSE OR public.is_admin() OR auth.uid() = reviewer_id);
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='reviews' AND policyname='Reviewers can insert own reviews') THEN
    ALTER POLICY "Reviewers can insert own reviews" ON public.reviews
      WITH CHECK (
        auth.uid() = reviewer_id
        AND reviewer_id <> reviewee_id
        AND COALESCE(is_hidden, FALSE) = FALSE
        AND EXISTS (
          SELECT 1 FROM public.orders o
          WHERE o.id = order_id
            AND o.order_status = 'completed'
            AND ((o.client_id = auth.uid() AND o.artisan_id = reviewee_id) OR (o.artisan_id = auth.uid() AND o.client_id = reviewee_id))
        )
      );
  ELSE
    CREATE POLICY "Reviewers can insert own reviews" ON public.reviews
      FOR INSERT WITH CHECK (
        auth.uid() = reviewer_id
        AND reviewer_id <> reviewee_id
        AND COALESCE(is_hidden, FALSE) = FALSE
        AND EXISTS (
          SELECT 1 FROM public.orders o
          WHERE o.id = order_id
            AND o.order_status = 'completed'
            AND ((o.client_id = auth.uid() AND o.artisan_id = reviewee_id) OR (o.artisan_id = auth.uid() AND o.client_id = reviewee_id))
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='reviews' AND policyname='Admins can moderate reviews') THEN
    CREATE POLICY "Admins can moderate reviews" ON public.reviews
      FOR UPDATE USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- MESSAGES
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='messages' AND policyname='Message parties can view') THEN
    ALTER POLICY "Message parties can view" ON public.messages
      USING (order_id IN (SELECT id FROM public.orders WHERE client_id = auth.uid() OR artisan_id = auth.uid()) OR public.is_admin());
  ELSE
    CREATE POLICY "Message parties can view" ON public.messages
      FOR SELECT USING (order_id IN (SELECT id FROM public.orders WHERE client_id = auth.uid() OR artisan_id = auth.uid()) OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='messages' AND policyname='Message parties can send') THEN
    ALTER POLICY "Message parties can send" ON public.messages
      WITH CHECK (
        auth.uid() = sender_id
        AND is_system = FALSE
        AND order_id IN (SELECT id FROM public.orders WHERE client_id = auth.uid() OR artisan_id = auth.uid())
      );
  ELSE
    CREATE POLICY "Message parties can send" ON public.messages
      FOR INSERT WITH CHECK (
        auth.uid() = sender_id
        AND is_system = FALSE
        AND order_id IN (SELECT id FROM public.orders WHERE client_id = auth.uid() OR artisan_id = auth.uid())
      );
  END IF;
END $$;

-- VERIFICATION REQUESTS
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='verification_requests' AND policyname='Users can view own verification') THEN
    ALTER POLICY "Users can view own verification" ON public.verification_requests USING (auth.uid() = user_id OR public.is_admin());
  ELSE
    CREATE POLICY "Users can view own verification" ON public.verification_requests FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='verification_requests' AND policyname='Users can submit verification') THEN
    ALTER POLICY "Users can submit verification" ON public.verification_requests
      WITH CHECK (auth.uid() = user_id AND status = 'pending' AND reviewed_at IS NULL);
  ELSE
    CREATE POLICY "Users can submit verification" ON public.verification_requests
      FOR INSERT WITH CHECK (auth.uid() = user_id AND status = 'pending' AND reviewed_at IS NULL);
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='verification_requests' AND policyname='Admins can review verification') THEN
    ALTER POLICY "Admins can review verification" ON public.verification_requests
      USING (public.is_admin()) WITH CHECK (public.is_admin());
  ELSE
    CREATE POLICY "Admins can review verification" ON public.verification_requests
      FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
END $$;

-- ENQUIRIES
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='enquiries' AND policyname='Enquiry participants can view') THEN
    ALTER POLICY "Enquiry participants can view" ON public.enquiries
      USING (auth.uid() = recipient_id OR auth.uid() = sender_id OR public.is_admin());
  ELSE
    CREATE POLICY "Enquiry participants can view" ON public.enquiries
      FOR SELECT USING (auth.uid() = recipient_id OR auth.uid() = sender_id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='enquiries' AND policyname='Anyone can send an enquiry') THEN
    ALTER POLICY "Anyone can send an enquiry" ON public.enquiries
      WITH CHECK (
        recipient_id IS NOT NULL
        AND status = 'new'
        AND ((auth.uid() IS NULL AND sender_id IS NULL) OR (auth.uid() IS NOT NULL AND sender_id = auth.uid() AND sender_id <> recipient_id))
      );
  ELSE
    CREATE POLICY "Anyone can send an enquiry" ON public.enquiries
      FOR INSERT WITH CHECK (
        recipient_id IS NOT NULL
        AND status = 'new'
        AND ((auth.uid() IS NULL AND sender_id IS NULL) OR (auth.uid() IS NOT NULL AND sender_id = auth.uid() AND sender_id <> recipient_id))
      );
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='enquiries' AND policyname='Recipients can update enquiry status') THEN
    ALTER POLICY "Recipients can update enquiry status" ON public.enquiries
      USING (auth.uid() = recipient_id OR public.is_admin())
      WITH CHECK (auth.uid() = recipient_id OR public.is_admin());
  ELSE
    CREATE POLICY "Recipients can update enquiry status" ON public.enquiries
      FOR UPDATE USING (auth.uid() = recipient_id OR public.is_admin())
      WITH CHECK (auth.uid() = recipient_id OR public.is_admin());
  END IF;
END $$;

-- REPORTS
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='reports' AND policyname='Reporters and admins can view reports') THEN
    ALTER POLICY "Reporters and admins can view reports" ON public.reports
      USING (auth.uid() = reporter_id OR public.is_admin());
  ELSE
    CREATE POLICY "Reporters and admins can view reports" ON public.reports
      FOR SELECT USING (auth.uid() = reporter_id OR public.is_admin());
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='reports' AND policyname='Authenticated users can submit reports') THEN
    ALTER POLICY "Authenticated users can submit reports" ON public.reports
      WITH CHECK (auth.uid() = reporter_id AND status = 'open' AND reviewed_at IS NULL AND admin_notes IS NULL);
  ELSE
    CREATE POLICY "Authenticated users can submit reports" ON public.reports
      FOR INSERT WITH CHECK (auth.uid() = reporter_id AND status = 'open' AND reviewed_at IS NULL AND admin_notes IS NULL);
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='reports' AND policyname='Admins can manage reports') THEN
    ALTER POLICY "Admins can manage reports" ON public.reports
      USING (public.is_admin()) WITH CHECK (public.is_admin());
  ELSE
    CREATE POLICY "Admins can manage reports" ON public.reports
      FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
END $$;

-- ============================================================
-- HELPER RPC: Get artisan/business financial summary
-- Restricted to authenticated owner or admin
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_artisan_financials(uid UUID)
RETURNS TABLE (
  available_earnings NUMERIC,
  locked_escrow NUMERIC,
  total_completed NUMERIC
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF auth.uid() <> uid AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: you can only view your own financial information';
  END IF;

  RETURN QUERY
  SELECT
    COALESCE((SELECT SUM(amount) FROM public.orders WHERE artisan_id = uid AND order_status = 'completed' AND escrow_status = 'released'), 0) AS available_earnings,
    COALESCE((SELECT SUM(amount) FROM public.orders WHERE artisan_id = uid AND escrow_status = 'locked'), 0) AS locked_escrow,
    COALESCE((SELECT total_earnings FROM public.profiles WHERE id = uid), 0) AS total_completed;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.get_artisan_financials(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_artisan_financials(UUID) TO authenticated;

-- ============================================================
-- HELPER RPC: Get customer/client financial summary
-- Restricted to authenticated owner or admin
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_client_financials(uid UUID)
RETURNS TABLE (
  locked_escrow NUMERIC,
  total_spent NUMERIC
) AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF auth.uid() <> uid AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: you can only view your own financial information';
  END IF;

  RETURN QUERY
  SELECT
    COALESCE((SELECT SUM(amount) FROM public.orders WHERE client_id = uid AND escrow_status = 'locked'), 0) AS locked_escrow,
    COALESCE((SELECT total_spent FROM public.profiles WHERE id = uid), 0) AS total_spent;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.get_client_financials(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_client_financials(UUID) TO authenticated;

-- ============================================================
-- HELPER RPC: Allow authenticated user to delete own account
-- ============================================================
CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS VOID AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, pg_temp;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;

-- ============================================================
-- PHASE 2 (P1): BOOKINGS, NOTIFICATIONS & ANALYTICS
-- ============================================================

-- Allow 'review' target_type on existing reports tables
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.reports'::regclass
      AND conname = 'reports_target_type_check'
      AND pg_get_constraintdef(oid) NOT LIKE '%review%'
  ) THEN
    ALTER TABLE public.reports DROP CONSTRAINT reports_target_type_check;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.reports'::regclass
      AND conname = 'reports_target_type_check'
  ) THEN
    ALTER TABLE public.reports ADD CONSTRAINT reports_target_type_check
      CHECK (target_type IN ('profile', 'gig', 'product', 'project', 'review'));
  END IF;
END $$;

-- Guard booking state transitions & immutable ownership fields
CREATE OR REPLACE FUNCTION public.protect_booking_transitions()
RETURNS TRIGGER AS $$
DECLARE
  uid UUID := auth.uid();
  is_admin_user BOOLEAN := public.is_admin();
BEGIN
  IF is_admin_user THEN
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to update bookings';
  END IF;

  -- Prevent tampering with immutable parties or listing links
  IF NEW.customer_id IS DISTINCT FROM OLD.customer_id
     OR NEW.provider_id IS DISTINCT FROM OLD.provider_id
     OR NEW.gig_id IS DISTINCT FROM OLD.gig_id
     OR NEW.product_id IS DISTINCT FROM OLD.product_id THEN
    RAISE EXCEPTION 'Forbidden: booking ownership fields cannot be changed';
  END IF;

  IF uid <> OLD.customer_id AND uid <> OLD.provider_id THEN
    RAISE EXCEPTION 'Forbidden: only booking participants can update this booking';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF uid = OLD.provider_id THEN
      IF NOT (
        (OLD.status = 'pending' AND NEW.status IN ('accepted', 'rescheduled', 'declined'))
        OR (OLD.status = 'accepted' AND NEW.status IN ('rescheduled', 'in_progress', 'completed', 'cancelled'))
        OR (OLD.status = 'rescheduled' AND NEW.status IN ('declined', 'cancelled'))
        OR (OLD.status = 'in_progress' AND NEW.status IN ('completed', 'cancelled'))
      ) THEN
        RAISE EXCEPTION 'Invalid provider booking transition from % to %', OLD.status, NEW.status;
      END IF;
    ELSIF uid = OLD.customer_id THEN
      IF NOT (
        (OLD.status = 'rescheduled' AND NEW.status IN ('accepted', 'cancelled'))
        OR (OLD.status IN ('pending', 'accepted', 'in_progress') AND NEW.status = 'cancelled')
      ) THEN
        RAISE EXCEPTION 'Invalid customer booking transition from % to %', OLD.status, NEW.status;
      END IF;
    END IF;
  END IF;

  IF NEW.status = 'completed' AND OLD.status <> 'completed' AND NEW.completed_at IS NULL THEN
    NEW.completed_at := NOW();
  END IF;

  IF NEW.arrival_confirmed_at IS NOT NULL AND OLD.arrival_confirmed_at IS NULL THEN
    NEW.arrival_confirmed_by := uid;
  END IF;

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE TRIGGER protect_booking_updates
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.protect_booking_transitions();

-- RLS for bookings, notifications, listing_analytics
DO $$
BEGIN
  -- BOOKINGS
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='bookings' AND policyname='Booking participants can view') THEN
    CREATE POLICY "Booking participants can view" ON public.bookings
      FOR SELECT USING (auth.uid() = customer_id OR auth.uid() = provider_id OR public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='bookings' AND policyname='Customers can request bookings') THEN
    CREATE POLICY "Customers can request bookings" ON public.bookings
      FOR INSERT WITH CHECK (
        auth.uid() = customer_id
        AND customer_id <> provider_id
        AND status = 'pending'
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='bookings' AND policyname='Booking participants can update') THEN
    CREATE POLICY "Booking participants can update" ON public.bookings
      FOR UPDATE USING (auth.uid() = customer_id OR auth.uid() = provider_id OR public.is_admin())
      WITH CHECK (auth.uid() = customer_id OR auth.uid() = provider_id OR public.is_admin());
  END IF;

  -- NOTIFICATIONS
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='notifications' AND policyname='Users view own notifications') THEN
    CREATE POLICY "Users view own notifications" ON public.notifications
      FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='notifications' AND policyname='Users update own notifications') THEN
    CREATE POLICY "Users update own notifications" ON public.notifications
      FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
      WITH CHECK (auth.uid() = user_id OR public.is_admin());
  END IF;

  -- LISTING ANALYTICS
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='listing_analytics' AND policyname='Owners view own analytics') THEN
    CREATE POLICY "Owners view own analytics" ON public.listing_analytics
      FOR SELECT USING (auth.uid() = owner_id OR public.is_admin());
  END IF;
END $$;

-- Notification trigger helpers (SECURITY DEFINER, strictly server-generated)
CREATE OR REPLACE FUNCTION public.notify_on_enquiry()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, title, body, link)
  VALUES (
    NEW.recipient_id,
    'enquiry',
    'New enquiry from ' || COALESCE(NULLIF(BTRIM(NEW.sender_name), ''), 'a customer'),
    LEFT(COALESCE(NEW.listing_title || ': ', '') || NEW.message, 160),
    '/dashboard/artisan'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE TRIGGER on_enquiry_notify
  AFTER INSERT ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_enquiry();

CREATE OR REPLACE FUNCTION public.notify_on_booking()
RETURNS TRIGGER AS $$
DECLARE
  target_user UUID;
  notif_title TEXT;
  notif_link TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (
      NEW.provider_id,
      'booking',
      'New booking request for ' || NEW.listing_title,
      COALESCE(NEW.customer_name, 'A customer') || ' requested ' || NEW.requested_date::text || ' at ' || NEW.requested_time,
      '/dashboard/artisan'
    );
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status IN ('accepted', 'rescheduled', 'declined') THEN
      target_user := NEW.customer_id;
      notif_link := '/dashboard/client';
    ELSIF NEW.status = 'cancelled' THEN
      target_user := CASE WHEN auth.uid() = NEW.customer_id THEN NEW.provider_id ELSE NEW.customer_id END;
      notif_link := CASE WHEN target_user = NEW.provider_id THEN '/dashboard/artisan' ELSE '/dashboard/client' END;
    ELSE
      target_user := NEW.customer_id;
      notif_link := '/dashboard/client';
    END IF;

    notif_title := 'Booking ' || REPLACE(NEW.status, '_', ' ') || ': ' || NEW.listing_title;
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (
      target_user,
      'booking',
      notif_title,
      COALESCE(NEW.provider_note, NEW.notes, 'Scheduled for ' || NEW.requested_date::text || ' at ' || NEW.requested_time),
      notif_link
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE TRIGGER on_booking_notify
  AFTER INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_booking();

CREATE OR REPLACE FUNCTION public.notify_on_order()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (
      NEW.artisan_id,
      'order',
      'New order received: ' || NEW.title,
      'Order amount: ₦' || NEW.amount::text,
      '/dashboard/artisan'
    );
    RETURN NEW;
  END IF;

  IF NEW.order_status IS DISTINCT FROM OLD.order_status THEN
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (
      CASE WHEN NEW.order_status = 'delivered' THEN NEW.client_id ELSE NEW.artisan_id END,
      'order',
      'Order ' || REPLACE(NEW.order_status, '_', ' ') || ': ' || NEW.title,
      'Tap to view order details and status.',
      CASE WHEN NEW.order_status = 'delivered' THEN '/dashboard/client' ELSE '/dashboard/artisan' END
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE TRIGGER on_order_notify
  AFTER INSERT OR UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_order();

CREATE OR REPLACE FUNCTION public.notify_on_review()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, title, body, link)
  VALUES (
    NEW.reviewee_id,
    'review',
    'New ' || NEW.rating::text || '-star review received',
    COALESCE(LEFT(NEW.comment, 160), 'A customer rated your completed order.'),
    '/dashboard/artisan'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE TRIGGER on_review_notify
  AFTER INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_review();

-- Safe public view counter RPC (resolves owner server-side, stores zero PII)
CREATE OR REPLACE FUNCTION public.record_public_view(
  p_target_type TEXT,
  p_target_id UUID
)
RETURNS VOID AS $$
DECLARE
  v_owner_id UUID;
BEGIN
  IF p_target_id IS NULL THEN
    RETURN;
  END IF;

  IF p_target_type = 'profile' THEN
    SELECT id INTO v_owner_id FROM public.profiles WHERE id = p_target_id;
  ELSIF p_target_type = 'gig' THEN
    SELECT artisan_id INTO v_owner_id FROM public.gigs WHERE id = p_target_id AND is_active = TRUE;
  ELSIF p_target_type = 'product' THEN
    SELECT artisan_id INTO v_owner_id FROM public.products WHERE id = p_target_id AND is_active = TRUE;
  ELSE
    RETURN;
  END IF;

  IF v_owner_id IS NULL OR auth.uid() = v_owner_id THEN
    RETURN;
  END IF;

  INSERT INTO public.listing_analytics (owner_id, target_type, target_id, view_count, last_viewed_at)
  VALUES (v_owner_id, p_target_type, p_target_id, 1, NOW())
  ON CONFLICT (target_type, target_id)
  DO UPDATE SET
    view_count = public.listing_analytics.view_count + 1,
    last_viewed_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.record_public_view(TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_public_view(TEXT, UUID) TO anon, authenticated;
