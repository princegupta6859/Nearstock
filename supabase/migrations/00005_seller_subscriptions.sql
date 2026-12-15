-- ============================================================
-- NearStock Pro: seller subscriptions and 14-day free trial
-- ============================================================

CREATE TABLE public.seller_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL UNIQUE
    REFERENCES public.seller_businesses(id) ON DELETE CASCADE,

  plan_name text NOT NULL DEFAULT 'NearStock Pro'
    CHECK (plan_name = 'NearStock Pro'),

  billing_cycle text
    CHECK (billing_cycle IN ('monthly', 'yearly')),

  status text NOT NULL DEFAULT 'trialing'
    CHECK (status IN ('trialing', 'active', 'demo_active', 'expired', 'cancelled')),

  is_demo boolean NOT NULL DEFAULT false,

  trial_started_at timestamptz,
  trial_ends_at timestamptz,

  current_period_start timestamptz,
  current_period_end timestamptz,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX seller_subscriptions_status_idx
  ON public.seller_subscriptions(status);

ALTER TABLE public.seller_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "seller_subscription_select_own"
  ON public.seller_subscriptions
  FOR SELECT
  TO authenticated
  USING (
    seller_id = public.current_seller_id()
    OR public.has_role('admin')
  );

CREATE POLICY "seller_subscription_admin_manage"
  ON public.seller_subscriptions
  FOR ALL
  TO authenticated
  USING (public.has_role('admin'))
  WITH CHECK (public.has_role('admin'));

GRANT SELECT ON public.seller_subscriptions TO authenticated;
GRANT ALL ON public.seller_subscriptions TO service_role;

-- ============================================================
-- Check whether a seller can receive requests or submit offers
-- ============================================================

CREATE OR REPLACE FUNCTION public.seller_has_subscription_access(p_seller_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.seller_subscriptions s
    WHERE s.seller_id = p_seller_id
      AND (
        (
          s.status = 'trialing'
          AND s.trial_ends_at > now()
        )
        OR
        (
          s.status IN ('active', 'demo_active')
          AND s.current_period_end > now()
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION public.seller_has_subscription_access(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.seller_has_subscription_access(uuid)
  TO authenticated, service_role;

-- ============================================================
-- Start a 14-day trial when a business becomes approved
-- ============================================================

CREATE OR REPLACE FUNCTION public.start_seller_trial_on_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.verification_status = 'approved'
     AND (
       TG_OP = 'INSERT'
       OR OLD.verification_status IS DISTINCT FROM 'approved'
     )
  THEN
    INSERT INTO public.seller_subscriptions (
      seller_id,
      status,
      trial_started_at,
      trial_ends_at
    )
    VALUES (
      NEW.id,
      'trialing',
      now(),
      now() + interval '14 days'
    )
    ON CONFLICT (seller_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER seller_trial_after_approval
  AFTER INSERT OR UPDATE OF verification_status
  ON public.seller_businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.start_seller_trial_on_approval();

-- Give existing approved businesses a 14-day trial on migration.
INSERT INTO public.seller_subscriptions (
  seller_id,
  status,
  trial_started_at,
  trial_ends_at
)
SELECT
  id,
  'trialing',
  now(),
  now() + interval '14 days'
FROM public.seller_businesses
WHERE verification_status = 'approved'
ON CONFLICT (seller_id) DO NOTHING;

-- ============================================================
-- Exclude sellers without access from request matching
-- ============================================================

CREATE OR REPLACE FUNCTION public.match_sellers_for_request(request_id uuid)
RETURNS TABLE (seller_id uuid, distance_km numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  req record;
BEGIN
  SELECT *
  INTO req
  FROM public.product_requests
  WHERE id = request_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    sb.id,
    public.haversine_distance(
      req.latitude, req.longitude, sb.latitude, sb.longitude
    ) AS distance_km
  FROM public.seller_businesses sb
  JOIN public.service_areas sa ON sa.seller_id = sb.id
  JOIN public.seller_categories sc ON sc.seller_id = sb.id
  WHERE
    sb.verification_status = 'approved'
    AND public.seller_has_subscription_access(sb.id)
    AND sc.category_id = req.category_id
    AND (
      public.haversine_distance(
        req.latitude, req.longitude, sb.latitude, sb.longitude
      ) <= req.radius_km
      OR
      public.haversine_distance(
        req.latitude, req.longitude, sb.latitude, sb.longitude
      ) <= sa.radius_km
    )
    AND NOT EXISTS (
      SELECT 1
      FROM public.request_recipients rr
      WHERE rr.request_id = match_sellers_for_request.request_id
        AND rr.seller_id = sb.id
    );
END;
$$;

-- ============================================================
-- Require an eligible subscription for new seller offers
-- ============================================================

DROP POLICY IF EXISTS "responses_insert_seller"
  ON public.seller_responses;

CREATE POLICY "responses_insert_seller"
  ON public.seller_responses
  FOR INSERT
  TO authenticated
  WITH CHECK (
    seller_id = public.current_seller_id()
    AND public.has_role('seller')
    AND public.seller_has_subscription_access(seller_id)
  );

-- ============================================================
-- Update timestamps automatically
-- ============================================================

CREATE OR REPLACE FUNCTION public.update_seller_subscription_timestamp()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER seller_subscription_updated_at
  BEFORE UPDATE ON public.seller_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_seller_subscription_timestamp();
