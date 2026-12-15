ALTER TABLE public.seller_subscriptions
ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean
NOT NULL DEFAULT false;
