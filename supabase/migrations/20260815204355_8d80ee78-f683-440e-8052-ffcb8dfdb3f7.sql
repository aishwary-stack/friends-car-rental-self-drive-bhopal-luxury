ALTER TABLE public.people
  ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false;